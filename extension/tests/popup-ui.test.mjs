import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const extensionDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const popupModulePath = path.join(extensionDir, 'ui', 'popup.js');

const ELEMENT_IDS = [
  'status',
  'status-detail',
  'backend-origin',
  'url-input',
  'check-button',
  'review-auto-button',
  'normalized-url',
  'hostname',
  'verdict',
  'risk-level',
  'risk-score',
  'assessment-state',
  'evidence-sufficiency',
  'verdict-reason',
  'contributing-indicators',
  'negative-indicators',
  'recommended-actions',
  'limitations'
];

class FakeClassList {
  constructor() {
    this.tokens = new Set();
  }

  remove(...names) {
    for (const name of names) this.tokens.delete(name);
  }

  add(name) {
    this.tokens.add(name);
  }
}

class FakeElement {
  constructor(id = '') {
    this.id = id;
    this._textContent = '';
    this.children = [];
    this.listeners = new Map();
    this.classList = new FakeClassList();
    this.disabled = false;
    this.checked = false;
    this.value = '';
  }

  get textContent() {
    return this._textContent;
  }

  set textContent(value) {
    this._textContent = value === undefined || value === null ? '' : String(value);
    this.children = [];
  }

  addEventListener(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(listener);
  }

  replaceChildren(...children) {
    this.children = children;
  }

  append(...children) {
    this.children.push(...children);
  }
}

function makeAssessment(overrides = {}) {
  return {
    risk_score: 0,
    risk_level: 'low',
    verdict: 'likely_safe',
    verdict_reason: 'Controlled popup fixture.',
    evidence_sufficiency: 'sufficient',
    assessment_state: 'complete',
    contributing_indicators: [],
    negative_indicators: [],
    evidence_summary: {},
    recommended_actions: ['Controlled recommendation.'],
    limitations: ['Controlled limitation.'],
    ...overrides
  };
}

function makeResponse(riskAssessment) {
  return {
    ok: true,
    status: 'assessed',
    result: {
      message: 'Controlled local assessment.',
      analysis: {
        normalized_url: 'https://popup.example/',
        hostname: 'popup.example',
        features: {},
        prediction: { status: 'unavailable' }
      },
      risk_assessment: riskAssessment
    }
  };
}

async function loadPopup(caseName, lastResult) {
  const elements = new Map(ELEMENT_IDS.map((id) => [id, new FakeElement(id)]));

  globalThis.document = {
    getElementById: (id) => elements.get(id) || null,
    createElement: () => new FakeElement()
  };
  globalThis.chrome = {
    runtime: {
      lastError: null,
      sendMessage(message, callback) {
        if (message.type === 'GET_CONFIG') {
          callback({ ok: true, settings: { backendOrigin: 'http://127.0.0.1:5000' } });
          return;
        }
        if (message.type === 'GET_LAST_RESULT') {
          callback({ ok: true, result: lastResult });
          return;
        }
        callback({ ok: false, error: { message: 'Unexpected message.' } });
      }
    }
  };

  const moduleUrl = new URL(pathToFileURL(popupModulePath).href);
  moduleUrl.searchParams.set('case', caseName);
  await import(moduleUrl.href);
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setImmediate(resolve));

  return elements;
}

const text = (elements, id) => elements.get(id).textContent;

test('popup classifies a response without action as inconclusive and quiet', async () => {
  const response = makeResponse(makeAssessment({
    risk_score: 0,
    risk_level: 'inconclusive',
    verdict: 'inconclusive',
    verdict_reason: 'Safety could not be established.',
    assessment_state: 'inconclusive',
    evidence_sufficiency: 'limited'
  }));

  const elements = await loadPopup('inconclusive', response);

  assert.equal(
    text(elements, 'status'),
    'Safety is unknown. The check did not establish safety.'
  );
  assert.equal(text(elements, 'verdict'), 'inconclusive');
  assert.equal(text(elements, 'assessment-state'), 'inconclusive');
  assert.equal(text(elements, 'evidence-sufficiency'), 'limited');
  assert.equal(elements.get('limitations').children.length, 1);
});

test('popup stays quiet for likely-safe results', async () => {
  const elements = await loadPopup('likely-safe', makeResponse(makeAssessment()));

  assert.match(text(elements, 'status'), /No warning was shown/);
  assert.equal(text(elements, 'verdict'), 'likely_safe');
});

test('popup renders high-risk danger text safely', async () => {
  const unsafeText = '<img src=x onerror=alert(1)> CONTROLLED TEST reason';
  const response = makeResponse(makeAssessment({
    risk_score: 96,
    risk_level: 'critical',
    verdict: 'high_risk',
    verdict_reason: unsafeText,
    recommended_actions: ['CONTROLLED TEST: do not enter credentials.']
  }));

  const elements = await loadPopup('high-risk', response);

  assert.match(text(elements, 'status'), /Warning/);
  assert.equal(text(elements, 'verdict-reason'), unsafeText);
  assert.equal(elements.get('verdict-reason').children.length, 0);
  assert.equal(
    elements.get('recommended-actions').children[0].textContent,
    'CONTROLLED TEST: do not enter credentials.'
  );
});

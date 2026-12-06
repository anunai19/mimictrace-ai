import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const extensionDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const interstitialModulePath = path.join(extensionDir, 'ui', 'interstitial.js');

const ELEMENT_IDS = [
  'load-status',
  'load-detail',
  'target-url',
  'verdict',
  'risk-level',
  'risk-score',
  'assessment-state',
  'evidence-sufficiency',
  'verdict-reason',
  'evidence-summary',
  'contributing-indicators',
  'negative-indicators',
  'recommended-actions',
  'limitations',
  'acknowledge',
  'return-button',
  'proceed-button'
];

class FakeClassList {
  constructor(initial = []) {
    this.tokens = new Set(initial);
  }

  remove(...names) {
    for (const name of names) this.tokens.delete(name);
  }

  add(name) {
    this.tokens.add(name);
  }

  contains(name) {
    return this.tokens.has(name);
  }
}

class FakeElement {
  constructor(id = '', tag = 'div') {
    this.id = id;
    this.tagName = tag.toUpperCase();
    this._textContent = '';
    this.children = [];
    this.listeners = new Map();
    this.classList = new FakeClassList();
    this.disabled = false;
    this.checked = false;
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

  dispatch(type) {
    for (const listener of this.listeners.get(type) || []) listener();
  }

  click() {
    if (!this.disabled) this.dispatch('click');
  }

  replaceChildren(...children) {
    this.children = children;
  }

  append(...children) {
    this.children.push(...children);
  }
}

function makeRecord() {
  // SYNTHETIC test token only; not a credential.
  return {
    token: 'controlled-token',
    targetUrl: 'http://127.0.0.1:5001/high-risk',
    action: 'interstitial',
    assessment: {
      risk_score: 96,
      risk_level: 'critical',
      verdict: 'high_risk',
      verdict_reason: '<img src=x onerror=alert(1)> CONTROLLED TEST verdict reason',
      evidence_sufficiency: 'sufficient',
      assessment_state: 'complete',
      contributing_indicators: [
        { description: '<b>CONTROLLED TEST</b> fake high-risk pattern' }
      ],
      negative_indicators: [],
      evidence_summary: {
        source_statuses: { url_features: 'observed_by_mock' },
        mock_marker: 'mimictrace-local-test-mock'
      },
      recommended_actions: [
        '<script>doNotRun()</script> CONTROLLED TEST: do not enter credentials.'
      ],
      limitations: ['CONTROLLED TEST: produced by a local mock, not production.']
    }
  };
}

async function loadInterstitial(caseName, record = makeRecord()) {
  const elements = new Map(
    ELEMENT_IDS.map((id) => [id, new FakeElement(id)])
  );
  const messages = [];
  const target = encodeURIComponent(record.targetUrl);

  globalThis.document = {
    getElementById: (id) => elements.get(id) || null,
    createElement: (tag) => new FakeElement('', tag)
  };
  globalThis.window = {
    location: {
      href: `chrome-extension://test/ui/interstitial.html?token=${record.token}&target=${target}`
    }
  };
  globalThis.chrome = {
    runtime: {
      lastError: null,
      sendMessage(message, callback) {
        messages.push(message);
        if (message.type === 'GET_PENDING_INTERSTITIAL') {
          callback({ ok: true, status: 'ok', record });
        } else {
          callback({ ok: true, status: 'ok' });
        }
      }
    }
  };

  const moduleUrl = new URL(pathToFileURL(interstitialModulePath).href);
  moduleUrl.searchParams.set('case', caseName);
  await import(moduleUrl.href);

  await new Promise((resolve) => setImmediate(resolve));

  return { elements, messages, record };
}

function text(elements, id) {
  return elements.get(id).textContent;
}

test('interstitial renders controlled evidence safely and keeps proceed gated', async () => {
  const { elements, messages, record } = await loadInterstitial('gating');

  assert.equal(text(elements, 'load-status'), 'Warning result loaded. Review the details before deciding.');
  assert.equal(text(elements, 'target-url'), record.targetUrl);
  assert.equal(text(elements, 'verdict'), 'high_risk');
  assert.equal(text(elements, 'risk-level'), 'critical');
  assert.match(text(elements, 'risk-score'), /heuristic, not a probability/);
  assert.equal(text(elements, 'assessment-state'), 'complete');
  assert.equal(text(elements, 'evidence-sufficiency'), 'sufficient');
  assert.equal(text(elements, 'verdict-reason'), record.assessment.verdict_reason);
  assert.match(text(elements, 'evidence-summary'), /mimictrace-local-test-mock/);

  assert.equal(elements.get('contributing-indicators').children.length, 1);
  assert.equal(
    elements.get('contributing-indicators').children[0].textContent,
    record.assessment.contributing_indicators[0].description
  );
  assert.equal(elements.get('recommended-actions').children.length, 1);
  assert.equal(
    elements.get('recommended-actions').children[0].textContent,
    record.assessment.recommended_actions[0]
  );
  assert.equal(
    elements.get('limitations').children[0].textContent,
    record.assessment.limitations[0]
  );

  for (const id of ['contributing-indicators', 'recommended-actions', 'limitations']) {
    for (const child of elements.get(id).children) {
      assert.equal(['IMG', 'SCRIPT', 'B'].includes(child.tagName), false);
    }
  }

  assert.equal(elements.get('proceed-button').disabled, true);
  assert.equal(elements.get('return-button').disabled, false);

  elements.get('acknowledge').checked = true;
  elements.get('acknowledge').dispatch('change');
  assert.equal(elements.get('proceed-button').disabled, false);

  elements.get('proceed-button').click();
  assert.equal(
    messages.filter((message) => message.type === 'PROCEED_INTERSTITIAL').length,
    1
  );
});

test('interstitial proceeds only after acknowledgement and can return', async () => {
  const { elements, messages } = await loadInterstitial('return-path');

  elements.get('proceed-button').click();
  assert.equal(
    messages.some((message) => message.type === 'PROCEED_INTERSTITIAL'),
    false
  );

  elements.get('return-button').click();
  assert.equal(
    messages.filter((message) => message.type === 'RETURN_INTERSTITIAL').length,
    1
  );
});

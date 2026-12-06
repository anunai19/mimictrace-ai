import assert from 'node:assert/strict';
import test from 'node:test';

import {
  DEFAULT_SETTINGS,
  MESSAGE_TYPES,
  PENDING_INTERSTITIAL_KEY,
  SETTINGS_KEY
} from '../shared/protocol.js';

const originalFetch = globalThis.fetch;
const originalChrome = globalThis.chrome;
let importSequence = 0;

async function flush() {
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setImmediate(resolve));
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function validPayload(url) {
  return {
    success: true,
    message: 'controlled test response',
    analysis: {
      normalized_url: url,
      hostname: new URL(url).hostname,
      features: {},
      prediction: { status: 'unavailable' }
    },
    risk_assessment: {
      risk_score: 0,
      risk_level: 'low',
      verdict: 'likely_safe',
      verdict_reason: 'controlled test',
      evidence_sufficiency: 'sufficient',
      assessment_state: 'complete',
      contributing_indicators: [],
      negative_indicators: [],
      evidence_summary: {},
      recommended_actions: [],
      limitations: []
    }
  };
}

function makeChrome({
  settings = {},
  storageErrorMessage = null,
  deferSettings = false,
  session = {}
} = {}) {
  const listeners = {
    updated: [],
    removed: [],
    installed: [],
    message: []
  };
  const calls = {
    syncGet: 0,
    syncSet: [],
    fetch: [],
    deferredGetCallback: null
  };

  const chromeApi = {
    runtime: {
      lastError: null,
      getURL: (path) => `chrome-extension://test/${path}`,
      onInstalled: { addListener: (listener) => listeners.installed.push(listener) },
      onMessage: { addListener: (listener) => listeners.message.push(listener) }
    },
    storage: {
      sync: {
        get: (key, callback) => {
          calls.syncGet += 1;
          chromeApi.runtime.lastError = storageErrorMessage
            ? { message: storageErrorMessage }
            : null;
          if (deferSettings) {
            calls.deferredGetCallback = callback;
            return;
          }
          callback(storageErrorMessage ? undefined : { [SETTINGS_KEY]: settings });
          chromeApi.runtime.lastError = null;
        },
        set: (value, callback) => {
          calls.syncSet.push(value);
          chromeApi.runtime.lastError = null;
          callback();
        }
      },
      session: {
        get: (_key, callback) => callback(session),
        set: (_value, callback) => callback()
      }
    },
    tabs: {
      onUpdated: { addListener: (listener) => listeners.updated.push(listener) },
      onRemoved: { addListener: (listener) => listeners.removed.push(listener) },
      get: (tabId, callback) => callback({ id: tabId, url: 'http://127.0.0.1:5001/likely-safe' }),
      update: (_tabId, _update, callback) => callback()
    },
    action: {
      setBadgeText: (_details, callback) => callback(),
      setBadgeBackgroundColor: (_details, callback) => callback()
    },
    notifications: {
      create: (_id, _options, callback) => callback()
    }
  };

  return { chromeApi, listeners, calls };
}

function stubFetch(calls) {
  globalThis.fetch = async (url, options) => {
    calls.fetch.push({ url, options });
    return {
      ok: true,
      status: 200,
      json: async () => validPayload(JSON.parse(options.body).url)
    };
  };
}

async function loadServiceWorker(chromeApi) {
  globalThis.chrome = chromeApi;
  importSequence += 1;
  await import(`../background/service-worker.js?test-case=${importSequence}`);
}

function restoreGlobals(originalError = null) {
  globalThis.fetch = originalFetch;
  globalThis.chrome = originalChrome;
  if (originalError) {
    console.error = originalError;
  }
}

test('registers tab listeners synchronously before settings initialization completes', async () => {
  const { chromeApi, listeners, calls } = makeChrome({ deferSettings: true });
  stubFetch(calls);

  try {
    await loadServiceWorker(chromeApi);

    assert.equal(calls.syncGet, 1);
    assert.equal(
      listeners.updated.length,
      1,
      'tabs.onUpdated must be registered during top-level evaluation'
    );
    assert.equal(
      listeners.removed.length,
      1,
      'tabs.onRemoved must be registered during top-level evaluation'
    );

    const url = 'http://127.0.0.1:5001/likely-safe';
    listeners.updated[0](11, { url }, { id: 11, url });
    await flush();
    assert.equal(calls.fetch.length, 0, 'automatic checks must wait for initialization');

    assert.equal(typeof calls.deferredGetCallback, 'function');
    calls.deferredGetCallback({
      mimictraceSettings: {
        backendOrigin: 'http://localhost:5000',
        timeoutMs: 1200,
        autoCheckEnabled: true,
        warningsEnabled: false
      }
    });
    await flush();
    // Production deliberately debounces navigation scans; allow that window to expire.
    await sleep(250);

    assert.equal(listeners.updated.length, 1, 'listener must not be registered twice');
    assert.equal(listeners.removed.length, 1, 'listener must not be registered twice');

    assert.equal(calls.fetch.length, 1);
    assert.equal(calls.fetch[0].url, 'http://localhost:5000/api/analyze/lite');
    assert.deepEqual(JSON.parse(calls.fetch[0].options.body), { url });
  } finally {
    restoreGlobals();
  }
});

test('initialization failure is logged and automatic checks fail closed', async () => {
  const { chromeApi, listeners, calls } = makeChrome({
    storageErrorMessage: 'sync storage unavailable'
  });
  stubFetch(calls);

  const originalError = console.error;
  const errors = [];
  console.error = (...args) => {
    errors.push(args.map((arg) => (arg instanceof Error ? arg.message : String(arg))).join(' '));
  };

  try {
    await loadServiceWorker(chromeApi);
    await flush();

    assert.equal(listeners.updated.length, 1);
    assert.equal(listeners.removed.length, 1);
    assert.ok(
      errors.some((entry) => entry.includes('sync storage unavailable')),
      `expected the real initialization error in console.error, got: ${JSON.stringify(errors)}`
    );

    const url = 'http://127.0.0.1:5001/likely-safe';
    listeners.updated[0](12, { status: 'complete' }, { id: 12, url });
    await flush();

    assert.equal(calls.fetch.length, 0, 'failed initialization must not run automatic checks');
  } finally {
    restoreGlobals(originalError);
  }
});

test('saved disabled setting keeps automatic checks disabled after initialization', async () => {
  const { chromeApi, listeners, calls } = makeChrome({
    settings: { ...DEFAULT_SETTINGS, autoCheckEnabled: false }
  });
  stubFetch(calls);

  try {
    await loadServiceWorker(chromeApi);
    await flush();

    const url = 'http://127.0.0.1:5001/likely-safe';
    listeners.updated[0](14, { url }, { id: 14, url });
    await flush();

    assert.equal(calls.fetch.length, 0);
  } finally {
    restoreGlobals();
  }
});

test('recovers pending interstitial state before reporting ready', async () => {
  // SYNTHETIC test token only; not a credential.
  const token = 'pending-token';
  const targetUrl = 'http://127.0.0.1:5001/likely-safe';
  const session = {
    [PENDING_INTERSTITIAL_KEY]: {
      [token]: {
        token,
        tabId: 13,
        key: `13|${targetUrl}`,
        targetUrl,
        action: 'interstitial',
        assessment: { verdict: 'high_risk', risk_level: 'critical' },
        createdAt: Date.now(),
        acknowledged: false
      }
    }
  };
  const { chromeApi, listeners, calls } = makeChrome({
    settings: { ...DEFAULT_SETTINGS },
    session
  });
  stubFetch(calls);

  try {
    await loadServiceWorker(chromeApi);
    await flush();

    let response;
    listeners.message[0](
      { type: MESSAGE_TYPES.GET_PENDING_INTERSTITIAL, token },
      { tab: { id: 13 } },
      (value) => {
        response = value;
      }
    );
    await flush();

    assert.equal(response?.ok, true);
    assert.equal(response.record.token, token);
    assert.equal(response.record.targetUrl, targetUrl);
  } finally {
    restoreGlobals();
  }
});

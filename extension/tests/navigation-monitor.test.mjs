import assert from 'node:assert/strict';
import test from 'node:test';

import { DEFAULT_SETTINGS } from '../shared/protocol.js';
import {
  PROTECTION_ACTIONS,
  isUnknownSafetyAction,
  makeScanKey,
  parseInterstitialParams
} from '../shared/risk-policy.js';
import { NavigationMonitor } from '../background/navigation-monitor.js';

function assessment(overrides = {}) {
  return {
    risk_score: 70,
    risk_level: 'high',
    verdict: 'high_risk',
    verdict_reason: 'URL signals indicate elevated phishing concern.',
    evidence_sufficiency: 'limited',
    assessment_state: 'conclusive',
    contributing_indicators: [{ description: 'Suspicious keyword in hostname' }],
    negative_indicators: [],
    evidence_summary: { positive_signal_count: 1, negative_signal_count: 0 },
    recommended_actions: ['Do not enter credentials.'],
    limitations: ['No page content was inspected.'],
    ...overrides
  };
}

function analyzeResponse(riskAssessment = assessment()) {
  return {
    ok: true,
    status: 'assessed',
    checkedUrl: 'https://phish.example/login',
    result: {
      message: 'Lightweight assessment completed.',
      analysis: {
        normalized_url: 'https://phish.example/login',
        hostname: 'phish.example',
        features: {},
        prediction: { status: 'unavailable' }
      },
      risk_assessment: riskAssessment
    }
  };
}

function makeChrome(initialUrl = 'about:blank') {
  const state = {
    currentUrl: initialUrl,
    tabUrls: new Map(),
    updates: [],
    notifications: [],
    badges: [],
    goBackCalls: 0,
    session: {}
  };

  const listeners = { updated: [], removed: [] };
  const chromeApi = {
    runtime: {
      lastError: null,
      getURL: (path) => `chrome-extension://test/${path}`
    },
    tabs: {
      onUpdated: { addListener: (listener) => listeners.updated.push(listener) },
      onRemoved: { addListener: (listener) => listeners.removed.push(listener) },
      get: (tabId, callback) => callback({
        id: tabId,
        url: state.tabUrls.get(tabId) ?? initialUrl
      }),
      update: (tabId, update, callback) => {
        if (typeof update.url === 'string') {
          state.currentUrl = update.url;
          state.tabUrls.set(tabId, update.url);
        }
        state.updates.push({ tabId, update });
        callback(tabId);
      },
      goBack: (tabId, callback) => {
        state.goBackCalls += 1;
        callback(true);
      }
    },
    notifications: {
      create: (id, options, callback) => {
        state.notifications.push({ id, options });
        callback(id);
      }
    },
    action: {
      setBadgeText: (details, callback) => {
        state.badges.push(details);
        callback();
      },
      setBadgeBackgroundColor: (_details, callback) => callback()
    },
    storage: {
      session: {
        get: (key, callback) => callback(state.session),
        set: (value, callback) => {
          Object.assign(state.session, value);
          callback();
        }
      }
    }
  };

  return {
    chromeApi,
    state,
    listeners,
    fireUpdate(tabId, changeInfo, tab) {
      const url = changeInfo.url || tab?.url;
      if (typeof url === 'string' && url) {
        state.currentUrl = url;
        state.tabUrls.set(tabId, url);
      }
      for (const listener of listeners.updated) listener(tabId, changeInfo, tab);
    }
  };
}

function makeMonitor(chromeApi, analyze, now = () => Date.now()) {
  // Unit fixtures exercise logic synchronously; production keeps the default debounce.
  const monitor = new NavigationMonitor({ chromeApi, analyze, now, scanDelayMs: 0 });
  monitor.setSettings(DEFAULT_SETTINGS);
  return monitor;
}

test('installs a tab listener without content scripts or broad host APIs', () => {
  const { chromeApi, listeners } = makeChrome();
  const monitor = makeMonitor(chromeApi, async () => analyzeResponse());

  monitor.install();
  assert.equal(listeners.updated.length, 1);
  assert.equal(listeners.removed.length, 1);

  monitor.install();
  assert.equal(listeners.updated.length, 1);
});

test('waits for readiness and fails closed until initialization succeeds', async () => {
  let resolveReady;
  const ready = new Promise((resolve) => {
    resolveReady = resolve;
  });
  const url = 'https://phish.example/login';
  const { chromeApi, listeners } = makeChrome(url);
  let analyzeCalls = 0;
  const analyze = async () => {
    analyzeCalls += 1;
    return analyzeResponse();
  };

  const monitor = new NavigationMonitor({ chromeApi, analyze, ready, scanDelayMs: 0 });
  monitor.setSettings(DEFAULT_SETTINGS);
  monitor.install();

  listeners.updated[0](50, { url }, { id: 50, url });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(analyzeCalls, 0, 'must not check before initialization succeeds');

  resolveReady(true);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(analyzeCalls, 1);

  const failed = new NavigationMonitor({
    chromeApi: makeChrome().chromeApi,
    analyze,
    ready: Promise.resolve(false),
    scanDelayMs: 0
  });
  failed.setSettings(DEFAULT_SETTINGS);
  await failed.handleTabUpdated(51, { url }, { id: 51, url });
  assert.equal(analyzeCalls, 1, 'failed initialization must fail closed');
});

test('a warning result notifies, badges, and redirects to a bound interstitial', async () => {
  const { chromeApi, state } = makeChrome('https://phish.example/login');
  let analyzeCalls = 0;
  const monitor = makeMonitor(chromeApi, async () => {
    analyzeCalls += 1;
    return analyzeResponse();
  });

  const url = 'https://phish.example/login';
  await monitor.handleTabUpdated(1, { url }, { id: 1, url });

  assert.equal(analyzeCalls, 1);
  assert.equal(state.notifications.length, 1);
  assert.match(state.notifications[0].options.message, /high risk/i);
  assert.equal(state.badges.at(-1).text, '!');
  assert.equal(state.updates.length, 1);

  const params = parseInterstitialParams(state.updates[0].update.url);
  assert.match(state.updates[0].update.url, /ui\/interstitial\.html/);
  assert.equal(params.target, url);
  assert.ok(params.token);

  const record = await monitor.getPending(params.token, 1);
  assert.equal(record.action, PROTECTION_ACTIONS.INTERSTITIAL);
  assert.equal(record.assessment.verdict, 'high_risk');

  await monitor.handleTabUpdated(1, { url }, { id: 1, url });
  assert.equal(analyzeCalls, 1, 'dedupe must prevent repeated scans');
});

test('informed proceed approves only that tab/URL and avoids a warning loop', async () => {
  const { chromeApi, state } = makeChrome('https://phish.example/login');
  let analyzeCalls = 0;
  const monitor = makeMonitor(chromeApi, async () => {
    analyzeCalls += 1;
    return analyzeResponse();
  });

  const url = 'https://phish.example/login';
  await monitor.handleTabUpdated(2, { url }, { id: 2, url });
  const params = parseInterstitialParams(state.updates[0].update.url);

  assert.equal(await monitor.getPending(params.token, 3), null, 'token is tab-bound');
  const outcome = await monitor.proceed('wrong-token', 2);
  assert.equal(outcome.ok, false);

  const approved = await monitor.proceed(params.token, 2);
  assert.equal(approved.ok, true);
  assert.equal(state.updates.at(-1).update.url, url);
  assert.equal(state.badges.at(-1).text, '');

  await monitor.handleTabUpdated(2, { url }, { id: 2, url });
  assert.equal(analyzeCalls, 1, 'approved destination must not rescan immediately');
});

test('return sends the tab back and removes the pending decision', async () => {
  const { chromeApi, state } = makeChrome('https://phish.example/login');
  const monitor = makeMonitor(chromeApi, async () => analyzeResponse());

  const url = 'https://phish.example/login';
  await monitor.handleTabUpdated(4, { url }, { id: 4, url });
  const params = parseInterstitialParams(state.updates[0].update.url);

  const outcome = await monitor.returnToPrevious(params.token, 4);
  assert.equal(outcome.ok, true);
  assert.equal(state.goBackCalls, 1);
  assert.equal(await monitor.getPending(params.token, 4), null);
});

test('a failed backend check never produces a safe or interstitial result', async () => {
  const { chromeApi, state } = makeChrome();
  const monitor = makeMonitor(chromeApi, async () => {
    throw new Error('backend down');
  });

  await monitor.handleTabUpdated(5, { url: 'https://example.com/' }, {
    id: 5,
    url: 'https://example.com/'
  });

  assert.equal(state.updates.length, 0);
  assert.equal(state.notifications.length, 0, 'failed checks must stay quiet');
  assert.equal(state.badges.at(-1).text, '?');

  const last = await monitor.getLastResult();
  assert.equal(last.action, PROTECTION_ACTIONS.FAILED);
  assert.equal(last.status, 'unknown');
  assert.equal(last.result.risk_assessment.verdict, 'inconclusive');
  assert.equal(last.result.risk_assessment.assessment_state, 'inconclusive');
});

test('an inconclusive result is surfaced as unknown safety without an interstitial', async () => {
  const { chromeApi, state } = makeChrome();
  const monitor = makeMonitor(chromeApi, async () => analyzeResponse(assessment({
    risk_score: 0,
    risk_level: 'inconclusive',
    verdict: 'inconclusive',
    verdict_reason: 'HTML content was not inspected.',
    evidence_sufficiency: 'limited',
    assessment_state: 'inconclusive'
  })));

  await monitor.handleTabUpdated(6, { url: 'https://unknown.example/' }, {
    id: 6,
    url: 'https://unknown.example/'
  });

  assert.equal(state.updates.length, 0);
  assert.equal(state.notifications.length, 0, 'inconclusive checks must stay quiet');
  assert.equal(state.badges.at(-1).text, '?');

  const last = await monitor.getLastResult();
  assert.equal(last.action, PROTECTION_ACTIONS.INCONCLUSIVE);
  assert.equal(last.status, 'unknown');
  assert.equal(last.result.risk_assessment.verdict, 'inconclusive');
});

test('likely-safe and low-concern results are quiet and remain in the popup', async () => {
  const cases = [
    {
      verdict: 'likely_safe',
      riskLevel: 'low',
      riskScore: 0,
      negativeIndicators: [{ description: 'Verified infrastructure' }]
    },
    {
      verdict: 'low_concern',
      riskLevel: 'low',
      riskScore: 25,
      contributingIndicators: [{ description: 'Minor URL signal' }]
    }
  ];

  for (const [index, entry] of cases.entries()) {
    const url = `https://quiet${index}.example/`;
    const { chromeApi, state } = makeChrome(url);
    let analyzeCalls = 0;
    const monitor = makeMonitor(chromeApi, async () => {
      analyzeCalls += 1;
      const fixture = analyzeResponse(assessment({
        verdict: entry.verdict,
        risk_level: entry.riskLevel,
        risk_score: entry.riskScore,
        evidence_sufficiency: 'sufficient',
        assessment_state: 'complete',
        contributing_indicators: entry.contributingIndicators || [],
        negative_indicators: entry.negativeIndicators || []
      }));
      fixture.checkedUrl = url;
      fixture.result.analysis.normalized_url = url;
      fixture.result.analysis.hostname = new URL(url).hostname;
      return fixture;
    });

    await monitor.handleTabUpdated(20 + index, { url }, { id: 20 + index, url });

    assert.equal(analyzeCalls, 1);
    assert.equal(state.notifications.length, 0);
    assert.equal(state.updates.length, 0);
    assert.equal(state.badges.at(-1).text, '');

    const last = await monitor.getLastResult(20 + index);
    assert.equal(last.action, PROTECTION_ACTIONS.ADVISORY);
    assert.equal(last.status, 'assessed');
    assert.equal(last.result.risk_assessment.verdict, entry.verdict);
  }
});

test('suspicious and high-risk results notify, badge, and redirect', async () => {
  const cases = [
    { verdict: 'suspicious', riskLevel: 'high', riskScore: 60 },
    { verdict: 'high_risk', riskLevel: 'critical', riskScore: 96 }
  ];

  for (const [index, entry] of cases.entries()) {
    const url = `https://danger${index}.example/login`;
    const { chromeApi, state } = makeChrome(url);
    const monitor = makeMonitor(chromeApi, async () => {
      const fixture = analyzeResponse(assessment({
        verdict: entry.verdict,
        risk_level: entry.riskLevel,
        risk_score: entry.riskScore,
        evidence_sufficiency: 'sufficient',
        assessment_state: 'complete'
      }));
      fixture.checkedUrl = url;
      fixture.result.analysis.normalized_url = url;
      fixture.result.analysis.hostname = new URL(url).hostname;
      return fixture;
    });

    await monitor.handleTabUpdated(30 + index, { url }, { id: 30 + index, url });

    assert.equal(state.notifications.length, 1);
    assert.match(state.notifications[0].options.message, new RegExp(entry.verdict.replace('_', ' '), 'i'));
    assert.equal(state.badges.at(-1).text, '!');
    assert.equal(state.updates.length, 1);
    assert.match(state.updates[0].update.url, /ui\/interstitial\.html/);

    const last = await monitor.getLastResult(30 + index);
    assert.equal(last.action, PROTECTION_ACTIONS.INTERSTITIAL);
    assert.equal(last.status, 'assessed');
  }
});

test('invalid responses and unclassifiable verdicts stay quiet and unknown', async () => {
  for (const [index, fixture] of [
    { ok: false, error: { code: 'INVALID_RESPONSE', message: 'Malformed payload.' } },
    analyzeResponse(assessment({
      verdict: 'unexpected_verdict',
      risk_level: 'unexpected',
      assessment_state: 'complete'
    }))
  ].entries()) {
    const url = `https://unknown${index}.example/`;
    const { chromeApi, state } = makeChrome(url);
    const monitor = makeMonitor(chromeApi, async () => fixture);

    await monitor.handleTabUpdated(40 + index, { url }, { id: 40 + index, url });

    assert.equal(state.notifications.length, 0);
    assert.equal(state.updates.length, 0);
    assert.equal(state.badges.at(-1).text, '?');

    const last = await monitor.getLastResult(40 + index);
    assert.equal(last.status, 'unknown');
    assert.ok(isUnknownSafetyAction(last.action));
  }
});

test('warning notifications are deduplicated for the same tab and URL', async () => {
  let clock = 1000;
  const url = 'https://warn.example/login';
  const { chromeApi, state } = makeChrome(url);
  const fixture = analyzeResponse(assessment({
    verdict: 'high_risk',
    risk_level: 'critical',
    evidence_sufficiency: 'sufficient',
    assessment_state: 'complete'
  }));
  fixture.checkedUrl = url;
  fixture.result.analysis.normalized_url = url;
  fixture.result.analysis.hostname = new URL(url).hostname;

  const monitor = makeMonitor(chromeApi, async () => fixture, () => clock);
  const details = { tabId: 41, key: makeScanKey(url, 41), rawUrl: url, response: fixture };

  await monitor.applyProtectionResult(details);
  clock += 61_000;
  state.currentUrl = url;
  await monitor.applyProtectionResult(details);

  assert.equal(state.notifications.length, 1);
  assert.equal(monitor.notified.size, 1);
});

test('local backend, browser-internal, and disabled checks are skipped', async () => {
  const { chromeApi } = makeChrome();
  let analyzeCalls = 0;
  const monitor = makeMonitor(chromeApi, async () => {
    analyzeCalls += 1;
    return analyzeResponse();
  });

  await monitor.handleTabUpdated(7, { url: 'http://127.0.0.1:5000/' }, {
    id: 7,
    url: 'http://127.0.0.1:5000/'
  });
  await monitor.handleTabUpdated(7, { url: 'chrome://settings' }, {
    id: 7,
    url: 'chrome://settings'
  });
  assert.equal(analyzeCalls, 0);

  monitor.setSettings({ ...DEFAULT_SETTINGS, autoCheckEnabled: false });
  await monitor.handleTabUpdated(7, { url: 'https://example.com/' }, {
    id: 7,
    url: 'https://example.com/'
  });
  assert.equal(analyzeCalls, 0);
});

test('warnings can be disabled without disabling the protection interstitial', async () => {
  const { chromeApi, state } = makeChrome('https://phish.example/login');
  const monitor = makeMonitor(chromeApi, async () => analyzeResponse());
  monitor.setSettings({ ...DEFAULT_SETTINGS, warningsEnabled: false });

  await monitor.handleTabUpdated(8, { url: 'https://phish.example/login' }, {
    id: 8,
    url: 'https://phish.example/login'
  });

  assert.equal(state.notifications.length, 0);
  assert.equal(state.updates.length, 1);
  assert.equal(state.badges.at(-1).text, '!');
});

test('controlled high-risk fixture with complete state redirects to the interstitial', async () => {
  const url = 'http://127.0.0.1:5001/high-risk';
  const { chromeApi, state } = makeChrome(url);
  const fixture = analyzeResponse(assessment({
    risk_score: 96,
    risk_level: 'critical',
    verdict: 'high_risk',
    verdict_reason: 'CONTROLLED TEST: high-risk URL-feature result.',
    evidence_sufficiency: 'sufficient',
    assessment_state: 'complete',
    limitations: ['CONTROLLED TEST: local mock only.']
  }));
  fixture.checkedUrl = url;
  fixture.result.analysis.normalized_url = url;
  fixture.result.analysis.hostname = '127.0.0.1';

  const monitor = makeMonitor(chromeApi, async () => fixture);
  await monitor.handleTabUpdated(10, { url }, { id: 10, url });

  assert.equal(state.notifications.length, 1);
  assert.match(state.notifications[0].options.message, /high risk/i);
  assert.equal(state.badges.at(-1).text, '!');
  assert.equal(state.updates.length, 1);
  assert.match(state.updates[0].update.url, /ui\/interstitial\.html/);

  const last = await monitor.getLastResult(10);
  assert.equal(last.result.risk_assessment.verdict, 'high_risk');
  assert.equal(last.result.risk_assessment.risk_level, 'critical');
  assert.equal(last.result.risk_assessment.assessment_state, 'complete');
  assert.equal(last.result.risk_assessment.evidence_sufficiency, 'sufficient');
});

test('scan keys remain tab-scoped helper output', () => {
  assert.equal(
    makeScanKey('https://example.com/', 9),
    '9|https://example.com/'
  );
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function resultFor(url, overrides = {}) {
  const fixture = analyzeResponse(assessment(overrides));
  fixture.checkedUrl = url;
  fixture.result.analysis.normalized_url = url;
  fixture.result.analysis.hostname = new URL(url).hostname;
  return fixture;
}

test('rapid redirect sequences are debounced to the final URL', async () => {
  const seen = [];
  const { chromeApi, listeners } = makeChrome();
  const monitor = new NavigationMonitor({
    chromeApi,
    analyze: async ({ url }) => {
      seen.push(url);
      return resultFor(url, { verdict: 'likely_safe', risk_level: 'low' });
    },
    scanDelayMs: 25
  });
  monitor.setSettings(DEFAULT_SETTINGS);
  monitor.install();

  for (const path of ['/one', '/two', '/three']) {
    const url = `https://redirect.example${path}`;
    listeners.updated[0](60, { url }, { id: 60, url });
  }

  await sleep(100);
  assert.deepEqual(seen, ['https://redirect.example/three']);
  assert.equal(monitor.pendingScans.size, 0);
});

test('an internal page cancels a queued website scan', async () => {
  let calls = 0;
  const { chromeApi, listeners } = makeChrome();
  const monitor = new NavigationMonitor({
    chromeApi,
    analyze: async () => {
      calls += 1;
      return analyzeResponse();
    },
    scanDelayMs: 25
  });
  monitor.setSettings(DEFAULT_SETTINGS);
  monitor.install();

  const websiteUrl = 'https://example.com/';
  listeners.updated[0](61, { url: websiteUrl }, { id: 61, url: websiteUrl });
  listeners.updated[0](61, { url: 'chrome://settings' }, {
    id: 61,
    url: 'chrome://settings'
  });

  await sleep(100);
  assert.equal(calls, 0, 'internal navigation must supersede the queued scan');
  assert.equal(monitor.pendingScans.size, 0);
});

test('a stale in-flight result cannot badge or redirect a newer navigation', async () => {
  const { chromeApi, state } = makeChrome();
  let releaseFirst;
  const firstGate = new Promise((resolve) => {
    releaseFirst = resolve;
  });
  let calls = 0;
  const monitor = new NavigationMonitor({
    chromeApi,
    scanDelayMs: 0,
    analyze: async ({ url }) => {
      calls += 1;
      if (calls === 1) {
        await firstGate;
        return resultFor(url, { verdict: 'high_risk', risk_level: 'critical' });
      }
      return resultFor(url, { verdict: 'likely_safe', risk_level: 'low' });
    }
  });
  monitor.setSettings(DEFAULT_SETTINGS);

  const staleUrl = 'https://stale.example/login';
  const currentUrl = 'https://current.example/login';
  const staleRun = monitor.handleTabUpdated(70, { url: staleUrl }, { id: 70, url: staleUrl });
  await new Promise((resolve) => setImmediate(resolve));
  await monitor.handleTabUpdated(70, { url: currentUrl }, { id: 70, url: currentUrl });

  assert.equal(state.updates.length, 0);
  assert.equal(state.notifications.length, 0);
  assert.equal(state.badges.at(-1).text, '');

  releaseFirst();
  await staleRun;

  assert.equal(state.updates.length, 0, 'stale result must not open an interstitial');
  assert.equal(state.notifications.length, 0, 'stale result must not notify');
  assert.equal(state.badges.at(-1).text, '', 'stale result must not badge the tab');

  const last = await monitor.getLastResult(70);
  assert.equal(last.checkedUrl, currentUrl);
  assert.equal(last.result.risk_assessment.verdict, 'likely_safe');
});

test('a load-complete event for the same URL does not discard an in-flight check', async () => {
  const { chromeApi, state } = makeChrome();
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const url = 'https://slow.example/login';
  state.tabUrls.set(80, url);

  const monitor = new NavigationMonitor({
    chromeApi,
    scanDelayMs: 0,
    analyze: async () => {
      await gate;
      return resultFor(url, { verdict: 'high_risk', risk_level: 'critical' });
    }
  });
  monitor.setSettings(DEFAULT_SETTINGS);

  const run = monitor.handleTabUpdated(80, { url }, { id: 80, url });
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setImmediate(resolve));
  await monitor.handleTabUpdated(80, { status: 'complete' }, { id: 80, url });

  release();
  await run;

  assert.equal(state.updates.length, 1, 'the original navigation result must still apply');
  assert.equal(state.badges.at(-1).text, '!');
  const last = await monitor.getLastResult(80);
  assert.equal(last.result.risk_assessment.verdict, 'high_risk');
});

test('simultaneous warnings remain bound to their own tabs and results', async () => {
  const { chromeApi, state } = makeChrome();
  const pending = [];
  const monitor = new NavigationMonitor({
    chromeApi,
    scanDelayMs: 0,
    analyze: ({ url }) => new Promise((resolve) => pending.push({ url, resolve }))
  });
  monitor.setSettings(DEFAULT_SETTINGS);

  const urlA = 'https://phish-a.example/login';
  const urlB = 'https://phish-b.example/login';
  state.tabUrls.set(101, urlA);
  state.tabUrls.set(102, urlB);
  const runA = monitor.handleTabUpdated(101, { url: urlA }, { id: 101, url: urlA });
  const runB = monitor.handleTabUpdated(102, { url: urlB }, { id: 102, url: urlB });
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(pending.length, 2);

  // Resolve the second tab first to exercise out-of-order completion.
  pending[1].resolve(resultFor(urlB, {
    verdict: 'high_risk',
    risk_level: 'critical',
    risk_score: 96
  }));
  await runB;
  pending[0].resolve(resultFor(urlA, {
    verdict: 'suspicious',
    risk_level: 'high',
    risk_score: 60
  }));
  await runA;

  assert.equal(state.updates.length, 2);
  const updateA = state.updates.find((entry) => entry.tabId === 101);
  const updateB = state.updates.find((entry) => entry.tabId === 102);
  const paramsA = parseInterstitialParams(updateA.update.url);
  const paramsB = parseInterstitialParams(updateB.update.url);
  assert.equal(paramsA.target, urlA);
  assert.equal(paramsB.target, urlB);
  assert.notEqual(paramsA.token, paramsB.token);

  assert.equal(await monitor.getPending(paramsA.token, 102), null);
  assert.equal(await monitor.getPending(paramsB.token, 101), null);
  assert.equal((await monitor.getPending(paramsA.token, 101)).assessment.verdict, 'suspicious');
  assert.equal((await monitor.getPending(paramsB.token, 102)).assessment.verdict, 'high_risk');

  const badgeA = state.badges.filter((entry) => entry.tabId === 101).at(-1);
  const badgeB = state.badges.filter((entry) => entry.tabId === 102).at(-1);
  assert.equal(badgeA.text, '!');
  assert.equal(badgeB.text, '!');

  const resultA = await monitor.getLastResult(101);
  const resultB = await monitor.getLastResult(102);
  assert.equal(resultA.checkedUrl, urlA);
  assert.equal(resultA.result.risk_assessment.verdict, 'suspicious');
  assert.equal(resultB.checkedUrl, urlB);
  assert.equal(resultB.result.risk_assessment.verdict, 'high_risk');
  assert.equal(await monitor.getLastResult(103), null, 'unrelated tab must not see either result');

  assert.equal(state.notifications.length, 2);
  const notificationForToken = (token) =>
    state.notifications.find((entry) => entry.id === `mimictrace-${token}`)?.options.message;
  assert.match(notificationForToken(paramsA.token), /suspicious/i);
  assert.match(notificationForToken(paramsB.token), /high risk/i);
});

test('refreshBadgeForPending reapplies the warning badge on the interstitial tab', async () => {
  const { chromeApi, state } = makeChrome();
  const monitor = makeMonitor(chromeApi, async () => analyzeResponse());

  await monitor.refreshBadgeForPending({
    tabId: 55,
    action: PROTECTION_ACTIONS.INTERSTITIAL
  });
  assert.equal(state.badges.filter((entry) => entry.tabId === 55).at(-1).text, '!');

  await monitor.refreshBadgeForPending({
    tabId: 56,
    action: PROTECTION_ACTIONS.ADVISORY
  });
  assert.equal(state.badges.some((entry) => entry.tabId === 56), false);
});

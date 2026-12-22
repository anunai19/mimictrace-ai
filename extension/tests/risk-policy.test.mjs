import assert from 'node:assert/strict';
import test from 'node:test';

import {
  PROTECTION_ACTIONS,
  ScanCoordinatorState,
  buildInterstitialUrl,
  classifyProtectionResult,
  isLocalBackendUrl,
  isMatchingInterstitial,
  isProtectionWarningAction,
  isScannableNavigationUrl,
  isUnknownSafetyAction,
  makeBadge,
  makeScanKey,
  makeWarningMessage,
  parseInterstitialParams
} from '../shared/risk-policy.js';

function assessment(overrides = {}) {
  return {
    risk_score: 50,
    risk_level: 'moderate',
    verdict: 'low_concern',
    verdict_reason: 'Heuristic assessment.',
    evidence_sufficiency: 'limited',
    assessment_state: 'conclusive',
    contributing_indicators: [],
    negative_indicators: [],
    evidence_summary: {},
    recommended_actions: ['Review before entering credentials.'],
    limitations: ['No page content was inspected.'],
    ...overrides
  };
}

function response(riskAssessment) {
  return {
    ok: true,
    status: 'assessed',
    result: {
      message: 'Lightweight assessment completed.',
      analysis: {
        normalized_url: 'https://example.com/',
        hostname: 'example.com',
        features: {},
        prediction: { status: 'unavailable' }
      },
      risk_assessment: riskAssessment
    }
  };
}

test('maps only existing backend warning verdicts and levels to an interstitial', () => {
  assert.equal(
    classifyProtectionResult(response(assessment({ verdict: 'suspicious' }))),
    PROTECTION_ACTIONS.INTERSTITIAL
  );
  assert.equal(
    classifyProtectionResult(response(assessment({ verdict: 'high_risk' }))),
    PROTECTION_ACTIONS.INTERSTITIAL
  );
  assert.equal(
    classifyProtectionResult(response(assessment({ risk_level: 'high' }))),
    PROTECTION_ACTIONS.INTERSTITIAL
  );
  assert.equal(
    classifyProtectionResult(response(assessment({ risk_level: 'critical' }))),
    PROTECTION_ACTIONS.INTERSTITIAL
  );
  assert.equal(
    classifyProtectionResult(response(assessment({ verdict: 'low_concern' }))),
    PROTECTION_ACTIONS.ADVISORY
  );
  assert.equal(
    classifyProtectionResult(response(assessment({ verdict: 'likely_safe' }))),
    PROTECTION_ACTIONS.ADVISORY
  );
});

test('treats inconclusive, failed, and unknown results as unknown safety', () => {
  assert.equal(
    classifyProtectionResult(response(assessment({ verdict: 'inconclusive', risk_level: 'inconclusive' }))),
    PROTECTION_ACTIONS.INCONCLUSIVE
  );
  assert.equal(classifyProtectionResult(null), PROTECTION_ACTIONS.FAILED);
  assert.equal(classifyProtectionResult({ ok: false }), PROTECTION_ACTIONS.FAILED);
  assert.equal(
    classifyProtectionResult(response(assessment({ verdict: 'unexpected_verdict' }))),
    PROTECTION_ACTIONS.UNKNOWN
  );

  assert.equal(isUnknownSafetyAction(PROTECTION_ACTIONS.INCONCLUSIVE), true);
  assert.equal(isUnknownSafetyAction(PROTECTION_ACTIONS.FAILED), true);
  assert.equal(isUnknownSafetyAction(PROTECTION_ACTIONS.UNKNOWN), true);
  assert.equal(isUnknownSafetyAction(PROTECTION_ACTIONS.ADVISORY), false);
});

test('OS warning messages are reserved for credible danger only', () => {
  const warning = makeWarningMessage(
    PROTECTION_ACTIONS.INTERSTITIAL,
    assessment({ verdict: 'high_risk', risk_level: 'critical' })
  );
  assert.match(warning, /high risk \(critical\)/i);
  assert.doesNotMatch(warning, /safe/i);

  for (const action of [
    PROTECTION_ACTIONS.ADVISORY,
    PROTECTION_ACTIONS.FAILED,
    PROTECTION_ACTIONS.INCONCLUSIVE,
    PROTECTION_ACTIONS.UNKNOWN
  ]) {
    assert.equal(isProtectionWarningAction(action), false);
    assert.equal(makeWarningMessage(action, null), '');
  }

  assert.equal(isProtectionWarningAction(PROTECTION_ACTIONS.INTERSTITIAL), true);
  assert.equal(makeBadge(PROTECTION_ACTIONS.INTERSTITIAL), '!');
  assert.equal(makeBadge(PROTECTION_ACTIONS.ADVISORY), '');
});

test('unknown-safety results keep a quiet question-mark badge', () => {
  for (const action of [
    PROTECTION_ACTIONS.FAILED,
    PROTECTION_ACTIONS.INCONCLUSIVE,
    PROTECTION_ACTIONS.UNKNOWN
  ]) {
    assert.equal(makeBadge(action), '?');
  }
});

test('excludes local backend and browser-internal destinations from scanning', () => {
  assert.equal(isLocalBackendUrl('http://127.0.0.1:5000/api/analyze/lite'), true);
  assert.equal(isLocalBackendUrl('http://localhost:5000/'), true);
  assert.equal(isLocalBackendUrl('http://127.0.0.1:8000/analyze'), true);
  assert.equal(isLocalBackendUrl('http://localhost:8000/'), true);
  assert.equal(isLocalBackendUrl('http://example.com:5000/'), false);
  assert.equal(isScannableNavigationUrl('http://127.0.0.1:5000/'), false);
  assert.equal(isScannableNavigationUrl('http://127.0.0.1:8000/'), false);
  assert.equal(isScannableNavigationUrl('chrome://settings'), false);
  assert.equal(isScannableNavigationUrl('chrome-extension://abc/ui/interstitial.html'), false);
  assert.equal(isScannableNavigationUrl('https://example.com/login'), true);
});

test('scan keys are stable for equivalent URLs and scoped to a tab', () => {
  const first = makeScanKey('HTTP://EXAMPLE.COM:80/login?a=1#frag', 7);
  const second = makeScanKey('http://example.com/login?a=1#frag', 7);
  assert.equal(first, second);
  assert.notEqual(first, makeScanKey('http://example.com/login?a=1#frag', 8));
  assert.equal(makeScanKey('javascript:alert(1)', 7), null);
});

test('coordinator deduplicates scans and honors temporary proceed approvals', () => {
  const state = new ScanCoordinatorState({
    rescanMs: 1000,
    approvalMs: 5000,
    limit: 10
  });
  const key = makeScanKey('https://phish.example/login', 3);

  assert.equal(state.shouldSkip(key, 1000), false);
  state.noteScan(key, 1000);
  assert.equal(state.shouldSkip(key, 1500), true);
  assert.equal(state.shouldSkip(key, 2100), false);

  state.approve(key, 2100);
  assert.equal(state.isApproved(key, 3000), true);
  assert.equal(state.shouldSkip(key, 3000), true);
  assert.equal(state.isApproved(key, 7101), false);
});

test('interstitial tokens and normalized targets must match before proceeding', () => {
  const targetUrl = 'https://phish.example/login';
  const url = buildInterstitialUrl(
    'chrome-extension://abc/ui/interstitial.html',
    'token-1',
    targetUrl
  );
  const params = parseInterstitialParams(url);
  const record = { token: 'token-1', targetUrl, tabId: 4 };

  assert.equal(params.token, 'token-1');
  assert.equal(params.target, targetUrl);
  assert.equal(isMatchingInterstitial(record, params), true);
  assert.equal(
    isMatchingInterstitial(record, { token: 'other', target: targetUrl }),
    false
  );
  assert.equal(
    isMatchingInterstitial(record, { token: 'token-1', target: 'https://safe.example/' }),
    false
  );
});

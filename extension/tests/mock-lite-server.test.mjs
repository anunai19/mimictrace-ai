import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';

import { validateLiteResponse } from '../background/api-client.js';
import {
  PROTECTION_ACTIONS,
  classifyProtectionResult
} from '../shared/risk-policy.js';
import {
  LITE_ENDPOINT,
  MOCK_BACKEND_HOST,
  MOCK_BACKEND_PORT,
  MOCK_ENABLE_FLAG,
  MOCK_MARKER,
  MOCK_PAGE_PORT,
  TEST_URLS,
  createMockServers,
  hasExplicitOptIn
} from './mock-lite-server.mjs';

function send(port, method, pathname, body) {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? null : JSON.stringify(body);
    const request = http.request(
      {
        host: '127.0.0.1',
        port,
        method,
        path: pathname,
        headers: payload
          ? {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(payload)
            }
          : {}
      },
      (response) => {
        const chunks = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          let json;
          try {
            json = JSON.parse(text);
          } catch {
            json = null;
          }
          resolve({
            status: response.statusCode,
            headers: response.headers,
            text,
            json
          });
        });
      }
    );

    request.on('error', reject);
    if (payload) request.write(payload);
    request.end();
  });
}

const PAGE_EXPECTATIONS = new Map([
  [TEST_URLS.LIKELY_SAFE, {
    title: 'Controlled likely-safe test page',
    bodyPattern: /quiet likely-safe result/
  }],
  [TEST_URLS.LOW_CONCERN, {
    title: 'Controlled low-concern test page',
    bodyPattern: /quiet low-concern result/
  }],
  [TEST_URLS.SUSPICIOUS, {
    title: 'Controlled suspicious test page',
    bodyPattern: /suspicious warning and interstitial/
  }],
  [TEST_URLS.HIGH_RISK, {
    title: 'Controlled high-risk test page',
    bodyPattern: /high-risk warning and interstitial/
  }],
  [TEST_URLS.INCONCLUSIVE, {
    title: 'Controlled inconclusive test page',
    bodyPattern: /Safety should remain unknown/
  }],
  [TEST_URLS.FAILED, {
    title: 'Controlled failed-check test page',
    bodyPattern: /return HTTP 503/
  }]
]);

const API_EXPECTATIONS = [
  { url: TEST_URLS.LIKELY_SAFE, status: 200, verdict: 'likely_safe', riskLevel: 'low' },
  { url: TEST_URLS.LOW_CONCERN, status: 200, verdict: 'low_concern', riskLevel: 'low' },
  { url: TEST_URLS.SUSPICIOUS, status: 200, verdict: 'suspicious', riskLevel: 'high' },
  { url: TEST_URLS.HIGH_RISK, status: 200, verdict: 'high_risk', riskLevel: 'critical' },
  { url: TEST_URLS.INCONCLUSIVE, status: 200, verdict: 'inconclusive', riskLevel: 'inconclusive' },
  { url: TEST_URLS.FAILED, status: 503, errorPattern: /forced failed check/i }
];

test('mock backend requires explicit opt-in', () => {
  assert.equal(hasExplicitOptIn([]), false);
  assert.equal(hasExplicitOptIn(['--some-other-flag']), false);
  assert.equal(hasExplicitOptIn([MOCK_ENABLE_FLAG]), true);
});

test('CLI keeps the mocked API on 5000 and harmless pages on 5001', () => {
  assert.equal(MOCK_BACKEND_HOST, '127.0.0.1');
  assert.equal(MOCK_BACKEND_PORT, 5000);
  assert.equal(MOCK_PAGE_PORT, 5001);
  assert.equal(LITE_ENDPOINT, '/api/analyze/lite');

  for (const url of Object.values(TEST_URLS)) {
    const parsed = new URL(url);
    assert.equal(parsed.hostname, MOCK_BACKEND_HOST);
    assert.equal(parsed.port, String(MOCK_PAGE_PORT));
  }
});

test('controlled high-risk mock is valid and classifies as an interstitial', async () => {
  const servers = createMockServers();
  const { backendPort } = await servers.start();

  try {
    const response = await send(
      backendPort,
      'POST',
      '/api/analyze/lite',
      { url: TEST_URLS.HIGH_RISK }
    );

    assert.equal(response.status, 200);
    assert.equal(response.headers['x-mimictrace-test-mock'], MOCK_MARKER);
    assert.match(response.text, new RegExp(MOCK_MARKER));

    const validated = validateLiteResponse(response.json);
    const assessment = validated.risk_assessment;
    assert.equal(assessment.verdict, 'high_risk');
    assert.equal(assessment.risk_level, 'critical');
    assert.equal(assessment.assessment_state, 'complete');
    assert.equal(assessment.evidence_sufficiency, 'sufficient');
    assert.ok(assessment.verdict_reason);
    assert.equal(assessment.contributing_indicators.length > 0, true);
    assert.equal(assessment.recommended_actions.length > 0, true);
    assert.equal(assessment.limitations.length > 0, true);
    assert.equal('confidence' in assessment, false);

    assert.equal(
      classifyProtectionResult({ ok: true, result: validated }),
      PROTECTION_ACTIONS.INTERSTITIAL
    );
  } finally {
    await servers.close();
  }
});

test('controlled quiet and suspicious mocks classify without changing production logic', async () => {
  const cases = [
    { url: TEST_URLS.LIKELY_SAFE, verdict: 'likely_safe', action: PROTECTION_ACTIONS.ADVISORY },
    { url: TEST_URLS.LOW_CONCERN, verdict: 'low_concern', action: PROTECTION_ACTIONS.ADVISORY },
    { url: TEST_URLS.SUSPICIOUS, verdict: 'suspicious', action: PROTECTION_ACTIONS.INTERSTITIAL }
  ];
  const servers = createMockServers();
  const { backendPort } = await servers.start();

  try {
    for (const entry of cases) {
      const response = await send(backendPort, 'POST', '/api/analyze/lite', {
        url: entry.url
      });
      assert.equal(response.status, 200);
      assert.equal(response.headers['x-mimictrace-test-mock'], MOCK_MARKER);

      const validated = validateLiteResponse(response.json);
      assert.equal(validated.risk_assessment.verdict, entry.verdict);
      assert.equal(validated.risk_assessment.assessment_state, 'complete');
      assert.equal(validated.risk_assessment.evidence_sufficiency, 'sufficient');
      assert.equal(
        classifyProtectionResult({ ok: true, result: validated }),
        entry.action
      );
      assert.match(validated.risk_assessment.verdict_reason, /CONTROLLED TEST/);
    }
  } finally {
    await servers.close();
  }
});

test('controlled inconclusive and failed mocks remain unknown safety', async () => {
  const servers = createMockServers();
  const { backendPort } = await servers.start();

  try {
    const inconclusive = await send(
      backendPort,
      'POST',
      '/api/analyze/lite',
      { url: TEST_URLS.INCONCLUSIVE }
    );
    assert.equal(inconclusive.status, 200);
    const validatedInconclusive = validateLiteResponse(inconclusive.json);
    assert.equal(
      classifyProtectionResult({ ok: true, result: validatedInconclusive }),
      PROTECTION_ACTIONS.INCONCLUSIVE
    );

    const failed = await send(
      backendPort,
      'POST',
      '/api/analyze/lite',
      { url: TEST_URLS.FAILED }
    );
    assert.equal(failed.status, 503);
    assert.equal(failed.headers['x-mimictrace-test-mock'], MOCK_MARKER);
    assert.equal(failed.json.success, false);
    assert.match(failed.json.error, /safety is unknown/i);
  } finally {
    await servers.close();
  }
});

test('unlisted URLs never receive a controlled high-risk assessment', async () => {
  const servers = createMockServers();
  const { backendPort, pagePort } = await servers.start();

  try {
    const backend = await send(
      backendPort,
      'POST',
      '/api/analyze/lite',
      { url: `http://127.0.0.1:${pagePort}/not-listed` }
    );
    assert.equal(backend.status, 404);
    assert.equal(backend.json.success, false);
    assert.equal(backend.json.mock_marker, MOCK_MARKER);
    assert.doesNotMatch(backend.text, /high_risk/);

    const wrongEndpoint = await send(backendPort, 'GET', '/');
    assert.equal(wrongEndpoint.status, 404);
    assert.match(wrongEndpoint.text, /only POST \/api\/analyze\/lite is mocked/);
    assert.equal(wrongEndpoint.headers['x-mimictrace-test-mock'], MOCK_MARKER);

    const page = await send(pagePort, 'GET', '/not-listed');
    assert.equal(page.status, 404);
  } finally {
    await servers.close();
  }
});

test('all six test pages return their own harmless HTML on the page port', async () => {
  const servers = createMockServers();
  const { pagePort } = await servers.start();

  try {
    for (const [url, expected] of PAGE_EXPECTATIONS) {
      const pathname = new URL(url).pathname;
      const response = await send(pagePort, 'GET', pathname);

      assert.equal(response.status, 200, `${pathname} must return HTTP 200`);
      assert.match(response.headers['content-type'], /^text\/html/);
      assert.equal(response.headers['x-mimictrace-test-mock'], MOCK_MARKER);
      assert.match(response.text, new RegExp(`<title>${expected.title}</title>`));
      assert.match(response.text, /Harmless local page/);
      assert.match(response.text, expected.bodyPattern);
      assert.doesNotMatch(response.text, /only POST \/api\/analyze\/lite is mocked/);
      assert.doesNotMatch(response.text, /<script|<form|src=|document\.cookie/i);
      assert.doesNotMatch(response.text, /https?:\/\/(?!127\.0\.0\.1)/i);
    }

    assert.equal(servers.backendServer.address().address, '127.0.0.1');
    assert.equal(servers.pageServer.address().address, '127.0.0.1');
  } finally {
    await servers.close();
  }
});

test('mock API returns controlled JSON for all six page URLs', async () => {
  const servers = createMockServers();
  const { backendPort } = await servers.start();

  try {
    for (const expected of API_EXPECTATIONS) {
      const response = await send(backendPort, 'POST', LITE_ENDPOINT, {
        url: expected.url
      });

      assert.equal(response.status, expected.status, `${expected.url} status`);
      assert.equal(response.headers['x-mimictrace-test-mock'], MOCK_MARKER);

      if (expected.errorPattern) {
        assert.equal(response.json.success, false);
        assert.match(response.json.error, expected.errorPattern);
        assert.equal(response.json.mock_marker, MOCK_MARKER);
        continue;
      }

      const validated = validateLiteResponse(response.json);
      const assessment = validated.risk_assessment;
      assert.equal(validated.analysis.normalized_url, expected.url);
      assert.equal(assessment.verdict, expected.verdict);
      assert.equal(assessment.risk_level, expected.riskLevel);
      assert.equal(assessment.assessment_state,
        expected.verdict === 'inconclusive' ? 'inconclusive' : 'complete');
      assert.equal(assessment.evidence_sufficiency,
        expected.verdict === 'inconclusive' ? 'limited' : 'sufficient');
      assert.equal(assessment.evidence_summary.mock_marker, MOCK_MARKER);
      assert.match(assessment.verdict_reason, /CONTROLLED TEST/);
      assert.equal('confidence' in assessment, false);
    }
  } finally {
    await servers.close();
  }
});

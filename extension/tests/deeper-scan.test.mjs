import test from 'node:test';
import assert from 'node:assert/strict';

import {
  analyzeDeeper,
  buildDeeperGatewayEndpoint,
  ApiClientError
} from '../background/api-client.js';

function makeDeeperPayload(verdict = 'likely_safe', riskLevel = 'low', riskScore = 0) {
  return {
    success: true,
    message: 'Deeper multi-source assessment completed.',
    analysis: {
      normalized_url: 'https://example.com',
      hostname: 'example.com',
      features: { uses_https: 1 },
      prediction: { status: 'available', label: 'legitimate', is_phishing: false }
    },
    risk_assessment: {
      risk_score: riskScore,
      risk_level: riskLevel,
      verdict,
      verdict_reason: 'Test verdict reason.',
      evidence_sufficiency: verdict === 'inconclusive' ? 'limited' : 'sufficient',
      assessment_state: verdict === 'inconclusive' ? 'inconclusive' : 'conclusive',
      contributing_indicators: [],
      negative_indicators: [],
      evidence_summary: {
        source_statuses: {
          brand: 'observed',
          dns: 'observed',
          domain: 'observed',
          html: 'observed',
          relationships: 'observed',
          tls: 'observed',
          visual: 'not_run'
        }
      },
      recommended_actions: [],
      limitations: []
    }
  };
}

test('buildDeeperGatewayEndpoint targets /api/analyze/deeper on production gateway', () => {
  assert.equal(
    buildDeeperGatewayEndpoint(),
    'https://mimictrace-ai-gateway.onrender.com/api/analyze/deeper'
  );
});

test('analyzeDeeper returns validated deeper response without sending API key headers', async () => {
  let captured = null;
  const fetchImpl = async (url, options) => {
    captured = { url, options };
    return {
      ok: true,
      status: 200,
      json: async () => makeDeeperPayload('likely_safe', 'low', 0)
    };
  };

  const res = await analyzeDeeper({ url: 'https://example.com', fetchImpl });
  assert.equal(res.ok, true);
  assert.equal(res.mode, 'deeper');
  assert.equal(res.result.risk_assessment.verdict, 'likely_safe');
  assert.equal(captured.url, 'https://mimictrace-ai-gateway.onrender.com/api/analyze/deeper');
  assert.equal(captured.options.method, 'POST');
  assert.equal('X-API-Key' in captured.options.headers, false);
  assert.equal(res.result.risk_assessment.evidence_summary.source_statuses.dns, 'observed');
});

test('analyzeDeeper preserves suspicious and inconclusive verdicts', async () => {
  for (const [verdict, level, score] of [
    ['suspicious', 'high', 60],
    ['inconclusive', 'inconclusive', 0]
  ]) {
    const fetchImpl = async () => ({
      ok: true,
      status: 200,
      json: async () => makeDeeperPayload(verdict, level, score)
    });
    const res = await analyzeDeeper({ url: 'https://example.com', fetchImpl });
    assert.equal(res.result.risk_assessment.verdict, verdict);
  }
});

test('analyzeDeeper throws ApiClientError on HTTP error, timeout, and network failure', async () => {
  await assert.rejects(
    () =>
      analyzeDeeper({
        url: 'https://example.com',
        fetchImpl: async () => ({ ok: false, status: 502, json: async () => ({}) })
      }),
    (err) => err instanceof ApiClientError && err.code === 'HTTP_ERROR'
  );

  await assert.rejects(
    () =>
      analyzeDeeper({
        url: 'https://example.com',
        fetchImpl: async () => {
          throw new Error('network down');
        }
      }),
    (err) => err instanceof ApiClientError && err.code === 'BACKEND_UNAVAILABLE'
  );

  await assert.rejects(
    () =>
      analyzeDeeper({
        url: 'https://example.com',
        timeoutMs: 250,
        fetchImpl: async (_url, { signal }) =>
          new Promise((_resolve, reject) => {
            signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
          })
      }),
    (err) => err instanceof ApiClientError && err.code === 'TIMEOUT'
  );
});

test('analyzeDeeper rejects invalid URL before calling fetch', async () => {
  let called = false;
  await assert.rejects(
    () =>
      analyzeDeeper({
        url: 'javascript:alert(1)',
        fetchImpl: async () => {
          called = true;
          return { ok: true, status: 200, json: async () => makeDeeperPayload() };
        }
      }),
    (err) => err instanceof ApiClientError && err.code === 'INVALID_INPUT'
  );
  assert.equal(called, false);
});

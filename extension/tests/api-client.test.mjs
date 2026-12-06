import assert from 'node:assert/strict';
import test from 'node:test';

import {
  analyzeLite,
  buildLiteEndpoint,
  validateLiteResponse
} from '../background/api-client.js';

function makeAssessment(overrides = {}) {
  return {
    risk_score: 25,
    risk_level: 'low',
    verdict: 'low_concern',
    verdict_reason: 'Limited URL evidence produced a low-concern result.',
    evidence_sufficiency: 'limited',
    assessment_state: 'conclusive',
    contributing_indicators: [],
    negative_indicators: [],
    evidence_summary: {},
    recommended_actions: ['Review the destination before entering credentials.'],
    limitations: ['No page content was inspected.'],
    ...overrides
  };
}

function makePayload(overrides = {}) {
  return {
    success: true,
    message: 'Lightweight assessment completed.',
    analysis: {
      normalized_url: 'https://example.com/login',
      hostname: 'example.com',
      features: { uses_https: 1 },
      prediction: { status: 'unavailable' }
    },
    risk_assessment: makeAssessment(),
    ...overrides
  };
}

function jsonResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload
  };
}

function rejectsWithCode(promise, code) {
  return assert.rejects(promise, (error) => {
    assert.equal(error.code, code);
    return true;
  });
}

test('buildLiteEndpoint uses the configured local origin', () => {
  assert.equal(
    buildLiteEndpoint('http://127.0.0.1:5000'),
    'http://127.0.0.1:5000/api/analyze/lite'
  );
  assert.equal(
    buildLiteEndpoint('http://localhost:5000/'),
    'http://localhost:5000/api/analyze/lite'
  );
});

test('analyzeLite returns a validated success response', async () => {
  const payload = makePayload();
  let request;

  const fetchImpl = async (url, options) => {
    request = { url, options };
    return jsonResponse(payload);
  };

  const result = await analyzeLite({
    url: 'example.com/login',
    fetchImpl
  });

  assert.equal(result.ok, true);
  assert.equal(result.status, 'assessed');
  assert.equal(result.decision, 'assessed');
  assert.equal(result.checkedUrl, 'https://example.com/login');
  assert.equal(result.backendOrigin, 'http://127.0.0.1:5000');
  assert.equal(result.result.risk_assessment.verdict, 'low_concern');
  assert.equal('confidence' in result.result.risk_assessment, false);

  assert.equal(request.url, 'http://127.0.0.1:5000/api/analyze/lite');
  assert.equal(request.options.method, 'POST');
  assert.equal(request.options.headers['Content-Type'], 'application/json');
  assert.equal(request.options.headers.Accept, 'application/json');
  assert.equal(
    request.options.body,
    JSON.stringify({ url: 'https://example.com/login' })
  );
  assert.ok(request.options.signal instanceof AbortSignal);
});

test('analyzeLite reports an unavailable backend as an error, not safe', async () => {
  const fetchImpl = async () => {
    throw new TypeError('Failed to fetch');
  };

  await rejectsWithCode(
    analyzeLite({ url: 'https://example.com', fetchImpl }),
    'BACKEND_UNAVAILABLE'
  );
});

test('analyzeLite reports timeout handling', async () => {
  const fetchImpl = (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => {
      const error = new Error('aborted');
      error.name = 'AbortError';
      reject(error);
    }, { once: true });
  });

  await rejectsWithCode(
    analyzeLite({
      url: 'https://example.com',
      timeoutMs: 20,
      fetchImpl
    }),
    'TIMEOUT'
  );
});

test('analyzeLite reports HTTP errors', async () => {
  const fetchImpl = async () => jsonResponse({}, 503);

  await assert.rejects(
    analyzeLite({ url: 'https://example.com', fetchImpl }),
    (error) => {
      assert.equal(error.code, 'HTTP_ERROR');
      assert.equal(error.details.status, 503);
      return true;
    }
  );
});

test('analyzeLite reports invalid JSON', async () => {
  const fetchImpl = async () => ({
    ok: true,
    status: 200,
    json: async () => {
      throw new SyntaxError('Unexpected token');
    }
  });

  await rejectsWithCode(
    analyzeLite({ url: 'https://example.com', fetchImpl }),
    'INVALID_JSON'
  );
});

test('analyzeLite rejects malformed or unsuccessful payloads', async () => {
  const malformed = makePayload({
    risk_assessment: { risk_score: 101 }
  });
  const unsuccessful = { success: false, error: 'Backend failed.' };

  await rejectsWithCode(
    analyzeLite({
      url: 'https://example.com',
      fetchImpl: async () => jsonResponse(malformed)
    }),
    'INVALID_RESPONSE'
  );

  await rejectsWithCode(
    analyzeLite({
      url: 'https://example.com',
      fetchImpl: async () => jsonResponse(unsuccessful)
    }),
    'INVALID_RESPONSE'
  );
});

test('validateLiteResponse preserves inconclusive assessments', () => {
  const payload = makePayload({
    risk_assessment: makeAssessment({
      risk_score: 0,
      risk_level: 'inconclusive',
      verdict: 'inconclusive',
      evidence_sufficiency: 'limited',
      assessment_state: 'inconclusive'
    })
  });

  const result = validateLiteResponse(payload);
  assert.equal(result.risk_assessment.verdict, 'inconclusive');
  assert.equal(result.risk_assessment.assessment_state, 'inconclusive');
});

test('analyzeLite rejects invalid input before making a request', async () => {
  let called = false;
  const fetchImpl = async () => {
    called = true;
    return jsonResponse(makePayload());
  };

  await rejectsWithCode(
    analyzeLite({ url: 'javascript:alert(1)', fetchImpl }),
    'INVALID_URL'
  );
  await rejectsWithCode(
    analyzeLite({
      url: 'https://example.com',
      backendOrigin: 'http://example.com:5000',
      fetchImpl
    }),
    'INVALID_BACKEND_ORIGIN'
  );
  assert.equal(called, false);
});

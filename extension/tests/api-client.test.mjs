import assert from 'node:assert/strict';
import test from 'node:test';

import {
  analyzeLite,
  buildGatewayEndpoint,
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

test('buildGatewayEndpoint uses local development or production HTTPS gateway origins', () => {
  assert.equal(
    buildGatewayEndpoint('http://127.0.0.1:8000'),
    'http://127.0.0.1:8000/analyze'
  );
  assert.equal(
    buildGatewayEndpoint('http://localhost:8000/'),
    'http://localhost:8000/analyze'
  );
  assert.equal(
    buildGatewayEndpoint('https://gateway.example.com'),
    'https://gateway.example.com/analyze'
  );
});

test('analyzeLite returns a validated success response from the gateway', async () => {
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
  assert.equal(result.backendOrigin, 'https://mimictrace-ai-gateway.onrender.com');
  assert.equal(result.result.risk_assessment.verdict, 'low_concern');
  assert.equal('confidence' in result.result.risk_assessment, false);

  assert.equal(request.url, 'https://mimictrace-ai-gateway.onrender.com/analyze');
  assert.equal(request.options.method, 'POST');
  assert.equal(request.options.headers['Content-Type'], 'application/json');
  assert.equal(request.options.headers.Accept, 'application/json');
  assert.equal(
    request.options.body,
    JSON.stringify({ url: 'https://example.com/login' })
  );
  assert.ok(request.options.signal instanceof AbortSignal);
  assert.equal(
    request.options.headers['X-API-Key'],
    undefined,
    'extension must not send a backend API key'
  );
});

test('analyzeLite reports an unavailable gateway as an error, not safe', async () => {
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

test('analyzeLite reports HTTP errors from the gateway', async () => {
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

test('analyzeLite reports gateway 429 rate limit', async () => {
  const fetchImpl = async () => jsonResponse({}, 429);

  await assert.rejects(
    analyzeLite({ url: 'https://example.com', fetchImpl }),
    (error) => {
      assert.equal(error.code, 'HTTP_ERROR');
      assert.equal(error.details.status, 429);
      return true;
    }
  );
});

test('analyzeLite reports gateway 502/504 errors', async () => {
  for (const status of [502, 504]) {
    const fetchImpl = async () => jsonResponse({}, status);
    await assert.rejects(
      analyzeLite({ url: 'https://example.com', fetchImpl }),
      (error) => {
        assert.equal(error.code, 'HTTP_ERROR');
        assert.equal(error.details.status, status);
        return true;
      }
    );
  }
});

test('analyzeLite reports invalid JSON from the gateway', async () => {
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

test('analyzeLite rejects malformed or unsuccessful payloads from the gateway', async () => {
  const malformed = makePayload({
    risk_assessment: { risk_score: 101 }
  });
  const unsuccessful = { success: false, error: 'Gateway failed.' };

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
      gatewayOrigin: 'http://example.com:8000',
      fetchImpl
    }),
    'INVALID_GATEWAY_ORIGIN'
  );
  assert.equal(called, false);
});

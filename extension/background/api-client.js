import {
  DEFAULT_BACKEND_ORIGIN,
  DEFAULT_GATEWAY_ORIGIN,
  DEEPER_ENDPOINT_PATH,
  DEEPER_TIMEOUT_MS,
  DEFAULT_TIMEOUT_MS,
  GATEWAY_ANALYZE_PATH,
  RISK_ASSESSMENT_KEYS,
  clampTimeoutMs,
  isPlainObject
} from '../shared/protocol.js';
import {
  UrlPolicyError,
  normalizeBackendOrigin,
  normalizeGatewayOrigin,
  normalizeUrl
} from '../shared/url-policy.js';

const RISK_STRING_KEYS = [
  'risk_level',
  'verdict',
  'verdict_reason',
  'evidence_sufficiency',
  'assessment_state'
];
const RISK_ARRAY_KEYS = [
  'contributing_indicators',
  'negative_indicators',
  'recommended_actions',
  'limitations'
];

export class ApiClientError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.details = details;
  }
}

export function buildGatewayEndpoint(gatewayOrigin = DEFAULT_GATEWAY_ORIGIN) {
  return `${normalizeGatewayOrigin(gatewayOrigin)}${GATEWAY_ANALYZE_PATH}`;
}

export function validateLiteResponse(payload) {
  if (!isPlainObject(payload)) {
    throw new ApiClientError(
      'INVALID_RESPONSE',
      'The backend response was not a JSON object.'
    );
  }

  if (payload.success !== true) {
    const backendMessage =
      typeof payload.error === 'string' && payload.error
        ? payload.error
        : 'The backend reported an unsuccessful analysis.';
    throw new ApiClientError('INVALID_RESPONSE', backendMessage);
  }
  if (typeof payload.message !== 'string' || !payload.message) {
    throw new ApiClientError(
      'INVALID_RESPONSE',
      'The backend response did not include a status message.'
    );
  }

  const analysis = payload.analysis;
  if (!isPlainObject(analysis)) {
    throw new ApiClientError(
      'INVALID_RESPONSE',
      'The backend response did not include an analysis object.'
    );
  }
  if (typeof analysis.normalized_url !== 'string' || !analysis.normalized_url) {
    throw new ApiClientError(
      'INVALID_RESPONSE',
      'The backend response did not include a normalized URL.'
    );
  }
  if (typeof analysis.hostname !== 'string' || !analysis.hostname) {
    throw new ApiClientError(
      'INVALID_RESPONSE',
      'The backend response did not include a hostname.'
    );
  }
  if (!isPlainObject(analysis.features)) {
    throw new ApiClientError(
      'INVALID_RESPONSE',
      'The backend response did not include URL features.'
    );
  }
  if (!Object.prototype.hasOwnProperty.call(analysis, 'prediction')) {
    throw new ApiClientError(
      'INVALID_RESPONSE',
      'The backend response did not include a prediction field.'
    );
  }

  const assessment = payload.risk_assessment;
  if (!isPlainObject(assessment)) {
    throw new ApiClientError(
      'INVALID_RESPONSE',
      'The backend response did not include a risk assessment.'
    );
  }
  for (const key of RISK_ASSESSMENT_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(assessment, key)) {
      throw new ApiClientError(
        'INVALID_RESPONSE',
        `The risk assessment is missing "${key}".`
      );
    }
  }
  if (
    !Number.isInteger(assessment.risk_score) ||
    assessment.risk_score < 0 ||
    assessment.risk_score > 100
  ) {
    throw new ApiClientError(
      'INVALID_RESPONSE',
      'The risk score was not an integer from 0 to 100.'
    );
  }
  for (const key of RISK_STRING_KEYS) {
    if (typeof assessment[key] !== 'string') {
      throw new ApiClientError(
        'INVALID_RESPONSE',
        `The risk assessment field "${key}" was not text.`
      );
    }
  }
  for (const key of RISK_ARRAY_KEYS) {
    if (!Array.isArray(assessment[key])) {
      throw new ApiClientError(
        'INVALID_RESPONSE',
        `The risk assessment field "${key}" was not a list.`
      );
    }
  }
  if (!isPlainObject(assessment.evidence_summary)) {
    throw new ApiClientError(
      'INVALID_RESPONSE',
      'The risk assessment evidence summary was not an object.'
    );
  }

  const cleanAssessment = {};
  for (const key of RISK_ASSESSMENT_KEYS) {
    cleanAssessment[key] = assessment[key];
  }

  return {
    success: true,
    message: payload.message,
    analysis: {
      normalized_url: analysis.normalized_url,
      hostname: analysis.hostname,
      features: analysis.features,
      prediction: analysis.prediction
    },
    risk_assessment: cleanAssessment
  };
}

export async function analyzeLite({
  url,
  gatewayOrigin = DEFAULT_GATEWAY_ORIGIN,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  fetchImpl = globalThis.fetch
} = {}) {
  let checkedUrl;
  let normalizedOrigin;

  try {
    checkedUrl = normalizeUrl(url);
  } catch (error) {
    const message = error instanceof UrlPolicyError ? error.message : 'Invalid URL.';
    throw new ApiClientError('INVALID_URL', message);
  }

  try {
    normalizedOrigin = normalizeGatewayOrigin(gatewayOrigin);
  } catch (error) {
    const message =
      error instanceof UrlPolicyError ? error.message : 'Invalid gateway origin.';
    throw new ApiClientError('INVALID_GATEWAY_ORIGIN', message);
  }

  if (typeof fetchImpl !== 'function') {
    throw new ApiClientError(
      'FETCH_UNAVAILABLE',
      'The extension could not make a gateway request.'
    );
  }

  const effectiveTimeout = clampTimeoutMs(timeoutMs);
  const controller = new AbortController();
  let timedOut = false;
  let timer;

  try {
    timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, effectiveTimeout);

    const response = await fetchImpl(buildGatewayEndpoint(normalizedOrigin), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({ url: checkedUrl }),
      signal: controller.signal
    });

    if (!response || typeof response.ok !== 'boolean' || typeof response.json !== 'function') {
      throw new ApiClientError(
        'INVALID_RESPONSE',
        'The gateway returned an unusable response.'
      );
    }
    if (!response.ok) {
      throw new ApiClientError(
        'HTTP_ERROR',
        `The gateway returned HTTP ${response.status}.`,
        { status: response.status }
      );
    }

    let payload;
    try {
      payload = await response.json();
    } catch (error) {
      if (timedOut || error?.name === 'AbortError') {
        throw new ApiClientError(
          'TIMEOUT',
          'The gateway did not respond in time.'
        );
      }
      throw new ApiClientError(
        'INVALID_JSON',
        'The gateway did not return valid JSON.'
      );
    }

    const result = validateLiteResponse(payload);
    return {
      ok: true,
      status: 'assessed',
      decision: 'assessed',
      checkedUrl,
      backendOrigin: normalizedOrigin,
      result
    };
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }
    if (timedOut || error?.name === 'AbortError') {
      throw new ApiClientError('TIMEOUT', 'The gateway did not respond in time.');
    }
    throw new ApiClientError(
      'BACKEND_UNAVAILABLE',
      'The MimicTrace AI gateway could not be reached.',
      { cause: error?.message }
    );
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}


export function buildDeeperGatewayEndpoint(gatewayOrigin = DEFAULT_GATEWAY_ORIGIN) {
  return `${normalizeGatewayOrigin(gatewayOrigin)}${DEEPER_ENDPOINT_PATH}`;
}

export function validateDeeperResponse(payload) {
  return validateLiteResponse(payload);
}

export async function analyzeDeeper({
  url,
  gatewayOrigin = DEFAULT_GATEWAY_ORIGIN,
  timeoutMs = DEEPER_TIMEOUT_MS,
  fetchImpl = globalThis.fetch
} = {}) {
  let checkedUrl;
  let normalizedOrigin;
  try {
    checkedUrl = normalizeUrl(url);
    normalizedOrigin = normalizeGatewayOrigin(gatewayOrigin);
  } catch (error) {
    throw new ApiClientError(
      'INVALID_INPUT',
      error instanceof UrlPolicyError ? error.message : 'Invalid URL or gateway origin.'
    );
  }

  if (typeof fetchImpl !== 'function') {
    throw new ApiClientError(
      'FETCH_UNAVAILABLE',
      'The extension could not make a gateway request.'
    );
  }

  const endpoint = buildDeeperGatewayEndpoint(normalizedOrigin);
  const numericTimeout = typeof timeoutMs === 'number' ? timeoutMs : Number(timeoutMs);
  const effectiveTimeout = Number.isFinite(numericTimeout)
    ? Math.min(60000, Math.max(250, Math.round(numericTimeout)))
    : DEEPER_TIMEOUT_MS;

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, effectiveTimeout);

  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({ url: checkedUrl }),
      signal: controller.signal
    });

    if (!response || typeof response.ok !== 'boolean') {
      throw new ApiClientError(
        'INVALID_RESPONSE',
        'The gateway returned an unusable response.'
      );
    }

    if (!response.ok) {
      throw new ApiClientError(
        'HTTP_ERROR',
        `The gateway returned HTTP ${response.status}.`,
        { status: response.status }
      );
    }

    let payload;
    try {
      payload = await response.json();
    } catch (error) {
      if (timedOut || error?.name === 'AbortError') {
        throw new ApiClientError('TIMEOUT', 'Deeper Scan did not respond in time.');
      }
      throw new ApiClientError(
        'INVALID_JSON',
        'The gateway did not return valid JSON.'
      );
    }

    const result = validateDeeperResponse(payload);
    return {
      ok: true,
      status: 'assessed',
      decision: 'assessed',
      mode: 'deeper',
      checkedUrl,
      backendOrigin: normalizedOrigin,
      result
    };
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }
    if (timedOut || error?.name === 'AbortError') {
      throw new ApiClientError('TIMEOUT', 'Deeper Scan did not respond in time.');
    }
    throw new ApiClientError(
      'BACKEND_UNAVAILABLE',
      'The MimicTrace AI gateway could not be reached.',
      { cause: error?.message }
    );
  } finally {
    clearTimeout(timer);
  }
}

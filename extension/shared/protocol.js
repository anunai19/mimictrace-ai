export const DEFAULT_BACKEND_ORIGIN = 'http://127.0.0.1:5000';
export const DEFAULT_GATEWAY_ORIGIN = 'https://mimictrace-ai-gateway.onrender.com';
export const DEFAULT_TIMEOUT_MS = 10000;
export const MIN_TIMEOUT_MS = 250;
export const MAX_TIMEOUT_MS = 30000;
export const LITE_ENDPOINT_PATH = '/api/analyze/lite';
export const GATEWAY_ANALYZE_PATH = '/analyze';
export const DEEPER_ENDPOINT_PATH = '/api/analyze/deeper';
export const DEEPER_TIMEOUT_MS = 55000;
export const SETTINGS_KEY = 'mimictraceSettings';
export const PENDING_INTERSTITIAL_KEY = 'mimictracePendingInterstitials';
export const LAST_RESULT_KEY = 'mimictraceLastResult';

export const MESSAGE_TYPES = Object.freeze({
  CHECK_URL: 'CHECK_URL',
  CHECK_URL_DEEPER: 'CHECK_URL_DEEPER',
  GET_CONFIG: 'GET_CONFIG',
  UPDATE_CONFIG: 'UPDATE_CONFIG',
  GET_LAST_RESULT: 'GET_LAST_RESULT',
  GET_PENDING_INTERSTITIAL: 'GET_PENDING_INTERSTITIAL',
  PROCEED_INTERSTITIAL: 'PROCEED_INTERSTITIAL',
  RETURN_INTERSTITIAL: 'RETURN_INTERSTITIAL'
});

export const RISK_ASSESSMENT_KEYS = Object.freeze([
  'risk_score',
  'risk_level',
  'verdict',
  'verdict_reason',
  'evidence_sufficiency',
  'assessment_state',
  'contributing_indicators',
  'negative_indicators',
  'evidence_summary',
  'recommended_actions',
  'limitations'
]);

export const DEFAULT_SETTINGS = Object.freeze({
  backendOrigin: DEFAULT_BACKEND_ORIGIN,
  gatewayOrigin: DEFAULT_GATEWAY_ORIGIN,
  timeoutMs: DEFAULT_TIMEOUT_MS,
  autoCheckEnabled: true,
  warningsEnabled: true
});

export function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function clampTimeoutMs(value, fallback = DEFAULT_TIMEOUT_MS) {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }

  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }

  return Math.min(MAX_TIMEOUT_MS, Math.max(MIN_TIMEOUT_MS, Math.round(numeric)));
}

export function normalizeSettings(value) {
  if (!isPlainObject(value)) {
    return { ...DEFAULT_SETTINGS };
  }

  const backendOrigin =
    typeof value.backendOrigin === 'string' && value.backendOrigin.trim()
      ? value.backendOrigin.trim()
      : DEFAULT_BACKEND_ORIGIN;

  const gatewayOrigin =
    typeof value.gatewayOrigin === 'string' && value.gatewayOrigin.trim()
      ? value.gatewayOrigin.trim()
      : DEFAULT_GATEWAY_ORIGIN;

  return {
    backendOrigin,
    gatewayOrigin,
    timeoutMs: clampTimeoutMs(value.timeoutMs),
    autoCheckEnabled:
      typeof value.autoCheckEnabled === 'boolean'
        ? value.autoCheckEnabled
        : DEFAULT_SETTINGS.autoCheckEnabled,
    warningsEnabled:
      typeof value.warningsEnabled === 'boolean'
        ? value.warningsEnabled
        : DEFAULT_SETTINGS.warningsEnabled
  };
}

export function makeErrorResponse(code, message, extras = {}) {
  return {
    ok: false,
    status: 'error',
    decision: 'error',
    checkedUrl: typeof extras.checkedUrl === 'string' ? extras.checkedUrl : null,
    error: {
      code: code || 'EXTENSION_ERROR',
      message: message || 'The extension could not complete the check.'
    },
    note: 'The check failed. Safety is unknown.'
  };
}

export function isCheckUrlMessage(message) {
  return (
    isPlainObject(message) &&
    message.type === MESSAGE_TYPES.CHECK_URL &&
    typeof message.url === 'string'
  );
}

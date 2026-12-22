import { isPlainObject } from './protocol.js';
import { normalizeUrl } from './url-policy.js';

export const PROTECTION_ACTIONS = Object.freeze({
  ADVISORY: 'advisory',
  INTERSTITIAL: 'interstitial',
  INCONCLUSIVE: 'inconclusive',
  FAILED: 'failed',
  UNKNOWN: 'unknown'
});

export const WARNING_VERDICTS = Object.freeze(['suspicious', 'high_risk']);
export const WARNING_RISK_LEVELS = Object.freeze(['high', 'critical']);

const LOCAL_BACKEND_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);
const LOCAL_BACKEND_PORT = '5000';
const LOCAL_GATEWAY_PORT = '8000';

export function classifyProtectionResult(response) {
  if (
    !isPlainObject(response) ||
    response.ok !== true ||
    !isPlainObject(response.result) ||
    !isPlainObject(response.result.risk_assessment)
  ) {
    return PROTECTION_ACTIONS.FAILED;
  }

  const assessment = response.result.risk_assessment;
  const verdict = typeof assessment.verdict === 'string' ? assessment.verdict : '';
  const riskLevel = typeof assessment.risk_level === 'string' ? assessment.risk_level : '';

  if (
    verdict === 'inconclusive' ||
    riskLevel === 'inconclusive' ||
    assessment.assessment_state === 'inconclusive'
  ) {
    return PROTECTION_ACTIONS.INCONCLUSIVE;
  }

  if (WARNING_VERDICTS.includes(verdict) || WARNING_RISK_LEVELS.includes(riskLevel)) {
    return PROTECTION_ACTIONS.INTERSTITIAL;
  }

  if (verdict === 'likely_safe' || verdict === 'low_concern') {
    return PROTECTION_ACTIONS.ADVISORY;
  }

  return PROTECTION_ACTIONS.UNKNOWN;
}

export function isProtectionWarningAction(action) {
  return action === PROTECTION_ACTIONS.INTERSTITIAL;
}

export function isUnknownSafetyAction(action) {
  return (
    action === PROTECTION_ACTIONS.FAILED ||
    action === PROTECTION_ACTIONS.INCONCLUSIVE ||
    action === PROTECTION_ACTIONS.UNKNOWN
  );
}

export function isLocalBackendUrl(input) {
  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    return false;
  }
  return (
    parsed.protocol === 'http:' &&
    LOCAL_BACKEND_HOSTS.has(parsed.hostname.toLowerCase()) &&
    (parsed.port === LOCAL_BACKEND_PORT || parsed.port === LOCAL_GATEWAY_PORT)
  );
}

export function isScannableNavigationUrl(input) {
  let normalized;
  try {
    normalized = normalizeUrl(input);
  } catch {
    return false;
  }
  return !isLocalBackendUrl(normalized);
}

export function makeScanKey(input, tabId) {
  let normalized;
  try {
    normalized = normalizeUrl(input);
  } catch {
    return null;
  }
  if (!Number.isInteger(tabId) || tabId < 0) {
    return null;
  }
  return `${tabId}|${normalized}`;
}

export class ScanCoordinatorState {
  constructor({ rescanMs = 60_000, approvalMs = 10 * 60_000, limit = 300 } = {}) {
    this.rescanMs = rescanMs;
    this.approvalMs = approvalMs;
    this.limit = limit;
    this.scans = new Map();
    this.approvals = new Map();
  }

  prune(now = Date.now()) {
    for (const [key, timestamp] of this.scans) {
      if (!Number.isFinite(timestamp) || now - timestamp >= this.rescanMs) {
        this.scans.delete(key);
      }
    }
    for (const [key, timestamp] of this.approvals) {
      if (!Number.isFinite(timestamp) || now - timestamp >= this.approvalMs) {
        this.approvals.delete(key);
      }
    }
    while (this.scans.size > this.limit) {
      const oldest = this.scans.keys().next().value;
      if (oldest === undefined) break;
      this.scans.delete(oldest);
    }
    while (this.approvals.size > this.limit) {
      const oldest = this.approvals.keys().next().value;
      if (oldest === undefined) break;
      this.approvals.delete(oldest);
    }
  }

  shouldSkip(key, now = Date.now()) {
    if (!key) return true;
    this.prune(now);
    if (this.approvals.has(key)) return true;
    const last = this.scans.get(key);
    return Number.isFinite(last) && now - last < this.rescanMs;
  }

  noteScan(key, now = Date.now()) {
    if (!key) return;
    this.prune(now);
    this.scans.delete(key);
    this.scans.set(key, now);
  }

  approve(key, now = Date.now()) {
    if (!key) return;
    this.prune(now);
    this.approvals.delete(key);
    this.approvals.set(key, now);
  }

  isApproved(key, now = Date.now()) {
    if (!key) return false;
    this.prune(now);
    return this.approvals.has(key);
  }
}

export function buildInterstitialUrl(baseUrl, token, targetUrl) {
  const url = new URL(baseUrl);
  url.searchParams.set('token', token);
  url.searchParams.set('target', targetUrl);
  url.hash = '';
  return url.toString();
}

export function parseInterstitialParams(href) {
  const url = new URL(href, 'https://extension.invalid/');
  return {
    token: url.searchParams.get('token') || '',
    target: url.searchParams.get('target') || ''
  };
}

export function isMatchingInterstitial(record, params) {
  if (!isPlainObject(record) || !isPlainObject(params)) return false;
  if (!record.token || record.token !== params.token) return false;
  if (!record.targetUrl || !params.target) return false;

  let recordUrl;
  let paramUrl;
  try {
    recordUrl = normalizeUrl(record.targetUrl);
    paramUrl = normalizeUrl(params.target);
  } catch {
    return false;
  }
  return recordUrl === paramUrl;
}

export function makeWarningMessage(action, assessment) {
  // Quiet by default: OS notifications are reserved for credible danger.
  // Inconclusive, failed, unclassifiable, likely-safe, and low-concern results
  // remain available in the popup and, when applicable, on the badge.
  if (!isProtectionWarningAction(action)) return '';

  const verdict = assessment?.verdict || 'suspicious';
  const riskLevel =
    typeof assessment?.risk_level === 'string' && assessment.risk_level
      ? ` (${assessment.risk_level})`
      : '';
  return `MimicTrace warning: ${verdict.replaceAll('_', ' ')}${riskLevel} result. Open the protection page before continuing.`;
}

export function makeBadge(action) {
  if (action === PROTECTION_ACTIONS.INTERSTITIAL) return '!';
  if (isUnknownSafetyAction(action)) return '?';
  return '';
}

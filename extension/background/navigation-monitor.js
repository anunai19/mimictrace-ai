import {
  DEFAULT_SETTINGS,
  LAST_RESULT_KEY,
  PENDING_INTERSTITIAL_KEY,
  isPlainObject,
  makeErrorResponse,
  normalizeSettings
} from '../shared/protocol.js';
import { normalizeUrl } from '../shared/url-policy.js';
import {
  PROTECTION_ACTIONS,
  ScanCoordinatorState,
  buildInterstitialUrl,
  classifyProtectionResult,
  isMatchingInterstitial,
  isProtectionWarningAction,
  isScannableNavigationUrl,
  isUnknownSafetyAction,
  makeBadge,
  makeScanKey,
  makeWarningMessage,
  parseInterstitialParams
} from '../shared/risk-policy.js';
import { analyzeLite } from './api-client.js';

const PENDING_TTL_MS = 10 * 60_000;
const RESCAN_MS = 60_000;
const APPROVAL_MS = 10 * 60_000;
const NOTIFICATION_DEDUPE_MS = PENDING_TTL_MS;
const STATE_LIMIT = 300;
// Rapid redirects must not create one backend request per intermediate URL.
// A short per-tab debounce lets the newest navigation win.
export const SCAN_DEBOUNCE_MS = 200;
const BADGE_COLORS = Object.freeze({
  '!': '#c5221f',
  '?': '#f9ab00'
});

function chromeCall(chromeApi, apiName, methodName, ...args) {
  return new Promise((resolve, reject) => {
    const api = String(apiName)
      .split('.')
      .reduce((value, key) => value?.[key], chromeApi);
    const method = api?.[methodName];
    if (typeof method !== 'function') {
      resolve(undefined);
      return;
    }

    try {
      method.call(api, ...args, (result) => {
        const lastError = chromeApi?.runtime?.lastError;
        if (lastError) {
          reject(new Error(lastError.message));
          return;
        }
        resolve(result);
      });
    } catch (error) {
      reject(error);
    }
  });
}

function makeToken() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `token-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function truncate(value, max = 180) {
  const text = String(value || '');
  return text.length > max ? `${text.slice(0, max - 1)}\u2026` : text;
}

function normalizedUrlOrNull(input) {
  try {
    return normalizeUrl(input);
  } catch {
    return null;
  }
}

function hostnameOrUnknown(url) {
  try {
    return new URL(url).hostname || 'unknown';
  } catch {
    return 'unknown';
  }
}

function makeNotificationKey(tabId, targetUrl, action, assessment) {
  const scanKey = makeScanKey(targetUrl, tabId);
  if (!scanKey) return null;
  return [
    scanKey,
    action,
    typeof assessment?.verdict === 'string' ? assessment.verdict : '',
    typeof assessment?.risk_level === 'string' ? assessment.risk_level : ''
  ].join('|');
}

function unknownAssessment(reason) {
  return {
    risk_score: 0,
    risk_level: 'inconclusive',
    verdict: 'inconclusive',
    verdict_reason: reason,
    evidence_sufficiency: 'limited',
    assessment_state: 'inconclusive',
    contributing_indicators: [],
    negative_indicators: [],
    evidence_summary: {
      source_statuses: {},
      positive_signal_count: 0,
      negative_signal_count: 0
    },
    recommended_actions: [
      'Do not enter credentials or payment details until the destination is verified.',
      'Confirm the URL independently and try the check again.'
    ],
    limitations: [reason, 'The check did not complete. Safety is unknown.']
  };
}

function isFresh(record, now) {
  return (
    isPlainObject(record) &&
    typeof record.token === 'string' &&
    typeof record.targetUrl === 'string' &&
    Number.isFinite(record.createdAt) &&
    now - record.createdAt < PENDING_TTL_MS
  );
}

export class NavigationMonitor {
  constructor({
    chromeApi = globalThis.chrome,
    analyze = analyzeLite,
    state = new ScanCoordinatorState({
      rescanMs: RESCAN_MS,
      approvalMs: APPROVAL_MS,
      limit: STATE_LIMIT
    }),
    pendingStore = new Map(),
    now = () => Date.now(),
    ready = Promise.resolve(true),
    scanDelayMs = SCAN_DEBOUNCE_MS
  } = {}) {
    this.chromeApi = chromeApi;
    this.analyze = analyze;
    this.state = state;
    this.pendingStore = pendingStore;
    this.now = now;
    this.ready = ready;
    this.scanDelayMs = Math.max(0, Math.round(scanDelayMs));
    this.settings = { ...DEFAULT_SETTINGS };
    // Results are stored per tab so one tab's popup can never show another
    // tab's assessment during simultaneous navigations.
    this.lastResults = new Map();
    this.lastTabId = null;
    this.lastResultsLoaded = false;
    this.inFlight = new Set();
    this.pendingScans = new Map();
    this.generation = new Map();
    this.observedUrls = new Map();
    this.notified = new Map();
    this.installed = false;
    this.tabListener = (tabId, changeInfo, tab) => {
      this.handleTabUpdated(tabId, changeInfo, tab).catch(() => {});
    };
    this.removedListener = (tabId) => {
      this.forgetTab(tabId).catch(() => {});
    };
  }

  setSettings(value) {
    this.settings = normalizeSettings(value);
  }

  install() {
    if (this.installed || !this.chromeApi?.tabs?.onUpdated?.addListener) {
      return;
    }
    this.chromeApi.tabs.onUpdated.addListener(this.tabListener);
    this.chromeApi.tabs.onRemoved?.addListener?.(this.removedListener);
    this.installed = true;
  }

  async loadPending() {
    const session = this.chromeApi?.storage?.session;
    if (!session) return;

    try {
      const stored = await chromeCall(this.chromeApi, 'storage.session', 'get', PENDING_INTERSTITIAL_KEY);
      const records = stored?.[PENDING_INTERSTITIAL_KEY];
      if (!isPlainObject(records)) return;

      const now = this.now();
      for (const [token, record] of Object.entries(records)) {
        if (token && isFresh(record, now)) {
          this.pendingStore.set(token, record);
        }
      }
      this.prunePending();
    } catch {
      // Session storage is best-effort; the in-memory map remains authoritative.
    }
  }

  async persistPending() {
    const session = this.chromeApi?.storage?.session;
    if (!session) return;

    const records = {};
    for (const [token, record] of this.pendingStore) {
      if (isFresh(record, this.now())) {
        records[token] = record;
      }
    }

    try {
      await chromeCall(this.chromeApi, 'storage.session', 'set', {
        [PENDING_INTERSTITIAL_KEY]: records
      });
    } catch {
      // The in-memory map remains usable for this service-worker lifetime.
    }
  }

  prunePending() {
    const now = this.now();
    for (const [token, record] of this.pendingStore) {
      if (!isFresh(record, now)) {
        this.pendingStore.delete(token);
      }
    }
  }

  async forgetTab(tabId) {
    this.cancelPendingScan(tabId);
    this.generation.delete(tabId);
    this.observedUrls.delete(tabId);
    this.lastResults.delete(tabId);
    if (this.lastTabId === tabId) {
      this.lastTabId = [...this.lastResults.keys()].at(-1) ?? null;
    }

    let changed = false;
    for (const [token, record] of this.pendingStore) {
      if (record?.tabId === tabId) {
        this.pendingStore.delete(token);
        changed = true;
      }
    }
    for (const [key, record] of this.notified) {
      if (record?.tabId === tabId) {
        this.notified.delete(key);
      }
    }
    if (changed) {
      await this.persistPending();
    }
  }

  pruneNotifications(now = this.now()) {
    for (const [key, record] of this.notified) {
      if (
        !isPlainObject(record) ||
        !Number.isFinite(record.at) ||
        now - record.at >= NOTIFICATION_DEDUPE_MS
      ) {
        this.notified.delete(key);
      }
    }
  }

  shouldNotify(tabId, targetUrl, action, assessment) {
    if (!isProtectionWarningAction(action)) return false;

    const key = makeNotificationKey(tabId, targetUrl, action, assessment);
    if (!key) return false;

    const now = this.now();
    this.pruneNotifications(now);
    if (this.notified.has(key)) return false;

    this.notified.set(key, { tabId, at: now });
    return true;
  }

  shouldInspectChange(changeInfo) {
    if (!isPlainObject(changeInfo)) return false;
    if (typeof changeInfo.url === 'string' && changeInfo.url) return true;
    return changeInfo.status === 'complete';
  }

  cancelPendingScan(tabId) {
    const pending = this.pendingScans.get(tabId);
    if (!pending) return;
    if (pending.timer !== undefined) {
      clearTimeout(pending.timer);
    }
    this.pendingScans.delete(tabId);
  }

  invalidateTab(tabId) {
    this.cancelPendingScan(tabId);
    this.generation.set(tabId, (this.generation.get(tabId) || 0) + 1);
    return this.generation.get(tabId);
  }

  scheduleScan({ tabId, key, rawUrl, generation }) {
    if (this.scanDelayMs <= 0) {
      this.cancelPendingScan(tabId);
      return this.runScan({ tabId, key, rawUrl, generation });
    }

    this.cancelPendingScan(tabId);
    const pending = { key, rawUrl, generation, timer: undefined };
    pending.timer = setTimeout(() => {
      if (this.pendingScans.get(tabId) !== pending) return;
      this.pendingScans.delete(tabId);
      this.runScan({ tabId, key, rawUrl, generation }).catch(() => {});
    }, this.scanDelayMs);
    this.pendingScans.set(tabId, pending);
    return undefined;
  }

  async runScan({ tabId, key, rawUrl, generation }) {
    if (this.generation.get(tabId) !== generation) return;
    if (this.inFlight.has(key) || this.state.shouldSkip(key, this.now())) return;

    this.inFlight.add(key);
    this.state.noteScan(key, this.now());

    try {
      let response;
      try {
        response = await this.analyze({
          url: rawUrl,
          backendOrigin: this.settings.backendOrigin,
          timeoutMs: this.settings.timeoutMs
        });
      } catch (error) {
        response = makeErrorResponse(
          error?.code || 'CHECK_FAILED',
          error?.message || 'The URL check could not be completed.'
        );
      }

      // A newer navigation may have replaced this tab while the check ran.
      if (this.generation.get(tabId) !== generation) return;
      await this.applyProtectionResult({ tabId, key, rawUrl, response });
    } finally {
      this.inFlight.delete(key);
    }
  }

  async handleTabUpdated(tabId, changeInfo, tab) {
    let initialized;
    try {
      initialized = await this.ready;
    } catch {
      return;
    }
    if (initialized !== true) return;
    if (!this.settings.autoCheckEnabled) return;
    if (!this.shouldInspectChange(changeInfo)) return;

    const rawUrl = changeInfo?.url || tab?.url;
    if (typeof rawUrl !== 'string' || !rawUrl) return;

    const previousUrl = this.observedUrls.get(tabId);
    const urlChanged =
      (typeof changeInfo?.url === 'string' && changeInfo.url !== previousUrl) ||
      rawUrl !== previousUrl;
    if (!urlChanged) {
      // A load-status event for the same URL must not discard a queued or
      // running check that was started when the URL changed.
      return;
    }
    this.observedUrls.set(tabId, rawUrl);

    // A real URL change supersedes a queued or running check for this tab,
    // including internal pages and the protection interstitial itself.
    const generation = this.invalidateTab(tabId);
    if (!isScannableNavigationUrl(rawUrl)) return;

    const key = makeScanKey(rawUrl, tabId);
    if (!key || this.state.shouldSkip(key, this.now())) return;

    return this.scheduleScan({ tabId, key, rawUrl, generation });
  }

  async applyProtectionResult({ tabId, key, rawUrl, response }) {
    const action = classifyProtectionResult(response);
    const assessment = isPlainObject(response?.result?.risk_assessment)
      ? response.result.risk_assessment
      : null;
    const targetUrl = response?.checkedUrl || normalizedUrlOrNull(rawUrl);
    const timestamp = this.now();
    const token = makeToken();

    const displayAssessment =
      assessment ||
      unknownAssessment(
        response?.error?.message ||
          'The automatic check did not return a usable risk assessment.'
      );

    const result = {
      ok: true,
      status: isUnknownSafetyAction(action) ? 'unknown' : 'assessed',
      action,
      tabId,
      checkedUrl: targetUrl || 'unknown',
      backendOrigin: this.settings.backendOrigin,
      timestamp,
      result: {
        message:
          response?.message ||
          (action === PROTECTION_ACTIONS.FAILED
            ? 'Automatic check failed. Safety is unknown.'
            : 'Automatic check completed.'),
        analysis: {
          normalized_url: targetUrl || 'unknown',
          hostname: hostnameOrUnknown(targetUrl || ''),
          features: {},
          prediction: response?.result?.analysis?.prediction || { status: 'not_displayed' }
        },
        risk_assessment: displayAssessment
      }
    };

    this.lastResults.set(tabId, result);
    this.lastTabId = tabId;
    this.lastResultsLoaded = true;

    try {
      await chromeCall(this.chromeApi, 'storage.session', 'set', {
        [LAST_RESULT_KEY]: Object.fromEntries(this.lastResults)
      });
    } catch {
      // Last-result persistence is best-effort.
    }

    await this.setBadge(tabId, makeBadge(action));

    if (
      this.settings.warningsEnabled &&
      this.shouldNotify(tabId, targetUrl, action, assessment)
    ) {
      await this.createWarning({ token, action, assessment });
    }

    if (action === PROTECTION_ACTIONS.INTERSTITIAL) {
      await this.showInterstitial({ tabId, key, targetUrl, assessment, token, timestamp });
    }
  }

  async setBadge(tabId, text) {
    if (!this.chromeApi?.action?.setBadgeText) return;

    try {
      if (text && this.chromeApi.action.setBadgeBackgroundColor) {
        await chromeCall(this.chromeApi, 'action', 'setBadgeBackgroundColor', {
          color: BADGE_COLORS[text] || '#5f6368',
          tabId
        });
      }
      await chromeCall(this.chromeApi, 'action', 'setBadgeText', { text, tabId });
    } catch {
      // Badge updates must not interfere with protection behavior.
    }
  }

  async createWarning({ token, action, assessment }) {
    if (!isProtectionWarningAction(action)) return;
    if (!this.chromeApi?.notifications?.create) return;

    const message = makeWarningMessage(action, assessment);
    if (!message) return;

    const iconUrl =
      typeof this.chromeApi?.runtime?.getURL === 'function'
        ? this.chromeApi.runtime.getURL('ui/icon48.png')
        : 'ui/icon48.png';

    try {
      await chromeCall(this.chromeApi, 'notifications', 'create', `mimictrace-${token}`, {
        type: 'basic',
        iconUrl,
        title: 'MimicTrace AI warning',
        message: truncate(message),
        priority: 1
      });
    } catch {
      // Warning display failure must not be interpreted as a safe result.
    }
  }

  async showInterstitial({ tabId, key, targetUrl, assessment, token, timestamp }) {
    if (!targetUrl || !this.chromeApi?.tabs?.update) return;

    const currentTab = await this.getTab(tabId);
    if (!currentTab?.url || makeScanKey(currentTab.url, tabId) !== key) {
      return;
    }

    const record = {
      token,
      tabId,
      key,
      targetUrl,
      action: PROTECTION_ACTIONS.INTERSTITIAL,
      assessment,
      createdAt: timestamp,
      acknowledged: false
    };
    this.pendingStore.set(token, record);
    await this.persistPending();

    const baseUrl =
      typeof this.chromeApi?.runtime?.getURL === 'function'
        ? this.chromeApi.runtime.getURL('ui/interstitial.html')
        : 'chrome-extension://mimictrace/ui/interstitial.html';

    try {
      await chromeCall(this.chromeApi, 'tabs', 'update', tabId, {
        url: buildInterstitialUrl(baseUrl, token, targetUrl)
      });
    } catch {
      this.pendingStore.delete(token);
      await this.persistPending();
    }
  }

  async getTab(tabId) {
    try {
      return (await chromeCall(this.chromeApi, 'tabs', 'get', tabId)) || null;
    } catch {
      return null;
    }
  }

  async getPending(token, tabId) {
    this.prunePending();
    const record = this.pendingStore.get(token);
    if (!record) return null;

    if (!isFresh(record, this.now())) {
      this.pendingStore.delete(token);
      await this.persistPending();
      return null;
    }

    if (record.tabId !== tabId) {
      return null;
    }
    return record;
  }

  async refreshBadgeForPending(record) {
    if (!record || record.action !== PROTECTION_ACTIONS.INTERSTITIAL) return;
    await this.setBadge(record.tabId, makeBadge(record.action));
  }

  async isCurrentInterstitial(record) {
    if (!record) return false;
    const currentTab = await this.getTab(record.tabId);
    if (!currentTab?.url) return false;
    return isMatchingInterstitial(record, parseInterstitialParams(currentTab.url));
  }

  async proceed(token, tabId) {
    const record = await this.getPending(token, tabId);
    if (!record || !(await this.isCurrentInterstitial(record))) {
      return { ok: false, error: 'This protection decision has expired. Return and check the site again.' };
    }

    this.state.approve(record.key, this.now());
    record.acknowledged = true;
    this.pendingStore.delete(token);
    await this.persistPending();
    await this.setBadge(record.tabId, '');

    try {
      await chromeCall(this.chromeApi, 'tabs', 'update', record.tabId, { url: record.targetUrl });
      return { ok: true, targetUrl: record.targetUrl };
    } catch (error) {
      return { ok: false, error: error?.message || 'The site could not be opened.' };
    }
  }

  async returnToPrevious(token, tabId) {
    const record = await this.getPending(token, tabId);
    if (!record || !(await this.isCurrentInterstitial(record))) {
      return { ok: false, error: 'This protection decision has expired. You can close this tab.' };
    }

    this.state.scans.delete(record.key);
    this.state.approvals.delete(record.key);
    this.pendingStore.delete(token);
    await this.persistPending();
    await this.setBadge(record.tabId, '');

    try {
      const wentBack = await chromeCall(this.chromeApi, 'tabs', 'goBack', record.tabId);
      if (wentBack !== false) {
        return { ok: true, returned: true };
      }
    } catch {
      // Fall through to a blank tab when there is no usable history entry.
    }

    try {
      await chromeCall(this.chromeApi, 'tabs', 'update', record.tabId, { url: 'about:blank' });
      return { ok: true, returned: true };
    } catch (error) {
      return { ok: false, error: error?.message || 'The tab could not be returned.' };
    }
  }

  async loadLastResults() {
    if (this.lastResultsLoaded) return;
    this.lastResultsLoaded = true;

    try {
      const stored = await chromeCall(this.chromeApi, 'storage.session', 'get', LAST_RESULT_KEY);
      const value = stored?.[LAST_RESULT_KEY];

      // Accept the earlier single-record shape so an upgraded worker can still
      // read a result written before per-tab storage was introduced.
      if (isPlainObject(value) && Number.isInteger(value.tabId)) {
        this.lastResults.set(value.tabId, value);
        this.lastTabId = value.tabId;
      } else if (isPlainObject(value)) {
        for (const [key, record] of Object.entries(value)) {
          const storedTabId = Number(key);
          if (Number.isInteger(storedTabId) && storedTabId >= 0 && isPlainObject(record)) {
            this.lastResults.set(storedTabId, record);
          }
        }
      }
    } catch {
      // Session storage is best-effort; in-memory results remain authoritative.
    }
  }

  async getLastResult(tabId = null) {
    await this.loadLastResults();

    if (tabId !== null) {
      return this.lastResults.get(tabId) || null;
    }
    if (this.lastTabId !== null) {
      return this.lastResults.get(this.lastTabId) || null;
    }
    const newest = [...this.lastResults.values()].at(-1);
    return newest || null;
  }
}

export function shouldInspectNavigationChange(changeInfo) {
  return new NavigationMonitor().shouldInspectChange(changeInfo);
}

import {
  DEEPER_TIMEOUT_MS,
  DEFAULT_SETTINGS,
  MESSAGE_TYPES,
  SETTINGS_KEY,
  clampTimeoutMs,
  makeErrorResponse,
  normalizeSettings
} from '../shared/protocol.js';
import { normalizeBackendOrigin, normalizeGatewayOrigin } from '../shared/url-policy.js';
import { analyzeDeeper, analyzeLite } from './api-client.js';
import { NavigationMonitor } from './navigation-monitor.js';

let reportReady;
const initializationReady = new Promise((resolve) => {
  reportReady = resolve;
});

const monitor = new NavigationMonitor({ ready: initializationReady });

monitor.install();

function storageGet() {
  return new Promise((resolve, reject) => {
    chrome.storage.sync.get(SETTINGS_KEY, (items) => {
      const lastError = chrome.runtime?.lastError;
      if (lastError) {
        reject(new Error(lastError.message));
        return;
      }
      resolve(items || {});
    });
  });
}

function storageSet(value) {
  return new Promise((resolve, reject) => {
    chrome.storage.sync.set(value, () => {
      const lastError = chrome.runtime?.lastError;
      if (lastError) {
        reject(new Error(lastError.message));
        return;
      }
      resolve();
    });
  });
}

async function loadSettings() {
  const items = await storageGet();
  const stored = items[SETTINGS_KEY];

  if (!stored) {
    const settings = { ...DEFAULT_SETTINGS };
    await storageSet({ [SETTINGS_KEY]: settings });
    return settings;
  }

  return normalizeSettings(stored);
}

async function saveSettings(value) {
  const candidate = normalizeSettings(value);
  const settings = {
    backendOrigin: normalizeBackendOrigin(candidate.backendOrigin),
    gatewayOrigin: normalizeGatewayOrigin(candidate.gatewayOrigin),
    timeoutMs: clampTimeoutMs(candidate.timeoutMs),
    autoCheckEnabled: candidate.autoCheckEnabled,
    warningsEnabled: candidate.warningsEnabled
  };

  await storageSet({ [SETTINGS_KEY]: settings });
  monitor.setSettings(settings);
  return settings;
}

async function initializeMonitor() {
  const settings = await loadSettings();
  monitor.setSettings(settings);
  await monitor.loadPending();
}

initializeMonitor().then(
  () => reportReady(true),
  (error) => {
    console.error('MimicTrace initialization failed:', error);
    reportReady(false);
  }
);

function senderTabId(sender) {
  return Number.isInteger(sender?.tab?.id) && sender.tab.id >= 0 ? sender.tab.id : null;
}

async function handleMessage(message, sender) {
  if (!message || typeof message !== 'object' || Array.isArray(message)) {
    return makeErrorResponse('INVALID_MESSAGE', 'Invalid extension message.');
  }

  switch (message.type) {
    case MESSAGE_TYPES.GET_CONFIG: {
      const settings = await loadSettings();
      return { ok: true, status: 'ok', settings };
    }

    case MESSAGE_TYPES.UPDATE_CONFIG: {
      const settings = await saveSettings(message.settings);
      return { ok: true, status: 'saved', settings };
    }

    case MESSAGE_TYPES.CHECK_URL: {
      if (typeof message.url !== 'string' || !message.url.trim()) {
        return makeErrorResponse('INVALID_URL', 'A URL is required.');
      }

      const settings = await loadSettings();
      return await analyzeLite({
        url: message.url,
        gatewayOrigin: settings.gatewayOrigin,
        timeoutMs: settings.timeoutMs
      });
    }

    case MESSAGE_TYPES.CHECK_URL_DEEPER: {
      if (typeof message.url !== 'string' || !message.url.trim()) {
        return makeErrorResponse('INVALID_URL', 'A URL is required.');
      }

      const settings = await loadSettings();
      return await analyzeDeeper({
        url: message.url,
        gatewayOrigin: settings.gatewayOrigin,
        timeoutMs: DEEPER_TIMEOUT_MS
      });
    }

    case MESSAGE_TYPES.GET_LAST_RESULT: {
      const tabId = senderTabId(sender);
      const result = await monitor.getLastResult(tabId);
      if (!result) {
        return makeErrorResponse('NO_RESULT', 'No automatic check result is available for this tab.');
      }
      return { ok: true, status: 'ok', result };
    }

    case MESSAGE_TYPES.GET_PENDING_INTERSTITIAL: {
      const tabId = senderTabId(sender);
      if (tabId === null || typeof message.token !== 'string' || !message.token) {
        return makeErrorResponse('INVALID_REQUEST', 'Invalid protection page request.');
      }

      const record = await monitor.getPending(message.token, tabId);
      if (!record) {
        return makeErrorResponse('EXPIRED_DECISION', 'This protection decision has expired.');
      }

      // The interstitial page loads after the redirect. Reapply the warning
      // badge on that tab in case the browser cleared it during navigation.
      await monitor.refreshBadgeForPending(record);

      return {
        ok: true,
        status: 'ok',
        record: {
          token: record.token,
          targetUrl: record.targetUrl,
          action: record.action,
          assessment: record.assessment,
          acknowledged: record.acknowledged
        }
      };
    }

    case MESSAGE_TYPES.PROCEED_INTERSTITIAL: {
      const tabId = senderTabId(sender);
      if (tabId === null || typeof message.token !== 'string' || !message.token) {
        return makeErrorResponse('INVALID_REQUEST', 'Invalid protection decision.');
      }

      const outcome = await monitor.proceed(message.token, tabId);
      return outcome.ok
        ? { ok: true, status: 'proceeding', targetUrl: outcome.targetUrl }
        : makeErrorResponse('PROCEED_FAILED', outcome.error);
    }

    case MESSAGE_TYPES.RETURN_INTERSTITIAL: {
      const tabId = senderTabId(sender);
      if (tabId === null || typeof message.token !== 'string' || !message.token) {
        return makeErrorResponse('INVALID_REQUEST', 'Invalid protection decision.');
      }

      const outcome = await monitor.returnToPrevious(message.token, tabId);
      return outcome.ok
        ? { ok: true, status: 'returned' }
        : makeErrorResponse('RETURN_FAILED', outcome.error);
    }

    default:
      return makeErrorResponse('UNKNOWN_MESSAGE', 'Unsupported extension message.');
  }
}

chrome.runtime.onInstalled.addListener(() => {
  loadSettings().catch((error) => {
    console.error('MimicTrace settings initialization failed:', error);
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleMessage(message, sender)
    .then((response) => sendResponse(response))
    .catch((error) => {
      sendResponse(
        makeErrorResponse(
          error?.code || 'EXTENSION_ERROR',
          error?.message || 'The extension could not complete the check.'
        )
      );
    });

  return true;
});

import {
  MAX_TIMEOUT_MS,
  MESSAGE_TYPES,
  MIN_TIMEOUT_MS,
  clampTimeoutMs
} from '../shared/protocol.js';
import { normalizeBackendOrigin, normalizeGatewayOrigin } from '../shared/url-policy.js';

const byId = (id) => document.getElementById(id);

function sendMessage(message) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, (response) => {
      const lastError = chrome.runtime?.lastError;
      if (lastError) {
        reject(new Error(lastError.message));
        return;
      }
      resolve(response);
    });
  });
}

function setStatus(message, kind = 'info') {
  const element = byId('status');
  element.textContent = message;
  element.classList.remove('status-info', 'status-ok', 'status-error');
  element.classList.add(`status-${kind}`);
}

function parseTimeout(value) {
  const raw = String(value).trim();
  if (!raw) {
    throw new Error('Enter a timeout in milliseconds.');
  }

  const numeric = Number(raw);
  if (!Number.isFinite(numeric)) {
    throw new Error('The timeout must be a number.');
  }
  if (numeric < MIN_TIMEOUT_MS || numeric > MAX_TIMEOUT_MS) {
    throw new Error(
      `The timeout must be between ${MIN_TIMEOUT_MS} and ${MAX_TIMEOUT_MS} milliseconds.`
    );
  }

  return clampTimeoutMs(numeric);
}

async function loadSettings() {
  try {
    const response = await sendMessage({ type: MESSAGE_TYPES.GET_CONFIG });
    if (!response?.ok) {
      throw new Error(response?.error?.message || 'Settings are unavailable.');
    }

    byId('backend-origin').value = response.settings.backendOrigin;
    byId('gateway-origin').value = response.settings.gatewayOrigin;
    byId('timeout-ms').value = String(response.settings.timeoutMs);
    byId('auto-check').checked = response.settings.autoCheckEnabled !== false;
    byId('warnings').checked = response.settings.warningsEnabled !== false;
    setStatus('Settings loaded.', 'ok');
    byId('status-detail').textContent = 'Checks are sent from the extension service worker.';
  } catch (error) {
    setStatus('Settings could not be loaded.', 'error');
    byId('status-detail').textContent = error.message;
  }
}

async function saveSettings() {
  try {
    const backendOrigin = normalizeBackendOrigin(byId('backend-origin').value);
    const gatewayOrigin = normalizeGatewayOrigin(byId('gateway-origin').value);
    const timeoutMs = parseTimeout(byId('timeout-ms').value);
    byId('backend-origin').value = backendOrigin;
    byId('gateway-origin').value = gatewayOrigin;
    byId('timeout-ms').value = String(timeoutMs);

    const response = await sendMessage({
      type: MESSAGE_TYPES.UPDATE_CONFIG,
      settings: {
        backendOrigin,
        gatewayOrigin,
        timeoutMs,
        autoCheckEnabled: byId('auto-check').checked,
        warningsEnabled: byId('warnings').checked
      }
    });

    if (!response?.ok) {
      throw new Error(response?.error?.message || 'Settings were not saved.');
    }

    setStatus('Settings saved.', 'ok');
    byId('status-detail').textContent =
      `Gateway: ${response.settings.gatewayOrigin} - ${response.settings.timeoutMs} ms timeout`;
  } catch (error) {
    const code = error.code ? `${error.code}: ` : '';
    setStatus('Settings were not saved.', 'error');
    byId('status-detail').textContent = `${code}${error.message}`;
  }
}

byId('save-button').addEventListener('click', saveSettings);
loadSettings();

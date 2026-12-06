import { MESSAGE_TYPES } from '../shared/protocol.js';
import {
  classifyProtectionResult,
  isProtectionWarningAction,
  isUnknownSafetyAction
} from '../shared/risk-policy.js';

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

function setText(id, value) {
  const element = byId(id);
  element.textContent = value === undefined || value === null || value === ''
    ? '\u2014'
    : String(value);
}

function setStatus(message, kind = 'info') {
  const element = byId('status');
  element.textContent = message;
  element.classList.remove('status-info', 'status-ok', 'status-error');
  element.classList.add(`status-${kind}`);
}

function itemText(item) {
  if (item && typeof item === 'object') {
    if (typeof item.description === 'string' && item.description) {
      return item.description;
    }
    if (typeof item.signal_id === 'string' && item.signal_id) {
      return item.signal_id;
    }
    return JSON.stringify(item);
  }
  return String(item);
}

function renderList(id, values) {
  const list = byId(id);
  list.replaceChildren();

  if (!Array.isArray(values) || values.length === 0) {
    const item = document.createElement('li');
    item.textContent = 'None reported';
    list.append(item);
    return;
  }

  for (const value of values) {
    const item = document.createElement('li');
    item.textContent = itemText(value);
    list.append(item);
  }
}

function clearResult() {
  const textIds = [
    'normalized-url',
    'hostname',
    'verdict',
    'risk-level',
    'risk-score',
    'assessment-state',
    'evidence-sufficiency',
    'verdict-reason'
  ];
  for (const id of textIds) {
    setText(id, '\u2014');
  }
  for (const id of [
    'contributing-indicators',
    'negative-indicators',
    'recommended-actions',
    'limitations'
  ]) {
    renderList(id, []);
  }
}

function renderResult(response) {
  const result = response.result;
  const analysis = result.analysis;
  const assessment = result.risk_assessment;
  const action = response.action || classifyProtectionResult(response);

  clearResult();

  if (isProtectionWarningAction(action)) {
    setStatus('Warning: suspicious or high-risk result. Review the recommended actions.', 'error');
  } else if (isUnknownSafetyAction(action)) {
    setStatus('Safety is unknown. The check did not establish safety.', 'error');
  } else {
    setStatus('Check complete. No warning was shown. Safety is still an estimate.', 'ok');
  }

  setText('status-detail', result.message);

  setText('normalized-url', analysis.normalized_url);
  setText('hostname', analysis.hostname);
  setText('verdict', assessment.verdict);
  setText('risk-level', assessment.risk_level);
  setText(
    'risk-score',
    `${assessment.risk_score} / 100 (heuristic, not a probability)`
  );
  setText('assessment-state', assessment.assessment_state);
  setText('evidence-sufficiency', assessment.evidence_sufficiency);
  setText('verdict-reason', assessment.verdict_reason);

  renderList('contributing-indicators', assessment.contributing_indicators);
  renderList('negative-indicators', assessment.negative_indicators);
  renderList('recommended-actions', assessment.recommended_actions);
  renderList('limitations', assessment.limitations);
}

function renderError(response) {
  const error = response?.error || {
    code: 'UNKNOWN_ERROR',
    message: 'The check could not be completed.'
  };

  clearResult();
  setStatus('Check failed. Safety is unknown.', 'error');
  setText('status-detail', `${error.code}: ${error.message}`);
}

async function loadLastResult({ announceEmpty = false } = {}) {
  try {
    const response = await sendMessage({ type: MESSAGE_TYPES.GET_LAST_RESULT });
    if (response?.ok && response.result) {
      renderResult(response.result);
      return;
    }
    if (announceEmpty) {
      setStatus('No automatic check result is available yet.', 'info');
      setText('status-detail', 'Open a page with the extension enabled, or use Check URL.');
    }
  } catch {
    if (announceEmpty) {
      setStatus('The automatic result could not be loaded.', 'error');
      setText('status-detail', 'The extension service worker may have restarted.');
    }
  }
}

async function loadBackendOrigin() {
  try {
    const response = await sendMessage({ type: MESSAGE_TYPES.GET_CONFIG });
    if (response?.ok) {
      setText('backend-origin', `Backend: ${response.settings.backendOrigin}`);
    } else {
      setText('backend-origin', 'Backend: configuration unavailable');
    }
  } catch {
    setText('backend-origin', 'Backend: configuration unavailable');
  }
}

async function checkUrl() {
  const url = byId('url-input').value;

  if (!url.trim()) {
    setStatus('Enter a URL to check.', 'error');
    setText('status-detail', 'No request was sent.');
    return;
  }

  const button = byId('check-button');
  button.disabled = true;
  setStatus('Checking URL...', 'info');
  setText('status-detail', 'Waiting for the local backend.');

  try {
    const response = await sendMessage({
      type: MESSAGE_TYPES.CHECK_URL,
      url
    });

    if (response?.ok) {
      renderResult(response);
    } else {
      renderError(response);
    }
  } catch (error) {
    renderError({
      error: {
        code: 'EXTENSION_ERROR',
        message: error.message || 'The extension could not send the check.'
      }
    });
  } finally {
    button.disabled = false;
  }
}

byId('check-button').addEventListener('click', checkUrl);
byId('review-auto-button').addEventListener('click', () => {
  loadLastResult({ announceEmpty: true });
});
byId('url-input').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    checkUrl();
  }
});

loadBackendOrigin();
loadLastResult();

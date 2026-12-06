import { MESSAGE_TYPES, isPlainObject } from '../shared/protocol.js';
import { parseInterstitialParams } from '../shared/risk-policy.js';

const byId = (id) => document.getElementById(id);
const params = parseInterstitialParams(window.location.href);
const token = params.token;

let recordLoaded = false;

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
  const text = value === undefined || value === null || value === '' ? '\u2014' : String(value);
  element.textContent = text;
}

function setStatus(message, kind = 'info') {
  const element = byId('load-status');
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
    try {
      return JSON.stringify(item);
    } catch {
      return 'Unreadable indicator';
    }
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

function renderSummary(value) {
  if (value === undefined || value === null) return '\u2014';
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return 'Unreadable evidence summary';
  }
}

function renderRecord(record) {
  const assessment = isPlainObject(record?.assessment) ? record.assessment : {};

  setText('target-url', record?.targetUrl || params.target || 'unknown');
  setText('verdict', assessment.verdict);
  setText('risk-level', assessment.risk_level);
  setText(
    'risk-score',
    Number.isInteger(assessment.risk_score)
      ? `${assessment.risk_score} / 100 (heuristic, not a probability)`
      : '\u2014'
  );
  setText('assessment-state', assessment.assessment_state);
  setText('evidence-sufficiency', assessment.evidence_sufficiency);
  setText('verdict-reason', assessment.verdict_reason);
  setText('evidence-summary', renderSummary(assessment.evidence_summary));

  renderList('contributing-indicators', assessment.contributing_indicators);
  renderList('negative-indicators', assessment.negative_indicators);
  renderList('recommended-actions', assessment.recommended_actions);
  renderList('limitations', assessment.limitations);

  setStatus('Warning result loaded. Review the details before deciding.', 'error');
  setText('load-detail', 'No site content, cookies, credentials, or form data were inspected by this extension.');
}

function updateButtons() {
  const acknowledged = byId('acknowledge').checked;
  byId('proceed-button').disabled = !recordLoaded || !acknowledged;
  byId('return-button').disabled = !recordLoaded;
}

async function loadRecord() {
  if (!token) {
    setStatus('This protection decision has expired.', 'error');
    setText('load-detail', 'Close this tab and navigate again to request a fresh check.');
    updateButtons();
    return;
  }

  try {
    const response = await sendMessage({
      type: MESSAGE_TYPES.GET_PENDING_INTERSTITIAL,
      token
    });

    if (!response?.ok || !isPlainObject(response.record)) {
      setStatus('This protection decision has expired.', 'error');
      setText('load-detail', response?.error?.message || 'Request a fresh check before continuing.');
      updateButtons();
      return;
    }

    recordLoaded = true;
    renderRecord(response.record);
    updateButtons();
  } catch (error) {
    setStatus('Protection details could not be loaded.', 'error');
    setText('load-detail', error.message || 'The extension could not load this decision.');
    updateButtons();
  }
}

async function sendDecision(type) {
  if (!token) return;

  const button = type === MESSAGE_TYPES.PROCEED_INTERSTITIAL
    ? byId('proceed-button')
    : byId('return-button');
  button.disabled = true;

  try {
    const response = await sendMessage({ type, token });
    if (!response?.ok) {
      setStatus('The decision could not be completed.', 'error');
      setText('load-detail', response?.error?.message || 'The tab may have changed since the warning.');
      updateButtons();
    }
  } catch (error) {
    setStatus('The decision could not be completed.', 'error');
    setText('load-detail', error.message || 'The extension could not update the tab.');
    updateButtons();
  }
}

byId('acknowledge').addEventListener('change', updateButtons);
byId('return-button').addEventListener('click', () => {
  sendDecision(MESSAGE_TYPES.RETURN_INTERSTITIAL);
});
byId('proceed-button').addEventListener('click', () => {
  if (byId('acknowledge').checked) {
    sendDecision(MESSAGE_TYPES.PROCEED_INTERSTITIAL);
  }
});

updateButtons();
loadRecord();

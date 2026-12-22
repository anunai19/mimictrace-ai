import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { normalizeUrl } from '../shared/url-policy.js';

export const MOCK_ENABLE_FLAG = '--enable-mimictrace-local-mock';
export const MOCK_MARKER = 'mimictrace-local-test-mock';
export const MOCK_BACKEND_HOST = '127.0.0.1';
export const MOCK_BACKEND_PORT = 5000;
export const MOCK_PAGE_PORT = 5001;
export const LITE_ENDPOINT = '/api/analyze/lite';

export const TEST_URLS = Object.freeze({
  LIKELY_SAFE: `http://${MOCK_BACKEND_HOST}:${MOCK_PAGE_PORT}/likely-safe`,
  LOW_CONCERN: `http://${MOCK_BACKEND_HOST}:${MOCK_PAGE_PORT}/low-concern`,
  SUSPICIOUS: `http://${MOCK_BACKEND_HOST}:${MOCK_PAGE_PORT}/suspicious`,
  HIGH_RISK: `http://${MOCK_BACKEND_HOST}:${MOCK_PAGE_PORT}/high-risk`,
  INCONCLUSIVE: `http://${MOCK_BACKEND_HOST}:${MOCK_PAGE_PORT}/inconclusive`,
  FAILED: `http://${MOCK_BACKEND_HOST}:${MOCK_PAGE_PORT}/failed`
});

const CONTROLLED_STATUS = `observed_by_${MOCK_MARKER}`;

function makeAssessment({
  riskScore,
  riskLevel,
  verdict,
  verdictReason,
  evidenceSufficiency = 'sufficient',
  assessmentState = 'complete',
  contributingIndicators = [],
  negativeIndicators = [],
  positiveSignalCount = contributingIndicators.length,
  negativeSignalCount = negativeIndicators.length,
  recommendedActions = [],
  limitations = []
}) {
  return {
    risk_score: riskScore,
    risk_level: riskLevel,
    verdict,
    verdict_reason: verdictReason,
    evidence_sufficiency: evidenceSufficiency,
    assessment_state: assessmentState,
    contributing_indicators: contributingIndicators,
    negative_indicators: negativeIndicators,
    evidence_summary: {
      source_statuses: { url_features: CONTROLLED_STATUS },
      positive_signal_count: positiveSignalCount,
      negative_signal_count: negativeSignalCount,
      mock_marker: MOCK_MARKER
    },
    recommended_actions: recommendedActions,
    limitations: [
      'CONTROLLED TEST: produced by a local mock server, not the production detector.',
      'CONTROLLED TEST: no real website, page content, cookie, or credential was inspected.',
      ...limitations
    ]
  };
}

function likelySafeAssessment() {
  return makeAssessment({
    riskScore: 0,
    riskLevel: 'low',
    verdict: 'likely_safe',
    verdictReason: 'CONTROLLED TEST: mock returned a reassuring URL-only result.',
    negativeIndicators: [
      {
        signal_id: 'mock.no_url_signal',
        description: 'CONTROLLED TEST: no suspicious URL feature was included.'
      }
    ],
    recommendedActions: [
      'CONTROLLED TEST: no warning is expected for this local page.'
    ]
  });
}

function lowConcernAssessment() {
  return makeAssessment({
    riskScore: 25,
    riskLevel: 'low',
    verdict: 'low_concern',
    verdictReason: 'CONTROLLED TEST: mock returned one minor URL signal.',
    contributingIndicators: [
      {
        signal_id: 'mock.minor_signal',
        description: 'CONTROLLED TEST: minor indicator with no warning threshold.'
      }
    ],
    recommendedActions: [
      'CONTROLLED TEST: no warning or interruption is expected.'
    ]
  });
}

function suspiciousAssessment() {
  return makeAssessment({
    riskScore: 60,
    riskLevel: 'high',
    verdict: 'suspicious',
    verdictReason: 'CONTROLLED TEST: mock returned suspicious URL signals.',
    contributingIndicators: [
      {
        signal_id: 'mock.suspicious.pattern',
        description: 'CONTROLLED TEST: fake suspicious credential pattern.'
      }
    ],
    recommendedActions: [
      'CONTROLLED TEST: verify the destination before entering credentials.'
    ]
  });
}

function highRiskAssessment() {
  return makeAssessment({
    riskScore: 96,
    riskLevel: 'critical',
    verdict: 'high_risk',
    verdictReason:
      'CONTROLLED TEST: the local mock returned a high-risk URL-feature result.',
    contributingIndicators: [
      {
        signal_id: 'mock.high_risk.pattern',
        description: 'CONTROLLED TEST: fake credential-harvesting pattern.'
      }
    ],
    negativeIndicators: [
      {
        signal_id: 'mock.no_mitigating_signal',
        description: 'CONTROLLED TEST: no mitigating signal was included.'
      }
    ],
    recommendedActions: [
      'CONTROLLED TEST: do not enter credentials or payment details.',
      'CONTROLLED TEST: confirm this is the mock result before drawing conclusions.'
    ]
  });
}

function inconclusiveAssessment() {
  return makeAssessment({
    riskScore: 0,
    riskLevel: 'inconclusive',
    verdict: 'inconclusive',
    verdictReason:
      'CONTROLLED TEST: the local mock intentionally returned inconclusive evidence.',
    evidenceSufficiency: 'limited',
    assessmentState: 'inconclusive',
    recommendedActions: [
      'CONTROLLED TEST: treat this result as safety unknown, not safe.'
    ],
    limitations: [
      'CONTROLLED TEST: no real website was inspected and safety is unknown.'
    ]
  });
}

function makePayload(url, riskAssessment) {
  const normalizedUrl = normalizeUrl(url);
  return {
    success: true,
    message: `${MOCK_MARKER}: controlled local test assessment.`,
    analysis: {
      normalized_url: normalizedUrl,
      hostname: new URL(normalizedUrl).hostname,
      features: { mock_test: 1 },
      prediction: { status: 'unavailable', source: MOCK_MARKER }
    },
    risk_assessment: riskAssessment
  };
}

const MOCK_RESPONSES = new Map([
  [normalizeUrl(TEST_URLS.LIKELY_SAFE), {
    status: 200,
    payload: makePayload(TEST_URLS.LIKELY_SAFE, likelySafeAssessment())
  }],
  [normalizeUrl(TEST_URLS.LOW_CONCERN), {
    status: 200,
    payload: makePayload(TEST_URLS.LOW_CONCERN, lowConcernAssessment())
  }],
  [normalizeUrl(TEST_URLS.SUSPICIOUS), {
    status: 200,
    payload: makePayload(TEST_URLS.SUSPICIOUS, suspiciousAssessment())
  }],
  [normalizeUrl(TEST_URLS.HIGH_RISK), {
    status: 200,
    payload: makePayload(TEST_URLS.HIGH_RISK, highRiskAssessment())
  }],
  [normalizeUrl(TEST_URLS.INCONCLUSIVE), {
    status: 200,
    payload: makePayload(TEST_URLS.INCONCLUSIVE, inconclusiveAssessment())
  }],
  [normalizeUrl(TEST_URLS.FAILED), {
    status: 503,
    payload: {
      success: false,
      error: 'CONTROLLED TEST: forced failed check. Safety is unknown.',
      mock_marker: MOCK_MARKER
    }
  }]
]);

const TEST_PAGE_HTML = new Map([
  ['/likely-safe', {
    title: 'Controlled likely-safe test page',
    body: 'Harmless local page. The mock backend should produce a quiet likely-safe result.'
  }],
  ['/low-concern', {
    title: 'Controlled low-concern test page',
    body: 'Harmless local page. The mock backend should produce a quiet low-concern result.'
  }],
  ['/suspicious', {
    title: 'Controlled suspicious test page',
    body: 'Harmless local page. The mock backend should produce a suspicious warning and interstitial.'
  }],
  ['/high-risk', {
    title: 'Controlled high-risk test page',
    body: 'Harmless local page. The mock backend should produce a high-risk warning and interstitial.'
  }],
  ['/inconclusive', {
    title: 'Controlled inconclusive test page',
    body: 'Harmless local page. Safety should remain unknown with no OS notification.'
  }],
  ['/failed', {
    title: 'Controlled failed-check test page',
    body: 'Harmless local page. The mock backend should return HTTP 503.'
  }]
]);

export function hasExplicitOptIn(argv = process.argv.slice(2)) {
  return argv.includes(MOCK_ENABLE_FLAG);
}

function sendJson(response, status, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-MimicTrace-Test-Mock': MOCK_MARKER
  });
  response.end(body);
}

function sendHtml(response, status, html) {
  response.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': Buffer.byteLength(html),
    'Cache-Control': 'no-store',
    'X-MimicTrace-Test-Mock': MOCK_MARKER
  });
  response.end(html);
}

function readJsonBody(request, limit = 8192) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;

    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('CONTROLLED TEST: request body too large.'));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('CONTROLLED TEST: request body was not JSON.'));
      }
    });
    request.on('error', reject);
  });
}

function listen(server, port) {
  return new Promise((resolve, reject) => {
    const onError = (error) => reject(error);
    server.once('error', onError);
    server.listen(port, MOCK_BACKEND_HOST, () => {
      server.off('error', onError);
      resolve(server.address().port);
    });
  });
}

function closeServer(server) {
  return new Promise((resolve) => {
    if (!server.listening) {
      resolve();
      return;
    }
    server.close(() => resolve());
  });
}

export function createMockServers({ backendPort = 0, pagePort = 0 } = {}) {
  const requests = [];

  const backendServer = http.createServer(async (request, response) => {
    requests.push({
      at: new Date().toISOString(),
      method: request.method,
      url: request.url
    });

    if (request.method !== 'POST' || request.url !== LITE_ENDPOINT) {
      sendJson(response, 404, {
        success: false,
        error: 'CONTROLLED TEST: only POST /api/analyze/lite is mocked.',
        mock_marker: MOCK_MARKER
      });
      return;
    }

    let body;
    try {
      body = await readJsonBody(request);
    } catch (error) {
      sendJson(response, 400, {
        success: false,
        error: error.message,
        mock_marker: MOCK_MARKER
      });
      return;
    }

    let normalized;
    try {
      normalized = normalizeUrl(body?.url);
    } catch {
      sendJson(response, 400, {
        success: false,
        error: 'CONTROLLED TEST: a valid HTTP/HTTPS URL is required.',
        mock_marker: MOCK_MARKER
      });
      return;
    }

    const controlled = MOCK_RESPONSES.get(normalized);
    if (!controlled) {
      sendJson(response, 404, {
        success: false,
        error: 'CONTROLLED TEST: URL is not in the local test allowlist; no assessment was issued.',
        mock_marker: MOCK_MARKER
      });
      return;
    }

    sendJson(response, controlled.status, controlled.payload);
  });

  const pageServer = http.createServer((request, response) => {
    requests.push({
      at: new Date().toISOString(),
      method: request.method,
      url: request.url
    });

    let pathname;
    try {
      pathname = new URL(request.url, `http://${MOCK_BACKEND_HOST}:${pagePort}`).pathname;
    } catch {
      pathname = '';
    }

    const page = TEST_PAGE_HTML.get(pathname);
    if (!page || request.method !== 'GET') {
      sendHtml(
        response,
        404,
        '<!doctype html><title>Controlled test not found</title><p>Not part of the local mock allowlist.</p>'
      );
      return;
    }

    sendHtml(
      response,
      200,
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${page.title}</title></head><body><h1>${page.title}</h1><p>${page.body}</p><p>No scripts, cookies, forms, or external resources are used.</p></body></html>`
    );
  });

  let activeBackendPort = null;
  let activePagePort = null;

  return {
    backendServer,
    pageServer,
    requests,

    async start() {
      activeBackendPort = await listen(backendServer, backendPort);
      try {
        activePagePort = await listen(pageServer, pagePort);
      } catch (error) {
        await closeServer(backendServer);
        throw error;
      }
      return {
        backendPort: activeBackendPort,
        pagePort: activePagePort
      };
    },

    async close() {
      await Promise.all([closeServer(backendServer), closeServer(pageServer)]);
      activeBackendPort = null;
      activePagePort = null;
    },

    get ports() {
      return { backendPort: activeBackendPort, pagePort: activePagePort };
    }
  };
}

async function runCli() {
  if (!hasExplicitOptIn()) {
    console.error(
      `Refusing to start the mock backend. Explicit opt-in required: ${MOCK_ENABLE_FLAG}`
    );
    process.exitCode = 2;
    return;
  }

  const servers = createMockServers({
    backendPort: MOCK_BACKEND_PORT,
    pagePort: MOCK_PAGE_PORT
  });

  try {
    const ports = await servers.start();
    console.log('MimicTrace AI controlled local mock is running.');
    console.log('Mock API (POST only; do NOT open this URL in a browser):');
    console.log(`  http://${MOCK_BACKEND_HOST}:${ports.backendPort}${LITE_ENDPOINT}`);
    console.log(`Harmless test pages (open these in Edge): http://${MOCK_BACKEND_HOST}:${ports.pagePort}`);
    console.log(`Likely safe : ${TEST_URLS.LIKELY_SAFE}`);
    console.log(`Low concern : ${TEST_URLS.LOW_CONCERN}`);
    console.log(`Suspicious  : ${TEST_URLS.SUSPICIOUS}`);
    console.log(`High-risk   : ${TEST_URLS.HIGH_RISK}`);
    console.log(`Inconclusive: ${TEST_URLS.INCONCLUSIVE}`);
    console.log(`Failed      : ${TEST_URLS.FAILED}`);
    console.log('All responses carry header X-MimicTrace-Test-Mock: ' + MOCK_MARKER);
    console.log(
      'If you see "only POST /api/analyze/lite is mocked", you opened port 5000; open the 5001 test-page URLs above instead.'
    );
    console.log('Stop this server with Ctrl+C before starting the production Flask backend.');

    const shutdown = async () => {
      await servers.close();
      process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    console.error(`Could not start mock server: ${error.message}`);
    console.error('Stop any process already using 127.0.0.1:5000 or 127.0.0.1:5001.');
    process.exitCode = 1;
  }
}

const invokedDirectly =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  runCli().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

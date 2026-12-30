# MimicTrace AI Chrome Extension — Browser Protection

This directory contains the Manifest V3 extension that checks page URLs with a MimicTrace AI Gateway. The extension sends `POST /analyze`; the Gateway forwards `{ "url": "..." }` to backend `POST /api/analyze/lite`. The backend combines URL features, optional model prediction, and local brand-impersonation evidence so that credible warnings can be reached without fetching the target site.

## What the extension does

- Automatically checks HTTP/HTTPS URLs when a tab navigates or opens a page.
- Sends only URL analysis requests through Gateway `/analyze`; it does not fetch or inspect the target site.
- Is quiet by default: `likely_safe` and `low_concern` results do not notify, interrupt, or redirect.
- Shows an immediate notification and `!` badge only for credible danger: `suspicious` or `high_risk` verdicts, or `high`/`critical` risk levels.
- Treats `inconclusive`, failed, and unclassifiable results as **safety unknown**: no OS notification and no interstitial, but a `?` badge and a detailed popup state.
- Redirects the warning tab to a local protection interstitial as soon as the suspicious/high-risk result is available.
- Shows verdict, risk level, heuristic score, verdict reason, contributing and negative indicators, evidence summary, recommended actions, and limitations in both the interstitial and popup.
- Requires an informed acknowledgement before **Proceed anyway**; proceeding is approved only for that tab and URL for a limited time.
- Provides **Return to previous page**, falling back to `about:blank` when no history entry is available.
- Keeps a per-tab latest-result view in the popup for manual or automatic checks.

## What the extension does not do

- It does not block the network request before navigation starts. See **Protection limitation** below.
- It does not use content scripts.
- It does not inspect page DOM, text, cookies, credentials, headers, referrers, form data, or authentication tokens.
- It does not call the deeper analysis endpoint.
- It sends only the normalized destination URL to the configured Gateway; it sends no page DOM, cookies, credentials, headers, referrers, form data, authentication tokens, backend API key, or separate source-page URL. The Gateway may forward the URL to the private backend.
- It does not claim any site is guaranteed safe. A failed or inconclusive check is never treated as safe.

## Protection limitation

True pre-navigation blocking in Manifest V3 would require broad blocking hooks such as `webRequestBlocking`/`declarativeNetRequest` rules over navigations plus `<all_urls>` host access. Those permissions were not added. The implemented safeguard is an early tab-level redirect to the local interstitial after `chrome.tabs.onUpdated` exposes the destination URL. The page request may already have started when the warning appears.

## Architecture

```text
Chrome extension
    |
    | POST { "url": "..." }  (no backend API key)
    v
Gateway POST /analyze
    |  local: http://127.0.0.1:8000
    |  production: https://<real-gateway-domain>
    |
    | POST /api/analyze/lite
    | X-API-Key: <injected server-side by Gateway; never exposed to extension>
    v
Private MimicTrace backend
```

Inside the extension:

```text
popup.html / popup.js
        |
        | chrome.runtime.sendMessage(CHECK_URL | GET_LAST_RESULT | GET_CONFIG | UPDATE_CONFIG)
        v
background/service-worker.js
        |
        | background/navigation-monitor.js  (tabs.onUpdated, dedupe, approvals)
        | shared/risk-policy.js             (verdict mapping, warning policy, scan keys)
        | shared/url-policy.js              (destination + local/production origin validation)
        | background/api-client.js          (validated Gateway request with timeout)
        v
POST <gatewayOrigin>/analyze
```

- `manifest.json`: MV3 declaration with narrow permissions.
- `shared/protocol.js`: message types, defaults, settings normalization, error response shape.
- `shared/url-policy.js`: destination URL normalization, local Gateway validation, and production HTTPS Gateway validation.
- `shared/risk-policy.js`: direct mapping from existing backend verdict/risk-level vocabulary to advisory, interstitial, inconclusive, failed, or unknown actions; scan dedupe and approval state.
- `background/api-client.js`: validated Gateway request with timeout and safe error mapping.
- `background/navigation-monitor.js`: automatic page checking, warning dispatch, interstitial routing, dedupe, and redirect-loop protection.
- `background/service-worker.js`: message router, settings storage, and monitor lifecycle.
- `ui/interstitial.html` / `ui/interstitial.js`: informed proceed/return page. All untrusted values are rendered with `textContent`.
- `ui/`: popup, options, and local CSS. Backend text is rendered with `textContent`.
- `tests/`: Node built-in tests for policy, manifest boundaries, navigation behavior, and API behavior.
- `package.json`: marks these `.js` files as ES modules for Node; it declares no dependencies.

## Permissions

Requested:

- `storage`: save Gateway origin, timeout, and automatic-check/warning preferences; keep session-scoped pending interstitial records and the latest result. (A legacy `backendOrigin` setting is normalized but is not used to route analysis.)
- `tabs`: read the URL of opened tabs and redirect a warned tab to the interstitial or back to its destination. Required for automatic page-URL checking without page-content access.
- `notifications`: show immediate warnings only for suspicious/high-risk results.
- `http://127.0.0.1:8000/*` and `http://localhost:8000/*`: allow local Gateway testing.
- Production packages add only the actual `https://<real-gateway-domain>/*` origin; no wildcard or backend permission is added.

Not requested:

- `<all_urls>`
- `webRequest` or `webRequestBlocking`
- `declarativeNetRequest`
- content scripts or always-on page-content access
- broad host permissions

## Gateway configuration

Default local origin: `http://127.0.0.1:8000`

Accepted Gateway origins:

- Local development: `http://127.0.0.1:8000` or `http://localhost:8000`.
- Production: an absolute HTTPS origin on a non-local hostname, with no path, query, fragment, credentials, or trailing API path.

Paths, queries, fragments, credentials, insecure remote HTTP, local production hosts, and other local HTTP ports are rejected. Production packages must also include the matching `https://<real-gateway-domain>/*` Chrome host permission. No production domain is hardcoded.

## Privacy

The extension sends only the normalized destination URL to the configured Gateway. It does not send page DOM, cookies, credentials, headers, referrers, form data, authentication tokens, a privileged API key, or a separate source-page URL. It makes no external target-site requests. The Gateway sends only the URL to the private backend with its server-side `X-API-Key`. A URL may itself contain sensitive path or query text; review the URL before using **Proceed anyway** on a warning page.

## Repeated scans and redirect loops

- Scans are deduplicated by tab ID plus normalized URL for a short rescan window.
- A 200 ms per-tab debounce collapses rapid redirects; the newest observed URL wins.
- A real URL change cancels queued work and discards stale in-flight results; a load-status event for the same URL does not.
- In-flight checks for the same tab/URL are collapsed, and latest results are kept per tab so simultaneous tabs cannot overwrite each other.
- Notifications are deduplicated by tab, URL, action, verdict, and risk level; unknown-safety results never generate OS notifications.
- The warning badge is reapplied when the interstitial requests its pending decision.
- The local backend origin, extension pages, and non-HTTP(S) URLs are excluded from automatic checks.
- Proceeding creates a short-lived tab/URL approval so returning to the destination does not trigger the same warning.
- Pending interstitial decisions expire; an expired decision cannot silently approve navigation.

## Quiet-by-default assessment behavior

| Backend state | Notification | Badge | Interstitial | Popup |
|---|---|---|---|---|
| `likely_safe` | None | None | No | Full assessment; no warning shown |
| `low_concern` | None | None | No | Full assessment; no warning shown |
| `suspicious` / `high_risk` / `high` / `critical` | Warning | `!` | Yes | Full assessment with recommended actions |
| `inconclusive` | None | `?` | No | Full assessment labeled safety unknown |
| failed backend / invalid response | None | `?` | No | Failure state labeled safety unknown |
| unclassifiable verdict | None | `?` | No | Full assessment labeled safety unknown |

Automatic checking remains enabled independently of notification preference. Disabling warnings suppresses only danger notifications; the protection interstitial and badge still apply to suspicious/high-risk results.

## Tests

```powershell
node --test extension/tests/*.test.mjs
```

## Controlled local high-risk test

The extension code has no test mode. For a safe Edge/Chrome check, stop Flask and run the opt-in loopback mock:

```powershell
node extension/tests/mock-lite-server.mjs --enable-mimictrace-local-mock
```

It binds only `127.0.0.1` and starts two local servers:

- Mock API: `http://127.0.0.1:5000/api/analyze/lite` — **POST only; do not open this in a browser**
- Harmless test pages: `http://127.0.0.1:5001/...` — **open these in the browser**

If you open a page path on port `5000` (for example `http://127.0.0.1:5000/likely-safe`), the API-only server correctly returns `CONTROLLED TEST: only POST /api/analyze/lite is mocked.` That is not a test page. Use the `5001` URLs below.

Opening a `5001` test page causes the extension to POST that page's normalized URL to the configured `5000` backend. The extension does not fetch the `5001` page content. Only these exact page URLs are answered, and all responses are marked with `X-MimicTrace-Test-Mock`:

- `http://127.0.0.1:5001/likely-safe`
- `http://127.0.0.1:5001/low-concern`
- `http://127.0.0.1:5001/suspicious`
- `http://127.0.0.1:5001/high-risk`
- `http://127.0.0.1:5001/inconclusive`
- `http://127.0.0.1:5001/failed`

The high-risk fixture uses `verdict: high_risk`, `risk_level: critical`, `assessment_state: complete`, and `evidence_sufficiency: sufficient`. No real site is visited. Stop the mock with `Ctrl+C` before restarting Flask. See `tests/manual-checklist.md` for the full browser procedure.

## Load in Chrome or Edge (local development)

1. Start the verified Flask backend on `http://127.0.0.1:5000`.
2. Start the Gateway on `http://127.0.0.1:8000` with `MIMICTRACE_BACKEND_URL=http://127.0.0.1:5000`; leave `GATEWAY_ENV` unset or non-production locally.
3. Open `chrome://extensions`.
4. Enable **Developer mode**.
5. Select **Load unpacked**.
6. Choose this `extension` directory, or a packaged directory whose `manifest.json` is at the package root.
7. Confirm no install-time warning about reading or changing all sites.
8. Open the options page, verify `http://127.0.0.1:8000`, automatic checks, and warnings; leave `backendOrigin` at its local default because it does not override Gateway routing.
9. Open a normal HTTP/HTTPS page and observe the warning behavior.

## Package for Chrome testing / Web Store submission

No dependencies or Web Store publication are required. Package only `manifest.json`, `background/`, `shared/`, and `ui/`; exclude `tests/`, `package.json`, documentation, caches, environment files, and secrets. `manifest.json` belongs at the ZIP root. First run `node --test extension/tests/*.test.mjs`.

For a real production URL (and only when that URL exists):

1. Add `https://<real-gateway-domain>/*` to `host_permissions`; do not use `*`, HTTP, localhost, or an invented domain. Keep local Gateway permissions if local testing must remain available.
2. Set the extension's saved **Gateway origin** to `https://<real-gateway-domain>`.
3. Build a separate production package without tests or development artifacts. Local development remains supported in the repository and in packages that retain local permissions.
4. Test both local and production package builds in unpacked Chrome, test the HTTPS Gateway, scan every packaged file for credentials, and submit the ZIP only after explicit approval. Do not publish to the Chrome Web Store from this repository.

Manifest V3 service worker ES modules require a Chrome version with module service-worker support. If loading fails, check `chrome://extensions` for errors.

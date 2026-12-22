# Browser protection manual checklist

Execution status: many items were exercised in Microsoft Edge `158.0.4370.33` on 2026-11-29 through CDP-driven real-browser automation. Automated observations are recorded in `reports/CORE_AND_PROTECTION_VERIFICATION.md` and `reports/REMAINING_MANUAL_QA.md`. Human verification evidence is kept separate: the owner visually verified five checks through screenshots in the ChatGPT session on 2026-11-29. For the HTML-like check, literal text rendering/no visible markup/no overflow were human-verified; script non-execution remains automated evidence only. Checked boxes below indicate owner-confirmed human verification; unchecked boxes remain the original manual test plan and are not claims of pass or fail.

On 2026-12-03 the owner manually repeated four further scenarios in Microsoft Edge: rapid-redirect handling, browser-internal URL exclusions, simultaneous two-tab behaviour, and invalid backend-origin validation. All four passed as observed below. The browser version for these four manual checks was **not recorded**, so they must not be attributed to Edge `158.0.4370.33`; that version belongs only to the earlier automated harness. These four results do not establish broad manual coverage, and failed/inconclusive-result handling remains unverified manually.

Current verification status (see `reports/REMAINING_MANUAL_QA.md` for procedure, human/automated evidence, defects, and required fixes):

| # | Item | Human verification evidence | Automated evidence | Status |
| --- | --- | --- | --- | --- |
| 1 | Toolbar popup click / `Status: Ready.` | Owner screenshot, ChatGPT session, 2026-11-29 | Direct popup-page load in Edge | PASSED BY HUMAN |
| 2 | Actual Windows notification | Owner screenshot, ChatGPT session, 2026-11-29 | `chrome.notifications.create` API capture | PASSED BY HUMAN |
| 3 | Red `!` toolbar warning badge | Owner screenshot, ChatGPT session, 2026-11-29 | Badge API-call instrumentation | PASSED BY HUMAN |
| 4 | Long-URL interstitial layout | Owner screenshots, ChatGPT session, 2026-11-29 | Pause-on-interstitial harness metrics | PASSED BY HUMAN |
| 5 | Rapid-redirect stress | Owner manual observation, 2026-12-03 — clean `/r1` → `/r3`, one final-URL POST, no stale warning; browser version not recorded | One final-URL POST in Edge harness | PASSED BY HUMAN (2026-12-03) |
| 6 | Browser-internal URL exclusions | Owner manual observation, 2026-12-03 — no POSTs for `edge://settings/`, `edge://extensions/`, `about:blank`, options; browser version not recorded | Zero internal-page POSTs in Edge harness | PASSED BY HUMAN (2026-12-03) |
| 7 | Simultaneous two-tab behaviour | Owner manual observation, 2026-12-03 — each tab kept its own warning; proceeding in one did not alter the other; browser version not recorded | Two bound warnings in Edge harness | PASSED BY HUMAN (2026-12-03) |
| 8 | HTML-like query rendering | Owner screenshot, 2026-11-29 — literal text, no visible markup or overflow | Text-only DOM and no-execution instrumentation | PASSED BY HUMAN (visual rendering only) |
| 9 | Additional invalid-origin variations | Owner manual observation, 2026-12-03 — all 12 invalid origins rejected; valid settings restored; browser version not recorded | 12 rejected origins in Edge options page | PASSED BY HUMAN (2026-12-03) |

### 2026-12-03 manual results (browser version not recorded)

| Scenario | Observed result |
|---|---|
| Rapid-redirect handling | Final URL displayed at `/r3`; exactly one backend `POST /api/analyze/lite` for the final URL; no stale warning or notification |
| Browser-internal URL exclusions | No backend POSTs for `edge://settings/`, `edge://extensions/`, `about:blank`, or the extension options page |
| Two-tab isolation | Suspicious and high-risk tabs each displayed their own warning; proceeding in one tab did not affect the other |
| Invalid backend-origin validation | Twelve invalid origins rejected; restored `http://127.0.0.1:5000`, 2500 ms, automatic checks ON, warnings ON |

These are manual observations only. The browser version was not captured. Automated Edge `158.0.4370.33` evidence from 2026-11-29 is separate and is not the source of these four results. The November 29 owner screenshot checks remain separate evidence. Only these four scenarios are marked passed; unchecked boxes below are still unperformed test-plan items.

## Load and permissions

- [ ] Start the Flask backend on `http://127.0.0.1:5000`.
- [ ] Open `edge://extensions` in Microsoft Edge (or `chrome://extensions` in Chrome).
- [ ] Turn on **Developer mode**.
- [ ] Select **Load unpacked** and choose the repository's `extension` directory.
- [ ] Confirm the extension loads with no service-worker errors.
- [ ] Confirm no install-time warning about reading or changing all sites.
- [ ] In extension details, confirm permissions are only `storage`, `tabs`, `notifications`, and the two local backend origins.
- [ ] Confirm `webRequest`, `webRequestBlocking`, `declarativeNetRequest`, `<all_urls>`, and content scripts are not present.
- [x] Confirm the toolbar action opens the popup. Human-verified by owner screenshot on 2026-11-29.
- [ ] Confirm clicking the toolbar icon does not navigate the current tab.

## Options

- [ ] Default origin is `http://127.0.0.1:5000`.
- [ ] `http://localhost:5000` is accepted.
- [ ] `http://example.com:5000`, `http://127.0.0.1:5000/api`, `https://localhost:5000`, and `javascript:alert(1)` are rejected.
- [ ] Timeout below `250` ms or above `10000` ms is rejected.
- [ ] Automatic checks and immediate warnings are enabled by default.
- [ ] Disabling automatic checks stops new page checks; manual popup checks still work.
- [ ] Disabling warnings suppresses notifications but does not suppress the protection interstitial for warning results.
- [ ] Re-enable automatic checks and warnings after testing.

## Feature 1 — automatic website checking

- [ ] With the backend running, open a normal HTTP/HTTPS page.
- [ ] In the service worker DevTools, confirm one `POST /api/analyze/lite` request for that page.
- [ ] Confirm the request body contains only `{"url": "..."}`.
- [ ] Reload the same page and confirm a fresh check is possible after the dedupe window.
- [ ] Confirm rapid redirects do not produce a scan storm.
- [ ] Confirm `chrome://`, `chrome-extension://`, `about:blank`, and the local backend origin are not scanned.
- [ ] Open the popup and select **Review latest automatic check**; confirm the result appears.

## Feature 2 — quiet-by-default warnings

- [ ] Open a URL that the backend classifies `likely_safe` or `low_concern`.
- [ ] Confirm no notification, no warning popup, no interstitial, and no badge; the popup still shows the assessment.
- [ ] Open a URL that the backend classifies `suspicious` or `high_risk`.
- [x] Confirm an immediate Windows notification appears with a warning, not a safety claim. Human-verified by owner screenshot on 2026-11-29.
- [x] Confirm the toolbar badge shows `!` for that tab. Human-verified by owner screenshot on 2026-11-29.
- [ ] Open a URL that returns `inconclusive`.
- [ ] Confirm no OS notification and no interstitial; the badge shows `?` and the popup says safety is unknown.
- [ ] Stop Flask and open a page.
- [ ] Confirm no OS notification and no interstitial; the badge shows `?` and the popup says the check failed and safety is unknown.
- [ ] Confirm no failed or inconclusive check is described as safe or low risk.
- [ ] Open the same warning URL twice quickly and confirm only one notification is produced for the same tab/navigation.

## Feature 3 — protection interstitial

- [ ] Open a URL that the backend classifies `suspicious` or `high_risk`.
- [ ] Confirm the tab is redirected to the local protection interstitial.
- [ ] Note the warning page appears after the tab URL is observed, not before the navigation request starts.
- [ ] Confirm **Proceed anyway** remains disabled until the acknowledgement checkbox is selected.
- [ ] Select **Return to previous page** and confirm the tab returns to the prior page, or `about:blank` if no history exists.
- [ ] Open the warning URL again, select the acknowledgement, and choose **Proceed anyway**.
- [ ] Confirm the tab opens the original destination.
- [ ] Confirm the immediate return to the destination does not trigger the same interstitial again.
- [ ] Confirm the temporary approval is scoped to that tab and URL, not all sites.
- [ ] Wait beyond the approval window and confirm a fresh check can warn again.
- [ ] Open two tabs to different suspicious URLs and confirm each interstitial is bound to its own tab.
- [ ] Expire or clear a pending decision and confirm the interstitial does not silently allow navigation.

## Feature 4 — detailed explanations

- [ ] On a warning interstitial, confirm displayed verdict, risk level, heuristic score, assessment state, evidence sufficiency, verdict reason, contributing indicators, negative indicators, evidence summary, recommended actions, and limitations.
- [ ] Confirm the score is explicitly labeled heuristic, not a probability.
- [ ] Confirm no `confidence` field is displayed.
- [ ] Confirm the page says no site is guaranteed safe.
- [ ] In the popup, run a manual check and confirm the same detailed fields are present.
- [ ] Confirm failed and inconclusive results are labeled as unknown safety and include limitations.

## Safe rendering

- [x] Open a warning URL containing HTML-like text in the query string. Local-only controlled harness used on 2026-11-29; no external site was contacted.
- [x] Confirm the interstitial displays it as literal text with no visible HTML rendering or layout overflow. Human-verified by owner screenshot on 2026-11-29; script non-execution remains automated evidence only.
- [ ] Confirm no extension page contains injected scripts from backend data.
- [x] Confirm long URLs wrap without breaking the page layout. Human-verified by owner screenshots on 2026-11-29.

## Privacy and network

- [ ] In the extension service worker DevTools, confirm network requests go only to the configured local backend.
- [ ] Confirm no page-content request, cookie, header, referrer, form data, or source URL is sent.
- [ ] Confirm the target site is not fetched by the extension.
- [ ] Confirm no DOM or content script is used.

## Controlled quiet-mode and high-risk Edge test (local mock only)

Do not visit real phishing sites. Stop the production Flask backend before starting the mock.

Port map for this test:

- Mock API endpoint: `http://127.0.0.1:5000/api/analyze/lite` — POST only; **do not open this URL in Edge**
- Harmless local test pages: `http://127.0.0.1:5001/...` — open only these URLs in Edge
- The extension sends the URL of a `5001` test page to the configured `5000` backend. It does not fetch page content from `5001`.
- If Edge shows `CONTROLLED TEST: only POST /api/analyze/lite is mocked.`, you opened port `5000` instead of port `5001`. Re-enter the URL with `:5001`.

- [ ] Stop Flask if it is running on port `5000`.
- [ ] In PowerShell, from the repository root, run:
  ```powershell
  node extension/tests/mock-lite-server.mjs --enable-mimictrace-local-mock
  ```
- [ ] Confirm the console says `MimicTrace AI controlled local mock is running.`, labels `http://127.0.0.1:5000/api/analyze/lite` as POST-only/do not open, and lists the six `127.0.0.1:5001` test URLs under "Harmless test pages".
- [ ] In extension options, confirm backend origin is `http://127.0.0.1:5000`, automatic checks are enabled, and warnings are enabled.
- [ ] Open `http://127.0.0.1:5001/likely-safe` and `http://127.0.0.1:5001/low-concern` in separate tabs.
- [ ] Confirm no notification, no `!` badge, no interstitial, and no page interruption; the popup shows each full assessment.
- [ ] Open `http://127.0.0.1:5001/suspicious` in a new tab.
- [ ] Confirm an Edge warning notification, `!` badge, and redirect to the MimicTrace interstitial.
- [ ] Use **Return to previous page** on the suspicious interstitial.
- [ ] Open `http://127.0.0.1:5001/high-risk` in a new Edge tab.
- [ ] Confirm an Edge notification says `high risk (critical)`, the toolbar badge shows `!`, and the tab redirects to the MimicTrace interstitial.
- [ ] Confirm the interstitial shows `high_risk`, `critical`, `complete`, `sufficient`, verdict reason, contributing indicators, negative indicators, evidence summary, recommended actions, and limitations.
- [ ] Confirm the word `CONTROLLED TEST` appears in the details and the mock is identifiable.
- [ ] Confirm **Proceed anyway** is disabled before acknowledgement.
- [ ] Select the acknowledgement and confirm **Proceed anyway** becomes enabled.
- [ ] Do **not** proceed yet; open another new tab to the same high-risk URL and use **Return to previous page**.
- [ ] Return to the first interstitial, acknowledge, and select **Proceed anyway**.
- [ ] Confirm the tab opens `http://127.0.0.1:5001/high-risk` and does not loop back to the interstitial.
- [ ] In the mock console, confirm only one `POST /api/analyze/lite` line was logged for each opened test tab.
- [ ] Open `http://127.0.0.1:5001/inconclusive` in a new tab.
- [ ] Confirm no OS notification and no interstitial; the badge shows `?` and the popup says safety is unknown.
- [ ] Open `http://127.0.0.1:5001/failed` in a new tab.
- [ ] Confirm no OS notification and no interstitial; the badge shows `?` and the popup says the check failed and safety is unknown.
- [ ] Press `Ctrl+C` in the mock console, then restart the production Flask backend.
- [ ] Confirm a normal page check works against Flask and no `CONTROLLED TEST` text appears.

## Limitations to record during manual testing

- [ ] Record whether Edge shows any unexpected install warning.
- [ ] Record whether the notification is visibly immediate enough for the test machine.
- [ ] Record whether `chrome.tabs.goBack` returns to the prior page as expected, or whether the `about:blank` fallback is used.
- [ ] Record that true pre-navigation blocking remains unavailable under the current narrow permissions.
- [ ] Record that Node tests do not prove actual Edge behavior; manual Edge results are required.

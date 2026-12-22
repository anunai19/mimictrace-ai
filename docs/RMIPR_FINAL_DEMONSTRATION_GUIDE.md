# MimicTrace AI — Final College Demonstration Guide

**Project:** MimicTrace AI — AI-Assisted Website Impersonation and Phishing Detection
**Working copy:** `C:\Users\anuna\mimictrace-ai-complete`
**Guide date:** 2026-12-03 (browser QA results recorded 2026-12-03)
**Audience:** Project owner and faculty evaluators
**Status:** College-demonstration guide. This is **not** a production security product and **not** an IEEE submission checklist.

---

## 1. What this demonstration proves — and what it does not

### It proves

- The Flask application starts, serves the dashboard, and answers its API routes.
- URL validation, normalisation, ten-feature extraction, and the local machine-learning prediction work.
- The lite endpoint combines URL features, the optional model, local brand evidence, and evidence fusion without fetching the target site.
- The deeper endpoint collects HTML, DNS, domain, TLS, brand, visual, and relationship evidence where available, and fuses it.
- Missing, blocked, or failed evidence is handled as **unknown / inconclusive**, not as “safe”.
- The own-brand visual catalog compares an uploaded logo crop against the calibrated MimicTrace AI mark.
- The Manifest V3 extension checks page URLs through the local backend and can show a notification, badge, and interstitial for credible danger.
- The automated suites pass: **434 passed, 2 skipped, 169 subtests passed** (Python) and **69 passed, 0 failed** (extension).
- Four manual Edge browser checks passed on **2026-12-03** (rapid redirect, browser-internal exclusions, two-tab isolation, invalid-origin rejection). These are manual observations, not automated test results; the Edge version was not recorded.

### It does **not** prove

- Real-world phishing detection accuracy.
- That every website or brand is supported.
- That the browser extension blocks the first navigation. It warns **after** navigation.
- That the 0–100 fusion score is a probability.
- That `mimictrace.ai` is a live, owned, or validated production domain.
- That Experiment A has been run or approved. Experiment A remains **NOT READY**.

Say this plainly during the demonstration. It is a strength, not a weakness.

---

## 2. Before you start — 60-second checklist

| Item | Check |
|---|---|
| Working directory | `C:\Users\anuna\mimictrace-ai-complete` |
| Python | `.\.venv\Scripts\python.exe --version` → Python 3.12.x |
| Node | `node --version` → Node 18 or newer (this machine: v26.x) |
| Model | `models\phishing_url_model.joblib` exists |
| Dataset | `datasets\raw\phiusiil_phishing_url_dataset.zip` exists |
| Port 5000 | Free, or used by **your own** Flask server |
| Browser | Microsoft Edge or Chrome |
| Network | Optional. The demo works offline, but deeper evidence is richer online. |

Open PowerShell and run:

```powershell
cd 'C:\Users\anuna\mimictrace-ai-complete'
.\.venv\Scripts\python.exe --version
node --version
Get-FileHash '.\models\phishing_url_model.joblib' -Algorithm SHA256
Get-FileHash '.\datasets\raw\phiusiil_phishing_url_dataset.zip' -Algorithm SHA256
```

Expected hashes:

```text
Model:   F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371
Dataset: 0A639FD03AEA6308C5B1C10C92AA23C2CE1505447A9137271865CD0BADC9A59A
```

If a hash differs, **stop**. Do not retrain, replace, or edit the model or dataset. Report the mismatch.

---

## 3. Start and stop the application

### Start

```powershell
cd 'C:\Users\anuna\mimictrace-ai-complete'
.\.venv\Scripts\python.exe run.py
```

Expected console text includes something like:

```text
 * Running on http://127.0.0.1:5000
```

Do **not** close this PowerShell window during the demonstration.

### Verify it is alive (second PowerShell window)

```powershell
Invoke-RestMethod 'http://127.0.0.1:5000/health'
```

Expected:

```text
status
------
ok
```

Open the dashboard:

```text
http://127.0.0.1:5000
```

### Stop

Click the Flask PowerShell window and press:

```text
Ctrl + C
```

If Windows asks whether to terminate the batch job, answer `Y`.

### If port 5000 is already in use

```powershell
Get-NetTCPConnection -LocalPort 5000 -State Listen
```

That prints the owning process ID. Identify it first:

```powershell
Get-Process -Id <PID>
```

Only stop it if it is **your own** Flask process:

```powershell
Stop-Process -Id <PID>
```

Do not stop unrelated services.

---

## 4. Demonstration script (about 12–15 minutes)

### Part A — Dashboard and standard URL analysis (2 minutes)

1. Open `http://127.0.0.1:5000`.
2. Point out the input field, **Scan URL** button, and the deeper-analysis area.
3. Enter:

   ```text
   https://example.com
   ```

4. Click **Scan URL**.
5. Expected:
   - The page shows the normalised host `example.com`.
   - It reports that features were extracted.
   - Ten URL features are shown.
   - The model returns a label (`legitimate` for this example) and a disclaimer that the output is an estimate.

**Say:** “This endpoint is URL-only. It extracts ten lexical features and asks the local model for one class label. It does not fetch the site and does not produce a fused verdict.”

> If the model were missing or hash-invalid, the UI would report the prediction as unavailable while URL analysis still works. That is deliberate fail-closed behaviour.

---

### Part B — Lite analysis (2 minutes)

The lite endpoint is what the browser extension uses. It does **not** fetch the target site.

In PowerShell:

```powershell
$body = @{ url = 'https://example.com' } | ConvertTo-Json
Invoke-RestMethod -Uri 'http://127.0.0.1:5000/api/analyze/lite' `
  -Method Post -ContentType 'application/json' -Body $body |
  ConvertTo-Json -Depth 8
```

Expected: HTTP 200. For `example.com` the verdict is typically `inconclusive` with `evidence_sufficiency: limited`, because there is no HTML evidence and no stored evidence. **This is correct.** Lite mode does not assert safety from URL features alone.

Now try a deliberately suspicious URL pattern:

```powershell
$body = @{ url = 'https://xn--pypal-4ve.example.com/login' } | ConvertTo-Json
Invoke-RestMethod -Uri 'http://127.0.0.1:5000/api/analyze/lite' `
  -Method Post -ContentType 'application/json' -Body $body |
  ConvertTo-Json -Depth 8
```

Expected: a `suspicious` verdict with Unicode/brand indicators and a heuristic score. The exact number is not a probability.

**Say:** “Lite mode is intentionally conservative. It can flag strong local signals, but it cannot certify safety without page evidence. The extension treats inconclusive results as unknown, not safe.”

---

### Part C — Deeper multi-signal analysis (3 minutes)

In the dashboard:

1. Enter `https://example.com`.
2. Click **Deeper Analysis**.
3. Wait for the evidence collection to finish.

Expected with network access:

- HTML, DNS, domain/WHOIS, TLS, brand, and relationship evidence are returned.
- The risk dossier shows a verdict, risk level, heuristic score, evidence sufficiency, contributing indicators, negative indicators, evidence summary, recommended actions, and limitations.
- For `example.com`, the result is typically `likely_safe`, `low`, score `0`, sufficient evidence — because HTML was actually observed and no suspicious signal was found.

Expected without network access:

- Some sources are `unavailable` or `error`.
- The result becomes `inconclusive` or `low_concern`, not a false “safe”.
- The limitations explain that page content could not be inspected.

**Say:** “Each source reports its own availability. Fusion does not treat missing evidence as reassuring. A `likely_safe` verdict requires sufficient coverage and observed HTML.”

You can also show the raw response:

```powershell
$body = @{ url = 'https://example.com' } | ConvertTo-Json
Invoke-RestMethod -Uri 'http://127.0.0.1:5000/api/analyze/deeper' `
  -Method Post -ContentType 'application/json' -Body $body |
  ConvertTo-Json -Depth 10
```

---

### Part D — Controlled visual brand-impersonation demonstration (3 minutes)

This uses the **project owner’s own brand mark**, not a third-party trademark.

1. In the dashboard, enter:

   ```text
   https://mimictrace.ai
   ```

2. In the logo-crop field, choose:

   ```text
   C:\Users\anuna\mimictrace-ai-complete\detection\reference_catalog\assets\mimictrace_ai\mimictrace_ai_1.png
   ```

3. Click **Deeper Analysis**.
4. Expected:
   - Visual evidence status is `observed`.
   - Calibration state is `calibrated`.
   - The match result is `match` for `MimicTrace AI`.
   - The fused assessment contains `visual_brand_match`.
   - The documented controlled run produced a heuristic score of `10/100`, risk level `low`, verdict `low_concern`, assessment conclusive, and evidence sufficiency `partial`.
   - HTML/TLS/WHOIS may be unavailable if `mimictrace.ai` does not resolve. That is handled honestly and does not become a “safe” claim.

**Say:** “The visual catalog contains three generated variants of one own-brand mark. Calibration used those three variants plus blank, solid-colour, and colour-shape negatives. The thresholds are local and are not universal. A visual match is structural similarity evidence only — not proof of impersonation, ownership, or malicious intent.”

Do **not** describe this as a live assessment of a real website. The destination may not resolve; the visual path is what is being demonstrated.

If you want a second, non-visual deeper run, use `https://example.com` and show full evidence coverage.

---

### Part E — Inconclusive and failed behaviour (1 minute)

In the dashboard, enter a reserved, non-resolving domain:

```text
https://this-domain-should-not-resolve.invalid
```

Run **Deeper Analysis**.

Expected:

- DNS/WHOIS/TLS/HTML evidence is unavailable or errors.
- The verdict is `inconclusive`.
- The risk level is `inconclusive`.
- The limitations say evidence is insufficient and absence of negative indicators does not confirm safety.
- It is **not** shown as safe or low risk.

**Say:** “This is the most important integrity behaviour: unavailable evidence never creates false reassurance.”

---

### Part F — Browser extension (4–5 minutes)

The extension only calls `http://127.0.0.1:5000/api/analyze/lite`. It does not fetch page content and does not use content scripts.

#### F1. Load the extension

1. Open Edge and go to:

   ```text
   edge://extensions
   ```

2. Turn on **Developer mode**.
3. Click **Load unpacked**.
4. Select:

   ```text
   C:\Users\anuna\mimictrace-ai-complete\extension
   ```

5. Confirm the extension appears with no service-worker error.
6. Open the extension **Details** and confirm permissions are only `storage`, `tabs`, `notifications`, plus the two localhost origins.
7. Open **Extension options** and confirm:
   - Backend origin: `http://127.0.0.1:5000`
   - Timeout: `2500` ms
   - Automatic checks: on
   - Warnings: on

#### F2. Quiet behaviour with the real backend

Open these pages in separate tabs:

```text
https://example.com
https://mimictrace.ai
```

Expected:

- No OS notification.
- No `!` badge.
- No interstitial.
- The popup still shows the assessment (often `inconclusive`), correctly labelled as unknown safety.

**Say:** “Quiet does not mean safe. The extension stays silent for inconclusive results but shows a `?` state in the popup.”

#### F3. Controlled warning behaviour with the local mock

The mock is the only safe way to produce guaranteed suspicious/high-risk verdicts without visiting a real phishing site.

1. Stop Flask with `Ctrl + C`.
2. In PowerShell:

   ```powershell
   cd 'C:\Users\anuna\mimictrace-ai-complete'
   node extension\tests\mock-lite-server.mjs --enable-mimictrace-local-mock
   ```

3. Confirm the console lists the harmless test pages on port `5001`.
4. In Edge, open:

   ```text
   http://127.0.0.1:5001/likely-safe
   http://127.0.0.1:5001/low-concern
   ```

   Expected: no notification, no `!`, no interstitial.

5. Open:

   ```text
   http://127.0.0.1:5001/suspicious
   ```

   Expected: Windows notification, red `!` badge, redirect to the MimicTrace protection interstitial.

6. On the interstitial:
   - Confirm **Proceed anyway** is disabled until the acknowledgement checkbox is selected.
   - Confirm the page shows verdict, risk level, heuristic score (not a probability), assessment state, evidence sufficiency, reasons, indicators, actions, and limitations.
   - Use **Return to previous page** once.

7. Open:

   ```text
   http://127.0.0.1:5001/high-risk
   ```

   Expected: notification says high risk/critical, red `!`, interstitial with `high_risk` / `critical` / `96`.

8. Open:

   ```text
   http://127.0.0.1:5001/inconclusive
   http://127.0.0.1:5001/failed
   ```

   Expected: no notification, no interstitial, `?` badge, popup says safety is unknown.

9. Stop the mock with `Ctrl + C`, then restart Flask:

   ```powershell
   .\.venv\Scripts\python.exe run.py
   ```

**Important:** open the `5001` URLs, not `5000`. Port `5000` is the mock API and is POST-only.

---

## 5. The four manual browser checks — recorded PASS results (2026-12-03)

These four checks were performed manually in Microsoft Edge on **2026-12-03**. The Edge version was **not recorded**. The results below are the owner’s manual observations. Automated evidence exists separately, but the project’s QA rule does not substitute automation for human confirmation.

| Check | Manual result (2026-12-03) | Observed |
|---|---|---|
| 1. Rapid-redirect stress | **PASS** | Chain ended cleanly at `/r3`; final page correct; exactly one new `POST /api/analyze/lite` for the final URL; no warning, notification, or stale badge from intermediate URLs |
| 2. Browser-internal URL exclusions | **PASS** | `edge://settings/`, `edge://extensions/`, `about:blank`, and extension options produced no new backend `POST`s |
| 3. Simultaneous two-tab behaviour | **PASS** | Suspicious and high-risk pages each showed their expected warning; proceeding in one tab did not clear or alter the other |
| 4. Additional invalid-origin variations | **PASS** | All 12 invalid variations rejected; restored `http://127.0.0.1:5000`, 2500 ms, automatic checks on, warnings on |

The exact steps below are retained so the checks can be re-run before a demonstration.

### Check 1 — Rapid-redirect stress

**Purpose:** prove that a redirect chain produces one final check, not a storm of checks.

1. Keep Flask running on `5000`.
2. Start a harmless local redirect server on `5002`:

   ```powershell
   node -e "const http=require('http');http.createServer((q,s)=>{const u=q.url;if(u==='/r1'||u==='/r2'){s.writeHead(302,{Location:u==='/r1'?'/r2':'/r3'});s.end();}else{s.writeHead(200,{'Content-Type':'text/html'});s.end('<!doctype html><title>final</title><h1>final</h1>');}}).listen(5002,'127.0.0.1',()=>console.log('open http://127.0.0.1:5002/r1'));"
   ```

3. Watch the Flask console.
4. In Edge, open:

   ```text
   http://127.0.0.1:5002/r1
   ```

5. Expected:
   - The tab ends at `/r3`.
   - The Flask console shows the final URL check, not three separate scans.
   - No notification/interstitial for this harmless page.
   - No stale badge from an intermediate URL.

6. Stop the redirect server with `Ctrl + C`.

**Pass criterion:** no scan storm and no stale result. If you see one POST for the final URL, the check passes.

**Recorded result (2026-12-03):** PASS — the tab ended on `/r3` with the final page correct, exactly one new POST was observed for the final URL, and no warning, notification, or stale badge appeared.

---

### Check 2 — Browser-internal URL exclusions

**Purpose:** prove the extension does not scan browser or extension pages.

1. Keep Flask running and watch its console.
2. In Edge, open each of these in turn:

   ```text
   edge://settings/
   edge://extensions/
   about:blank
   ```

3. Also open the extension’s own options page:

   ```text
   edge://extensions → MimicTrace AI → Extension options
   ```

4. Expected: **zero** new `POST /api/analyze/lite` lines in the Flask console.

**Pass criterion:** no backend request for any internal page.

**Recorded result (2026-12-03):** PASS — `edge://settings/`, `edge://extensions/`, `about:blank`, and the extension options page produced no new backend POSTs.

---

### Check 3 — Simultaneous two-tab behaviour

**Purpose:** prove two warning tabs do not overwrite each other.

1. Stop Flask. Start the mock:

   ```powershell
   node extension\tests\mock-lite-server.mjs --enable-mimictrace-local-mock
   ```

2. Open two new tabs at almost the same time:

   ```text
   http://127.0.0.1:5001/suspicious
   http://127.0.0.1:5001/high-risk
   ```

3. Expected:
   - Each tab shows its **own** interstitial.
   - The first shows `suspicious` / `high`.
   - The second shows `high_risk` / `critical`.
   - Each **Proceed anyway** approval applies only to its own tab and URL.
   - No tab shows the other tab’s verdict.
   - The popup for each tab shows its own result.

4. Use **Return to previous page** in one tab and confirm the other tab is unaffected.

**Pass criterion:** no cross-tab contamination.

**Recorded result (2026-12-03):** PASS — each tab kept its own warning; proceeding in one tab did not clear or alter the other tab.

---

### Check 4 — Additional invalid-origin variations

**Purpose:** prove the backend-origin setting is narrowly constrained.

1. Open the extension options page.
2. Try each of these values and click **Save**:

   ```text
   http://example.com:5000
   https://localhost:5000
   http://127.0.0.1:8000
   http://127.0.0.1:5000/api
   http://127.0.0.1:5000?x=1
   http://127.0.0.1:5000/#fragment
   http://user@127.0.0.1:5000
   http://[::1]:5000
   http://127.0.0.1:5000/a b
   javascript:alert(1)
   not a url
   (empty)
   ```

3. Expected for every value: **“Settings were not saved.”** with a validation message.
4. Restore the valid default:

   ```text
   http://127.0.0.1:5000
   ```

   2500 ms, automatic checks on, warnings on. Save.

**Pass criterion:** all 12 invalid origins are rejected and the valid origin persists.

**Recorded result (2026-12-03):** PASS — all 12 invalid variations were rejected; `http://127.0.0.1:5000`, 2500 ms, automatic checks on, and warnings on were restored and persisted.

---

## 6. Screens to capture for your report

Capture these in order:

1. Dashboard home page.
2. Standard analysis for `https://example.com` showing ten features and the model label.
3. Lite JSON output for `https://example.com` (shows `inconclusive` / `limited`).
4. Lite JSON output for `https://xn--pypal-4ve.example.com/login` (shows `suspicious`).
5. Deeper analysis dossier for `https://example.com`.
6. Controlled visual match for `https://mimictrace.ai` with `mimictrace_ai_1.png`.
7. Inconclusive deeper result for `https://this-domain-should-not-resolve.invalid`.
8. Extension quiet tab (no badge, popup shows unknown/inconclusive).
9. Extension warning: Windows notification + red `!` badge + interstitial.
10. Interstitial detail section (score labelled heuristic/not a probability).
11. Inconclusive extension tab with `?` badge.
12. Two-tab test showing two different interstitials.
13. Options page rejecting an invalid origin.
14. Flask console showing one final POST for the redirect chain.
15. Terminal output of the two test suites.

Store them in `docs\screenshots\` or your report folder. Do not overwrite the existing paper screenshots.

The four manual checks behind items 12–14 were recorded PASS on 2026-12-03. Re-capture screenshots only if you want fresh visual evidence for the report; the results themselves are already recorded in section 5.

---

## 7. What to explain to faculty

Use this short narrative:

> “MimicTrace AI is a research prototype for multi-signal phishing and impersonation analysis. It does not rely on one classifier. It extracts URL features, optionally runs a local model, inspects static HTML over HTTPS, checks DNS, domain registration, and TLS, compares a logo crop against a calibrated own-brand perceptual-hash catalog, and fuses the available signals into an explainable risk assessment.
>
> The important design choice is uncertainty handling. If evidence is missing, blocked, or inconclusive, the system says so. It does not turn missing evidence into a safe verdict. The browser extension uses the lightweight endpoint and warns only for suspicious or high-risk results; it warns after navigation because the current permissions do not include pre-navigation blocking.
>
> The visual catalog deliberately covers only my own MimicTrace AI mark. It is not a third-party brand-recognition system. The 0–100 score is heuristic signal strength, not a probability. The model and dataset are hash-verified and unchanged. Experiment A, the hostname-feature study, remains NOT READY pending supervisor decisions.”

Then demonstrate. Do not claim external validation.

---

## 8. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `ModuleNotFoundError` | Wrong Python interpreter | Use `.\.venv\Scripts\python.exe`, not bare `python`. |
| `Address already in use` on 5000 | Another Flask/mock process is running | `Get-NetTCPConnection -LocalPort 5000 -State Listen`, identify the PID, stop only your own process. |
| Dashboard loads but scan fails | Backend stopped or JavaScript error | Check the Flask console and the browser DevTools console; restart Flask. |
| Model prediction unavailable | Model missing or hash mismatch | Do not retrain. Check the SHA-256 against the expected value and report it. |
| `mimictrace.ai` does not resolve | Domain not live in this environment | Expected. The visual path still works; deeper evidence reports unavailable. Use `example.com` for full-coverage demo. |
| Deeper result is inconclusive | Network blocked or target unreachable | Expected. Explain that unavailable evidence is not safety. |
| Extension shows no warning | Result was likely-safe/low-concern/inconclusive, or backend origin wrong | Check the popup and options; remember quiet ≠ safe. |
| Extension shows `?` | Inconclusive, failed, or invalid response | Correct behaviour; explain unknown safety. |
| No Windows notification | Notifications disabled or Focus Assist | Enable Windows notifications for Edge; the interstitial/badge path is separate. |
| Mock page says “POST-only” | You opened port 5000 | Use the `5001` URLs. |
| Extension will not load | Wrong folder selected | Select the `extension` folder that contains `manifest.json`. |
| Service worker error | Extension reload needed | `edge://extensions` → Reload; then inspect the service worker console. |
| Two-tab test shows one result twice | Tabs were opened too far apart or old state persisted | Close both tabs, reload the extension, repeat within a few seconds. |
| Tests fail after a change | Environment or code drift | Run `.\.venv\Scripts\python.exe -m pytest -q` and `node --test extension\tests`; do not “fix” by changing thresholds. |

### Reset extension state safely

1. `edge://extensions`
2. Remove the unpacked MimicTrace AI extension.
3. Reload it from `C:\Users\anuna\mimictrace-ai-complete\extension`.
4. Open options and restore `http://127.0.0.1:5000`, 2500 ms, auto on, warnings on.

This clears stale tab/session state without touching project files.

---

## 9. Exact test commands and expected results

```powershell
cd 'C:\Users\anuna\mimictrace-ai-complete'
.\.venv\Scripts\python.exe -m pytest -q
```

Expected (verified 2026-12-02):

```text
434 passed, 2 skipped, 169 subtests passed
```

```powershell
node --test extension\tests
```

Expected (verified 2026-12-02):

```text
tests 69
pass 69
fail 0
skipped 0
```

Do not count skipped tests as passed.

---

## 10. Limitations to state explicitly

1. No external, temporal, or live validation has been performed.
2. The model is a ten-feature baseline; its output is one signal, not a verdict.
3. The fusion score is heuristic and is **not** a probability.
4. The visual catalog covers only the owner’s MimicTrace AI mark, built from generated assets.
5. Text brand matching covers five well-known brands and an incomplete confusable map.
6. Lite mode often returns `inconclusive` because it has no page evidence. That is by design.
7. The extension warns after navigation; it does not block the initial request.
8. The extension has no content scripts and does not inspect page DOM, cookies, or credentials.
9. The four manual browser checks passed on 2026-12-03; they cover only the scenarios in section 5 and do not establish general browser protection.
10. Experiment A is **NOT READY**; no `δ_F1`, false-positive budget, or fold-consistency rule has been approved.
11. No production deployment, hosting, TLS termination, or durable evidence storage has been validated.
12. The 10/100 controlled visual score must not be presented as a probability or as real-world performance.

---

## 11. Shutdown checklist

1. Stop the mock server or Flask with `Ctrl + C`.
2. Stop the redirect server with `Ctrl + C`.
3. Close the Edge test tabs.
4. Optional: remove the unpacked extension if this is a shared machine.
5. Confirm no leftover listeners:

   ```powershell
   Get-NetTCPConnection -State Listen |
     Where-Object { $_.LocalPort -in 5000,5001,5002 }
   ```

6. Do not commit or push anything. This working copy is not a Git repository.

---

## 12. One-page run sheet

| Time | Action | Expected |
|---|---|---|
| 0:00 | Start Flask, open dashboard | Health `ok`, dashboard loads |
| 1:00 | Scan `https://example.com` | Ten features, legitimate label |
| 3:00 | Lite JSON for `example.com` | `inconclusive`, `limited` |
| 4:00 | Lite JSON for `xn--pypal-4ve...` | `suspicious`, score shown as heuristic |
| 5:00 | Deeper `https://example.com` | Full evidence, `likely_safe` or honest inconclusive |
| 8:00 | Deeper `https://mimictrace.ai` + own mark | Visual `match`, low-concern, structural evidence only |
| 10:00 | Deeper `.invalid` domain | `inconclusive`, not safe |
| 11:00 | Load extension, quiet pages | No notification/badge/interstitial |
| 12:00 | Mock suspicious/high-risk | Notification, `!`, interstitial |
| 13:00 | Mock inconclusive/failed | `?`, no notification, unknown safety |
| 14:00 | Four manual checks (recorded PASS 2026-12-03) | Re-confirm; no open items expected |
| 15:00 | Stop everything | No listeners left |

---

**Bottom line:** demonstrate the pipeline, the uncertainty handling, and the integrity controls. Do not oversell the score, the brand coverage, or the extension’s blocking ability.

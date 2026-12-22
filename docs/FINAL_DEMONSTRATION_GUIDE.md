# Final College Demonstration Guide

**No real malicious website is used.** Normal examples use IANA-reserved `example.com` / `example.org`, reserved `.invalid`, and local controlled fixtures. The suspicious extension demo uses `extension/tests/mock-lite-server.mjs`, not a real phishing target. Nothing is deployed. `mimictrace.ai` is not assumed live; currently `NXDOMAIN`.

## 1. One-time checks

```powershell
cd C:\Users\anuna\mimictrace-ai-complete
.\.venv\Scripts\python.exe --version
node --version
.\.venv\Scripts\python.exe -m pip check
Get-FileHash -Algorithm SHA256 .\models\phishing_url_model.joblib
Get-FileHash -Algorithm SHA256 .\datasets\raw\phiusiil_phishing_url_dataset.zip
```

Production model `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371`; dataset `0A639FD03AEA6308C5B1C10C92AA23C2CE1505447A9137271865CD0BADC9A59A`. No retrain. No `git`. Optional tests:

```powershell
.\.venv\Scripts\python.exe -m pytest -q
node --test extension\tests\*.test.mjs
```

## 2. Start backend

PowerShell window A:

```powershell
cd C:\Users\anuna\mimictrace-ai-complete
.\.venv\Scripts\python.exe run.py
```

Do not close. Wait `Running on http://127.0.0.1:5000`. `FLASK_DEBUG` not needed. Backend `127.0.0.1`, port 5000. If occupied, identify own PID only:

```powershell
Get-NetTCPConnection -LocalPort 5000 -State Listen
```

PowerShell window B:

```powershell
Invoke-RestMethod http://127.0.0.1:5000/health
```

Expected `status: ok`.

## 3. Open application

```powershell
Start-Process http://127.0.0.1:5000
```

Or open `http://127.0.0.1:5000`. Dashboard has **Overview**, **Live Scanner**, **SOC Dashboard**, **Technology**. Static dashboard cards/3D illustration aren't live evidence. Explain no persistent global metrics. Primary UI button is **ANALYSE WEBSITE TARGET**; `docs/RMIPR...` historical “Scan URL” wording differs. `example.com` / `example.org` quick presets are normal targets; no suspicious real site. `mimictrace.ai` DNS isn't needed for own-mark visual test.

## 4. Normal website check

1. Go **Live Scanner**.
2. Enter `https://example.com`.
3. Click **ANALYSE WEBSITE TARGET →**.
4. Wait radar; button re-enables; error/unknown not safe.
5. Show host, ten features, `FEATURES EXTRACTED`, model `legitimate`/`phishing` estimate or `Model Estimate Unavailable`, disclaimer. `/api/analyze` output is not guarantee/full fusion. 
6. Optional **Deeper Analysis ⚡**; no logo required; visual `not_run/no_image_uploaded`. With network, static HTML + DNS/WHOIS/TLS + brand + relationships; without, source statuses honest; inconclusive not safe. 
7. `https://example.org` normal alternative. No real malicious. Reserved `.invalid` safe inconclusive test separate. `http://` URL may lack HTTPS target evidence; no safe fallback.

PowerShell equivalent:

```powershell
$body = @{ url = 'https://example.com' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:5000/api/analyze -ContentType application/json -Body $body | ConvertTo-Json -Depth 8
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:5000/api/analyze/lite -ContentType application/json -Body $body | ConvertTo-Json -Depth 10
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:5000/api/analyze/deeper -ContentType application/json -Body $body | ConvertTo-Json -Depth 12
```

## 5. Load Microsoft Edge extension

1. Backend on `http://127.0.0.1:5000`.
2. `edge://extensions`.
3. **Developer mode** on.
4. **Load unpacked** → `C:\Users\anuna\mimictrace-ai-complete\extension`.
5. Confirm no service worker error; `manifest_version=3`.
6. Extension **Details/options**: backend `http://127.0.0.1:5000`; **not** `localhost` required; no remote; timeout 2500; auto on; warnings on. `http://localhost:5000` optional existing allowlist not substitute for required default. No `webRequest`, `declarativeNetRequest`, `<all_urls>`, content scripts, page DOM/credentials. 
7. Reload extension if needed. Use `Ctrl+Shift+J` service worker / popup DevTools to check local request only `POST /api/analyze/lite`, body `{"url":"..."}`. 
8. `likely_safe`/`low_concern` quiet; no notification; popup full result. `suspicious`/`high_risk` notification `!` + protection interstitial; acknowledgement for **Proceed anyway**; **Return**; warns after navigation no pre-block. `inconclusive`/failed `?`, safety unknown, no safe claim. Failed backend unknown. 
9. Normal `https://example.com`, `https://example.org`, no fabricated safe counts. `mimictrace.ai` no DNS currently. 

## 6. Controlled suspicious website fixture

**No real malicious site.** `https://xn--pypal-4ve.example.com/login` is reserved `.example.com` and may be used as a URL-only controlled pattern, but primary recommended demo is local mock. Use extension safe controlled server:

1. Stop Flask on 5000 (`Ctrl+C` window A).
2. PowerShell B/C:
   ```powershell
   cd C:\Users\anuna\mimictrace-ai-complete
   node extension\tests\mock-lite-server.mjs --enable-mimictrace-local-mock
   ```
3. Confirm `mimictrace-local-test-mock`, API `127.0.0.1:5000` **POST only**, pages `127.0.0.1:5001`. Open **5001 pages**, not API 5000. 
4. Normal quiet: `http://127.0.0.1:5001/likely-safe`, `http://127.0.0.1:5001/low-concern`. No `!`, interstitial. 
5. Suspicious `http://127.0.0.1:5001/suspicious`: notification + `!` + interstitial; `suspicious`, `high`, score 60 **controlled fixture not production performance**. 
6. High-risk `http://127.0.0.1:5001/high-risk`: notification + `!`, `high_risk`, `critical`, score 96 controlled, `sufficient`; not real attack; informed proceed only after acknowledgement; return. 
7. `http://127.0.0.1:5001/inconclusive`, `http://127.0.0.1:5001/failed`: `?`, no notification/interstitial, safety unknown. 
8. Ctrl+C mock; restart Flask. Do not use real malicious website. `CONTROLLED TEST` indicates not production detector. 
9. Existing Python test `tests.test_routes.TestAnalyzeLiteRoute.test_lite_unicode_confusable_brand_can_trigger_warning_verdict` uses `https://gοogle.com/`, a URL-only local pattern; not live malicious. `xn--pypal-4ve.example.com` pattern not real site. 

## 7. Own-brand visual controlled fixture

1. `https://mimictrace.ai` URL does **not** need DNS; don't claim live site; `mimictrace.ai` currently `NXDOMAIN`.
2. **Deeper Analysis**, logo crop choose `C:\Users\anuna\mimictrace-ai-complete\detection\reference_catalog\assets\mimictrace_ai\mimictrace_ai_1.png`.
3. Visual `observed`, `calibrated`, `match_result.status=match`, `MimicTrace AI`, `mimictrace_ai_1`, `visual_brand_match`, pHash/dHash distance 0 for exact generated asset. 
4. Existing documented controlled score 10/100 etc in `docs/RMIPR...` is **historical controlled run**, not current fabricated live `mimictrace.ai`; current run output depends evidence. `likely safe` not from visual alone; inconclusive if infrastructure missing. 
5. Three generated own-brand variants; no third-party; no malicious site. 

## 8. Explain risk assessment

- **URL features**: scheme, length, path, dots, hyphens, `@`, digits, raw IP, suspicious keyword; root slash normalized. 
- **ML**: local hash-verified StandardScaler+LogisticRegression, ten features, class balanced; class label estimate not probability. 
- **Evidence**: static HTML forms/password/login/cross-domain/external/invalid/meta/hidden/links/redirects; DNS A/AAAA/MX/NS/TXT; WHOIS registration/registrar/expiry; verified TLS SAN/date; local brand Unicode/edit; optional logo pHash/dHash; graph. `observed`, `unavailable`, `error`, `not_run`. 
- **Fusion**: positive + negative; dedup; group caps; clamp; **0–100 not probability**; `low 0–24`, `moderate 25–49`, `high 50–74`, `critical 75–100`, `inconclusive`. `likely_safe`, `low_concern`, `suspicious`, `high_risk`, `inconclusive`; `assessment_state`; `evidence_sufficiency sufficient/partial/limited`; `verdict_reason`, indicators, actions, limitations. No `confidence`. 
- **Unknown**: no source = not clean; `unavailable/error/not_run`, model unavailable, timeout, invalid, fusion failure, backend failure, extension invalid response never safe. `likely_safe` requires observed HTML + sufficient coverage, still not guarantee. 
- **UX**: `likely_safe`/`low_concern` quiet; suspicious/high-risk warning; unknown `?`; no unnecessary normal-site alarm. 
- Recommend verify official domain, don't enter credentials on suspicious, no pre-nav guarantee. 

## 9. Explain AI methodology

- Deterministic parsing/features + local ML + static evidence + expert-defined signal weights + evidence-fusion, not one black-box classifier. 
- `StandardScaler`, balanced logistic regression; model artifact hash verified before `joblib.load`; label mapping; original source labels inverted; fixed feature order; no retraining; `models/training_runs/.../provenance.json`; dataset UCI PhiUSIIL CC BY 4.0; 235,795→235,370; grouped folds; no timestamps. 
- **Baseline evaluation (existing repository result, not Experiment A):** five `Domain`-grouped folds; no URL/domain overlap; corrected F1 .942431 ± .000583, precision .974312 ± .001706, recall .912575 ± .001746, accuracy .952386 ± .000470; pooled `[[132431,2419],[8788,91732]]`; original semantics shown separately and not real-world superiority. Not rerun CV in final test command; current regression test counts separate. 
- **Experiment A PENDING**, no result. 
- Evidence weights not learned calibrated production thresholds? Actually fixed weights; `likely_safe` logic. Visual separate own-brand calibration only. 

## 10. Advantages

- Multi-signal transparency and exact statuses; no hidden dummy; no safe on failure; conservative unknown; no false 0=safe. 
- Bounded offline lite + safe deeper; no extension page scraping; no real malicious demo; local privacy; static text safe; no CDN. 
- Reproducible model + dataset + provenance + tests; no retrain; no scoring change in final fixes; model hashes. 
- Professional demonstration plus controlled fixtures + honest paper. 

## 11. Limitations and future scope

No production; no external/temporal; no real-world accuracy; no third-party visual; no full JS/dynamic; no pre-nav; no persistent evidence; no guaranteed network; no production DNS/TLS; no auth; no `mimictrace.ai`; no source license; no IEEE acceptance; Experiment A pending. No real malicious test. 
Future after approvals: external eval; Experiment A; calibration; persistence; broader tests; production; no current claim. 

## 12. Cleanup

Ctrl+C Flask/mock/any own local server; close test tabs; optional remove unpacked extension. Only own PIDs. No files deleted, no `git`, no `mimictrace.ai` DNS. `Get-NetTCPConnection -State Listen | Where-Object { $_.LocalPort -in 5000,5001,5002 }`.

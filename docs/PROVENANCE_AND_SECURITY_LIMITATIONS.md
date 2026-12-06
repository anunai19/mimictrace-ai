# MimicTrace AI — Provenance & Security Limitations

**Honest scope. NOT production ready. NOT IEEE ready. No unsupported claims. Read‑only inspection; nothing modified; no secrets printed; no retrain; no recalibration; no `EXPECTED_MODEL_SHA256` change.** Publication‑facing; no personal machine paths. Cite `docs/PUBLICATION_OWNER_DECISIONS.md` for owner decisions.

---

## 1. Model verification facts (VERIFIED read‑only; not re‑loaded here)

| Fact | Value | Status |
|---|---|---|
| Runtime `models/phishing_url_model.joblib` size | **3,428 B** | verified |
| Runtime model SHA‑256 | **`F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371`** | verified (multiple copies incl backup) |
| `models/model_utils.py::EXPECTED_MODEL_SHA256` | **`F498A0D2…4371`** | verified match |
| Verification order | `models/predict_model.py` `verify_model_artifact` SHA‑256 **before `joblib.load`**; mismatch→`ModelIntegrityError`, no unpickling; `ModelUnavailableError`/`ModelPredictionError`→graceful `unavailable`; `expected_sha256=None` synthetic‑tests‑only | read |
| Model type | `joblib`/pickle `Pipeline` `scaler`=`StandardScaler`,`classifier`=`LogisticRegression`(`C=1.0,class_weight=balanced,max_iter=1000,random_state=42,solver=lbfgs,tol=1e-4,fit_intercept`,no probability calibration); keys `model/feature_names/dataset`; **no inherent safety; integrity=pinned SHA‑256** | read |
| 10 features / order | `url_length,hostname_length,path_length,dot_count,hyphen_count,at_symbol_count,digit_count,uses_https,uses_ip_address,suspicious_keyword_count` | verified vs `detection.url_analyzer.analyze_url` + `provenance` |
| Labels | `model_label_mapping {"0":"legitimate","1":"phishing"}`; output `label`,`is_phishing`,`status`,disclaimer | verified |
| `models/phishing_url_model.original.joblib` | 3,393 B `80B646B4…`; **not pinned; not loaded; not runtime; not published** | verified |
| `models/training_runs/f460ed90-…/phishing_url_model.joblib` | byte‑identical `F498…`; **not runtime; excluded from index (not deleted)** | verified |
| `models/training_runs/f460ed90-…/provenance.json` | intact; `artifact.sha256=f498…4371`; sha `96B8A81B0EB710E338D7B0EAC152492CE294C54C2D60117E0A920A9A054E8002` | verified |
| `.gitignore` / `.dockerignore` model inclusion | `*.joblib` + `!models/phishing_url_model.joblib`; `*.original*`,`*.backup*`,`models/training_runs/**/phishing_url_model.joblib`,`models/phishing_url_model.original.joblib`,`models/*.original.joblib`,`models/*.backup.joblib` ignored; `git check-ignore` clears `models/phishing_url_model.joblib`; no `*.joblib` blanket; `Dockerfile COPY models`; provenance not excluded | verified read‑only |

## 2. Calibration facts (VERIFIED; unchanged)

`detection/reference_catalog/manifest.json` **`1.0.0-calibrated`,`mode=asset_backed`,`calibration_status=calibrated`, `calibration.phash_max_distance=12`,`dhash_max_distance=6`,`combined_max_distance=14`,`min_margin=1`,`method=local_own_brand_calibration`,`notes`, brand `mimictrace_ai`,`MimicTrace AI`,`canonical_domain=mimictrace.ai`, 3 variants `mimictrace_ai_1/2/3`, sha256 + `phash_64`/`dhash_64`.** manifest sha `198d5873…`; assets `79e52dff…`,`9cbfbeca…`,`93439510…`; **workspace==backup==auth; unchanged.** `detection/visual_matcher.py`,`detection/visual_catalog.py`. **No threshold/calibration change.** `docs/CURRENT_STATUS` notes `mimictrace.ai` *confirm or change*; **`mimictrace.ai` ownership UNVERIFIED.** remote `master` has `1.0.0-uncalibrated/hash_only/empty` (older); not used. 

## 3. Provenance discrepancy table (`models/training_runs/f460ed90-…/provenance.json`)

**Not rewritten to appear reproducible; timestamps/commit not changed; `working_tree=dirty` preserved; `observed_unattested` preserved.**

| Field | Recorded at training | Current source | Disposition |
|---|---|---|---|
| `artifact.sha256` / pinned model | `f498a0d2…4371` | `models/phishing_url_model.joblib` `F498…4371` | **VERIFIED match; pinned unchanged** |
| `preprocessing.feature_extractor_source_sha256` / `source_code.file_hashes[detection/url_analyzer.py]` | `80754b03b2c8f7d6f1f125540b9a511fd27e9701030452f5f68abc02bb2b614d` | `detection/url_analyzer.py` sha256 `C96E4774…`/`CBD00ACD…`(LF); 2432 vs remote 1410 | **MISMATCH; feature *output* schema still matches; NOT exact source reproduction; UNVERIFIED** |
| `source_code.file_hashes[models/model_utils.py]` | `85f736ce5aa837d8a4e7ad1dfa5be90010238699910e921a931d468bffc72c88` | `81E8B302D5B935E6EB0217817D336F68EDD54409401DA19E8995331591EF1DA3` | **MISMATCH** |
| `source_code.file_hashes[requirements.txt]` | `fb753fde3585f96b8e8f2a053cd4f06b0c0030fac9999e799e20800a538005a4` | `C2E1AD07755747252F214B95FA5BDD1AA159AE44D0A7EF974EC7D8FD34E88815` | **MISMATCH** |
| `source_code.file_hashes[models/provenance.py]` | `3384169f…` | `3384169F…` | **match** |
| `source_code.file_hashes[models/train_model.py]` | `fb3852fb…` | `FB3852FB…` | **match** |
| `source_code.git_commit` | `91eaaafcbe0886ecfe9355c5154ce74e2054c51e` | `HEAD==origin/master==91eaaaf…` | match commit; **source files since changed/staged** |
| `working_tree` | `dirty` | publishing workspace has staged/unstaged/untracked | **`dirty` honest; not rewritten** |
| `timestamps.trust_status` | `observed_unattested` | — | **`observed_unattested`; `source=computer_clock`; no independent attestation** |
| `source_manifest_sha256` | `4c20c067…` | — | **not re‑derived; UNVERIFIED** |
| `split`/`evaluation` | `StratifiedGroupKFold 5 fold0 shuffle rs42 Domain`, no overlap, `p0.9723 r0.9128 F1 0.9416`, `most_frequent F1=0`, single fold no temporal split no tuning, `mimictrace…`? no | historical | **historical; not re‑run; NOT production accuracy; `docs/CURRENT_STATUS` + `docs/EXPERIMENT_A_STATUS`** |
| `dataset` | PhiUSIIL UCI967 CC‑BY‑4.0 `0a639…`,`retrieved 2026-11-15`,235,795−425=235,370,134,850/100,520,`original_label_mapping`→`model_label_mapping`,`REQUIRED_COLUMNS`,`retrieved` | `datasets/raw/*.zip` sha `0a639…`,`datasets/README` | **attribution recorded; dataset distribution + full CC‑BY‑4.0 attribution UNVERIFIED** |
| `environment` | `CPython 3.13.9`,`joblib1.6.0`,`numpy2.5.5`,`pandas3.1.1`,`sklearn1.9.1`,Windows | current app `Python 3.12.10`,`pytest9.2.0`,`Node v26.13.1`,`pip check` clean | **different training env; current app env verified; `pip check` not reproducibility** |
| `model_redistribution` | no separate license | `docs/PUBLICATION_OWNER_DECISIONS.md` | **UNVERIFIED; owner decision** |

**Conclusion: pinned runtime artifact SHA‑256 verified; exact model reproducibility from current source tree NOT verified; do not claim reproducible. No retrain; no provenance rewrite.**

## 4. Security & secret review (publication‑focused; no values printed; no protected behavior changed)

**Checked read‑only:** current tracked + staged + unstaged + untracked + ignored text; `git grep --cached`+`HEAD`+**all commits** (`git rev-list`, repo 3 commits + staged + `main`, no fetch); `git check-ignore`. 

**Credential/secret patterns:** `-----BEGIN…PRIVATE KEY`, AWS `AKIA/ASIA`, `ghp_/gho_/github_pat_`, `xox[baprs]`, `sk-`, `*TOKEN`,`*SECRET`,`*PASSWORD`,`AWS_SECRET_ACCESS_KEY`,`OPENAI_API_KEY`,`ANTHROPIC_API_KEY`, credential URLs, bearer, `.env`,`*.secret`,`secrets/`,`credentials.json`,`service-account*`,`*.key`,`*.pem`,`*.p12`,`*.pfx`,`*.jks`,`*.keystore`,`.npmrc`,`.pypirc`,`*.sqlite/*.db`,`*.tfstate`,`*.tfvars`. **No real secret found; no `.env`; no `SECRET_KEY`/`app.secret_key`.** Only **synthetic** test fixtures + `# SYNTHETIC…not a real credential…` comments; not real. **If a real secret is later found: do not copy value; identify file+line; stop; block; rotate via provider.** 

**Personal paths:** publication‑staged `docs/*` sanitized (`<repository-root>`,`$env:TEMP`,`MIMICTRACE_PYTHON`); my `docs/FINAL_AUDIT` `<repository-root>`; no personal machine paths in these publication‑facing docs. **`.reconciliation-backups`/`.test-tmp`/`.pytest_cache`/`.venv`/`__pycache__` not published.** (A read‑only workspace copy `WS` and verified `BK` exist outside a publication snapshot; not part of intended repo.) 

**`.gitignore`/`.dockerignore` ordering + model inclusion checked.** 

## 5. Security limitations / production readiness (NOT production ready)

- No **CORS**; security headers set; `connect-src 'self'`; `unsafe-inline`; `frame-ancestors none`; `nosniff`;`DENY`;`no-referrer`;`Permissions-Policy`. **Same‑origin proxy / add CORS (not done).** 
- **No authentication/authorization; no TLS in app; no secret store; no `SECRET_KEY`; `0.0.0.0` Gunicorn; single‑process rate limit; `FLASK_DEBUG` off; `MAX_CONTENT_LENGTH`; `_DEEPER_ANALYSIS_SLOTS`; `429/503/413`; sanitized evidence.** 
- **No public production deployment/hosting; no `mimictrace.ai`; not production ready.** 
- `inconclusive`≠safe; `success=true`≠safe; `unavailable/error/not_run`≠safe; `risk_score=0`≠safe; `assessment_state`; `evidence_sufficiency`; `likely_safe` requirements. 
- **Browser extension** MV3 `storage/tabs/notifications`,`127.0.0.1/localhost:5000`,no content scripts/`<all_urls>`,no credentials/DOM,no `LICENSE`; not claimed connected. 

## 6. Secret-scan coverage and limitations (`UNVERIFIED` where noted)

**NOT exhaustive:** history‑wide (beyond `git grep` on 3 commits + staged + `main`); removed‑file‑in‑history; **binary artifacts** (`*.joblib`,`*.png`,`*.pdf`,`*.zip`,`*.docx`,`*.woff2`,fonts) not reverse‑engineered/payload‑scanned; no external secret scanner; no entropy analysis; no `git lfs`/hook check; `.gitignore` can't retro‑remove committed/unstage; `UNVERIFIED`. No `run_secret_scanning` (would surface token values; intentionally not used). 

## 7. `git diff --cached --check` / `git diff --check` honesty

- `git diff --check` (working vs index): **clean (exit 0)** in this run. 
- `git diff --cached --check`: **NOT clean (not claimed clean).** Pre‑existing in **index**; NOT introduced by my edits; NOT correctable in index without `git add`/`git restore`-to-index + re‑add (not performed); my working‑tree doc fixes don't change cached check. Categories: 
  - `app/static/vendor/three.r125.min.js` **minified vendored** embedded header trailing whitespace → **NOT modified; unresolved** (don't rewrite minified vendor). 
  - `docs/EXPERIMENT_A_STATUS.md`,`docs/FINAL_AUDIT.md`,`docs/stage_2_*` **intentional Markdown 2‑space hard breaks + trailing whitespace** → **NOT removed (don't remove meaningful formatting); unresolved.** 
- Report **`git diff --check`** and **`git diff --cached --check`** separately; never claim both clean.

## 8. Lovable integration readiness (contract vs actual; NOT claimed connected/deployed)

`docs/LOVABLE_API_INTEGRATION_CONTRACT.md` matches `app/routes.py` + `app/__init__.py` + `run.py` + `wsgi.py` + `detection/*`. Four endpoints `GET /health`,`POST /api/analyze`,`POST /api/analyze/lite`,`POST /api/analyze/deeper`. Request payloads/JSON/multipart; response `success`,`analysis{normalized_url,hostname,features,prediction}`,`risk_assessment`,`evidence` `EvidenceRecord{source,observation,status,uncertainty}`; `400/413/429/500/503`,`success=false`,`status=unavailable`,`not_run`,`error`; `inconclusive`≠safe; no fake fields. No auth; no CORS; localhost dev `127.0.0.1:5000`; **same‑origin proxy `/api`,`/health`→backend OR add CORS (not done); hosted HTTPS backend reachable; not `127.0.0.1` for hosted Lovable; production WSGI; `MIMICTRACE_RATE_LIMIT_PER_MINUTE`; `FLASK_DEBUG` off; `inconclusive`≠safe.** `/api/analyze/lite` safest default. **Target existing Lovable UI; separate `mimictrace-dashboard` NOT Lovable; not connected/deployed; no backend/frontend change.** **Minor contract↔code note (not changed):** contract §4.4 413 logo text vs code `The uploaded logo crop exceeds…`. **`/api/analyze/lite` local; remote `master` older.**

## 9. IEEE / Experiment A

`docs/ieee_paper/MimicTrace_AI_IEEE_Draft_Final.tex` canonical. **No IEEE acceptance/publication/submission readiness; `IEEEtran.cls`/version/license UNVERIFIED; no new PDF; no fabricated refs/results; historical preserved.** **Experiment A PENDING.** 

---

**Net:** pinned model + calibration + six Stage‑1 + `docs/LOVABLE…` + tests (`436/2/173`+`69`) + `pip check` + `git diff --check` + original/backup integrity verified; **cached whitespace not clean; provenance source‑sha mismatches + `working_tree=dirty` + `observed_unattested`; secret‑scan scope; licensing/model/dataset/`IEEEtran`/`mimictrace.ai`/`main`-vs-`master`/production UNVERIFIED.** See `docs/PUBLICATION_OWNER_DECISIONS.md`.

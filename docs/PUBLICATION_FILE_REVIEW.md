# MimicTrace AI — Publication File Review & Conflict Ledger

**Read‑only classification; nothing modified; no historical artifact deleted; no `git add`; `git restore --staged` used once (path‑specific).** Only workspace `WS=<repository-root>` modified. No personal machine paths. 

**Classification key (A–I):** **A**=Required application source; **B**=Required tests; **C**=Required browser‑extension; **D**=Required model/runtime; **E**=Required documentation; **F**=Required third‑party notices/attribution; **G**=Historical/generated artifact; **H**=Unnecessary; **I**=Requires owner approval. **Recommendation:** `retain` / `exclude from index` / `owner decision`. 

**Current staged baseline:** **151 staged** + **7 unstaged** + **4 untracked** + **~104 ignored**; branch `mimictrace-complete`,`HEAD==origin/master==91eaaaf…`. (Was 152 staged; `git restore --staged` removed 1 generated duplicate model from index; working tree intact.) 

---

## 1. The one executed index exclusion (`git restore --staged -- <exact-path>`, path‑specific, verified)

| Path | Type | Why exclude | Working tree | Runtime/test required | No unrelated change |
|---|---|---|---|---|---|
| `models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/phishing_url_model.joblib` | **model duplicate (binary joblib/pickle)** | byte‑identical `F498…4371`; **not runtime** (`DEFAULT_MODEL_PATH=models/phishing_url_model.joblib`); not test‑required; `.gitignore models/training_runs/**/phishing_url_model.joblib`; keep `provenance.json`; **not deleted** | `models/training_runs/...` exists; sha `F498…` unchanged | no | no (152→151; only this removed; `provenance.json` still staged; runtime `models/phishing_url_model.joblib` still staged `A`; `EXPECTED_MODEL_SHA256` unchanged) |

**No wildcard; no `git reset`/`git clean`/`git add -A`; no `git add`.** 

## 2. Additional clearly generated/duplicate exclusion candidates (NOT executed; owner‑approval / reported)

Currently staged but recommended `exclude from index` (working tree intact; not historical-meaningful loss; **not deleted**): 
- generated IEEE duplicates `docs/ieee_paper/MimicTrace_AI_IEEE_Conference_Paper.{tex,pdf,docx}`,`MimicTrace_AI_Overleaf_IEEE.zip`,`docs/ieee_paper/final_output/MimicTrace_AI_IEEE_Conference_Paper_6fig_2026-12-03.pdf`,`MimicTrace_AI_IEEE_Overleaf_Editable.zip`,`MimicTrace_AI_Overleaf_IEEE_2026-12-02.zip`; `docs/ieee_paper/**` zip/temp ignored; canonical `MimicTrace_AI_IEEE_Draft_Final.tex`. 
- `models/phishing_url_model.original.joblib` is **not staged** already; ignored. 
- `*.bak`,`*.stage*`,`__pycache__`,`.pytest_cache`,`.venv`,`build`,`dist`,`*.original`,`*.backup`,`reports/*`,`overleaf*`,`*.aux/log` are **not staged**; `.reconciliation-backups`,`.test-tmp` not published. 
**`G` historical `PAPER_VERIFICATION_REPORT`,`COMPILE_RECORD`,`docs/stage_2_*`,`docs/FINAL_*`,`docs/RMIPR`,`reports`,`docs/ieee_paper/FIGURES`,`docs/screenshots`,`docs/ieee_paper/overleaf*` retained on disk; `exclude from index` recommended; not removed.** 

## 3. All 151 currently staged files — exact `git diff --cached --name-status`, classified

> Full list below (A=added/M=modified vs `ORIGIN 91eaaaf`; **not** `ORIGIN`-present listed). Per‑category rule applies; **`generated/historical/duplicate` flags in §4; `sensitive`=none found.** 

```text
A	.dockerignore                                  A=Required build/security config            retain
M	.gitignore                                     publishing `.gitignore` superset; ordering + `!models/phishing_url_model.joblib` checked   retain (review final)
A	Dockerfile                                     container build (not built here)            retain
A	Procfile                                       `gunicorn wsgi:app`                          retain
M	README.md                                      project doc (overwrites remote `README`)     retain (review final)
M	app/__init__.py                                Flask app factory + security headers + rate limit   retain
M	app/routes.py                                  `/`,`/api/analyze`,`/api/analyze/lite`,`/api/analyze/deeper`   retain
M	app/static/css/style.css                       app UI CSS                                    retain
M	app/static/js/script.js                        app UI JS                                     retain
A	app/static/vendor/SOURCES.md                   third-party source attribution               F retain
A	app/static/vendor/fonts.css                    vendored fonts CSS                           C/F retain
A	app/static/vendor/fonts/*.woff2 (17)           vendored licensed fonts (OFL-1.1; generated) C/F retain (notice review; binary UNVERIFIED)
A	app/static/vendor/material-symbols.css         vendored Material Symbols (Apache-2.0)       C/F retain
A	app/static/vendor/tailwindcdn.js               vendored Tailwind 3.4.17 (MIT); CDN-not-prod C/F retain (notice review)
A	app/static/vendor/three.r125.min.js            vendored Three.js r125 (MIT); cached-check trailing-ws NOT modified   C/F retain (notice review; not rewriting minified)
M	app/templates/index.html                       app UI template                               retain
M	detection/brand_analyzer.py                    brand impersonation                           retain
M	detection/evidence_fusion.py                   evidence fusion (inconclusive-not-safe)       retain
M	detection/html_fetcher.py                      safe HTML fetch + destination safety          retain
A	detection/reference_catalog/README.md          reference catalog doc                         E retain
A	detection/reference_catalog/assets/mimictrace_ai/mimictrace_ai_{1,2,3}.png   generated own-brand assets (sha recorded)   retain (D/E; not third-party)
A	detection/reference_catalog/brand_source_assets/mark_{compact,dark,violet}.png   generated source marks   retain
M	detection/reference_catalog/manifest.json      CALIBRATED `1.0.0-calibrated`,`12/6/14/1`,`mimictrace_ai`   retain (UNCHANGED)
M	detection/url_analyzer.py                      URL analysis + 10 features + canonicalization   retain
M	detection/visual_analyzer.py                   logo-crop visual analysis + limits            retain
M	detection/visual_catalog.py                    own-brand visual catalog                      retain
A	docs/CURRENT_STATUS.md                         canonical current status                     E retain
A	docs/DEPLOYMENT.md                             deployment doc (not production claim)         E retain
A	docs/DEPLOYMENT_READINESS.md                   readiness doc (NOT READY)                     E retain
A	docs/EXPERIMENT_A_STATUS.md                    Experiment A PENDING                          E retain (cached trailing-ws NOT modified)
A	docs/FINAL_AUDIT.md                            final audit (+Git fix)                        E retain (cached trailing-ws NOT modified)
A	docs/FINAL_DEMONSTRATION_GUIDE.md              demo guide                                    E retain
A	docs/FINAL_TECHNICAL_DOCUMENTATION.md          technical doc                                 E retain
A	docs/RMIPR_FINAL_DEMONSTRATION_GUIDE.md        RMIPR demo                                    E retain
M	docs/architecture.md                           architecture                                  retain
A	docs/ieee_paper/FIGURES/*.png (6)              IEEE figures (supporting; generated)         G retain
A	docs/ieee_paper/MimicTrace_AI_IEEE_Conference_Paper.{tex,pdf,docx}   HISTORICAL non-canonical   G retain disk; exclude-from-index recommended
A	docs/ieee_paper/MimicTrace_AI_IEEE_Draft_Final.tex   CANONICAL IEEE source   E retain
A	docs/ieee_paper/MimicTrace_AI_Overleaf_IEEE.zip      Overleaf export duplicate   G retain disk; exclude-from-index recommended
A	docs/ieee_paper/PAPER_VERIFICATION_REPORT.md    historical paper verification   G retain
A	docs/ieee_paper/final_output/COMPILE_RECORD.md  historical compile record   G retain
A	docs/ieee_paper/final_output/MimicTrace_AI_IEEE_Conference_Paper_6fig_2026-12-03.pdf   generated duplicate PDF   G retain disk; exclude-from-index recommended
A	docs/ieee_paper/final_output/MimicTrace_AI_IEEE_Overleaf_Editable.zip   Overleaf duplicate   G retain disk; exclude-from-index recommended
A	docs/ieee_paper/final_output/MimicTrace_AI_Overleaf_IEEE_2026-12-02.zip   Overleaf duplicate   G retain disk; exclude-from-index recommended
A	docs/screenshots/mimictrace_ai_demo_*.png        supporting screenshots (not research)         G retain
A	docs/screenshots/view.html                       screenshot viewer                             G retain
A	docs/stage_2_5_ml_feature_correction.md .. docs/stage_2_15_supervisor_gate_1_decision_request.md   stage-2 research/historical + Experiment-A proposals   E/G retain (not claiming Experiment A; cached-check noise in some)
A	extension/README.md                              extension doc                                  C retain
A	extension/background/{api-client,navigation-monitor,service-worker}.js   extension background   C retain
A	extension/manifest.json                          MV3 `0.3.0`,`storage/tabs/notifications`,`127.0.0.1/localhost:5000`,no content scripts   C retain
A	extension/package.json                           `mimictrace-ai-extension`,`private`,type=module,no `license`,no deps   C retain (owner license note)
A	extension/shared/{protocol,risk-policy,url-policy}.js   extension shared   C retain
A	extension/ui/{extension.css,icon48.png,interstitial.html,interstitial.js,options.html,options.js,popup.html,popup.js}   extension UI   C retain
A	extension/tests/*.test.mjs (12) + manual-checklist.md + mock-lite-server.mjs   extension tests   B retain (synthetic fixtures; preserve; no logic change)
A	gunicorn.conf.py                                 Gunicorn config `0.0.0.0`,`2`,`60` (production caveat)   retain (not production-ready)
M	intelligence/certificate_analysis.py             TLS certificate analysis                       retain
M	intelligence/relationship_graph.py               relationship graph                             retain
M	models/evaluate_external.py                      external eval (not run)                        retain
M	models/model_utils.py                            `EXPECTED_MODEL_SHA256` + `verify_model_artifact` + dataset   retain (UNCHANGED pinned)
A	models/phishing_url_model.joblib                 RUNTIME MODEL `F498…4371`,3428B   D retain (model-redistribution owner decision §docs/PUBLICATION_OWNER_DECISIONS.md)
M	models/predict_model.py                          hash-verify before `joblib.load`,`Pipeline`,`feature schema`   retain
M	models/train_model.py                            training (not run; protected)                  retain
A	models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/provenance.json   PROVENANCE intact `f498…`,`working_tree=dirty`,`observed_unattested`,source-sha mismatches   retain (not rewritten; `docs/PROVENANCE_AND_SECURITY_LIMITATIONS.md`)
[EXCLUDED-FROM-INDEX] models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/phishing_url_model.joblib   duplicate model; removed from index; working tree intact; not deleted
A	requirements-dev.txt                             `-r requirements.txt`,`pytest`,`colorama`,`iniconfig`,`packaging`,`pluggy`,`Pygments`   retain
A	requirements-prod.txt                            `-r requirements.txt`,`gunicorn==27.0.1`   retain
M	requirements.txt                                 pinned 28 + `pip check` clean   retain
M	run.py                                           dev server `FLASK_*`,`127.0.0.1:5000`,not prod   retain
A	tests/test_app_config.py ... A/M tests/test_*.py   required Python tests `436 passed,2 skipped,173 subtests`   B retain (synthetic; no logic change; not re-added staged-only... see §5 unstaged)
A	tools/__init__.py   tools/...                   build/catalog tools (not run)   retain
A	tools/{build_visual_catalog,generate_brand_visual_assets,rebuild_brand_visual_catalog}.py   retain
A	wsgi.py                                          `app=create_app()`,`wsgi:app`              retain
```
*(Condensed family names; the complete exact list is `git diff --cached --name-status`. Nothing silently omitted; no secrets; no `*.bak`/`*.original`/`__pycache__`/`.pytest_cache`/`.env`/`reports/*`/`datasets.raw` staged.)*

## 4. Per-area classification & flags

- **A app source:** `app/__init__.py`,`app/routes.py`,`app/templates/index.html`,`app/static/css`,`app/static/js`,`app/static/vendor/**`. **B tests** `tests/**`,`extension/tests/**`. **C extension** `extension/**`. **D model** `models/phishing_url_model.joblib`,`models/model_utils`,`predict_model`,`provenance`,`train_model`,`evaluate*`,`__init__`,`models/training_runs/.../provenance.json`,`detection/reference_catalog/**`,`app/static/vendor`,`detection/visual_*`. **E docs** `README`,`docs/**`. **F notices** `app/static/vendor/SOURCES.md`,`app/static/vendor/THIRD_PARTY_NOTICES.md`(untracked,not staged). 
- **G historical/generated:** `docs/ieee_paper/MimicTrace_AI_IEEE_Conference_Paper.*`,`MimicTrace_AI_Overleaf_IEEE.zip`,`*_6fig_*.pdf`,`final_output/*`,`docs/ieee_paper/FIGURES`,`docs/screenshots`,`docs/ieee_paper/overleaf*`,`PAPER_VERIFICATION_REPORT`,`COMPILE_RECORD`,`docs/stage_2_*`,`docs/FINAL_*`,`docs/RMIPR`,`reports`,`app/static/vendor/fonts/*`(generated OFL),`detection/reference_catalog/assets`,`brand_source_assets`,`docs/screenshots`. **`*.bak`/`*.stage8`/`*.original`/`*.backup`/`__pycache__`/`.pytest_cache`/`.venv`/`build`/`dist`/`datasets.raw`/`models/phishing_url_model.original.joblib` NOT staged.** 
- **H unnecessary:** meaningless `package-lock.json` stub (not in workspace); generated paper dups (§2); duplicate model (executed §1). 
- **I owner decision:** `models/phishing_url_model.joblib` redistribution; `models/phishing_url_model.original.joblib`; `models/training_runs`; `docs/ieee_paper/**`; **`docs/PUBLICATION_OWNER_DECISIONS.md`.** 

## 5. Conflict ledger — final disposition for every reviewed path

**AUTH-versus-workspace (CRLF-tolerant, post-Stage-1.5):** pre‑Stage‑1 **22**; post‑Stage‑1 **17**; strict three‑way **35**; all‑three‑differ **0**; not silently resolved. 

### 5.1 Remaining 17 AUTH↔workspace differences (`AUTH` vs `PUB`-working)
| Path | AUTH version | Workspace version | Staged/index version | Remote `ORIGIN` | Disposition |
|---|---|---|---|---|---|
|`.dockerignore`|minimal (120B)|PUB staged superset|PUB staged `A`|none|retain workspace staged (ordering+model checked)|
|`.gitignore`|minimal remote `57d194fa`|PUB staged superset + `!models/phishing_url_model.joblib`|PUB staged `M`|`57d194fa`|retain workspace staged; **NOT auto-unstaged**|
|`docs/CURRENT_STATUS.md`|`434/2/169`,`OneDrive`|PUB staged + my edits → **`436/2/173`,`7.18s/7.32s`,`69`,Node`v26.13.1`,`pytest9.2.0`,`pip check`,`NOT prod`,canonical**|PUB staged `A` + my unstaged edit|none|retain workspace; canonical|
|`docs/EXPERIMENT_A_STATUS.md`|PUB|PUB staged portable|`A`|none|retain; **Experiment A PENDING**; cached trailing-ws|
|`docs/FINAL_AUDIT.md`|PUB|PUB staged + my **no-git→git fix** + trailing-ws fix|`A` + my unstaged|none|retain; cached trailing-ws unresolved|
|`docs/FINAL_DEMONSTRATION_GUIDE.md`|PUB|PUB staged portable|`A`|none|retain|
|`docs/FINAL_TECHNICAL_DOCUMENTATION.md`|PUB|PUB staged portable|`A`|none|retain|
|`docs/ieee_paper/final_output/COMPILE_RECORD.md`|PUB|PUB staged portable|`A`|none|retain historical; canonical `Draft_Final`; **IEEE not ready**|
|`docs/ieee_paper/MimicTrace_AI_IEEE_Draft_Final.tex`|PUB|PUB staged canonical-refs|`A`+`M`|none|retain **canonical**; `IEEEtran` UNVERIFIED|
|`docs/ieee_paper/PAPER_VERIFICATION_REPORT.md`|PUB|PUB staged portable|`A`|none|retain historical|
|`docs/RMIPR_FINAL_DEMONSTRATION_GUIDE.md`|PUB|PUB staged portable|`A`|none|retain|
|`docs/stage_2_11_readiness_stoppage_report.md`|PUB|PUB staged portable|`A`|none|retain; cached-check noise|
|`docs/stage_2_12_readiness_resolution.md`|PUB|PUB staged portable|`A`|none|retain|
|`docs/stage_2_13_readiness_resolution.md`|PUB|PUB staged portable|`A`|none|retain|
|`extension/tests/interstitial-ui.test.mjs`|no synthetic|PUB +1 `# SYNTHETIC…`|`A`+`M`|none|retain; no logic change|
|`extension/tests/service-worker.test.mjs`|no synthetic|PUB +1 `# SYNTHETIC…`|`A`+`M`|none|retain|
|`extension/tests/url-policy.test.mjs`|no synthetic|PUB +2 `# SYNTHETIC…`|`A`+`M`|none|retain|

### 5.2 Stage-1 reconciled (no longer in 17; six approved)
`docs/LOVABLE_API_INTEGRATION_CONTRACT.md` **Stage-1 added; now untracked `??`, not staged; `AUTH`==`PUB`; `docs/PUBLISHING...`; retain; proposed-add.** `tests/test_destination_safety.py`,`test_domain_lookup.py`,`test_html_fetcher.py`,`test_root_path_features.py`,`test_url_analyzer.py` **Stage-1 restored `AUTH`; working==`AUTH`; now `unstaged` vs synthetic staged index; `tests/test_root_path_features` `A`-staged + unstaged; `AUTH`==remote for these; not re-staged; not logic change.** 

### 5.3 Unstaged (7) — working tree vs index (separate axis)
`docs/CURRENT_STATUS.md`,`docs/FINAL_AUDIT.md`, + 5 tests above. **not protected; my edits + Stage-1 restores; not staged; `git diff --check` clean.** 

### 5.4 Untracked (4; before my new docs; **no auto-add**)
`app/static/vendor/THIRD_PARTY_NOTICES.md`,`docs/GITHUB_PUBLISHING_READINESS.md`,`docs/LOVABLE_API_INTEGRATION_CONTRACT.md`,`docs/ieee_paper/final_output/MimicTrace_AI_IEEE_Conference_Paper_6fig_2026-12-02.pdf`. **+ my `docs/PUBLICATION_OWNER_DECISIONS.md`,`docs/PUBLICATION_FILE_REVIEW.md`,`docs/PROVENANCE_AND_SECURITY_LIMITATIONS.md`.** 

### 5.5 Staged-index vs remote `ORIGIN` + `AUTH`↔`ORIGIN`/`PUB`↔`ORIGIN` (separate axes)
**staged vs `ORIGIN`=151 now** (was 152; one unstaged); `AUTH`↔`ORIGIN`=34; `PUB`↔`ORIGIN`=35; remote `ORIGIN=59`; not conflated with `AUTH`↔`PUB`. **not claimed `ORIGIN` has my work.** 

### 5.6 `.gitignore`/`.dockerignore`/`package-lock`
**`.gitignore`+`.dockerignore` publishing supersets retained; `!models/phishing_url_model.joblib`; negation ordering; model inclusion; `.env`/`*.original`/`*.backup`; not modified.** `package-lock.json` stub excluded (not in WS). 

## 6. Proposed staging list for LATER (NOT executed; **no `git add` here**; **not "staging" now**)

**Required/essential proposed additions (owner-approved later):** `docs/LOVABLE_API_INTEGRATION_CONTRACT.md`, `app/static/vendor/THIRD_PARTY_NOTICES.md`, `docs/GITHUB_PUBLISHING_READINESS.md`, `docs/CURRENT_STATUS.md`, `docs/PUBLICATION_OWNER_DECISIONS.md`, `docs/PUBLICATION_FILE_REVIEW.md`, `docs/PROVENANCE_AND_SECURITY_LIMITATIONS.md`, `docs/FINAL_AUDIT.md`, + 5 restored test files + `tests/test_root_path_features.py`, + `.reconciliation-backups`? NO (exclude). 
**`docs/PUBLICATION_OWNER_DECISIONS`/`PROVENANCE` don't change behavior.** 

**NOT proposed:** generated paper dups, `models/phishing_url_model.original.joblib`, `models/training_runs/**/phishing_url_model.joblib`, `*.bak`,`*.original`,`*.backup`,caches,`.venv`,`build`,`dist`,`reports`,`datasets.raw`,`*.env`,secrets,`.reconciliation-backups`,`.test-tmp`,`.pytest_cache`,`__pycache__`,`.git`,`package-lock.json`,`…_6fig_2026-12-02.pdf`. **Model `models/phishing_url_model.joblib` proposed but OWNER DECISION (§docs/PUBLICATION_OWNER_DECISIONS.md).** 

## 7. What was excluded from the index (executed + proposed)

**Executed:** `models/training_runs/f460ed90-…/phishing_url_model.joblib`. **Proposed-not-executed:** §2 + `docs/PUBLICATION_OWNER_DECISIONS`. **`.gitignore` can't remove committed; no `git add`; no disk delete.** 

## 8. What was left untouched

protected `app`,`detection`,`intelligence`,`models/*.py`,`models/phishing_url_model.joblib`,`models/phishing_url_model.original.joblib`,`models/training_runs/...`, calibration,`models/...`, `extension`,`tests` logic, `.gitignore`,`.dockerignore`,`requirements*`,`docs/LOVABLE…`,`docs/ieee_paper`, `app/static/vendor`, **originals + backups + `.git` history + remote**. 

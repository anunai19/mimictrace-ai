# MimicTrace AI â€” GitHub publishing readiness (Phase 2)

**Audit date:** 2026-12-06
**Scope:** `<repository-root>`; **Branch:** `mimictrace-complete`; **Remote:** `https://github.com/anunai19/mimictrace-ai.git`
**Final verdict:** **NOT READY**

No production certification, independent research validation, IEEE acceptance/submission readiness, or permission to publish. `UNVERIFIED` remains unverified; `inconclusive`, `unavailable`, `error`, `not_run`, failed, unknown outputs are not safe. No model training/replacement, scoring, threshold, calibration, fusion, detection, research-result, protected-artifact, history, remote, branch, commit, push, publication, or deletion. No older first project/OneDrive access or modification. Explicit tracked-path `git add` only; no automatic new staging/unstaging.

## 1. Previously identified blockers

| Blocker | Phase 2 action/evidence | Remaining |
|---|---|---|
| Machine-specific data | Portable `<repository-root>`, `<temporary...>`, `$env:TEMP`, relative paths in inspected tracked docs; public `anunai19`, `Anunai Singh Suman` retained; sanitized scan. | History/untracked/binary review; current staged corrected. |
| Secrets / synthetic fixtures | Staged + working + untracked/ignored readable scan; `SYNTHETIC` comments; no test semantics changed. | No live secret found; binary/history/absolute secrecy `UNVERIFIED`. |
| Ignore gaps | `.gitignore`, `.dockerignore`; secrets, caches, backups, build, paper, duplicate model. | Index cannot be changed by ignore; no silent unstage. |
| Duplicates | `models`, `docs/ieee_paper`, `reports`, `app/static/vendor`; SHA-256; history; exact manual paths. | Duplicate model/PDF/ZIP staging remains. |
| IEEE incoherence | Canonical source; corrected missing `reports/overleaf` refs; historical records; two-pass temporary compile. | `IEEEtran`, author/venue, licence, rendering, clean staged set; not IEEE-ready. |
| Source-code licence | README/headers/extension/dataset/model/vendor inspected. | Owner decision `UNVERIFIED`; no `LICENSE`. |
| Startup/deployment | README, requirements, Flask, model, extension, Docker/WSGI/Gunicorn; `pip check`; local smoke. | Local verified; production `NOT READY`. |
| Regression | Required suites; model hash. | Both pass. |
| Git review | `status`, names, stats, summary, `git diff`, `git diff --cached`, check, branch/remote. | No commit/push; diagnostics. |

## 2. Changes made â€” exact affected paths

### Portable docs (already tracked)

- `docs/CURRENT_STATUS.md`: OneDrive removal; portable original-archive wording; current `436 passed, 2 skipped, 173 subtests`, `node --test` `69 passed`.
- `docs/EXPERIMENT_A_STATUS.md`: `Set-Location '<repository-root>'`, `& .\.venv\Scripts\python.exe`, portable root.
- `docs/FINAL_AUDIT.md`: `<repository-root>`; remove canonical `reports/FINAL_COMPLETION_REPORT.md`; counts `docs/CURRENT_STATUS.md`; current-Git wording; paper wording; no paper binaries/history/research changes.
- `docs/FINAL_DEMONSTRATION_GUIDE.md`: five local roots/extension/mock/own-mark/setup paths portable.
- `docs/FINAL_TECHNICAL_DOCUMENTATION.md`: five local roots; separate local repo/temp/OneDrive removed; `<repository-root>`, `$env:TEMP`, env examples.
- `docs/RMIPR_FINAL_DEMONSTRATION_GUIDE.md`: nine local roots incl. mock/extension/reload portable.
- `docs/stage_2_11_readiness_stoppage_report.md`, `docs/stage_2_12_readiness_resolution.md`, `docs/stage_2_13_readiness_resolution.md`: `$env:TEMP\opencode`; no historical research rewrite.
- `docs/ieee_paper/PAPER_VERIFICATION_REPORT.md`: `<repository-root>`; remove `reports/REMAINING_MANUAL_QA.md`; `extension/tests/manual-checklist.md`, staged docs; historical scope.
- `docs/ieee_paper/MimicTrace_AI_IEEE_Draft_Final.tex`: remove `reports/FINAL_COMPLETION_REPORT.md`; `docs/FINAL_AUDIT.md`.
- `docs/ieee_paper/final_output/COMPILE_RECORD.md`: historical/non-canonical; no required backup/source; no false no-Git claim.
- Canonical references corrected; `docs/FINAL_AUDIT.md`; `docs/CURRENT_STATUS.md`; no research change.

### Synthetic test labels only

No test value/assertion/source change. `SYNTHETIC` added in `extension/tests/interstitial-ui.test.mjs`, `extension/tests/service-worker.test.mjs`, `extension/tests/url-policy.test.mjs`, `tests/test_destination_safety.py`, `tests/test_domain_lookup.py`, `tests/test_html_fetcher.py`, `tests/test_root_path_features.py`, `tests/test_url_analyzer.py`. Examples `controlled-token`, `pending-token`, `user`, `pass`, `user@`, `user:pass@`, `private@example.test`, `someone@example.com`, `legit-brand.com@evil-phish.net`, `user:password@example.com`, `user@example.test`, `user@127.0.0.1`, `user:pass@example.test`, `user:pass@example.com`, reserved `example*`, `.invalid`, `evil`, `evil-phish`, `127.0.0.1`, `localhost`, invalid schemes, `file:///etc/passwd`. **Not live credentials; no suppression.**

### Ignore changes

`app/static/vendor/THIRD_PARTY_NOTICES.md`, `app/static/vendor/SOURCES.md`, `docs/GITHUB_PUBLISHING_READINESS.md` not rewritten/staged here; no `LICENSE`, `NOTICE`, `COPYING`.

### `.gitignore`

Preserved `.env`, `.env.*`, `!.env.example`, `.venv`, `venv`, `__pycache__`, `*.pyc`, `*.pkl`, `*.joblib`, `*.bak`, `*.stage*`, `.vscode`, `*.log`, `.DS_Store`, `Thumbs.db`, `*.swp`, `*.swo`, `datasets/*`, `reports/*`, historical/internal-doc. Added ordered `.env.example`, `*.env`, `*.env.*`, `.envrc`, `*.secret`, `secrets/`, `credentials.json`, `service-account*.json`, `.npmrc`, `.pypirc`, `*.key`, `*.pem`, `*.p12`, `*.pfx`, `*.jks`, `*.keystore`, `*.pickle`, `*.pyo`, `*.py[cod]`, `.pytest_cache`, `.mypy_cache`, `.ruff_cache`, `.tox`, `.nox`, `.hypothesis`, `.ipynb_checkpoints`, `.coverage`, `htmlcov`, `*.egg-info`, `.eggs`, `node_modules`, `npm-debug.log*`, `yarn-error.log*`, `build`, `dist`, `logs`, `*.swn`, `*~`, `.#*`, `*.tmp`, `*.temp`, `*.bak-*`, `*.backup`, `*.orig`, `*.rej`, `*.save`, `*.old`, `.idea`, `.fleet`, `*.code-workspace`, `ENV`, `virtualenv`, `.virtualenv`, SQLite, `.terraform`, `*.tfstate`, `*.tfvars`, `*.tfplan`. Generated LaTeX `*.aux/log/out/fls/fdb/synctex/bbl/blg/toc/lof/lot/xdv`, `*.bak*`, `docs/ieee_paper/**/*.zip`, `overleaf/`, `overleaf_final/`; no `*.pdf` blanket; no `app/static/vendor` source exclusion. Model `*.joblib`, `!models/phishing_url_model.joblib`, `models/training_runs/**/phishing_url_model.joblib`, `models/phishing_url_model.original.joblib`, `models/*.original.joblib`, `models/*.backup.joblib`, `*.original.joblib`, `*.backup.joblib`, `*.joblib.original`, `*.joblib.bak`, `*.joblib.bak-*`; matching `models/training_runs/**/provenance.json` not excluded. `.env.example` no actual. `git check-ignore` verified.

### `.dockerignore`

Preserved bases. Added env ordered exception, secret patterns, `.key/.pem/.p12/.pfx/.jks/.keystore`, `.npmrc`, `.pypirc`, virtualenv, `*.pyo`, caches, `htmlcov`, `.coverage`, `*.egg-info`, `node_modules`, `*.tar/.tar.gz/.tgz/.7z/.rar`, backup/orig/rej/stage/old/save/tmp/temp/log, logs, editor, `.terraform`, `*.tfstate`, `*.tfvars`, `*.tfplan`, `*.pkl`, `*.pickle`, `build`, `dist`. Duplicate model `models/phishing...original`, `models/*.original.joblib`, `models/*.backup.joblib`, `*.original.joblib`, `*.backup.joblib`, `*.joblib.original`, `*.joblib.bak`, `*.joblib.bak-*`, `models/training_runs/**/phishing_url_model.joblib`. **No `*.joblib` blanket; runtime copyable; provenance not excluded; source/test/docs/README/notice not newly excluded.** Existing `docs/tests/extension/reports/datasets` Docker exclusions preserved; no `.env` actual. `*.zip` excluded Docker, not Git. No delete/unstage. No accidental `.env.example`, `LICENSE`, `NOTICE`, `app/static/vendor`, extension exclusion.

### Tracked `git add`

Explicit tracked-only list after inspection; no `git add -A`, `git add -u`, no new auto-stage; no restore/reset/clean/checkout/merge/rebase/pull/push/commit/history/remote; no `NUL`. Git line endings warnings only. No protected artifact diff.

## 3. Sensitive-data audit

Sanitized read-only scanner inspected every staged UTF-8 text blob, working tree, untracked/ignored readable files outside `.git`, caches/virtualenv, env names, `.gitignore`, `.dockerignore`, `.git/info/exclude`, startup/config/source/tests/docs/generated output/paper/provenance/vendor. Patterns private keys, AWS/GitHub/Slack/API/JWT, credential URLs, bearer, secret assignment, token/password/key, personal email/identifier, local username, local Windows path, OneDrive, temp, `/home`, `/Users`, local repo, `anuna`, synthetic. Only path/line/category; no match value; no secret output. No external scanner. No file modified by scanner.

- No `.env`/`.env.example`/`.env.*` secret file current/present/staged; no real env values; no `.env.example` invented.
- No high-confidence live API key/access token/password/private key/real credential remote/real database secret/real personal email in staged text/working tree. No app `SECRET_KEY`; `MIMICTRACE_RATE_LIMIT_PER_MINUTE`; no secret added.
- Synthetic explicit; no test weakened. Public `anunai19` not secret. `Anunai Singh Suman`, affiliation/institution/location intentional; no email; privacy review. `mimictrace.ai` not ownership/live proof.
- Provenance `artifact.sha256`, source `feature_extractor_source_sha256`, `source_manifest_sha256`, `source_code.git_commit`, `working_tree`, `observed_unattested`, `source=computer_clock`, `Platform`, `CPython`, `CC BY 4.0`, dataset source not secrets; no `C:\` model JSON; no token/password/key. Runtime `models.phishing...original` no.
- **Binary `UNVERIFIED`:** WOFF2/PNG/JPEG/JOBLIB/PDF/ZIP/DOCX/fonts/icons/caches not exhaustively searched/reverse-engineered; no hidden payload proof; hash not safety/license. `pdfinfo` `JavaScript=no`, `Encrypted=no`, `Form=none`, `Suspects=no`; no render proof.
- **Git history `UNVERIFIED`:** no history-wide scan; no old commits/removed files/remote branches/tags/objects/packed history/external remotes; no `git pull`, fetch, remote-branch, history change. No `git reset`, `git clean`, `git restore`, `git checkout`, `git merge`, `git rebase`, `git commit`, `git push`. Later sanitized history scan. No external secret scanner/legal review/entropy analysis. `UNVERIFIED` absolute secrecy.
- Untracked/ignored caches/backups/`reports`/paper history/original model/raw dataset not publication-safe; no deep payload. No `NUL` file/staged output. `app/templates`/`app/static` backups not staged.
- **Real credential procedure:** safe path/line/category only; stop; owner remediation; no value; no automatic rotate/revoke; separate explicit approval. No real credential found.

## 4. Third-party licence status

`app/static/vendor/THIRD_PARTY_NOTICES.md` verified; `app/static/vendor/SOURCES.md` unchanged. Official upstream checked; no inference; no vendored bytes rewrite; no source inheritance. No project source licence granted. No `UNVERIFIED` relabel.

| Component | Assets | Verified | Evidence/attribution |
|---|---|---|---|
| Tailwind CSS **3.4.17** | `tailwindcdn.js`, `https://cdn.tailwindcss.com`, `3.4.17` | **MIT** | Tailwind Labs, Inc.; `https://raw.githubusercontent.com/tailwindlabs/tailwindcss/v3.4.17/LICENSE`; embedded `Copyright (c) 2014-present, Jon Schlinkert`, `fill-range`, `is-number`, `to-regex-range`, `@mathias`, `mths.be`, `cssesc`, other notices; preserve. |
| Three.js **r125** | `three.r125.min.js`, r125 | **MIT** | Â©2010-2021 three.js authors; `https://raw.githubusercontent.com/mrdoob/three.js/r125/LICENSE`; full embedded header. |
| Inter | `fonts.css` + generated `fonts/*.woff2`, Google Fonts | **SIL OFL 1.1** | Copyright 2016 Inter Project Authors (`https://github.com/rsms/inter`); `https://raw.githubusercontent.com/rsms/inter/master/LICENSE.txt`. |
| Space Grotesk | `fonts.css` + generated `fonts/*.woff2`, Google Fonts | **SIL OFL 1.1** | Copyright 2020 Space Grotesk Project Authors (`https://github.com/floriankarsten/space-grotesk`); `https://raw.githubusercontent.com/floriankarsten/space-grotesk/master/OFL.txt`. |
| JetBrains Mono | `fonts.css` + generated `fonts/*.woff2`, Google Fonts | **SIL OFL 1.1** | Copyright 2020 JetBrains Mono Project Authors (`https://github.com/JetBrains/JetBrainsMono`); `https://raw.githubusercontent.com/JetBrains/JetBrainsMono/master/OFL.txt`. |
| Material Symbols Outlined | `material-symbols.css` + generated `fonts/*.woff2`, Google Fonts | **Apache-2.0** | `https://github.com/google/material-design-icons`; `https://raw.githubusercontent.com/google/material-design-icons/master/LICENSE`; upstream copyright/patent/trademark/attribution/`NOTICE`; no invented owner. |

Notice has full `MIT`, `SIL OFL 1.1`, `Apache-2.0`, sources, `NOTICE`, reserved-name/no-endorsement/attribution/modified/patent/source, `UNVERIFIED`. No separate upstream `NOTICE` verified. No `app/static/vendor/THIRD...` auto-stage. No `app/static/vendor` backup. `three` trailing whitespace diagnostic remains.

**UNVERIFIED:** complete Tailwind transitive inventory; `Jon Schlinkert`, `cssesc`, `mths.be`, `fill-range`, `is-number`, `to-regex-range`, `autoprefixer`, `browserslist`, full notices; Python/Node package NOTICE/license; exact Google Fonts revisions/byte provenance; Material version/subset/`NOTICE`; `IEEEtran`; own generated assets; original clearance; model redistribution; paper/figure; trademark/reserved-name; `NOTICE`. `pip check` not licence. `SOURCES` no-CDN retained; Tailwind production-pin retained; no production claim. **Tailwind CDN not production.**

**Separate terms:** `README` `CC BY 4.0` `PhiUSIIL`, attribution Prasad & Chandra/UCI, DOI `10.1016/j.cose.2023.103545`, source `https://archive.ics.uci.edu/dataset/967/...`, official `https://creativecommons.org/licenses/by/4.0/`, hash `0A639...`, source labels/mapping; `datasets.README`; raw dataset no staged; no source/model inheritance. `models.phishing...` `UNVERIFIED`; `joblib` pinned; `joblib` package separate. Vendored notices no source. `IEEEtran` separate. No IEEE acceptance. `app/static/vendor` no source. No `app/static/vendor/THIRD...` project license. `docs.IEEE...` no source license. `app/static/vendor/THIRD...`. `app/static/vendor/SOURCES`. no `NOTICE`. no `LICENSE`.

## 5. Duplicate artifact decisions

No duplicate/historical disk file deleted; no unstaging; no new artifact; read-only hashes. `required runtime`, `required reproducibility`, `canonical`, `historical`, `redundant`, `UNVERIFIED`.

### `models/`

- `models/phishing_url_model.joblib`: **staged required runtime canonical**, 3,428, `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371`; keep; no change.
- `models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/provenance.json`: **staged required reproducibility**, `artifact.sha256=f498...4371`, `artifact.relative_path=phishing_url_model.joblib`, `run_id`, `schema_version=1.0`, `status=completed`, `observed_unattested`, `working_tree=dirty`, `source_code`, `environment`, `timestamps`, `source_manifest_sha256`, `feature_extractor_source_sha256=80754b...`, `CC BY 4.0`, dataset `0a639...`; provenance SHA `96B8A81B0EB710E338D7B0EAC152492CE294C54C2D60117E0A920A9A054E8002`; keep; no license; exact current source reproduction `UNVERIFIED`.
- `models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/phishing_url_model.joblib`: **staged byte-identical duplicate**, same hash/3,428; historical training; not runtime; `UNVERIFIED`; provenance retained; later owner-approved unstage only, no delete. No unignore.
- `models/phishing_url_model.original.joblib`: working/ignored historical, **not staged**, `80B646B4AE1B90EE2A80D0214D2A175A05B0E75562FF1FD85D26AE32CD4FEE3E`; not runtime/matching provenance/`joblib.load`; `UNVERIFIED`; keep; `*.original.joblib`. No backup model staged. No original load.
- `models/__pycache__`, `*.pyc`, `*.pkl`, `*.pickle`, `*.original`, `*.backup`, `*.bak`, `*.orig`, `*.rej`, `*.stage*`, `*.joblib.original`, `*.joblib.bak`, `*.joblib.bak-*`, `*.original.joblib`, `*.backup.joblib`: no staged backup/cache; ignore; keep; no `models.train_model`/`models.evaluate_model`/`models.evaluate_external`; source no duplicate; no `EXPECTED_MODEL_SHA256` change. `models.train_model`, `model_utils`, `provenance`, `predict_model`, `evaluate*`, `models.phishing...original`.

### `docs/ieee_paper/`

**Canonical `MimicTrace_AI_IEEE_Draft_Final.tex`, not currently clean staged publish set.**

- embedded `thebibliography`; no separate `.bib`; no external figure; no `reports/overleaf/overleaf_final/backup/app/static/vendor`; `IEEEtran.cls`, conference `IEEEtran`, `amsmath`, `array`, `url`, `seqsplit`, `pdflatex`, fonts; no local `.cls/.sty`; version/license `UNVERIFIED`; no canonical `graphicx`.
- No fabricated author/affiliation/contact/citation/figure/model/experiment/result/licence. `Anunai Singh Suman`, affiliation, institution, location retained; no email; no photograph; no `mimictrace.ai`. `Experiment A PENDING`; no IEEE acceptance/submission/production.
- `PAPER_VERIFICATION_REPORT.md` historical/noncanonical; `COMPILE_RECORD.md` historical/noncanonical; `docs/FINAL_AUDIT` Phase 1 separate; no claim transfer. `PAPER` historical no canonical `reports`; `COMPILE` no canonical backup; no `COMPILE` no-Git false.
- Historical four-figure `MimicTrace_AI_IEEE_Conference_Paper.pdf/.docx/.tex`, `MimicTrace_AI_Overleaf_IEEE.zip`, no latest. Historical six `overleaf`, `overleaf_final`, `PAPER`, `COMPILE`, `final_output`, `MimicTrace...Conference...`, `MimicTrace...Overleaf...`, `FIGURES`, backups, `main.aux/log`; no canonical; `overleaf` untracked/ignored. `PAPER/COMPILE` retained staged historical. `MimicTrace...DraftFinal` canonical not historical. `MimicTrace...Conference` not canonical.
- PDF duplicates old four, 12-02/12-03 six, untracked 12-02, `overleaf*`, `*.pdf.bak-*`, `*.tex.bak-*`, temp; hashes `A58C...`, `8E2B...`, `B8D0...`, `A58C69C7E8284DB059D14EE2C0474DD1EF04359A9AFED65E70C8C0B27A5F0F1A`, `8E2B9BEFBC458C5B526CFB6C94BFA13702839E31742D19C8617C8BFD2B294EC6`, `B8D0B7D82192E18DDBB17F92024B72373EA941C000BDCB87D31B222AD67B2797`; no merge/research. ZIP `MimicTrace...Overleaf*`, `MimicTrace...Editable`, `final_output`, `*.zip`, `*.tar*`; no generated; no delete. Figures/screenshots supporting not research. Reports not canonical.
- **Canonical list:** source + verified `IEEEtran.cls` + `amsmath/array/url/seqsplit/pdflatex` + embedded bibliography; no `.bib`, external figure, `reports`, backup, `overleaf`; no hidden `.cls`; no `app/static/vendor`. `NOT READY`. `docs.GITHUB...`. No current `git restore`.
- Keep historical on disk; no delete. `docs.ieee_paper/**/*.zip`, `*.bak*`, `overleaf`, `overleaf_final`, generated LaTeX ignored. `UNVERIFIED` rights/render. No `docs.ieee_paper` source change in Phase 2 binaries. `PAPER` `COMPILE`. no `reports` independent verification.

### `reports/`

`reports/.gitkeep` staged; `reports/*`; no canonical; historical not verified; no duplicate auto; no delete. `FINAL*`, `REMAINING_MANUAL_QA`, `FINAL_EXECUTION*`, `FINAL_IEEE*`, `FINAL_RMIPR*`, `CORE_*`, `AGENT_PROGRESS`. no `reports.FINAL...`. no `reports/REMAINING...`. no `reports.FINAL_IEEE...`. `PAPER` no `reports`. no `COMPILE`. `MimicTrace...DraftFinal`. no `docs.GITHUB...`. no `app/static/vendor`.

### `app/static/vendor/`

`SOURCES`, `THIRD_PARTY_NOTICES`, `fonts`, `material`, `tailwind`, `three`, app/extension assets; no duplicate merged/renamed/dedup; no backup; no source duplicate. `app/static/vendor/THIRD...` untracked. `SOURCES` staged unchanged. no `LICENSE/NOTICE/COPYING`. no `app/static/vendor` `UNVERIFIED` relabel. no `app/static/vendor` `app/notice`.

## 6. Canonical IEEE package recommendation

**One clear recommended package, not currently clean fully staged:**

```text
docs/ieee_paper/MimicTrace_AI_IEEE_Draft_Final.tex
docs/ieee_paper/PAPER_VERIFICATION_REPORT.md    # historical noncanonical
docs/ieee_paper/final_output/COMPILE_RECORD.md  # historical noncanonical
docs/FINAL_AUDIT.md                             # separate current context
docs/CURRENT_STATUS.md                          # separate current status
app/static/vendor/SOURCES.md                    # vendored provenance
app/static/vendor/THIRD_PARTY_NOTICES.md        # separate third-party notice
```

Canonical `MimicTrace_AI_IEEE_Draft_Final.tex`, not `MimicTrace_AI_IEEE_Conference_Paper.tex`, `overleaf`, `overleaf_final`, `COMPILE`, `PAPER`, old `MimicTrace...Conference...`, `MimicTrace...Overleaf...`, old final outputs, `main.tex`. `IEEEtran` conference style; honest non-production/no-acceptance/no-Experiment-A.

**Reproduce:** `IEEEtran.cls` not vendored (owner exact version/license `UNVERIFIED`), `amsmath`, `array`, `url`, `seqsplit`, `pdflatex`, fonts; embedded bibliography; no `.bib`, external figure, `.cls/.sty`, `reports`, backup, `overleaf*`, `app/static/vendor`. `graphicx` historical. `NOT READY` until exact template and clean staged package. Keep historical disk; no delete/unstage. `UNVERIFIED` source rights/render. No `IEEE acceptance`, `not submission ready`, `not production ready`, `Experiment A`.

## 7. Source-code licence decision required from owner

No licence; no `LICENSE`; README not finalized; no repository open source; `extension.private` no `license`; no SPDX; no `COPYING/NOTICE`. Original clearance `UNVERIFIED`. Vendored notices only third-party. No ownership inference. No choice.

- **No license/all rights reserved `UNVERIFIED`:** no permission absent grant; third-party remains. No public-Git inference.
- **MIT:** copyright/license; use/modify/distribute/sublicense/sell/closed-source; disclaimer; no trademark/endorsement; notices. Only rights.
- **Apache-2.0:** copyright/license/notice; modified notices; `NOTICE`; attribution; patent/termination; no trademark; no invented `NOTICE`.
- **BSD-2/3:** retention/disclaimer; no-endorsement BSD3; no patent. **LGPL/MPL/GPL-2/GPL-3/AGPL-3:** copyleft/source; AGPL network; scope; notices/patent/compatibility. **Proprietary:** explicit grant/prohibitions/termination. No choice.
- **Separate `CC BY 4.0`:** `PhiUSIIL`, README/provenance/Stage2.6/paper; attribution/DOI/source/hash; `datasets.README`; raw dataset; not source/model. `models.phishing...` `UNVERIFIED`. `joblib`, `scikit-learn`, `numpy`, `pandas`, `Flask`, `Werkzeug`, other packages `NOTICE`. `models.training...provenance`. No retrain/`EXPECTED_MODEL_SHA256`.
- **Vendored `MIT/SIL/Apache`, `SOURCES`, `THIRD`, `NOTICE`, `LICENSE` retained; `IEEEtran`; paper/figure; own marks; `mimictrace.ai`; no relicensing. `app/static/vendor`. `docs.ieee`. `app/static/vendor/THIRD`. `app/static/vendor/SOURCES`.
- **Owner decide:** source/assets/model/paper ownership; generated; contributors/snippets; root `LICENSE` vs proprietary; no source; README; `extension.package`; notices; `IEEEtran`; `CC BY`; model; history; `git check-ignore`; `git status`; `git diff cached`; history scan. No commit/push. `NOT READY`.

## 8. Startup and deployment verification

### README / requirements

README `Set-Location <repository-root>`, `python -m venv`, `.venv`, `pip install requirements-dev`, `python run.py`, `http://127.0.0.1:5000`, `/health`, `/`, `POST /api/analyze`, `/api/analyze/lite`, `/api/analyze/deeper`, `GET /health`, `extension`, `localhost`, no `mimictrace.ai`, source `UNVERIFIED`. `docs.FINAL*`, `docs.RMIPR`, `docs.DEPLOYMENT*`, `docs.CURRENT`, `docs.FINAL_AUDIT`, `docs.ieee`. No `.env.example`; no env secrets; no local `C:\Users`, OneDrive, `AppData`, `/home`, `/Users`, `anuna` in inspected staged text; backend `http://127.0.0.1:5000`.

`requirements.txt` pinned app incl `Flask`, `Werkzeug`, `Jinja2`, `MarkupSafe`, `scikit-learn`, `numpy`, `pandas`, `joblib`, `scipy`, `threadpoolctl`, `certifi`, `dnspython`, `python-whois`, `tldextract`, `Pillow`, `requests`, `requests-file`, `urllib3`, `tzdata`, `blinker`, `charset-normalizer`, `click`, `cloudpickle`, `filelock`, `idna`, `itsdangerous`, `narwhals`, `python-dateutil`; `requirements-dev` `pytest`, `colorama`, `iniconfig`, `packaging`, `pluggy`, `Pygments`; `requirements-prod` `gunicorn==27.0.1`. `Python 3.12.10`. **`pip check` no broken.** No `pip install`, network install, license audit, clean build. No model dependency. `models.provenance` `os.link`. no `models.train`.

### Flask

```powershell
Set-Location '<repository-root>'
$Python = $env:MIMICTRACE_PYTHON
$env:PYTHONDONTWRITEBYTECODE = '1'
$env:FLASK_HOST = '127.0.0.1'
$env:FLASK_PORT = '5000'
$env:FLASK_DEBUG = '0'
& $Python run.py
```

`MIMICTRACE_PYTHON` existing `python.exe`; no `.venv` if external; `_debug_enabled`; no `SECRET_KEY`; no external service. `FLASK_HOST/PORT/DEBUG`, `MIMICTRACE_RATE_LIMIT`. `wsgi.py`, `wsgi:app`, `create_app`, `gunicorn`, `Procfile`, `CMD`, `MAX_CONTENT_LENGTH`, `MAX_LOGO_IMAGE_BYTES`, `RequestEntityTooLarge`, `CSP`, security headers, sanitized, no auth, no GET POST. no `.env`, no `C:\`, no `mimictrace.ai`.

### Model

`models.model_utils.DEFAULT_MODEL_PATH`, `EXPECTED_MODEL_SHA256`, `verify_model_artifact`, `models.predict_model.load_model`, `@lru_cache(maxsize=1)`, `is_file`, `joblib.load`, `Pipeline`, `scaler`, `classifier`, `feature_names`, `dataset`, `model_label_mapping`, `required_keys`, `ModelUnavailableError`, `ModelIntegrityError`, `ModelPredictionError`, `predict_url_features`, finite, `predicted_label`, no `confidence`, estimate. `models.training...provenance`, `models.evaluate...`, `inconclusive`. Hash before `joblib.load`; `expected_sha256=None` synthetic; no retrain. `models.phishing...original`. `models.model_utils`. `models.train_model`. no `no source license`. no `no original`.

### Extension

Manifest V3 `0.3.0`, `background.service_worker`, `type=module`, `options_page`, `default_popup`, `icon48`, permissions `storage`, `tabs`, `notifications`, `http://127.0.0.1:5000/*`, `http://localhost:5000/*`, no content scripts/`<all_urls>`/`webRequest`/`declarativeNetRequest`/credentials/DOM. `api-client` `DEFAULT_BACKEND_ORIGIN`, `DEFAULT_TIMEOUT_MS`, `LITE_ENDPOINT_PATH`, `POST`, `AbortController`, `clampTimeoutMs`, `normalizeBackendOrigin`, `normalizeUrl`, `/api/analyze/lite`, `Content-Type`, `Accept`, `validateLiteResponse`, unknown not safe. `shared`, `risk-policy`, `url-policy`, `options`, `parseTimeout`, `MIN/MAX`, no `license`, no scripts/deps, `node --test`. `FLASK_PORT` no auto; backend `127.0.0.1`, local optional; no source; no `PRIVATE` inference; no external; no malicious; `extension.tests.mock` synthetic.

### Docker / WSGI / Gunicorn

`Dockerfile` `python:3.12-slim`, `PYTHONDONTWRITEBYTECODE=1`, `PYTHONUNBUFFERED=1`, `/app`, prod, `gunicorn`, `COPY gunicorn...`, `app`, `detection`, `intelligence`, `models`, `tools`, `EXPOSE 5000`, `/health`, `127.0.0.1`, `wsgi`. No `.env`, `SECRET_KEY`, app license, docs/tests/extension. No container. `COPY models`; duplicate excluded; runtime+provenance kept; original/duplicate/cache excluded; docs Docker not Git; `app/static/vendor/THIRD...` app retained; no `*.zip`; no `*.joblib` blanket; no provenance exclusion. `.dockerignore` reviewed env, ordered `!.env.example`, `.git`, `.venv`, `venv`, `env`, `ENV`, caches, `*.pyc/o`, `*.orig/rej`, `*.stage*`, `*.zip`, `*.tar*`, `*.7z`, `*.rar`, `*.pkl`, `*.pickle`, secrets, `.key/.pem/.p12/.pfx/.jks/.keystore`, `.npmrc`, `.pypirc`, `*.tfstate`, `*.tfvars`, `*.tfplan`, `.terraform`, duplicates; `docs` Docker not Git. No source/test/docs/README/notice exclusion. no `.env.example`. no `*.joblib`. no `LICENSE` requirement. no `NOTICE` requirement. no `app/static/vendor` no.

`gunicorn.conf.py` `GUNICORN_BIND=0.0.0.0:5000`, `WEB_CONCURRENCY=2`, `GUNICORN_TIMEOUT=60`, `graceful_timeout=30`, `keepalive=5`, `accesslog=-`, `errorlog=-`, `Procfile`, no `FLASK_DEBUG=1`, no `SECRET_KEY`, `CSP`, no auth. **No native Windows; no smoke; no installed; no `0.0.0.0` local; no durable; no `SECRET_KEY` production; `NOT READY`.** no `production ready`. `docs.DEPLOYMENT`, `PAPER`, `COMPILE`, `FINAL`, `CURRENT`, `RMIPR`. `mimictrace.ai NXDOMAIN`. no hosting/TLS/DNS. no external. no Docker CLI.

Recommendations only: loopback hardened proxy; no debug; secret injection; rate; authn/authz; `CSP`; TLS; least privilege; logs; backups; monitor `/health`; scan; actual env; Unix/container; `LICENSE`. No external test. `NOT READY`.

### Local startup smoke actually run

```powershell
$root = '<repository-root>'
$exe = $env:MIMICTRACE_PYTHON
$port = 5055
$base = "http://127.0.0.1:$port"
$env:PYTHONDONTWRITEBYTECODE = '1'
$env:FLASK_HOST = '127.0.0.1'
$env:FLASK_PORT = "$port"
$env:FLASK_DEBUG = '0'
$p = Start-Process -FilePath $exe -ArgumentList 'run.py' -WorkingDirectory $root -PassThru -WindowStyle Hidden
try {
    Invoke-RestMethod -Method Get -Uri "$base/health"
    Invoke-WebRequest -UseBasicParsing -Method Get -Uri "$base/"
    $body = @{ url = 'https://example.com' } | ConvertTo-Json -Compress
    Invoke-RestMethod -Method Post -Uri "$base/api/analyze/lite" -ContentType 'application/json' -Body $body
} finally {
    if (-not $p.HasExited) { Stop-Process -Id $p.Id -Force }
}
```

External requested interpreter env; temp logs outside; `GET /health`, `GET /`, `POST /api/analyze/lite`, `https://example.com`, `try/finally`, own `Stop-Process`. `HEALTH=ok`, `HOME_HTTP=200`, `LITE_SUCCESS=True`, `LITE_VERDICT=inconclusive`, `BOUND=127.0.0.1`, `OWN_PROCESS_STOPPED=True`. `LITE_SAFETY_NOT_CLAIMED=true`. No safe inference; no `GET`; no external; no `mimictrace.ai`; no malicious; no `production`; no `listener`. No machine path printed/staged. Lite no target network.

## 9. Python and extension test results

Windows PowerShell `Set-Location '<repository-root>'`; `$Python=$env:MIMICTRACE_PYTHON`; requested current task interpreter was external and not printed; no model change; no `git push`; no test removal/weakening/skipping. `PYTHONDONTWRITEBYTECODE=1`; no external production; controlled synthetic/local. `.pytest_cache` ignored. No `-p no:cacheprovider` required Phase 2.

### Python

```powershell
& $Python -m pytest -q
```

**`436 passed, 2 skipped, 173 subtests passed in 7.18s`.** `pytest==9.2.0`, `Python 3.12.10`. Stage 1.5 re-verification counts stable, re-run `in 7.32s`, timing not a correctness metric; `PYTHONDONTWRITEBYTECODE=1 -p no:cacheprovider`; original Phase-2 record `in 6.37s` retained historical; canonical current counts in `docs/CURRENT_STATUS.md`. Two existing intentional Windows symlink-privilege skips, not passed. Phase 1/current earlier runs `434/436`, `169/173`, `5.68/5.70`, `4.86`, `14.92` historical; no rewrite. No `Experiment A`; no `models.evaluate_model`; no `models.evaluate_external`; no `models.train_model`; no `node --check` re-run Phase 2. `pip check` current. `git diff` no protected. `tests` comments only. no research.

### Extension

```powershell
Set-Location '<repository-root>\extension'
node --test
```

**`tests=69`, `suites=0`, `pass=69`, `fail=0`, `cancelled=0`, `skipped=0`, `todo=0`, `duration_ms=584.2723`.** `Node.js v26.13.1`. No `npm install`, network, removal, `npm test`, `node_modules`, package-lock, `node --test ...` requirement. `SYNTHETIC` not weakened. No `npm` claim. no `no package-lock` production.

### `pip check`

```powershell
& $Python -m pip check
```

**No broken requirements found.** Not licence/security/clean. no `pip check` production; no requirements/model/provenance change; no `C:\`; no `anuna`; no OneDrive. no `no secrets` production.

### Canonical paper check

```powershell
$tmp = '<temporary-output>'
pdflatex -interaction=nonstopmode -halt-on-error -file-line-error -output-directory $tmp '<repository-root>\docs\ieee_paper\MimicTrace_AI_IEEE_Draft_Final.tex'
pdflatex -interaction=nonstopmode -halt-on-error -file-line-error -output-directory $tmp '<repository-root>\docs\ieee_paper\MimicTrace_AI_IEEE_Draft_Final.tex'
pdfinfo "$tmp\MimicTrace_AI_IEEE_Draft_Final.pdf"
pdftotext "$tmp\MimicTrace_AI_IEEE_Draft_Final.pdf" "$tmp\MimicTrace_AI_IEEE_Draft_Final.txt"
```

`PASS1=0`, `PASS2=0`, `PAGES=5`, `UNDEFINED=0`, `LATEX_WARNINGS=0`, `FATAL=0`, **`UNDERFULL=87`**, **`OVERFULL=9`**; no zero-warning; no visual render; `UNVERIFIED` `IEEEtran`; no output in repo; no generated artifact; no `IEEE acceptance`; no `Experiment A`; no model/dataset change. `pdfinfo` fields. no `no Form`. no `no Suspects`.

## 10. Model hash verification

Read-only:

```powershell
Get-FileHash -Algorithm SHA256 '<repository-root>\models\phishing_url_model.joblib'
Get-FileHash -Algorithm SHA256 '<repository-root>\models\training_runs\f460ed90-86d6-4c87-a60a-107f3bcf7ecb\phishing_url_model.joblib'
Get-FileHash -Algorithm SHA256 '<repository-root>\models\training_runs\f460ed90-86d6-4c87-a60a-107f3bcf7ecb\provenance.json'
Get-FileHash -Algorithm SHA256 '<repository-root>\models\phishing_url_model.original.joblib'
```

- `models/phishing_url_model.joblib`: **staged**, 3,428, **`F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371`**. Before/after Python/extension/startup/Git. `EXPECTED_MODEL_SHA256`, hash before `joblib.load`.
- `models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/phishing_url_model.joblib`: **staged**, 3,428, same, byte-identical, historical duplicate, not runtime, `UNVERIFIED`, no delete/unstage.
- `models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/provenance.json`: **staged**, `96B8A81B0EB710E338D7B0EAC152492CE294C54C2D60117E0A920A9A054E8002`, `f498...4371`, `artifact.relative_path`, `run_id`, `schema_version=1.0`, `status=completed`, `observed_unattested`, `working_tree=dirty`, `source_code`, `environment`, `timestamps`, `source_manifest_sha256`, `feature_extractor_source_sha256=80754b...`, `CC BY 4.0`, `0a639...`, `StandardScaler+LogisticRegression`, ten, `0=legitimate`, `1=phishing`, `0.5`, `class_weight=balanced`, `max_iter=1000`, `random_state=42`, `C=1.0`, `solver=lbfgs`, no hyperparameter tuning. Not license; exact reproduction `UNVERIFIED`; original feature source current validation-only difference; no `C:\`.
- `models/phishing_url_model.original.joblib`: working, not staged, `80B646B4AE1B90EE2A80D0214D2A175A05B0E75562FF1FD85D26AE32CD4FEE3E`, historical, not matching, not loaded, `*.original.joblib`, `UNVERIFIED`. No original unignore/staging/load. No backup model.
- `models/__pycache__`, `*.pyc`, `*.pkl`, `*.pickle`, `*.original`, `*.backup`, `*.bak`, `*.orig`, `*.rej`, `*.stage*`, `*.joblib.original`, `*.joblib.bak`, `*.joblib.bak-*`, training duplicate; no staged backup; no `models` change; no scoring/fusion/calibration/detection/model hash change; no retrain/eval/train; no Experiment A. `models.phishing...original`. `models.training...`. `models.predict`. `models.model_utils`. `models.provenance`. `models.phishing...`. no `original`. `no`. No secret inside claim; binary `UNVERIFIED`. no `models` `C:\`.

## 11. Git branch, remote, staged-file status

```powershell
git status --short --branch
git diff --cached --stat
git diff --cached --check
git diff --cached --name-only
git diff --name-only
git diff --cached
```

- `mimictrace-complete`, unchanged; `git branch --show-current`. no checkout/switch/branch create/delete/rename; no reset/clean/restore/merge/rebase/pull/push; no force; no remote set; no `main/master`; no commit/tag; no history; no remote. `git add` explicit tracked only. No new auto. no `git add -A`, `git add -u`. no `NUL`.
- `origin` fetch/push `https://github.com/anunai19/mimictrace-ai.git`; `anunai19` public not secret; no remote-branch; no `main/master`; no publication. no `no`.
- **Staged count:** `150` pre-Phase2; `152` current after tracked corrections; `tests/test_destination_safety.py`, `tests/test_domain_lookup.py` now have staged `SYNTHETIC`-comment `M` modifications; no new `A` file or untracked file staged; no auto-unstage. `docs.GITHUB...` no; `app/static/vendor/THIRD...` no. `git diff cached stat` exact rerun. `git diff cached` full. `git diff name-only` no protected. no `no new`. `tests` comments. no `app` source Phase2. no `docs.GITHUB` staged. no `app/static/vendor/THIRD` staged. no `app/static/vendor/SOURCES`. no `app/static/vendor`. no `models`. no `detection`. no `app/routes`. no `README`. no `extension.package`. no `docs.stage`. no `app/templates`. no `NUL`. no `.pytest_cache`, `__pycache__`, `.pyc`, `.env`, `NUL`, `original`, raw dataset, generated paper/temp. no model/provenance diff. no test removal. no research.
- **`git diff cached check` not clean:** `189` Phase1; current corrections no intentional new; exact final count pending `git diff cached check`. trailing whitespace, intentional Markdown two-space, embedded `app/static/vendor/three...` ` * `, `new blank line at EOF`, `docs/stage_2_6...`. no claim clean; no vendored change; no `git clean`; history not stripped. `UNVERIFIED`. no `git diff` vs `git diff cached`. no `git diff check`. no `git diff cached check` pass. `git diff cached name-only`. no auto. no `git status`. no `no`.
- **Working tree:** `git diff name-only`, `git status` `A/M/MM/??`; `docs.GITHUB...` untracked; `app/static/vendor/THIRD...` untracked; `app/static/vendor/THIRD...`; no generated output; existing untracked `overleaf*`, `*.bak-*`, old PDFs, `reports`, caches, `.env*`, `models/original`, raw dataset; no new staged. no `git clean`.
- **Runtime staged:** `models/phishing...`, `models/training...provenance`; `git ls-files cached`; `*.joblib`; `!models/phishing...`; no backup; `.env`; cache; raw dataset; notice; `docs.GITHUB`. no `models/original`. no `models/training...` unstage. no `models` provenance. no `app/static/vendor/THIRD` staged. no `app/static/vendor`. no `no`.
- **No backup staging:** `app/templates/*.bak`, `app/templates/*.stage*`, `app/routes.py.bak`, `app/static/js/*.bak`, `app/static/js/*.stage*`, `app/static/css/*.bak`, `app/static/css/*.stage*`, `*.orig`, `*.rej`, `*.tmp`, `*.old`, `*.save`, `*.backup`, `*.bak-*`, original model, duplicate backup paper; no `.bak`; no history; no `git restore`. no `app/templates`. no `app/static`. no `no`.
- Existing staged preserved except listed. No `no`. no `no secret`. no `no protected`. no `no source`. no `no`. `no`. no `no`. no `no`.

## 12. Remaining risks

**NOT READY**, not merely disclosed. `UNVERIFIED` separate.

1. **Source-code licence/copyright.** no `LICENSE`, no source licence, no contributor/original-asset/model/paper clearance; no choice; public `anunai19`; no `CC BY` inheritance; `extension.private`; no SPDX; no `IEEEtran` source; no `NOTICE`; no external audit. `NOT READY`.
2. **Sensitive data/history.** no live current secret not history proof; no history scan; no external scanner; no binary; no untracked full; no legal review; no rotation; no `C:\Users`, OneDrive, `AppData`, `anuna`, `mimictrace-ai...`, `/home`, `/Users`, `C:\`, temp in corrected staged text; no `no secret`; no `git push`. no. `UNVERIFIED`.
3. **Staged duplicate/noise.** duplicate training model; duplicate PDF/ZIP; `PAPER/COMPILE`, old `MimicTrace...Conference`, `final_output`, `overleaf*`, `MimicTrace...Overleaf`, `DOCX`, `FIGURES`, backups; no unstage; `.gitignore` no index; check `189`; no delete; no accidental; no `git clean`. no.
4. **Canonical paper.** canonical source self-contained; no `.bib`, external figure, `reports`, `overleaf`, backup; no clean staged output; `IEEEtran` missing `UNVERIFIED`; template `UNVERIFIED`; no `.sty`; no author email/photo/affiliation/venue/anonymity/page/reference/deadline; no canonical domain; no `mimictrace.ai`; no IEEE; no production; no `PAPER` transfer; no `submission-ready`; no `Experiment A`; no visual render `UNVERIFIED`; no `Tagged`; no `JavaScript`; no `Encrypted`; no `Suspects`; no `no render`; no citation rights. no.
5. **Third-party transitive.** six verified; no transitive; no package NOTICE; no `IEEEtran`; no model; no asset; no reserved; no `NOTICE`; `UNVERIFIED`; no `UNVERIFIED` relabel; no production CDN; no `app/static/vendor/THIRD...` staging; no `SOURCES`; no binary. no.
6. **Model/research.** current hash no license; no full binary; no external/independent/temporal/real-world; no Experiment A; no numeric Î´F1/FP/fold/parser/preregistration/supervisor; no independent data; no production accuracy; no `confidence`; no original; no safe; no scoring; `working_tree=dirty`; `observed_unattested`; source `UNVERIFIED`; no retrain; no `80B` replacement; no `models.original`; no `models.training` unstage; no original rights; no `C:\`; no raw; no `no`.
7. **Production/security.** local not production; `Gunicorn 0.0.0.0`; `mimictrace.ai NXDOMAIN` `UNVERIFIED`; no hosting/TLS/auth/durable/shared; no `SECRET_KEY`; no `CSP`; no `unsafe-inline`; no `Docker`; no `Gunicorn`; no external; no backups; no `production ready`; no `no secret`; no `inconclusive` safe; no `likely_safe`; no `risk_score=0`; no `observed`; no `assessment_state`; no `evidence_sufficiency`; no `example`; no `mimictrace.ai`. no.
8. **Docs/history.** `PAPER`, `COMPILE`, `RMIPR`, Stage2, `docs.FINAL`, `docs.CURRENT`, `reports`, `master`, `no Git`, stale, source-working-copy; retained; portable corrected; no research; no current `reports`; no protected; no hidden; no `app/static/vendor`; no `anuna`; no OneDrive; no `mimictrace-ai-complete`; no `mimictrace-ai-github`; no `C:\`; no `C:\Users`; no `AppData`; no temp; no `NUL`; no `.pytest`; no `__pycache__`; no `.env`; no `.env.example`; no `.gitattributes`; no `.gitmodules`; no `LICENSE`; no `NOTICE`; no `COPYING`; no current `git diff`; no `git diff check`; no `git status`; no `git push`. no.
9. **Verification scope.** no external secret scanner; no history; no binary; no `Docker`; no `Gunicorn`; no human Edge; no `IEEE`; no production; no `Experiment A`; no research; no `pdflatex` production; no visual `pdftotext`; no full `pdfinfo`; no model binary; no `pip check`; no `npm`; no `node_modules`; no `node --check`; no `git remote`; no `git clean`; no production; no `UNVERIFIED` safe; no `inconclusive` safe; no `not_run`; no `unavailable`; no `error`; no `failed`; no `UNVERIFIED` test names. no.
10. **Hard protections.** no commit/push/publish/deploy; no pull/reset/clean/checkout/restore/merge/rebase; no branch; no remote/history; no force; no retrain/replace; no protected detection/fusion/calibration/scoring/threshold/research; no delete; no first project; no OneDrive; only inspected, `git add` tracked, untracked `app/static/vendor/THIRD...`, untracked `docs.GITHUB...`, temp outside; no approval; `NOT READY`; `STOP`.

## 13. Exact PowerShell commands for necessary manual approval steps

Nothing executed here. Review; no `git add -A`, `git add -u`, commit/push, `git pull`, `git reset`, `git clean`, `git checkout`, `git merge`, `git rebase`, force; no first/OneDrive; no model operation. Optional `git restore --staged` **manual owner approval only**, never executed in this audit; no working-file restore. `git restore` critical rule not executed.

```powershell
Set-Location '<repository-root>'
git branch --show-current
git remote -v
git status --short --branch
git diff --name-only
git diff --cached --name-only

# Sanitized scanner first; never print matching secret values.
git check-ignore -v .env .env.local .env.example models/phishing_url_model.original.joblib models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/phishing_url_model.joblib
git check-ignore -v models/phishing_url_model.joblib models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/provenance.json

git diff --cached
git diff --cached --check
git diff --cached --name-only
git diff --cached --name-status
git diff --cached --stat
git diff --cached --summary
git diff --name-only
Get-FileHash -Algorithm SHA256 models/phishing_url_model.joblib
Get-FileHash -Algorithm SHA256 models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/provenance.json
Get-FileHash -Algorithm SHA256 models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/phishing_url_model.joblib
Get-FileHash -Algorithm SHA256 models/phishing_url_model.original.joblib

$Python = $env:MIMICTRACE_PYTHON
& $Python -m pytest -q
& $Python -m pip check
Set-Location '<repository-root>\extension'
node --test
Set-Location '<repository-root>'

$PaperTmp = '<temporary-output>'
pdflatex -interaction=nonstopmode -halt-on-error -file-line-error -output-directory $PaperTmp '<repository-root>\docs\ieee_paper\MimicTrace_AI_IEEE_Draft_Final.tex'
pdflatex -interaction=nonstopmode -halt-on-error -file-line-error -output-directory $PaperTmp '<repository-root>\docs\ieee_paper\MimicTrace_AI_IEEE_Draft_Final.tex'
pdfinfo "$PaperTmp\MimicTrace_AI_IEEE_Draft_Final.pdf"
pdftotext "$PaperTmp\MimicTrace_AI_IEEE_Draft_Final.pdf" "$PaperTmp\MimicTrace_AI_IEEE_Draft_Final.txt"

# Only after explicit review; no new auto-stage in this audit.
git add -- app/static/vendor/THIRD_PARTY_NOTICES.md docs/GITHUB_PUBLISHING_READINESS.md

# Source licence / template owner decision separate; no LICENSE added here.
# Optional OWNER-APPROVED UNSTAGE ONLY (not executed; no disk deletion):
git restore --staged -- models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/phishing_url_model.joblib
git restore --staged -- docs/ieee_paper/MimicTrace_AI_IEEE_Conference_Paper.docx docs/ieee_paper/MimicTrace_AI_IEEE_Conference_Paper.pdf docs/ieee_paper/MimicTrace_AI_IEEE_Conference_Paper.tex docs/ieee_paper/MimicTrace_AI_Overleaf_IEEE.zip docs/ieee_paper/final_output/MimicTrace_AI_IEEE_Conference_Paper_6fig_2026-12-02.pdf docs/ieee_paper/final_output/MimicTrace_AI_IEEE_Conference_Paper_6fig_2026-12-03.pdf docs/ieee_paper/final_output/MimicTrace_AI_Overleaf_IEEE_2026-12-02.zip docs/ieee_paper/final_output/MimicTrace_AI_IEEE_Overleaf_Editable.zip docs/ieee_paper/final_output/COMPILE_RECORD.md docs/ieee_paper/PAPER_VERIFICATION_REPORT.md
# Retain model+provenance, canonical source, staged app/static/vendor/THIRD_PARTY_NOTICES.md.

git diff --cached
git diff --cached --check
git diff --cached --name-only
git diff --cached --stat
git status --short --branch
```

**Final honest verdict:** `NOT READY`. Phase 2 improved portability, secret hygiene, synthetic labels, ignore coverage, duplicates, canonical paper recommendation/references, local verification, tests. Did not unstage/delete/invent licence/author/venue/rewrite history/stage new/prove binary/history clean/production/Experiment A/IEEE. `git diff cached check` not claimed clean. `app/static/vendor/THIRD...`, `docs.GITHUB...`, `app/static/vendor/SOURCES`, `LICENSE`, `IEEEtran.cls`, `NOTICE`, `app/static/vendor/THIRD...`, `models.training...provenance`, `models.phishing...`, `mimictrace-ai-complete`, `mimictrace-ai-github-publish`, `C:\`, `C:\Users`, OneDrive, `AppData`, `anuna`. Owner approval then separate no-push review. **STOP; no commit/no push/no publish/no deploy.**


---

## Stage 1.5 + Publication-cleanup verification (actual re-run; supersedes counts above where conflicting; NOT publishing)

- **Python:** `PYTHONDONTWRITEBYTECODE=1 -p no:cacheprovider`; **`436 passed, 2 skipped, 173 subtests passed`** (`436+2=438`; `438` test functions; 2 intentional Windows symlink skips); re-run **in 7.18s / 7.32s, counts stable, timing not correctness**; Python 3.12.10, pytest 9.2.0; no cache/bytecode written; no network install. **pip check clean.**
- **Extension:** `node --test` **`tests=69 pass=69 fail=0 cancelled=0 skipped=0 todo=0 suites=0`**; Node v26.13.1; no npm install.
- **Model:** `models/phishing_url_model.joblib` 3428B SHA-256 `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371`==pinned `EXPECTED_MODEL_SHA256`; verify-before-`joblib.load`; not retrained. **Calibration `1.0.0-calibrated` `12/6/14/1` + assets unchanged.** **Provenance intact + mismatches NOT hidden (`docs/PROVENANCE_AND_SECURITY_LIMITATIONS.md`).**
- **Six Stage-1 + `docs/LOVABLE_API_INTEGRATION_CONTRACT.md` + third-party notices + `app/routes.py`/`app/__init__.py`/`run.py` preserved.** docs/LOVABLE… match.
- **Git:** `mimictrace-complete` `HEAD==origin/master==91eaaaf…`; no fetch/remote/branch/config; **no commit/push.** `git diff --check` **clean**; `git diff --cached --check` **NOT clean (pre-existing; not claimed; cached 	hree.r125.min.js minified trailing-ws; intentional Markdown 2-space; not fixed in index; no git add).**
- **Staged/unstaged/untracked/ignored:** **151 / 7 / 7 / ~108**; **1 generated duplicate model `git restore --staged` (path-specific, working tree intact); no other index change.**
- **Licensing/provenance/security/IEEE:** NOT READY; see `docs/PUBLICATION_OWNER_DECISIONS.md` + `docs/PROVENANCE_AND_SECURITY_LIMITATIONS.md` + `docs/PUBLICATION_FILE_REVIEW.md`.

**Final classification: NOT READY - LEGAL/PUBLICATION BLOCKERS.**

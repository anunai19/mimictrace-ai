# MimicTrace AI — Publication Owner Decisions

**Status:** documentation of unresolved owner decisions. **Nothing in this file grants a license or permission. No legal conclusion is asserted. No artifact is deleted. No Git/publish action performed.** Read‑only audit; evidence from project records only; anything not confirmed = **UNVERIFIED**. No personal machine paths in this publication‑facing document.

This companion to `docs/GITHUB_PUBLISHING_READINESS.md` lists decisions the **owner** must make before a safe GitHub publication. The candidate is currently **NOT READY**; recommended classification **NOT READY — LEGAL/PUBLICATION BLOCKERS** (with no fully clean cached‑whitespace gate). 

---

## 1. Project source-code license (REQUIRED OWNER DECISION)

- **No confirmed root `LICENSE`, `NOTICE`, `COPYING`, SPDX header, or project source‑code license** anywhere in `<repository-root>`, `app/static/vendor`, `extension`, `docs/ieee_paper`. 
- **No license is invented. No MIT/Apache/GPL/etc chosen.** 
- **Decision needed:** pick an explicit project source‑code license (or proprietary/all‑rights‑reserved), state copyright holder(s), decide `LICENSE` vs `NOTICE` vs `COPYING`, scope over `app`,`detection`,`intelligence`,`models`,`tests`,`extension`,`tools`,`docs`,`app/static/vendor` source (vendored third‑party remains separately licensed). 
- **`extension.package.json` `private:true`, no `license`.** 

## 2. Model artifact redistribution rights (REQUIRED OWNER DECISION; **runtime ≠ publication**)

- `models/phishing_url_model.joblib` **3,428 B; SHA‑256 `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371`; pinned `models/model_utils.py::EXPECTED_MODEL_SHA256`; `verify_model_artifact` before `joblib.load`; NOT retrained; NOT recalibrated.** 
- **Two separate questions:** (a) **required to run current app** = verified; `models/predict_model.py` degrades gracefully if missing/unverified, so app can run without it, but it's the pinned runtime artifact. (b) **legally cleared for public redistribution on a public GitHub repo** = **UNVERIFIED.** 
- Model is a `joblib`/pickle `Pipeline`(StandardScaler+LogisticRegression); no inherent safety; integrity=pinned SHA‑256. Model itself currently has no separate `LICENSE`. 
- **Decision needed:** confirm rights (owner‑trained on `PhiUSIIL`, see §3 + model terms) to publish `models/phishing_url_model.joblib`. 
- **Safe release alternative if rights can't be confirmed WITHOUT changing runtime:** keep model in working tree; document **do not publish model; users re‑train/obtain separately; `prediction.status=unavailable` fallback**; don't remove from working tree. `models/phishing_url_model.original.joblib` **not** published. Duplicate `models/training_runs/f460ed90-…/phishing_url_model.joblib` **excluded from index** (not runtime; byte‑identical; not deleted). **Historical `models/training_runs/f460ed90-…/provenance.json` retained.** No protected behavior change. 

## 3. Dataset redistribution rights (REQUIRED OWNER DECISION)

- `datasets/README.md`, `models/training_runs/f460ed90-…/provenance.json`, `docs/ieee_paper/*`, `README.md` reference **`PhiUSIIL Phishing URL Dataset`, UCI Machine Learning Repository `967`, `https://archive.ics.uci.edu/dataset/967/phiusiil+phishing+url+phishing...`, `CC BY 4.0`, `0a639fd03aea6308c5b1c10c92aa23c2ce1505447a9137271865cd0badc9a59a`, retrieved `2026-11-15`, source labels `0=phishing,1=legitimate`, model `0=legitimate,1=phishing`, attribution, DOI `10.1016/j.cose.2023.103545`, original authors/citation.** 
- **Raw dataset `datasets/raw/phiusiil_phishing_url_dataset.zip` NOT currently published/staged; `.gitignore datasets/* !datasets/README.md`.** `tests/test_train_model` uses it for re‑training; runtime does not require it. 
- **Dataset distribution permissions / full attribution review = UNVERIFIED.** CC‑BY‑4.0 attribution requirements must be confirmed; do not invent. **Decision needed:** confirm license + attribution sufficiency; confirm raw archive may be distributed; else keep `datasets/README.md`, exclude raw. 

## 4. IEEEtran class and IEEE publication status (REQUIRED OWNER DECISION)

- Canonical source `docs/ieee_paper/MimicTrace_AI_IEEE_Draft_Final.tex`. Uses `IEEEtran` conference style. **`IEEEtran.cls` NOT vendored; `IEEEtran` version + license UNVERIFIED; no `.cls/.sty` in repo.** No IEEE compilation verified in this stage; existing `docs/ieee_paper/final_output/COMPILE_RECORD.md` (historical, `PASS1/2=0,PAGES=5,UNDEFINED=0,UNDERFULL=87,OVERFULL=9`, not re‑run, `UNVERIFIED`). 
- **No IEEE acceptance, no IEEE publication, no submission readiness.** No fabricated refs/results/author/venue. **`Anunai Singh Suman` retained; no email/photo/affiliation invented; no `mimictrace.ai` ownership.** 
- **Experiment A `docs/EXPERIMENT_A_STATUS.md` = PENDING / NOT READY; no candidate; no results; not claimed complete.** 
- **Decision needed:** exact `IEEEtran.cls` version + its license + whether to vendor it; venue/anonymity/author/page/reference requirements; whether to publish generated PDFs. Historical `MimicTrace_AI_IEEE_Conference_Paper.*`,`MimicTrace_AI_Overleaf_IEEE.zip`,`overleaf*`,`*_6fig_*.pdf`,`docs/screenshots`,`PAPER/COMPILE` retained on disk, not canonical. 

## 5. `mimictrace.ai` domain ownership (REQUIRED OWNER DECISION)

- `detection/reference_catalog/manifest.json` `canonical_domain: mimictrace.ai`; `docs/CURRENT_STATUS` `confirm or change`; readiness notes `mimictrace.ai NXDOMAIN`. **No external DNS/ownership verification performed; `mimictrace.ai` ownership UNVERIFIED.** No claim `mimictrace.ai` is owned/live. **Decision needed:** confirm domain + canonical brand name/domain or change. 

## 6. `main` vs `master` branch choice (REQUIRED OWNER DECISION; no branch changed)

- remote `origin https://github.com/anunai19/mimictrace-ai.git`, `master` default + `mimictrace-complete`, `origin/master`==`HEAD`==`91eaaaf…`. **remote `main`** `82b8e658…` 1‑commit old `README.md`, strict ancestor; **no local `main`.** No `git fetch`. 
- **Not changed.** **Decision needed:** target branch for future push (`master` recommended/default; `mimictrace-complete` vs `master`; `main`). Separate explicit authorization. 

## 7. Other unresolved legal/publication decisions

- **Production security** not automatically satisfied by tests: no CORS (same‑origin proxy/add CORS decision; not done); localhost Flask dev (`127.0.0.1:5000`); `run.py` dev; `wsgi:app`+Gunicorn `GUNICORN_BIND=0.0.0.0:5000`; **no authn/authz/TLS/secret‑store; CSP `unsafe-inline`; single‑process rate limit; `MAX_CONTENT_LENGTH`; no hardening; `docs/PROVENANCE_AND_SECURITY_LIMITATIONS.md`.** 
- **Provenance reproducibility** unresolved (`docs/PROVENANCE_AND_SECURITY_LIMITATIONS.md`); **not** claimed reproducible. 
- **`app/static/vendor` third‑party** full transitive notices **UNVERIFIED**; retain `SOURCES.md`,`THIRD_PARTY_NOTICES.md`. 
- **`PACKAGE` root `package-lock.json` stub excluded** (no `package.json`; not in workspace). 
- **Any real secret** (none found) would block publication; rotate via provider; not printed. 

**No artifact excluded from index here contradicts runtime; `git restore --staged` only removes from index, working tree intact. No historical artifact deleted.**

---

## Stage 3 - user-confirmed publication preferences (factual correction; prior history preserved)

- **Target GitHub repository visibility: PUBLIC.** Currently origin repo nunai19/mimictrace-ai is already public; **no change made and no Git repository visibility change authorized/performed.** Public visibility does NOT resolve the licensing/security/provenance blockers below.
- **Trained model: REVIEW - do NOT publish models/phishing_url_model.joblib until model redistribution rights are verified** (see section 2; not claimed verified; not published; not removed from working tree; not retrained/recalibrated; EXPECTED_MODEL_SHA256 F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371 unchanged). models/phishing_url_model.original.joblib not published; duplicate models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/phishing_url_model.joblib excluded from index (not deleted); models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/provenance.json retained.** 
- **No Git commit or push is authorized.** No git add/git restore in Stage 3; nothing staged/unstaged/published; no remote/branch/visibility change.
- **Recommended public structure WITHOUT publishing trained model + safe acquisition/config + blockers:** see docs/PROVENANCE_AND_SECURITY_LIMITATIONS.md, docs/PUBLICATION_FILE_REVIEW.md, and the Stage 3 report. **Backend runs with prediction.status=unavailable if model absent/unverified; a future public user may obtain a model separately / train locally with models/train_model.py, place models/phishing_url_model.joblib, verify pinned SHA-256, confirm rights; no unsupported redistribution claim.**

---

## Stage 4A - user-declared copyright ownership (factual correction; prior history preserved)

- **User-declared:** the user has confirmed that **they alone are the declared copyright owner of the original MimicTrace AI source code.** Recorded accurately as the user's declaration.
- **User-declared ownership vs independently verified legal ownership:** this is a **user declaration**, **not** an independent legal verification, legal conclusion, or formal title search; no external legal advice obtained; treat independently verified legal ownership as still **UNVERIFIED** pending formal/legal confirmation.
- **Institutional / RMIPR policy verification:** **still pending.** Any institutional, RMIPR, or program policy, funding/agreement, employment/IP assignment, or contributor terms affecting original source-code copyright are **not** verified here.
- **No assumption of rights by others:** do **not** assume any collaborator, contributor, institution, RMIPR, or third party has granted, waived, assigned, or retained any rights; no third-party rights are assumed cleared. Third-party components remain separately licensed (see app/static/vendor/SOURCES.md, app/static/vendor/THIRD_PARTY_NOTICES.md, docs/PROVENANCE_AND_SECURITY_LIMITATIONS.md, docs/PUBLICATION_OWNER_DECISIONS.md); Anunai Singh Suman academic/institutional details preserved; no invented attribution.
- **No license selected/added:** this records **copyright ownership declaration only**; **no `LICENSE`,`NOTICE`,`COPYING`,SPDX,MIT/Apache/GPL/etc chosen or created**; **project source-code license decision (section 1) remains OPEN**, even though ownership is declared; ownership declaration does not equal a license.
- **No protected change / no Git:** no source-code, model, calibration, threshold, detection, API change; no Git index/staging/commit/push/fetch/branch/remote/visibility change; nothing published; no other file modified.

---

## Stage 4B - user-chosen source-code license: MIT (factual correction; prior history preserved)

- **User has explicitly chosen the MIT License for the original MimicTrace AI source code.**
- **Recorded as the user's chosen license, NOT as an already-applied or legally cleared license.** No LICENSE file has been created or added in this stage; **no MIT application is performed; no legal conclusion that MIT is legally effective is asserted.**
- **User declares themselves the sole original source-code owner** (see Stage 4A; **user-declared, not independently verified legal ownership**).
- **Creating/adding the LICENSE file is PENDING** verification of **institutional/RMIPR policy** and **any applicable IP assignment or funding obligations**; still unresolved (Stage 4A institutional/RMIPR pending).
- **Do not assume collaborators, contributors, institution, RMIPR, or third parties have granted or waived any rights.** **Third-party components, assets, fonts, vendor code, datasets, and model rights must be reviewed separately** (app/static/vendor/**,app/static/vendor/SOURCES.md,app/static/vendor/THIRD_PARTY_NOTICES.md,docs/ieee_paper/**,IEEEtran.cls,detection/reference_catalog/**,mimictrace_ai,mimictrace.ai,docs/PROVENANCE_AND_SECURITY_LIMITATIONS.md,docs/PUBLICATION_FILE_REVIEW.md). MIT over original source != clearing third-party rights.
- **Trained model remains REVIEW and MUST NOT be published until model redistribution rights are verified** (models/phishing_url_model.joblib not published; EXPECTED_MODEL_SHA256 F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371 unchanged; models/phishing_url_model.original.joblib not; duplicate models/training_runs/f460ed90-86d6-4c87-a60a-107f3bcf7ecb/phishing_url_model.joblib excluded; provenance retained; docs/PROVENANCE_AND_SECURITY_LIMITATIONS.md).
- **No protected change / no Git:** no source-code, model, dataset, calibration, threshold, detection, API change; no LICENSE; no Git staging/unstage/commit/push/fetch/merge/reset/checkout/clean/branch/remote/visibility change; nothing published; **only this document modified.**

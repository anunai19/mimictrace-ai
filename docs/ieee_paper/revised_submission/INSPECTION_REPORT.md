# MimicTrace AI — Paper Inspection Report

**Date:** 2026-12-09  
**Source paper:** `docs/ieee_paper/MimicTrace_AI_IEEE_Conference_Paper.tex` (root, 4-figure version)  
**Authoritative current paper:** `docs/ieee_paper/overleaf/main.tex` (6-figure version)  
**Verified against:** frontend, backend routes, detection modules, intelligence modules, models, extension, reports

---

## 1. Current Frontend Identity

| Location | Status |
|---|---|
| `C:\Users\anuna\MimicTrace-AI-RMIPR-Final\frontend` | **CURRENT** — AGENTS.md states "This project is connected to Lovable." Five routes: `/` (Home), `/analyzer` (URL Analyzer), `/results` (Results), `/about` (About), `/how-it-works` (How It Works). |
| `C:\Users\anuna\MimicTrace-Lovable-Frontend` | **OLDER / PREVIOUS** — Not the connected Lovable frontend. Must not be used as the visual reference. |

The consolidated frontend is the source of truth for all screenshots and UI references.

---

## 2. Backend API Contracts (Verified from `app/routes.py`)

| Endpoint | Method | Behavior |
|---|---|---|
| `/health` | GET | Returns `{"status": "ok"}` |
| `/api/analyze` | POST | URL normalization, ten lexical features, optional ML prediction. **No fusion, no verdict.** |
| `/api/analyze/lite` | POST | URL features, optional ML prediction, local brand evidence, evidence fusion. **No target-site network evidence.** Used by the browser extension. |
| `/api/analyze/deeper` | POST | URL features, optional ML, plus HTML, DNS, domain, TLS, brand, visual, relationship evidence; full fusion. Accepts JSON or multipart (with optional logo crop). |

**Key correction:** `/api/analyze` (Standard) does NOT perform risk fusion and does NOT return a verdict. Only `/api/analyze/lite` and `/api/analyze/deeper` return a `risk_assessment`.

---

## 3. ML Model Description (Verified from `models/predict_model.py`, `models/model_utils.py`)

- Pipeline: `StandardScaler` → `logistic regression`
- 10 URL features: `url_length`, `hostname_length`, `path_length`, `dot_count`, `hyphen_count`, `at_symbol_count`, `digit_count`, `uses_https`, `uses_ip_address`, `suspicious_keyword_count`
- Root path handling: both `""` and `"/"` map to `path_length = 0`
- Labels: `0 = legitimate`, `1 = phishing` (source dataset mapping is inverted)
- Decision threshold: `0.5`
- SHA-256 verification (`f498a0d2...`) before `joblib.load` deserialization; fails closed on mismatch
- Optional private model path via `MIMICTRACE_MODEL_PATH` env var
- Graceful degradation: `ModelUnavailableError` → prediction status `"unavailable"`; prediction is advisory, not a final verdict

---

## 4. Evidence Fusion and Risk Scoring (Verified from `detection/evidence_fusion.py`)

- Formula: `R = clamp(sum of positive risk weights - sum of negative risk weights, 0, 100)`
- Group caps applied per signal group (brand 30, html 28, url 18, domain 15, ml 12, tls 15, graph 10, visual 15)
- Score is **heuristic signal strength, NOT a probability, NOT a confidence percentage**
- Risk bands: Low (0–24), Moderate (25–49), High (50–74), Critical (75–100)
- Verdicts: `likely_safe`, `low_concern`, `suspicious`, `high_risk`, `inconclusive`
- `likely_safe` requires observed HTML evidence; absence of HTML → `inconclusive`
- ML prediction contributes one signal (`ml_predicts_phishing` +12, `ml_predicts_legitimate` -5); it is not the final verdict

---

## 5. Visual Catalog (Verified from `detection/reference_catalog/manifest.json`)

- Version: `1.0.0-calibrated` (NOT "1.0.0-uncalibrated")
- Mode: `asset_backed` (NOT "hash_only")
- Calibration status: `calibrated` (NOT "uncalibrated")
- Brands: **one** — `mimictrace_ai` ("MimicTrace AI", canonical domain `mimictrace.ai`)
- Variants: 3 generated mark variants
- Calibration thresholds: pHash max 12, dHash max 6, combined max 14, min margin 1
- **NOT empty, NOT uncalibrated.** The paper's claim that the catalog is "uncalibrated and empty" is inaccurate.
- Visual match is own-brand only; NOT a third-party brand-recognition tool
- `visual_brand_match` signal emitted only for observed, calibrated match

---

## 6. Libraries Used (Verified from imports)

| Library | Used? | Source |
|---|---|---|
| Flask | Yes | `app/__init__.py`, `app/routes.py` |
| NumPy | Yes | `models/model_utils.py`, `models/predict_model.py` |
| pandas | Yes | `models/model_utils.py`, `models/predict_model.py` |
| scikit-learn | Yes | `models/model_utils.py`, `models/predict_model.py` |
| joblib | Yes | `models/predict_model.py` |
| Requests | Yes | `detection/html_fetcher.py` |
| dnspython | Yes | `intelligence/dns_lookup.py` |
| python-whois | Yes | `intelligence/domain_lookup.py` |
| tldextract | Yes | `detection/brand_analyzer.py`, `intelligence/domain_lookup.py` |
| certifi | Yes | `intelligence/certificate_analysis.py` |
| Pillow | Yes | `detection/visual_analyzer.py`, `detection/visual_catalog.py` |
| **BeautifulSoup** | **NO** | Not imported anywhere; `html.parser` (Python built-in) is used |
| **NetworkX** | **NO** | Not imported anywhere |

---

## 7. Browser Extension (Verified from `extension/`)

- Manifest V3, version 0.3.0
- `host_permissions`: `http://127.0.0.1:5000/*`, `http://localhost:5000/*` only
- Calls `/api/analyze/lite` (NOT standard or deeper)
- Operates **after navigation** (tabs.onUpdated listener), not before
- Warning policy (`extension/shared/risk-policy.js`):
  - `suspicious` or `high_risk` verdict, or `high`/`critical` risk level → `INTERSTITIAL` (warning + redirect to interstitial)
  - `likely_safe` or `low_concern` → `ADVISORY` (no warning)
  - `inconclusive`, `failed`, `unknown` → `INCONCLUSIVE`/`UNKNOWN` (badge "?", no notification)
- No content scripts; no DOM, cookie, or credential inspection
- Not yet verified against a remote online backend (localhost only)
- 5 human-verified checks (2026-11-29), 4 manual scenarios passed (2026-12-03); broader coverage unverified

---

## 8. Experimental Results (Verified from reports)

- Corrected pipeline F1: `0.942431 ± 0.000583`
- Confusion matrix: `[[132431, 2419], [8788, 91732]]` (labels `[0, 1]` = `[legitimate, phishing]`)
  - Row 0 (legitimate): 132,431 TN, 2,419 FP
  - Row 1 (phishing): 8,788 FN, 91,732 TP
- 2,419 false positives among 134,850 legitimate URLs
- 8,788 false negatives among 100,520 phishing URLs
- Original-semantics F1: `0.991003 ± 0.000711` (artifact-driven, root-slash shortcut)
- Experiment A: **NOT READY**; no `δ_F1`, no FP budget, no fold-consistency rule, no supervisor approval, no preregistration
- Results are in-dataset diagnostics, NOT independent real-world validation

---

## 9. Inaccuracies in the Root Paper (`MimicTrace_AI_IEEE_Conference_Paper.tex`)

| # | Issue | Location in root .tex | Correction needed |
|---|---|---|---|
| 1 | Title says "AI-Based System..." — should match research focus title | Line 12 | Use "MimicTrace AI: An Evidence-Aware Multi-Stage Framework for Phishing Detection and Risk Assessment" |
| 2 | "basic, medium and advanced" terminology | Abstract, throughout | Replace with "Standard, Lite, Deeper" |
| 3 | Claims visual catalog is "uncalibrated and empty (1.0.0-uncalibrated, hash_only, no brands)" | Line 103 | Correct: calibrated, asset_backed, one own-brand (MimicTrace AI), 3 variants |
| 4 | Claims BeautifulSoup is used | Line 54 (bibliography `beautifulsoup`), line 132 | Remove BeautifulSoup; describe `html.parser` (Python built-in) |
| 5 | Claims NetworkX is used | Line 132 | Remove NetworkX claim |
| 6 | Attribute risk fusion to Standard endpoint `/api/analyze` | Lines 57, 78 | Standard does NOT fuse; only lite and deeper do |
| 7 | Missing Figure 5 (demo risk dossier) and Figure 6 (demo visual match) references | Root has only 4 figures | Add or remove references to figures 5–6 |
| 8 | No frontend screenshots from current Lovable frontend | Throughout | Add placeholders for current frontend screenshots |
| 9 | Author affiliation is a placeholder | Line 16 | Use verified affiliation or keep as placeholder with note |
| 10 | Figure filenames may not match actual assets | Lines 61, 93, 108, 124 | Verify all figure paths exist in revised assets directory |

---

## 10. Figures: Current vs. Required

| Figure | Current file | Status | Action |
|---|---|---|---|
| Figure 1 — Architecture | `FIGURES/figure1_architecture.png` (root) | Outdated PNG | Replace with TikZ diagram |
| Figure 2 — URL/ML workflow | `FIGURES/figure2_url_ml.png` | Outdated PNG | Replace with TikZ diagram |
| Figure 3 — Evidence fusion | `FIGURES/figure3_fusion.png` | Outdated PNG | Replace with TikZ diagram |
| Figure 4 — Extension | `FIGURES/figure4_extension.png` | Outdated PNG | Replace with TikZ diagram |
| Figure 5 — Demo risk dossier | Not in root paper | Missing | Add (overleaf has it) |
| Figure 6 — Demo visual match | Not in root paper | Missing | Add (overleaf has it) |
| Figure 5 — Frontend workflow | N/A | Missing | New figure with current frontend screenshots |

---

## 11. Screenshot Capture Feasibility

**Genuine screenshots cannot be captured** in this environment because:
- The frontend requires a running Vite dev server and a connected Flask backend on `http://127.0.0.1:5000`
- No browser automation tool is available to render the React application
- The backend may not be running

**Action:** All frontend screenshots will be clearly identified placeholders (`[SCREENSHOT PLACEHOLDER: <page name>]`) with descriptions of what each screenshot should show, to be captured later by the author.

---

## 12. Conclusion

The root paper contains multiple inaccuracies that must be corrected before the revised submission. The overleaf version (`main.tex`) is already more accurate but still needs to be aligned with the verified implementation. The revised paper will be built in `revised_submission/` with:
- Corrected terminology (Standard/Lite/Deeper)
- Corrected API behavior descriptions
- Corrected ML and fusion descriptions
- Corrected visual catalog status
- Corrected library descriptions (html.parser, no BeautifulSoup/NetworkX)
- TikZ vector diagrams for all architecture figures
- Placeholder screenshots for the current Lovable frontend
- All experimental values preserved with verifiable sources
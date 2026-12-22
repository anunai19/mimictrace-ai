# MimicTrace AI — Final Verification Report

**Date:** 2026-12-09  
**Revised paper:** `docs/ieee_paper/revised_submission/MimicTrace_AI_IEEE_Conference_Paper_Revised.tex`  
**Compiled PDF:** `docs/ieee_paper/revised_submission/MimicTrace_AI_IEEE_Conference_Paper_Revised.pdf`  
**Compiler:** pdfLaTeX (MiKTeX 25.12)  
**Page count:** 6 pages  
**Errors:** 0  
**Undefined references:** 0 (after 2 compilation passes)

---

## 1. LaTeX Compilation

| Check | Result |
|---|---|
| Compiles with pdfLaTeX | PASS — 6 pages, no errors |
| IEEEtran conference class | PASS — `\documentclass[conference]{IEEEtran}` |
| Two-column layout | PASS — standard IEEEtran behavior |
| TikZ library `calc` loaded | PASS — `\usetikzlibrary{...calc}` |
| Cross-references resolved | PASS — 2 compilation passes |
| Undefined references | 0 |
| Undefined citations | 0 |
| Missing image files | 0 — all figures are embedded TikZ; no external image dependencies |
| Overfull hboxes | Minor cosmetic only (table widths, long URLs) — no content overflow |

---

## 2. API Description Verification

Verified against `app/routes.py`:

| Claim in revised paper | Source verification | Status |
|---|---|---|
| `/api/analyze`: URL normalization, ten lexical features, optional ML prediction; no fusion | `analyze()` route — calls `analyze_url()` + `predict_url_features()`, no `fuse_evidence()` | PASS |
| `/api/analyze/lite`: URL features, optional ML, local brand evidence, fusion; no target-site network | `analyze_lite()` route — calls `analyze_url()`, `predict_url_features()`, `analyze_brand_impersonation()`, `fuse_evidence()` | PASS |
| `/api/analyze/deeper`: Full evidence collection and fusion: HTML, DNS, domain, TLS, brand, visual, relationships | `analyze_deeper()` route — collects all evidence types + `fuse_evidence()` | PASS |
| Extension uses `/api/analyze/lite` | `extension/background/api-client.js` — `analyzeLite()` POSTs to lite endpoint | PASS |

---

## 3. ML Model Description Verification

Verified against `models/predict_model.py`, `models/model_utils.py`, `detection/url_analyzer.py`:

| Claim in revised paper | Source verification | Status |
|---|---|---|
| StandardScaler + logistic regression | `Pipeline` with `scaler` and `classifier` steps | PASS |
| Ten URL features | `detection/url_analyzer.py` — exactly 10 features | PASS |
| Labels: 0 = legitimate, 1 = phishing | `model_label_mapping = {"0": "legitimate", "1": "phishing"}` | PASS |
| Threshold 0.5 | Fixed decision rule via `predict()` | PASS |
| SHA-256 verification before deserialization | `verify_model_artifact()` enforces pinned hash | PASS |
| Promoted model hash | `f498a0d2144f27a31f5f7cd8d91bd912b60abe1a2950169c80c0975a25434371` | PASS |
| Optional private model loading | `MIMICTRACE_MODEL_PATH` env var | PASS |
| Graceful degradation when model unavailable | `ModelUnavailableError` → status "unavailable" | PASS |
| ML prediction is advisory, not final verdict | `predict_url_features()` returns estimate with disclaimer; fusion uses ML as one signal | PASS |
| Model NOT modified/retrained/replaced | No source code changes made | PASS |

---

## 4. Risk Assessment Verification

Verified against `detection/evidence_fusion.py`:

| Claim in revised paper | Source verification | Status |
|---|---|---|
| Formula: `R = clamp(sum w+ - sum w-, 0, 100)` | `_score_signals()` and `_apply_caps()` | PASS |
| Score is heuristic, NOT probability | Docstring: "Scores are NOT probabilities" | PASS |
| Score is NOT confidence percentage | Docstring and limitations | PASS |
| Risk bands: Low 0–24, Moderate 25–49, High 50–74, Critical 75–100 | `RISK_THRESHOLDS` constant | PASS |
| Verdicts: likely_safe, low_concern, suspicious, high_risk, inconclusive | `_verdict()` function | PASS |
| likely_safe requires HTML evidence | `_verdict()` checks `html_observed` | PASS |
| ML prediction is one signal, not final verdict | `_extract_ml_signals()` contributes ±weight; verdict depends on all evidence | PASS |

---

## 5. Visual Catalog Verification

Verified against `detection/reference_catalog/manifest.json`:

| Claim in revised paper | Source verification | Status |
|---|---|---|
| Catalog version `1.0.0-calibrated` | `manifest.json` `catalog_version` | PASS |
| Mode `asset_backed` | `manifest.json` `mode` | PASS |
| Calibration status `calibrated` | `manifest.json` `calibration_status` | PASS |
| One own-brand: MimicTrace AI | `manifest.json` `brands.mimictrace_ai` | PASS |
| Canonical domain: mimictrace.ai | `manifest.json` `canonical_domain` | PASS |
| Three generated mark variants | `manifest.json` `variants` array (3 entries) | PASS |
| Calibration thresholds: pHash 12, dHash 6, combined 14, min margin 1 | `manifest.json` `calibration` | PASS |
| NOT a third-party brand-recognition tool | `manifest.json` `description` | PASS |

---

## 6. Library Usage Verification

Verified against all source imports:

| Library | Used in implementation | Claimed in revised paper | Status |
|---|---|---|---|
| Flask | Yes (`app/`) | Yes | PASS |
| NumPy | Yes (`models/`) | Yes | PASS |
| pandas | Yes (`models/`) | Yes | PASS |
| scikit-learn | Yes (`models/`) | Yes | PASS |
| joblib | Yes (`models/predict_model.py`) | Yes | PASS |
| Requests | Yes (`detection/html_fetcher.py`) | Yes | PASS |
| dnspython | Yes (`intelligence/dns_lookup.py`) | Yes | PASS |
| python-whois | Yes (`intelligence/domain_lookup.py`) | Yes | PASS |
| tldextract | Yes (`detection/brand_analyzer.py`) | Yes | PASS |
| certifi | Yes (`intelligence/certificate_analysis.py`) | Yes | PASS |
| Pillow | Yes (`detection/visual_*`) | Yes | PASS |
| html.parser (Python built-in) | Yes (`detection/html_analyzer.py`) | Yes | PASS |
| BeautifulSoup | NO — not imported | NOT claimed | PASS |
| NetworkX | NO — not imported | NOT claimed | PASS |

---

## 7. Browser Extension Verification

Verified against `extension/`:

| Claim in revised paper | Source verification | Status |
|---|---|---|
| Manifest V3 | `manifest.json` `manifest_version: 3` | PASS |
| Restricted to localhost:5000 | `manifest.json` host_permissions | PASS |
| Calls `/api/analyze/lite` | `extension/background/api-client.js` | PASS |
| Operates after navigation | `extension/background/navigation-monitor.js` — tabs.onUpdated | PASS |
| No pre-navigation blocking | Confirmed — no webRequest blocking API | PASS |
| Warning policy: suspicious/high_risk → interstitial | `extension/shared/risk-policy.js` — `WARNING_VERDICTS`, `WARNING_RISK_LEVELS` | PASS |
| likely_safe/low_concord → quiet/advisory | `risk-policy.js` — `PROTECTION_ACTIONS.ADVISORY` | PASS |
| Inconclusive/failed → safety-unknown | `risk-policy.js` — `PROTECTION_ACTIONS.INCONCLUSIVE`/`UNKNOWN` | PASS |
| Not verified against remote online backend | localhost only in host_permissions | PASS |

---

## 8. Experimental Results Verification

Verified against `reports/FINAL_RMIPR_COMPLETION_REPORT.md`:

| Value | Source | Status |
|---|---|---|
| Corrected F1: 0.942431 ± 0.000583 | `reports/FINAL_RMIPR_COMPLETION_REPORT.md` section 3.4 | PASS |
| Original F1: 0.991003 ± 0.000711 | Same report | PASS |
| Confusion matrix: [[132431, 2419], [8788, 91732]] | Same report section 3.6 | PASS |
| Label ordering: [0, 1] = [legitimate, phishing] | `models/model_utils.py` `map_phishing_labels()` | PASS |
| False positives: 2,419 among 134,850 legitimate | Same report | PASS |
| False negatives: 8,788 among 100,520 phishing | Same report | PASS |
| Results are in-dataset diagnostics only | Same report section 1 | PASS |
| Experiment A: NOT READY | Same report section 13 | PASS |
| No δ_F1, no FP budget, no fold rule | Same report section 13 | PASS |

---

## 9. Frontend Verification

Verified against `frontend/src/`:

| Page | Route | Exists in frontend | Included in paper |
|---|---|---|---|
| Home | `/` | Yes (`index.tsx`) | Yes |
| URL Analyzer | `/analyzer` | Yes (`analyzer.tsx`) | Yes |
| Analysis Results | `/results` | Yes (`results.tsx`) | Yes |
| How It Works | `/how-it-works` | Yes (`how-it-works.tsx`) | Yes |
| About | `/about` | Yes (`about.tsx`) | Yes |

**Screenshot capture:** Could NOT be performed — requires running Vite dev server and Flask backend on port 5000. All screenshots are clearly identified placeholders in Figure 5. No UI elements were invented.

---

## 10. Original Files Protection

| File | Status |
|---|---|
| `docs/ieee_paper/MimicTrace_AI_IEEE_Conference_Paper.tex` | UNCHANGED |
| `docs/ieee_paper/MimicTrace_AI_IEEE_Conference_Paper.pdf` | UNCHANGED |
| `docs/ieee_paper/FIGURES/*.png` | UNCHANGED |
| All frontend source files | UNCHANGED |
| All backend source files | UNCHANGED |
| All extension source files | UNCHANGED |
| All model and dataset files | UNCHANGED |
| No git commits created | CONFIRMED |
| No GitHub repository changes | CONFIRMED |

---

## 11. Conclusion

The revised LaTeX paper compiles successfully to a 6-page IEEE conference paper with:
- All API descriptions verified against route handlers
- All ML descriptions verified against model code
- All risk scoring descriptions verified against fusion engine
- All library claims verified against actual imports
- All extension behavior verified against extension source
- All experimental values verified against reports
- All original files preserved unchanged
- No unsupported visual-matching claims
- Experiment A clearly marked as NOT READY
- Frontend screenshots as clearly identified placeholders pending capture

**The revised paper is ready for another academic review.** Compilation success does not constitute IEEE acceptance or publication readiness; author email, venue confirmation, and Experiment A governance remain outstanding.
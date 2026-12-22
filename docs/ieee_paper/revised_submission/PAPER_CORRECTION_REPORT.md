# MimicTrace AI — Paper Correction Report

**Date:** 2026-12-09  
**Revised source:** `docs/ieee_paper/revised_submission/MimicTrace_AI_IEEE_Conference_Paper_Revised.tex`  
**Original source (unchanged):** `docs/ieee_paper/MimicTrace_AI_IEEE_Conference_Paper.tex`  
**Authoritative current paper (reference):** `docs/ieee_paper/overleaf/main.tex`

---

## Summary

This report lists every inaccuracy corrected in the revised IEEE paper, verified against the current local implementation (backend routes, detection modules, intelligence modules, models, browser extension, and the current Lovable-connected frontend). No application source code was modified.

---

## A. Analysis Terminology

| Issue | Location (original) | Correction |
|---|---|---|
| "Basic, medium and advanced" terminology | Abstract, throughout | Replaced with "Standard", "Lite", "Deeper" — the actual endpoint names from `app/routes.py` |
| Extension endpoint not specified | Abstract, Section 3 | Explicitly states the extension uses `/api/analyze/lite` |

---

## B. API Behaviour

| Issue | Location (original) | Correction |
|---|---|---|
| Risk fusion attributed to Standard endpoint `/api/analyze` | Lines 57, 78 (root .tex) | Corrected: Standard endpoint does NOT perform fusion; returns features + optional ML prediction only. Only Lite and Deeper return risk assessments. |
| API comparison table inaccurate | Table 1 (root .tex) | Rewrote Table `tab:api` to accurately reflect each endpoint's evidence scope |
| Lite mode missing brand evidence in description | — | Explicitly states Lite includes local brand evidence and fusion, no target-site network evidence |
| Deeper mode evidence list | — | Accurately lists HTML, DNS, domain, TLS, brand, visual, relationship evidence |

---

## C. Machine-Learning Description

| Issue | Location (original) | Correction |
|---|---|---|
| StandardScaler + logistic regression | Line 91 (root .tex) | Verified against `models/predict_model.py` — confirmed as Pipeline with `scaler` and `classifier` steps |
| Ten URL features | Line 89 (root .tex) | Verified against `detection/url_analyzer.py` — all 10 features listed correctly |
| Model labels: 0 = legitimate, 1 = phishing | — | Explicitly stated and verified against `models/predict_model.py` |
| Prediction threshold 0.5 | Line 91 (root .tex) | Verified — fixed decision rule equivalent to threshold 0.5 |
| SHA-256 verification before deserialization | Line 134 (root .tex) | Verified against `models/model_utils.py` and `models/predict_model.py` — `verify_model_artifact` enforces pinned hash |
| Optional private model loading | — | Added mention of `MIMICTRACE_MODEL_PATH` environment variable |
| Graceful degradation when model unavailable | — | Added explanation: prediction degrades to "unavailable" status; ML is advisory, not final verdict |
| ML prediction is not automatically the final verdict | — | New explicit statement added in Section 6.1 |

---

## D. Risk Assessment

| Issue | Location (original) | Correction |
|---|---|---|
| Risk score formula | Line 117 (root .tex) | Verified against `detection/evidence_fusion.py` — `R = clamp(sum w+ - sum w-, 0, 100)` with group caps |
| Score is NOT a probability | — | Explicitly stated: "heuristic signal strength, not a probability, not a confidence percentage" |
| Risk bands | Line 119 (root .tex) | Verified: Low (0–24), Moderate (25–49), High (50–74), Critical (75–100) |
| Verdict names | Line 119 (root .tex) | Verified: likely_safe, low_concern, inconclusive, suspicious, high_risk |
| likely_safe requires HTML evidence | — | Added: "likely_safe verdict requires sufficient evidence coverage; absent HTML evidence cannot be used to conclude safety" |

---

## E. Visual Matching Limitations

| Issue | Location (original) | Correction |
|---|---|---|
| Claim of 10/100 visual match for mimictrace.ai | — | Removed unsupported claim |
| Visual catalog described as "uncalibrated and empty" | Line 103 (root .tex) | Corrected: catalog is `1.0.0-calibrated`, `asset_backed`, with one own-brand (MimicTrace AI) and three generated mark variants |
| Visual analysis portrayed as operational feature | — | Corrected: visual matching supports own-brand only under local calibration; not validated for third-party brands; not portrayed as operational |
| BeautifulSoup claimed as used | Line 54, 132 (root .tex) | Removed; implementation uses Python built-in `html.parser` (`HTMLParser`) |
| NetworkX claimed as used | Line 132 (root .tex) | Removed; not imported anywhere in the codebase |

---

## F. Libraries and Implementation

| Issue | Location (original) | Correction |
|---|---|---|
| BeautifulSoup listed as supporting library | Line 132 (root .tex) | Removed; not used |
| NetworkX listed as supporting library | Line 132 (root .tex) | Removed; not used |
| html.parser description | — | Added: "Static HTML parsing uses the native Python `html.parser` (`HTMLParser`)" |
| Actual library list | Line 132 (root .tex) | Updated to match verified imports: NumPy, pandas, scikit-learn, joblib, Requests, dnspython, python-whois, tldextract, certifi, Pillow, Flask |

---

## G. Browser Extension

| Issue | Location (original) | Correction |
|---|---|---|
| Extension calls /api/analyze/lite | — | Explicitly stated and verified against `extension/background/api-client.js` |
| Restricted to localhost port 5000 | Line 122 (root .tex) | Verified against `extension/manifest.json` host_permissions |
| Operates after navigation, not before | Line 122 (root .tex) | Verified against `extension/background/navigation-monitor.js` — tabs.onUpdated listener |
| Warning policy | — | Added: warns for suspicious/high_risk verdicts with high/critical risk levels; likely_safe/low_concern quiet; inconclusive/failed = safety-unknown |
| Not verified against remote online backend | — | Explicitly stated |
| Manifest V3 | Line 132 (root .tex) | Confirmed — `manifest_version: 3` |

---

## H. Experimental Results and Research Limitations

| Issue | Location (original) | Correction |
|---|---|---|
| F1 result: 0.942431 ± 0.000583 | Line 199 (root .tex) | Preserved and verified against `reports/FINAL_RMIPR_COMPLETION_REPORT.md` |
| Confusion matrix: [[132431, 2419], [8788, 91732]] | Line 210 (root .tex) | Preserved; label ordering [0, 1] = [legitimate, phishing] explicitly explained |
| False positives: 2,419 among 134,850 legitimate | Line 210 (root .tex) | Preserved with correct label ordering explanation |
| False negatives: 8,788 among 100,520 phishing | Line 210 (root .tex) | Preserved with correct label ordering explanation |
| Experiment A NOT READY | Line 221 (root .tex) | Preserved and clarified with unresolved gates table |
| No fabricated ROC-AUC, latency, external validation | — | No such claims added; limitations explicitly stated |
| Results are in-dataset diagnostics only | — | Explicitly stated throughout |

---

## I. Title and Structure

| Issue | Location (original) | Correction |
|---|---|---|
| Title | Line 12 (root .tex) | Changed to "MimicTrace AI: An Evidence-Aware Multi-Stage Framework for Phishing Detection and Risk Assessment" to match the research focus |
| Figure count | 4 figures (root) | 5 figures (revised): 4 TikZ architecture diagrams + 1 frontend workflow placeholder |

---

## Files Not Modified

- `docs/ieee_paper/MimicTrace_AI_IEEE_Conference_Paper.tex` — original LaTeX source, unchanged
- `docs/ieee_paper/MimicTrace_AI_IEEE_Conference_Paper.pdf` — original downloaded PDF, unchanged
- `docs/ieee_paper/FIGURES/` — original PNG figures, unchanged
- All frontend, backend, extension, model, and dataset source files — unchanged
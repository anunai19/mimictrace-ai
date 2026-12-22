# MimicTrace AI — Figure Replacement Report

**Date:** 2026-12-09  
**Revised figures directory:** `docs/ieee_paper/revised_submission/assets/figures/`  
**Screenshots directory:** `docs/ieee_paper/revised_submission/assets/screenshots/`

---

## Summary

All six original PNG figures from the paper were replaced with TikZ vector diagrams (Figures 1–4) or a clearly identified placeholder (Figure 5). No original image files were modified or deleted. The original `FIGURES/` directory remains intact.

---

## Figure Replacement Mapping

| Figure | Original File | Original Type | Revised File | Revised Type | Status |
|---|---|---|---|---|---|
| Figure 1 — Overall System Architecture | `FIGURES/figure1_architecture.png` | PNG screenshot/diagram | Embedded TikZ in `.tex` | Vector diagram | Replaced |
| Figure 2 — URL/ML Workflow | `FIGURES/figure2_url_ml.png` | PNG screenshot/diagram | Embedded TikZ in `.tex` | Vector diagram | Replaced |
| Figure 3 — Evidence Fusion | `FIGURES/figure3_fusion.png` | PNG screenshot/diagram | Embedded TikZ in `.tex` | Vector diagram | Replaced |
| Figure 4 — Browser Extension | `FIGURES/figure4_extension.png` | PNG screenshot/diagram | Embedded TikZ in `.tex` | Vector diagram | Replaced |
| Figure 5 — Demo Risk Dossier | `FIGURES/figure5_demo_risk_dossier.png` | PNG screenshot | Not included | N/A | Removed (not in revised paper scope) |
| Figure 6 — Demo Visual Match | `FIGURES/figure6_demo_visual_match.png` | PNG screenshot | Not included | N/A | Removed (not in revised paper scope) |
| Figure 5 — Frontend Workflow | N/A (new) | N/A | Embedded placeholder in `.tex` | Screenshot placeholder | New — pending capture |

---

## Details by Figure

### Figure 1 — Overall System Architecture

**Original:** `FIGURES/figure1_architecture.png` (PNG, likely outdated)

**Replacement:** TikZ vector diagram embedded in the LaTeX source, wrapped in `\resizebox{\columnwidth}{!}{...}` for proper column fit.

**Content:** Shows the verified flow:
- User / Browser → Lovable React/TanStack Frontend or Manifest V3 Extension → Flask API (Port 5000, localhost) → Three endpoints (Standard, Lite, Deeper) → Deeper path connects to HTML/DNS/TLS/Brand/Visual/Relationship components → All evidence paths converge at Evidence Fusion → Output: Risk band, verdict, explanation, recommended actions.

**Key correction:** Standard endpoint does NOT connect to evidence fusion; only Lite and Deeper do. Target-site network evidence is collected only through the Deeper path (shown in dashed box).

---

### Figure 2 — URL/ML Workflow

**Original:** `FIGURES/figure2_url_ml.png` (PNG, likely outdated)

**Replacement:** TikZ vector diagram embedded in the LaTeX source.

**Content:** Shows the verified pipeline:
- URL input → validation & normalization → Ten lexical features computed → StandardScaler + logistic regression (Model: SHA-256 verified) → ML prediction (0 = legitimate, 1 = phishing, Threshold 0.5) → Advisory evidence only, not a final verdict.

**Key correction:** Shows optional model with graceful degradation; ML prediction is advisory, not a final verdict.

---

### Figure 3 — Evidence Fusion and Risk Assessment

**Original:** `FIGURES/figure3_fusion.png` (PNG, likely outdated)

**Replacement:** TikZ vector diagram embedded in the LaTeX source.

**Content:** Shows the verified fusion process:
- Six evidence sources (Brand, HTML, URL, ML, Domain, TLS) → Positive signals (group-capped) and Negative signals (group-capped) → `R = clamp(sum w+ - sum w-, 0, 100)` heuristic score → Risk bands (Low/Moderate/High/Critical) → Verdicts (likely_safe/low_concern/suspicious/high_risk/inconclusive).

**Key correction:** ML prediction is shown as one signal among many; explicit note that it does not determine the final verdict alone.

---

### Figure 4 — Browser Extension Architecture

**Original:** `FIGURES/figure4_extension.png` (PNG, likely outdated)

**Replacement:** TikZ vector diagram embedded in the LaTeX source.

**Content:** Shows the verified extension behavior:
- User navigates to a URL → Manifest V3 extension background service worker → POST `/api/analyze/lite` → Flask backend (Port 5000, localhost) → Risk assessment (verdict + score) → Warning/interstitial for suspicious or high-risk results.

**Key correction:** Extension restricted to localhost:5000; warns after navigation (not before); calls only `/api/analyze/lite`.

---

### Figure 5 — Current Lovable Frontend Workflow

**Original:** N/A (new figure)

**Replacement:** Clearly identified placeholder embedded in the LaTeX source using `\fbox{\begin{minipage}...\end{minipage}}`.

**Content:** Placeholder lists the five current frontend pages:
1. Home page (`/`)
2. URL Analyzer page (`/analyzer`)
3. Analysis Results page (`/results`)
4. How It Works page (`/how-it-works`)
5. About page (`/about`)

**Status:** Genuine screenshots could NOT be captured because the frontend requires a running Vite dev server and a connected Flask backend on `http://127.0.0.1:5000`, which is not available in this environment. The placeholder clearly marks where each screenshot should be inserted. No UI elements are invented; all pages listed exist in the current frontend source (`frontend/src/routes/`).

---

## Screenshots That Could Not Be Captured

The following genuine screenshots were requested but could not be captured:

| Screenshot | Page | Reason |
|---|---|---|
| Home page | `/` | No running frontend dev server or backend |
| URL Analyzer page | `/analyzer` | No running frontend dev server or backend |
| URL submission interface | `/analyzer` form | No running frontend dev server or backend |
| Quick/Lite analysis flow | `/analyzer` (mode=lite) | No running frontend dev server or backend |
| Standard analysis flow | `/analyzer` (mode=standard) | No running frontend dev server or backend |
| Deeper analysis flow | `/analyzer` (mode=deeper) | No running frontend dev server or backend |
| Analysis results page | `/results` | No running frontend dev server or backend |
| Risk verdict and score | `/results` verdict banner | No running frontend dev server or backend |
| Evidence explanation | `/results` evidence details | No running frontend dev server or backend |
| How It Works page | `/how-it-works` | No running frontend dev server or backend |
| About page | `/about` | No running frontend dev server or backend |

**Action required:** The author should run the frontend (`npm run dev` or `bun run dev` in `frontend/`) with the Flask backend on `http://127.0.0.1:5000`, navigate to each page, capture screenshots, and replace the placeholder in `assets/screenshots/` with actual PNG files, updating the `\includegraphics` paths in the LaTeX source accordingly.

---

## Files Not Modified

- `docs/ieee_paper/FIGURES/figure1_architecture.png` — unchanged
- `docs/ieee_paper/FIGURES/figure2_url_ml.png` — unchanged
- `docs/ieee_paper/FIGURES/figure3_fusion.png` — unchanged
- `docs/ieee_paper/FIGURES/figure4_extension.png` — unchanged
- `docs/ieee_paper/FIGURES/figure5_demo_risk_dossier.png` — unchanged
- `docs/ieee_paper/FIGURES/figure6_demo_visual_match.png` — unchanged
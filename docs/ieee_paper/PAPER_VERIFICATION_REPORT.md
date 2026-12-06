# PAPER_VERIFICATION_REPORT.md (historical six-figure package; non-canonical)

**Canonical package recommendation:** `docs/ieee_paper/MimicTrace_AI_IEEE_Draft_Final.tex`. This report remains historical verification for a separate six-figure `overleaf` package; its results are not claims about the canonical draft.

**Document:** MimicTrace AI: AI-Based System for Website Impersonation and Phishing Detection
**Report date:** 2026-12-03
**Scope:** historical verification record for a separate six-figure IEEE conference paper and its editable Overleaf package; not verification of the recommended canonical draft.
**Repository:** `<repository-root>`

This historical report supersedes the earlier 2026-11-29 verification note that described the now-historical four-figure DOCX/PDF draft within that separate package. That draft is not the latest paper and must not be presented as such. The historical source is the six-figure LaTeX project described below.

---

## 1. Historical verified deliverables

| Artifact | Path | Status |
|---|---|---|
| Authoritative LaTeX source | `docs/ieee_paper/overleaf/main.tex` | Current, edited 2026-12-03 |
| Compiled PDF | `docs/ieee_paper/overleaf/main.pdf` | Current, 6 pages |
| Standalone editable project | `docs/ieee_paper/overleaf_final/` | Current, complete |
| Editable Overleaf ZIP | `docs/ieee_paper/final_output/MimicTrace_AI_IEEE_Overleaf_Editable.zip` | Current, dependency-checked |
| Dated six-figure archive | `docs/ieee_paper/final_output/MimicTrace_AI_IEEE_Conference_Paper_6fig_2026-12-03.pdf` | Current |
| Original six-figure archive | `docs/ieee_paper/final_output/MimicTrace_AI_IEEE_Conference_Paper_6fig_2026-12-02.pdf` | Preserved unchanged |
| Earlier four-figure DOCX/PDF | `docs/ieee_paper/MimicTrace_AI_IEEE_Conference_Paper.*` | Historical, superseded |

The older four-figure files were not modified and are not the latest paper.

---

## 2. Source and dependency inspection

- Document class: `\documentclass[conference]{IEEEtran}`.
- Packages: `amsmath`, `array`, `graphicx`, `seqsplit`, `url`. All are standard and available in Overleaf.
- No local `.sty` or `.cls` file is required; Overleaf supplies `IEEEtran`.
- Figures: six PNG files in `FIGURES/`, all referenced with relative paths.
- Bibliography: embedded `thebibliography` block with 19 entries. No `.bib` file is used.
- No figure or bibliography path points outside the project directory.

Figure files:

1. `FIGURES/figure1_architecture.png`
2. `FIGURES/figure2_url_ml.png`
3. `FIGURES/figure3_fusion.png`
4. `FIGURES/figure4_extension.png`
5. `FIGURES/figure5_demo_risk_dossier.png`
6. `FIGURES/figure6_demo_visual_match.png`

---

## 3. Author and affiliation

- Author name: **Anunai Singh Suman**.
- Department: **Department of Information Science and Engineering**.
- Institution: **Dayananda Sagar Academy of Technology and Management**.
- Location: **Bengaluru, Karnataka, India**.
- Author email: **not supplied**. `main.tex` retains `% TODO(author): insert contact e-mail address before submission.` No address was invented. This must be confirmed before a non-anonymous submission.
- Author photograph: not included. No requirement is assumed; the target venue's rules must be checked.

The affiliation text is present in the source as supplied for this project. The author should confirm it against the current institutional record before submission.

---

## 4. Formatting and compilation

- Compiler: MiKTeX 25.12, pdfTeX 4.23 (`pdflatex`), run twice.
- Page size: US Letter, 612 x 792 pt.
- Pages: **6**.
- Figures: **6** referenced; all six files present and rendered.
- Bibliography entries: **19**; all 19 cited, with no missing or uncited entries.
- Undefined references or citations: **0**.
- Overfull hboxes: **0**.
- Underfull hboxes: **26** (cosmetic; mostly long URLs and `\texttt` tokens).
- LaTeX warnings: **0**.
- Compilation succeeded both in the authoritative `overleaf/` directory and in a fresh extraction of the ZIP.

The paper preserves the existing IEEE conference structure, title/author block, abstract, keywords, sections, tables, equations, figures, citations, and cross-references. It does **not** claim to use an official conference template, because the target venue and its requirements have not been verified.

---

## 5. Manual browser-evidence reconciliation

Three evidence sets are kept separate:

1. **2026-11-29 owner screenshot checks (five items):** toolbar popup and `Status: Ready.`, actual Windows notification, red `!` badge, long-URL interstitial layout, and HTML-like query rendered as literal text without visible markup or overflow. Script non-execution remains automated evidence only.
2. **2026-11-29 automated real-Edge harness:** Microsoft Edge `158.0.4370.33`, using a controlled local mock. This is automated evidence, not human confirmation.
3. **2026-12-03 owner manual checks (four items):** rapid-redirect handling, browser-internal URL exclusions, two-tab isolation, and invalid backend-origin validation. All four passed. The browser version for these four checks was **not recorded**, so they are not attributed to Edge `158.0.4370.33`.

What the 2026-12-03 checks recorded:

- Rapid redirect: final `/r3` page displayed, exactly one backend POST for the final URL, no stale warning or notification.
- Exclusions: no backend POSTs for `edge://settings/`, `edge://extensions/`, `about:blank`, or the extension options page.
- Two-tab isolation: each tab displayed its own warning; proceeding in one tab did not clear or alter the other.
- Invalid origins: all 12 invalid values rejected; restored `http://127.0.0.1:5000`, 2500 ms, automatic checks ON, warnings ON.

These results do **not** establish general browser coverage. Failed and inconclusive-result handling, the remaining unchecked manual test-plan items, and broader browser regression coverage remain unverified.

---

## 6. Verified technical claims

| Claim in paper | Verification source | Status |
|---|---|---|
| Research/demonstration scope, not production | `README.md`; `docs/architecture.md` | Verified |
| Flask backend with standard, lite, and deeper APIs | `app/routes.py` | Verified |
| Lite mode uses URL features, optional prediction, and local brand evidence only | `app/routes.py` | Verified |
| Deeper mode collects HTML, DNS, domain, TLS, brand, visual, and relationship evidence | `app/routes.py` and supporting modules | Verified |
| Ten-feature URL schema and root-slash correction | `detection/url_analyzer.py`; Stage 2.5 report | Verified as documented |
| Five domain-grouped folds and no URL/domain overlap | Stage 2.6 report | Verified as report claim; not re-run |
| Corrected F1 `0.942431 +/- 0.000583` | Stage 2.6 report | Verified as documented result; not re-run |
| Original-semantics F1 `0.991003 +/- 0.000711` | Stage 2.6 report | Verified as documented result; interpreted as artifact-driven |
| Static HTML analysis and bounded HTTPS retrieval | `detection/html_analyzer.py`; `detection/html_fetcher.py`; `detection/destination_safety.py` | Verified |
| DNS, domain, and TLS evidence with timeouts and allowlisting | `intelligence/*.py` | Verified |
| Five-brand local catalog and heuristic brand analysis | `detection/brand_analyzer.py` | Verified |
| Calibrated own-brand visual catalog with three generated variants | `detection/reference_catalog/manifest.json`; `docs/CURRENT_STATUS.md` | Verified |
| Heuristic risk score is not a probability | `detection/evidence_fusion.py` | Verified |
| Risk bands 0-24, 25-49, 50-74, 75-100 | `detection/evidence_fusion.py` | Verified |
| Extension restricted to local backend and calls lite API | extension files | Verified |
| Extension warns after navigation, not before | extension navigation logic | Verified |
| Five 2026-11-29 human screenshot checks; four 2026-12-03 manual scenarios passed | this report §5; `extension/tests/manual-checklist.md` | Verified as recorded observations |
| Experiment A is NOT READY | Stage 2.10-2.15 documents | Verified |

---

## 7. Results explicitly unavailable or pending

The paper does **not** include:

- Experiment A results;
- a numeric `δ_F1`;
- an approved false-positive budget;
- an approved fold-consistency rule;
- supervisor or management approval;
- preregistration;
- an independent or rights-cleared external evaluation;
- real-world validation;
- calibrated probabilities;
- validated third-party brand-recognition performance;
- production deployment metrics.

The previously suggested 4/5-fold and 10% false-positive guidance remains withdrawn and is not an approval.

---

## 8. References

The 19 embedded references include peer-reviewed phishing and visual-impersonation work, the UCI PhiUSIIL dataset record, and documentation for the libraries used by the prototype. All 19 entries are cited. No citation was fabricated for this update, and no new reference was added.

---

## 9. Quality-assurance checks performed

- Confirmed the edited source compiles with pdfLaTeX.
- Compiled twice and confirmed zero undefined references or citations.
- Confirmed zero overfull hboxes and recorded 26 cosmetic underfull hboxes.
- Confirmed all six figure paths exist and render.
- Confirmed all 19 bibliography entries are cited.
- Confirmed page count is 6 and page size is US Letter.
- Confirmed the updated browser-QA and future-work text appears in the compiled PDF.
- Confirmed the original 2026-12-02 six-figure PDF is unchanged.
- Confirmed the ZIP extracts with `main.tex` at the root and all dependencies present.
- Confirmed the extracted ZIP compiles independently.
- Confirmed the author-email TODO remains in the source.
- Confirmed no experiment result, metric, model artefact, dataset, or research decision was changed.

---

## 10. Remaining requirements before submission

The paper is **not submission-ready** until the following are confirmed:

1. Insert and confirm the author's contact email in `main.tex`.
2. Confirm the target conference, page limit, anonymity policy, reference style, and deadline.
3. Confirm whether the venue requires an author photograph; do not add one speculatively.
4. Confirm the author's current affiliation details.
5. Confirm the canonical domain `mimictrace.ai`.
6. Resolve the Experiment A governance gates with the supervisor.
7. Obtain rights-cleared external validation before any real-world effectiveness claim.
8. Confirm whether the venue requires LaTeX source or a specific template.

---

## 11. Final integrity statement

This is an honest IEEE-style conference-paper draft based on implemented features and documented evidence. It does not claim production readiness, external validation, completed Experiment A results, universal brand recognition, or fabricated performance improvements. The authoritative research state remains:

> **Experiment A: NOT READY.**

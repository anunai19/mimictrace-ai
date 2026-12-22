# MimicTrace AI — Overleaf Editable Package

## Project description

This is the complete, editable IEEE conference-paper source for **MimicTrace AI: AI-Based System for Website Impersonation and Phishing Detection**. It accompanies an academic research and demonstration prototype. MimicTrace AI combines URL analysis, an optional local machine-learning model, static HTML inspection, DNS and domain intelligence, TLS assessment, brand and visual evidence, and heuristic evidence fusion. It is **not** a production security product and has **not** been externally validated.

## Main source file

- `main.tex` — the complete paper source. It is at the root of this project.

## Figures

All six figures are in `FIGURES/` and are referenced with relative paths:

1. `FIGURES/figure1_architecture.png`
2. `FIGURES/figure2_url_ml.png`
3. `FIGURES/figure3_fusion.png`
4. `FIGURES/figure4_extension.png`
5. `FIGURES/figure5_demo_risk_dossier.png`
6. `FIGURES/figure6_demo_visual_match.png`

Do not rename a figure unless you also update its `\includegraphics` path in `main.tex`.

## Bibliography

No `.bib` file is required. The 19 references are embedded directly in `main.tex` using `\begin{thebibliography}{19}`. Edit or add entries in that block. Keep the citation keys consistent with the `\cite{...}` commands.

## Compiler requirement

- Use **pdfLaTeX**.
- The document class is `\documentclass[conference]{IEEEtran}`.
- Overleaf provides the `IEEEtran` class and the standard packages used here (`amsmath`, `array`, `graphicx`, `seqsplit`, `url`). No custom local `.sty` file is required.
- Compile at least twice so that references and citations resolve.

## How to upload the ZIP into Overleaf

1. Open Overleaf.
2. Select **New Project**.
3. Select **Upload Project**.
4. Upload `MimicTrace_AI_IEEE_Overleaf_Editable.zip`.
5. Open `main.tex` from the project file list.
6. Confirm the compiler is set to **pdfLaTeX**.
7. Select **Recompile**.

The ZIP is structured so that `main.tex`, `FIGURES/`, `README_OVERLEAF.md`, and `main.pdf` are at the project root.

## How to edit the paper

- **Title:** edit the `\title{...}` command near the top of `main.tex`.
- **Author and affiliation:** edit the `\author{...}` block. The current author is Anunai Singh Suman, Department of Information Science and Engineering, Dayananda Sagar Academy of Technology and Management, Bengaluru, Karnataka, India.
- **Author email:** the source deliberately contains `% TODO(author): insert contact e-mail address before submission.` Do **not** submit non-anonymously until the author supplies and confirms a real address. No address has been invented.
- **Abstract and keywords:** edit the `abstract` environment and the `IEEEkeywords` environment.
- **Sections:** edit the `\section{...}` and `\subsection{...}` blocks in place.
- **Figures:** replace a PNG in `FIGURES/` while keeping its filename, or update the matching `\includegraphics{...}` path and caption.
- **Tables:** edit the `table` environments and their `tabular` rows. Keep the existing column widths if you want to preserve the current layout.
- **Equations:** edit the `equation` environments directly. The score and F1 equations are not numbered by hand.
- **References:** edit the `thebibliography` block. Keep every entry cited and every citation defined.
- **Cross-references:** use `\label{...}` and `\ref{...}` as already done for figures and tables.

## How to compile

In Overleaf, select **Recompile** with pdfLaTeX. For a local command-line build:

```powershell
pdflatex -interaction=nonstopmode -halt-on-error -file-line-error main.tex
pdflatex -interaction=nonstopmode -halt-on-error -file-line-error main.tex
```

The compiled `main.pdf` is included as a reference copy.

## Information still requiring author confirmation

- **Author contact email:** not present; the source contains a TODO placeholder.
- **Conference and venue requirements:** no target conference, page limit, anonymity policy, reference style, or deadline has been verified. Do not describe the paper as using an official conference template until the venue's requirements are confirmed.
- **Author photograph:** not included. Do not assume one is required; check the target venue's rules.
- **Canonical domain:** the visual catalog uses `mimictrace.ai`. Confirm that this is the author's real domain before relying on it publicly.
- **Affiliation details:** the department, institution, city, and country currently in the paper were supplied for this project. Confirm them against the author's current institutional record before submission.

## Research limitations and governance status

- No external, temporal, or live validation has been performed.
- The 0–100 fusion score is heuristic signal strength, not a probability.
- The visual catalog covers only the MimicTrace AI own-brand mark and three generated variants; it is not a third-party brand-recognition system.
- Text brand matching covers five well-known brands and an incomplete confusable map.
- The browser extension warns after navigation; it does not block the initial request.
- Manual Edge checks on 2026-12-03 passed four selected scenarios: rapid-redirect handling, browser-internal URL exclusions, two-tab isolation, and invalid-origin rejection. The browser version for those four checks was **not recorded**. They are separate from the 2026-11-29 owner screenshot checks and from the automated Edge `158.0.4370.33` harness.
- Broader browser coverage, failed and inconclusive-result handling, and the remaining unchecked manual test-plan items are still unverified.
- The project is not production ready. Deployment decisions remain outstanding.
- **Experiment A remains `NOT READY`.** No numeric `δ_F1`, false-positive budget, fold-consistency rule, supervisor approval, or preregistration has been approved. Do not present Experiment A as complete.

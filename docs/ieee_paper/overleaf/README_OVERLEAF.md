# Overleaf package

This folder is ready to upload to Overleaf.

## Files

- `main.tex` — complete IEEE conference paper source.
- `FIGURES/` — all six figures used by `main.tex`.
- `README_OVERLEAF.md` — this note.

## How to use

1. In Overleaf, choose **New Project → Upload Project**.
2. Upload this folder as a ZIP, or create a blank project and upload `main.tex` plus the `FIGURES/` folder.
3. Compile with **pdfLaTeX**. The `IEEEtran` class is available in Overleaf.
4. The author name and affiliation are already filled in `main.tex`. Update them only if needed.

No `.bib` file is required: the references are embedded in `main.tex` using `thebibliography`.

## Reference audit

Citations were reconciled with the completed working copy:

- Dataset attribution follows `README.md` and the UCI dataset record, including the DOI.
- Library citations correspond to imports and pinned dependencies in `requirements.txt`.
- The stale references to Beautiful Soup, NetworkX, PhishTank, and OpenPhish were removed because those packages/feeds are not used by this working copy.
- The stale claim that the visual catalog is empty/uncalibrated was corrected: the shipped catalog is asset-backed, locally calibrated, and covers only the MimicTrace AI own-brand mark.
- The stale model-hash claim was corrected to the pinned production hash recorded in `docs/CURRENT_STATUS.md`.

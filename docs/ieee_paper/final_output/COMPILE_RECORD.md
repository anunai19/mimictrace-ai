# Compile record — six-figure IEEE paper (historical, non-canonical)

This record preserves a historical compilation; it is not part of the recommended canonical `MimicTrace_AI_IEEE_Draft_Final.tex` package. Paths below describe the historical source layout at compilation time and are not required for the canonical source.

- Date: 2026-12-03
- Source: `docs/ieee_paper/overleaf/main.tex`
- Source SHA-256: `A61DCBA8BFC046DD8591B94F4676BE1A348B66D2622A4DEA385ACA55B9389D19`
- Backup of prior source: `docs/ieee_paper/overleaf/main.tex.bak-20261203-071351`

## Toolchain

- MiKTeX 25.12, pdfTeX 4.23 (`pdflatex`)
- Command (run twice from `docs/ieee_paper/overleaf`):

```powershell
pdflatex -interaction=nonstopmode -halt-on-error -file-line-error main.tex
```

## Result

- Output: `docs/ieee_paper/overleaf/main.pdf`
- PDF SHA-256: `8E2B9BEFBC458C5B526CFB6C94BFA13702839E31742D19C8617C8BFD2B294EC6`
- Pages: 6
- Figures included: 6
- References: 19 (all cited)
- Undefined references/citations: 0
- Overfull hbox: 0
- LaTeX warnings: 0
- Underfull hbox: 26 (cosmetic; mostly long URLs in the bibliography and long `\texttt` tokens)

The same PDF is stored at:

- `docs/ieee_paper/overleaf_final/main.pdf`
- `docs/ieee_paper/final_output/MimicTrace_AI_IEEE_Conference_Paper_6fig_2026-12-03.pdf`

## Previous compile record

The 2026-12-02 build used source SHA-256
`F590C2343A5805F42505F23590EC3B1FDC3476758C4060DD86C4DF3319843C8E`
and produced PDF SHA-256
`A58C69C7E8284DB059D14EE2C0474DD1EF04359A9AFED65E70C8C0B27A5F0F1A`.
That original six-figure PDF remains preserved unchanged at
`docs/ieee_paper/final_output/MimicTrace_AI_IEEE_Conference_Paper_6fig_2026-12-02.pdf`.

## Unchanged research artifacts

- Model SHA-256: `F498A0D2144F27A31F5F7CD8D91BD912B60ABE1A2950169C80C0975A25434371`
- Dataset archive SHA-256: `0A639FD03AEA6308C5B1C10C92AA23C2CE1505447A9137271865CD0BADC9A59A`

## Notes

- This historical record does not provide staged historical source/backup files; those paths must not be required for the canonical package.
- The older four-figure `MimicTrace_AI_IEEE_Conference_Paper.pdf` and `.docx` in `docs/ieee_paper/` were not modified and are not the latest paper.
- The editable Overleaf package is `docs/ieee_paper/final_output/MimicTrace_AI_IEEE_Overleaf_Editable.zip`.

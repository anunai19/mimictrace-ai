# Visual reference catalog

## Current shipped state: MimicTrace AI own-brand catalog

The shipped `manifest.json` is an **asset-backed, calibrated catalog** for a
single brand:

- brand: `MimicTrace AI`
- canonical domain: `mimictrace.ai` by default — confirm or change this
- `"mode": "asset_backed"`
- `"calibration_status": "calibrated"`
- `"calibration.method": "local_own_brand_calibration"`
- 3 original generated mark variants under `assets/mimictrace_ai/`

The assets are generated from simple geometric shapes and do not copy any
third-party logo. They cover only the project owner's own brand. Visual
similarity remains structural evidence only; it does not establish
impersonation, authorization, or malicious intent.

Regenerate the catalog with:

```powershell
python tools/rebuild_brand_visual_catalog.py --domain mimictrace.ai
```

Use `--domain your.real.domain` if that is your actual canonical domain.

## Calibration

| Setting | Value |
|---|---|
| `phash_max_distance` | 12 |
| `dhash_max_distance` | 6 |
| `combined_max_distance` | 14 |
| `min_margin` | 1 |

These values were derived only from the generated mark set:

- same-brand variant combined distance: at most **10**
- blank/solid/colour-shape negative combined distance: at least **49**
- smallest same-brand distinct margin: **1**

A wordmark asset was generated during exploration but excluded from the
catalog. Its structure was as different from the mark as the negative samples,
so including it would have required thresholds that could accept unrelated
images. If you later add a real wordmark, calibrate it separately against a
dedicated negative set.

## Adding or replacing assets

Do not fetch third-party logos at runtime. To add your own approved assets:

```powershell
python tools/build_visual_catalog.py `
  --brand "MimicTrace AI" --domain mimictrace.ai `
  --asset C:\approved\mark.png `
  --asset C:\approved\wordmark.png `
  --description "Approved MimicTrace AI visual reference catalog." `
  --calibration-method local_own_brand_calibration `
  --phash-max 12 --dhash-max 6 --combined-max 14 --min-margin 1 `
  --force
```

Repeat `--brand` and `--domain` with each `--asset`. The builder:

1. copies assets under `detection/reference_catalog/assets/`;
2. computes SHA-256 and deterministic 64-bit pHash/dHash values;
3. writes an `asset_backed`, `calibrated` manifest.

The loader re-verifies each copied asset's SHA-256 and recomputes its
perceptual hashes before accepting the catalog. Any mismatch makes the whole
catalog unavailable.

To return to the original inactive state, write an empty manifest with
`"brands": {}` and `"calibration_status": "uncalibrated"`. In that state the
visual analyzer reports `status="unavailable"`, reason `empty_catalog`, no
`match_result`, and no risk-signal contribution.

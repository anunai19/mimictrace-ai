# Vendored frontend assets

These files were downloaded once into the working copy so the running app does
not depend on third-party CDNs.

| File | Source | Notes |
|---|---|---|
| `tailwindcdn.js` | `https://cdn.tailwindcss.com` | Tailwind browser JIT bundle. Pin/replace with a compiled build for production. |
| `three.r125.min.js` | `https://ajax.googleapis.com/ajax/libs/threejs/r125/three.min.js` | Three.js r125. |
| `fonts.css` + `fonts/*.woff2` | Google Fonts CSS API (Inter, Space Grotesk, JetBrains Mono) | Fonts are distributed under their respective open font licences. |
| `material-symbols.css` + `fonts/*.woff2` | Google Fonts CSS API (Material Symbols Outlined) | Icon font. |

No runtime network request is required for these assets. Review upstream
licences before redistributing them.

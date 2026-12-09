# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS

## Existing Flask integration

The UI uses the verified `/health`, `/api/analyze`, `/api/analyze/lite`, and
`/api/analyze/deeper` contracts. No Flask detection code is included or modified.
Quick is the default and uses local-only signals. Standard returns features and
an optional model estimate, **not an overall verdict**. Deeper displays returned
source records and accepts one optional PNG/JPEG `logo_crop` up to 5 MB.

### Local development (frontend and backend on the same computer)

1. Run your existing backend using its own `python run.py`, keeping its default
   `127.0.0.1:5000` binding. Do not expose or tunnel the development server.
2. Copy `.env.example` to `.env.local`. **LOCAL** mode uses
   `VITE_MIMICTRACE_MODE=local` and
   `VITE_LOCAL_API_BASE_URL=http://127.0.0.1:5000`. Set
   `MIMICTRACE_DEV_PROXY_TARGET` only if the local Flask host/port differs.
3. Run the frontend. Open `/analyzer`, retry the connection, check the visible
   **LOCAL / ONLINE** environment and API base, and submit a controlled URL such
   as `https://example.com` in each mode. Backend offline, checking, connected,
   configuration, timeout, invalid response, and analysis errors are shown
   honestly; there is no mock fallback.

The Vite `/api` + `/health` proxy is **development-only**. LOCAL mode uses
direct Flask CORS for `http://127.0.0.1:5000`; known local Vite origins are
allowed, or set backend `MIMICTRACE_CORS_ORIGINS`. The proxy reaches only a
backend on the computer running Vite, not a backend on a different computer.
Hosted preview cannot access your Windows loopback service. **ONLINE** mode
requires `VITE_MIMICTRACE_MODE=online` and a separate
`VITE_ONLINE_API_BASE_URL=https://<public-api-origin>`, with exact HTTPS backend
`MIMICTRACE_CORS_ORIGINS`, or a hardened same-origin reverse proxy. Nothing
here publishes or disconnects Lovable. Legacy `VITE_BACKEND_URL` is an alias;
local proxy settings do not apply to hosted production. See
`../docs/ONLINE_DEPLOYMENT.md`.

Only the latest result lives in React memory; reload clears it. No URL/result
is stored in browser storage. Requests omit credentials and referrers and use
no-store. Health requires exactly `status: "ok"`; standard/quick time out after
20 seconds, deeper after 60 seconds, and health after 10 seconds. API errors,
invalid envelopes, and timeouts never produce a result or a safe verdict.

Contract verification uses controlled fixtures in `src/test/fixtures` and
`src/test/mimic-api.test.ts`. These are test inputs, never app fallback data.
Unit tests verify transport and rendering; live verification additionally
requires the real Flask backend, verified model artifact, and analysis runtime.
No result is shown unless it was returned by that backend.

### Integration handoff report

- **Existing files changed:** `.env.example`, `vite.config.ts`,
  `src/lib/mimic/api.ts`, `src/routes/analyzer.tsx`, `src/routes/results.tsx`,
  `src/routes/how-it-works.tsx`, `src/test/mimic-api.test.ts`, `README.md`,
  `AGENTS.md`, and `roadmap.md`.
- **New file:** `src/test/fixtures/mimic-responses.ts` (test-only contract fixtures).
- **Endpoints wired:** `GET /health`; `POST /api/analyze`, `/api/analyze/lite`,
  `/api/analyze/deeper`, including optional deeper multipart logo upload.
- **Automated tests:** 46 passed across API contract and app routing tests.
  Coverage includes all modes and five backend verdicts, URL validation,
  unavailable model, missing/invalid responses, contradictory assessment states,
  HTTP 400/413/429/500/503, offline retry, invalid JSON, timeout cancellation,
  exact request fields and logo size/type/multipart handling.
- **Browser checks:** actual offline state; controlled network fixtures for all
  three modes; displayed Standard no-verdict and Quick/Deeper inconclusive
  results; 503 followed by explicit retry; cleared results after reload;
  all five pages' metadata; 1152px desktop and 390px mobile without horizontal
  overflow or browser runtime errors. Fixture checks are not live Flask scans.
- **Not verified:** real Flask responses, model execution, local reverse-proxy
  round trips against the owner's running backend, real target-site lookups,
  actual backend logo-image processing, and hosted/production operation.
  The owner will verify locally; no public backend URL was invented.
- **Preserved:** homepage, shared layout, navigation, typography, green theme,
  animation, sections, and Flask/model/detection files. Only contract-related
  controls and evidence content were added to the existing analyzer/results.

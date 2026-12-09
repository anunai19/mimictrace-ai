<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Frontend architecture

- Keep Flask requests in `src/lib/mimic/api.ts`; select **LOCAL** or **ONLINE** with `VITE_MIMICTRACE_MODE`. LOCAL uses `VITE_LOCAL_API_BASE_URL=http://127.0.0.1:5000`; ONLINE uses a separate HTTPS `VITE_ONLINE_API_BASE_URL`. Legacy `VITE_BACKEND_URL` is an alias. `VITE_*` values are public, never secrets; the frontend remains independent of detector internals.
- LOCAL/ONLINE both use the verified Flask `/health`, `/api/analyze`, `/api/analyze/lite`, and `/api/analyze/deeper` contracts; no mock fallback or silent mode switch. Vite `/api` + `/health` proxying is development-only; hosted production needs exact backend CORS (`MIMICTRACE_CORS_ORIGINS`) or a hardened same-origin reverse proxy.
- Validate mode-specific Flask success envelopes centrally; preserve nested assessment data and keep feature-only model estimates separate from overall verdicts to avoid deriving security decisions in the frontend.
- Store the latest returned analysis in a session-only React context; never persist sensitive scanned URLs or invent fallback results.
- Put shared navigation and result context around the root Outlet and use separate leaf routes for all five content pages; this keeps navigation and metadata consistent.
- Draw the decorative cybersecurity network with a browser canvas using CSS tokens and reduced-motion support; it must never imply a real scan.

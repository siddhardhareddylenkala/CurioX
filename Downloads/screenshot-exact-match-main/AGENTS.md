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

## CurioX architecture

- Keep the TanStack route structure; `/app` owns the student workspace layout and child routes render through `Outlet`, so future features share one shell.
- Keep the Phase 0 entry at `/` as the workspace preview until the public website phase; do not expose unbuilt features as functioning routes.
- Place independent experiences under `src/features`, shell/shared components under `src/components`, and module metadata under `src/config`, so UI and navigation remain reusable.
- Define visual roles and responsive layout styles centrally in `src/styles.css`; use existing UI primitives and semantic variants so the product stays cohesive.
- Keep domain contracts in `src/types`, service adapters in `src/services`, and demonstration data in `src/data`; disconnected services return explicit unavailable results rather than simulated success.
- Do not treat the public Phase 0 shell as authenticated access; add real server-enforced authentication and role checks in the integration phase before exposing private data.

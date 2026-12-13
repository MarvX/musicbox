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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## NAVA architecture

- Keep mock catalog and playlist types in `src/data/music.ts` so a future native data layer can replace them without rewriting screens.
- Keep shared playback and collection behavior in `src/context/MusicContext.tsx`; screens should remain presentational and browser-local.
- Keep audio blobs and cached artwork/lyrics in IndexedDB; collection metadata and preferences remain browser-local so imports require no cloud or account.
- Resolve all track IDs through MusicContext; missing imported IDs must never fall back to demo tracks.
- Use one shared Web Audio graph and DOM-only visualizer frames to avoid duplicate sources and per-frame React renders.
- Keep Cloud Sync adapters dormant until separate approval; document browser and native limitations truthfully in NAVA_IMPLEMENTATION.md.
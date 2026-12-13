# NAVA real-player upgrade

## Source of truth: verified comparison

**MarvX/musicbox, main is the production authority**, not this Lovable checkout. I inspected main directly using Ehsan's GitHub API: `b2697113d5f0bf8b7a0c696d19f97d88f5f721fa`, 11 December 2026, 19:52:56 UTC, “Set correct MIME types for extracted audio”. Recheck main before implementation to preserve newer commits.

Lovable is the older `4fd1664` prototype on `edit/ast-FKQUZRFD`. GitHub API access works; Git sync status is unverified because I cannot inspect its UI. Confirm Project settings → Git targets MarvX/musicbox/main before integration. No force-push, branch switch or history replacement.

Tree/content comparison: five substantive differences (ImportDialog, MusicContext, music, library, Brand), GitHub-only audio-library.ts and local-only favicon.png. Other 109 shared files differ only by trailing newline; dependencies match.

| Feature | Lovable | Inspected main |
| --- | --- | --- |
| Import/playback | Simulated | Real stored/deflate ZIP extraction, MIME mapping, IndexedDB blobs, duration probing, HTMLAudioElement/timeupdate/seek/ended for imports |
| Collections | Mock catalog | importedTracks/allTracks, ZIP playlists; metadata/playlists in localStorage, audio in IndexedDB |
| Dedupe/folders | Heuristics/UI only | Filename + size/random IDs; one playlist per archive, nested entry paths discarded |
| Lyrics/volume/art/PWA | Prototype | No LRCLIB relay, actual volume UI, tag-art/upload, analyser, manifest or service worker found |
| Shared consumers | Mock-only | Library includes imports; Home/Search/playlist list/detail/Queue still resolve mock tracks and can substitute the first demo track |
| Assets/docs | Relative URLs/favicon | Old preview hostname prepended to logo/catalog; referenced favicon absent; prototype/native-only notes stale |

Source inspection only: no app edits, tests/build or device/PWA verification.

## Ordered implementation

### 1. Reconcile without regression
Adopt rechecked main after approval; preserve ZIP/MIME/IndexedDB/imported playback/playlist features and platform-managed files. Add baseline import/reload/playback/ZIP-playlist tests first. Fix all mock-only consumers using one resolver returning missing-track states, never another song. Separate demos from production audio/lyrics. Preserve emerald minimalist styling/official logo; repair asset URLs/favicon and stale architecture notes.

### 2. Normalize local storage and harden imports
Version `nava-audio-library` non-destructively: audio blobs keyed by SHA-256; track metadata with unique hash index; playlists containing ordered track IDs; artwork, settings and lyrics cache. Never store audio in localStorage.

Resumable legacy migration: hash, map references, commit/verify, then remove superseded records; recover interrupted/quota/missing-blob cases. Bounded chunked worker hashing and atomic arbitration dedupe bytes, not names. Same names/different bytes remain distinct. Playlist/membership deletion never deletes shared audio.

Preserve ZIP/MIME, relative paths/folder grouping, root archive fallback and deterministic order; duplicates still join new playlists. Bound offsets/CRC/count/total expansion/ratio; reject traversal/encryption/unsupported ZIP64/methods/corruption. Sequential worker extraction, recoverable cancellation/no orphan blobs, indexed metadata-only queries and blocked-upgrade/abort handling.

### 3. Actual playback and accessible volume
One long-lived HTMLAudioElement/controller exposes event-driven state via MusicContext. Cancel stale loads/play promises; repeat changes cannot reload audio. Measured seek bounds; honest missing/unsupported/autoplay/buffering states. Next/previous/end/shuffle/repeat use imported context; closing Now Playing keeps audio.

Labelled volume/mute, persisted preferred/last usable level and separate mute state. Actual element volume or shared GainNode where mobile ignores it; verify iOS. Keyboard arrows/Home/End/focus/value labels; shortcuts ignore text fields/sliders. Feature-detected Media Session is not a background guarantee.

### 4. Metadata and real artwork
Lazy bounded tag parser reads title/artist/album/track number/pictures; browser media APIs alone cannot expose embedded art. Validated/resized cover upload/remove persists locally; uploaded overrides embedded, then neutral fallback—not demo art.

Shared resolver covers player/mini-player/background/rows/queue/lyrics/playlists; member-derived covers unless customized. Fixed dimensions/async decoding/thumbnails, reference-counted URLs and prompt cleanup. Persist blobs, not temporary URLs/base64 audio.

### 5. Real automatic lyrics
No relay found. Prefer direct LRCLIB: browser CORS/anonymous access/client identification; no API key. Reference: [LRCLIB documentation](https://lrclib.net/docs.txt).

Query title/artist/album/measured duration; preserve version identity, prefer confident LRC, offer ambiguous candidates/plain/instrumental results. Cache raw/parsed/provider/signature/time/status/user choice in IDB; invalidate metadata changes, expire negative matches, never persist transient errors. Deduplicate/abort requests, honor Retry-After/bounded backoff; no polling.

LRC handles BOM/CRLF/multiple timestamps/fractions/hours/tags/millisecond offsets/stable sorting/malformed lines; no active line before first timestamp. Separate user offset, safe text, actual currentTime/binary search, timed seek/reduced-motion scrolling.

Automatic lookup with usable metadata, disclosed metadata/duration sharing and disable option; editable search/selection/Retry. No audio upload/fake text; offline cache or unavailable state. Verify published CORS; only if needed, propose one fixed-upstream relay with validated bounded input/timeout/output, no arbitrary URLs/private data or unapproved paid resources.

### 6. Restrained premium visualizer
Gesture-created AudioContext, one media source: source → analyser → gain → destination. Recover suspension/failure without breaking audio. Small FFT/reused array/bass smoothing/beat detection; CSS glow/background/bars, no large canvas or per-frame React renders.

Cap 20–30 FPS while playing with document/player visible; cancel on pause/hide/end/cleanup without stopping audio. Static reduced-motion/low-power fallback; bounded blur/allocation.

### 7. Device resilience and offline PWA
Phone imports stay in that origin/browser/device—not desktop. Private/installed browsers and changed origins can isolate data. No permanent-storage/background guarantee. Estimate/request persistence, quota preflight/recovery/reimport; never auto-delete music. Backup/restore is a follow-up.

Manifest: stable identity/start/scope, 192/512/maskable official-logo icons, Apple/theme tags. vite-plugin-pwa generateSW, single registrar, no dev/injected registration, /sw.js/autoUpdate. Guard dev/iframes/all preview hosts (URL-tool delegated host included), ?sw=off cleanup.

TanStack: dist/client, navigateFallback null, NetworkFirst HTML/CacheFirst hashed assets; exclude OAuth/API/lyrics/blobs. Warm entry/chunks, offline navigation/home fallback/fonts/art. No SW audio cache: music stays in IDB. Update notice/safe confirmed reload, never mid-song/import; verify version chunks/migrations in published app, not preview.

### 8. Performance and release gates
Lazy workers/overlays, bounded concurrency, isolated progress subscriptions; virtualize only if measured. Compare bundles/import memory/CPU to main: no paused/hidden analysis, one player/graph, bounded URLs/no duplicate blobs, interactive imports. Record device measurements.

Run tests (two workers), lint/type/build/output checks; fix errors. Device/install/offline verification is separate.

## Technical scope and dependencies

Extend audio-library; add storage/import/metadata/hash-worker/playback/lyrics/LRC/art/visualizer/PWA modules. Adapt data/music/MusicContext, import/player/lyrics/queue/rows/cards/playlist dialogs, Home/Search/Library/playlists/Settings/__root/styles/vite, manifest/icons/tests/docs/AGENTS. Generated files remain tooling-managed.

Candidates: music-metadata, fflate if needed, streaming SHA-256, optional thin IDB helper, vite-plugin-pwa. Audit browser/SSR compatibility/versions/bundle size; prefer native APIs, no heavy decoder/transcoder/visualizer framework.

**Client-side:** storage/import/audio/art/analysis/lyrics cache/PWA. Lookup needs internet/LRCLIB, no backend with CORS. Relay needs hosting, not accounts/database.

## Acceptance tests and risks

- Owned/licensed real MP3/FLAC/WAV/M4A/OGG on Android Chrome/iOS Safari/desktop; actual codec support, not extension promises, honest unsupported errors.
- Stored/deflate/nested/root ZIP/MIME/corrupt/encrypted/oversized/cancel/retry; renamed duplicates vs same-name/different bytes. Two playlists share one physical blob after reload and safe deletion.
- Legacy migration preserves references; interrupted/concurrent imports/missing blobs/quota/blocked IDB/eviction recover gracefully.
- Embedded/uploaded/replaced/removed art persists everywhere; no URL leaks. Lyrics synced/plain/instrumental/no-match/ambiguous/offline/timeout/429/malformed LRC/offset/stale requests; no fake text.
- Audible volume/mute restoration, keyboard/screen-reader operation, progress/seek/next/previous/end/repeat/rapid switches/autoplay. Bass vs silence analysis; no expensive paused/hidden/reduced-motion loop.
- Published install/offline cold launch/navigation/imported playback/update mid-song/first-use offline limitation. Real Android/iOS installation/volume/background checks required; automation alone cannot certify them.

## Optional cross-device sync — excluded

Separate approval/opt-in for accounts/auth, private metadata/object storage/policies, retries/conflicts, deletion/export, quotas/privacy/cost estimates before Lovable Cloud. No silent uploads; local playback independent. Plan approval excludes cloud sync/paid provisioning.
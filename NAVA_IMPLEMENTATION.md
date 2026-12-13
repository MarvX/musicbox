# NAVA local-first draft

## Implemented

- Real audio/ZIP selection, extraction with size/path/integrity checks, review, progress and cancellation. ZIP archive/folder groups create playlists referencing content-hash track IDs; identical audio reuses one IndexedDB blob.
- Imported metadata and embedded artwork, IndexedDB audio persistence, actual browser audio playback, seeking, volume/mute, queue and repeat. Library, search, playlists, queue and players resolve imported tracks through shared context; unavailable IDs have explicit missing states. Design samples do not produce audio.
- Embedded artwork first, manual upload/override, and confirmation-based iTunes cover search with local caching. Provider errors are shown rather than invented results.
- LRCLIB metadata lookup, synced/plain lyrics, local cache, retry/manual correction, LRC timestamp/offset parsing and playback highlighting. Automatic lookup has a Settings opt-out; no audio is sent.
- Shared Web Audio analyser, Dynamic/Balanced/Minimal modes (Balanced default), intensity setting; animation pauses when stopped/hidden and respects reduced motion.
- Brief skippable session introduction using the official logo.
- Dormant Cloud Sync interfaces for metadata, playlists, objects, revisions, retries, quotas, export and deletion. Settings explicitly marks sync disabled. No backend, accounts, credentials, uploads or paid resources.

## Limitations

- Audio codec support varies by browser; native background playback and lock-screen controls are not implemented or guaranteed. Gapless, normalization, equalizer and haptic preferences are not implemented audio processing.
- Audio/artwork/lyrics blobs live in IndexedDB; collection metadata/preferences live in localStorage. Browser clearing/eviction can lose imports; keep original files. Storage is device/browser-specific, not a backup or cross-device sync.
- Encrypted/multi-disk archives and unsupported compression are rejected; configured ZIP limits: 10 GB archive/expanded total, 128 MB per track, 5,000 entries. ZIP64 is still unsupported, so archives requiring ZIP64 metadata cannot currently be imported. The current extractor also reads the archive into browser memory; practical limits depend on available memory and browser capabilities.
- Lyrics and artwork require internet and provider availability/CORS. Matches can be wrong and must be corrected/confirmed. No guaranteed artwork or lyric coverage.
- No installable PWA or guaranteed offline app-shell caching; already loaded local music can play without internet.
- No main-branch changes, draft acceptance, publishing or Vercel changes in this work.

Verification results are reported with the draft handoff; do not infer device/native testing from compilation.

## Final checks (December 13, 2026)

- Latest platform compile/typecheck entry: build OK.
- Tests: 3 files, 9 tests passed.
- Lint: exit 0, no errors, 13 warnings (Fast Refresh exports and hook dependencies).
- Production build: exit 0.
- Headless Chromium: generated compressed ZIP with a real WAV imported into IndexedDB; archive playlist appeared; playback position advanced and pause worked; imported metadata survived reload; lyrics opt-out and Dynamic mode persisted; mobile Settings had no horizontal overflow.
- Live internet lyric/artwork matching, cross-browser codec coverage, and visualizer performance were not verified. The WAV was a generated test fixture, not user music.
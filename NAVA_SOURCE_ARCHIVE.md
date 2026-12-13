# NAVA source archive and continuation guide

Canonical editable source is preserved in the Lovable project, not flattened into this legacy repository.

- Lovable project: https://lovable.dev/projects/95a57724-ce71-4a53-9a86-41e4f985629a
- Published app: https://nava-melody-companion.lovable.app
- Accepted Lovable main commit: ee35398fe1fd14c14a3bdc6e52d6ca2e7463380c
- Draft commit that passed verification: e56311c17179e571d437b7d4fd2fb51ea03aa760
- Draft ID: drft_01m9kc3hz4f9zvqagn74abqcha
- Thread ID: thr_lhe8rnf0y2rv
- Accepted on: 2026-12-13

## What is preserved
The complete application source and project assets remain in the Lovable project above. The accepted implementation includes real ZIP import, IndexedDB audio storage, ZIP-generated playlists, browser playback, imported-track resolution across the app, lyrics/artwork foundations, visualizer controls, and dormant Cloud Sync interfaces. Cloud Sync is disabled.

## Verification recorded by Lovable
- 9 tests passed.
- Typecheck and production build passed.
- Lint exited successfully with 13 warnings and no errors.
- Headless Chromium verified compressed ZIP import, playlist creation, audio blob persistence, advancing playback, pause, reload persistence, settings persistence, and mobile Settings layout.

## Known limitations
Native/background playback, lock-screen controls, PWA app-shell offline caching, live lyric/artwork provider coverage, cross-browser codec coverage, and cross-device visualizer performance are not verified or implemented as guaranteed capabilities. Keep original audio files because browser storage may be cleared or evicted.

## Resume instructions
For future Lovable work, open the project link above and continue from accepted main commit `ee35398fe1fd14c14a3bdc6e52d6ca2e7463380c`. Do not recreate the app from scratch. Keep Cloud Sync disabled unless separately authorized.

This archive pointer is intentionally isolated on branch `nava/lovable-final-2026-12-13`; the existing repository root and `main` are not replaced by this note.

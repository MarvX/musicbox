# NAVA prototype implementation notes

NAVA is an interactive, offline-first product prototype. It uses local mock content and browser state only; there is no account, backend, or cloud streaming service.

## Implemented in the web prototype

- Responsive Home, Search, Library, Playlists, playlist detail, Now Playing, Lyrics, Queue, Settings, and Import screens.
- Simulated playback progress, seeking, previous/next, shuffle, repeat, favorites, queue removal/reordering, and mini-player expansion.
- Search across track, artist, album, and genre metadata, recent searches, category filtering, and empty/no-results states.
- Playlist create, rename, delete, add/remove tracks, and up/down or drag reordering.
- Settings controls and local browser persistence for favorites, playlists, and preferences.
- Import review states for audio files and ZIP selections, duplicate detection presentation, folder-playlist option, progress, and cancellation.

## Native Flutter work intentionally not simulated as real capability

- Decoding and playing real local audio files; the prototype's progress is simulated.
- Background audio, lock-screen controls, and Android media notifications.
- ZIP extraction and persistent native file-system access.
- Native audio metadata/artwork reading and a local music database.
- Timestamp-accurate LRC parsing and synchronized playback.
- Audio processing and a real equalizer; audio settings here are preference UI only.

The upload control only reads browser-provided file names and sizes for the review flow. Files are not uploaded to a server or retained after reload.
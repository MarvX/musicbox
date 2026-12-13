import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import {
  initialPlaylists,
  missingTrack,
  tracks,
  type ArtworkSource,
  type Playlist,
  type Track,
} from "@/data/music";
import { moveItem } from "@/lib/music-utils";
import {
  deleteArtworkFile,
  getArtworkFile,
  getAudioFile,
  saveArtworkFile,
  type ImportedTrack,
} from "@/lib/audio-library";
import { ensureAudioGraph, type NavaAudioGraph } from "@/lib/audio-graph";

export type PlayerOverlay = "closed" | "player" | "lyrics" | "queue";
export type RepeatMode = "off" | "all" | "one";
export type { NavaSettings, VisualizerMode } from "@/lib/player-preferences";
import { DEFAULT_SETTINGS, restoreSettings, type NavaSettings } from "@/lib/player-preferences";

type MusicContextValue = {
  currentTrackId: string;
  currentTrack: Track;
  allTracks: Track[];
  importedTracks: ImportedTrack[];
  addImportedTracks: (tracks: ImportedTrack[]) => void;
  resolveTrack: (id: string) => Track | undefined;
  isPlaying: boolean;
  progress: number;
  volume: number;
  muted: boolean;
  setVolume: (value: number) => void;
  setMuted: (value: boolean) => void;
  playbackError: string | null;
  shuffle: boolean;
  repeat: RepeatMode;
  queue: string[];
  recentlyPlayed: string[];
  favorites: string[];
  playlists: Playlist[];
  overlay: PlayerOverlay;
  importOpen: boolean;
  artworkTrackId: string | null;
  settings: NavaSettings;
  audioGraphVersion: number;
  getAnalyser: () => AnalyserNode | null;
  getArtworkUrl: (track: Track) => string;
  updateTrackArtwork: (trackId: string, blob: Blob, source: ArtworkSource) => Promise<void>;
  removeTrackArtwork: (trackId: string) => Promise<void>;
  playTrack: (id: string, contextIds?: string[]) => void;
  togglePlay: () => void;
  nextTrack: () => void;
  previousTrack: () => void;
  seek: (value: number) => void;
  setShuffle: (value: boolean) => void;
  cycleRepeat: () => void;
  toggleFavorite: (id: string) => void;
  addToQueue: (id: string) => void;
  removeFromQueue: (id: string) => void;
  clearQueue: () => void;
  reorderQueue: (from: number, to: number) => void;
  createPlaylist: (name: string, description?: string, trackIds?: string[]) => string;
  renamePlaylist: (id: string, name: string, description: string) => void;
  deletePlaylist: (id: string) => void;
  addToPlaylist: (playlistId: string, trackId: string) => void;
  removeFromPlaylist: (playlistId: string, trackId: string) => void;
  reorderPlaylist: (playlistId: string, from: number, to: number) => void;
  setOverlay: (overlay: PlayerOverlay) => void;
  setImportOpen: (open: boolean) => void;
  setArtworkTrackId: (trackId: string | null) => void;
  updateSetting: <K extends keyof NavaSettings>(key: K, value: NavaSettings[K]) => void;
};

const MusicContext = createContext<MusicContextValue | null>(null);
const STORAGE_KEY = "nava-prototype-v1";

function normalizeImportedTrack(track: ImportedTrack): ImportedTrack {
  // Older builds temporarily assigned demo art to imported audio. Never carry that forward.
  if (!track.artworkId && /cover-01|id-preview--/.test(track.cover)) return { ...track, cover: "" };
  return track;
}

export function MusicProvider({ children }: { children: ReactNode }) {
  const [currentTrackId, setCurrentTrackId] = useState("emerald-skies");
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolumeState] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const playbackContext = useRef<string[]>([]);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [audioReady, setAudioReady] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>("off");
  const [queue, setQueue] = useState(["afterglow", "blue-distance", "weightless", "golden-hour"]);
  const [recentlyPlayed, setRecentlyPlayed] = useState([
    "emerald-skies",
    "afterglow",
    "between-worlds",
    "golden-hour",
  ]);
  const [favorites, setFavorites] = useState(["golden-hour", "between-worlds", "weightless"]);
  const [playlists, setPlaylists] = useState<Playlist[]>(initialPlaylists);
  const [importedTracks, setImportedTracks] = useState<ImportedTrack[]>([]);
  const [overlay, setOverlay] = useState<PlayerOverlay>("closed");
  const [importOpen, setImportOpen] = useState(false);
  const [artworkTrackId, setArtworkTrackId] = useState<string | null>(null);
  const [settings, setSettings] = useState<NavaSettings>(DEFAULT_SETTINGS);
  const [artworkUrls, setArtworkUrls] = useState<Record<string, string>>({});
  const [audioGraphVersion, setAudioGraphVersion] = useState(0);
  const artworkUrlsRef = useRef<Record<string, string>>({});
  const currentAudioIdRef = useRef<string | undefined>(undefined);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const graphRef = useRef<NavaAudioGraph | null>(null);
  const nextTrackRef = useRef<() => void>(() => {});
  const restored = useRef(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<{
          volume: number;
          muted: boolean;
          favorites: string[];
          playlists: Playlist[];
          settings: Partial<NavaSettings>;
          importedTracks: ImportedTrack[];
        }>;
        if (typeof parsed.volume === "number" && Number.isFinite(parsed.volume))
          setVolumeState(Math.max(0, Math.min(1, parsed.volume)));
        if (typeof parsed.muted === "boolean") setMuted(parsed.muted);
        if (Array.isArray(parsed.favorites)) setFavorites(parsed.favorites);
        if (Array.isArray(parsed.playlists)) setPlaylists(parsed.playlists);
        if (Array.isArray(parsed.importedTracks)) {
          setImportedTracks(parsed.importedTracks.map(normalizeImportedTrack));
        }
        if (parsed.settings) setSettings(restoreSettings(parsed.settings));
      }
    } catch {
      // A malformed or unavailable browser store should never prevent local playback.
    }
    restored.current = true;
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || !restored.current) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ favorites, playlists, settings, importedTracks, volume, muted }),
      );
    } catch {
      // Private browsing can deny storage; in-memory playback still works.
    }
  }, [favorites, importedTracks, playlists, settings, volume, muted, hydrated]);

  useEffect(() => {
    document.documentElement.classList.toggle("true-black", settings.trueBlack);
  }, [settings.trueBlack]);

  const allTracks = useMemo(() => [...tracks, ...importedTracks], [importedTracks]);
  const resolveTrack = useCallback(
    (id: string) => allTracks.find((track) => track.id === id),
    [allTracks],
  );
  const currentTrack = useMemo(
    () => resolveTrack(currentTrackId) ?? missingTrack(currentTrackId),
    [currentTrackId, resolveTrack],
  );

  const addImportedTracks = useCallback((newTracks: ImportedTrack[]) => {
    setImportedTracks((current) => {
      const existing = new Set(current.map((track) => track.id));
      return [...current, ...newTracks.filter((track) => !existing.has(track.id))];
    });
    toast.success(
      `${newTracks.length} ${newTracks.length === 1 ? "track" : "tracks"} added to your library`,
    );
  }, []);

  useEffect(() => {
    let cancelled = false;
    const wanted = new Set(
      importedTracks
        .flatMap((track) => [track.artworkId, track.embeddedArtworkId])
        .filter((id): id is string => Boolean(id)),
    );
    const next = { ...artworkUrlsRef.current };
    Object.entries(next).forEach(([id, url]) => {
      if (!wanted.has(id)) {
        URL.revokeObjectURL(url);
        delete next[id];
      }
    });
    artworkUrlsRef.current = next;
    setArtworkUrls(next);
    importedTracks.forEach((track) => {
      if (!track.artworkId || artworkUrlsRef.current[track.artworkId]) return;
      void getArtworkFile(track.artworkId)
        .then((blob) => {
          if (!blob || cancelled || artworkUrlsRef.current[track.artworkId ?? ""]) return;
          const url = URL.createObjectURL(blob);
          artworkUrlsRef.current = { ...artworkUrlsRef.current, [track.artworkId ?? ""]: url };
          setArtworkUrls(artworkUrlsRef.current);
        })
        .catch(() => {
          // Missing or unreadable artwork falls back to the neutral artwork state.
        });
    });
    return () => {
      cancelled = true;
    };
  }, [importedTracks]);

  useEffect(
    () => () => {
      Object.values(artworkUrlsRef.current).forEach((url) => URL.revokeObjectURL(url));
    },
    [],
  );

  const getArtworkUrl = useCallback(
    (track: Track) => (track.artworkId ? artworkUrls[track.artworkId] : undefined) ?? track.cover,
    [artworkUrls],
  );

  const updateTrackArtwork = useCallback(
    async (trackId: string, blob: Blob, source: ArtworkSource) => {
      const artworkId = `artwork-${trackId}`;
      await saveArtworkFile(artworkId, blob);
      const previous = artworkUrlsRef.current[artworkId];
      if (previous) URL.revokeObjectURL(previous);
      const url = URL.createObjectURL(blob);
      artworkUrlsRef.current = { ...artworkUrlsRef.current, [artworkId]: url };
      setArtworkUrls(artworkUrlsRef.current);
      setImportedTracks((current) =>
        current.map((track) =>
          track.id === trackId ? { ...track, artworkId, artworkSource: source } : track,
        ),
      );
    },
    [],
  );

  const removeTrackArtwork = useCallback(async (trackId: string) => {
    const artworkId = `artwork-${trackId}`;
    await deleteArtworkFile(artworkId);
    const previous = artworkUrlsRef.current[artworkId];
    if (previous) URL.revokeObjectURL(previous);
    const next = { ...artworkUrlsRef.current };
    delete next[artworkId];
    artworkUrlsRef.current = next;
    setArtworkUrls(next);
    setImportedTracks((current) =>
      current.map((track) => {
        if (track.id !== trackId) return track;
        const { artworkId: _artworkId, artworkSource: _source, ...rest } = track;
        return track.embeddedArtworkId
          ? { ...rest, artworkId: track.embeddedArtworkId, artworkSource: "embedded" as const }
          : rest;
      }),
    );
  }, []);

  const prepareAudioGraph = useCallback(() => {
    const element = audioRef.current;
    if (!element) return;
    if (graphRef.current) {
      void graphRef.current.context.resume().catch(() => undefined);
      return;
    }
    try {
      graphRef.current = ensureAudioGraph(element, graphRef.current);
      if (graphRef.current) {
        void graphRef.current.context.resume().catch(() => undefined);
        graphRef.current.gain.gain.value = muted ? 0 : volume;
        element.volume = 1;
        setAudioGraphVersion((version) => version + 1);
      }
    } catch (error) {
      console.warn("NAVA audio visualizer is unavailable in this browser.", error);
    }
  }, [muted, volume]);

  useEffect(() => {
    const player = new Audio();
    player.preload = "metadata";
    audioRef.current = player;
    player.ontimeupdate = () => setProgress(player.currentTime);
    player.onloadedmetadata = () => {
      setProgress(0);
      if (Number.isFinite(player.duration))
        setImportedTracks((list) =>
          list.map((track) =>
            track.audioId === currentAudioIdRef.current
              ? { ...track, duration: player.duration }
              : track,
          ),
        );
      setAudioReady(true);
    };
    player.onplay = () => setIsPlaying(true);
    player.onerror = () => {
      setIsPlaying(false);
      setPlaybackError(
        "This audio could not be decoded by your browser. Try a supported local file.",
      );
    };
    player.onended = () => nextTrackRef.current();
    return () => {
      player.pause();
      player.removeAttribute("src");
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      if (graphRef.current) void graphRef.current.context.close();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const player = audioRef.current;
    if (!player) return;
    player.loop = repeat === "one" && Boolean(currentTrack.audioId);
  }, [currentTrack.audioId, repeat]);

  useEffect(() => {
    const player = audioRef.current;
    if (!player) return;
    let cancelled = false;
    currentAudioIdRef.current = currentTrack.audioId;
    setAudioReady(false);
    setPlaybackError(null);
    player.pause();
    if (!currentTrack.audioId) {
      player.removeAttribute("src");
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
      return;
    }
    void getAudioFile(currentTrack.audioId)
      .then((blob) => {
        if (cancelled) return;
        if (!blob) {
          setIsPlaying(false);
          setPlaybackError(
            "This track’s local audio is missing. Re-import the original file to restore playback.",
          );
          return;
        }
        if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
        const url = URL.createObjectURL(blob);
        audioUrlRef.current = url;
        player.src = url;
        player.load();
      })
      .catch(() => {
        if (!cancelled) {
          setIsPlaying(false);
          setPlaybackError(
            "The local audio file could not be opened. Your other tracks are unaffected.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [currentTrack.audioId, currentTrackId]);

  useEffect(() => {
    const player = audioRef.current;
    if (!player || !currentTrack.audioId || !audioReady) return;
    if (isPlaying) {
      void player.play().catch(() => {
        setIsPlaying(false);
        setPlaybackError("Playback needs your permission. Tap Play to try again.");
      });
    } else {
      player.pause();
    }
  }, [audioReady, currentTrack.audioId, isPlaying]);

  const nextTrack = useCallback(() => {
    if (queue.length > 0) {
      const nextId = shuffle ? queue[Math.floor(Math.random() * queue.length)]! : queue[0]!;
      if (!resolveTrack(nextId)) {
        setQueue((current) => current.filter((id) => id !== nextId));
        setIsPlaying(false);
        setPlaybackError("The next track is unavailable. Choose another track from your library.");
        return;
      }
      setCurrentTrackId(nextId);
      setQueue((current) => current.filter((id) => id !== nextId));
      setRecentlyPlayed((current) =>
        [nextId, ...current.filter((id) => id !== nextId)].slice(0, 8),
      );
    } else if (repeat === "all") {
      const context = playbackContext.current;
      const first = context[0];
      if (first) {
        setCurrentTrackId(first);
        setQueue(context.slice(1));
        if (first === currentTrackId && audioRef.current) {
          audioRef.current.currentTime = 0;
          void audioRef.current.play().catch(() => setIsPlaying(false));
        }
      } else setIsPlaying(false);
    } else {
      setIsPlaying(false);
    }
    setProgress(0);
  }, [allTracks, currentTrackId, queue, repeat, resolveTrack, shuffle]);

  const previousTrack = useCallback(() => {
    if (progress > 4) {
      setProgress(0);
      if (currentTrack.audioId && audioRef.current) audioRef.current.currentTime = 0;
      return;
    }
    const context = playbackContext.current;
    const currentIndex = context.indexOf(currentTrackId);
    const previous = context[Math.max(0, currentIndex - 1)];
    if (!previous) return;
    setCurrentTrackId(previous);
    setQueue(context.slice(Math.max(0, currentIndex - 1) + 1));
    setProgress(0);
  }, [allTracks, currentTrack.audioId, currentTrackId, progress]);

  useEffect(() => {
    nextTrackRef.current = nextTrack;
  }, [nextTrack]);

  const playTrack = useCallback(
    (id: string, contextIds?: string[]) => {
      const track = resolveTrack(id);
      if (!track || track.isMissing) {
        toast.error("This track is unavailable. Re-import its audio to restore playback.");
        return;
      }
      if (!track.audioId) {
        toast.info("Design sample only. Import your own music for audio playback.");
        return;
      }
      prepareAudioGraph();
      if (id === currentTrackId && audioRef.current) audioRef.current.currentTime = 0;
      setCurrentTrackId(id);
      setProgress(0);
      setIsPlaying(true);
      setRecentlyPlayed((current) =>
        [id, ...current.filter((trackId) => trackId !== id)].slice(0, 8),
      );
      const context = (
        contextIds ?? allTracks.filter((item) => item.audioId).map((item) => item.id)
      ).filter((trackId) => resolveTrack(trackId)?.audioId);
      playbackContext.current = context;
      const selectedIndex = context.indexOf(id);
      setQueue(context.slice(selectedIndex + 1));
    },
    [allTracks, currentTrackId, prepareAudioGraph, resolveTrack],
  );

  const togglePlay = useCallback(() => {
    if (currentTrack.isMissing) {
      toast.error("This track is unavailable. Re-import its audio first.");
      return;
    }
    if (!currentTrack.audioId) {
      toast.info("Design sample only. Import your own music for audio playback.");
      return;
    }
    prepareAudioGraph();
    setPlaybackError(null);
    setIsPlaying((current) => !current);
  }, [currentTrack.audioId, currentTrack.isMissing, prepareAudioGraph]);

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((current) => {
      const removing = current.includes(id);
      toast.success(removing ? "Removed from favorites" : "Added to favorites");
      return removing ? current.filter((trackId) => trackId !== id) : [...current, id];
    });
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeat((current) => (current === "off" ? "all" : current === "all" ? "one" : "off"));
  }, []);

  const createPlaylist = useCallback(
    (name: string, description = "Your personal collection.", trackIds: string[] = []) => {
      const id = `playlist-${crypto.randomUUID()}`;
      const firstTrack = trackIds[0] ? resolveTrack(trackIds[0]) : undefined;
      setPlaylists((current) => [
        ...current,
        {
          id,
          name,
          description,
          cover: firstTrack?.cover ?? "",
          trackIds,
          createdAt: new Date().toISOString().slice(0, 10),
        },
      ]);
      toast.success(`“${name}” created`);
      return id;
    },
    [resolveTrack],
  );

  const seek = useCallback(
    (value: number) => {
      const player = audioRef.current;
      const actualDuration =
        currentTrack.audioId && player && Number.isFinite(player.duration)
          ? player.duration
          : currentTrack.duration;
      const next = Math.max(0, Math.min(value, actualDuration || 0));
      setProgress(next);
      if (currentTrack.audioId && player && audioReady) player.currentTime = next;
    },
    [audioReady, currentTrack.audioId, currentTrack.duration],
  );

  useEffect(() => {
    const player = audioRef.current;
    if (!player) return;
    if (graphRef.current) {
      player.volume = 1;
      player.muted = false;
      graphRef.current.gain.gain.value = muted ? 0 : volume;
    } else {
      player.volume = volume;
      player.muted = muted;
    }
  }, [volume, muted, audioGraphVersion]);

  const value = useMemo<MusicContextValue>(
    () => ({
      currentTrackId,
      currentTrack,
      allTracks,
      importedTracks,
      addImportedTracks,
      resolveTrack,
      isPlaying,
      progress,
      volume,
      muted,
      setMuted,
      setVolume: (value) => {
        setVolumeState(Math.max(0, Math.min(1, value)));
        if (value > 0) setMuted(false);
      },
      playbackError,
      shuffle,
      repeat,
      queue,
      recentlyPlayed,
      favorites,
      playlists,
      overlay,
      importOpen,
      artworkTrackId,
      settings,
      audioGraphVersion,
      getAnalyser: () => graphRef.current?.analyser ?? null,
      getArtworkUrl,
      updateTrackArtwork,
      removeTrackArtwork,
      playTrack,
      togglePlay,
      nextTrack,
      previousTrack,
      seek,
      setShuffle,
      cycleRepeat,
      toggleFavorite,
      addToQueue: (id) => {
        if (!resolveTrack(id)) {
          toast.error("Unavailable tracks cannot be added to the queue");
          return;
        }
        setQueue((current) => (current.includes(id) ? current : [...current, id]));
        toast.success("Added to queue");
      },
      removeFromQueue: (id) => setQueue((current) => current.filter((trackId) => trackId !== id)),
      clearQueue: () => setQueue([]),
      reorderQueue: (from, to) => setQueue((current) => moveItem(current, from, to)),
      createPlaylist,
      renamePlaylist: (id, name, description) => {
        setPlaylists((current) =>
          current.map((playlist) =>
            playlist.id === id ? { ...playlist, name, description } : playlist,
          ),
        );
        toast.success("Playlist updated");
      },
      deletePlaylist: (id) => {
        setPlaylists((current) => current.filter((playlist) => playlist.id !== id));
        toast.success("Playlist deleted");
      },
      addToPlaylist: (playlistId, trackId) => {
        const playlist = playlists.find((item) => item.id === playlistId);
        if (!resolveTrack(trackId)) {
          toast.error("Unavailable tracks cannot be added");
          return;
        }
        if (playlist?.trackIds.includes(trackId)) {
          toast.info("Already in this playlist");
          return;
        }
        setPlaylists((current) =>
          current.map((item) =>
            item.id === playlistId ? { ...item, trackIds: [...item.trackIds, trackId] } : item,
          ),
        );
        toast.success(`Added to ${playlist?.name ?? "playlist"}`);
      },
      removeFromPlaylist: (playlistId, trackId) =>
        setPlaylists((current) =>
          current.map((playlist) =>
            playlist.id === playlistId
              ? { ...playlist, trackIds: playlist.trackIds.filter((id) => id !== trackId) }
              : playlist,
          ),
        ),
      reorderPlaylist: (playlistId, from, to) =>
        setPlaylists((current) =>
          current.map((playlist) =>
            playlist.id === playlistId
              ? { ...playlist, trackIds: moveItem(playlist.trackIds, from, to) }
              : playlist,
          ),
        ),
      setOverlay,
      setImportOpen,
      setArtworkTrackId,
      updateSetting: (key, value) =>
        setSettings((current) => restoreSettings({ ...current, [key]: value })),
    }),
    [
      addImportedTracks,
      allTracks,
      artworkTrackId,
      audioGraphVersion,
      createPlaylist,
      currentTrack,
      currentTrackId,
      cycleRepeat,
      favorites,
      getArtworkUrl,
      importOpen,
      importedTracks,
      isPlaying,
      nextTrack,
      overlay,
      playTrack,
      playbackError,
      playlists,
      previousTrack,
      progress,
      queue,
      recentlyPlayed,
      removeTrackArtwork,
      repeat,
      resolveTrack,
      seek,
      settings,
      shuffle,
      toggleFavorite,
      togglePlay,
      updateTrackArtwork,
      volume,
      muted,
    ],
  );

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
}

export function useMusic() {
  const context = useContext(MusicContext);
  if (!context) throw new Error("useMusic must be used within MusicProvider");
  return context;
}
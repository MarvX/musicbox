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

import { getTrack, initialPlaylists, tracks, type Playlist, type Track } from "@/data/music";
import { moveItem } from "@/lib/music-utils";
import { getAudioFile, type ImportedTrack } from "@/lib/audio-library";

export type PlayerOverlay = "closed" | "player" | "lyrics" | "queue";
export type RepeatMode = "off" | "all" | "one";

export type NavaSettings = {
  trueBlack: boolean;
  gapless: boolean;
  normalize: boolean;
  showExplicit: boolean;
  haptics: boolean;
};

type MusicContextValue = {
  currentTrackId: string;
  currentTrack: Track;
  allTracks: Track[];
  importedTracks: ImportedTrack[];
  addImportedTracks: (tracks: ImportedTrack[]) => void;
  isPlaying: boolean;
  progress: number;
  shuffle: boolean;
  repeat: RepeatMode;
  queue: string[];
  recentlyPlayed: string[];
  favorites: string[];
  playlists: Playlist[];
  overlay: PlayerOverlay;
  importOpen: boolean;
  settings: NavaSettings;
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
  updateSetting: <K extends keyof NavaSettings>(key: K, value: NavaSettings[K]) => void;
};

const MusicContext = createContext<MusicContextValue | null>(null);
const STORAGE_KEY = "nava-prototype-v1";

export function MusicProvider({ children }: { children: ReactNode }) {
  const [currentTrackId, setCurrentTrackId] = useState("emerald-skies");
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(46);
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
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const nextTrackRef = useRef<() => void>(() => {});
  const [overlay, setOverlay] = useState<PlayerOverlay>("closed");
  const [importOpen, setImportOpen] = useState(false);
  const [settings, setSettings] = useState<NavaSettings>({
    trueBlack: false,
    gapless: true,
    normalize: false,
    showExplicit: true,
    haptics: true,
  });
  const restored = useRef(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<{
          favorites: string[];
          playlists: Playlist[];
          settings: NavaSettings;
          importedTracks: ImportedTrack[];
        }>;
        if (Array.isArray(parsed.favorites)) setFavorites(parsed.favorites);
        if (Array.isArray(parsed.playlists)) setPlaylists(parsed.playlists);
        if (Array.isArray(parsed.importedTracks)) setImportedTracks(parsed.importedTracks);
        if (parsed.settings) setSettings((current) => ({ ...current, ...parsed.settings }));
      }
    } catch {
      // A malformed or unavailable browser store should never prevent playback UI.
    }
    restored.current = true;
  }, []);

  useEffect(() => {
    if (!restored.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ favorites, playlists, settings, importedTracks }));
    } catch {
      // Private browsing can deny storage; the in-memory prototype still works.
    }
  }, [favorites, importedTracks, playlists, settings]);

  useEffect(() => {
    document.documentElement.classList.toggle("true-black", settings.trueBlack);
  }, [settings.trueBlack]);

  const allTracks = useMemo(() => [...tracks, ...importedTracks], [importedTracks]);
  const currentTrack = allTracks.find((track) => track.id === currentTrackId) ?? getTrack(currentTrackId);
  const addImportedTracks = useCallback((newTracks: ImportedTrack[]) => {
    setImportedTracks((current) => [...current, ...newTracks]);
    toast.success(`${newTracks.length} tracks added to your library`);
  }, []);

  const playTrack = useCallback((id: string, contextIds?: string[]) => {
    setCurrentTrackId(id);
    setProgress(0);
    setIsPlaying(true);
    setRecentlyPlayed((current) =>
      [id, ...current.filter((trackId) => trackId !== id)].slice(0, 8),
    );
    const context = contextIds ?? allTracks.map((track) => track.id);
    setQueue(context.filter((trackId) => trackId !== id));
  }, [allTracks]);

  const nextTrack = useCallback(() => {
    if (queue.length > 0) {
      const nextId = shuffle ? queue[Math.floor(Math.random() * queue.length)]! : queue[0]!;
      setCurrentTrackId(nextId);
      setQueue((current) => current.filter((id) => id !== nextId));
      setRecentlyPlayed((current) =>
        [nextId, ...current.filter((id) => id !== nextId)].slice(0, 8),
      );
    } else if (repeat === "all") {
      const currentIndex = allTracks.findIndex((track) => track.id === currentTrackId);
      setCurrentTrackId(allTracks[(currentIndex + 1) % allTracks.length]!.id);
    } else {
      setIsPlaying(false);
    }
    setProgress(0);
  }, [allTracks, currentTrackId, queue, repeat, shuffle]);

  const previousTrack = useCallback(() => {
    if (progress > 4) {
      setProgress(0);
      if (currentTrack.audioId && audioRef.current) audioRef.current.currentTime = 0;
      return;
    }
    const currentIndex = allTracks.findIndex((track) => track.id === currentTrackId);
    const previous = allTracks[(currentIndex - 1 + allTracks.length) % allTracks.length]!;
    setCurrentTrackId(previous.id);
    setProgress(0);
  }, [allTracks, currentTrackId, progress]);

  useEffect(() => { nextTrackRef.current = nextTrack; }, [nextTrack]);

  useEffect(() => {
    if (!currentTrack.audioId) {
      audioRef.current?.pause();
      if (audioRef.current) audioRef.current.removeAttribute("src");
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
      return;
    }
    let cancelled = false;
    audioRef.current?.pause();
    void getAudioFile(currentTrack.audioId).then((blob) => {
      if (cancelled || !blob) return;
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      if (!audioRef.current) audioRef.current = new Audio();
      const player = audioRef.current;
      player.pause();
      player.src = url;
      player.onloadedmetadata = () => setProgress(0);
      player.ontimeupdate = () => setProgress(player.currentTime);
      player.onended = () => {
        if (repeat === "one") { player.currentTime = 0; void player.play(); }
        else nextTrackRef.current();
      };
      if (isPlaying) void player.play().catch(() => setIsPlaying(false));
    }).catch(() => toast.error("This audio file could not be opened."));
    return () => { cancelled = true; };
  }, [currentTrack.audioId, repeat]);

  useEffect(() => {
    if (!currentTrack.audioId || !audioRef.current) return;
    if (isPlaying) void audioRef.current.play().catch(() => setIsPlaying(false));
    else audioRef.current.pause();
  }, [currentTrack.audioId, isPlaying]);

  useEffect(() => {
    if (!isPlaying || currentTrack.audioId) return;
    const timer = window.setInterval(() => {
      setProgress((current) => Math.min(current + 1, currentTrack.duration));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [currentTrack.audioId, currentTrack.duration, isPlaying]);

  useEffect(() => {
    if (currentTrack.audioId || currentTrack.duration <= 0 || progress < currentTrack.duration) return;
    if (repeat === "one") {
      setProgress(0);
    } else {
      nextTrack();
    }
  }, [currentTrack.duration, nextTrack, progress, repeat]);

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
      const id = `playlist-${Date.now()}`;
      setPlaylists((current) => [
        ...current,
        {
          id,
          name,
          description,
          cover: currentTrack.cover,
          trackIds,
          createdAt: new Date().toISOString().slice(0, 10),
        },
      ]);
      toast.success(`“${name}” created`);
      return id;
    },
    [currentTrack.cover],
  );

  const value = useMemo<MusicContextValue>(
    () => ({
      currentTrackId,
      currentTrack,
      allTracks,
      importedTracks,
      addImportedTracks,
      isPlaying,
      progress,
      shuffle,
      repeat,
      queue,
      recentlyPlayed,
      favorites,
      playlists,
      overlay,
      importOpen,
      settings,
      playTrack,
      togglePlay: () => setIsPlaying((current) => !current),
      nextTrack,
      previousTrack,
      seek: (value) => {
        const next = Math.max(0, Math.min(value, currentTrack.duration));
        setProgress(next);
        if (currentTrack.audioId && audioRef.current) audioRef.current.currentTime = next;
      },
      setShuffle,
      cycleRepeat,
      toggleFavorite,
      addToQueue: (id) => {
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
      updateSetting: (key, value) => setSettings((current) => ({ ...current, [key]: value })),
    }),
    [
      addImportedTracks,
      allTracks,
      createPlaylist,
      currentTrack,
      currentTrackId,
      cycleRepeat,
      favorites,
      importedTracks,
      importOpen,
      isPlaying,
      nextTrack,
      overlay,
      playTrack,
      playlists,
      previousTrack,
      progress,
      queue,
      recentlyPlayed,
      repeat,
      settings,
      shuffle,
      toggleFavorite,
    ],
  );

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
}

export function useMusic() {
  const context = useContext(MusicContext);
  if (!context) throw new Error("useMusic must be used within MusicProvider");
  return context;
}
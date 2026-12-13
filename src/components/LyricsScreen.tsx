import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, Pause, Play } from "lucide-react";
import { useMusic } from "@/context/MusicContext";
import {
  lookupLyrics,
  searchLyrics,
  chooseLyrics,
  lyricsSignature,
  type LyricsResult,
} from "@/lib/lyrics-provider";
import { findActiveLyricIndex } from "@/lib/lrc";
import { TrackArtwork } from "@/components/TrackArtwork";
import { cn } from "@/lib/utils";

/** Fetch only for real playing audio; the display reuses this local cache. */
export function LyricsPrefetch() {
  const { currentTrack, settings, isPlaying } = useMusic();
  const signature = lyricsSignature(currentTrack);
  useEffect(() => {
    if (!currentTrack.audioId || !isPlaying || !settings.autoLyrics) return;
    const controller = new AbortController();
    void lookupLyrics(currentTrack, { signal: controller.signal, allowNetwork: true }).catch(
      () => undefined,
    );
    return () => controller.abort();
  }, [currentTrack.id, currentTrack.audioId, signature, isPlaying, settings.autoLyrics]);
  return null;
}
export function LyricsScreen() {
  const { currentTrack, progress, seek, isPlaying, togglePlay, setOverlay, settings } = useMusic();
  const [offset, setOffset] = useState(0);
  const [result, setResult] = useState<LyricsResult | null>(null);
  const [status, setStatus] = useState("Loading lyrics…");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [title, setTitle] = useState(currentTrack.title);
  const [artist, setArtist] = useState(currentTrack.artist);
  const [candidates, setCandidates] = useState<LyricsResult[]>([]);
  const lineRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const abort = useRef<AbortController | null>(null);
  const signature = lyricsSignature(currentTrack);
  useEffect(() => {
    setTitle(currentTrack.title);
    setArtist(currentTrack.artist);
    setOffset(0);
    setCandidates([]);
  }, [currentTrack.id]);
  useEffect(() => {
    const controller = new AbortController();
    abort.current = controller;
    setResult(null);
    setBusy(true);
    setStatus("Loading lyrics…");
    if (!currentTrack.audioId) {
      setStatus("Design sample: import your audio to find real lyrics.");
      setBusy(false);
      return;
    }
    void lookupLyrics(currentTrack, {
      signal: controller.signal,
      allowNetwork: settings.autoLyrics || revision > 0,
      force: revision > 0,
    })
      .then((found) => {
        if (controller.signal.aborted) return;
        setResult(found);
        setStatus(
          found
            ? found.instrumental
              ? "Instrumental track — no vocals."
              : found.synced
                ? "Synced lyrics · LRCLIB"
                : "Plain lyrics · timing unavailable"
            : settings.autoLyrics
              ? "No confident lyrics found. Search to choose a match."
              : "Automatic lookup is off. Cached lyrics appear here; manual search sends metadata to LRCLIB.",
        );
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setStatus(
            "Lyrics unavailable right now. Check your connection and retry, or search manually.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [currentTrack.id, currentTrack.audioId, signature, settings.autoLyrics, revision]);
  const active = useMemo(
    () => findActiveLyricIndex(result?.lines ?? [], progress, offset),
    [result, progress, offset],
  );
  useEffect(() => {
    lineRefs.current[active]?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "center",
    });
  }, [active]);
  const manualSearch = async () => {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setBusy(true);
    setStatus("Searching LRCLIB…");
    try {
      const found = await searchLyrics(
        { title, artist, album: "", duration: currentTrack.duration },
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setCandidates(found);
      setStatus(
        found.length
          ? "Choose the correct recording below."
          : "No results. Try a different title or artist.",
      );
    } catch {
      if (!controller.signal.aborted)
        setStatus("Search unavailable. Check your connection and retry.");
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  };
  return (
    <div
      className="player-overlay fixed inset-0 z-50 overflow-y-auto bg-background"
      role="dialog"
      aria-modal="true"
      aria-label="Lyrics"
    >
      <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-5 pb-8 pt-4 sm:px-8">
        <header className="flex items-center justify-between">
          <button
            aria-label="Back to player"
            onClick={() => setOverlay("player")}
            className="grid size-11 place-items-center rounded-full hover:bg-card"
          >
            <ChevronLeft />
          </button>
          <div className="min-w-0 text-center">
            <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Lyrics</p>
            <p className="max-w-64 truncate text-sm">{currentTrack.title}</p>
          </div>
          <button
            disabled={busy || !currentTrack.audioId}
            onClick={() => setRevision((value) => value + 1)}
            className="rounded-full px-3 py-2 text-xs text-primary disabled:opacity-40"
          >
            Retry
          </button>
        </header>
        <p role="status" className="mt-4 text-center text-xs text-muted-foreground">
          {status}
        </p>
        {result?.lines.length ? (
          <>
            <label className="mt-4 flex items-center justify-center gap-3 text-xs text-muted-foreground">
              Timing offset
              <select
                aria-label="Lyric timing offset"
                value={offset}
                onChange={(e) => setOffset(Number(e.target.value))}
                className="rounded-lg border border-input bg-card p-2"
              >
                {Array.from({ length: 41 }, (_, i) => (i - 20) / 2).map((value) => (
                  <option key={value} value={value}>
                    {value > 0 ? "+" : ""}
                    {value}s
                  </option>
                ))}
              </select>
            </label>
            <div className="my-8 max-h-[45dvh] overflow-y-auto py-8">
              {result.lines.map((line, index) => (
                <button
                  key={`${line.time}-${index}`}
                  ref={(node) => {
                    lineRefs.current[index] = node;
                  }}
                  onClick={() => seek(Math.max(0, line.time - offset))}
                  className={cn(
                    "mb-6 block w-full text-left text-[27px] font-semibold tracking-tight transition-colors sm:text-[34px]",
                    index === active ? "text-primary" : "text-muted-foreground/50",
                  )}
                  aria-current={index === active ? "true" : undefined}
                >
                  {line.text || "♪"}
                </button>
              ))}
            </div>
          </>
        ) : result?.plain ? (
          <p className="my-8 whitespace-pre-wrap text-xl leading-relaxed text-foreground">
            {result.plain}
          </p>
        ) : (
          <div className="h-20" />
        )}
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
          <TrackArtwork track={currentTrack} className="size-11 rounded-lg object-cover" />
          <span className="min-w-0 flex-1 truncate text-sm">{currentTrack.title}</span>
          <button
            aria-label={isPlaying ? "Pause" : "Play"}
            onClick={togglePlay}
            className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground"
          >
            {isPlaying ? <Pause className="size-4" /> : <Play className="size-4" />}
          </button>
        </div>
        <details className="mt-6 rounded-2xl border border-border p-4">
          <summary className="cursor-pointer text-sm font-medium">Find or correct lyrics</summary>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void manualSearch();
            }}
            className="mt-4 space-y-3"
          >
            <label className="block text-xs">
              Song title
              <input
                aria-label="Lyric song title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-input bg-card p-3 text-sm"
              />
            </label>
            <label className="block text-xs">
              Artist
              <input
                aria-label="Lyric artist"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                className="mt-1 w-full rounded-xl border border-input bg-card p-3 text-sm"
              />
            </label>
            <p className="text-[11px] leading-5 text-muted-foreground">
              Automatic lookup shares title, artist, album and duration with LRCLIB. Manual search
              shares the fields above. No audio is uploaded. You can disable automatic lookup in
              Settings.
            </p>
            <button
              disabled={busy || !title.trim()}
              className="w-full rounded-full bg-primary p-3 text-sm font-semibold text-primary-foreground disabled:opacity-40"
            >
              Search lyrics
            </button>
          </form>
          <div className="mt-4 space-y-2">
            {candidates.map((candidate) => (
              <button
                key={candidate.providerId}
                onClick={() => {
                  void chooseLyrics(currentTrack, candidate)
                    .then(() => {
                      setResult(candidate);
                      setCandidates([]);
                      setStatus("Your selected lyrics are cached locally.");
                    })
                    .catch(() => setStatus("Could not save lyrics. Local storage may be full."));
                }}
                className="block w-full rounded-xl bg-card p-3 text-left"
              >
                <span className="block text-sm">
                  {candidate.title} — {candidate.artist}
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {candidate.album} · {Math.round(candidate.duration)}s ·{" "}
                  {candidate.synced ? "Synced" : candidate.instrumental ? "Instrumental" : "Plain"}
                </span>
              </button>
            ))}
          </div>
        </details>
      </div>
    </div>
  );
}
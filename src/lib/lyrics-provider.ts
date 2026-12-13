import type { Track } from "@/data/music";
import { getLyricsCache, saveLyricsCache } from "@/lib/audio-library";
import { parseLrc, type LyricLine } from "@/lib/lrc";

const API_ROOT = "https://lrclib.net/api";
const NEGATIVE_CACHE_MS = 24 * 60 * 60 * 1000;

export type LyricsResult = {
  providerId: number;
  title: string;
  artist: string;
  album: string;
  duration: number;
  synced: boolean;
  instrumental: boolean;
  lines: LyricLine[];
  plain: string;
};

export type LyricsCacheRecord = {
  id: string;
  signature: string;
  fetchedAt: number;
  result: LyricsResult | null;
};

type LrcLibEntry = {
  id?: number;
  trackName?: string;
  artistName?: string;
  albumName?: string;
  duration?: number;
  instrumental?: boolean;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
};

export function lyricsSignature(track: Pick<Track, "title" | "artist" | "album" | "duration">) {
  return [track.title, track.artist, track.album, Math.round(track.duration)]
    .join("|")
    .trim()
    .toLocaleLowerCase();
}

function toResult(entry: LrcLibEntry): LyricsResult {
  const syncedLyrics = entry.syncedLyrics?.trim() ?? "";
  return {
    providerId: entry.id ?? 0,
    title: entry.trackName ?? "Unknown title",
    artist: entry.artistName ?? "Unknown artist",
    album: entry.albumName ?? "",
    duration: Number(entry.duration) || 0,
    synced: Boolean(syncedLyrics),
    instrumental: Boolean(entry.instrumental),
    lines: syncedLyrics ? parseLrc(syncedLyrics) : [],
    plain: entry.plainLyrics?.trim() ?? "",
  };
}

async function request(path: string, signal?: AbortSignal): Promise<Response> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 12_000);
  const abort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  try {
    return await fetch(`${API_ROOT}${path}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
  } finally {
    window.clearTimeout(timeout);
    signal?.removeEventListener("abort", abort);
  }
}

function metadataParams(track: Pick<Track, "title" | "artist" | "album" | "duration">) {
  const params = new URLSearchParams({
    track_name: track.title,
    artist_name: track.artist,
    album_name: track.album,
  });
  if (!track.album) params.delete("album_name");
  if (track.duration > 0) params.set("duration", String(Math.round(track.duration)));
  return params;
}

export async function searchLyrics(
  query: Pick<Track, "title" | "artist" | "album" | "duration">,
  signal?: AbortSignal,
): Promise<LyricsResult[]> {
  const params = metadataParams(query);
  params.delete("duration");
  const response = await request(`/search?${params}`, signal);
  if (!response.ok) throw new Error(`LRCLIB search returned ${response.status}. Please retry.`);
  const entries = (await response.json()) as LrcLibEntry[];
  if (!Array.isArray(entries)) throw new Error("The lyrics provider returned an invalid response.");
  return entries
    .slice(0, 50)
    .map(toResult)
    .filter((entry) => entry.instrumental || entry.lines.length > 0 || entry.plain);
}

export async function lookupLyrics(
  track: Track,
  options: { signal?: AbortSignal; allowNetwork?: boolean; force?: boolean } = {},
): Promise<LyricsResult | null> {
  const signature = lyricsSignature(track);
  if (!options.force) {
    const cached = await getLyricsCache(track.id).catch(() => null);
    if (cached?.signature === signature) {
      if (cached.result || Date.now() - cached.fetchedAt < NEGATIVE_CACHE_MS) return cached.result;
    }
  }
  if (
    !options.allowNetwork ||
    !track.title.trim() ||
    !track.artist.trim() ||
    track.artist === "Unknown artist"
  )
    return null;

  const response = await request(`/get?${metadataParams(track)}`, options.signal);
  let result: LyricsResult | null = null;
  if (response.ok) result = toResult((await response.json()) as LrcLibEntry);
  else if (response.status !== 404)
    throw new Error(`LRCLIB returned ${response.status}. Please retry.`);

  if (!result?.synced && !result?.instrumental) {
    const alternatives = await searchLyrics(track, options.signal);
    const synced = alternatives
      .filter((candidate) => candidate.synced && isConfidentLyricsMatch(track, candidate))
      .sort(
        (a, b) => Math.abs(a.duration - track.duration) - Math.abs(b.duration - track.duration),
      )[0];
    if (synced && Math.abs(synced.duration - track.duration) <= 8) result = synced;
  }
  if (options.signal?.aborted) throw new DOMException("Request aborted", "AbortError");
  await saveLyricsCache({ id: track.id, signature, fetchedAt: Date.now(), result }).catch(
    () => undefined,
  );
  return result;
}

export async function chooseLyrics(track: Track, result: LyricsResult) {
  await saveLyricsCache({
    id: track.id,
    signature: lyricsSignature(track),
    fetchedAt: Date.now(),
    result,
  });
}

export function isConfidentLyricsMatch(
  track: Pick<Track, "title" | "artist" | "duration">,
  candidate: Pick<LyricsResult, "title" | "artist" | "duration">,
) {
  const normalize = (value: string) =>
    value.normalize("NFKC").trim().toLocaleLowerCase().replace(/\s+/g, " ");
  return (
    normalize(track.title) === normalize(candidate.title) &&
    normalize(track.artist) === normalize(candidate.artist) &&
    track.duration > 0 &&
    Math.abs(track.duration - candidate.duration) <= 8
  );
}
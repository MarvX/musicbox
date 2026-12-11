import type { Track } from "@/data/music";

export function formatTime(seconds: number) {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safeSeconds / 60)}:${String(safeSeconds % 60).padStart(2, "0")}`;
}

export function searchTracks(items: Track[], query: string) {
  const normalized = query.trim().toLocaleLowerCase();
  if (!normalized) return [];
  return items.filter((track) =>
    [track.title, track.artist, track.album, track.genre].some((value) =>
      value.toLocaleLowerCase().includes(normalized),
    ),
  );
}

export function moveItem<T>(items: T[], from: number, to: number) {
  if (from < 0 || to < 0 || from >= items.length || to >= items.length) return [...items];
  const next = [...items];
  const [moved] = next.splice(from, 1);
  if (moved === undefined) return items;
  next.splice(to, 0, moved);
  return next;
}

export function totalDuration(items: Track[]) {
  return items.reduce((total, track) => total + track.duration, 0);
}

export function uniqueAppend(items: string[], additions: string[]) {
  return [...new Set([...items, ...additions])];
}
import { useEffect, useRef, useState } from "react";
import { useMusic } from "@/context/MusicContext";
import {
  itunesArtworkProvider,
  fetchArtworkForCache,
  type ArtworkCandidate,
} from "@/lib/artwork-provider";
import { TrackArtwork, Artwork } from "@/components/TrackArtwork";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
export function ArtworkDialog() {
  const {
    artworkTrackId,
    setArtworkTrackId,
    resolveTrack,
    updateTrackArtwork,
    removeTrackArtwork,
    settings,
  } = useMusic();
  const track = artworkTrackId ? resolveTrack(artworkTrackId) : undefined;
  const [query, setQuery] = useState("");
  const [candidates, setCandidates] = useState<ArtworkCandidate[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const abort = useRef<AbortController | null>(null);
  useEffect(() => {
    abort.current?.abort();
    setQuery(track ? `${track.artist} ${track.album}` : "");
    setCandidates([]);
    setStatus("");
    setBusy(false);
    return () => abort.current?.abort();
  }, [track?.id]);
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setStatus("");
    try {
      await action();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Artwork could not be saved.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      open={Boolean(track)}
      onOpenChange={(open) => {
        if (!open) setArtworkTrackId(null);
      }}
    >
      <DialogContent className="max-h-[85dvh] overflow-y-auto border-border bg-popover text-popover-foreground sm:rounded-2xl">
        <DialogHeader>
          <DialogTitle>Track artwork</DialogTitle>
          <DialogDescription>
            Embedded art is used first. Confirm a matching internet cover, or upload an override.
            Everything selected is saved locally.
          </DialogDescription>
        </DialogHeader>
        {track && (
          <>
            <div className="flex items-center gap-3">
              <TrackArtwork track={track} className="size-16 rounded-xl object-cover" />
              <div className="min-w-0">
                <p className="truncate font-medium">{track.title}</p>
                <p className="text-xs text-muted-foreground">
                  {track.artworkSource || "No artwork"} · {track.artist}
                </p>
              </div>
            </div>
            <label className="block text-xs text-muted-foreground">
              Upload artwork override
              <input
                aria-label="Upload artwork override"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                className="mt-2 block w-full text-xs"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  void run(async () => {
                    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 8 * 1024 * 1024)
                      throw new Error("Choose a JPG, PNG, or WebP under 8 MB.");
                    const bitmap = await createImageBitmap(file);
                    bitmap.close();
                    await updateTrackArtwork(track.id, file, "manual");
                    setStatus("Artwork saved on this device.");
                  });
                }}
              />
            </label>
            {track.artworkSource && track.artworkSource !== "embedded" && (
              <button
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await removeTrackArtwork(track.id);
                    setStatus("Override removed. Embedded art is restored when available.");
                  })
                }
                className="rounded-full border border-border p-2 text-xs"
              >
                Remove override
              </button>
            )}
            <form
              className="space-y-3 border-t border-border pt-4"
              onSubmit={(e) => {
                e.preventDefault();
                abort.current?.abort();
                const controller = new AbortController();
                abort.current = controller;
                void run(async () => {
                  const results = await itunesArtworkProvider.search(
                    { artist: query, album: "", title: "" },
                    controller.signal,
                  );
                  if (controller.signal.aborted) return;
                  setCandidates(results);
                  setStatus(
                    results.length
                      ? "Confirm a cover only if it matches your music."
                      : "No candidates found. Try another search or upload artwork.",
                  );
                });
              }}
            >
              <label className="block text-xs">
                Artwork search
                <input
                  aria-label="Artwork search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-input bg-card p-3 text-sm"
                />
              </label>
              <button
                disabled={busy || !settings.artworkLookup || !query.trim()}
                className="w-full rounded-full bg-primary p-3 text-sm font-semibold text-primary-foreground disabled:opacity-40"
              >
                {busy ? "Working…" : "Search covers"}
              </button>
              <p className="text-[11px] leading-5 text-muted-foreground">
                Search sends your query to Apple Music / iTunes. Browser access and image downloads
                depend on provider permission; if blocked, use upload. No automatic unrelated
                matches. {settings.artworkLookup ? "" : "Internet lookup is disabled in Settings."}
              </p>
            </form>
            {status && (
              <p role="status" className="text-xs leading-5 text-muted-foreground">
                {status}
              </p>
            )}
            <div className="grid grid-cols-2 gap-3">
              {candidates.map((candidate) => (
                <button
                  key={candidate.id}
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      const blob = await fetchArtworkForCache(candidate);
                      await updateTrackArtwork(track.id, blob, "provider");
                      setStatus("Selected artwork cached on this device.");
                    })
                  }
                  className="rounded-xl border border-border p-2 text-left"
                >
                  <Artwork
                    url={candidate.url}
                    alt={candidate.title}
                    className="aspect-square w-full rounded-lg object-cover"
                  />
                  <span className="mt-2 block truncate text-xs">{candidate.title}</span>
                  <span className="block truncate text-[10px] text-muted-foreground">
                    {candidate.artist}
                  </span>
                  <span className="mt-2 block text-xs text-primary">Use this cover</span>
                </button>
              ))}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
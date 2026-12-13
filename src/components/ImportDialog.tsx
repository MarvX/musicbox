import { useRef, useState } from "react";
import { Check, FolderInput, LoaderCircle, Upload } from "lucide-react";
import { useMusic } from "@/context/MusicContext";
import {
  extractZipAudioFiles,
  getAudioDuration,
  hashAudioFile,
  readAudioMetadata,
  saveAudioFile,
  saveArtworkFile,
  type ImportedTrack,
} from "@/lib/audio-library";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Candidate = { file: File; id: string; duplicate: boolean; folder: string; playlist?: string };
type Phase = "select" | "review" | "importing" | "complete";
export function ImportDialog() {
  const { importOpen, setImportOpen, importedTracks, addImportedTracks, createPlaylist } =
    useMusic();
  const [phase, setPhase] = useState<Phase>("select");
  const [files, setFiles] = useState<Candidate[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [count, setCount] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const cancelled = useRef(false);
  const reset = () => {
    setPhase("select");
    setFiles([]);
    setError("");
    setProgress(0);
  };
  const close = () => {
    cancelled.current = true;
    setImportOpen(false);
    reset();
  };
  const choose = async (selected: FileList | null) => {
    if (!selected?.length) return;
    cancelled.current = false;
    setBusy(true);
    setError("");
    try {
      const expanded: Array<{ file: File; archive?: string }> = [];
      for (const file of Array.from(selected)) {
        if (/\.zip$/i.test(file.name)) {
          const extracted = await extractZipAudioFiles(file);
          expanded.push(
            ...extracted.map((audio) => ({
              file: audio,
              archive: file.name.replace(/\.zip$/i, ""),
            })),
          );
        } else if (/\.(mp3|flac|wav|m4a|aac|ogg|opus|oga|aiff|aif|wma)$/i.test(file.name))
          expanded.push({ file });
      }
      if (!expanded.length)
        throw new Error("Choose supported audio files or a ZIP containing audio.");
      const seen = new Set(importedTracks.map((track) => track.id));
      const candidates: Candidate[] = [];
      for (const { file, archive } of expanded) {
        if (cancelled.current) return;
        const id = `local-${await hashAudioFile(file)}`;
        const parent = (file.webkitRelativePath || file.name).split("/").slice(0, -1).join("/");
        const folder = parent || archive || "Imported";
        candidates.push({
          file,
          id,
          duplicate: seen.has(id),
          folder,
          ...(archive ? { playlist: parent ? `${archive} / ${parent}` : archive } : {}),
        });
        seen.add(id);
      }
      if (!cancelled.current) {
        setFiles(candidates);
        setPhase("review");
      }
    } catch (caught) {
      if (!cancelled.current)
        setError(caught instanceof Error ? caught.message : "Files could not be read.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };
  const start = async () => {
    cancelled.current = false;
    setPhase("importing");
    setError("");
    const added: ImportedTrack[] = [];
    const memberships = new Map<string, string[]>();
    const existing = new Set(importedTracks.map((track) => track.id));
    let currentStage = "starting import";
    let currentTrack = "";
    try {
      for (let index = 0; index < files.length; index++) {
        if (cancelled.current) break;
        const item = files[index]!;
        currentTrack = item.file.name;
        if (!existing.has(item.id)) {
          currentStage = "reading audio metadata";
          const metadata = await readAudioMetadata(item.file);
          currentStage = "checking audio duration";
          const duration = metadata.duration ?? (await getAudioDuration(item.file));
          if (cancelled.current) break;
          const artworkId = `embedded-${item.id}`;
          if (metadata.artwork) {
            currentStage = "saving embedded artwork";
            await saveArtworkFile(artworkId, metadata.artwork);
          }
          currentStage = "saving audio to local browser storage";
          await saveAudioFile(item.id, item.file, item.file.name);
          const basename = item.file.name.split("/").pop() ?? item.file.name;
          added.push({
            id: item.id,
            audioId: item.id,
            sourceName: item.file.name,
            fileSize: item.file.size,
            title: metadata.title || basename.replace(/\\.[^.]+$/, "").replace(/[_-]+/g, " "),
            artist: metadata.artist || "Unknown artist",
            album: metadata.album || item.folder,
            duration,
            cover: "",
            genre: metadata.genre || "Unknown",
            year: metadata.year || new Date().getFullYear(),
            folder: item.folder,
            addedAt: new Date().toISOString().slice(0, 10),
            ...(metadata.artwork
              ? { artworkId, embeddedArtworkId: artworkId, artworkSource: "embedded" as const }
              : {}),
          });
          existing.add(item.id);
          // Commit each completed track: cancellation/failure never leaves saved audio without metadata.
          addImportedTracks([added[added.length - 1]!]);
        }
        if (item.playlist)
          memberships.set(item.playlist, [
            ...new Set([...(memberships.get(item.playlist) ?? []), item.id]),
          ]);
        setProgress(Math.round(((index + 1) / files.length) * 100));
      }
      for (const [name, ids] of memberships)
        createPlaylist(name, "Imported from ZIP · stored on this device", ids);
      setCount(added.length);
      setPhase("complete");
    } catch (caught) {
      const detail = caught instanceof Error ? caught.message : String(caught);
      const where = currentTrack
        ? `Failed while ${currentStage} for “${currentTrack}”.`
        : `Import failed while ${currentStage}.`;
      setError(`${where} ${detail} Completed tracks remain in your library; retry the rest.`);
      setPhase("review");
    }
  };
  return (
    <Dialog
      open={importOpen}
      onOpenChange={(open) => {
        if (!open && phase !== "importing") close();
      }}
    >
      <DialogContent
        className="border-border bg-popover text-popover-foreground sm:max-w-[520px] sm:rounded-3xl"
        showCloseButton={phase !== "importing"}
        onEscapeKeyDown={(e) => {
          if (phase === "importing") e.preventDefault();
        }}
        onPointerDownOutside={(e) => {
          if (phase === "importing") e.preventDefault();
        }}
      >
        <DialogHeader>
          <FolderInput className="mb-3 size-7 text-primary" />
          <DialogTitle>
            {phase === "select"
              ? "Import your music"
              : phase === "review"
                ? "Review tracks"
                : phase === "importing"
                  ? "Adding to your library"
                  : "Import complete"}
          </DialogTitle>
          <DialogDescription>
            Your audio stays in this browser on this device. ZIP folders become playlists; identical
            audio is stored once.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {phase === "select" && (
          <>
            <button
              disabled={busy}
              onClick={() => input.current?.click()}
              className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-input bg-card p-8 text-sm disabled:opacity-60"
            >
              {busy ? (
                <LoaderCircle className="animate-spin text-primary" />
              ) : (
                <Upload className="text-primary" />
              )}
              {busy ? "Reading files…" : "Choose music files or ZIP"}
              <span className="text-xs text-muted-foreground">
                MP3, FLAC, WAV, M4A, OGG and other browser-supported audio
              </span>
            </button>
            <input
              aria-label="Music files"
              ref={input}
              type="file"
              multiple
              accept="audio/*,.zip"
              className="hidden"
              onChange={(e) => void choose(e.target.files)}
            />
            <p className="text-xs leading-5 text-muted-foreground">
              Imports are local, not a backup. Browser storage can be cleared or evicted. Keep your
              original files.
            </p>
          </>
        )}
        {phase === "review" && (
          <>
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {files.map((item, index) => (
                <div key={`${item.id}-${index}`} className="rounded-xl bg-card p-3">
                  <p className="truncate text-sm">{item.file.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {(item.file.size / 1e6).toFixed(1)} MB ·{" "}
                    {item.duplicate ? "Existing audio reused" : "New track"}
                    {item.playlist ? ` · ${item.playlist}` : ""}
                  </p>
                </div>
              ))}
            </div>
            <div className="flex gap-3">
              <button onClick={reset} className="flex-1 rounded-full border border-border p-3">
                Back
              </button>
              <button
                onClick={() => void start()}
                className="flex-1 rounded-full bg-primary p-3 font-semibold text-primary-foreground"
              >
                Import {files.length} {files.length === 1 ? "track" : "tracks"}
              </button>
            </div>
          </>
        )}
        {phase === "importing" && (
          <>
            <p role="status">Saving locally · {progress}%</p>
            <progress
              aria-label="Import progress"
              value={progress}
              max={100}
              className="w-full accent-primary"
            />
            <button
              onClick={() => {
                cancelled.current = true;
              }}
              className="rounded-full border border-border p-3"
            >
              Stop after current track
            </button>
          </>
        )}
        {phase === "complete" && (
          <>
            <Check className="mx-auto size-12 text-primary" />
            <p role="status" className="text-center">
              {count} new {count === 1 ? "track" : "tracks"} saved. Existing audio was reused in new
              playlists.
            </p>
            <button
              onClick={close}
              className="rounded-full bg-primary p-3 font-semibold text-primary-foreground"
            >
              Done
            </button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
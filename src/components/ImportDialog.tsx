import { useRef, useState } from "react";
import { Archive, Check, FileAudio, FolderInput, LoaderCircle, Upload, X } from "lucide-react";

import { useMusic } from "@/context/MusicContext";
import { tracks } from "@/data/music";
import { extractZipAudioFiles, getAudioDuration, saveAudioFile, type ImportedTrack } from "@/lib/audio-library";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type Candidate = { file: File; duplicate: boolean; sourceArchive?: string };
type Phase = "select" | "review" | "importing" | "complete";

function fileSize(size: number) {
  if (size < 1_000_000) return `${(size / 1_000).toFixed(0)} KB`;
  return `${(size / 1_000_000).toFixed(1)} MB`;
}
function titleFromFilename(name: string) {
  return name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || name;
}
function isAudioFile(file: File) {
  return /\.(mp3|flac|wav|m4a|aac|ogg|opus|oga|aiff|aif|wma)$/i.test(file.name);
}

export function ImportDialog() {
  const { importOpen, setImportOpen, importedTracks, addImportedTracks, createPlaylist } = useMusic();
  const [phase, setPhase] = useState<Phase>("select");
  const [files, setFiles] = useState<Candidate[]>([]);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [importedCount, setImportedCount] = useState(0);
  const [readingArchive, setReadingArchive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef(false);

  const reset = () => {
    cancelRef.current = true;
    setPhase("select");
    setFiles([]);
    setProgress(0);
    setError("");
    setImportedCount(0);
    setReadingArchive(false);
  };
  const close = () => {
    setImportOpen(false);
    window.setTimeout(reset, 250);
  };

  const chooseFiles = async (selected: FileList | null) => {
    if (!selected?.length) return;
    setError("");
    setReadingArchive(true);
    try {
      const expanded: Array<{ file: File; sourceArchive?: string }> = [];
      for (const file of Array.from(selected)) {
        if (file.name.toLowerCase().endsWith(".zip")) {
          const extracted = await extractZipAudioFiles(file);
          expanded.push(...extracted.map((audioFile) => ({ file: audioFile, sourceArchive: file.name })));
        } else if (isAudioFile(file)) {
          expanded.push({ file });
        }
      }
      if (!expanded.length) throw new Error("Choose audio files or a ZIP containing supported audio.");
      const seen = new Set<string>();
      const candidates = expanded.map(({ file, sourceArchive }) => {
        const key = `${file.name.toLowerCase()}:${file.size}`;
        const duplicate = seen.has(key) || importedTracks.some(
          (track) => track.sourceName?.toLowerCase() === file.name.toLowerCase() && track.fileSize === file.size,
        );
        seen.add(key);
        return { file, duplicate, sourceArchive };
      });
      setFiles(candidates);
      setPhase("review");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The selected files could not be read.");
    } finally {
      setReadingArchive(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const uniqueFiles = files.filter((item) => !item.duplicate);
  const startImport = async () => {
    if (!uniqueFiles.length) return;
    cancelRef.current = false;
    setPhase("importing");
    setProgress(0);
    setError("");
    const added: ImportedTrack[] = [];
    const archivePlaylists = new Map<string, string[]>();
    try {
      for (let index = 0; index < uniqueFiles.length; index += 1) {
        if (cancelRef.current) return;
        const { file, sourceArchive } = uniqueFiles[index]!;
        const id = `local-${crypto.randomUUID()}`;
        await saveAudioFile(id, file, file.name);
        const duration = await getAudioDuration(file);
        const name = titleFromFilename(file.name);
        const folder = sourceArchive?.replace(/\\.zip$/i, "") || file.webkitRelativePath.split("/").slice(0, -1).pop() || "Imported";
        added.push({
          id,
          audioId: id,
          sourceName: file.name,
          fileSize: file.size,
          title: name,
          artist: "Unknown artist",
          album: folder,
          cover: tracks[0]!.cover,
          duration,
          genre: "Unknown",
          year: new Date(file.lastModified || Date.now()).getFullYear(),
          folder,
          addedAt: new Date().toISOString().slice(0, 10),
        });
        if (sourceArchive) {
          const playlistTracks = archivePlaylists.get(sourceArchive) ?? [];
          playlistTracks.push(id);
          archivePlaylists.set(sourceArchive, playlistTracks);
        }
        setProgress(Math.round(((index + 1) / uniqueFiles.length) * 100));
      }
      if (added.length) addImportedTracks(added);
      for (const [archiveName, trackIds] of archivePlaylists) {
        createPlaylist(archiveName.replace(/\\.zip$/i, ""), "Imported from ZIP archive", trackIds);
      }
      setImportedCount(added.length);
      setPhase("complete");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Import failed. Please try again.");
      setPhase("review");
    }
  };

  return (
    <Dialog open={importOpen} onOpenChange={(open) => { if (!open && phase !== "importing") close(); }}>
      <DialogContent
        onEscapeKeyDown={(event) => { if (phase === "importing") event.preventDefault(); }}
        onPointerDownOutside={(event) => { if (phase === "importing") event.preventDefault(); }}
        className="overflow-hidden border-border bg-popover p-0 text-popover-foreground sm:max-w-[520px] sm:rounded-3xl [&>button]:z-10 [&>button]:text-muted-foreground"
        showCloseButton={phase !== "importing"}
      >
        <div className="p-6 sm:p-7">
          <DialogHeader>
            <div className="mb-4 grid size-11 place-items-center rounded-xl bg-accent text-primary">
              <FolderInput className="size-5" />
            </div>
            <DialogTitle className="text-xl">
              {phase === "select" ? "Import your music" : phase === "review" ? "Review tracks" : phase === "importing" ? "Adding to your library" : "Import complete"}
            </DialogTitle>
            <DialogDescription>
              {phase === "select" ? "Choose audio files or a ZIP archive. Your music is saved in this browser on this device." :
                phase === "review" ? `${files.length} audio tracks found · ${files.filter((item) => item.duplicate).length} duplicates` :
                phase === "importing" ? "Extracting and saving audio files locally…" :
                `${importedCount} ${importedCount === 1 ? "track is" : "tracks are"} now in your library.`}
            </DialogDescription>
          </DialogHeader>

          {phase === "select" && (
            <div className="mt-6">
              <button
                type="button"
                disabled={readingArchive}
                onClick={() => inputRef.current?.click()}
                className="flex w-full flex-col items-center rounded-2xl border border-dashed border-input bg-card/50 px-6 py-9 text-center transition-colors hover:border-primary/40 hover:bg-accent/20 disabled:opacity-60"
              >
                {readingArchive ? <LoaderCircle className="size-6 animate-spin text-primary" /> : <Upload className="size-6 text-primary" strokeWidth={1.6} />}
                <span className="mt-4 text-sm font-medium text-foreground">{readingArchive ? "Reading archive…" : "Choose music files or ZIP"}</span>
                <span className="mt-2 text-xs leading-5 text-muted-foreground">MP3, FLAC, WAV, M4A, AAC, OGG, OPUS, AIFF or WMA<br />ZIP archives with these audio formats are supported</span>
              </button>
              <input ref={inputRef} type="file" multiple accept="audio/*,.zip" className="hidden" onChange={(event) => void chooseFiles(event.target.files)} />
              {error && <p role="alert" className="mt-4 rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs leading-5 text-destructive">{error}</p>}
              <p className="mt-5 text-center text-[10px] leading-4 text-muted-foreground/70">Audio files are kept in this browser's local storage. They do not sync to your other devices yet.</p>
            </div>
          )}

          {phase === "review" && (
            <div className="mt-6">
              <div className="no-scrollbar max-h-[290px] space-y-2 overflow-y-auto">
                {files.map(({ file, duplicate }, index) => (
                  <div key={`${file.name}-${index}`} className={cn("flex items-center gap-3 rounded-xl border p-3", duplicate ? "border-border bg-card/30 opacity-60" : "border-border bg-card")}>
                    <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground">
                      {file.name.toLowerCase().endsWith(".zip") ? <Archive className="size-4" /> : <FileAudio className="size-4" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-foreground">{file.name}</p>
                      <p className="mt-1 text-[11px] text-muted-foreground">{fileSize(file.size)} · Audio</p>
                    </div>
                    {duplicate ? <span className="rounded-full bg-secondary px-2 py-1 text-[9px] font-medium uppercase tracking-wide text-muted-foreground">Duplicate</span> : <Check className="size-4 text-primary" />}
                  </div>
                ))}
              </div>
              {error && <p role="alert" className="mt-3 text-xs text-destructive">{error}</p>}
              <div className="mt-5 flex gap-3">
                <button type="button" onClick={reset} className="h-11 flex-1 rounded-full border border-border text-sm font-medium text-foreground hover:bg-card">Back</button>
                <button type="button" disabled={!uniqueFiles.length} onClick={() => void startImport()} className="h-11 flex-[1.4] rounded-full bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-40">Import {uniqueFiles.length} {uniqueFiles.length === 1 ? "track" : "tracks"}</button>
              </div>
            </div>
          )}

          {phase === "importing" && (
            <div className="mt-8">
              <div className="flex items-end justify-between">
                <span className="text-xs text-muted-foreground">Saving {Math.ceil((progress / 100) * uniqueFiles.length)} of {uniqueFiles.length}</span>
                <span className="text-2xl font-semibold tabular-nums text-foreground">{progress}%</span>
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${progress}%` }} /></div>
              <div className="mt-6 flex items-center gap-3 rounded-xl bg-card p-4"><LoaderCircle className="size-4 animate-spin text-primary" /><p className="text-xs text-muted-foreground">Saving audio and reading track duration</p></div>
              <button type="button" onClick={() => { cancelRef.current = true; setPhase("review"); }} className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-full border border-border text-sm font-medium text-foreground hover:bg-card"><X className="size-4" />Cancel import</button>
            </div>
          )}

          {phase === "complete" && (
            <div className="mt-7 text-center">
              <div className="mx-auto grid size-16 place-items-center rounded-full bg-accent text-primary"><Check className="size-7" /></div>
              <p className="mx-auto mt-5 max-w-xs text-xs leading-6 text-muted-foreground">Your audio files have been saved in this browser and added to your NAVA library.</p>
              <button type="button" onClick={close} className="mt-6 h-11 w-full rounded-full bg-primary text-sm font-semibold text-primary-foreground">Done</button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

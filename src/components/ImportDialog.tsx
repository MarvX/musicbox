import { useEffect, useRef, useState } from "react";
import {
  Archive,
  Check,
  FileAudio,
  FolderInput,
  LoaderCircle,
  Music2,
  Upload,
  X,
} from "lucide-react";

import { useMusic } from "@/context/MusicContext";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type ImportFile = { name: string; size: number; duplicate: boolean; archive: boolean };
type Phase = "select" | "review" | "importing" | "complete";
const sampleFiles: ImportFile[] = [
  { name: "01 Midnight Walk.flac", size: 28400000, duplicate: false, archive: false },
  { name: "02 Open Window.flac", size: 24100000, duplicate: false, archive: false },
  { name: "Midnight Walk (copy).flac", size: 28400000, duplicate: true, archive: false },
];

function fileSize(size: number) {
  return `${(size / 1_000_000).toFixed(1)} MB`;
}

export function ImportDialog() {
  const { importOpen, setImportOpen } = useMusic();
  const [phase, setPhase] = useState<Phase>("select");
  const [files, setFiles] = useState<ImportFile[]>([]);
  const [progress, setProgress] = useState(0);
  const [folderPlaylist, setFolderPlaylist] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (phase !== "importing") return;
    const timer = window.setInterval(() => setProgress((value) => Math.min(100, value + 8)), 260);
    return () => window.clearInterval(timer);
  }, [phase]);
  useEffect(() => {
    if (phase === "importing" && progress === 100) setPhase("complete");
  }, [phase, progress]);

  const reset = () => {
    setPhase("select");
    setFiles([]);
    setProgress(0);
  };
  const close = () => {
    setImportOpen(false);
    window.setTimeout(reset, 250);
  };
  const chooseFiles = (selected: FileList | null) => {
    if (!selected?.length) return;
    const seen = new Set<string>();
    setFiles(
      Array.from(selected).map((file) => {
        const normalized = file.name.toLowerCase();
        const duplicate = seen.has(normalized) || normalized.includes("copy");
        seen.add(normalized);
        return {
          name: file.name,
          size: file.size,
          duplicate,
          archive: normalized.endsWith(".zip"),
        };
      }),
    );
    setPhase("review");
  };
  const uniqueCount = files.filter((file) => !file.duplicate).length;

  return (
    <Dialog
      open={importOpen}
      onOpenChange={(open) => {
        if (!open && phase !== "importing") close();
      }}
    >
      <DialogContent
        onEscapeKeyDown={(event) => {
          if (phase === "importing") event.preventDefault();
        }}
        onPointerDownOutside={(event) => {
          if (phase === "importing") event.preventDefault();
        }}
        className="overflow-hidden border-border bg-popover p-0 text-popover-foreground sm:max-w-[520px] sm:rounded-3xl [&>button]:z-10 [&>button]:text-muted-foreground"
        showCloseButton={phase !== "importing"}
      >
        <div className="p-6 sm:p-7">
          <DialogHeader>
            <div className="mb-4 grid size-11 place-items-center rounded-xl bg-accent text-primary">
              <FolderInput className="size-5" />
            </div>
            <DialogTitle className="text-xl">
              {phase === "select"
                ? "Import your music"
                : phase === "review"
                  ? "Review files"
                  : phase === "importing"
                    ? "Building your library"
                    : "Import complete"}
            </DialogTitle>
            <DialogDescription>
              {phase === "select"
                ? "Choose audio files or a ZIP archive. Nothing leaves your device."
                : phase === "review"
                  ? `${files.length} files selected · ${files.filter((file) => file.duplicate).length} possible duplicate`
                  : phase === "importing"
                    ? "Reading metadata and organizing your collection…"
                    : `${uniqueCount} new ${uniqueCount === 1 ? "track is" : "tracks are"} ready in this prototype.`}
            </DialogDescription>
          </DialogHeader>

          {phase === "select" && (
            <div className="mt-6">
              <button
                onClick={() => inputRef.current?.click()}
                className="flex w-full flex-col items-center rounded-2xl border border-dashed border-input bg-card/50 px-6 py-9 text-center transition-colors hover:border-primary/40 hover:bg-accent/20"
              >
                <Upload className="size-6 text-primary" strokeWidth={1.6} />
                <span className="mt-4 text-sm font-medium text-foreground">Choose music files</span>
                <span className="mt-2 text-xs leading-5 text-muted-foreground">
                  MP3, FLAC, WAV, M4A, OGG, or ZIP
                  <br />
                  Multiple selection supported
                </span>
              </button>
              <input
                ref={inputRef}
                type="file"
                multiple
                accept="audio/*,.zip"
                className="hidden"
                onChange={(event) => chooseFiles(event.target.files)}
              />
              <div className="my-5 flex items-center gap-3">
                <span className="h-px flex-1 bg-border" />
                <span className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
                  Prototype preview
                </span>
                <span className="h-px flex-1 bg-border" />
              </div>
              <button
                onClick={() => {
                  setFiles(sampleFiles);
                  setPhase("review");
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs font-medium text-muted-foreground hover:text-primary"
              >
                <Music2 className="size-4" />
                Try a sample import
              </button>
              <p className="mt-5 text-center text-[10px] leading-4 text-muted-foreground/70">
                Browser file selection and import progress are demonstrated here. Native extraction
                and playback arrive with Flutter.
              </p>
            </div>
          )}

          {phase === "review" && (
            <div className="mt-6">
              <div className="no-scrollbar max-h-[290px] space-y-2 overflow-y-auto">
                {files.map((file, index) => (
                  <div
                    key={`${file.name}-${index}`}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border p-3",
                      file.duplicate
                        ? "border-border bg-card/30 opacity-60"
                        : "border-border bg-card",
                    )}
                  >
                    <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground">
                      {file.archive ? (
                        <Archive className="size-4" />
                      ) : (
                        <FileAudio className="size-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-foreground">{file.name}</p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {fileSize(file.size)}
                        {file.archive ? " · ZIP archive" : " · Audio"}
                      </p>
                    </div>
                    {file.duplicate ? (
                      <span className="rounded-full bg-secondary px-2 py-1 text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
                        Duplicate
                      </span>
                    ) : (
                      <Check className="size-4 text-primary" />
                    )}
                  </div>
                ))}
              </div>
              <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl bg-card p-3">
                <input
                  type="checkbox"
                  checked={folderPlaylist}
                  onChange={(event) => setFolderPlaylist(event.target.checked)}
                  className="size-4 accent-primary"
                />
                <span className="flex-1">
                  <span className="block text-xs font-medium text-foreground">
                    Create playlists from folders
                  </span>
                  <span className="mt-1 block text-[11px] text-muted-foreground">
                    Keep your existing organization
                  </span>
                </span>
              </label>
              <div className="mt-5 flex gap-3">
                <button
                  onClick={reset}
                  className="h-11 flex-1 rounded-full border border-border text-sm font-medium text-foreground hover:bg-card"
                >
                  Back
                </button>
                <button
                  disabled={uniqueCount === 0}
                  onClick={() => {
                    setProgress(0);
                    setPhase("importing");
                  }}
                  className="h-11 flex-[1.4] rounded-full bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-40"
                >
                  Import {uniqueCount} {uniqueCount === 1 ? "file" : "files"}
                </button>
              </div>
            </div>
          )}

          {phase === "importing" && (
            <div className="mt-8">
              <div className="flex items-end justify-between">
                <span className="text-xs text-muted-foreground">
                  Processing {Math.min(uniqueCount, Math.ceil((progress / 100) * uniqueCount))} of{" "}
                  {uniqueCount}
                </span>
                <span className="text-2xl font-semibold tabular-nums text-foreground">
                  {progress}%
                </span>
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="mt-6 flex items-center gap-3 rounded-xl bg-card p-4">
                <LoaderCircle className="size-4 animate-spin text-primary" />
                <p className="text-xs text-muted-foreground">
                  Reading artwork, titles, and folder structure
                </p>
              </div>
              <button
                onClick={close}
                className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-full border border-border text-sm font-medium text-foreground hover:bg-card"
              >
                <X className="size-4" />
                Cancel import
              </button>
            </div>
          )}

          {phase === "complete" && (
            <div className="mt-7 text-center">
              <div className="mx-auto grid size-16 place-items-center rounded-full bg-accent text-primary">
                <Check className="size-7" />
              </div>
              <p className="mx-auto mt-5 max-w-xs text-xs leading-6 text-muted-foreground">
                The review and progress flow is complete. Real file decoding and persistent audio
                import are reserved for the native app.
              </p>
              {folderPlaylist && (
                <p className="mt-3 text-xs font-medium text-primary">
                  Folder playlist preference saved for this preview
                </p>
              )}
              <button
                onClick={close}
                className="mt-6 h-11 w-full rounded-full bg-primary text-sm font-semibold text-primary-foreground"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
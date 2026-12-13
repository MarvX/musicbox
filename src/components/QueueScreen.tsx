import { TrackArtwork, PlaylistArtwork } from "@/components/TrackArtwork";
import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  GripVertical,
  ListMusic,
  Pause,
  Play,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { useMusic } from "@/context/MusicContext";
import { missingTrack } from "@/data/music";
import { formatTime } from "@/lib/music-utils";
import { PlayingIndicator } from "@/components/PlayingIndicator";

export function QueueScreen() {
  const {
    resolveTrack,
    currentTrack,
    isPlaying,
    togglePlay,
    queue,
    setOverlay,
    playTrack,
    removeFromQueue,
    clearQueue,
    reorderQueue,
  } = useMusic();
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  return (
    <div
      className="player-overlay fixed inset-0 z-50 overflow-y-auto bg-background"
      role="dialog"
      aria-modal="true"
      aria-label="Play queue"
    >
      <div className="mx-auto min-h-dvh max-w-2xl px-4 pb-[calc(24px+env(safe-area-inset-bottom))] pt-[calc(12px+env(safe-area-inset-top))] sm:px-7">
        <header className="flex h-12 items-center justify-between">
          <button
            type="button"
            onClick={() => setOverlay("player")}
            className="grid size-11 place-items-center rounded-full text-muted-foreground hover:bg-card hover:text-foreground"
            aria-label="Back to player"
          >
            <ChevronLeft className="size-6" />
          </button>
          <h1 className="text-sm font-semibold text-foreground">Queue</h1>
          <button
            type="button"
            onClick={() => {
              clearQueue();
              toast.success("Queue cleared");
            }}
            disabled={queue.length === 0}
            className="h-9 rounded-full px-3 text-xs font-medium text-muted-foreground hover:bg-card hover:text-foreground disabled:opacity-30"
          >
            Clear
          </button>
        </header>
        <section className="mt-7">
          <h2 className="mb-3 px-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Now playing
          </h2>
          <div className="flex items-center gap-3 rounded-2xl border border-primary/15 bg-accent/30 p-3">
            <TrackArtwork track={currentTrack} alt="" className="size-14 rounded-xl object-cover" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-medium text-primary">{currentTrack.title}</p>
                <PlayingIndicator paused={!isPlaying} />
              </div>
              <p className="mt-1 truncate text-xs text-muted-foreground">{currentTrack.artist}</p>
            </div>
            <button
              onClick={togglePlay}
              className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground"
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? (
                <Pause className="size-4 fill-current" />
              ) : (
                <Play className="ml-0.5 size-4 fill-current" />
              )}
            </button>
          </div>
        </section>
        <section className="mt-8">
          <div className="mb-2 flex items-center justify-between px-2">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Up next
            </h2>
            <span className="text-[11px] text-muted-foreground">{queue.length} tracks</span>
          </div>
          {queue.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-center">
              <ListMusic className="size-7 text-muted-foreground" strokeWidth={1.5} />
              <p className="mt-4 text-sm font-medium text-foreground">Your queue is clear</p>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                Add tracks from any track menu.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {queue.map((id, index) => {
                const track = resolveTrack(id) ?? missingTrack(id);
                return (
                  <div
                    key={`${id}-${index}`}
                    draggable
                    onDragStart={() => setDraggedIndex(index)}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={() => {
                      if (draggedIndex !== null) reorderQueue(draggedIndex, index);
                      setDraggedIndex(null);
                    }}
                    onDragEnd={() => setDraggedIndex(null)}
                    className={`flex items-center gap-1 rounded-xl py-2 pr-1 transition-opacity hover:bg-card ${draggedIndex === index ? "opacity-40" : ""}`}
                  >
                    <GripVertical className="size-4 shrink-0 cursor-grab text-muted-foreground/50" />
                    <button
                      onClick={() => playTrack(id, queue)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <TrackArtwork
                        track={track}
                        alt=""
                        className="size-11 shrink-0 rounded-lg object-cover"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium text-foreground">
                          {track.title}
                        </span>
                        <span className="mt-1 block truncate text-[11px] text-muted-foreground">
                          {track.artist}
                        </span>
                      </span>
                    </button>
                    <span className="hidden text-[11px] tabular-nums text-muted-foreground min-[380px]:block">
                      {formatTime(track.duration)}
                    </span>
                    <div className="flex flex-col">
                      <button
                        onClick={() => reorderQueue(index, index - 1)}
                        disabled={index === 0}
                        className="grid size-5 place-items-center text-muted-foreground hover:text-foreground disabled:opacity-20"
                        aria-label={`Move ${track.title} up`}
                      >
                        <ArrowUp className="size-3" />
                      </button>
                      <button
                        onClick={() => reorderQueue(index, index + 1)}
                        disabled={index === queue.length - 1}
                        className="grid size-5 place-items-center text-muted-foreground hover:text-foreground disabled:opacity-20"
                        aria-label={`Move ${track.title} down`}
                      >
                        <ArrowDown className="size-3" />
                      </button>
                    </div>
                    <button
                      onClick={() => removeFromQueue(id)}
                      className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-destructive"
                      aria-label={`Remove ${track.title} from queue`}
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
        <p className="mt-8 flex items-center justify-center gap-2 text-center text-[11px] text-muted-foreground">
          <Trash2 className="size-3" />
          Drag tracks or use the arrows to reorder
        </p>
      </div>
    </div>
  );
}
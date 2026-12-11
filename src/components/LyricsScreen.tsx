import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, Minus, Pause, Play, Plus, TextQuote } from "lucide-react";

import { useMusic } from "@/context/MusicContext";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/EmptyState";

export function LyricsScreen() {
  const { currentTrack, progress, seek, isPlaying, togglePlay, setOverlay } = useMusic();
  const [offset, setOffset] = useState(0);
  const [showOffset, setShowOffset] = useState(false);
  const lineRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lyrics = currentTrack.lyrics;
  const activeIndex = useMemo(() => {
    if (!lyrics) return -1;
    const adjusted = progress + offset;
    let active = 0;
    lyrics.forEach((line, index) => {
      if (line.time <= adjusted) active = index;
    });
    return active;
  }, [lyrics, offset, progress]);

  useEffect(() => {
    lineRefs.current[activeIndex]?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [activeIndex]);

  return (
    <div
      className="player-overlay fixed inset-0 z-50 bg-background"
      role="dialog"
      aria-modal="true"
      aria-label="Lyrics"
    >
      <div className="mx-auto flex h-dvh max-w-3xl flex-col px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-[calc(12px+env(safe-area-inset-top))] sm:px-8">
        <header className="flex h-12 shrink-0 items-center justify-between">
          <button
            type="button"
            onClick={() => setOverlay("player")}
            className="grid size-11 place-items-center rounded-full text-muted-foreground hover:bg-card hover:text-foreground"
            aria-label="Back to player"
          >
            <ChevronLeft className="size-6" />
          </button>
          <div className="text-center">
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
              Lyrics
            </p>
            <p className="mt-1 max-w-[220px] truncate text-xs font-medium text-foreground">
              {currentTrack.title}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowOffset(!showOffset)}
            className={cn(
              "h-9 rounded-full px-3 text-xs font-medium",
              showOffset ? "bg-accent text-primary" : "text-muted-foreground hover:bg-card",
            )}
          >
            Sync
          </button>
        </header>
        {showOffset && (
          <div className="mt-3 flex shrink-0 items-center justify-between rounded-2xl border border-border bg-card px-4 py-3">
            <div>
              <p className="text-xs font-medium text-foreground">Timing offset</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Move lyrics earlier or later</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setOffset((value) => Math.max(-10, value - 0.5))}
                className="grid size-9 place-items-center rounded-full bg-secondary text-foreground"
                aria-label="Decrease lyric offset"
              >
                <Minus className="size-4" />
              </button>
              <span className="w-12 text-center text-xs tabular-nums text-primary">
                {offset > 0 ? "+" : ""}
                {offset.toFixed(1)}s
              </span>
              <button
                onClick={() => setOffset((value) => Math.min(10, value + 0.5))}
                className="grid size-9 place-items-center rounded-full bg-secondary text-foreground"
                aria-label="Increase lyric offset"
              >
                <Plus className="size-4" />
              </button>
            </div>
          </div>
        )}
        {lyrics ? (
          <>
            <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto py-[26vh] [mask-image:linear-gradient(to_bottom,transparent,black_18%,black_82%,transparent)]">
              <div className="space-y-7">
                {lyrics.map((line, index) => (
                  <button
                    key={`${line.time}-${line.text}`}
                    ref={(element) => {
                      lineRefs.current[index] = element;
                    }}
                    onClick={() => seek(line.time)}
                    className={cn(
                      "block w-full text-left text-[27px] font-semibold leading-[1.25] tracking-[-0.035em] transition-all duration-500 sm:text-[34px]",
                      index === activeIndex
                        ? "text-foreground"
                        : "text-muted-foreground/35 hover:text-muted-foreground/70",
                    )}
                  >
                    {line.text}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-4 rounded-2xl border border-border bg-card p-3">
              <img src={currentTrack.cover} alt="" className="size-11 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-foreground">{currentTrack.title}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{currentTrack.artist}</p>
              </div>
              <button
                type="button"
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
          </>
        ) : (
          <EmptyState
            icon={TextQuote}
            title="No lyrics yet"
            description="Lyrics aren’t available for this track. You can still listen without missing a beat."
            action={
              <button
                onClick={() => setOverlay("player")}
                className="rounded-full bg-secondary px-5 py-2.5 text-sm font-medium text-foreground"
              >
                Back to player
              </button>
            }
          />
        )}
      </div>
    </div>
  );
}
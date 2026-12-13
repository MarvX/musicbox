import { TrackArtwork, PlaylistArtwork } from "@/components/TrackArtwork";
import { Pause, Play, SkipForward } from "lucide-react";

import { useMusic } from "@/context/MusicContext";
import { PlayingIndicator } from "@/components/PlayingIndicator";

export function MiniPlayer() {
  const { currentTrack, isPlaying, togglePlay, nextTrack, progress, setOverlay, overlay } =
    useMusic();
  if (overlay !== "closed") return null;
  const percent = Math.min(100, (progress / (currentTrack.duration || 1)) * 100);

  return (
    <div className="fixed inset-x-3 bottom-[calc(86px+env(safe-area-inset-bottom))] z-40 mx-auto max-w-[640px] lg:inset-x-auto lg:bottom-5 lg:left-28 lg:right-6 lg:max-w-none">
      <div className="relative overflow-hidden rounded-2xl border border-input bg-popover/95 shadow-2xl backdrop-blur-xl">
        <div className="flex h-[66px] items-center gap-3 px-2.5 pr-2">
          <button
            type="button"
            onClick={() => setOverlay("player")}
            className="flex min-w-0 flex-1 items-center gap-3 text-left"
            aria-label="Open now playing"
          >
            <TrackArtwork
              track={currentTrack}
              alt=""
              className="size-12 shrink-0 rounded-xl object-cover"
            />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className="truncate text-[13px] font-medium text-foreground">
                  {currentTrack.title}
                </span>
                <span className="hidden sm:block">
                  <PlayingIndicator paused={!isPlaying} />
                </span>
              </span>
              <span className="mt-1 block truncate text-[11px] text-muted-foreground">
                {currentTrack.artist}
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={togglePlay}
            className="grid size-10 shrink-0 place-items-center rounded-full text-foreground transition-colors hover:bg-secondary pressable"
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? (
              <Pause className="size-5 fill-current" />
            ) : (
              <Play className="ml-0.5 size-5 fill-current" />
            )}
          </button>
          <button
            type="button"
            onClick={nextTrack}
            className="hidden size-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground pressable min-[360px]:grid"
            aria-label="Next track"
          >
            <SkipForward className="size-[18px] fill-current" />
          </button>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-[2px] bg-white/5">
          <div
            className="h-full bg-primary transition-[width] duration-1000 ease-linear"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
    </div>
  );
}
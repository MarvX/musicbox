import { AudioVisualizer } from "@/components/AudioVisualizer";
import { TrackArtwork, PlaylistArtwork } from "@/components/TrackArtwork";
import { useEffect } from "react";
import {
  ChevronDown,
  Heart,
  ListMusic,
  MoreHorizontal,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  TextQuote,
} from "lucide-react";

import { useMusic } from "@/context/MusicContext";
import { formatTime } from "@/lib/music-utils";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";
import { LyricsScreen } from "@/components/LyricsScreen";
import { QueueScreen } from "@/components/QueueScreen";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

export function PlayerScreens() {
  const { overlay, setOverlay } = useMusic();

  useEffect(() => {
    if (overlay === "closed") return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOverlay(overlay === "player" ? "closed" : "player");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [overlay, setOverlay]);

  if (overlay === "closed") return null;
  if (overlay === "lyrics") return <LyricsScreen />;
  if (overlay === "queue") return <QueueScreen />;
  return <NowPlaying />;
}

function NowPlaying() {
  const {
    playbackError,
    volume,
    muted,
    setVolume,
    setMuted,
    setArtworkTrackId,
    currentTrack,
    isPlaying,
    togglePlay,
    nextTrack,
    previousTrack,
    progress,
    seek,
    favorites,
    toggleFavorite,
    shuffle,
    setShuffle,
    repeat,
    cycleRepeat,
    setOverlay,
    playlists,
    addToPlaylist,
  } = useMusic();
  const favorite = favorites.includes(currentTrack.id);

  const shareTrack = async () => {
    const text = `${currentTrack.title} — ${currentTrack.artist} on NAVA`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Track details copied");
    } catch {
      toast.info(text);
    }
  };

  return (
    <div
      className="player-overlay fixed inset-0 z-50 overflow-y-auto bg-background"
      role="dialog"
      aria-modal="true"
      aria-label="Now playing"
    >
      <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-5 pb-[calc(22px+env(safe-area-inset-bottom))] pt-[calc(12px+env(safe-area-inset-top))] sm:px-8">
        <header className="flex h-12 shrink-0 items-center justify-between">
          <button
            type="button"
            onClick={() => setOverlay("closed")}
            className="grid size-11 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-card hover:text-foreground pressable"
            aria-label="Close player"
          >
            <ChevronDown className="size-6" />
          </button>
          <div className="text-center">
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
              Playing from
            </p>
            <p className="mt-1 text-xs font-medium text-foreground">{currentTrack.album}</p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="grid size-11 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
                aria-label="More playback options"
              >
                <MoreHorizontal className="size-5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-56 rounded-xl border-border bg-popover p-1.5"
            >
              {currentTrack.audioId && (
                <DropdownMenuItem onClick={() => setArtworkTrackId(currentTrack.id)}>
                  Change artwork
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={shareTrack} className="rounded-lg py-2.5">
                <Share2 className="size-4" />
                Copy track details
              </DropdownMenuItem>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="rounded-lg py-2.5">
                  <ListMusic className="size-4" />
                  Add to playlist
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="rounded-xl border-border bg-popover p-1.5">
                  {playlists.map((playlist) => (
                    <DropdownMenuItem
                      key={playlist.id}
                      onClick={() => addToPlaylist(playlist.id, currentTrack.id)}
                    >
                      {playlist.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <main className="flex flex-1 flex-col justify-center gap-7 py-5 lg:grid lg:grid-cols-[minmax(300px,480px)_minmax(320px,420px)] lg:items-center lg:justify-center lg:gap-20 lg:py-10">
          <div className="relative mx-auto aspect-square w-full max-w-[350px] shrink-0 overflow-hidden rounded-[22px] bg-secondary artwork-shadow sm:max-w-[400px] lg:max-w-none">
            <TrackArtwork
              track={currentTrack}
              priority
              alt={`${currentTrack.album} album artwork`}
              className="size-full object-cover"
            />
          </div>
          <section className="mx-auto w-full max-w-[460px]">
            <div className="flex items-center gap-4">
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-[25px] font-semibold tracking-[-0.035em] text-foreground sm:text-[28px]">
                  {currentTrack.title}
                </h1>
                <p className="mt-1.5 truncate text-sm text-muted-foreground">
                  {currentTrack.artist}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleFavorite(currentTrack.id)}
                className={cn(
                  "grid size-11 shrink-0 place-items-center rounded-full transition-colors pressable",
                  favorite
                    ? "text-primary"
                    : "text-muted-foreground hover:bg-card hover:text-foreground",
                )}
                aria-label={favorite ? "Remove from favorites" : "Add to favorites"}
              >
                <Heart className={cn("size-[22px]", favorite && "fill-current")} />
              </button>
            </div>
            {playbackError && (
              <p role="alert" className="mt-4 text-xs text-destructive">
                {playbackError}
              </p>
            )}
            {!currentTrack.audioId && (
              <p className="mt-4 text-xs text-muted-foreground">
                Design sample · import your music for real playback.
              </p>
            )}
            <AudioVisualizer />
            <div className="mt-6">
              <Slider
                value={[progress]}
                min={0}
                max={currentTrack.duration}
                step={1}
                onValueChange={(value) => seek(value[0] ?? 0)}
                aria-label="Playback position"
                className="h-5 [&_[data-slot=slider-track]]:h-1 [&_[data-slot=slider-thumb]]:size-3 [&_[data-slot=slider-thumb]]:border-0 [&_[data-slot=slider-thumb]]:bg-primary"
              />
              <div className="-mt-0.5 flex justify-between text-[10px] font-medium tabular-nums text-muted-foreground">
                <span>{formatTime(progress)}</span>
                <span>{formatTime(currentTrack.duration)}</span>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShuffle(!shuffle)}
                className={cn(
                  "relative grid size-11 place-items-center rounded-full pressable",
                  shuffle ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
                aria-label={shuffle ? "Disable shuffle" : "Enable shuffle"}
              >
                <Shuffle className="size-[19px]" />
                {shuffle && <span className="absolute bottom-1 size-1 rounded-full bg-primary" />}
              </button>
              <button
                type="button"
                onClick={previousTrack}
                className="grid size-12 place-items-center rounded-full text-foreground pressable"
                aria-label="Previous track"
              >
                <SkipBack className="size-6 fill-current" />
              </button>
              <button
                type="button"
                onClick={togglePlay}
                className="grid size-[62px] place-items-center rounded-full bg-primary text-primary-foreground transition-transform hover:scale-[1.025] pressable"
                aria-label={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? (
                  <Pause className="size-6 fill-current" />
                ) : (
                  <Play className="ml-1 size-7 fill-current" />
                )}
              </button>
              <button
                type="button"
                onClick={nextTrack}
                className="grid size-12 place-items-center rounded-full text-foreground pressable"
                aria-label="Next track"
              >
                <SkipForward className="size-6 fill-current" />
              </button>
              <button
                type="button"
                onClick={cycleRepeat}
                className={cn(
                  "relative grid size-11 place-items-center rounded-full pressable",
                  repeat !== "off" ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
                aria-label={`Repeat: ${repeat}`}
              >
                {repeat === "one" ? (
                  <Repeat1 className="size-[19px]" />
                ) : (
                  <Repeat className="size-[19px]" />
                )}
                {repeat !== "off" && (
                  <span className="absolute bottom-1 size-1 rounded-full bg-primary" />
                )}
              </button>
            </div>
            <div className="mt-5 flex items-center gap-3">
              <button
                onClick={() => setMuted(!muted)}
                className="rounded-full border border-border px-3 py-2 text-xs"
                aria-label={muted ? "Unmute" : "Mute"}
              >
                {muted ? "Unmute" : "Mute"}
              </button>
              <label className="flex flex-1 items-center gap-3 text-xs text-muted-foreground">
                Volume
                <input
                  aria-label="Volume"
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="min-w-0 flex-1"
                />
                <span>{muted ? "Muted" : `${Math.round(volume * 100)}%`}</span>
              </label>
            </div>
            <div className="mt-5 grid grid-cols-3 border-t border-border pt-3">
              <button
                type="button"
                onClick={() => setOverlay("lyrics")}
                className="flex h-11 items-center justify-center gap-2 rounded-xl text-xs font-medium text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
              >
                <TextQuote className="size-4" />
                Lyrics
              </button>
              <button
                type="button"
                onClick={() => setOverlay("queue")}
                className="flex h-11 items-center justify-center gap-2 rounded-xl text-xs font-medium text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
              >
                <ListMusic className="size-4" />
                Queue
              </button>
              <button
                type="button"
                onClick={shareTrack}
                className="flex h-11 items-center justify-center gap-2 rounded-xl text-xs font-medium text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
              >
                <SlidersHorizontal className="size-4" />
                Share
              </button>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
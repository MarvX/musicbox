import { TrackArtwork, PlaylistArtwork } from "@/components/TrackArtwork";
import { Heart, ListEnd, ListMusic, MoreHorizontal, Play, Trash2 } from "lucide-react";

import { useMusic } from "@/context/MusicContext";
import type { Track } from "@/data/music";
import { formatTime } from "@/lib/music-utils";
import { cn } from "@/lib/utils";
import { PlayingIndicator } from "@/components/PlayingIndicator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type TrackRowProps = {
  track: Track;
  contextIds?: string[];
  index?: number;
  showAlbum?: boolean;
  onRemove?: () => void;
  trailing?: React.ReactNode;
  className?: string;
};

export function TrackRow({
  track,
  contextIds,
  index,
  showAlbum = false,
  onRemove,
  trailing,
  className,
}: TrackRowProps) {
  const {
    setArtworkTrackId,
    currentTrackId,
    isPlaying,
    playTrack,
    favorites,
    toggleFavorite,
    addToQueue,
    playlists,
    addToPlaylist,
  } = useMusic();
  const active = currentTrackId === track.id;
  const favorite = favorites.includes(track.id);

  return (
    <div
      className={cn(
        "group flex min-h-[68px] items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-card sm:px-3",
        className,
      )}
    >
      {index !== undefined && (
        <span className="w-5 shrink-0 text-center text-xs tabular-nums text-muted-foreground">
          {index + 1}
        </span>
      )}
      <button
        type="button"
        onClick={() => playTrack(track.id, contextIds)}
        className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-secondary pressable"
        aria-label={`Play ${track.title} by ${track.artist}`}
      >
        <TrackArtwork track={track} alt="" className="size-full object-cover" />
        <span className="absolute inset-0 flex items-center justify-center bg-background/45 opacity-0 transition-opacity group-hover:opacity-100">
          <Play className="size-4 fill-foreground text-foreground" />
        </span>
      </button>
      <button
        type="button"
        onClick={() => playTrack(track.id, contextIds)}
        className="min-w-0 flex-1 text-left"
      >
        <span className="flex items-center gap-2">
          <span
            className={cn(
              "truncate text-[14px] font-medium",
              active ? "text-primary" : "text-foreground",
            )}
          >
            {track.title}
          </span>
          {active && <PlayingIndicator paused={!isPlaying} />}
        </span>
        <span className="mt-1 block truncate text-xs text-muted-foreground">
          {track.artist}
          {showAlbum ? ` · ${track.album}` : ""}
        </span>
      </button>
      <span className="hidden text-xs tabular-nums text-muted-foreground sm:block">
        {formatTime(track.duration)}
      </span>
      {trailing}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            aria-label={`Options for ${track.title}`}
          >
            <MoreHorizontal className="size-[18px]" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-56 rounded-xl border-border bg-popover p-1.5 text-popover-foreground"
        >
          {track.audioId && (
            <DropdownMenuItem onClick={() => setArtworkTrackId(track.id)}>
              Change artwork
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={() => toggleFavorite(track.id)} className="rounded-lg py-2.5">
            <Heart className={cn("size-4", favorite && "fill-primary text-primary")} />
            {favorite ? "Remove from favorites" : "Add to favorites"}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => addToQueue(track.id)} className="rounded-lg py-2.5">
            <ListEnd className="size-4" />
            Add to queue
          </DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="rounded-lg py-2.5">
              <ListMusic className="size-4" />
              Add to playlist
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-48 rounded-xl border-border bg-popover p-1.5">
              {playlists.length === 0 ? (
                <DropdownMenuItem disabled>No playlists yet</DropdownMenuItem>
              ) : (
                playlists.map((playlist) => (
                  <DropdownMenuItem
                    key={playlist.id}
                    onClick={() => addToPlaylist(playlist.id, track.id)}
                    className="rounded-lg py-2.5"
                  >
                    {playlist.name}
                  </DropdownMenuItem>
                ))
              )}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          {onRemove && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={onRemove}
                className="rounded-lg py-2.5 text-destructive focus:text-destructive"
              >
                <Trash2 className="size-4" />
                Remove from list
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
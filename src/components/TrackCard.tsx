import { TrackArtwork, PlaylistArtwork } from "@/components/TrackArtwork";
import { Play } from "lucide-react";

import { useMusic } from "@/context/MusicContext";
import type { Track } from "@/data/music";
import { cn } from "@/lib/utils";

export function TrackCard({
  track,
  contextIds,
  className,
}: {
  track: Track;
  contextIds?: string[];
  className?: string;
}) {
  const { playTrack } = useMusic();
  return (
    <button
      type="button"
      onClick={() => playTrack(track.id, contextIds)}
      className={cn("group w-[142px] shrink-0 text-left pressable sm:w-[164px]", className)}
    >
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-secondary artwork-shadow">
        <TrackArtwork
          track={track}
          alt={`${track.album} artwork`}
          className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.025]"
        />
        <span className="absolute bottom-2.5 right-2.5 grid size-9 translate-y-1 place-items-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-lg transition-all group-hover:translate-y-0 group-hover:opacity-100">
          <Play className="ml-0.5 size-4 fill-current" />
        </span>
      </div>
      <h3 className="mt-3 truncate text-sm font-medium text-foreground">{track.title}</h3>
      <p className="mt-1 truncate text-xs text-muted-foreground">{track.artist}</p>
    </button>
  );
}
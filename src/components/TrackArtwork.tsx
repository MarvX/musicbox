import { useEffect, useState } from "react";
import { Music2 } from "lucide-react";
import type { Playlist, Track } from "@/data/music";
import { useMusic } from "@/context/MusicContext";
import { cn } from "@/lib/utils";
export function Artwork({
  url,
  alt = "",
  className,
  priority = false,
}: {
  url: string;
  alt?: string;
  className?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [url]);
  if (!url || failed)
    return (
      <span
        role={alt ? "img" : undefined}
        aria-label={alt || undefined}
        aria-hidden={!alt}
        className={cn(
          "inline-flex items-center justify-center bg-secondary text-muted-foreground",
          className,
        )}
      >
        <Music2 className="size-1/3 max-h-16 max-w-16" strokeWidth={1} />
      </span>
    );
  return (
    <img
      src={url}
      alt={alt}
      className={className}
      width={600}
      height={600}
      decoding="async"
      {...(priority ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
      onError={() => setFailed(true)}
    />
  );
}
export function TrackArtwork({
  track,
  ...props
}: {
  track: Track;
  className?: string;
  alt?: string;
  priority?: boolean;
}) {
  const { getArtworkUrl } = useMusic();
  return <Artwork url={getArtworkUrl(track)} {...props} />;
}
export function PlaylistArtwork({
  playlist,
  ...props
}: {
  playlist: Playlist;
  className?: string;
  alt?: string;
  priority?: boolean;
}) {
  const { resolveTrack, getArtworkUrl } = useMusic();
  const member = playlist.trackIds.map(resolveTrack).find((track) => track && getArtworkUrl(track));
  return <Artwork url={member ? getArtworkUrl(member) : playlist.cover} {...props} />;
}
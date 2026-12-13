import { TrackArtwork, PlaylistArtwork } from "@/components/TrackArtwork";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ChevronRight, Heart, Pause, Play, Sparkles } from "lucide-react";

import { useMusic } from "@/context/MusicContext";
import { featuredPlaylist, missingTrack } from "@/data/music";
import { formatTime } from "@/lib/music-utils";
import { PageHeader } from "@/components/PageHeader";
import { SectionHeading } from "@/components/SectionHeading";
import { TrackCard } from "@/components/TrackCard";
import { TrackRow } from "@/components/TrackRow";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Home — NAVA" },
      {
        name: "description",
        content: "Return to your music with NAVA, a calm and personal offline-first music player.",
      },
      { property: "og:title", content: "Home — NAVA" },
      { property: "og:description", content: "Your personal music, right where you left it." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: featuredPlaylist.cover },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: featuredPlaylist.cover },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const {
    allTracks,
    resolveTrack,
    currentTrack,
    progress,
    isPlaying,
    togglePlay,
    recentlyPlayed,
    favorites,
    playTrack,
    setOverlay,
  } = useMusic();
  const recent = recentlyPlayed.map((id) => resolveTrack(id) ?? missingTrack(id)).slice(0, 6);
  const recentAdded = [...allTracks].sort((a, b) => b.addedAt.localeCompare(a.addedAt)).slice(0, 4);
  const favoriteTracks = favorites
    .slice(-3)
    .reverse()
    .map((id) => resolveTrack(id) ?? missingTrack(id));

  return (
    <div className="page-enter mx-auto max-w-[1180px] px-5 pb-56 pt-[calc(22px+env(safe-area-inset-top))] sm:px-8 lg:pb-32 lg:pt-8">
      <PageHeader
        brand
        title="Home"
        action={
          <Link
            to="/settings"
            className="grid size-11 place-items-center rounded-full border border-border bg-card text-xs font-semibold text-subtle-foreground transition-colors hover:border-primary/30 pressable"
            aria-label="Open profile and settings"
          >
            EM
          </Link>
        }
      />
      <section className="mb-8 mt-8 sm:mt-10">
        <p className="text-sm text-muted-foreground">Good evening, Ehsan</p>
        <h1 className="mt-2 max-w-md text-[29px] font-semibold leading-[1.14] tracking-[-0.045em] text-foreground sm:text-[34px]">
          Make space for sound.
        </h1>
      </section>

      <section>
        <SectionHeading
          title="Recently played"
          action={
            <Link
              to="/library"
              className="flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
            >
              View all
              <ChevronRight className="size-3.5" />
            </Link>
          }
        />
        <div className="no-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5 pb-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-6 lg:gap-5 lg:overflow-visible lg:px-0">
          {recent.map((track) => (
            <TrackCard
              key={track.id}
              track={track}
              contextIds={recent.map((item) => item.id)}
              className="lg:w-full"
            />
          ))}
        </div>
      </section>

      <div className="mt-9 grid gap-8 lg:grid-cols-2">
        <section>
          <SectionHeading title="Continue listening" />
          <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-4 sm:p-5">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setOverlay("player")}
                className="relative size-[92px] shrink-0 overflow-hidden rounded-xl sm:size-[108px]"
              >
                <TrackArtwork
                  track={currentTrack}
                  alt={`${currentTrack.album} artwork`}
                  className="size-full object-cover"
                />
              </button>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
                  Resume album
                </p>
                <h3 className="mt-2 truncate text-base font-semibold text-foreground">
                  {currentTrack.title}
                </h3>
                <p className="mt-1 truncate text-xs text-muted-foreground">
                  {currentTrack.artist} · {currentTrack.album}
                </p>
                <p className="mt-3 text-[11px] tabular-nums text-muted-foreground">
                  {formatTime(progress)} of {formatTime(currentTrack.duration)}
                </p>
              </div>
              <button
                onClick={togglePlay}
                className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground pressable"
                aria-label={isPlaying ? "Pause" : "Continue playing"}
              >
                {isPlaying ? (
                  <Pause className="size-4 fill-current" />
                ) : (
                  <Play className="ml-0.5 size-4 fill-current" />
                )}
              </button>
            </div>
            <div className="mt-4 h-1 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${(progress / (currentTrack.duration || 1)) * 100}%` }}
              />
            </div>
          </div>
        </section>

        <section>
          <SectionHeading
            title="Made for this moment"
            action={<Sparkles className="size-4 text-primary" />}
          />
          <button
            onClick={() => playTrack(featuredPlaylist.trackIds[0]!, featuredPlaylist.trackIds)}
            className="group flex w-full items-center gap-4 rounded-2xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/20 sm:p-5"
          >
            <img
              src={featuredPlaylist.cover}
              alt="Midnight reflections playlist artwork"
              className="size-[92px] shrink-0 rounded-xl object-cover sm:size-[108px]"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Featured playlist
              </p>
              <h3 className="mt-2 text-base font-semibold text-foreground">
                {featuredPlaylist.title}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                {featuredPlaylist.description}
              </p>
              <span className="mt-3 flex items-center gap-1.5 text-xs font-medium text-primary">
                Play collection
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
              </span>
            </div>
          </button>
        </section>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <section>
          <SectionHeading
            title="Recently added"
            action={
              <Link
                to="/library"
                className="text-xs font-medium text-muted-foreground hover:text-primary"
              >
                Library
              </Link>
            }
          />
          <div className="divide-y divide-border/60">
            {recentAdded.map((track) => (
              <TrackRow
                key={track.id}
                track={track}
                contextIds={recentAdded.map((item) => item.id)}
              />
            ))}
          </div>
        </section>
        <section>
          <SectionHeading
            title="Favorite tracks"
            action={
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Heart className="size-3.5" />
                {favorites.length}
              </span>
            }
          />
          <div className="divide-y divide-border/60">
            {favoriteTracks.map((track) => (
              <TrackRow key={track.id} track={track} contextIds={favorites} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
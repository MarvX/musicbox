import { TrackArtwork, PlaylistArtwork } from "@/components/TrackArtwork";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, ListMusic, Plus } from "lucide-react";

import { useMusic } from "@/context/MusicContext";
import { missingTrack } from "@/data/music";
import { PageHeader } from "@/components/PageHeader";
import { CreatePlaylistDialog } from "@/components/CreatePlaylistDialog";
import { EmptyState } from "@/components/EmptyState";
import { totalDuration, formatTime } from "@/lib/music-utils";

export const Route = createFileRoute("/playlists")({
  head: () => ({
    meta: [
      { title: "Playlists — NAVA" },
      { name: "description", content: "Create and shape personal playlists in NAVA." },
      { property: "og:title", content: "Playlists — NAVA" },
      { property: "og:description", content: "Collections made by you, for every kind of moment." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PlaylistsPage,
});

function PlaylistsPage() {
  const { playlists, playTrack, resolveTrack, allTracks } = useMusic();
  const [createOpen, setCreateOpen] = useState(false);
  return (
    <div className="page-enter mx-auto max-w-[1100px] px-5 pb-56 pt-[calc(22px+env(safe-area-inset-top))] sm:px-8 lg:pb-32 lg:pt-8">
      <PageHeader
        title="Playlists"
        subtitle="Collections for every kind of moment."
        action={
          <button
            onClick={() => setCreateOpen(true)}
            className="flex h-11 items-center gap-2 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground pressable"
          >
            <Plus className="size-4" />
            New
          </button>
        }
      />
      {playlists.length === 0 ? (
        <EmptyState
          icon={ListMusic}
          title="Start your first collection"
          description="Bring songs together for a mood, a moment, or no reason at all."
          action={
            <button
              onClick={() => setCreateOpen(true)}
              className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Create playlist
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {playlists.map((playlist) => {
            const playlistTracks = playlist.trackIds.map(
              (id) => resolveTrack(id) ?? missingTrack(id),
            );
            return (
              <article
                key={playlist.id}
                className="group relative overflow-hidden rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/20"
              >
                <Link
                  to="/playlists/$playlistId"
                  params={{ playlistId: playlist.id }}
                  className="block"
                >
                  <div className="relative aspect-[1.25] overflow-hidden rounded-xl bg-secondary">
                    <PlaylistArtwork
                      playlist={playlist}
                      alt={`${playlist.name} artwork`}
                      className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-background/65 p-3 backdrop-blur-md">
                      <span className="text-[11px] text-foreground">
                        {playlist.trackIds.length} tracks
                      </span>
                      <span className="text-[11px] tabular-nums text-muted-foreground">
                        {formatTime(totalDuration(playlistTracks))}
                      </span>
                    </div>
                  </div>
                  <h2 className="mt-4 truncate text-base font-semibold text-foreground">
                    {playlist.name}
                  </h2>
                  <p className="mt-1.5 line-clamp-1 text-xs text-muted-foreground">
                    {playlist.description}
                  </p>
                </Link>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <button
                    onClick={() =>
                      playlist.trackIds[0] && playTrack(playlist.trackIds[0], playlist.trackIds)
                    }
                    disabled={playlist.trackIds.length === 0}
                    className="text-xs font-medium text-primary disabled:text-muted-foreground"
                  >
                    Play playlist
                  </button>
                  <Link
                    to="/playlists/$playlistId"
                    params={{ playlistId: playlist.id }}
                    className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                    aria-label={`Open ${playlist.name}`}
                  >
                    <ChevronRight className="size-4" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <div className="mt-8 rounded-2xl border border-dashed border-border p-5 text-center">
        <p className="text-xs leading-5 text-muted-foreground">
          {allTracks.length} tracks (including design samples) are available to add to any playlist.
        </p>
      </div>
      <CreatePlaylistDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
import { TrackArtwork, PlaylistArtwork } from "@/components/TrackArtwork";
import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  ListMusic,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  Shuffle,
  Trash2,
} from "lucide-react";

import { useMusic } from "@/context/MusicContext";
import { missingTrack } from "@/data/music";
import { formatTime, totalDuration } from "@/lib/music-utils";
import { TrackRow } from "@/components/TrackRow";
import { EmptyState } from "@/components/EmptyState";
import { CreatePlaylistDialog } from "@/components/CreatePlaylistDialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const Route = createFileRoute("/playlists_/$playlistId")({
  head: () => ({
    meta: [
      { title: "Playlist — NAVA" },
      { name: "description", content: "Play and arrange a personal NAVA playlist." },
      { property: "og:title", content: "Playlist — NAVA" },
      { property: "og:description", content: "A personal collection, arranged your way." },
      { property: "og:type", content: "music.playlist" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PlaylistDetailPage,
});

function PlaylistDetailPage() {
  const { playlistId } = Route.useParams();
  const navigate = useNavigate();
  const {
    resolveTrack,
    playlists,
    currentTrackId,
    isPlaying,
    togglePlay,
    playTrack,
    setShuffle,
    removeFromPlaylist,
    reorderPlaylist,
    deletePlaylist,
  } = useMusic();
  const playlist = playlists.find((item) => item.id === playlistId);
  const [editOpen, setEditOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  if (!playlist)
    return (
      <div className="mx-auto max-w-xl px-5 pt-10">
        <EmptyState
          icon={ListMusic}
          title="Playlist not found"
          description="It may have been deleted or moved."
          action={
            <Link
              to="/playlists"
              className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Back to playlists
            </Link>
          }
        />
      </div>
    );
  const playlistTracks = playlist.trackIds.map((id) => resolveTrack(id) ?? missingTrack(id));
  const activeInPlaylist = playlist.trackIds.includes(currentTrackId);

  return (
    <div className="page-enter mx-auto max-w-[1000px] px-5 pb-56 pt-[calc(16px+env(safe-area-inset-top))] sm:px-8 lg:pb-32 lg:pt-7">
      <div className="flex items-center justify-between">
        <Link
          to="/playlists"
          className="grid size-11 place-items-center rounded-full text-muted-foreground hover:bg-card hover:text-foreground"
          aria-label="Back to playlists"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Playlist
        </p>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="grid size-11 place-items-center rounded-full text-muted-foreground hover:bg-card hover:text-foreground"
              aria-label="Playlist options"
            >
              <MoreHorizontal className="size-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="rounded-xl border-border bg-popover">
            <DropdownMenuItem onClick={() => setEditOpen(true)}>Edit details</DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={() => {
                deletePlaylist(playlist.id);
                void navigate({ to: "/playlists" });
              }}
            >
              <Trash2 className="size-4" />
              Delete playlist
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <section className="mt-5 flex flex-col items-center text-center sm:flex-row sm:items-end sm:gap-7 sm:text-left">
        <PlaylistArtwork
          playlist={playlist}
          alt={`${playlist.name} artwork`}
          className="aspect-square w-[210px] rounded-2xl object-cover artwork-shadow sm:w-[190px] lg:w-[220px]"
        />
        <div className="mt-6 sm:mt-0 sm:flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">
            Your collection
          </p>
          <h1 className="mt-2 text-[29px] font-semibold tracking-[-0.045em] text-foreground sm:text-[36px]">
            {playlist.name}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground sm:mx-0">
            {playlist.description}
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            {playlist.trackIds.length} tracks · {formatTime(totalDuration(playlistTracks))}
          </p>
        </div>
      </section>
      <div className="mt-7 flex items-center gap-3 border-b border-border pb-6">
        <button
          onClick={() =>
            activeInPlaylist
              ? togglePlay()
              : playlist.trackIds[0] && playTrack(playlist.trackIds[0], playlist.trackIds)
          }
          disabled={playlist.trackIds.length === 0}
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground pressable disabled:opacity-40 sm:flex-none sm:px-7"
        >
          {activeInPlaylist && isPlaying ? (
            <Pause className="size-4 fill-current" />
          ) : (
            <Play className="size-4 fill-current" />
          )}
          {activeInPlaylist && isPlaying ? "Pause" : "Play"}
        </button>
        <button
          onClick={() => {
            if (playlist.trackIds.length) {
              setShuffle(true);
              const id = playlist.trackIds[Math.floor(Math.random() * playlist.trackIds.length)]!;
              playTrack(id, playlist.trackIds);
            }
          }}
          disabled={playlist.trackIds.length === 0}
          className="grid size-12 place-items-center rounded-full border border-border bg-card text-muted-foreground hover:text-primary disabled:opacity-40"
          aria-label="Shuffle playlist"
        >
          <Shuffle className="size-[18px]" />
        </button>
        <button
          onClick={() => setAddOpen(true)}
          className="flex h-12 items-center justify-center gap-2 rounded-full border border-border bg-card px-4 text-xs font-medium text-foreground hover:border-primary/25"
        >
          <Plus className="size-4" />
          Add tracks
        </button>
      </div>
      {playlistTracks.length === 0 ? (
        <EmptyState
          icon={ListMusic}
          title="This playlist is ready for music"
          description="Add a few tracks from your library and make it yours."
          action={
            <button
              onClick={() => setAddOpen(true)}
              className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Add tracks
            </button>
          }
        />
      ) : (
        <div className="mt-4 divide-y divide-border/60">
          {playlistTracks.map((track, index) => (
            <div
              key={track.id}
              draggable
              onDragStart={() => setDraggedIndex(index)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (draggedIndex !== null) reorderPlaylist(playlist.id, draggedIndex, index);
                setDraggedIndex(null);
              }}
              className={draggedIndex === index ? "opacity-40" : ""}
            >
              <TrackRow
                track={track}
                index={index}
                contextIds={playlist.trackIds}
                onRemove={() => removeFromPlaylist(playlist.id, track.id)}
                trailing={
                  <span className="hidden flex-col sm:flex">
                    <button
                      onClick={() => reorderPlaylist(playlist.id, index, index - 1)}
                      disabled={index === 0}
                      className="grid size-5 place-items-center text-muted-foreground disabled:opacity-20"
                      aria-label={`Move ${track.title} up`}
                    >
                      <ArrowUp className="size-3" />
                    </button>
                    <button
                      onClick={() => reorderPlaylist(playlist.id, index, index + 1)}
                      disabled={index === playlistTracks.length - 1}
                      className="grid size-5 place-items-center text-muted-foreground disabled:opacity-20"
                      aria-label={`Move ${track.title} down`}
                    >
                      <ArrowDown className="size-3" />
                    </button>
                  </span>
                }
              />
            </div>
          ))}
        </div>
      )}
      <CreatePlaylistDialog open={editOpen} onOpenChange={setEditOpen} playlistId={playlist.id} />
      <AddTracksDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        playlistId={playlist.id}
        existingIds={playlist.trackIds}
      />
    </div>
  );
}

function AddTracksDialog({
  open,
  onOpenChange,
  playlistId,
  existingIds,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playlistId: string;
  existingIds: string[];
}) {
  const { addToPlaylist, allTracks } = useMusic();
  const [selected, setSelected] = useState<string[]>([]);
  const available = allTracks.filter((track) => !existingIds.includes(track.id));
  const close = () => {
    setSelected([]);
    onOpenChange(false);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) setSelected([]);
        onOpenChange(value);
      }}
    >
      <DialogContent className="flex max-h-[80dvh] flex-col border-border bg-popover text-popover-foreground sm:rounded-2xl">
        <DialogHeader>
          <DialogTitle>Add tracks</DialogTitle>
          <DialogDescription>Select songs from your local library.</DialogDescription>
        </DialogHeader>
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
          {available.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Your whole library is already in this playlist.
            </p>
          ) : (
            available.map((track) => {
              const checked = selected.includes(track.id);
              return (
                <button
                  key={track.id}
                  onClick={() =>
                    setSelected((current) =>
                      checked ? current.filter((id) => id !== track.id) : [...current, track.id],
                    )
                  }
                  className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-secondary"
                >
                  <TrackArtwork track={track} alt="" className="size-11 rounded-lg object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{track.title}</span>
                    <span className="mt-1 block truncate text-xs text-muted-foreground">
                      {track.artist}
                    </span>
                  </span>
                  <span
                    className={`grid size-6 place-items-center rounded-full border ${checked ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}
                  >
                    {checked && <Check className="size-3.5" />}
                  </span>
                </button>
              );
            })
          )}
        </div>
        <button
          disabled={selected.length === 0}
          onClick={() => {
            selected.forEach((id) => addToPlaylist(playlistId, id));
            close();
          }}
          className="h-11 shrink-0 rounded-full bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-40"
        >
          Add {selected.length || ""} {selected.length === 1 ? "track" : "tracks"}
        </button>
      </DialogContent>
    </Dialog>
  );
}
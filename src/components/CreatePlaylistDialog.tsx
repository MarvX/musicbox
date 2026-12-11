import { useEffect, useState } from "react";

import { useMusic } from "@/context/MusicContext";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function CreatePlaylistDialog({
  open,
  onOpenChange,
  playlistId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playlistId?: string;
}) {
  const { playlists, createPlaylist, renamePlaylist } = useMusic();
  const editing = playlistId ? playlists.find((playlist) => playlist.id === playlistId) : undefined;
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (open) {
      setName(editing?.name ?? "");
      setDescription(editing?.description ?? "");
    }
  }, [editing, open]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    if (editing) renamePlaylist(editing.id, name.trim(), description.trim());
    else createPlaylist(name.trim(), description.trim() || undefined);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-popover text-popover-foreground sm:rounded-2xl">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit playlist" : "New playlist"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Refine the details of your collection."
                : "Give your new collection a name and a mood."}
            </DialogDescription>
          </DialogHeader>
          <div className="my-6 grid gap-4">
            <label className="grid gap-2 text-xs font-medium text-muted-foreground">
              Name
              <input
                autoFocus
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Sunday stillness"
                maxLength={50}
                className="h-12 rounded-xl border border-input bg-secondary px-4 text-sm font-normal text-foreground outline-none placeholder:text-muted-foreground/60 focus:border-primary/50"
              />
            </label>
            <label className="grid gap-2 text-xs font-medium text-muted-foreground">
              Description <span className="font-normal">(optional)</span>
              <input
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Songs for a slower pace"
                maxLength={100}
                className="h-12 rounded-xl border border-input bg-secondary px-4 text-sm font-normal text-foreground outline-none placeholder:text-muted-foreground/60 focus:border-primary/50"
              />
            </label>
          </div>
          <DialogFooter>
            <button
              type="submit"
              disabled={!name.trim()}
              className="h-11 w-full rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40 sm:w-auto"
            >
              {editing ? "Save changes" : "Create playlist"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
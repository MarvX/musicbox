import { TrackArtwork, PlaylistArtwork } from "@/components/TrackArtwork";
import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDownAZ,
  Disc3,
  Folder,
  Grid2X2,
  Heart,
  List,
  ListFilter,
  Music2,
  Upload,
  UserRound,
} from "lucide-react";

import { type Track } from "@/data/music";
import { useMusic } from "@/context/MusicContext";
import { PageHeader } from "@/components/PageHeader";
import { TrackRow } from "@/components/TrackRow";
import { TrackCard } from "@/components/TrackCard";
import { EmptyState } from "@/components/EmptyState";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/library")({
  head: () => ({
    meta: [
      { title: "Your Library — NAVA" },
      {
        name: "description",
        content: "Browse your songs, albums, artists, folders, and favorites in NAVA.",
      },
      { property: "og:title", content: "Your Library — NAVA" },
      {
        property: "og:description",
        content: "Your personal music collection, beautifully organized.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LibraryPage,
});

type Tab = "Songs" | "Albums" | "Artists" | "Folders" | "Favorites" | "Recent";
type Sort = "Recently added" | "Title" | "Artist";
const tabs: Tab[] = ["Songs", "Albums", "Artists", "Folders", "Favorites", "Recent"];

function LibraryPage() {
  const [tab, setTab] = useState<Tab>("Songs");
  const [sort, setSort] = useState<Sort>("Recently added");
  const [grid, setGrid] = useState(false);
  const [groupFilter, setGroupFilter] = useState<{
    key: "album" | "artist" | "folder";
    value: string;
  } | null>(null);
  const { favorites, setImportOpen, allTracks, importedTracks } = useMusic();
  const visibleTracks = useMemo(() => {
    let list =
      tab === "Favorites"
        ? allTracks.filter((track) => favorites.includes(track.id))
        : [...allTracks];
    if (tab === "Recent" || sort === "Recently added")
      list.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
    if (sort === "Title") list.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "Artist") list.sort((a, b) => a.artist.localeCompare(b.artist));
    if (groupFilter) list = list.filter((track) => track[groupFilter.key] === groupFilter.value);
    return list;
  }, [allTracks, favorites, groupFilter, sort, tab]);
  const groups = useMemo(() => {
    const key = tab === "Albums" ? "album" : tab === "Artists" ? "artist" : "folder";
    return Object.values(
      allTracks.reduce<Record<string, Track[]>>((result, track) => {
        const value = track[key];
        (result[value] ??= []).push(track);
        return result;
      }, {}),
    );
  }, [allTracks, tab]);

  return (
    <div className="page-enter mx-auto max-w-[1100px] px-5 pb-56 pt-[calc(22px+env(safe-area-inset-top))] sm:px-8 lg:pb-32 lg:pt-8">
      <PageHeader
        title="Your library"
        subtitle={`${importedTracks.length} imported tracks · ${allTracks.length - importedTracks.length} design samples`}
        action={
          <button
            onClick={() => setImportOpen(true)}
            className="flex h-11 items-center gap-2 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground pressable"
          >
            <Upload className="size-4" />
            <span className="hidden min-[360px]:inline">Import</span>
          </button>
        }
      />
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0">
        {tabs.map((item) => (
          <button
            key={item}
            onClick={() => {
              setTab(item);
              setGroupFilter(null);
            }}
            className={cn(
              "h-9 shrink-0 rounded-full px-4 text-xs font-medium transition-colors",
              tab === item
                ? "bg-accent text-primary"
                : "bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {item === "Recent" ? "Recently added" : item}
          </button>
        ))}
      </div>
      <div className="mt-6 flex items-center justify-between border-b border-border pb-4">
        <p className="text-xs text-muted-foreground">
          {["Albums", "Artists", "Folders"].includes(tab)
            ? `${groups.length} ${tab.toLowerCase()}`
            : `${visibleTracks.length} tracks`}
        </p>
        <div className="flex items-center gap-1">
          {!["Albums", "Artists", "Folders"].includes(tab) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex h-9 items-center gap-2 rounded-full px-3 text-xs text-muted-foreground hover:bg-card hover:text-foreground">
                  <ListFilter className="size-4" />
                  <span className="hidden sm:inline">{sort}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="rounded-xl border-border bg-popover">
                {(["Recently added", "Title", "Artist"] as Sort[]).map((item) => (
                  <DropdownMenuItem
                    key={item}
                    onClick={() => setSort(item)}
                    className={sort === item ? "text-primary" : ""}
                  >
                    <ArrowDownAZ className="size-4" />
                    {item}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {tab === "Songs" && (
            <div className="flex rounded-full bg-card p-1">
              <button
                onClick={() => setGrid(false)}
                className={cn(
                  "grid size-8 place-items-center rounded-full",
                  !grid ? "bg-secondary text-foreground" : "text-muted-foreground",
                )}
                aria-label="List view"
              >
                <List className="size-4" />
              </button>
              <button
                onClick={() => setGrid(true)}
                className={cn(
                  "grid size-8 place-items-center rounded-full",
                  grid ? "bg-secondary text-foreground" : "text-muted-foreground",
                )}
                aria-label="Grid view"
              >
                <Grid2X2 className="size-4" />
              </button>
            </div>
          )}
        </div>
      </div>
      {groupFilter && (
        <div className="mt-4 flex items-center justify-between rounded-xl border border-primary/15 bg-accent/30 px-4 py-3">
          <span className="text-xs text-foreground">Showing {groupFilter.value}</span>
          <button onClick={() => setGroupFilter(null)} className="text-xs font-medium text-primary">
            Clear filter
          </button>
        </div>
      )}
      <div className="mt-4">
        {["Albums", "Artists", "Folders"].includes(tab) ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
            {groups.map((group) => {
              const first = group[0]!;
              const title =
                tab === "Albums" ? first.album : tab === "Artists" ? first.artist : first.folder;
              const Icon = tab === "Albums" ? Disc3 : tab === "Artists" ? UserRound : Folder;
              return (
                <button
                  key={title}
                  onClick={() => {
                    setGroupFilter({
                      key: tab === "Albums" ? "album" : tab === "Artists" ? "artist" : "folder",
                      value: title,
                    });
                    setTab("Songs");
                    setSort(tab === "Artists" ? "Artist" : "Recently added");
                  }}
                  className="group text-left"
                >
                  <div className="relative aspect-square overflow-hidden rounded-2xl bg-card">
                    <TrackArtwork
                      track={first}
                      alt=""
                      className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.025]"
                    />
                    <span className="absolute bottom-3 left-3 grid size-9 place-items-center rounded-full bg-background/80 text-foreground backdrop-blur">
                      <Icon className="size-4" />
                    </span>
                  </div>
                  <h2 className="mt-3 truncate text-sm font-medium text-foreground">{title}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {group.length} {group.length === 1 ? "track" : "tracks"}
                  </p>
                </button>
              );
            })}
          </div>
        ) : visibleTracks.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="No favorites yet"
            description="Tap the heart on any track and it will feel at home here."
          />
        ) : grid && tab === "Songs" ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-4 lg:grid-cols-5">
            {visibleTracks.map((track) => (
              <TrackCard
                key={track.id}
                track={track}
                contextIds={visibleTracks.map((item) => item.id)}
                className="w-full"
              />
            ))}
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {visibleTracks.map((track, index) => (
              <TrackRow
                key={track.id}
                track={track}
                index={index}
                contextIds={visibleTracks.map((item) => item.id)}
                showAlbum
              />
            ))}
          </div>
        )}
      </div>
      <div className="mt-10 flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
        <Music2 className="size-3.5" />
        Your collection stays on this device
      </div>
    </div>
  );
}
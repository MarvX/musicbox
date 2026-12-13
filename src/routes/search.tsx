import { TrackArtwork, PlaylistArtwork } from "@/components/TrackArtwork";
import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Clock3,
  Disc3,
  Search as SearchIcon,
  SearchX,
  UserRound,
  X,
} from "lucide-react";

import { browseCategories } from "@/data/music";
import { searchTracks } from "@/lib/music-utils";
import { useMusic } from "@/context/MusicContext";
import { PageHeader } from "@/components/PageHeader";
import { TrackRow } from "@/components/TrackRow";
import { EmptyState } from "@/components/EmptyState";

export const Route = createFileRoute("/search")({
  head: () => ({
    meta: [
      { title: "Search — NAVA" },
      {
        name: "description",
        content: "Find tracks, artists, albums, and playlists in your NAVA music library.",
      },
      { property: "og:title", content: "Search — NAVA" },
      { property: "og:description", content: "Find the sound you’re looking for." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const [query, setQuery] = useState("");
  const [recentSearches, setRecentSearches] = useState(["Mira Sol", "Ambient", "Night drive"]);
  const { playlists, allTracks } = useMusic();
  const results = useMemo(() => searchTracks(allTracks, query), [allTracks, query]);
  const normalized = query.trim().toLowerCase();
  const artists = useMemo(
    () =>
      normalized
        ? [
            ...new Set(
              allTracks
                .filter((track) => track.artist.toLowerCase().includes(normalized))
                .map((track) => track.artist),
            ),
          ]
        : [],
    [allTracks, normalized],
  );
  const albums = useMemo(
    () =>
      normalized
        ? allTracks.filter(
            (track, index, all) =>
              track.album.toLowerCase().includes(normalized) &&
              all.findIndex((item) => item.album === track.album) === index,
          )
        : [],
    [allTracks, normalized],
  );
  const matchingPlaylists = normalized
    ? playlists.filter((playlist) => playlist.name.toLowerCase().includes(normalized))
    : [];
  const hasResults = results.length + artists.length + albums.length + matchingPlaylists.length > 0;

  const updateQuery = (value: string) => setQuery(value);
  const commitSearch = () => {
    const clean = query.trim();
    if (clean)
      setRecentSearches((current) =>
        [clean, ...current.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(
          0,
          5,
        ),
      );
  };

  return (
    <div className="page-enter mx-auto max-w-[1000px] px-5 pb-56 pt-[calc(22px+env(safe-area-inset-top))] sm:px-8 lg:pb-32 lg:pt-8">
      <PageHeader title="Search" subtitle="Find your next quiet obsession." />
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-[19px] -translate-y-1/2 text-muted-foreground" />
        <input
          autoFocus={false}
          value={query}
          onChange={(event) => updateQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") commitSearch();
          }}
          onBlur={commitSearch}
          placeholder="Songs, artists, albums, playlists"
          className="h-14 w-full rounded-2xl border border-input bg-card pl-12 pr-12 text-[15px] text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary/40"
          aria-label="Search your music"
        />
        {query && (
          <button
            onClick={() => setQuery("")}
            className="absolute right-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
            aria-label="Clear search"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {!normalized ? (
        <div className="mt-8">
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">Recent searches</h2>
              <button
                onClick={() => setRecentSearches([])}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Clear
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {recentSearches.map((search) => (
                <button
                  key={search}
                  onClick={() => setQuery(search)}
                  className="flex h-10 items-center gap-2 rounded-full border border-border bg-card px-4 text-xs text-subtle-foreground transition-colors hover:border-primary/25 hover:text-foreground"
                >
                  <Clock3 className="size-3.5 text-muted-foreground" />
                  {search}
                </button>
              ))}
            </div>
          </section>
          <section className="mt-9">
            <h2 className="mb-4 text-sm font-semibold text-foreground">Browse by mood & genre</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {browseCategories.map((category) => (
                <button
                  key={category.name}
                  onClick={() => setQuery(category.name)}
                  className="relative aspect-[1.45] overflow-hidden rounded-2xl border border-border text-left pressable"
                >
                  <img
                    src={category.cover}
                    alt=""
                    className="absolute inset-0 size-full object-cover opacity-50 transition-transform duration-500 hover:scale-105"
                  />
                  <span className="absolute inset-0 bg-background/35" />
                  <span className="absolute inset-x-4 bottom-4 flex items-end justify-between">
                    <span className="text-base font-semibold text-foreground">{category.name}</span>
                    <ArrowUpRight className="size-4 text-foreground/80" />
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      ) : hasResults ? (
        <div className="mt-8 space-y-9">
          {artists.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold text-foreground">Artists</h2>
              <div className="flex gap-3 overflow-x-auto no-scrollbar">
                {artists.map((artist) => {
                  const track = allTracks.find((item) => item.artist === artist)!;
                  return (
                    <button
                      key={artist}
                      onClick={() => setQuery(artist)}
                      className="flex min-w-[210px] items-center gap-3 rounded-2xl border border-border bg-card p-3 text-left"
                    >
                      <TrackArtwork
                        track={track}
                        alt=""
                        className="size-12 rounded-full object-cover"
                      />
                      <span>
                        <span className="block text-sm font-medium text-foreground">{artist}</span>
                        <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                          <UserRound className="size-3" />
                          Artist
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
          {albums.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold text-foreground">Albums</h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {albums.slice(0, 4).map((track) => (
                  <button
                    key={track.album}
                    onClick={() => setQuery(track.album)}
                    className="text-left"
                  >
                    <TrackArtwork
                      track={track}
                      alt=""
                      className="aspect-square w-full rounded-xl object-cover"
                    />
                    <span className="mt-2 block truncate text-sm font-medium text-foreground">
                      {track.album}
                    </span>
                    <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                      <Disc3 className="size-3" />
                      {track.artist}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}
          {matchingPlaylists.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold text-foreground">Playlists</h2>
              <div className="flex gap-3 overflow-x-auto no-scrollbar">
                {matchingPlaylists.map((playlist) => (
                  <Link
                    key={playlist.id}
                    to="/playlists/$playlistId"
                    params={{ playlistId: playlist.id }}
                    className="flex min-w-[220px] items-center gap-3 rounded-2xl border border-border bg-card p-3"
                  >
                    <PlaylistArtwork
                      playlist={playlist}
                      alt=""
                      className="size-12 rounded-lg object-cover"
                    />
                    <span className="text-sm font-medium text-foreground">{playlist.name}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
          {results.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-semibold text-foreground">
                Tracks{" "}
                <span className="ml-1 font-normal text-muted-foreground">{results.length}</span>
              </h2>
              <div className="divide-y divide-border/60">
                {results.map((track) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    contextIds={results.map((item) => item.id)}
                    showAlbum
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <EmptyState
          icon={SearchX}
          title={`No results for “${query.trim()}”`}
          description="Check the spelling or try a track title, artist, album, or genre."
          action={
            <button
              onClick={() => setQuery("")}
              className="rounded-full bg-secondary px-5 py-2.5 text-sm font-medium text-foreground"
            >
              Clear search
            </button>
          }
        />
      )}
    </div>
  );
}
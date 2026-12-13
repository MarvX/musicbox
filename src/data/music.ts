import cover01 from "@/assets/cover-01.jpg.asset.json";
import cover02 from "@/assets/cover-02.jpg.asset.json";
import cover03 from "@/assets/cover-03.jpg.asset.json";
import cover04 from "@/assets/cover-04.jpg.asset.json";
import cover05 from "@/assets/cover-05.jpg.asset.json";
import cover06 from "@/assets/cover-06.jpg.asset.json";
import cover07 from "@/assets/cover-07.jpg.asset.json";
import cover08 from "@/assets/cover-08.jpg.asset.json";
import cover09 from "@/assets/cover-09.jpg.asset.json";
import cover10 from "@/assets/cover-10.jpg.asset.json";
import cover11 from "@/assets/cover-11.jpg.asset.json";
import cover12 from "@/assets/cover-12.jpg.asset.json";

export type ArtworkSource = "embedded" | "manual" | "provider";

export type Track = {
  id: string;
  audioId?: string;
  sourceName?: string;
  fileSize?: number;
  artworkId?: string;
  embeddedArtworkId?: string;
  artworkSource?: ArtworkSource;
  isMissing?: boolean;
  title: string;
  artist: string;
  album: string;
  cover: string;
  duration: number;
  genre: string;
  year: number;
  folder: string;
  addedAt: string;
};

export type Playlist = {
  id: string;
  name: string;
  description: string;
  cover: string;
  trackIds: string[];
  createdAt: string;
};

export const tracks: Track[] = [
  {
    id: "emerald-skies",
    title: "Emerald Skies",
    artist: "Sora Vale",
    album: "Open Roads",
    cover: cover01.url,
    duration: 224,
    genre: "Electronic",
    year: 2026,
    folder: "Open Roads",
    addedAt: "2026-12-08",
  },
  {
    id: "golden-hour",
    title: "Golden Hour, Again",
    artist: "Elian",
    album: "Soft Horizons",
    cover: cover02.url,
    duration: 198,
    genre: "Ambient",
    year: 2025,
    folder: "Soft Horizons",
    addedAt: "2026-12-06",
  },
  {
    id: "river-stone",
    title: "River Stone",
    artist: "Mira Sol",
    album: "Stillwater",
    cover: cover03.url,
    duration: 246,
    genre: "Acoustic",
    year: 2026,
    folder: "Stillwater",
    addedAt: "2026-12-09",
  },
  {
    id: "afterglow",
    title: "Afterglow Avenue",
    artist: "Nocturne Club",
    album: "Neon District",
    cover: cover04.url,
    duration: 212,
    genre: "Electronic",
    year: 2026,
    folder: "Neon District",
    addedAt: "2026-12-10",
  },
  {
    id: "northbound",
    title: "Northbound",
    artist: "Aster & Pine",
    album: "Timberline",
    cover: cover05.url,
    duration: 187,
    genre: "Indie",
    year: 2024,
    folder: "Timberline",
    addedAt: "2026-11-26",
  },
  {
    id: "blue-distance",
    title: "Blue Distance",
    artist: "Low Tide",
    album: "Lakeside Studies",
    cover: cover06.url,
    duration: 268,
    genre: "Ambient",
    year: 2025,
    folder: "Lakeside Studies",
    addedAt: "2026-12-04",
  },
  {
    id: "through-the-trees",
    title: "Through the Trees",
    artist: "Fern",
    album: "Woodland Tapes",
    cover: cover07.url,
    duration: 203,
    genre: "Folk",
    year: 2025,
    folder: "Woodland Tapes",
    addedAt: "2026-12-01",
  },
  {
    id: "slow-tide",
    title: "Slow Tide",
    artist: "Mira Sol",
    album: "Sea Glass",
    cover: cover08.url,
    duration: 232,
    genre: "Downtempo",
    year: 2026,
    folder: "Sea Glass",
    addedAt: "2026-12-07",
  },
  {
    id: "higher-ground",
    title: "Higher Ground",
    artist: "Aster & Pine",
    album: "Altitude",
    cover: cover09.url,
    duration: 219,
    genre: "Indie",
    year: 2024,
    folder: "Altitude",
    addedAt: "2026-11-21",
  },
  {
    id: "between-worlds",
    title: "Between Worlds",
    artist: "Elian",
    album: "Quiet Geometry",
    cover: cover10.url,
    duration: 284,
    genre: "Ambient",
    year: 2026,
    folder: "Quiet Geometry",
    addedAt: "2026-12-05",
  },
  {
    id: "weightless",
    title: "Weightless",
    artist: "Noa June",
    album: "Live at Echo Hall",
    cover: cover11.url,
    duration: 241,
    genre: "Soul",
    year: 2025,
    folder: "Live Sessions",
    addedAt: "2026-11-30",
  },
  {
    id: "side-b",
    title: "Side B, 1978",
    artist: "The Archivists",
    album: "Found Sounds",
    cover: cover12.url,
    duration: 176,
    genre: "Jazz",
    year: 2023,
    folder: "Found Sounds",
    addedAt: "2026-11-18",
  },
];

export const initialPlaylists: Playlist[] = [
  {
    id: "night-drive",
    name: "Night drive",
    description: "Low lights, long roads, nowhere to be.",
    cover: cover04.url,
    trackIds: ["afterglow", "emerald-skies", "weightless", "between-worlds"],
    createdAt: "2026-11-20",
  },
  {
    id: "slow-mornings",
    name: "Slow mornings",
    description: "A gentler start to the day.",
    cover: cover02.url,
    trackIds: ["golden-hour", "slow-tide", "blue-distance", "river-stone"],
    createdAt: "2026-11-24",
  },
  {
    id: "deep-focus",
    name: "Deep focus",
    description: "Instrumental space for clear thinking.",
    cover: cover10.url,
    trackIds: [
      "between-worlds",
      "through-the-trees",
      "northbound",
      "higher-ground",
      "blue-distance",
    ],
    createdAt: "2026-12-01",
  },
];

export const featuredPlaylist = {
  title: "Midnight reflections",
  description: "A quiet collection for the hours between today and tomorrow.",
  cover: cover10.url,
  trackIds: ["between-worlds", "afterglow", "blue-distance", "golden-hour", "weightless"],
};

export const browseCategories = [
  { name: "Ambient", cover: cover10.url },
  { name: "Electronic", cover: cover04.url },
  { name: "Indie", cover: cover05.url },
  { name: "Acoustic", cover: cover07.url },
  { name: "Jazz", cover: cover12.url },
  { name: "Soul", cover: cover11.url },
];

export const trackById = (id: string) => tracks.find((track) => track.id === id);
export const getTrack = trackById;

export function missingTrack(id: string): Track {
  return {
    id,
    title: "Track unavailable",
    artist: "Its local metadata or audio could not be found",
    album: "Missing track",
    cover: "",
    duration: 0,
    genre: "Unknown",
    year: 0,
    folder: "Unavailable",
    addedAt: "",
    isMissing: true,
  };
}
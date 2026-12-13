export type ArtworkSearchQuery = {
  title: string;
  artist: string;
  album: string;
};

export type ArtworkCandidate = {
  id: string;
  title: string;
  artist: string;
  url: string;
  source: "Apple Music / iTunes";
};

export interface ArtworkProvider {
  readonly name: string;
  search(query: ArtworkSearchQuery, signal?: AbortSignal): Promise<ArtworkCandidate[]>;
}

type ItunesResult = {
  collectionId?: number;
  collectionName?: string;
  artistName?: string;
  artworkUrl100?: string;
};

export function providerArtworkUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !/(^|\.)mzstatic\.com$/i.test(url.hostname)) return null;
    url.pathname = url.pathname.replace(/100x100bb(?=\.)/, "600x600bb");
    return url.toString();
  } catch {
    return null;
  }
}

export const itunesArtworkProvider: ArtworkProvider = {
  name: "Apple Music / iTunes",
  async search(query, signal) {
    const term = [query.artist, query.album || query.title].filter(Boolean).join(" ").trim();
    if (!term) return [];
    const url = new URL("https://itunes.apple.com/search");
    url.searchParams.set("term", term);
    url.searchParams.set("entity", "album");
    url.searchParams.set("limit", "8");
    const response = await fetch(url, {
      ...(signal ? { signal } : {}),
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error(`Artwork search returned ${response.status}. Please retry.`);
    const body = (await response.json()) as { results?: ItunesResult[] };
    return (body.results ?? []).flatMap((item, index) => {
      const artwork = providerArtworkUrl(item.artworkUrl100);
      if (!artwork) return [];
      return [
        {
          id: String(item.collectionId ?? index),
          title: item.collectionName ?? "Unknown album",
          artist: item.artistName ?? "Unknown artist",
          url: artwork,
          source: "Apple Music / iTunes" as const,
        },
      ];
    });
  },
};

export async function fetchArtworkForCache(candidate: ArtworkCandidate, signal?: AbortSignal) {
  const safeUrl = providerArtworkUrl(candidate.url);
  if (!safeUrl) throw new Error("This artwork URL is not from an approved image provider.");
  const response = await fetch(safeUrl, signal ? { signal } : {});
  if (!response.ok) throw new Error("The selected artwork could not be downloaded.");
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.startsWith("image/")) throw new Error("The provider did not return an image.");
  const blob = await response.blob();
  if (blob.size > 8 * 1024 * 1024) throw new Error("The selected artwork is larger than 8 MB.");
  return blob;
}
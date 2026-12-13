import type { Track } from "@/data/music";
import type { LyricsCacheRecord } from "@/lib/lyrics-provider";

const DB_NAME = "nava-audio-library";
const DB_VERSION = 2;
const AUDIO_STORE = "audio";
const ARTWORK_STORE = "artwork";
const LYRICS_STORE = "lyrics";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(AUDIO_STORE))
        db.createObjectStore(AUDIO_STORE, { keyPath: "id" });
      if (!db.objectStoreNames.contains(ARTWORK_STORE))
        db.createObjectStore(ARTWORK_STORE, { keyPath: "id" });
      if (!db.objectStoreNames.contains(LYRICS_STORE))
        db.createObjectStore(LYRICS_STORE, { keyPath: "id" });
    };
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () =>
      reject(request.error ?? new Error("Could not open local music storage."));
    request.onblocked = () =>
      reject(new Error("Local music storage is open in another tab. Close it and retry."));
  });
}

async function putRecord(storeName: string, value: object, errorMessage: string) {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(errorMessage));
    tx.onabort = () => reject(tx.error ?? new Error("The local save was cancelled."));
  });
  db.close();
}

async function getRecord<T>(storeName: string, id: string): Promise<T | null> {
  const db = await openDatabase();
  const result = await new Promise<T | null>((resolve, reject) => {
    const request = db.transaction(storeName, "readonly").objectStore(storeName).get(id);
    request.onsuccess = () => resolve((request.result as T | undefined) ?? null);
    request.onerror = () => reject(request.error ?? new Error("Could not read local music data."));
  });
  db.close();
  return result;
}

export async function saveAudioFile(id: string, blob: Blob, name: string) {
  await putRecord(
    AUDIO_STORE,
    { id, blob, name, savedAt: Date.now() },
    "Could not save audio file.",
  );
}

export async function getAudioFile(id: string): Promise<Blob | null> {
  return (await getRecord<{ blob: Blob }>(AUDIO_STORE, id))?.blob ?? null;
}

export async function deleteAudioFile(id: string) {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE, "readwrite");
    tx.objectStore(AUDIO_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Could not remove incomplete audio."));
  });
  db.close();
}

export async function saveArtworkFile(id: string, blob: Blob) {
  await putRecord(ARTWORK_STORE, { id, blob, savedAt: Date.now() }, "Could not save artwork.");
}

export async function getArtworkFile(id: string): Promise<Blob | null> {
  return (await getRecord<{ blob: Blob }>(ARTWORK_STORE, id))?.blob ?? null;
}

export async function deleteArtworkFile(id: string) {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(ARTWORK_STORE, "readwrite");
    tx.objectStore(ARTWORK_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Could not remove artwork."));
  });
  db.close();
}

export async function getLyricsCache(id: string) {
  return getRecord<LyricsCacheRecord>(LYRICS_STORE, id);
}

export async function saveLyricsCache(record: LyricsCacheRecord) {
  await putRecord(LYRICS_STORE, record, "Could not cache lyrics.");
}

export async function hashAudioFile(file: Blob) {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export type ImportedTrack = Track & { audioId: string };

export type AudioMetadata = {
  title?: string;
  artist?: string;
  album?: string;
  genre?: string;
  year?: number;
  duration?: number;
  artwork?: Blob;
};

export async function readAudioMetadata(file: Blob): Promise<AudioMetadata> {
  try {
    const { parseBlob } = await import("music-metadata");
    const metadata = await parseBlob(file, { duration: true });
    const picture = metadata.common.picture?.[0];
    let artwork: Blob | undefined;
    if (picture?.data?.byteLength) {
      const bytes = new Uint8Array(picture.data.byteLength);
      bytes.set(picture.data);
      artwork = new Blob([bytes.buffer], { type: picture.format || "image/jpeg" });
    }
    const title = metadata.common.title?.trim();
    const artist = metadata.common.artist?.trim() || metadata.common.albumArtist?.trim();
    const album = metadata.common.album?.trim();
    const genre = metadata.common.genres?.[0]?.trim();
    const duration = metadata.format.duration;
    return {
      ...(title ? { title } : {}),
      ...(artist ? { artist } : {}),
      ...(album ? { album } : {}),
      ...(genre ? { genre } : {}),
      ...(typeof metadata.common.year === "number" ? { year: metadata.common.year } : {}),
      ...(typeof duration === "number" && Number.isFinite(duration) ? { duration } : {}),
      ...(artwork ? { artwork } : {}),
    };
  } catch {
    return {};
  }
}

const AUDIO_EXTENSIONS = /\.(mp3|flac|wav|m4a|aac|ogg|opus|oga|aiff|aif|wma)$/i;
const MAX_ENTRY_SIZE = 128 * 1024 * 1024;
const MAX_ARCHIVE_SIZE = 10 * 1024 * 1024 * 1024;
const MAX_EXPANDED_SIZE = 10 * 1024 * 1024 * 1024;

export function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function findEndOfCentralDirectory(view: DataView): number {
  const min = Math.max(0, view.byteLength - 65_557);
  for (let offset = view.byteLength - 22; offset >= min; offset -= 1) {
    if (view.getUint32(offset, true) === 0x06054b50) return offset;
  }
  throw new Error("This file is not a valid ZIP archive.");
}

export function audioMimeType(path: string) {
  const extension = path.split(".").pop()?.toLowerCase() ?? "";
  const mimeTypes: Record<string, string> = {
    mp3: "audio/mpeg",
    flac: "audio/flac",
    wav: "audio/wav",
    m4a: "audio/mp4",
    aac: "audio/aac",
    ogg: "audio/ogg",
    opus: "audio/ogg",
    oga: "audio/ogg",
    aiff: "audio/aiff",
    aif: "audio/aiff",
    wma: "audio/x-ms-wma",
  };
  return mimeTypes[extension] ?? "application/octet-stream";
}

export async function extractZipAudioFiles(file: File): Promise<File[]> {
  if (file.size > MAX_ARCHIVE_SIZE)
    throw new Error("ZIP exceeds the 10 GB archive limit. Import a smaller archive.");
  const buffer = await file.arrayBuffer();
  const view = new DataView(buffer);
  const decoder = new TextDecoder();
  const eocd = findEndOfCentralDirectory(view);
  const entryCount = view.getUint16(eocd + 10, true);
  if (entryCount > 5000) throw new Error("This ZIP contains too many entries (maximum 5,000).");
  if (view.getUint16(eocd + 4, true) || view.getUint16(eocd + 6, true) || entryCount === 65535)
    throw new Error("Multi-disk and ZIP64 archives are not supported.");
  const directoryOffset = view.getUint32(eocd + 16, true);
  const directoryEnd = directoryOffset + view.getUint32(eocd + 12, true);
  if (directoryEnd > eocd) throw new Error("The ZIP directory is truncated.");
  let totalExpanded = 0;
  const files: File[] = [];
  let cursor = directoryOffset;
  for (let index = 0; index < entryCount; index += 1) {
    if (cursor + 46 > view.byteLength || view.getUint32(cursor, true) !== 0x02014b50)
      throw new Error("The ZIP directory is damaged or unsupported.");
    const flags = view.getUint16(cursor + 8, true);
    const method = view.getUint16(cursor + 10, true);
    const checksum = view.getUint32(cursor + 16, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const uncompressedSize = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const localHeaderOffset = view.getUint32(cursor + 42, true);
    if (cursor + 46 + nameLength + extraLength + commentLength > directoryEnd)
      throw new Error("The ZIP filename is truncated.");
    if (
      compressedSize === 0xffffffff ||
      uncompressedSize === 0xffffffff ||
      localHeaderOffset === 0xffffffff
    )
      throw new Error("ZIP64 entries are not supported.");
    const path = decoder
      .decode(new Uint8Array(buffer, cursor + 46, nameLength))
      .replace(/\\/g, "/");
    cursor += 46 + nameLength + extraLength + commentLength;
    if (path.endsWith("/") || !AUDIO_EXTENSIONS.test(path)) continue;
    if (
      path.startsWith("/") ||
      /^[a-z]:/i.test(path) ||
      path.includes("\0") ||
      path.split("/").some((part) => part === "..")
    )
      throw new Error("The ZIP contains an unsafe file path.");
    if (flags & 1) throw new Error(`“${path}” is encrypted. Please upload an unencrypted ZIP.`);
    if (uncompressedSize > MAX_ENTRY_SIZE)
      throw new Error(`“${path}” exceeds the 128 MB per-track limit.`);
    totalExpanded += uncompressedSize;
    if (
      totalExpanded > MAX_EXPANDED_SIZE ||
      (compressedSize > 0 && uncompressedSize / compressedSize > 200)
    )
      throw new Error("The ZIP expands beyond safe import limits.");
    if (method !== 0 && method !== 8)
      throw new Error(`“${path}” uses an unsupported ZIP compression method.`);
    if (
      localHeaderOffset + 30 > view.byteLength ||
      view.getUint32(localHeaderOffset, true) !== 0x04034b50
    )
      throw new Error(`Could not read “${path}” from the ZIP archive.`);
    const dataOffset =
      localHeaderOffset +
      30 +
      view.getUint16(localHeaderOffset + 26, true) +
      view.getUint16(localHeaderOffset + 28, true);
    if (dataOffset + compressedSize > view.byteLength) throw new Error(`“${path}” is truncated.`);
    const compressed = new Uint8Array(buffer, dataOffset, compressedSize);
    let audioBytes: Uint8Array;
    if (method === 0) audioBytes = compressed.slice();
    else {
      if (typeof DecompressionStream === "undefined")
        throw new Error(
          "This browser cannot extract compressed ZIP files. Use a recent Chrome, Edge, or Safari.",
        );
      try {
        const compressedCopy = new Uint8Array(compressed.byteLength);
        compressedCopy.set(compressed);
        const stream = new Blob([compressedCopy.buffer])
          .stream()
          .pipeThrough(new DecompressionStream("deflate-raw"));
        const reader = stream.getReader();
        const chunks: Uint8Array[] = [];
        let length = 0;
        while (true) {
          const chunk = await reader.read();
          if (chunk.done) break;
          length += chunk.value.byteLength;
          if (length > uncompressedSize || length > MAX_ENTRY_SIZE) {
            await reader.cancel();
            throw new Error("Expanded audio exceeds its declared size.");
          }
          chunks.push(chunk.value);
        }
        audioBytes = new Uint8Array(length);
        let offset = 0;
        for (const chunk of chunks) {
          audioBytes.set(chunk, offset);
          offset += chunk.byteLength;
        }
      } catch {
        throw new Error(`Could not decompress “${path}”. The archive may be damaged.`);
      }
    }
    if (crc32(audioBytes) !== checksum)
      throw new Error(`“${path}” failed its ZIP integrity check.`);
    if (audioBytes.byteLength !== uncompressedSize)
      throw new Error(`The extracted size of “${path}” is invalid.`);
    const audioCopy = new Uint8Array(audioBytes.byteLength);
    audioCopy.set(audioBytes);
    files.push(
      new File([audioCopy.buffer], path, {
        type: audioMimeType(path),
        lastModified: file.lastModified,
      }),
    );
  }
  if (!files.length)
    throw new Error(
      "No supported audio tracks were found. Supported: MP3, FLAC, WAV, M4A, AAC, OGG, OPUS, AIFF and WMA.",
    );
  return files;
}

export async function getAudioDuration(blob: Blob): Promise<number> {
  const url = URL.createObjectURL(blob);
  try {
    return await new Promise((resolve) => {
      const audio = new Audio();
      const timeout = window.setTimeout(() => resolve(0), 8000);
      audio.preload = "metadata";
      audio.onloadedmetadata = () => {
        window.clearTimeout(timeout);
        resolve(Number.isFinite(audio.duration) ? Math.round(audio.duration) : 0);
      };
      audio.onerror = () => {
        window.clearTimeout(timeout);
        resolve(0);
      };
      audio.src = url;
    });
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 9000);
  }
}
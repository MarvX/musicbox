import type { Track } from "@/data/music";
const DB_NAME = "nava-audio-library";
const DB_VERSION = 1;
const STORE_NAME = "audio";
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open local audio storage."));
  });
}
export async function saveAudioFile(id: string, blob: Blob, name: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put({ id, blob, name, savedAt: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Could not save audio file."));
    tx.onabort = () => reject(tx.error ?? new Error("Audio save was cancelled."));
  });
  db.close();
}
export async function getAudioFile(id: string): Promise<Blob | null> {
  const db = await openDatabase();
  const result = await new Promise<Blob | null>((resolve, reject) => {
    const request = db.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(id);
    request.onsuccess = () => resolve((request.result?.blob as Blob | undefined) ?? null);
    request.onerror = () => reject(request.error ?? new Error("Could not read audio file."));
  });
  db.close();
  return result;
}
const AUDIO_EXTENSIONS = /\.(mp3|flac|wav|m4a|aac|ogg|opus|oga|aiff|aif|wma)$/i;
const MAX_ENTRY_SIZE = 500 * 1024 * 1024;
function findEndOfCentralDirectory(view: DataView): number {
  const min = Math.max(0, view.byteLength - 65_557);
  for (let offset = view.byteLength - 22; offset >= min; offset -= 1) {
    if (view.getUint32(offset, true) === 0x06054b50) return offset;
  }
  throw new Error("This file is not a valid ZIP archive.");
}
export async function extractZipAudioFiles(file: File): Promise<File[]> {
  const buffer = await file.arrayBuffer();
  const view = new DataView(buffer);
  const decoder = new TextDecoder();
  const eocd = findEndOfCentralDirectory(view);
  const entryCount = view.getUint16(eocd + 10, true);
  const directoryOffset = view.getUint32(eocd + 16, true);
  const files: File[] = [];
  let cursor = directoryOffset;
  for (let index = 0; index < entryCount; index += 1) {
    if (view.getUint32(cursor, true) !== 0x02014b50) throw new Error("The ZIP directory is damaged or unsupported.");
    const flags = view.getUint16(cursor + 8, true);
    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const uncompressedSize = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const localHeaderOffset = view.getUint32(cursor + 42, true);
    const path = decoder.decode(new Uint8Array(buffer, cursor + 46, nameLength)).replace(/\\/g, "/");
    cursor += 46 + nameLength + extraLength + commentLength;
    if (path.endsWith("/") || !AUDIO_EXTENSIONS.test(path)) continue;
    if (flags & 1) throw new Error(`“${path}” is encrypted. Please upload an unencrypted ZIP.`);
    if (uncompressedSize > MAX_ENTRY_SIZE) throw new Error(`“${path}” exceeds the 500 MB per-track limit.`);
    if (method !== 0 && method !== 8) throw new Error(`“${path}” uses an unsupported ZIP compression method.`);
    if (view.getUint32(localHeaderOffset, true) !== 0x04034b50) throw new Error(`Could not read “${path}” from the ZIP archive.`);
    const dataOffset = localHeaderOffset + 30 + view.getUint16(localHeaderOffset + 26, true) + view.getUint16(localHeaderOffset + 28, true);
    const compressed = new Uint8Array(buffer, dataOffset, compressedSize);
    let audioBytes: Uint8Array;
    if (method === 0) audioBytes = compressed.slice();
    else {
      if (typeof DecompressionStream === "undefined") throw new Error("This browser cannot extract compressed ZIP files. Use a recent Chrome, Edge, or Safari.");
      try {
        const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
        audioBytes = new Uint8Array(await new Response(stream).arrayBuffer());
      } catch {
        throw new Error(`Could not decompress “${path}”. The archive may be damaged.`);
      }
    }
    if (uncompressedSize && audioBytes.byteLength !== uncompressedSize) throw new Error(`The extracted size of “${path}” is invalid.`);
    const extension = path.split(".").pop()?.toLowerCase() ?? "";
    const mimeTypes: Record<string, string> = {
      mp3: "audio/mpeg", flac: "audio/flac", wav: "audio/wav", m4a: "audio/mp4",
      aac: "audio/aac", ogg: "audio/ogg", opus: "audio/ogg", oga: "audio/ogg",
      aiff: "audio/aiff", aif: "audio/aiff", wma: "audio/x-ms-wma",
    };
    const mime = mimeTypes[extension] ?? "application/octet-stream";
    files.push(new File([audioBytes], path.split("/").pop() ?? path, { type: mime, lastModified: file.lastModified }));
  }
  if (!files.length) throw new Error("No supported audio tracks were found. Supported: MP3, FLAC, WAV, M4A, AAC, OGG, OPUS, AIFF and WMA.");
  return files;
}
export async function getAudioDuration(blob: Blob): Promise<number> {
  const url = URL.createObjectURL(blob);
  try {
    return await new Promise((resolve) => {
      const audio = new Audio();
      const timeout = window.setTimeout(() => resolve(0), 8000);
      audio.preload = "metadata";
      audio.onloadedmetadata = () => { window.clearTimeout(timeout); resolve(Number.isFinite(audio.duration) ? Math.round(audio.duration) : 0); };
      audio.onerror = () => { window.clearTimeout(timeout); resolve(0); };
      audio.src = url;
    });
  } finally { window.setTimeout(() => URL.revokeObjectURL(url), 9000); }
}
export type ImportedTrack = Track & { audioId: string };

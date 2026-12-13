import type { ArtworkSource, Playlist, Track } from "@/data/music";

export type CloudSyncStatus = "disabled" | "offline" | "syncing" | "error";

export type SyncTrackMetadata = Omit<Track, "cover" | "audioId"> & {
  contentHash: string;
  artworkKey?: string;
  artworkSource?: ArtworkSource;
  revision: number;
  updatedAt: string;
  deletedAt?: string;
};

export type SyncPlaylist = Playlist & {
  revision: number;
  updatedAt: string;
  deletedAt?: string;
};

export type SyncAudioObject = {
  contentHash: string;
  byteLength: number;
  mimeType: string;
  uploadState: "pending" | "uploading" | "stored" | "failed";
};

export type SyncOperation = {
  id: string;
  entity: "track" | "playlist" | "artwork" | "audio" | "deletion";
  entityId: string;
  revision: number;
  attempts: number;
  nextAttemptAt: string;
};

export type SyncQuota = { metadataBytes: number; audioBytes: number; artworkBytes: number };

export interface CloudSyncAdapter {
  status(): CloudSyncStatus;
  authenticate?(): Promise<void>;
  pull(
    cursor?: string,
  ): Promise<{ cursor: string; tracks: SyncTrackMetadata[]; playlists: SyncPlaylist[] }>;
  push(operations: SyncOperation[]): Promise<void>;
  uploadAudio?(object: SyncAudioObject, blob: Blob): Promise<void>;
  resolveConflict?<T extends { revision: number; updatedAt: string }>(local: T, remote: T): T;
  exportData?(): Promise<Blob>;
  deleteRemoteData?(): Promise<void>;
  quota?(): Promise<SyncQuota>;
}

/** Dormant by design: no credentials, network calls, accounts, or remote resources. */
export const disabledCloudSync: CloudSyncAdapter = {
  status: () => "disabled",
  pull: async () => {
    throw new Error("Cloud Sync is not enabled. Your library remains local.");
  },
  push: async () => {
    throw new Error("Cloud Sync is not enabled. No data was uploaded.");
  },
};

export function preferredRevision<T extends { revision: number; updatedAt: string }>(
  local: T,
  remote: T,
) {
  if (remote.revision !== local.revision) return remote.revision > local.revision ? remote : local;
  return remote.updatedAt > local.updatedAt ? remote : local;
}
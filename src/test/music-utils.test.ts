import { describe, expect, it } from "vitest";

import { tracks } from "@/data/music";
import { formatTime, moveItem, searchTracks, uniqueAppend } from "@/lib/music-utils";

describe("NAVA music behavior", () => {
  it("formats playback positions as minutes and zero-padded seconds", () => {
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(224)).toBe("3:44");
  });

  it("searches titles, artists, albums, and genres without case sensitivity", () => {
    expect(searchTracks(tracks, "mira sol").map((track) => track.id)).toEqual([
      "river-stone",
      "slow-tide",
    ]);
    expect(searchTracks(tracks, "ELECTRONIC")).toHaveLength(2);
    expect(searchTracks(tracks, "quiet geometry")[0]?.title).toBe("Between Worlds");
    expect(searchTracks(tracks, "not in this library")).toEqual([]);
  });

  it("reorders queue items without mutating the original queue", () => {
    const queue = ["one", "two", "three"];
    expect(moveItem(queue, 0, 2)).toEqual(["two", "three", "one"]);
    expect(queue).toEqual(["one", "two", "three"]);
  });

  it("does not add duplicate tracks", () => {
    expect(uniqueAppend(["one", "two"], ["two", "three"])).toEqual(["one", "two", "three"]);
  });
});
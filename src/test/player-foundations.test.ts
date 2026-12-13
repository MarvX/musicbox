import { describe, expect, it } from "vitest";
import { parseLrc, findActiveLyricIndex } from "@/lib/lrc";
import { restoreSettings } from "@/lib/player-preferences";
import { disabledCloudSync } from "@/lib/cloud-sync";
import { getTrack, missingTrack } from "@/data/music";

describe("local-first player rules", () => {
  it("defaults to Balanced and preserves automatic lyrics opt-out", () => {
    expect(restoreSettings({ autoLyrics: false }).autoLyrics).toBe(false);
    expect(restoreSettings({}).visualizerMode).toBe("balanced");
    expect(restoreSettings({ visualizerIntensity: 2 }).visualizerIntensity).toBe(1);
  });
  it("parses offsets and multiple timestamps and finds the active lyric", () => {
    const lines = parseLrc(
      "[ar:Artist]\n[offset:-500]\n[00:02.50][00:04.500]Real line\n[00:60]Invalid",
    );
    expect(lines).toEqual([
      { time: 2, text: "Real line" },
      { time: 4, text: "Real line" },
    ]);
    expect(findActiveLyricIndex(lines, 1)).toBe(-1);
    expect(findActiveLyricIndex(lines, 4)).toBe(1);
  });
  it("never substitutes a sample for a missing imported track", () => {
    expect(getTrack("local-missing")).toBeUndefined();
    expect(missingTrack("local-missing").isMissing).toBe(true);
  });
  it("keeps cloud operations disabled", async () => {
    expect(disabledCloudSync.status()).toBe("disabled");
    await expect(disabledCloudSync.push([])).rejects.toThrow("not enabled");
  });
});
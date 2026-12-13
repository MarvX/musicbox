export type VisualizerMode = "dynamic" | "balanced" | "minimal";
export type NavaSettings = {
  trueBlack: boolean;
  gapless: boolean;
  normalize: boolean;
  showExplicit: boolean;
  haptics: boolean;
  autoLyrics: boolean;
  artworkLookup: boolean;
  visualizerMode: VisualizerMode;
  visualizerIntensity: number;
};
export const DEFAULT_SETTINGS: NavaSettings = {
  trueBlack: false,
  gapless: true,
  normalize: false,
  showExplicit: true,
  haptics: true,
  autoLyrics: true,
  artworkLookup: true,
  visualizerMode: "balanced",
  visualizerIntensity: 0.65,
};
export function restoreSettings(saved: Partial<NavaSettings>): NavaSettings {
  const settings = { ...DEFAULT_SETTINGS };
  for (const key of [
    "trueBlack",
    "gapless",
    "normalize",
    "showExplicit",
    "haptics",
    "autoLyrics",
    "artworkLookup",
  ] as const) {
    if (typeof saved[key] === "boolean") settings[key] = saved[key];
  }
  if (["dynamic", "balanced", "minimal"].includes(saved.visualizerMode ?? ""))
    settings.visualizerMode = saved.visualizerMode!;
  if (typeof saved.visualizerIntensity === "number" && Number.isFinite(saved.visualizerIntensity))
    settings.visualizerIntensity = Math.max(0, Math.min(1, saved.visualizerIntensity));
  return settings;
}
import { useEffect, useRef } from "react";
import { useMusic } from "@/context/MusicContext";

/** DOM-only animation: no per-frame React state and no second audio source. */
export function AudioVisualizer() {
  const { getAnalyser, audioGraphVersion, isPlaying, settings, currentTrack } = useMusic();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const bars = Array.from(element.children) as HTMLElement[];
    const analyser = getAnalyser();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const data = new Uint8Array(analyser?.frequencyBinCount ?? 128);
    let frame = 0;
    let last = 0;
    const reset = () => {
      bars.forEach((bar) => {
        bar.style.transform = "scaleY(0.08)";
      });
      element.style.setProperty("--beat", "0");
    };
    const animate = (time: number) => {
      if (
        !analyser ||
        !isPlaying ||
        document.hidden ||
        reduced.matches ||
        settings.visualizerMode === "minimal"
      ) {
        reset();
        return;
      }
      frame = requestAnimationFrame(animate);
      if (time - last < (settings.visualizerMode === "dynamic" ? 33 : 50)) return;
      last = time;
      analyser.getByteFrequencyData(data);
      let bass = 0;
      bars.forEach((bar, index) => {
        const bin = Math.min(
          data.length - 1,
          Math.floor((index / bars.length) ** 1.7 * data.length * 0.8),
        );
        const energy = (data[bin] ?? 0) / 255;
        if (index < 5) bass += energy / 5;
        const scale =
          0.08 +
          energy *
            settings.visualizerIntensity *
            (settings.visualizerMode === "dynamic" ? 1.2 : 0.85);
        bar.style.transform = `scaleY(${Math.min(1, scale)})`;
      });
      element.style.setProperty("--beat", String(bass * settings.visualizerIntensity));
    };
    const restart = () => {
      cancelAnimationFrame(frame);
      reset();
      if (!document.hidden && !reduced.matches) frame = requestAnimationFrame(animate);
    };
    restart();
    document.addEventListener("visibilitychange", restart);
    reduced.addEventListener("change", restart);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", restart);
      reduced.removeEventListener("change", restart);
      reset();
    };
  }, [
    audioGraphVersion,
    currentTrack.audioId,
    getAnalyser,
    isPlaying,
    settings.visualizerIntensity,
    settings.visualizerMode,
  ]);
  return (
    <div>
      <div
        ref={root}
        aria-hidden="true"
        data-testid="audio-visualizer"
        className="nava-visualizer mt-5 flex h-20 items-end justify-center gap-1.5 rounded-2xl bg-accent/20 px-5 py-3"
      >
        {Array.from({ length: 24 }, (_, index) => (
          <span
            key={index}
            className="h-full w-1.5 rounded-full bg-primary"
            style={{
              transform: "scaleY(0.08)",
              transformOrigin: "bottom",
              transition: "transform 80ms linear",
            }}
          />
        ))}
      </div>
      <p className="mt-2 text-center text-[10px] text-muted-foreground">
        {settings.visualizerMode[0]?.toUpperCase()}
        {settings.visualizerMode.slice(1)} ·{" "}
        {currentTrack.audioId
          ? "Audio-reactive visualization"
          : "Import audio to visualize your music"}
      </p>
    </div>
  );
}
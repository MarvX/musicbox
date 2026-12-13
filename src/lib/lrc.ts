export type LyricLine = { time: number; text: string };

const TIMESTAMP = /\[(\d+):(\d{1,2})(?:[.,](\d{1,3}))?\]/g;
const METADATA = /^\[([a-zA-Z]+):(.*)\]$/;

function timestampSeconds(minutes: string, seconds: string, fraction = "") {
  const secondValue = Number(seconds);
  if (secondValue >= 60) return null;
  const milliseconds = fraction ? Number(fraction.padEnd(3, "0")) : 0;
  return Number(minutes) * 60 + secondValue + milliseconds / 1000;
}

/** Parse standard LRC without executing or interpreting any embedded markup. */
export function parseLrc(source: string): LyricLine[] {
  const lines = source.replace(/^\uFEFF/, "").split(/\r\n|\n|\r/);
  let offsetMilliseconds = 0;
  const parsed: Array<LyricLine & { order: number }> = [];

  lines.forEach((rawLine, order) => {
    const line = rawLine.trim();
    const metadata = line.match(METADATA);
    if (metadata?.[1]?.toLowerCase() === "offset") {
      const offset = Number(metadata[2]?.trim());
      if (Number.isFinite(offset)) offsetMilliseconds = Math.max(-60_000, Math.min(60_000, offset));
      return;
    }

    TIMESTAMP.lastIndex = 0;
    const timestamps: number[] = [];
    let match: RegExpExecArray | null;
    while ((match = TIMESTAMP.exec(line)) !== null) {
      const time = timestampSeconds(match[1] ?? "0", match[2] ?? "0", match[3]);
      if (time !== null) timestamps.push(time);
    }
    if (!timestamps.length) return;

    const text = line
      .replace(TIMESTAMP, "")
      .replace(/<\d+:\d{1,2}(?:[.,]\d{1,3})?>/g, "")
      .trim();
    timestamps.forEach((time) => parsed.push({ time, text, order }));
  });

  return parsed
    .sort((a, b) => a.time - b.time || a.order - b.order)
    .map(({ time, text }) => ({
      time: Math.max(0, time + offsetMilliseconds / 1000),
      text,
    }));
}

export function findActiveLyricIndex(lines: LyricLine[], progress: number, userOffset = 0) {
  const adjusted = progress + userOffset;
  if (!lines.length || adjusted < (lines[0]?.time ?? 0)) return -1;
  let low = 0;
  let high = lines.length - 1;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    if ((lines[middle]?.time ?? Number.POSITIVE_INFINITY) <= adjusted) low = middle + 1;
    else high = middle - 1;
  }
  return high;
}
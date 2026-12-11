export function PlayingIndicator({ paused = false }: { paused?: boolean }) {
  return (
    <span className="flex h-4 items-end gap-[2px]" aria-label={paused ? "Paused" : "Now playing"}>
      {[0, 1, 2].map((bar) => (
        <span
          key={bar}
          className={`w-[2px] rounded-full bg-primary ${paused ? "h-1.5" : "playing-bar h-3.5"}`}
          style={{ animationDelay: `${bar * 160}ms` }}
        />
      ))}
    </span>
  );
}
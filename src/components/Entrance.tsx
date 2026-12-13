import { useEffect, useState } from "react";
import { Brand } from "@/components/Brand";
export function Entrance() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      if (sessionStorage.getItem("nava-entrance")) return;
      sessionStorage.setItem("nava-entrance", "seen");
    } catch {
      /* Session storage is optional. */
    }
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 1800);
    return () => window.clearTimeout(timer);
  }, []);
  if (!visible) return null;
  return (
    <aside
      aria-label="Welcome to NAVA"
      className="nava-entrance pointer-events-none fixed left-1/2 top-5 z-[70] flex w-[min(90vw,390px)] -translate-x-1/2 items-center gap-4 rounded-2xl border border-primary/20 bg-popover/95 p-4 shadow-xl backdrop-blur-xl"
    >
      <Brand />
      <span className="flex-1 text-xs text-muted-foreground">Room to breathe.</span>
      <button
        onClick={() => setVisible(false)}
        className="pointer-events-auto rounded-full px-2 py-2 text-xs text-primary"
        aria-label="Skip introduction"
      >
        Skip
      </button>
    </aside>
  );
}
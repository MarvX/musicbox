import { ArtworkDialog } from "@/components/ArtworkDialog";
import { Entrance } from "@/components/Entrance";
import { LyricsPrefetch } from "@/components/LyricsScreen";
import type { ReactNode } from "react";
import { Home, Library, ListMusic, Search, Settings2 } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";

import { cn } from "@/lib/utils";
import { Brand } from "@/components/Brand";
import { MiniPlayer } from "@/components/MiniPlayer";
import { PlayerScreens } from "@/components/NowPlaying";
import { ImportDialog } from "@/components/ImportDialog";
import { Toaster } from "@/components/ui/sonner";

const navigation = [
  { to: "/", label: "Home", icon: Home },
  { to: "/search", label: "Search", icon: Search },
  { to: "/library", label: "Library", icon: Library },
  { to: "/playlists", label: "Playlists", icon: ListMusic },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isActive = (to: string) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-24 flex-col items-center border-r border-border bg-background py-6 lg:flex">
        <Link to="/" aria-label="NAVA home">
          <Brand compact />
        </Link>
        <nav className="mt-14 flex flex-1 flex-col gap-3" aria-label="Main navigation">
          {navigation.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={cn(
                "group relative flex size-12 items-center justify-center rounded-2xl transition-colors",
                isActive(to)
                  ? "bg-accent text-primary"
                  : "text-muted-foreground hover:bg-card hover:text-foreground",
              )}
              aria-label={label}
            >
              <Icon className="size-5" strokeWidth={isActive(to) ? 2.2 : 1.7} />
              <span className="pointer-events-none absolute left-16 rounded-lg border border-border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                {label}
              </span>
            </Link>
          ))}
        </nav>
        <Link
          to="/settings"
          className={cn(
            "grid size-12 place-items-center rounded-2xl",
            isActive("/settings")
              ? "bg-accent text-primary"
              : "text-muted-foreground hover:bg-card hover:text-foreground",
          )}
          aria-label="Settings"
        >
          <Settings2 className="size-5" />
        </Link>
      </aside>
      <main className="min-h-screen lg:pl-24">{children}</main>
      <nav
        className="fixed inset-x-4 bottom-[calc(12px+env(safe-area-inset-bottom))] z-40 mx-auto flex h-[64px] max-w-[390px] items-center justify-around rounded-[22px] border border-input bg-popover/90 px-2 shadow-xl backdrop-blur-xl lg:hidden"
        aria-label="Main navigation"
      >
        {navigation.map(({ to, label, icon: Icon }) => {
          const active = isActive(to);
          return (
            <Link
              key={to}
              to={to}
              className={cn(
                "relative flex h-12 min-w-[64px] items-center justify-center gap-1.5 rounded-2xl px-3 transition-all duration-300 pressable",
                active ? "bg-accent text-primary" : "text-muted-foreground hover:text-foreground",
              )}
              aria-current={active ? "page" : undefined}
            >
              <Icon className="size-[19px] shrink-0" strokeWidth={active ? 2.3 : 1.7} />
              <span
                className={cn(
                  "overflow-hidden text-[10px] font-medium transition-all duration-300",
                  active ? "max-w-16 opacity-100" : "max-w-0 opacity-0",
                )}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </nav>
      <MiniPlayer />
      <PlayerScreens />
      <ImportDialog />
      <ArtworkDialog />
      <Entrance />
      <LyricsPrefetch />
      <Toaster
        position="top-center"
        toastOptions={{ className: "border-border bg-popover text-popover-foreground" }}
      />
    </div>
  );
}
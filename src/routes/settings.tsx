import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowLeft,
  AudioLines,
  ChevronRight,
  Database,
  FolderInput,
  HardDrive,
  Info,
  Library,
  Moon,
  Music2,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Vibrate,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { useMusic, type NavaSettings } from "@/context/MusicContext";
import { tracks } from "@/data/music";
import { Brand } from "@/components/Brand";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — NAVA" },
      {
        name: "description",
        content: "Tune NAVA’s appearance, playback, library, and import preferences.",
      },
      { property: "og:title", content: "Settings — NAVA" },
      { property: "og:description", content: "Make NAVA feel like your own." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { settings, updateSetting, setImportOpen } = useMusic();
  const [aboutOpen, setAboutOpen] = useState(false);
  const [equalizer, setEqualizer] = useState("Natural");
  return (
    <div className="page-enter mx-auto max-w-[760px] px-5 pb-56 pt-[calc(16px+env(safe-area-inset-top))] sm:px-8 lg:pb-32 lg:pt-7">
      <div className="mb-8 flex items-center gap-2">
        <Link
          to="/"
          className="grid size-11 place-items-center rounded-full text-muted-foreground hover:bg-card hover:text-foreground lg:hidden"
          aria-label="Back home"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <div>
          <h1 className="text-[27px] font-semibold tracking-[-0.04em] text-foreground">Settings</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Make NAVA feel like your own.</p>
        </div>
      </div>
      <SettingsGroup title="Appearance" icon={Moon}>
        <SettingToggle
          icon={Sparkles}
          title="True black"
          description="Pure black background for OLED displays"
          checked={settings.trueBlack}
          onChange={(value) => updateSetting("trueBlack", value)}
        />
      </SettingsGroup>
      <SettingsGroup title="Audio" icon={AudioLines}>
        <div className="flex min-h-[68px] items-center gap-3 px-4 py-3">
          <SlidersHorizontal className="size-[18px] text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-foreground">Equalizer preset</p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Preview preference · native audio later
            </p>
          </div>
          <select
            value={equalizer}
            onChange={(event) => setEqualizer(event.target.value)}
            className="rounded-lg border border-input bg-secondary px-2.5 py-2 text-xs text-foreground outline-none"
            aria-label="Equalizer preset"
          >
            {["Natural", "Warm", "Bright", "Bass", "Flat"].map((preset) => (
              <option key={preset}>{preset}</option>
            ))}
          </select>
        </div>
        <SettingToggle
          icon={AudioLines}
          title="Normalize volume"
          description="Keep a consistent listening level"
          checked={settings.normalize}
          onChange={(value) => updateSetting("normalize", value)}
        />
      </SettingsGroup>
      <SettingsGroup title="Playback" icon={Music2}>
        <SettingToggle
          icon={Music2}
          title="Gapless playback"
          description="Flow smoothly between album tracks"
          checked={settings.gapless}
          onChange={(value) => updateSetting("gapless", value)}
        />
        <SettingToggle
          icon={Vibrate}
          title="Haptic feedback"
          description="Subtle feedback on playback controls"
          checked={settings.haptics}
          onChange={(value) => updateSetting("haptics", value)}
        />
        <SettingToggle
          icon={ShieldCheck}
          title="Show explicit content"
          description="Include tracks marked as explicit"
          checked={settings.showExplicit}
          onChange={(value) => updateSetting("showExplicit", value)}
        />
      </SettingsGroup>
      <SettingsGroup title="Library & storage" icon={Library}>
        <button
          onClick={() => setImportOpen(true)}
          className="flex min-h-[68px] w-full items-center gap-3 px-4 py-3 text-left hover:bg-card"
        >
          <FolderInput className="size-[18px] text-muted-foreground" />
          <span className="flex-1">
            <span className="block text-sm font-medium text-foreground">Import music</span>
            <span className="mt-1 block text-[11px] text-muted-foreground">
              Audio files and ZIP archives
            </span>
          </span>
          <ChevronRight className="size-4 text-muted-foreground" />
        </button>
        <button
          onClick={() => toast.success("Library is up to date")}
          className="flex min-h-[68px] w-full items-center gap-3 px-4 py-3 text-left hover:bg-card"
        >
          <RefreshCw className="size-[18px] text-muted-foreground" />
          <span className="flex-1">
            <span className="block text-sm font-medium text-foreground">Rescan library</span>
            <span className="mt-1 block text-[11px] text-muted-foreground">
              Check mock folders for changes
            </span>
          </span>
          <ChevronRight className="size-4 text-muted-foreground" />
        </button>
        <div className="px-4 py-5">
          <div className="flex items-center gap-3">
            <HardDrive className="size-[18px] text-muted-foreground" />
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">Device storage</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Sample library estimate</p>
            </div>
            <span className="text-xs text-muted-foreground">3.8 GB of 128 GB</span>
          </div>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-secondary">
            <div className="h-full w-[12%] rounded-full bg-primary" />
          </div>
          <div className="mt-3 flex justify-between text-[11px] text-muted-foreground">
            <span>{tracks.length} tracks in prototype</span>
            <span>124.2 GB free</span>
          </div>
        </div>
      </SettingsGroup>
      <SettingsGroup title="About" icon={Info}>
        <button
          onClick={() => setAboutOpen(true)}
          className="flex min-h-[68px] w-full items-center gap-3 px-4 py-3 text-left hover:bg-card"
        >
          <Brand compact className="[&>div]:size-8" />
          <span className="flex-1">
            <span className="block text-sm font-medium text-foreground">About NAVA</span>
            <span className="mt-1 block text-[11px] text-muted-foreground">
              Design principles and implementation notes
            </span>
          </span>
          <ChevronRight className="size-4 text-muted-foreground" />
        </button>
        <div className="flex min-h-[58px] items-center gap-3 px-4">
          <Smartphone className="size-[18px] text-muted-foreground" />
          <span className="flex-1 text-sm font-medium text-foreground">Version</span>
          <span className="text-xs text-muted-foreground">1.0.0 · Web prototype</span>
        </div>
      </SettingsGroup>
      <p className="mt-8 text-center text-[11px] leading-5 text-muted-foreground">
        Your preferences stay in this browser.
        <br />
        No account. No cloud streaming. Just your music.
      </p>
      <Dialog open={aboutOpen} onOpenChange={setAboutOpen}>
        <DialogContent className="border-border bg-popover text-popover-foreground sm:rounded-2xl">
          <DialogHeader>
            <Brand />
            <DialogTitle className="pt-3">Music, with room to breathe.</DialogTitle>
            <DialogDescription className="leading-6">
              NAVA is a premium, offline-first personal music environment. This interactive
              prototype demonstrates the complete product experience with local sample content.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-border bg-card p-4 text-xs leading-6 text-muted-foreground">
            <p className="font-medium text-foreground">Designed for a future Flutter app</p>
            <p className="mt-1">
              Real audio decoding, background playback, lock-screen controls, ZIP extraction, native
              file access, metadata, LRC synchronization, and audio processing are native-only
              follow-up work. Playback and import progress here are intentionally simulated.
            </p>
          </div>
          <p className="text-center text-[11px] text-muted-foreground">
            NAVA 1.0.0 · Crafted for quiet listening
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SettingsGroup({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof Moon;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-7">
      <h2 className="mb-3 flex items-center gap-2 px-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
        <Icon className="size-3.5" />
        {title}
      </h2>
      <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card/45">
        {children}
      </div>
    </section>
  );
}

function SettingToggle({
  icon: Icon,
  title,
  description,
  checked,
  onChange,
}: {
  icon: typeof Moon;
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex min-h-[68px] items-center gap-3 px-4 py-3">
      <Icon className="size-[18px] shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="mt-1 text-[11px] leading-4 text-muted-foreground">{description}</p>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        className="data-[state=checked]:bg-primary data-[state=unchecked]:bg-subtle"
        aria-label={title}
      />
    </div>
  );
}
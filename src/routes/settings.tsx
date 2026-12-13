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

import { useMusic } from "@/context/MusicContext";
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
  const { settings, updateSetting, setImportOpen, importedTracks } = useMusic();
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
          description="Preference only · audio normalization is not implemented"
          checked={settings.normalize}
          onChange={(value) => updateSetting("normalize", value)}
        />
      </SettingsGroup>
      <SettingsGroup title="Playback" icon={Music2}>
        <SettingToggle
          icon={Music2}
          title="Gapless playback"
          description="Preference only · seamless transitions are not guaranteed"
          checked={settings.gapless}
          onChange={(value) => updateSetting("gapless", value)}
        />
        <SettingToggle
          icon={Vibrate}
          title="Haptic feedback"
          description="Preference only · device feedback is not implemented"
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
        <div className="px-4 py-5 text-xs text-muted-foreground">
          <p>
            {importedTracks.length} imported tracks ·{" "}
            {(importedTracks.reduce((sum, track) => sum + (track.fileSize ?? 0), 0) / 1e6).toFixed(
              1,
            )}{" "}
            MB audio
          </p>
          <p className="mt-2">Stored in this browser, not a backup. Keep your original files.</p>
        </div>
      </SettingsGroup>
      <SettingsGroup title="Lyrics & visualization" icon={AudioLines}>
        <SettingToggle
          icon={Music2}
          title="Automatic lyrics"
          description="Send title, artist, album and duration to LRCLIB. Audio is never uploaded. Turn off to stop automatic lookup."
          checked={settings.autoLyrics}
          onChange={(value) => updateSetting("autoLyrics", value)}
        />
        <SettingToggle
          icon={Sparkles}
          title="Artwork lookup"
          description="Allow manual internet cover searches; every selection requires confirmation."
          checked={settings.artworkLookup}
          onChange={(value) => updateSetting("artworkLookup", value)}
        />
        <label className="flex items-center justify-between gap-3 px-4 py-4 text-sm">
          Visualizer mode
          <select
            aria-label="Visualizer mode"
            value={settings.visualizerMode}
            onChange={(event) => {
              const mode = event.target.value;
              if (mode === "dynamic" || mode === "balanced" || mode === "minimal")
                updateSetting("visualizerMode", mode);
            }}
            className="rounded-lg border border-input bg-secondary p-2"
          >
            <option value="dynamic">Dynamic</option>
            <option value="balanced">Balanced</option>
            <option value="minimal">Minimal</option>
          </select>
        </label>
        <label className="flex items-center gap-4 px-4 py-4 text-sm">
          Intensity
          <input
            aria-label="Visualizer intensity"
            className="min-w-0 flex-1 accent-primary"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.visualizerIntensity}
            onChange={(event) => updateSetting("visualizerIntensity", Number(event.target.value))}
          />
          <span>{Math.round(settings.visualizerIntensity * 100)}%</span>
        </label>
      </SettingsGroup>
      <SettingsGroup title="Cloud Sync" icon={Database}>
        <div className="px-4 py-5 text-sm">
          <p>Disabled · not yet enabled</p>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            Your library stays on this device. Future sync requires separate approval for accounts,
            privacy, storage and costs. No uploads or remote resources are active.
          </p>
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
              NAVA is a premium, offline-first personal music environment. Import and play your own
              audio locally; design samples are labeled and do not play audio.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-border bg-card p-4 text-xs leading-6 text-muted-foreground">
            <p className="font-medium text-foreground">Local browser player</p>
            <p className="mt-1">
              ZIP extraction, local audio storage, metadata and browser playback are implemented.
              Background playback, lock-screen integration, native file access and audio processing
              remain future work. Internet lyrics and artwork depend on provider availability.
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
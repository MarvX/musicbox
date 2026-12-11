import logo from "@/assets/nava-official-logo.png.asset.json";
import { cn } from "@/lib/utils";

export function Brand({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)} aria-label="NAVA">
      <div className="size-10 shrink-0 overflow-hidden rounded-xl bg-background">
        <img src={"https://id-preview--95a57724-ce71-4a53-9a86-41e4f985629a.lovable.app" + logo.url} alt="" className="size-full object-contain" draggable={false} />
      </div>
      {!compact && (
        <span className="text-[19px] font-semibold tracking-[0.28em] text-foreground">NAVA</span>
      )}
    </div>
  );
}
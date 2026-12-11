import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center px-8 py-14 text-center">
      <div className="grid size-16 place-items-center rounded-2xl border border-border bg-card text-muted-foreground">
        <Icon className="size-6" strokeWidth={1.5} />
      </div>
      <h2 className="mt-5 text-lg font-semibold tracking-tight text-foreground">{title}</h2>
      <p className="mt-2 max-w-xs text-sm leading-6 text-muted-foreground">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
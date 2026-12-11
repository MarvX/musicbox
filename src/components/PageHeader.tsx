import { Settings2 } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { Brand } from "@/components/Brand";

export function PageHeader({
  title,
  subtitle,
  action,
  brand = false,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  brand?: boolean;
}) {
  return (
    <header className="mb-7 flex items-center justify-between gap-4">
      <div>
        {brand ? (
          <Brand />
        ) : (
          <>
            <h1 className="text-[27px] font-semibold tracking-[-0.04em] text-foreground">
              {title}
            </h1>
            {subtitle && <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>}
          </>
        )}
      </div>
      {action ?? (
        <Link
          to="/settings"
          className="grid size-11 place-items-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:text-foreground pressable"
          aria-label="Settings"
        >
          <Settings2 className="size-[18px]" />
        </Link>
      )}
    </header>
  );
}
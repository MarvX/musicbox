import type { ReactNode } from "react";

export function SectionHeading({
  title,
  action,
  className = "",
}: {
  title: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mb-4 flex items-center justify-between gap-4 ${className}`}>
      <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-foreground">{title}</h2>
      {action}
    </div>
  );
}
import type { ReactNode } from "react";

type CardProps = {
  children: ReactNode;
  className?: string;
};

export function GlassCard({ children, className = "" }: CardProps) {
  return (
    <article className={`rounded-xl border border-white/[0.08] bg-qace-surface p-5 ${className}`}>
      {children}
    </article>
  );
}

type BadgeProps = {
  children: ReactNode;
  tone?: "default" | "success" | "warning";
};

export function Badge({ children, tone = "default" }: BadgeProps) {
  const dot =
    tone === "success" ? "bg-emerald-400" : tone === "warning" ? "bg-amber-400" : "bg-qace-faint";

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] px-2 py-1 text-xs text-qace-muted">
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {children}
    </span>
  );
}

type ProgressProps = {
  label: string;
  value: number;
  hint?: string;
};

export function ProgressRow({ label, value, hint }: ProgressProps) {
  const safeValue = Math.max(0, Math.min(100, value));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-qace-muted">{label}</span>
        <span className="font-mono tabular-nums text-white">{safeValue.toFixed(0)}</span>
      </div>
      <div className="h-1.5 rounded-full bg-white/[0.08]">
        <div className="h-1.5 rounded-full bg-qace-primary transition-[width] duration-500" style={{ width: `${safeValue}%` }} />
      </div>
      {hint ? <p className="text-xs text-qace-faint">{hint}</p> : null}
    </div>
  );
}

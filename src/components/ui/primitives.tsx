import Link from "next/link";

export function Card({ children, className = "", as: As = "div", ...rest }: { children: React.ReactNode; className?: string; as?: "div" | "section" | "article" } & React.HTMLAttributes<HTMLElement>) {
  return (
    <As className={`rounded-xl border border-line bg-ink-2 ${className}`} {...rest}>
      {children}
    </As>
  );
}

export function CardHeader({ title, description, action, id }: { title: string; description?: string; action?: React.ReactNode; id?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
      <div>
        <h2 id={id} className="text-sm font-semibold text-paper">
          {title}
        </h2>
        {description ? <p className="mt-0.5 text-xs text-mute">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Stat({ label, value, hint, tone = "neutral" }: { label: string; value: React.ReactNode; hint?: React.ReactNode; tone?: "neutral" | "good" | "bad" | "accent" }) {
  const toneClass = { neutral: "text-paper", good: "text-ok", bad: "text-bad", accent: "text-[var(--color-accent)]" }[tone];
  return (
    <div className="rounded-xl border border-line bg-ink-2 p-5">
      <p className="label-mono">{label}</p>
      <p className={`mt-2 text-3xl font-semibold tabular-nums tracking-tight ${toneClass}`}>{value}</p>
      {hint ? <p className="mt-1 text-xs text-mute">{hint}</p> : null}
    </div>
  );
}

const BADGE_TONES = {
  neutral: "border-line-strong text-paper-2",
  good: "border-ok/40 bg-ok/10 text-ok",
  warn: "border-warn/40 bg-warn/10 text-warn",
  bad: "border-bad/40 bg-bad/10 text-bad",
  accent: "border-[var(--color-accent)]/50 text-[var(--color-accent)]",
} as const;

export function Badge({ children, tone = "neutral", className = "" }: { children: React.ReactNode; tone?: keyof typeof BADGE_TONES; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${BADGE_TONES[tone]} ${className}`}>{children}</span>;
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: { href: string; label: string } }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line-strong px-6 py-14 text-center">
      <span aria-hidden className="mb-4 grid size-10 place-items-center rounded-full border border-line-strong font-display text-xl italic text-[var(--color-accent)]">
        ∅
      </span>
      <p className="font-medium">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-mute">{body}</p>
      {action ? (
        <Link href={action.href} className="mt-5 rounded-full bg-paper px-4 py-2 text-sm font-medium text-ink">
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
      <div>
        {eyebrow ? <p className="label-mono mb-2 text-[var(--color-accent)]">{eyebrow}</p> : null}
        <h1 className="display text-4xl md:text-5xl">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-sm text-mute">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function ProgressBar({ value, label, tone = "accent" }: { value: number; label: string; tone?: "accent" | "good" | "warn" | "bad" }) {
  const color = { accent: "bg-[var(--color-accent)]", good: "bg-ok", warn: "bg-warn", bad: "bg-bad" }[tone];
  const v = Math.max(0, Math.min(100, value));
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} className="h-1.5 w-full overflow-hidden rounded-full bg-ink-4">
      <div className={`h-full rounded-full ${color} transition-[width] duration-700`} style={{ width: `${v}%` }} />
    </div>
  );
}

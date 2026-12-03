/** Small shared display components: badges, stat cards, score ring, page header. */
import type { Finding, Severity } from "@/lib/findings";

const severityStyle: Record<Severity, string> = {
  critical: "bg-danger text-white ring-danger/40",
  high: "bg-[#c15a1b] text-white ring-[#c15a1b]/40",
  medium: "bg-gold text-ink ring-gold/40",
  low: "bg-[#3b7ea1] text-white ring-[#3b7ea1]/40",
  info: "bg-panel-2 text-white ring-panel-2/40",
};

export function SeverityBadge({ severity, label }: { severity: Severity; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ${severityStyle[severity]}`}>
      <span aria-hidden className="size-1.5 rounded-full bg-current opacity-70" />
      {label}
    </span>
  );
}

const statusStyle: Record<Finding["status"], string> = {
  alert: "text-danger",
  watch: "text-warn",
  good: "text-ok",
  note: "text-muted",
};

const statusIcon: Record<Finding["status"], string> = { alert: "✕", watch: "!", good: "✓", note: "•" };

export function StatusText({ status, label }: { status: Finding["status"]; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${statusStyle[status]}`}>
      <span aria-hidden>{statusIcon[status]}</span>
      {label}
    </span>
  );
}

/** One dashboard number. `accent` tints the top rule and the figure. */
export function Stat({ label, value, accent = "emerald" }: { label: string; value: string | number; accent?: "emerald" | "gold" | "danger" | "muted" }) {
  const accents = {
    emerald: { rule: "from-emerald to-transparent", text: "text-emerald-strong" },
    gold: { rule: "from-gold to-transparent", text: "text-gold-ink" },
    danger: { rule: "from-danger to-transparent", text: "text-danger" },
    muted: { rule: "from-line to-transparent", text: "text-ink" },
  }[accent];
  return (
    <div className="card card-hover relative overflow-hidden">
      <span aria-hidden className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${accents.rule}`} />
      <div className="text-sm text-muted">{label}</div>
      <div className={`mt-1 text-3xl font-bold tabular-nums ${accents.text}`}>{value}</div>
    </div>
  );
}

/**
 * Circular feasibility score (0-100), drawn with one SVG circle whose dash offset
 * is animated by CSS. Colour follows the grade, like the PDF report.
 */
export function ScoreRing({
  score,
  grade,
  label,
  caption,
  size = 132,
  dark = false,
}: {
  score: number;
  grade: string;
  label: string;
  caption: string;
  size?: number;
  dark?: boolean;
}) {
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - score / 100);
  const color = score >= 80 ? "var(--color-ok)" : score >= 65 ? "#b97a0f" : score >= 50 ? "#c15a1b" : "#b3392e";

  return (
    <figure className="flex items-center gap-5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label}: ${score} / 100`}>
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={dark ? "rgba(255,255,255,0.16)" : "var(--color-emerald-soft)"} strokeWidth={stroke} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            // Start empty and draw to the real value; CSS keyframes do the motion.
            style={
              {
                "--ring-circumference": `${circumference}`,
                "--ring-offset": `${offset}`,
                strokeDashoffset: offset,
                animation: "draw-ring var(--duration-slow) var(--ease-out-soft) both",
                transform: "rotate(-90deg)",
                transformOrigin: "50% 50%",
              } as React.CSSProperties
            }
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-bold tabular-nums ${dark ? "text-white" : ""}`} style={dark ? undefined : { color }}>
            {score}
          </span>
          <span className={`text-[0.65rem] tracking-widest ${dark ? "text-white/75" : "text-muted"}`}>/ 100</span>
        </div>
      </div>
      <figcaption>
        <div className={`text-sm ${dark ? "text-white/85" : "text-muted"}`}>{label}</div>
        <div className="text-2xl font-bold" style={{ color: dark ? "#e7c96a" : color }}>
          {grade}
        </div>
        <p className={`mt-1 max-w-[18rem] text-sm ${dark ? "text-white/90" : "text-muted"}`}>{caption}</p>
      </figcaption>
    </figure>
  );
}

/** Consistent header for inner pages. */
export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
      <div>
        <h1 className="page-title">{title}</h1>
        {/* bdi isolates the text direction, so a mixed label stays readable. */}
        {subtitle && (
          <p className="page-sub">
            <bdi>{subtitle}</bdi>
          </p>
        )}
      </div>
      {children}
    </header>
  );
}

/** Friendly empty state with an icon, a sentence and an optional action. */
export function EmptyState({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line px-6 py-12 text-center">
      <svg aria-hidden width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" className="text-emerald">
        <path d="M3 17l5-5 4 4 8-8" />
        <path d="M14 8h6v6" strokeLinecap="round" />
      </svg>
      <p className="font-semibold text-ink">{title}</p>
      <p className="max-w-sm text-sm text-muted">{text}</p>
      {children}
    </div>
  );
}

/** Small labeled KPI tile used on the results page. */
export function KpiTile({ label, value, hint, accent = "emerald" }: { label: string; value: string; hint?: string; accent?: "emerald" | "gold" | "danger" | "muted" }) {
  const accents = {
    emerald: "bg-emerald",
    gold: "bg-gold",
    danger: "bg-danger",
    muted: "bg-line",
  }[accent];
  return (
    <div className="card relative overflow-hidden pt-6">
      <span aria-hidden className={`absolute inset-x-0 top-0 h-1 ${accents}`} />
      <div className="text-xs font-semibold text-muted">{label}</div>
      <div className="mt-1 text-xl font-bold tabular-nums text-deep">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </div>
  );
}

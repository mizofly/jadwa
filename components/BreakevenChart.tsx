/**
 * Landing-page chart: cumulative revenue vs cumulative costs (including the
 * initial investment) over the horizon. Where the two lines meet is the month
 * the plan passes break-even, marked with a gold dot. Drawn as inline SVG in
 * the same style as ProjectionChart — no chart library, numbers stay LTR.
 */
import { formatMoney } from "@/lib/format";
import type { AnalysisMetrics, AnalysisInputs } from "@/lib/engine";
import type { Lang } from "@/lib/i18n";

export default function BreakevenChart({
  inputs,
  metrics,
  lang,
  labels,
}: {
  inputs: AnalysisInputs;
  metrics: AnalysisMetrics;
  lang: Lang;
  labels: { revenue: string; costs: string; breakeven: string };
}) {
  // Cumulative revenue and cumulative total cost (investment upfront).
  const rev = metrics.series.map((p) => p.revenue);
  const cost = metrics.series.map((p) => p.costs);
  const cumRev = rev.map((_, i) => rev.slice(0, i + 1).reduce((a, b) => a + b, 0));
  const cumCost = cost.map((_, i) => inputs.initial_investment + cost.slice(0, i + 1).reduce((a, b) => a + b, 0));

  const n = metrics.series.length;
  const W = 640;
  const H = 250;
  const PAD = { top: 18, right: 14, bottom: 26, left: 56 };
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;

  const yMax = Math.max(cumRev[n - 1], cumCost[n - 1], 1);
  const px = (i: number) => PAD.left + (i * innerW) / (n - 1);
  const py = (v: number) => PAD.top + innerH - (v / yMax) * innerH;

  const revLine = cumRev.map((v, i) => `${i === 0 ? "M" : "L"}${px(i).toFixed(1)},${py(v).toFixed(1)}`).join(" ");
  const costLine = cumCost.map((v, i) => `${i === 0 ? "M" : "L"}${px(i).toFixed(1)},${py(v).toFixed(1)}`).join(" ");
  const revArea = `${revLine} L${px(n - 1).toFixed(1)},${(PAD.top + innerH).toFixed(1)} L${px(0).toFixed(1)},${(PAD.top + innerH).toFixed(1)} Z`;

  // First month where cumulative revenue covers cumulative costs (break-even).
  const beIdx = cumRev.findIndex((v, i) => v >= cumCost[i]);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * yMax);
  const monthTicks = [0, Math.round((n - 1) / 4), Math.round((n - 1) / 2), Math.round(((n - 1) * 3) / 4), n - 1];

  return (
    <figure>
      {/* Legend, above the chart so both languages read the same chart. */}
      <figcaption className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-0.5 w-4 rounded bg-emerald" />
          {labels.revenue}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-0.5 w-4 rounded bg-danger" />
          {labels.costs}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="inline-block size-2 rounded-full bg-gold" />
          {labels.breakeven}
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${labels.revenue} × ${labels.costs}`}>
        <defs>
          <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-emerald)" stopOpacity="0.30" />
            <stop offset="100%" stopColor="var(--color-emerald)" stopOpacity="0.04" />
          </linearGradient>
        </defs>

        {/* gridlines + y labels */}
        {ticks.map((v, i) => (
          <g key={i}>
            <line x1={PAD.left} y1={py(v)} x2={W - PAD.right} y2={py(v)} stroke="var(--color-line)" strokeWidth="0.6" />
            <text x={PAD.left - 6} y={py(v) + 3} textAnchor="end" fontSize="9" fill="var(--color-muted)">
              {Math.round(v).toLocaleString("en-US")}
            </text>
          </g>
        ))}

        {/* revenue area + line, then the costs line */}
        <path d={revArea} fill="url(#revFill)" />
        <path d={revLine} fill="none" stroke="var(--color-emerald)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        <path d={costLine} fill="none" stroke="var(--color-danger)" strokeWidth="2" strokeDasharray="1 0" strokeLinejoin="round" strokeLinecap="round" />

        {/* break-even crossing marker */}
        {beIdx >= 0 && (
          <g>
            <circle cx={px(beIdx)} cy={py(cumCost[beIdx])} r="5" fill="var(--color-gold)" stroke="var(--color-surface)" strokeWidth="1.5" />
            <line x1={px(beIdx)} y1={py(cumCost[beIdx]) + 5} x2={px(beIdx)} y2={PAD.top + innerH} stroke="var(--color-gold)" strokeWidth="1" strokeDasharray="4 3" />
            <text
              x={Math.min(px(beIdx) + 8, W - PAD.right - 4)}
              y={Math.max(py(cumCost[beIdx]) - 9, 12)}
              textAnchor={px(beIdx) > W * 0.72 ? "end" : "start"}
              fontSize="10.5"
              fontWeight="700"
              fill="var(--color-deep)"
            >
              {labels.breakeven}: {metrics.series[beIdx].month}
            </text>
          </g>
        )}

        {/* end value */}
        <circle cx={px(n - 1)} cy={py(cumRev[n - 1])} r="4" fill="var(--color-deep)" />
        <text x={W - PAD.right} y={py(cumRev[n - 1]) - 8} textAnchor="end" fontSize="10" fontWeight="700" fill="var(--color-deep)">
          {formatMoney(cumRev[n - 1], "SAR", lang)}
        </text>

        {/* month ticks */}
        {monthTicks.map((i) => (
          <text key={i} x={px(i)} y={H - 8} textAnchor="middle" fontSize="9" fill="var(--color-muted)">
            {metrics.series[i].month}
          </text>
        ))}
      </svg>
    </figure>
  );
}

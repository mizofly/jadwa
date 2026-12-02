/**
 * Cumulative-profit projection chart, drawn as inline SVG (no chart library).
 * Renders the same in Arabic and English pages — numbers stay LTR like the
 * rest of the Latin digits in the app.
 */
import { formatMoney } from "@/lib/format";
import type { AnalysisInputs, AnalysisMetrics } from "@/lib/engine";
import type { Lang } from "@/lib/i18n";

export default function ProjectionChart({
  inputs,
  metrics,
  currency,
  lang,
  labels,
}: {
  inputs: AnalysisInputs;
  metrics: AnalysisMetrics;
  currency: string;
  lang: Lang;
  labels: { investment: string; payback: string };
}) {
  const series = metrics.series;
  const W = 640;
  const H = 260;
  const PAD = { top: 16, right: 60, bottom: 26, left: 54 };
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;

  const yMin = Math.min(0, ...series.map((p) => p.cumulative), inputs.initial_investment);
  const yMax = Math.max(...series.map((p) => p.cumulative), inputs.initial_investment, 1);
  const px = (i: number) => PAD.left + (i * innerW) / (series.length - 1);
  const py = (v: number) => PAD.top + innerH - ((v - yMin) * innerH) / (yMax - yMin || 1);

  const line = series.map((p, i) => `${i === 0 ? "M" : "L"}${px(i).toFixed(1)},${py(p.cumulative).toFixed(1)}`).join(" ");
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => yMin + t * (yMax - yMin));
  const monthTicks = [0, Math.round((series.length - 1) / 4), Math.round((series.length - 1) / 2), Math.round(((series.length - 1) * 3) / 4), series.length - 1];

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${series.length}-month cumulative profit projection`}>
        <rect x={PAD.left} y={PAD.top} width={innerW} height={innerH} fill="var(--color-emerald-soft)" opacity="0.35" rx="6" />
        {/* gridlines + y labels */}
        {ticks.map((v, i) => (
          <g key={i}>
            <line x1={PAD.left} y1={py(v)} x2={W - PAD.right} y2={py(v)} stroke="var(--color-line)" strokeWidth="0.6" />
            <text x={PAD.left - 6} y={py(v) + 3} textAnchor="end" fontSize="9" fill="var(--color-muted)">
              {Math.round(v).toLocaleString("en-US")}
            </text>
          </g>
        ))}
        {/* zero line */}
        {yMin < 0 && <line x1={PAD.left} y1={py(0)} x2={W - PAD.right} y2={py(0)} stroke="var(--color-muted)" strokeWidth="1" />}
        {/* investment line (gold, dashed) */}
        {inputs.initial_investment > 0 && (
          <g>
            <line x1={PAD.left} y1={py(inputs.initial_investment)} x2={W - PAD.right} y2={py(inputs.initial_investment)} stroke="var(--color-gold)" strokeWidth="1.5" strokeDasharray="5 4" />
            <text x={W - PAD.right + 4} y={py(inputs.initial_investment) + 3} fontSize="9" fill="var(--color-gold)" fontWeight="600">
              {labels.investment}
            </text>
          </g>
        )}
        {/* cumulative profit line */}
        <path d={line} fill="none" stroke="var(--color-emerald)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {/* payback marker */}
        {metrics.payback_months !== null &&
          (() => {
            const p = series[metrics.payback_months - 1];
            return (
              <g>
                <circle cx={px(p.month - 1)} cy={py(p.cumulative)} r="4.5" fill="var(--color-gold)" stroke="var(--color-surface)" strokeWidth="1.5" />
                <text x={px(p.month - 1)} y={py(p.cumulative) - 9} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--color-deep)">
                  {labels.payback} {p.month}
                </text>
              </g>
            );
          })()}
        {/* end point + last value */}
        {(() => {
          const last = series[series.length - 1];
          return (
            <g>
              <circle cx={px(series.length - 1)} cy={py(last.cumulative)} r="4" fill="var(--color-deep)" />
              <text x={W - PAD.right} y={py(last.cumulative) - 10} textAnchor="end" fontSize="10" fontWeight="700" fill="var(--color-deep)">
                {formatMoney(last.cumulative, currency, lang)}
              </text>
            </g>
          );
        })()}
        {/* month ticks */}
        {monthTicks.map((i) => (
          <text key={i} x={px(i)} y={H - 8} textAnchor="middle" fontSize="9" fill="var(--color-muted)">
            {series[i].month}
          </text>
        ))}
      </svg>
    </figure>
  );
}

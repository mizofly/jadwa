/**
 * Sensitivity heat table: first-month profit for combinations of price change
 * (rows) and demand change (columns). Green cells profit, red cells lose.
 */
import { sensitivityGrid, type AnalysisInputs } from "@/lib/engine";
import { formatMoney } from "@/lib/format";
import type { Lang } from "@/lib/i18n";

export default function SensitivityTable({
  inputs,
  currency,
  lang,
  labels,
}: {
  inputs: AnalysisInputs;
  currency: string;
  lang: Lang;
  labels: { price: string; demand: string; heading: string };
}) {
  const grid = sensitivityGrid(inputs);
  return (
    <div className="overflow-x-auto">
      <table className="data-table min-w-[30rem]">
        <thead>
          <tr>
            <th className="whitespace-nowrap">
              {labels.price} \ {labels.demand}
            </th>
            {grid.deltas.map((d) => (
              <th key={d} className="text-center">
                {d > 0 ? "+" : ""}
                {d}%
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.deltas.map((dp, r) => (
            <tr key={dp}>
              <td className="text-center font-bold text-deep">
                {dp > 0 ? "+" : ""}
                {dp}%
              </td>
              {grid.deltas.map((du, c) => {
                const cell = grid.cells[r * 5 + c];
                const good = cell.profit >= 0;
                return (
                  <td
                    key={du}
                    className={`text-center font-semibold tabular-nums ${good ? "bg-emerald-soft/60 text-ok" : "bg-danger-soft text-danger"}`}
                  >
                    {formatMoney(cell.profit, currency, lang)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <caption className="mt-2 block text-xs text-muted">{labels.heading}</caption>
    </div>
  );
}

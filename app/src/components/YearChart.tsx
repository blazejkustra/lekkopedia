import type { CSSProperties } from "react";
import { formatNumber, yearOf } from "../lib/format.ts";

const MIN_SHARE = 0.01;

export function countByYear(dates: Array<string | undefined>) {
  const counts = new Map<number, number>();
  for (const date of dates) {
    const year = yearOf(date);
    if (year) {
      counts.set(year, (counts.get(year) ?? 0) + 1);
    }
  }
  return counts;
}

function yearRange(from: number, to: number) {
  return Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index);
}

function share(count: number, max: number) {
  return count === 0 ? 0 : Math.max(MIN_SHARE, count / max);
}

type YearChartProps = { counts: Map<number, number>; from: number; to?: number; label: string };

export function YearChart({ counts, from, to = new Date().getFullYear(), label }: YearChartProps) {
  const max = Math.max(1, ...counts.values());
  return (
    <ol className="year-chart" aria-label={label}>
      {yearRange(from, to).map((year) => {
        const count = counts.get(year) ?? 0;
        return (
          <li key={year}>
            <span className="year-chart-year">{year}</span>
            <span className="year-chart-bar" style={{ "--share": share(count, max) } as CSSProperties}>
              <span />
            </span>
            <span className="year-chart-count">{count > 0 ? formatNumber(count) : <span className="visually-hidden">0</span>}</span>
          </li>
        );
      })}
    </ol>
  );
}

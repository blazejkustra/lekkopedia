import { episodesLabel, formatNumber } from "../lib/format.ts";

export function RankedCount({ count, label = episodesLabel(count) }: { count: number; label?: string }) {
  return (
    <span className="ranked-count">
      <span aria-hidden="true">{formatNumber(count)}</span>
      <span className="visually-hidden">{label}</span>
    </span>
  );
}

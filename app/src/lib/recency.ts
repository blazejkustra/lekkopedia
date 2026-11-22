import { shuffled } from "./random.ts";

export const RECENT_YEARS = 3;
export const RECENT_SHARE = 2 / 3;

export function recentCutoff(years = RECENT_YEARS) {
  const date = new Date();
  date.setFullYear(date.getFullYear() - years);
  return date.toISOString().slice(0, 10);
}

export function isRecent(date: string | undefined, cutoff = recentCutoff()) {
  return date !== undefined && date >= cutoff;
}

function interleave<T>(primary: T[], secondary: T[]) {
  const ratio = secondary.length === 0 ? primary.length : Math.max(1, Math.round(primary.length / secondary.length));
  const result: T[] = [];
  let secondaryIndex = 0;
  primary.forEach((item, index) => {
    result.push(item);
    if ((index + 1) % ratio === 0 && secondaryIndex < secondary.length) {
      result.push(secondary[secondaryIndex]);
      secondaryIndex += 1;
    }
  });
  return [...result, ...secondary.slice(secondaryIndex)];
}

export function mixByRecency<T>(recent: T[], older: T[], count: number, recentShare = RECENT_SHARE) {
  const recentCount = Math.min(recent.length, Math.round(count * recentShare));
  const olderCount = Math.min(older.length, count - recentCount);
  return interleave(recent.slice(0, recentCount), older.slice(0, olderCount));
}

export function sampleByRecency<T>(items: T[], dateOf: (item: T) => string | undefined, count: number, random: () => number) {
  const cutoff = recentCutoff();
  const pool = shuffled(items, random);
  return mixByRecency(
    pool.filter((item) => isRecent(dateOf(item), cutoff)),
    pool.filter((item) => !isRecent(dateOf(item), cutoff)),
    count,
  );
}

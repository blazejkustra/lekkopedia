import type { PhraseStat } from "@/data/types";

const FIRST_YEAR = 2011;

export type YearCount = { year: number; count: number };

export function fillYears(byYear: PhraseStat["byYear"]): YearCount[] {
  const counts = new Map(byYear.map((item) => [item.year, item.count]));
  const years = Array.from({ length: new Date().getFullYear() - FIRST_YEAR + 1 }, (_, index) => FIRST_YEAR + index);
  return years.map((year) => ({ year, count: counts.get(year) ?? 0 }));
}

export function maxCount(years: YearCount[]) {
  return Math.max(1, ...years.map((item) => item.count));
}

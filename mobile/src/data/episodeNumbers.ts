import type { EpisodeRef } from "./types";
import rows from "./episode-numbers.json";

type Row = [number: number, videoId: string, title: string, date: string];

export type NumberLookup = { number: number; matches: EpisodeRef[]; highestKnown: number };

const ROWS = rows as Row[];
const NUMBER_QUERY = /^(?:(?:ls|lekko\s+stronniczy)\s*)?(?:(?:odcinek|odc\.?|nr\.?|numer)\s*)?#?\s*(\d{1,4})$/i;

export function parseEpisodeNumber(term: string) {
  const match = term.trim().match(NUMBER_QUERY);
  return match ? Number(match[1]) : null;
}

export function lookupEpisodeNumber(term: string): NumberLookup | null {
  const number = parseEpisodeNumber(term);
  if (number === null) {
    return null;
  }
  const matches = ROWS.filter((row) => row[0] === number).map(([episodeNumber, videoId, title, date]) => ({
    number: episodeNumber,
    videoId,
    title,
    date,
  }));
  return { number, matches, highestKnown: ROWS[ROWS.length - 1]?.[0] ?? 0 };
}

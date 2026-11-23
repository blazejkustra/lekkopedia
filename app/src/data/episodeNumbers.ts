import { useEffect, useState } from "react";
import type { EpisodeRef } from "./types.ts";

type Row = [number: number, videoId: string, title: string, date: string];

export type NumberLookup = { number: number; matches: EpisodeRef[]; highestKnown: number };

const NUMBER_QUERY = /^(?:(?:ls|lekko\s+stronniczy)\s*)?(?:(?:odcinek|odc\.?|nr\.?|numer)\s*)?#?\s*(\d{1,4})$/i;

let rowsRequest: Promise<Row[]> | null = null;

function loadRows() {
  rowsRequest ??= import("./episode-numbers.json?raw").then((module) => JSON.parse(module.default) as Row[]);
  return rowsRequest;
}

export function parseEpisodeNumber(term: string) {
  const match = term.trim().match(NUMBER_QUERY);
  return match ? Number(match[1]) : null;
}

function lookup(rows: Row[], number: number): NumberLookup {
  const matches = rows
    .filter((row) => row[0] === number)
    .map(([episodeNumber, videoId, title, date]) => ({ number: episodeNumber, videoId, title, date }));
  return { number, matches, highestKnown: rows[rows.length - 1]?.[0] ?? 0 };
}

export function useEpisodeNumberLookup(term: string) {
  const number = parseEpisodeNumber(term);
  const [result, setResult] = useState<NumberLookup | null>(null);
  useEffect(() => {
    if (number === null) {
      setResult(null);
      return;
    }
    let active = true;
    void loadRows().then((rows) => {
      if (active) {
        setResult(lookup(rows, number));
      }
    });
    return () => {
      active = false;
    };
  }, [number]);
  if (number === null) {
    return null;
  }
  return result?.number === number ? result : undefined;
}

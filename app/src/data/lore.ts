import { useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { isRecent, mixByRecency, recentCutoff } from "../lib/recency.ts";
import type { LoreEntry, LoreForEpisode } from "./types.ts";

const LIST_LIMIT = 1000;

const HIDDEN_SLUGS = new Set(["klaniamy-sie-az-po-same-kule"]);

function isVisible(entry: { slug: string }) {
  return !HIDDEN_SLUGS.has(entry.slug);
}

export function useLoreList(kind?: LoreEntry["kind"]): LoreEntry[] | undefined {
  const entries = useQuery(api.lore.list, { kind, limit: LIST_LIMIT });
  return useMemo(() => entries?.filter(isVisible), [entries]);
}

const CLASSICS_POOL = 40;

function isClassic(entry: LoreEntry, cutoff: string) {
  return !isRecent(entry.lastSeen.episode.date, cutoff);
}

export function useLoreFeatured(limit: number): LoreEntry[] | undefined {
  const featured = useQuery(api.lore.featured, { kind: "joke", limit: limit + HIDDEN_SLUGS.size });
  const topByRank = useQuery(api.lore.list, { kind: "joke", limit: CLASSICS_POOL });
  return useMemo(() => {
    if (!featured || !topByRank) {
      return undefined;
    }
    const cutoff = recentCutoff();
    const recent = featured.filter(isVisible).filter((entry) => !isClassic(entry, cutoff));
    const classics = topByRank.filter(isVisible).filter((entry) => isClassic(entry, cutoff));
    return mixByRecency(recent, classics, limit);
  }, [featured, topByRank, limit]);
}

export function useLoreTrending(limit: number): LoreEntry[] | undefined {
  const entries = useQuery(api.lore.trending, { kind: "joke", limit: limit + HIDDEN_SLUGS.size });
  return useMemo(() => entries?.filter(isVisible).slice(0, limit), [entries, limit]);
}

export function useLoreEntry(slug: string) {
  const record = useQuery(api.lore.get, HIDDEN_SLUGS.has(slug) ? "skip" : { slug });
  return HIDDEN_SLUGS.has(slug) ? null : record;
}

export function useLoreForEpisode(videoId: string): LoreForEpisode[] | undefined {
  const entries = useQuery(api.lore.forEpisode, { videoId });
  return useMemo(() => entries?.filter(isVisible), [entries]);
}

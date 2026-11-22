import { useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { isRecent, mixByRecency, recentCutoff } from "../lib/recency.ts";
import type { LoreEntry } from "./types.ts";

const LIST_LIMIT = 1000;
const CLASSICS_POOL = 40;

function isClassic(entry: LoreEntry, cutoff: string) {
  return !isRecent(entry.lastSeen.episode.date, cutoff);
}

export function useLoreList(kind?: LoreEntry["kind"]) {
  return useQuery(api.lore.list, { kind, limit: LIST_LIMIT });
}

export function useLoreFeatured(limit: number) {
  const featured = useQuery(api.lore.featured, { kind: "joke", limit });
  const topByRank = useQuery(api.lore.list, { kind: "joke", limit: CLASSICS_POOL });
  return useMemo(() => {
    if (!featured || !topByRank) {
      return undefined;
    }
    const cutoff = recentCutoff();
    const recent = featured.filter((entry) => !isClassic(entry, cutoff));
    const classics = topByRank.filter((entry) => isClassic(entry, cutoff));
    return mixByRecency(recent, classics, limit);
  }, [featured, topByRank, limit]);
}

export function useLoreTrending(limit: number) {
  return useQuery(api.lore.trending, { kind: "joke", limit });
}

export function useLoreEntry(slug: string) {
  return useQuery(api.lore.get, { slug });
}

export function useLoreForEpisode(videoId: string) {
  return useQuery(api.lore.forEpisode, { videoId });
}

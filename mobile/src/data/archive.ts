import { useEffect, useState } from "react";
import { usePaginatedQuery, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import type { Doc, Id } from "../../../app/convex/_generated/dataModel";
import { api } from "@/lib/convex";

export type SearchResult = FunctionReturnType<typeof api.search.all>;
export type TopicHit = SearchResult["topics"][number];
export type SegmentHit = SearchResult["segments"][number];
export type Topic = Doc<"topics">;
export type Segment = Doc<"transcriptSegments">;
export type Episode = Doc<"episodes">;

const SEGMENT_PAGE = 400;

export function useSearch(term: string) {
  const trimmed = term.trim();
  return useQuery(api.search.all, trimmed.length < 2 ? "skip" : { term: trimmed });
}

export function useEpisode(videoId: string | null) {
  return useQuery(api.episodes.get, videoId ? { videoId } : "skip");
}

export function useLatestEpisodes(count: number) {
  const { results, status } = usePaginatedQuery(api.episodes.list, { sort: "newest" }, { initialNumItems: count });
  return status === "LoadingFirstPage" ? undefined : results.slice(0, count);
}

export function useFullTranscript(episodeId: Id<"episodes"> | null) {
  const { results, status, loadMore } = usePaginatedQuery(
    api.episodes.transcript,
    episodeId ? { episodeId } : "skip",
    { initialNumItems: SEGMENT_PAGE },
  );
  useEffect(() => {
    if (status === "CanLoadMore") {
      loadMore(SEGMENT_PAGE);
    }
  }, [status, loadMore]);
  return { segments: results, loading: status === "LoadingFirstPage" };
}

export function useDebounced<T>(value: T, delayMs: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

export function activeIndex<T extends { startSeconds: number }>(items: T[], seconds: number | null) {
  if (seconds === null) {
    return -1;
  }
  let found = -1;
  items.forEach((item, index) => {
    if (item.startSeconds <= seconds) {
      found = index;
    }
  });
  return found;
}

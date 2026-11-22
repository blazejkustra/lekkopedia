import { useEffect, useState } from "react";
import { usePaginatedQuery, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "../../convex/_generated/api";
import type { Doc, Id } from "../../convex/_generated/dataModel";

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

export function useFullTranscript(episodeId: Id<"episodes">) {
  const { results, status, loadMore } = usePaginatedQuery(
    api.episodes.transcript,
    { episodeId },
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
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

export type Section = { topic: Topic; endSeconds: number; segments: Segment[] };

export function sectionTranscript(topics: Topic[], segments: Segment[], durationSeconds: number): Section[] {
  return topics.map((topic, index) => {
    const isFirst = index === 0;
    const endSeconds = topics[index + 1]?.startSeconds ?? durationSeconds;
    const inside = segments.filter(
      (segment) => (isFirst || segment.startSeconds >= topic.startSeconds) && segment.startSeconds < endSeconds,
    );
    return { topic, endSeconds, segments: inside };
  });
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

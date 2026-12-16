import type { SearchResult, SegmentHit, TopicHit } from "@/data/archive";
import { parseEpisodeNumber } from "@/data/episodeNumbers";
import type { EpisodeRef } from "@/data/types";

export type Moment = { key: string; startSeconds: number; title: string | null; text: string };
export type EpisodeGroup = { episode: EpisodeRef; moments: Moment[] };
export type HitSection = { label: string; count: number; data: EpisodeGroup[] };

const EXCERPT_BEFORE = 90;
const EXCERPT_LENGTH = 260;

function foldForSearch(text: string) {
  return text.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/\p{M}/gu, "");
}

function excerptAround(text: string, term: string) {
  if (text.length <= EXCERPT_LENGTH) {
    return text;
  }
  const folded = foldForSearch(text);
  const phraseAt = folded.indexOf(foldForSearch(term.trim()));
  const wordAt = folded.indexOf(foldForSearch(term.trim().split(/\s+/)[0] ?? ""));
  const position = phraseAt >= 0 ? phraseAt : wordAt;
  const start = Math.max(0, position - EXCERPT_BEFORE);
  const end = Math.min(text.length, start + EXCERPT_LENGTH);
  return `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`;
}

function topicMoment(topic: TopicHit): Moment {
  return { key: topic._id, startSeconds: topic.startSeconds, title: topic.title, text: topic.summary };
}

function segmentMoment(segment: SegmentHit, term: string): Moment {
  return { key: segment._id, startSeconds: segment.startSeconds, title: null, text: excerptAround(segment.text, term) };
}

function groupByEpisode(hits: Array<{ episode: EpisodeRef | null; moment: Moment }>) {
  const groups = new Map<string, EpisodeGroup>();
  for (const { episode, moment } of hits) {
    if (!episode) {
      continue;
    }
    const group = groups.get(episode.videoId) ?? { episode, moments: [] };
    group.moments.push(moment);
    groups.set(episode.videoId, group);
  }
  return [...groups.values()];
}

function isPhrase(hit: { match?: string }) {
  return hit.match === "phrase";
}

function momentCount(groups: EpisodeGroup[]) {
  return groups.reduce((sum, group) => sum + group.moments.length, 0);
}

function section(label: string, groups: EpisodeGroup[]): HitSection {
  return { label, count: momentCount(groups), data: groups };
}

export function buildSections(result: SearchResult, term: string): HitSection[] {
  const topics = result.topics.map((topic) => ({ hit: topic, episode: topic.episode, moment: topicMoment(topic) }));
  const segments = result.segments.map((segment) => ({ hit: segment, episode: segment.episode, moment: segmentMoment(segment, term) }));
  return [
    section("Dokładnie ta fraza", groupByEpisode([...topics, ...segments].filter((item) => isPhrase(item.hit)))),
    section("Tematy", groupByEpisode(topics.filter((item) => !isPhrase(item.hit)))),
    section("Padło w rozmowie", groupByEpisode(segments.filter((item) => !isPhrase(item.hit)))),
  ].filter((hits) => hits.data.length > 0);
}

export function isSearchable(term: string) {
  return term.trim().length >= 2 || parseEpisodeNumber(term) !== null;
}

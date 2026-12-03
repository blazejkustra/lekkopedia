import { v } from "convex/values";
import { query, type QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { foldText, toWords } from "./text";

const TOPIC_LIMIT = 20;
const SEGMENT_LIMIT = 40;
const CANDIDATE_LIMIT = 256;

const NEAR_COVERAGE = 0.6;
const STEM_LENGTH = 5;
const STOPWORDS = new Set(["a", "i", "o", "w", "z", "na", "za", "to", "do", "ze", "sie", "nie", "jak", "co", "czy", "ale", "ten", "ta", "ja", "ty"]);

type Match = "phrase" | "all" | "near" | "partial";

const MATCH_RANK: Record<Match, number> = { phrase: 0, all: 1, near: 2, partial: 3 };

function startsWithWords(haystack: string[], needle: string[], offset = 0) {
  return needle.every((word, index) => haystack[offset + index] === word);
}

function containsPhrase(haystack: string[], phrase: string[]) {
  return haystack.some((_, index) => index + phrase.length <= haystack.length && startsWithWords(haystack, phrase, index));
}

function stem(word: string) {
  return word.slice(0, STEM_LENGTH);
}

function contentWords(termWords: string[]) {
  return termWords.filter((word) => !STOPWORDS.has(word));
}

function coverage(textWords: string[], termWords: string[]) {
  const content = contentWords(termWords);
  if (content.length < 2) {
    return 0;
  }
  const stems = new Set(textWords.map(stem));
  return content.filter((word) => stems.has(stem(word))).length / content.length;
}

function classify(textWords: string[], termWords: string[]): Match {
  if (containsPhrase(textWords, termWords)) {
    return "phrase";
  }
  const present = new Set(textWords);
  if (termWords.every((word) => present.has(word))) {
    return "all";
  }
  return coverage(textWords, termWords) >= NEAR_COVERAGE ? "near" : "partial";
}

function byMatch<T extends { match: Match; score: number }>(a: T, b: T) {
  return MATCH_RANK[a.match] - MATCH_RANK[b.match] || b.score - a.score;
}

function scored<T>(item: T, textWords: string[], termWords: string[]) {
  return { ...item, match: classify(textWords, termWords), score: coverage(textWords, termWords) };
}

function partialLengths(termWords: string[]) {
  return Array.from({ length: termWords.length - 1 }, (_, index) => termWords.length - 1 - index);
}

function phraseStartAtEnd(textWords: string[], termWords: string[]) {
  const lengths = partialLengths(termWords);
  return lengths.find((length) => startsWithWords(textWords.slice(-length), termWords.slice(0, length))) ?? 0;
}

function startsWithPhraseEnd(textWords: string[], termWords: string[]) {
  return partialLengths(termWords).some((length) => startsWithWords(textWords, termWords.slice(-length)));
}

function longestWord(words: string[]) {
  return words.reduce((longest, word) => (word.length > longest.length ? word : longest), "");
}

async function searchSegments(ctx: QueryCtx, terms: string) {
  return await ctx.db
    .query("transcriptSegments")
    .withSearchIndex("search_folded", (q) => q.search("textFolded", terms))
    .take(CANDIDATE_LIMIT);
}

async function segmentCandidates(ctx: QueryCtx, folded: string, termWords: string[]) {
  const searches = [searchSegments(ctx, folded)];
  if (termWords.length > 1) {
    searches.push(searchSegments(ctx, longestWord(contentWords(termWords)) || longestWord(termWords)));
  }
  return uniqueById((await Promise.all(searches)).flat());
}

async function adjacentSegment(ctx: QueryCtx, segment: Doc<"transcriptSegments">, direction: "next" | "previous") {
  return await ctx.db
    .query("transcriptSegments")
    .withIndex("by_episode_start", (q) =>
      direction === "next"
        ? q.eq("episodeId", segment.episodeId).gt("startSeconds", segment.startSeconds)
        : q.eq("episodeId", segment.episodeId).lt("startSeconds", segment.startSeconds),
    )
    .order(direction === "next" ? "asc" : "desc")
    .first();
}

function joinSegments(first: Doc<"transcriptSegments">, second: Doc<"transcriptSegments">) {
  return { ...first, endSeconds: second.endSeconds, text: `${first.text} ${second.text}` };
}

function isSplitPhrase(first: Doc<"transcriptSegments">, second: Doc<"transcriptSegments">, termWords: string[]) {
  const length = phraseStartAtEnd(toWords(first.text), termWords);
  return length > 0 && startsWithWords(toWords(second.text), termWords.slice(length));
}

async function findSplitPhrase(ctx: QueryCtx, segment: Doc<"transcriptSegments">, termWords: string[]) {
  const textWords = toWords(segment.text);
  if (phraseStartAtEnd(textWords, termWords) > 0) {
    const next = await adjacentSegment(ctx, segment, "next");
    return next && isSplitPhrase(segment, next, termWords) ? joinSegments(segment, next) : null;
  }
  if (startsWithPhraseEnd(textWords, termWords)) {
    const previous = await adjacentSegment(ctx, segment, "previous");
    return previous && isSplitPhrase(previous, segment, termWords) ? joinSegments(previous, segment) : null;
  }
  return null;
}

async function rankSegment(ctx: QueryCtx, segment: Doc<"transcriptSegments">, termWords: string[]) {
  const ranked = scored(segment, toWords(segment.text), termWords);
  if (ranked.match === "phrase" || termWords.length < 2) {
    return ranked;
  }
  const joined = await findSplitPhrase(ctx, segment, termWords);
  return joined ? { ...joined, match: "phrase" as const, score: 1 } : ranked;
}

function uniqueById<T extends { _id: string }>(items: T[]) {
  const byId = new Map<string, T>();
  for (const item of items) {
    if (!byId.has(item._id)) {
      byId.set(item._id, item);
    }
  }
  return [...byId.values()];
}

async function loadEpisodes(ctx: QueryCtx, ids: Array<Id<"episodes">>) {
  const unique = [...new Set(ids)];
  const episodes = await Promise.all(unique.map((id) => ctx.db.get(id)));
  const byId = new Map<Id<"episodes">, Doc<"episodes">>();
  for (const episode of episodes) {
    if (episode) {
      byId.set(episode._id, episode);
    }
  }
  return byId;
}

function episodeSummary(episode: Doc<"episodes"> | undefined) {
  if (!episode) {
    return null;
  }
  return { videoId: episode.videoId, title: episode.title, number: episode.number, date: episode.date };
}

export const all = query({
  args: { term: v.string() },
  handler: async (ctx, { term }) => {
    const trimmed = term.trim();
    const termWords = toWords(trimmed);
    if (trimmed.length < 2 || termWords.length === 0) {
      return { topics: [], segments: [] };
    }
    const folded = foldText(trimmed);
    const topicCandidates = await ctx.db
      .query("topics")
      .withSearchIndex("search_text", (q) => q.search("searchText", folded))
      .take(CANDIDATE_LIMIT);
    const candidates = await segmentCandidates(ctx, folded, termWords);

    const topics = topicCandidates
      .map((topic) => scored(topic, toWords(`${topic.title} ${topic.summary}`), termWords))
      .sort(byMatch)
      .slice(0, TOPIC_LIMIT);
    const rankedSegments = await Promise.all(candidates.map((segment) => rankSegment(ctx, segment, termWords)));
    const segments = uniqueById(rankedSegments.sort(byMatch)).slice(0, SEGMENT_LIMIT);

    const episodes = await loadEpisodes(ctx, [
      ...topics.map((topic) => topic.episodeId),
      ...segments.map((segment) => segment.episodeId),
    ]);
    return {
      topics: topics.map((topic) => ({
        _id: topic._id,
        startSeconds: topic.startSeconds,
        title: topic.title,
        summary: topic.summary,
        match: topic.match,
        episode: episodeSummary(episodes.get(topic.episodeId)),
      })),
      segments: segments.map((segment) => ({
        _id: segment._id,
        startSeconds: segment.startSeconds,
        text: segment.text,
        match: segment.match,
        episode: episodeSummary(episodes.get(segment.episodeId)),
      })),
    };
  },
});

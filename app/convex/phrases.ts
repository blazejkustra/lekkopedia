import { v } from "convex/values";
import { query, type QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { foldText } from "./text";

const SEARCH_LIMIT = 1024;

function toWords(text: string) {
  return foldText(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

function startsWithWords(haystack: string[], needle: string[], offset = 0) {
  return needle.every((word, index) => haystack[offset + index] === word);
}

function phraseOccurrences(haystack: string[], phrase: string[]) {
  return haystack.filter((_, start) => start + phrase.length <= haystack.length && startsWithWords(haystack, phrase, start)).length;
}

function splitPrefixLength(haystack: string[], phrase: string[]) {
  for (let length = Math.min(phrase.length - 1, haystack.length); length > 0; length -= 1) {
    if (startsWithWords(haystack.slice(-length), phrase.slice(0, length))) {
      return length;
    }
  }
  return 0;
}

function longestWord(words: string[]) {
  return words.reduce((longest, word) => (word.length > longest.length ? word : longest), "");
}

async function searchSegments(ctx: QueryCtx, terms: string) {
  return await ctx.db
    .query("transcriptSegments")
    .withSearchIndex("search_folded", (q) => q.search("textFolded", terms))
    .take(SEARCH_LIMIT);
}

async function candidateSegments(ctx: QueryCtx, words: string[]) {
  const [byPhrase, byRarestWord] = await Promise.all([searchSegments(ctx, words.join(" ")), searchSegments(ctx, longestWord(words))]);
  const unique = new Map([...byPhrase, ...byRarestWord].map((segment) => [segment._id, segment]));
  return { segments: [...unique.values()], capped: byPhrase.length === SEARCH_LIMIT && byRarestWord.length === SEARCH_LIMIT };
}

async function nextSegment(ctx: QueryCtx, segment: Doc<"transcriptSegments">) {
  return await ctx.db
    .query("transcriptSegments")
    .withIndex("by_episode_start", (q) => q.eq("episodeId", segment.episodeId).gt("startSeconds", segment.startSeconds))
    .first();
}

async function continuesIntoNext(ctx: QueryCtx, segment: Doc<"transcriptSegments">, words: string[], phrase: string[]) {
  const length = splitPrefixLength(words, phrase);
  if (length === 0) {
    return false;
  }
  const next = await nextSegment(ctx, segment);
  return next !== null && startsWithWords(toWords(next.text), phrase.slice(length));
}

async function matchesIn(ctx: QueryCtx, segment: Doc<"transcriptSegments">, phrase: string[]) {
  const words = toWords(segment.text);
  const inside = phraseOccurrences(words, phrase);
  const split = phrase.length > 1 && (await continuesIntoNext(ctx, segment, words, phrase)) ? 1 : 0;
  return Array<Doc<"transcriptSegments">>(inside + split).fill(segment);
}

async function countsByYear(ctx: QueryCtx, matches: Array<Doc<"transcriptSegments">>) {
  const episodeIds = [...new Set(matches.map((segment) => segment.episodeId))];
  const episodes = await Promise.all(episodeIds.map((id) => ctx.db.get(id)));
  const yearOf = new Map<Id<"episodes">, number>();
  episodes.forEach((episode, index) => {
    if (episode?.date) {
      yearOf.set(episodeIds[index], Number(episode.date.slice(0, 4)));
    }
  });
  const counts = new Map<number, number>();
  for (const segment of matches) {
    const year = yearOf.get(segment.episodeId);
    if (year !== undefined) {
      counts.set(year, (counts.get(year) ?? 0) + 1);
    }
  }
  return [...counts.entries()].sort(([a], [b]) => a - b).map(([year, count]) => ({ year, count }));
}

export const top = query({
  args: {},
  handler: async (ctx) => {
    const phrases = await ctx.db.query("phrases").withIndex("by_rank").collect();
    return phrases.map(({ slug, phrase, count, episodeCount, byYear }) => ({ slug, phrase, count, episodeCount, byYear }));
  },
});

export const count = query({
  args: { phrase: v.string() },
  handler: async (ctx, { phrase }) => {
    const words = toWords(phrase);
    if (words.length === 0) {
      return { phrase, segmentCount: 0, episodeCount: 0, capped: false, byYear: [] };
    }
    const candidates = await candidateSegments(ctx, words);
    const matches = (await Promise.all(candidates.segments.map((segment) => matchesIn(ctx, segment, words)))).flat();
    return {
      phrase,
      segmentCount: matches.length,
      episodeCount: new Set(matches.map((segment) => segment.episodeId)).size,
      capped: candidates.capped,
      byYear: await countsByYear(ctx, matches),
    };
  },
});

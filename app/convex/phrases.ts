import { v } from "convex/values";
import { query, type QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { foldText } from "./text";

const SEARCH_LIMIT = 1024;

function toWords(text: string) {
  return foldText(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

function longestWord(words: string[]) {
  return words.reduce((longest, word) => (word.length > longest.length ? word : longest), "");
}

function containsPhrase(haystack: string[], phrase: string[]) {
  return haystack.some((_, start) => phrase.every((word, offset) => haystack[start + offset] === word));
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
    const candidates = await ctx.db
      .query("transcriptSegments")
      .withSearchIndex("search_folded", (q) => q.search("textFolded", longestWord(words)))
      .take(SEARCH_LIMIT);
    const matches = candidates.filter((segment) => containsPhrase(toWords(segment.text), words));
    return {
      phrase,
      segmentCount: matches.length,
      episodeCount: new Set(matches.map((segment) => segment.episodeId)).size,
      capped: candidates.length === SEARCH_LIMIT,
      byYear: await countsByYear(ctx, matches),
    };
  },
});

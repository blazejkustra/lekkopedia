import { v } from "convex/values";
import { query } from "./_generated/server";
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
      return { phrase, segmentCount: 0, episodeCount: 0, capped: false };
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
    };
  },
});

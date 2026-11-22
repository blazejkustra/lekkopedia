import { v } from "convex/values";
import { query, type QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";

const MAX_SAMPLE = 50;
const QUIZ_OPTIONS = 4;

function fraction(seed: number) {
  return Math.abs(seed) % 1;
}

function publicQuote(quote: Doc<"quotes">) {
  return { _id: quote._id, text: quote.text, episode: quote.episode, startSeconds: quote.startSeconds };
}

async function sampleFrom(ctx: QueryCtx, seed: number, count: number) {
  const start = fraction(seed);
  const after = await ctx.db.query("quotes").withIndex("by_rand", (q) => q.gte("rand", start)).take(count);
  if (after.length >= count) {
    return after;
  }
  const wrapped = await ctx.db.query("quotes").withIndex("by_rand").take(count - after.length);
  return [...after, ...wrapped];
}

async function sampleByAge(ctx: QueryCtx, recent: boolean, seed: number, count: number) {
  if (count <= 0) {
    return [];
  }
  const start = fraction(seed);
  const after = await ctx.db
    .query("quotes")
    .withIndex("by_recent_rand", (q) => q.eq("recent", recent).gte("rand", start))
    .take(count);
  if (after.length >= count) {
    return after;
  }
  const wrapped = await ctx.db
    .query("quotes")
    .withIndex("by_recent_rand", (q) => q.eq("recent", recent))
    .take(count - after.length);
  return [...after, ...wrapped];
}

function shuffle<T>(items: T[], seed: number) {
  return items
    .map((item, index) => ({ item, key: fraction(Math.sin(seed * 9973 + index) * 10000) }))
    .sort((a, b) => a.key - b.key)
    .map(({ item }) => item);
}

export const sample = query({
  args: { count: v.number(), seed: v.number(), recentShare: v.optional(v.number()) },
  handler: async (ctx, { count, seed, recentShare }) => {
    const total = Math.min(Math.max(count, 1), MAX_SAMPLE);
    if (recentShare === undefined) {
      return (await sampleFrom(ctx, seed, total)).map(publicQuote);
    }
    const recentCount = Math.round(total * Math.min(Math.max(recentShare, 0), 1));
    const recent = await sampleByAge(ctx, true, seed, recentCount);
    const older = await sampleByAge(ctx, false, seed + 0.5, total - recent.length);
    return shuffle([...recent, ...older], seed).map(publicQuote);
  },
});

export const quiz = query({
  args: { seed: v.number() },
  handler: async (ctx, { seed }) => {
    const [answer, ...others] = await sampleFrom(ctx, seed, QUIZ_OPTIONS * 4);
    if (!answer) {
      return null;
    }
    const decoys = new Map<string, Doc<"quotes">["episode"]>();
    for (const quote of others) {
      if (quote.episode.videoId !== answer.episode.videoId && decoys.size < QUIZ_OPTIONS - 1) {
        decoys.set(quote.episode.videoId, quote.episode);
      }
    }
    return { quote: publicQuote(answer), options: shuffle([answer.episode, ...decoys.values()], seed) };
  },
});

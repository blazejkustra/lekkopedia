import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { query } from "./_generated/server";

const sortOrder = v.union(
  v.literal("newest"),
  v.literal("oldest"),
  v.literal("numberAsc"),
  v.literal("numberDesc"),
);

export const list = query({
  args: { paginationOpts: paginationOptsValidator, sort: sortOrder },
  handler: async (ctx, { paginationOpts, sort }) => {
    const byNumber = sort === "numberAsc" || sort === "numberDesc";
    const direction = sort === "oldest" || sort === "numberAsc" ? "asc" : "desc";
    const indexed = ctx.db.query("episodes").withIndex(byNumber ? "by_number" : "by_date");
    return await indexed.order(direction).paginate(paginationOpts);
  },
});

export const searchTitles = query({
  args: { term: v.string() },
  handler: async (ctx, { term }) => {
    return await ctx.db
      .query("episodes")
      .withSearchIndex("search_title", (q) => q.search("title", term))
      .take(50);
  },
});

export const get = query({
  args: { videoId: v.string() },
  handler: async (ctx, { videoId }) => {
    const episode = await ctx.db
      .query("episodes")
      .withIndex("by_videoId", (q) => q.eq("videoId", videoId))
      .unique();
    if (!episode) {
      return null;
    }
    const topics = await ctx.db
      .query("topics")
      .withIndex("by_episode_start", (q) => q.eq("episodeId", episode._id))
      .collect();
    return { episode, topics };
  },
});

export const transcript = query({
  args: { episodeId: v.id("episodes"), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { episodeId, paginationOpts }) => {
    return await ctx.db
      .query("transcriptSegments")
      .withIndex("by_episode_start", (q) => q.eq("episodeId", episodeId))
      .paginate(paginationOpts);
  },
});

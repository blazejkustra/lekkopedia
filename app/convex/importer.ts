import { v } from "convex/values";
import { internalMutation, type MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { quote } from "./schema";
import { foldText } from "./text";

const DELETE_BATCH = 500;

const episodeInput = v.object({
  videoId: v.string(),
  number: v.optional(v.number()),
  title: v.string(),
  date: v.optional(v.string()),
  durationSeconds: v.number(),
  summary: v.optional(v.string()),
  people: v.array(v.string()),
  tags: v.array(v.string()),
  runningJokes: v.array(v.string()),
  quotes: v.array(quote),
  hasTranscript: v.boolean(),
  viewCount: v.optional(v.number()),
  publishedAt: v.optional(v.number()),
  hasThumbnail: v.optional(v.boolean()),
});

const topicInput = v.object({
  startSeconds: v.number(),
  title: v.string(),
  summary: v.string(),
  tags: v.array(v.string()),
});

const segmentInput = v.object({
  startSeconds: v.number(),
  endSeconds: v.number(),
  text: v.string(),
});

async function findEpisode(ctx: MutationCtx, videoId: string) {
  return await ctx.db
    .query("episodes")
    .withIndex("by_videoId", (q) => q.eq("videoId", videoId))
    .unique();
}

async function replaceTopics(
  ctx: MutationCtx,
  episodeId: Id<"episodes">,
  topics: Array<typeof topicInput.type>,
) {
  const existing = await ctx.db
    .query("topics")
    .withIndex("by_episode_start", (q) => q.eq("episodeId", episodeId))
    .collect();
  for (const topic of existing) {
    await ctx.db.delete(topic._id);
  }
  for (const topic of topics) {
    const searchText = foldText([topic.title, topic.summary, topic.tags.join(" ")].join(" "));
    await ctx.db.insert("topics", { ...topic, episodeId, searchText });
  }
}

export const upsertEpisode = internalMutation({
  args: { episode: episodeInput, topics: v.array(topicInput) },
  handler: async (ctx, { episode, topics }) => {
    const existing = await findEpisode(ctx, episode.videoId);
    let episodeId: Id<"episodes">;
    if (existing) {
      await ctx.db.patch(existing._id, episode);
      episodeId = existing._id;
    } else {
      episodeId = await ctx.db.insert("episodes", episode);
    }
    await replaceTopics(ctx, episodeId, topics);
    return { episodeId, transcriptHash: existing?.transcriptHash ?? null };
  },
});

export const clearSegments = internalMutation({
  args: { episodeId: v.id("episodes") },
  handler: async (ctx, { episodeId }) => {
    const batch = await ctx.db
      .query("transcriptSegments")
      .withIndex("by_episode_start", (q) => q.eq("episodeId", episodeId))
      .take(DELETE_BATCH);
    for (const segment of batch) {
      await ctx.db.delete(segment._id);
    }
    if (batch.length === 0) {
      await ctx.db.patch(episodeId, { transcriptHash: undefined });
    }
    return { deleted: batch.length };
  },
});

export const insertSegments = internalMutation({
  args: { episodeId: v.id("episodes"), segments: v.array(segmentInput) },
  handler: async (ctx, { episodeId, segments }) => {
    for (const segment of segments) {
      await ctx.db.insert("transcriptSegments", { ...segment, episodeId, textFolded: foldText(segment.text) });
    }
  },
});

export const markTranscriptComplete = internalMutation({
  args: { episodeId: v.id("episodes"), transcriptHash: v.string() },
  handler: async (ctx, { episodeId, transcriptHash }) => {
    await ctx.db.patch(episodeId, { transcriptHash });
  },
});

const derivedTable = v.union(
  v.literal("loreEntries"),
  v.literal("loreOccurrences"),
  v.literal("loreRedirects"),
  v.literal("people"),
  v.literal("personAppearances"),
  v.literal("timelineEvents"),
  v.literal("quotes"),
  v.literal("phrases"),
  v.literal("faq"),
);

export const clearTable = internalMutation({
  args: { table: derivedTable },
  handler: async (ctx, { table }) => {
    const batch = await ctx.db.query(table).take(DELETE_BATCH);
    for (const row of batch) {
      await ctx.db.delete(row._id);
    }
    return { deleted: batch.length };
  },
});

export const insertRows = internalMutation({
  args: { table: derivedTable, rows: v.array(v.any()) },
  handler: async (ctx, { table, rows }) => {
    for (const row of rows) {
      await ctx.db.insert(table, row);
    }
  },
});

const episodeStats = v.object({
  videoId: v.string(),
  viewCount: v.optional(v.number()),
  publishedAt: v.optional(v.number()),
  hasThumbnail: v.boolean(),
});

export const patchEpisodeStats = internalMutation({
  args: { stats: v.array(episodeStats) },
  handler: async (ctx, { stats }) => {
    for (const { videoId, ...fields } of stats) {
      const episode = await findEpisode(ctx, videoId);
      if (episode) {
        await ctx.db.patch(episode._id, fields);
      }
    }
  },
});

export const deleteLoreEntry = internalMutation({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const entries = await ctx.db.query("loreEntries").withIndex("by_slug", (q) => q.eq("slug", slug)).collect();
    const occurrences = await ctx.db.query("loreOccurrences").withIndex("by_entry_date", (q) => q.eq("entrySlug", slug)).collect();
    for (const row of [...entries, ...occurrences]) {
      await ctx.db.delete(row._id);
    }
    return { entries: entries.length, occurrences: occurrences.length };
  },
});

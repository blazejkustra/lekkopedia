import { v } from "convex/values";
import { mutation, type MutationCtx } from "./_generated/server";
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

function assertSecret(secret: string) {
  const expected = process.env.IMPORT_SECRET;
  if (!expected || secret !== expected) {
    throw new Error("Invalid import secret");
  }
}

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

export const upsertEpisode = mutation({
  args: { secret: v.string(), episode: episodeInput, topics: v.array(topicInput) },
  handler: async (ctx, { secret, episode, topics }) => {
    assertSecret(secret);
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

export const clearSegments = mutation({
  args: { secret: v.string(), episodeId: v.id("episodes") },
  handler: async (ctx, { secret, episodeId }) => {
    assertSecret(secret);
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

export const insertSegments = mutation({
  args: { secret: v.string(), episodeId: v.id("episodes"), segments: v.array(segmentInput) },
  handler: async (ctx, { secret, episodeId, segments }) => {
    assertSecret(secret);
    for (const segment of segments) {
      await ctx.db.insert("transcriptSegments", { ...segment, episodeId, textFolded: foldText(segment.text) });
    }
  },
});

export const markTranscriptComplete = mutation({
  args: { secret: v.string(), episodeId: v.id("episodes"), transcriptHash: v.string() },
  handler: async (ctx, { secret, episodeId, transcriptHash }) => {
    assertSecret(secret);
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

export const clearTable = mutation({
  args: { secret: v.string(), table: derivedTable },
  handler: async (ctx, { secret, table }) => {
    assertSecret(secret);
    const batch = await ctx.db.query(table).take(DELETE_BATCH);
    for (const row of batch) {
      await ctx.db.delete(row._id);
    }
    return { deleted: batch.length };
  },
});

export const insertRows = mutation({
  args: { secret: v.string(), table: derivedTable, rows: v.array(v.any()) },
  handler: async (ctx, { secret, table, rows }) => {
    assertSecret(secret);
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

export const patchEpisodeStats = mutation({
  args: { secret: v.string(), stats: v.array(episodeStats) },
  handler: async (ctx, { secret, stats }) => {
    assertSecret(secret);
    for (const { videoId, ...fields } of stats) {
      const episode = await findEpisode(ctx, videoId);
      if (episode) {
        await ctx.db.patch(episode._id, fields);
      }
    }
  },
});

export const deleteLoreEntry = mutation({
  args: { secret: v.string(), slug: v.string() },
  handler: async (ctx, { secret, slug }) => {
    assertSecret(secret);
    const entries = await ctx.db.query("loreEntries").withIndex("by_slug", (q) => q.eq("slug", slug)).collect();
    const occurrences = await ctx.db.query("loreOccurrences").withIndex("by_entry_date", (q) => q.eq("entrySlug", slug)).collect();
    for (const row of [...entries, ...occurrences]) {
      await ctx.db.delete(row._id);
    }
    return { entries: entries.length, occurrences: occurrences.length };
  },
});

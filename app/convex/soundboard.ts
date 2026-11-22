import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { episodeRef } from "./schema";

function assertSecret(secret: string) {
  const expected = process.env.IMPORT_SECRET;
  if (!expected || secret !== expected) {
    throw new Error("Invalid import secret");
  }
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    const clips = await ctx.db.query("soundClips").withIndex("by_enabled", (q) => q.eq("enabled", true)).collect();
    const urls = await Promise.all(clips.map((clip) => ctx.storage.getUrl(clip.storageId)));
    return clips.flatMap((clip, index) => {
      const url = urls[index];
      if (!url) {
        return [];
      }
      const { _id, label, loreSlug, durationSeconds, episode, startSeconds } = clip;
      return [{ _id, label, loreSlug, url, durationSeconds, episode, startSeconds }];
    });
  },
});

export const generateUploadUrl = mutation({
  args: { secret: v.string() },
  handler: async (ctx, { secret }) => {
    assertSecret(secret);
    return await ctx.storage.generateUploadUrl();
  },
});

export const addClip = mutation({
  args: {
    secret: v.string(),
    storageId: v.id("_storage"),
    label: v.string(),
    loreSlug: v.optional(v.string()),
    durationSeconds: v.number(),
    episode: episodeRef,
    startSeconds: v.number(),
  },
  handler: async (ctx, { secret, ...clip }) => {
    assertSecret(secret);
    return await ctx.db.insert("soundClips", { ...clip, enabled: false });
  },
});

export const setEnabled = mutation({
  args: { secret: v.string(), enabled: v.boolean() },
  handler: async (ctx, { secret, enabled }) => {
    assertSecret(secret);
    const clips = await ctx.db.query("soundClips").collect();
    for (const clip of clips) {
      await ctx.db.patch(clip._id, { enabled });
    }
    return { updated: clips.length };
  },
});

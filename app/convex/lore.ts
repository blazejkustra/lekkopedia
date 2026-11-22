import { v } from "convex/values";
import { query, type QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { loreKind } from "./schema";

const DEFAULT_LIMIT = 100;

function publicEntry(entry: Doc<"loreEntries">) {
  const { _id, _creationTime, ...fields } = entry;
  return fields;
}

export const list = query({
  args: { kind: v.optional(loreKind), tier: v.optional(v.number()), limit: v.optional(v.number()) },
  handler: async (ctx, { kind, tier, limit }) => {
    const entries = kind
      ? await ctx.db.query("loreEntries").withIndex("by_kind_rank", (q) => q.eq("kind", kind)).collect()
      : (await ctx.db.query("loreEntries").collect()).sort((a, b) => b.count - a.count);
    const filtered = tier === undefined ? entries : entries.filter((entry) => entry.tier === tier);
    return filtered.slice(0, limit ?? DEFAULT_LIMIT).map(publicEntry);
  },
});

export const featured = query({
  args: { kind: v.optional(loreKind), limit: v.optional(v.number()) },
  handler: async (ctx, { kind, limit }) => {
    const entries = await ctx.db
      .query("loreEntries")
      .withIndex("by_kind_home_rank", (q) => q.eq("kind", kind ?? "joke"))
      .take(limit ?? DEFAULT_LIMIT);
    return entries.map(publicEntry);
  },
});

export const trending = query({
  args: { kind: v.optional(loreKind), limit: v.optional(v.number()) },
  handler: async (ctx, { kind, limit }) => {
    const entries = await ctx.db
      .query("loreEntries")
      .withIndex("by_kind_rank", (q) => q.eq("kind", kind ?? "joke"))
      .collect();
    return entries
      .filter((entry) => entry.recentCount > 0)
      .sort((a, b) => b.recentCount - a.recentCount || b.episodeCount - a.episodeCount)
      .slice(0, limit ?? DEFAULT_LIMIT)
      .map(publicEntry);
  },
});

async function findEntry(ctx: QueryCtx, slug: string) {
  const entry = await ctx.db.query("loreEntries").withIndex("by_slug", (q) => q.eq("slug", slug)).unique();
  if (entry) {
    return entry;
  }
  const redirect = await ctx.db.query("loreRedirects").withIndex("by_from", (q) => q.eq("fromSlug", slug)).unique();
  return redirect
    ? await ctx.db.query("loreEntries").withIndex("by_slug", (q) => q.eq("slug", redirect.toSlug)).unique()
    : null;
}

export const get = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const entry = await findEntry(ctx, slug);
    if (!entry) {
      return null;
    }
    const occurrences = await ctx.db
      .query("loreOccurrences")
      .withIndex("by_entry_date", (q) => q.eq("entrySlug", entry.slug))
      .collect();
    return {
      entry: publicEntry(entry),
      occurrences: occurrences.map(({ episode, startSeconds, text }) => ({ episode, startSeconds, text })),
    };
  },
});

export const forEpisode = query({
  args: { videoId: v.string() },
  handler: async (ctx, { videoId }) => {
    const occurrences = await ctx.db.query("loreOccurrences").withIndex("by_video", (q) => q.eq("videoId", videoId)).collect();
    const entries = await Promise.all(
      occurrences.map((occurrence) =>
        ctx.db.query("loreEntries").withIndex("by_slug", (q) => q.eq("slug", occurrence.entrySlug)).unique(),
      ),
    );
    return occurrences.flatMap((occurrence, index) => {
      const entry = entries[index];
      return entry ? [{ slug: entry.slug, name: entry.name, tier: entry.tier, startSeconds: occurrence.startSeconds }] : [];
    });
  },
});

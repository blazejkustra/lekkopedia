import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { foldText } from "./text";

const PAGE_SIZE = 2000;

export const foldSegments = internalMutation({
  args: { cursor: v.union(v.string(), v.null()) },
  handler: async (ctx, { cursor }) => {
    const page = await ctx.db.query("transcriptSegments").paginate({ numItems: PAGE_SIZE, cursor });
    for (const segment of page.page) {
      await ctx.db.patch(segment._id, { textFolded: foldText(segment.text) });
    }
    if (!page.isDone) {
      await ctx.scheduler.runAfter(0, internal.migrations.foldSegments, { cursor: page.continueCursor });
    }
  },
});

export const foldTopics = internalMutation({
  args: { cursor: v.union(v.string(), v.null()) },
  handler: async (ctx, { cursor }) => {
    const page = await ctx.db.query("topics").paginate({ numItems: PAGE_SIZE, cursor });
    for (const topic of page.page) {
      await ctx.db.patch(topic._id, { searchText: foldText(topic.searchText) });
    }
    if (!page.isDone) {
      await ctx.scheduler.runAfter(0, internal.migrations.foldTopics, { cursor: page.continueCursor });
    }
  },
});

import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const quote = v.object({ startSeconds: v.number(), text: v.string() });

export default defineSchema({
  episodes: defineTable({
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
    transcriptHash: v.optional(v.string()),
  })
    .index("by_videoId", ["videoId"])
    .index("by_date", ["date"])
    .index("by_number", ["number"])
    .searchIndex("search_title", { searchField: "title" }),

  topics: defineTable({
    episodeId: v.id("episodes"),
    startSeconds: v.number(),
    title: v.string(),
    summary: v.string(),
    tags: v.array(v.string()),
    searchText: v.string(),
  })
    .index("by_episode_start", ["episodeId", "startSeconds"])
    .searchIndex("search_text", { searchField: "searchText", filterFields: ["episodeId"] }),

  transcriptSegments: defineTable({
    episodeId: v.id("episodes"),
    startSeconds: v.number(),
    endSeconds: v.number(),
    text: v.string(),
    textFolded: v.optional(v.string()),
  })
    .index("by_episode_start", ["episodeId", "startSeconds"])
    .searchIndex("search_text", { searchField: "text", filterFields: ["episodeId"] })
    .searchIndex("search_folded", { searchField: "textFolded", filterFields: ["episodeId"] }),
});

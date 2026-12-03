import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const quote = v.object({ startSeconds: v.number(), text: v.string() });

export const episodeRef = v.object({
  videoId: v.string(),
  title: v.string(),
  number: v.optional(v.number()),
  date: v.optional(v.string()),
});

const optionalSeconds = v.union(v.number(), v.null());

export const loreKind = v.union(v.literal("joke"), v.literal("topic"));
export const personRole = v.union(v.literal("host"), v.literal("guest"), v.literal("mentioned"));
export const timelineKind = v.union(
  v.literal("start"),
  v.literal("era"),
  v.literal("cast"),
  v.literal("notable"),
  v.literal("gap"),
);
export const clipHost = v.union(v.literal("karol"), v.literal("wlodek"));
export const vaultKind = v.union(v.literal("meme"), v.literal("fanart"));
export const feedbackStatus = v.union(v.literal("new"), v.literal("done"));
export const vaultStatus = v.union(v.literal("pending"), v.literal("approved"), v.literal("rejected"));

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
    viewCount: v.optional(v.number()),
    publishedAt: v.optional(v.number()),
    hasThumbnail: v.optional(v.boolean()),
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
    .searchIndex("search_folded", { searchField: "textFolded", filterFields: ["episodeId"] }),

  loreEntries: defineTable({
    slug: v.string(),
    name: v.string(),
    aliases: v.array(v.string()),
    kind: loreKind,
    description: v.string(),
    origin: v.string(),
    tier: v.number(),
    count: v.number(),
    episodeCount: v.number(),
    rank: v.number(),
    first: v.object({ episode: episodeRef, startSeconds: optionalSeconds }),
    lastSeen: v.object({ episode: episodeRef, startSeconds: optionalSeconds }),
    recentCount: v.number(),
    homeRank: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_kind_rank", ["kind", "rank"])
    .index("by_kind_home_rank", ["kind", "homeRank"]),

  loreRedirects: defineTable({
    fromSlug: v.string(),
    toSlug: v.string(),
  }).index("by_from", ["fromSlug"]),

  loreOccurrences: defineTable({
    entrySlug: v.string(),
    videoId: v.string(),
    episode: episodeRef,
    date: v.string(),
    startSeconds: optionalSeconds,
    text: v.string(),
  })
    .index("by_entry_date", ["entrySlug", "date"])
    .index("by_video", ["videoId"]),

  people: defineTable({
    slug: v.string(),
    name: v.string(),
    aliases: v.array(v.string()),
    role: personRole,
    description: v.optional(v.string()),
    episodeCount: v.number(),
    firstDate: v.optional(v.string()),
    lastDate: v.optional(v.string()),
  })
    .index("by_slug", ["slug"])
    .index("by_episode_count", ["episodeCount"])
    .index("by_role_episode_count", ["role", "episodeCount"]),

  personAppearances: defineTable({
    personSlug: v.string(),
    videoId: v.string(),
    episode: episodeRef,
    date: v.string(),
    role: personRole,
    startSeconds: optionalSeconds,
  }).index("by_person_date", ["personSlug", "date"]),

  timelineEvents: defineTable({
    date: v.string(),
    endDate: v.optional(v.string()),
    kind: timelineKind,
    title: v.string(),
    description: v.string(),
    episode: v.optional(episodeRef),
    uncertain: v.boolean(),
    moments: v.optional(v.array(v.object({ episode: episodeRef, startSeconds: v.number() }))),
  }).index("by_date", ["date"]),

  quotes: defineTable({
    text: v.string(),
    episode: episodeRef,
    startSeconds: v.number(),
    recent: v.boolean(),
    rand: v.number(),
  })
    .index("by_rand", ["rand"])
    .index("by_recent_rand", ["recent", "rand"]),

  phrases: defineTable({
    slug: v.string(),
    phrase: v.string(),
    count: v.number(),
    episodeCount: v.number(),
    rank: v.number(),
    byYear: v.array(v.object({ year: v.number(), count: v.number() })),
  }).index("by_rank", ["rank"]),

  soundClips: defineTable({
    label: v.string(),
    loreSlug: v.optional(v.string()),
    storageId: v.id("_storage"),
    durationSeconds: v.number(),
    episode: episodeRef,
    startSeconds: v.number(),
    enabled: v.boolean(),
    slug: v.optional(v.string()),
    rank: v.optional(v.number()),
    weight: v.optional(v.number()),
    host: v.optional(clipHost),
  }).index("by_enabled", ["enabled"]),

  vaultItems: defineTable({
    storageId: v.id("_storage"),
    title: v.string(),
    kind: vaultKind,
    author: v.optional(v.string()),
    loreSlug: v.optional(v.string()),
    videoId: v.optional(v.string()),
    status: vaultStatus,
    contentType: v.string(),
    size: v.number(),
    clientKey: v.string(),
    createdAt: v.number(),
  })
    .index("by_status_created", ["status", "createdAt"])
    .index("by_status_kind_created", ["status", "kind", "createdAt"]),

  feedback: defineTable({
    text: v.string(),
    contact: v.optional(v.string()),
    path: v.string(),
    status: feedbackStatus,
    clientKey: v.string(),
    createdAt: v.number(),
  })
    .index("by_status_created", ["status", "createdAt"])
    .index("by_client_created", ["clientKey", "createdAt"]),

  vaultUploads: defineTable({
    clientKey: v.string(),
    createdAt: v.number(),
  }).index("by_client_created", ["clientKey", "createdAt"]),

  faq: defineTable({
    question: v.string(),
    answer: v.string(),
    sourceUrl: v.string(),
    sourceTitle: v.string(),
    moreSources: v.optional(v.array(v.object({ url: v.string(), title: v.string() }))),
    order: v.number(),
  }).index("by_order", ["order"]),
});

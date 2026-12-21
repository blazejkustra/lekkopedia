import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query, type MutationCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { consumeGlobalLimit } from "./rateLimits";
import { vaultKind } from "./schema";

const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const MAX_BYTES = 5 * 1024 * 1024;
const UPLOADS_PER_HOUR = 5;
const HOUR_MS = 60 * 60 * 1000;
const ORPHAN_AGE_MS = HOUR_MS;
const ORPHAN_LOOKBACK_MS = 24 * HOUR_MS;
const LIMIT_MESSAGE = "Limit wysyłek: spróbuj za godzinę";
const MAX_TITLE = 120;
const MAX_AUTHOR = 60;
const MAX_REASON = 200;
const REPORTS_PER_HOUR = 20;
const REPORT_LIST_LIMIT = 200;
const AUTHOR_HASH_LENGTH = 16;
const BANNED_MESSAGE = "Nie możesz już wysyłać obrazków do Skarbca, bo usunęliśmy twój obrazek za złamanie zasad.";

function assertAdmin(secret: string) {
  const expected = process.env.VAULT_ADMIN_SECRET;
  if (!expected || secret !== expected) {
    throw new Error("Invalid admin secret");
  }
}

async function recentUploads(ctx: MutationCtx, clientKey: string) {
  const since = Date.now() - HOUR_MS;
  return await ctx.db
    .query("vaultUploads")
    .withIndex("by_client_created", (q) => q.eq("clientKey", clientKey).gte("createdAt", since))
    .collect();
}

async function isBanned(ctx: MutationCtx, clientKey: string) {
  const ban = await ctx.db
    .query("bannedClients")
    .withIndex("by_clientKey", (q) => q.eq("clientKey", clientKey))
    .first();
  return ban !== null;
}

async function assertNotBanned(ctx: MutationCtx, clientKey: string) {
  if (await isBanned(ctx, clientKey)) {
    throw new ConvexError(BANNED_MESSAGE);
  }
}

async function banClient(ctx: MutationCtx, clientKey: string, reason: string) {
  if (!(await isBanned(ctx, clientKey))) {
    await ctx.db.insert("bannedClients", { clientKey, createdAt: Date.now(), reason });
  }
}

async function rejectFile(ctx: MutationCtx, storageId: Id<"_storage">, reason: string): Promise<never> {
  await ctx.storage.delete(storageId);
  throw new Error(reason);
}

async function authorHash(clientKey: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`lekkopedia-autor:${clientKey}`));
  const hex = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return hex.slice(0, AUTHOR_HASH_LENGTH);
}

async function publicItem(ctx: { storage: { getUrl: (id: Id<"_storage">) => Promise<string | null> } }, item: Doc<"vaultItems">) {
  const { _id, title, kind, author, createdAt, loreSlug, videoId, status } = item;
  const url = await ctx.storage.getUrl(item.storageId);
  return { _id, url, title, kind, author, authorHash: await authorHash(item.clientKey), createdAt, loreSlug, videoId, status };
}

export const generateUploadUrl = mutation({
  args: { clientKey: v.string() },
  handler: async (ctx, { clientKey }) => {
    await assertNotBanned(ctx, clientKey);
    if ((await recentUploads(ctx, clientKey)).length >= UPLOADS_PER_HOUR) {
      throw new Error(LIMIT_MESSAGE);
    }
    await consumeGlobalLimit(ctx, "vaultUploadUrl", LIMIT_MESSAGE);
    return await ctx.storage.generateUploadUrl();
  },
});

export const submit = mutation({
  args: {
    clientKey: v.string(),
    storageId: v.id("_storage"),
    title: v.string(),
    kind: vaultKind,
    author: v.optional(v.string()),
    loreSlug: v.optional(v.string()),
    videoId: v.optional(v.string()),
  },
  handler: async (ctx, { clientKey, storageId, title, kind, author, loreSlug, videoId }) => {
    const file = await ctx.db.system.get(storageId);
    if (!file) {
      throw new Error("Nie znaleziono pliku");
    }
    await assertNotBanned(ctx, clientKey);
    if ((await recentUploads(ctx, clientKey)).length >= UPLOADS_PER_HOUR) {
      await rejectFile(ctx, storageId, LIMIT_MESSAGE);
    }
    await consumeGlobalLimit(ctx, "vaultSubmit", LIMIT_MESSAGE);
    if (!file.contentType || !ALLOWED_TYPES.has(file.contentType)) {
      await rejectFile(ctx, storageId, "Dozwolone są tylko obrazy PNG, JPEG, WebP i GIF");
    }
    if (file.size > MAX_BYTES) {
      await rejectFile(ctx, storageId, "Plik jest większy niż 5 MB");
    }
    const now = Date.now();
    await ctx.db.insert("vaultUploads", { clientKey, createdAt: now });
    await ctx.db.insert("vaultItems", {
      storageId,
      title: title.trim().slice(0, MAX_TITLE) || "Bez tytułu",
      kind,
      author: author?.trim().slice(0, MAX_AUTHOR) || undefined,
      loreSlug,
      videoId,
      status: "pending",
      contentType: file.contentType ?? "",
      size: file.size,
      clientKey,
      createdAt: now,
    });
    return { status: "pending" as const };
  },
});

export const listApproved = query({
  args: { paginationOpts: paginationOptsValidator, kind: v.optional(vaultKind) },
  handler: async (ctx, { paginationOpts, kind }) => {
    const ordered = kind
      ? ctx.db.query("vaultItems").withIndex("by_status_kind_created", (q) => q.eq("status", "approved").eq("kind", kind))
      : ctx.db.query("vaultItems").withIndex("by_status_created", (q) => q.eq("status", "approved"));
    const result = await ordered.order("desc").paginate(paginationOpts);
    const page = await Promise.all(result.page.map((item) => publicItem(ctx, item)));
    return { ...result, page: page.map(({ status, ...item }) => item) };
  },
});

export const pending = query({
  args: { secret: v.string() },
  handler: async (ctx, { secret }) => {
    assertAdmin(secret);
    const items = await ctx.db.query("vaultItems").withIndex("by_status_created", (q) => q.eq("status", "pending")).collect();
    return await Promise.all(items.map((item) => publicItem(ctx, item)));
  },
});

export const moderate = mutation({
  args: {
    secret: v.string(),
    id: v.id("vaultItems"),
    decision: v.union(v.literal("approved"), v.literal("rejected")),
    ban: v.optional(v.boolean()),
  },
  handler: async (ctx, { secret, id, decision, ban }) => {
    assertAdmin(secret);
    const item = await ctx.db.get(id);
    if (!item) {
      throw new Error("Nie ma takiego zgłoszenia");
    }
    if (decision === "rejected") {
      await ctx.storage.delete(item.storageId);
    }
    if (decision === "rejected" && ban) {
      await banClient(ctx, item.clientKey, `rejected ${id}`);
    }
    await ctx.db.patch(id, { status: decision });
    return { id, status: decision, banned: decision === "rejected" && ban === true };
  },
});

async function recentReportCount(ctx: MutationCtx, clientKey: string) {
  const since = Date.now() - HOUR_MS;
  const recent = await ctx.db
    .query("reports")
    .withIndex("by_client_created", (q) => q.eq("clientKey", clientKey).gte("createdAt", since))
    .collect();
  return recent.length;
}

async function alreadyReported(ctx: MutationCtx, itemId: Id<"vaultItems">, clientKey: string) {
  const reports = await ctx.db
    .query("reports")
    .withIndex("by_item", (q) => q.eq("itemId", itemId))
    .collect();
  return reports.some((report) => report.clientKey === clientKey);
}

export const report = mutation({
  args: { clientKey: v.string(), itemId: v.id("vaultItems"), reason: v.string() },
  handler: async (ctx, { clientKey, itemId, reason }) => {
    const item = await ctx.db.get(itemId);
    if (!item || item.status !== "approved" || (await alreadyReported(ctx, itemId, clientKey))) {
      return { status: "received" as const };
    }
    if ((await recentReportCount(ctx, clientKey)) >= REPORTS_PER_HOUR) {
      throw new Error("Limit zgłoszeń: spróbuj za godzinę.");
    }
    await consumeGlobalLimit(ctx, "vaultReport", "Limit zgłoszeń: spróbuj za godzinę.");
    await ctx.db.insert("reports", {
      itemId,
      reason: reason.trim().slice(0, MAX_REASON) || "bez powodu",
      clientKey: clientKey.slice(0, 64),
      createdAt: Date.now(),
    });
    return { status: "received" as const };
  },
});

export const reports = query({
  args: { secret: v.string() },
  handler: async (ctx, { secret }) => {
    assertAdmin(secret);
    const recent = await ctx.db.query("reports").withIndex("by_created").order("desc").take(REPORT_LIST_LIMIT);
    return await Promise.all(
      recent.map(async ({ _id, itemId, reason, createdAt }) => {
        const item = await ctx.db.get(itemId);
        return { _id, itemId, reason, createdAt, title: item?.title ?? null, status: item?.status ?? null };
      }),
    );
  },
});

async function isReferenced(ctx: MutationCtx, storageId: Id<"_storage">) {
  const item = await ctx.db
    .query("vaultItems")
    .withIndex("by_storageId", (q) => q.eq("storageId", storageId))
    .first();
  return item !== null;
}

export const deleteOrphanedUploads = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - ORPHAN_AGE_MS;
    const files = await ctx.db.system
      .query("_storage")
      .withIndex("by_creation_time", (q) => q.gte("_creationTime", cutoff - ORPHAN_LOOKBACK_MS).lt("_creationTime", cutoff))
      .collect();
    let deleted = 0;
    for (const file of files) {
      if (!(await isReferenced(ctx, file._id))) {
        await ctx.storage.delete(file._id);
        deleted += 1;
      }
    }
    return { deleted };
  },
});

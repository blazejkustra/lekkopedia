import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { vaultKind } from "./schema";

const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const MAX_BYTES = 5 * 1024 * 1024;
const UPLOADS_PER_HOUR = 5;
const HOUR_MS = 60 * 60 * 1000;
const MAX_TITLE = 120;
const MAX_AUTHOR = 60;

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

async function rejectFile(ctx: MutationCtx, storageId: Id<"_storage">, reason: string): Promise<never> {
  await ctx.storage.delete(storageId);
  throw new Error(reason);
}

async function publicItem(ctx: { storage: { getUrl: (id: Id<"_storage">) => Promise<string | null> } }, item: Doc<"vaultItems">) {
  const { _id, title, kind, author, createdAt, loreSlug, videoId, status } = item;
  return { _id, url: await ctx.storage.getUrl(item.storageId), title, kind, author, createdAt, loreSlug, videoId, status };
}

export const generateUploadUrl = mutation({
  args: { clientKey: v.string() },
  handler: async (ctx, { clientKey }) => {
    if ((await recentUploads(ctx, clientKey)).length >= UPLOADS_PER_HOUR) {
      throw new Error("Limit wysyłek: spróbuj za godzinę");
    }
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
    if ((await recentUploads(ctx, clientKey)).length >= UPLOADS_PER_HOUR) {
      await rejectFile(ctx, storageId, "Limit wysyłek: spróbuj za godzinę");
    }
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
  args: { secret: v.string(), id: v.id("vaultItems"), decision: v.union(v.literal("approved"), v.literal("rejected")) },
  handler: async (ctx, { secret, id, decision }) => {
    assertAdmin(secret);
    const item = await ctx.db.get(id);
    if (!item) {
      throw new Error("Nie ma takiego zgłoszenia");
    }
    if (decision === "rejected") {
      await ctx.storage.delete(item.storageId);
    }
    await ctx.db.patch(id, { status: decision });
    return { id, status: decision };
  },
});

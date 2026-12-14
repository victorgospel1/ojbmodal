import { mutation, query } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import { assertImage, requireAdmin } from "./lib";

const kind = v.union(
  v.literal("hero"),
  v.literal("card"),
  v.literal("slide"),
  v.literal("spotlight"),
  v.literal("side"),
  v.literal("promo"),
  v.literal("mosaic"),
  v.literal("wide"),
);

export const adminList = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("banners").collect();
    rows.sort((a, b) => a.kind.localeCompare(b.kind) || a.order - b.order);
    return await Promise.all(rows.map(async (b) => ({ ...b, image: b.imageId ? await ctx.storage.getUrl(b.imageId) : null })));
  },
});

export const save = mutation({
  args: {
    id: v.optional(v.id("banners")),
    kind,
    title: v.string(),
    subtitle: v.string(),
    cta: v.string(),
    note: v.optional(v.string()),
    link: v.string(),
    theme: v.string(),
    imageId: v.optional(v.id("_storage")),
    order: v.number(),
    active: v.boolean(),
  },
  handler: async (ctx, { id, ...a }) => {
    await requireAdmin(ctx);
    if (a.title.length > 80 || a.subtitle.length > 160 || a.cta.length > 24 || (a.note ?? "").length > 40) throw new ConvexError("Text is too long");
    // links must be internal paths or https URLs (no javascript: etc.)
    if (a.link && !/^(\/[^\s]*|https:\/\/[^\s]+)$/.test(a.link)) throw new ConvexError("Link must start with / or https://");
    if (a.imageId) await assertImage(ctx, a.imageId);
    if (id) {
      const existing = await ctx.db.get(id);
      if (!existing) throw new ConvexError("Banner not found");
      if (existing.imageId && existing.imageId !== a.imageId) await ctx.storage.delete(existing.imageId);
      await ctx.db.replace(id, a);
    } else await ctx.db.insert("banners", a);
  },
});

export const remove = mutation({
  args: { id: v.id("banners") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    const b = await ctx.db.get(id);
    if (b?.imageId) await ctx.storage.delete(b.imageId);
    await ctx.db.delete(id);
  },
});

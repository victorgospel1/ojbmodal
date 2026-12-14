import { mutation, query } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import { assertImage, requireAdmin, slugify } from "./lib";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const cats = await ctx.db.query("categories").withIndex("by_order").collect();
    return await Promise.all(
      cats.map(async (c) => ({
        _id: c._id,
        name: c.name,
        slug: c.slug,
        icon: c.icon ?? null,
        order: c.order,
        image: c.imageId ? await ctx.storage.getUrl(c.imageId) : null,
      })),
    );
  },
});

export const save = mutation({
  args: {
    id: v.optional(v.id("categories")),
    name: v.string(),
    icon: v.optional(v.string()),
    imageId: v.optional(v.id("_storage")),
    order: v.number(),
  },
  handler: async (ctx, { id, ...a }) => {
    await requireAdmin(ctx);
    const name = a.name.trim();
    if (name.length < 2 || name.length > 40) throw new ConvexError("Category name must be 2–40 characters");
    if (!Number.isInteger(a.order) || a.order < 0) throw new ConvexError("Order must be a whole number");
    if (a.imageId) await assertImage(ctx, a.imageId);
    const slug = slugify(name);
    const clash = await ctx.db.query("categories").withIndex("by_slug", (q) => q.eq("slug", slug)).unique();
    if (clash && clash._id !== id) throw new ConvexError("A category with that name already exists");
    if (id) {
      const existing = await ctx.db.get(id);
      if (!existing) throw new ConvexError("Category not found");
      if (existing.imageId && existing.imageId !== a.imageId) await ctx.storage.delete(existing.imageId);
      await ctx.db.patch(id, { name, slug, icon: a.icon, imageId: a.imageId, order: a.order });
    } else {
      await ctx.db.insert("categories", { name, slug, icon: a.icon, imageId: a.imageId, order: a.order });
    }
  },
});

export const remove = mutation({
  args: { id: v.id("categories") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    const used = await ctx.db
      .query("products")
      .withIndex("by_category_status", (q) => q.eq("categoryId", id))
      .first();
    if (used) throw new ConvexError("Move or delete this category's products first");
    const c = await ctx.db.get(id);
    if (c?.imageId) await ctx.storage.delete(c.imageId);
    await ctx.db.delete(id);
  },
});

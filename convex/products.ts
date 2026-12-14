import { mutation, query } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import {
  assertImage,
  cardProduct,
  categoryMap,
  requireAdmin,
  totalStock,
  uniqueProductSlug,
  urlsFor,
} from "./lib";

const variantValidator = v.object({
  id: v.string(),
  size: v.optional(v.string()),
  color: v.optional(v.string()),
  stock: v.number(),
  price: v.optional(v.number()),
});

const productInput = {
  name: v.string(),
  description: v.string(),
  price: v.number(),
  compareAtPrice: v.optional(v.number()),
  categoryId: v.id("categories"),
  images: v.array(v.id("_storage")),
  variants: v.array(variantValidator),
  stock: v.number(),
  featured: v.boolean(),
  status: v.union(v.literal("draft"), v.literal("published")),
};

function validateProduct(a: {
  name: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  images: unknown[];
  variants: { stock: number; price?: number }[];
}) {
  if (a.name.trim().length < 2 || a.name.length > 140) throw new ConvexError("Name must be 2–140 characters");
  const whole = (n: number) => Number.isInteger(n) && n >= 0;
  if (!whole(a.price) || a.price < 1 || a.price > 100_000_000) throw new ConvexError("Enter a valid price in Naira");
  if (a.compareAtPrice !== undefined && (!whole(a.compareAtPrice) || a.compareAtPrice <= a.price))
    throw new ConvexError("Compare-at price must be higher than the price");
  if (!whole(a.stock)) throw new ConvexError("Stock must be a whole number");
  if (a.images.length > 8) throw new ConvexError("Maximum 8 images per product");
  if (a.variants.length > 40) throw new ConvexError("Maximum 40 variants");
  for (const x of a.variants) {
    if (!whole(x.stock)) throw new ConvexError("Variant stock must be a whole number");
    if (x.price !== undefined && (!whole(x.price) || x.price < 1)) throw new ConvexError("Invalid variant price");
  }
}

// ───────────── Public ─────────────

export const list = query({
  args: {
    categorySlug: v.optional(v.string()),
    search: v.optional(v.string()),
    minPrice: v.optional(v.number()),
    maxPrice: v.optional(v.number()),
    onSale: v.optional(v.boolean()),
    sort: v.optional(
      v.union(v.literal("new"), v.literal("price_asc"), v.literal("price_desc"), v.literal("popular")),
    ),
    page: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const PAGE_SIZE = 12;
    const cats = await categoryMap(ctx);
    let rows;
    const term = args.search?.trim();
    if (term) {
      rows = await ctx.db
        .query("products")
        .withSearchIndex("search_name", (q) => q.search("name", term).eq("status", "published"))
        .take(200);
    } else {
      rows = await ctx.db.query("products").withIndex("by_status", (q) => q.eq("status", "published")).collect();
    }
    if (args.categorySlug) {
      const cat = [...cats.values()].find((c) => c.slug === args.categorySlug);
      rows = cat ? rows.filter((p) => p.categoryId === cat._id) : [];
    }
    if (args.minPrice !== undefined) rows = rows.filter((p) => p.price >= args.minPrice!);
    if (args.maxPrice !== undefined) rows = rows.filter((p) => p.price <= args.maxPrice!);
    if (args.onSale) rows = rows.filter((p) => p.compareAtPrice !== undefined);

    const sort = args.sort ?? "new";
    if (!term || sort !== "new") {
      rows = [...rows].sort((a, b) => {
        if (sort === "price_asc") return a.price - b.price;
        if (sort === "price_desc") return b.price - a.price;
        if (sort === "popular") return b.sold - a.sold;
        return b._creationTime - a._creationTime;
      });
    }
    const total = rows.length;
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const page = Math.min(Math.max(1, Math.floor(args.page ?? 1)), pages);
    const slice = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    const items = await Promise.all(slice.map((p) => cardProduct(ctx, p, cats)));
    const prices = rows.map((p) => p.price);
    return { items, total, pages, page, maxPrice: prices.length ? Math.max(...prices) : 0 };
  },
});

export const bySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const p = await ctx.db.query("products").withIndex("by_slug", (q) => q.eq("slug", slug)).unique();
    if (!p || p.status !== "published") return null;
    const cats = await categoryMap(ctx);
    const cat = cats.get(p.categoryId);
    const images = await urlsFor(ctx, p.images);
    const relatedRows = (
      await ctx.db
        .query("products")
        .withIndex("by_category_status", (q) => q.eq("categoryId", p.categoryId).eq("status", "published"))
        .take(9)
    )
      .filter((r) => r._id !== p._id)
      .slice(0, 4);
    const related = await Promise.all(relatedRows.map((r) => cardProduct(ctx, r, cats)));
    return {
      _id: p._id,
      name: p.name,
      slug: p.slug,
      description: p.description,
      price: p.price,
      compareAtPrice: p.compareAtPrice ?? null,
      images,
      variants: p.variants,
      stock: totalStock(p),
      hasVariants: p.variants.length > 0,
      category: cat ? { name: cat.name, slug: cat.slug } : null,
      related,
    };
  },
});

/** Live data for cart / wishlist items (never trust localStorage prices). */
export const byIds = query({
  args: { ids: v.array(v.id("products")) },
  handler: async (ctx, { ids }) => {
    const cats = await categoryMap(ctx);
    const out = [];
    for (const id of ids.slice(0, 60)) {
      const p = await ctx.db.get(id);
      if (!p || p.status !== "published") continue;
      out.push({ ...(await cardProduct(ctx, p, cats)), variants: p.variants, stock: totalStock(p) });
    }
    return out;
  },
});

export const slugs = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("products").withIndex("by_status", (q) => q.eq("status", "published")).collect();
    return rows.map((p) => ({ slug: p.slug, updated: p._creationTime }));
  },
});

// ───────────── Admin ─────────────

export const adminList = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const cats = await categoryMap(ctx);
    const rows = await ctx.db.query("products").order("desc").collect();
    return await Promise.all(
      rows.map(async (p) => ({
        _id: p._id,
        name: p.name,
        slug: p.slug,
        price: p.price,
        stock: totalStock(p),
        status: p.status,
        featured: p.featured,
        sold: p.sold,
        categoryName: cats.get(p.categoryId)?.name ?? "—",
        image: p.images[0] ? await ctx.storage.getUrl(p.images[0]) : null,
      })),
    );
  },
});

export const adminGet = query({
  args: { id: v.id("products") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    const p = await ctx.db.get(id);
    if (!p) return null;
    const previews = await Promise.all(
      p.images.map(async (imgId) => ({ id: imgId, url: await ctx.storage.getUrl(imgId) })),
    );
    return { ...p, previews };
  },
});

export const create = mutation({
  args: productInput,
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    validateProduct(args);
    if (!(await ctx.db.get(args.categoryId))) throw new ConvexError("Choose a valid category");
    for (const id of args.images) await assertImage(ctx, id);
    const slug = await uniqueProductSlug(ctx, args.name);
    return await ctx.db.insert("products", {
      ...args,
      name: args.name.trim(),
      description: args.description.trim().slice(0, 5000),
      slug,
      sold: 0,
    });
  },
});

/** Bulk photo upload: attaches already-uploaded images to a product (appended, max 8). */
export const addImages = mutation({
  args: { id: v.id("products"), images: v.array(v.id("_storage")) },
  handler: async (ctx, { id, images }) => {
    await requireAdmin(ctx);
    const p = await ctx.db.get(id);
    if (!p) throw new ConvexError("Product not found");
    const fresh = images.filter((i) => !p.images.includes(i));
    for (const i of fresh) await assertImage(ctx, i);
    const next = [...p.images, ...fresh];
    if (next.length > 8) throw new ConvexError("Maximum 8 images per product");
    await ctx.db.patch(id, { images: next });
    return next.length;
  },
});

export const update = mutation({
  args: { id: v.id("products"), ...productInput },
  handler: async (ctx, { id, ...args }) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.get(id);
    if (!existing) throw new ConvexError("Product not found");
    validateProduct(args);
    if (!(await ctx.db.get(args.categoryId))) throw new ConvexError("Choose a valid category");
    const added = args.images.filter((i) => !existing.images.includes(i));
    for (const i of added) await assertImage(ctx, i);
    for (const old of existing.images) if (!args.images.includes(old)) await ctx.storage.delete(old);
    const slug = existing.name === args.name ? existing.slug : await uniqueProductSlug(ctx, args.name, id);
    await ctx.db.patch(id, {
      ...args,
      name: args.name.trim(),
      description: args.description.trim().slice(0, 5000),
      slug,
    });
  },
});

export const toggle = mutation({
  args: { id: v.id("products"), field: v.union(v.literal("featured"), v.literal("status")) },
  handler: async (ctx, { id, field }) => {
    await requireAdmin(ctx);
    const p = await ctx.db.get(id);
    if (!p) throw new ConvexError("Product not found");
    if (field === "featured") await ctx.db.patch(id, { featured: !p.featured });
    else await ctx.db.patch(id, { status: p.status === "published" ? "draft" : "published" });
  },
});

export const remove = mutation({
  args: { id: v.id("products") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    const p = await ctx.db.get(id);
    if (!p) return;
    for (const img of p.images) await ctx.storage.delete(img);
    await ctx.db.delete(id);
  },
});

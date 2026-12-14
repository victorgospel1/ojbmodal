import { ConvexError } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { env } from "./env";

type Ctx = QueryCtx | MutationCtx;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export async function isAdmin(ctx: Ctx): Promise<boolean> {
  const userId = await getAuthUserId(ctx);
  if (!userId) return false;
  const user = await ctx.db.get(userId);
  const admin = (env("ADMIN_EMAIL") ?? "").trim().toLowerCase();
  return !!user && !!admin && (user.email ?? "").toLowerCase() === admin;
}

export async function requireAdmin(ctx: Ctx) {
  if (!(await isAdmin(ctx))) throw new ConvexError("Not authorised");
}

/** Reject (and delete) any uploaded file that is not a reasonably sized image. */
export async function assertImage(ctx: MutationCtx, id: Id<"_storage">) {
  const meta = await ctx.db.system.get(id);
  if (!meta) throw new ConvexError("Uploaded file not found");
  const okType = ALLOWED_IMAGE_TYPES.includes(meta.contentType ?? "");
  if (!okType || meta.size > MAX_IMAGE_BYTES) {
    await ctx.storage.delete(id);
    throw new ConvexError("Images must be JPG, PNG, WebP or AVIF and under 5MB");
  }
}

export function slugify(text: string) {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/[\s_]+/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 80) || "item"
  );
}

export async function uniqueProductSlug(ctx: MutationCtx, base: string, ignoreId?: Id<"products">) {
  let slug = slugify(base);
  let n = 1;
  for (;;) {
    const hit = await ctx.db.query("products").withIndex("by_slug", (q) => q.eq("slug", slug)).unique();
    if (!hit || hit._id === ignoreId) return slug;
    n += 1;
    slug = `${slugify(base)}-${n}`;
  }
}

export function totalStock(p: Pick<Doc<"products">, "variants" | "stock">) {
  return p.variants.length > 0 ? p.variants.reduce((s, v) => s + v.stock, 0) : p.stock;
}

export function variantLabel(v: { size?: string; color?: string }) {
  return [v.color, v.size].filter(Boolean).join(" / ") || "Standard";
}

export async function urlsFor(ctx: Ctx, ids: Id<"_storage">[]) {
  const out: string[] = [];
  for (const id of ids) {
    const u = await ctx.storage.getUrl(id);
    if (u) out.push(u);
  }
  return out;
}

export async function getSettingsDoc(ctx: Ctx) {
  return await ctx.db.query("settings").withIndex("by_key", (q) => q.eq("key", "main")).unique();
}

export const DEFAULT_SETTINGS = {
  storeName: "OJB Logistics",
  email: "hello@ojblogistics.com",
  phone: "+234 800 000 0000",
  whatsapp: "2348000000000",
  address: "Aba, Abia State, Nigeria",
  bannerText: "Free delivery on orders above ₦50,000 · Pay securely with Paystack",
  defaultDeliveryFee: 3500,
  freeDeliveryThreshold: 50000,
};

export async function cardProduct(ctx: Ctx, p: Doc<"products">, categories: Map<Id<"categories">, Doc<"categories">>) {
  const cat = categories.get(p.categoryId);
  const first = p.images[0] ? await ctx.storage.getUrl(p.images[0]) : null;
  const stock = totalStock(p);
  return {
    _id: p._id,
    name: p.name,
    slug: p.slug,
    description: p.description.replace(/\s+/g, " ").trim().slice(0, 110),
    price: p.price,
    compareAtPrice: p.compareAtPrice ?? null,
    image: first,
    categoryName: cat?.name ?? "",
    categorySlug: cat?.slug ?? "",
    categoryIcon: cat?.icon ?? null,
    inStock: stock > 0,
    lowStock: stock > 0 && stock <= 5,
    stock,
    hasVariants: p.variants.length > 0,
    featured: p.featured,
  };
}

export async function categoryMap(ctx: Ctx) {
  const cats = await ctx.db.query("categories").collect();
  return new Map(cats.map((c) => [c._id, c] as const));
}

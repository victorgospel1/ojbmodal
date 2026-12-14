import { mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { ConvexError, v } from "convex/values";
import { requireAdmin } from "./lib";

export function evaluateCoupon(c: Doc<"coupons"> | null, subtotal: number) {
  if (!c || !c.active) return { ok: false as const, message: "Invalid coupon code" };
  if (c.expiresAt && c.expiresAt < Date.now()) return { ok: false as const, message: "This coupon has expired" };
  if (c.maxUses !== undefined && c.usedCount >= c.maxUses)
    return { ok: false as const, message: "This coupon has been fully used" };
  if (c.minSubtotal && subtotal < c.minSubtotal)
    return { ok: false as const, message: `Spend at least ₦${c.minSubtotal.toLocaleString("en-NG")} to use this coupon` };
  const raw = c.type === "percent" ? Math.floor((subtotal * c.value) / 100) : c.value;
  const discount = Math.min(Math.max(raw, 0), subtotal);
  return { ok: true as const, discount, message: "Coupon applied" };
}

export async function findCoupon(ctx: QueryCtx, code: string) {
  return await ctx.db
    .query("coupons")
    .withIndex("by_code", (q) => q.eq("code", code.trim().toUpperCase()))
    .unique();
}

export const validate = query({
  args: { code: v.string(), subtotal: v.number() },
  handler: async (ctx, { code, subtotal }) => {
    if (!code.trim()) return { ok: false as const, message: "Enter a coupon code" };
    return evaluateCoupon(await findCoupon(ctx, code), subtotal);
  },
});

export const adminList = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("coupons").order("desc").collect();
  },
});

export const save = mutation({
  args: {
    id: v.optional(v.id("coupons")),
    code: v.string(),
    type: v.union(v.literal("percent"), v.literal("fixed")),
    value: v.number(),
    minSubtotal: v.optional(v.number()),
    maxUses: v.optional(v.number()),
    expiresAt: v.optional(v.number()),
    active: v.boolean(),
  },
  handler: async (ctx, { id, ...a }) => {
    await requireAdmin(ctx);
    const code = a.code.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,20}$/.test(code)) throw new ConvexError("Code: 3–20 letters, numbers, - or _");
    if (!Number.isInteger(a.value) || a.value < 1) throw new ConvexError("Value must be a whole number above 0");
    if (a.type === "percent" && a.value > 90) throw new ConvexError("Percent discount cannot exceed 90");
    const clash = await findCoupon(ctx, code);
    if (clash && clash._id !== id) throw new ConvexError("That code already exists");
    if (id) await ctx.db.patch(id, { ...a, code });
    else await ctx.db.insert("coupons", { ...a, code, usedCount: 0 });
  },
});

export const remove = mutation({
  args: { id: v.id("coupons") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    await ctx.db.delete(id);
  },
});

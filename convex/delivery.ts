import { mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import { DEFAULT_SETTINGS, getSettingsDoc, requireAdmin } from "./lib";
import { NIGERIAN_STATES } from "./lib/states";

export async function computeDeliveryFee(ctx: QueryCtx, state: string, subtotal: number) {
  const s = (await getSettingsDoc(ctx)) ?? DEFAULT_SETTINGS;
  if (s.freeDeliveryThreshold > 0 && subtotal >= s.freeDeliveryThreshold) return 0;
  const rate = await ctx.db.query("deliveryRates").withIndex("by_state", (q) => q.eq("state", state)).unique();
  return rate ? rate.fee : s.defaultDeliveryFee;
}

export const quote = query({
  args: { state: v.string(), subtotal: v.number() },
  handler: async (ctx, { state, subtotal }) => {
    if (!(NIGERIAN_STATES as readonly string[]).includes(state)) return { fee: 0, free: false };
    const fee = await computeDeliveryFee(ctx, state, subtotal);
    return { fee, free: fee === 0 };
  },
});

export const adminList = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const rates = await ctx.db.query("deliveryRates").collect();
    const s = (await getSettingsDoc(ctx)) ?? DEFAULT_SETTINGS;
    const map = new Map(rates.map((r) => [r.state, r.fee]));
    return {
      defaultFee: s.defaultDeliveryFee,
      threshold: s.freeDeliveryThreshold,
      states: NIGERIAN_STATES.map((st) => ({ state: st, fee: map.get(st) ?? null })),
    };
  },
});

/** fee = null removes the custom rate (state falls back to the default fee). */
export const setRate = mutation({
  args: { state: v.string(), fee: v.union(v.number(), v.null()) },
  handler: async (ctx, { state, fee }) => {
    await requireAdmin(ctx);
    if (!(NIGERIAN_STATES as readonly string[]).includes(state)) throw new ConvexError("Unknown state");
    const existing = await ctx.db.query("deliveryRates").withIndex("by_state", (q) => q.eq("state", state)).unique();
    if (fee === null) {
      if (existing) await ctx.db.delete(existing._id);
      return;
    }
    if (!Number.isInteger(fee) || fee < 0) throw new ConvexError("Fee must be a whole number");
    if (existing) await ctx.db.patch(existing._id, { fee });
    else await ctx.db.insert("deliveryRates", { state, fee });
  },
});

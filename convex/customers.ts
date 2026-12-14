import { query } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin } from "./lib";

export const adminList = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("customers").collect();
    return rows.filter((c) => c.orderCount > 0).sort((a, b) => b.totalSpent - a.totalSpent);
  },
});

export const orders = query({
  args: { customerId: v.id("customers") },
  handler: async (ctx, { customerId }) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("orders").withIndex("by_customer", (q) => q.eq("customerId", customerId)).order("desc").collect();
    return rows.map((o) => ({
      _id: o._id,
      orderNumber: o.orderNumber,
      total: o.total,
      status: o.status,
      createdAt: o._creationTime,
    }));
  },
});

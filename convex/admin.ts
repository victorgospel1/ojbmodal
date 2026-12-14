import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { isAdmin, requireAdmin, totalStock } from "./lib";

/** Lets the client know whether the signed-in user is THE admin. Real enforcement is in every function. */
export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return { signedIn: false, isAdmin: false, email: null };
    const user = await ctx.db.get(userId);
    return { signedIn: true, isAdmin: await isAdmin(ctx), email: user?.email ?? null };
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

// Lagos is UTC+1 all year, so "today" starts at 00:00 WAT.
const WAT = 60 * 60 * 1000;
function startOfTodayWAT(now = Date.now()) {
  return Math.floor((now + WAT) / 86_400_000) * 86_400_000 - WAT;
}

export const stats = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const orders = await ctx.db.query("orders").order("desc").take(5000);
    const counted = orders.filter((o) => o.status !== "pending" && o.status !== "cancelled");
    const start = startOfTodayWAT();
    const today = counted.filter((o) => (o.paidAt ?? o._creationTime) >= start);
    const products = await ctx.db.query("products").collect();
    const low = products
      .map((p) => ({ _id: p._id, name: p.name, stock: totalStock(p), status: p.status }))
      .filter((p) => p.stock <= 5)
      .sort((a, b) => a.stock - b.stock)
      .slice(0, 8);
    const DAY = 86_400_000;
    const daily = Array.from({ length: 7 }, (_, i) => {
      const from = start - (6 - i) * DAY;
      const rows = counted.filter((o) => {
        const t = o.paidAt ?? o._creationTime;
        return t >= from && t < from + DAY;
      });
      return { from, revenue: rows.reduce((s, o) => s + o.total, 0), orders: rows.length };
    });
    const best = products
      .filter((p) => p.sold > 0)
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 5)
      .map((p) => ({ _id: p._id, name: p.name, sold: p.sold, price: p.price }));
    return {
      daily,
      best,
      todayOrders: today.length,
      todayRevenue: today.reduce((s, o) => s + o.total, 0),
      totalOrders: counted.length,
      totalRevenue: counted.reduce((s, o) => s + o.total, 0),
      awaitingFulfilment: orders.filter((o) => o.status === "paid" || o.status === "processing").length,
      productCount: products.length,
      low,
      recent: orders.slice(0, 8).map((o) => ({
        _id: o._id,
        orderNumber: o.orderNumber,
        name: o.name,
        total: o.total,
        status: o.status,
        createdAt: o._creationTime,
      })),
    };
  },
});

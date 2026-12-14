import { action, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { env } from "./env";

/**
 * Single place where an order becomes PAID. Called from both the browser-triggered verify action
 * and the signed Paystack webhook. It is idempotent: a second call for the same reference is a no-op,
 * so a payment can never deduct stock or count twice.
 */
export const applyPayment = internalMutation({
  args: {
    reference: v.string(),
    paystackStatus: v.string(),
    amountKobo: v.number(),
    currency: v.string(),
    transactionId: v.string(),
  },
  handler: async (ctx, a) => {
    const order = await ctx.db.query("orders").withIndex("by_reference", (q) => q.eq("reference", a.reference)).unique();
    if (!order) return { result: "not_found" as const };
    if (order.status !== "pending") return { result: "already" as const, orderNumber: order.orderNumber };
    if (a.paystackStatus !== "success") return { result: "failed" as const, orderNumber: order.orderNumber };
    // The amount and currency Paystack actually charged must match what OUR database says is owed.
    if (a.currency !== "NGN" || a.amountKobo !== order.total * 100) {
      return { result: "mismatch" as const, orderNumber: order.orderNumber };
    }

    let stockIssue = false;
    for (const it of order.items) {
      const p = await ctx.db.get(it.productId);
      if (!p) {
        stockIssue = true;
        continue;
      }
      if (p.variants.length > 0 && it.variantId) {
        const variant = p.variants.find((x) => x.id === it.variantId);
        if (!variant || variant.stock < it.qty) stockIssue = true;
        await ctx.db.patch(p._id, {
          variants: p.variants.map((x) => (x.id === it.variantId ? { ...x, stock: Math.max(0, x.stock - it.qty) } : x)),
          sold: p.sold + it.qty,
        });
      } else {
        if (p.stock < it.qty) stockIssue = true;
        await ctx.db.patch(p._id, { stock: Math.max(0, p.stock - it.qty), sold: p.sold + it.qty });
      }
    }

    await ctx.db.patch(order._id, {
      status: "paid",
      paidAt: Date.now(),
      paystackTransactionId: a.transactionId,
      stockDeducted: true,
      stockIssue: stockIssue || undefined,
    });

    const customer = await ctx.db.get(order.customerId);
    if (customer) {
      await ctx.db.patch(customer._id, { orderCount: customer.orderCount + 1, totalSpent: customer.totalSpent + order.total });
    }
    if (order.couponCode) {
      const c = await ctx.db.query("coupons").withIndex("by_code", (q) => q.eq("code", order.couponCode!)).unique();
      if (c) await ctx.db.patch(c._id, { usedCount: c.usedCount + 1 });
    }
    return { result: "paid" as const, orderNumber: order.orderNumber };
  },
});

export const orderState = internalQuery({
  args: { reference: v.string() },
  handler: async (ctx, { reference }) => {
    const o = await ctx.db.query("orders").withIndex("by_reference", (q) => q.eq("reference", reference)).unique();
    return o ? { status: o.status, orderNumber: o.orderNumber } : null;
  },
});

/**
 * Called by the checkout / confirmation page after the Paystack popup closes.
 * It never trusts the browser: it asks Paystack's API (with the secret key) what really happened.
 */
export const verify = action({
  args: { reference: v.string() },
  handler: async (ctx, { reference }): Promise<{ state: "paid" | "pending" | "failed" | "mismatch" | "not_found"; orderNumber?: string }> => {
    if (!/^[A-Za-z0-9._=-]{8,64}$/.test(reference)) return { state: "not_found" };
    const known = await ctx.runQuery(internal.payments.orderState, { reference });
    if (!known) return { state: "not_found" };
    if (known.status !== "pending") return { state: "paid", orderNumber: known.orderNumber };

    const secret = env("PAYSTACK_SECRET_KEY");
    if (!secret) throw new Error("PAYSTACK_SECRET_KEY is not set on the Convex deployment");

    const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${secret}` },
    });
    if (!res.ok) return { state: "pending", orderNumber: known.orderNumber };
    const body = (await res.json()) as {
      status: boolean;
      data?: { status: string; amount: number; currency: string; id: number | string; reference: string };
    };
    if (!body.status || !body.data || body.data.reference !== reference) return { state: "pending", orderNumber: known.orderNumber };

    const d = body.data;
    if (d.status === "abandoned" || d.status === "ongoing" || d.status === "pending" || d.status === "queued") {
      return { state: "pending", orderNumber: known.orderNumber };
    }
    const out = await ctx.runMutation(internal.payments.applyPayment, {
      reference,
      paystackStatus: d.status,
      amountKobo: d.amount,
      currency: d.currency,
      transactionId: String(d.id),
    });
    if (out.result === "paid" || out.result === "already") return { state: "paid", orderNumber: out.orderNumber };
    if (out.result === "mismatch") return { state: "mismatch", orderNumber: out.orderNumber };
    if (out.result === "failed") return { state: "failed", orderNumber: out.orderNumber };
    return { state: "not_found" };
  },
});

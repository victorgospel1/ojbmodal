import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { ConvexError, v } from "convex/values";
import { requireAdmin, variantLabel } from "./lib";
import { NIGERIAN_STATES } from "./lib/states";
import { computeDeliveryFee } from "./delivery";
import { evaluateCoupon, findCoupon } from "./coupons";
import { orderStatus } from "./schema";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function rand(len: number) {
  let s = "";
  for (let i = 0; i < len; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return s;
}

function normalisePhone(raw: string) {
  return raw.replace(/[\s()-]/g, "");
}
const last10 = (s: string) => s.replace(/\D/g, "").slice(-10);

// ───────────── Customer-facing ─────────────

/**
 * Creates a PENDING order. Every price, delivery fee and discount is recomputed here from the
 * database; nothing the browser sends about money is trusted. Stock is NOT reduced until the
 * Paystack payment is verified (see payments.applyPayment).
 */
export const create = mutation({
  args: {
    items: v.array(v.object({ productId: v.id("products"), variantId: v.optional(v.string()), qty: v.number() })),
    name: v.string(),
    email: v.string(),
    phone: v.string(),
    address: v.string(),
    state: v.string(),
    lga: v.string(),
    notes: v.optional(v.string()),
    couponCode: v.optional(v.string()),
  },
  handler: async (ctx, a) => {
    const name = a.name.trim();
    const email = a.email.trim().toLowerCase();
    const phone = normalisePhone(a.phone);
    const address = a.address.trim();
    const lga = a.lga.trim();
    if (name.length < 2 || name.length > 80) throw new ConvexError("Enter your full name");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 120) throw new ConvexError("Enter a valid email address");
    if (!/^(\+?234|0)?\d{10}$/.test(phone)) throw new ConvexError("Enter a valid Nigerian phone number");
    if (address.length < 6 || address.length > 250) throw new ConvexError("Enter your full delivery address");
    if (!(NIGERIAN_STATES as readonly string[]).includes(a.state)) throw new ConvexError("Choose your state");
    if (lga.length < 2 || lga.length > 60) throw new ConvexError("Enter your LGA / area");
    if ((a.notes ?? "").length > 300) throw new ConvexError("Delivery note is too long");
    if (a.items.length < 1 || a.items.length > 50) throw new ConvexError("Your cart is empty");

    // Merge duplicate lines, then price everything from the database.
    const merged = new Map<string, { productId: Id<"products">; variantId?: string; qty: number }>();
    for (const it of a.items) {
      if (!Number.isInteger(it.qty) || it.qty < 1 || it.qty > 20) throw new ConvexError("Invalid quantity");
      const key = `${it.productId}:${it.variantId ?? ""}`;
      const prev = merged.get(key);
      if (prev) prev.qty += it.qty;
      else merged.set(key, { ...it });
    }

    const lines: Doc<"orders">["items"] = [];
    let subtotal = 0;
    for (const it of merged.values()) {
      const p = await ctx.db.get(it.productId);
      if (!p || p.status !== "published") throw new ConvexError("A product in your cart is no longer available");
      let price = p.price;
      let label: string | undefined;
      let available = p.stock;
      if (p.variants.length > 0) {
        const variant = p.variants.find((x) => x.id === it.variantId);
        if (!variant) throw new ConvexError(`Please choose a size/colour for ${p.name}`);
        price = variant.price ?? p.price;
        label = variantLabel(variant);
        available = variant.stock;
      }
      if (available < it.qty) throw new ConvexError(available > 0 ? `Only ${available} of ${p.name}${label ? ` (${label})` : ""} left` : `${p.name} is out of stock`);
      subtotal += price * it.qty;
      lines.push({
        productId: p._id,
        variantId: it.variantId,
        name: p.name,
        variantLabel: label,
        price,
        qty: it.qty,
        imageId: p.images[0],
      });
    }

    let discount = 0;
    let couponCode: string | undefined;
    if (a.couponCode?.trim()) {
      const c = await findCoupon(ctx, a.couponCode);
      const res = evaluateCoupon(c, subtotal);
      if (!res.ok) throw new ConvexError(res.message);
      discount = res.discount;
      couponCode = c!.code;
    }
    const deliveryFee = await computeDeliveryFee(ctx, a.state, subtotal - discount);
    const total = subtotal - discount + deliveryFee;
    if (total < 100) throw new ConvexError("Order total is too low");

    // customer upsert (counts are only updated once payment is confirmed)
    let customer = await ctx.db.query("customers").withIndex("by_email", (q) => q.eq("email", email)).unique();
    let customerId: Id<"customers">;
    if (customer) {
      customerId = customer._id;
      await ctx.db.patch(customerId, { name, phone });
    } else customerId = await ctx.db.insert("customers", { email, name, phone, orderCount: 0, totalSpent: 0 });

    let orderNumber = "";
    for (let i = 0; i < 5; i++) {
      orderNumber = `OJB-${rand(8)}`;
      const clash = await ctx.db.query("orders").withIndex("by_orderNumber", (q) => q.eq("orderNumber", orderNumber)).unique();
      if (!clash) break;
    }
    const reference = `ojb_${rand(18).toLowerCase()}`;

    await ctx.db.insert("orders", {
      orderNumber,
      reference,
      customerId,
      name,
      email,
      phone,
      address,
      state: a.state,
      lga,
      notes: a.notes?.trim() || undefined,
      items: lines,
      subtotal,
      deliveryFee,
      discount,
      total,
      couponCode,
      status: "pending",
      stockDeducted: false,
    });

    return { orderNumber, reference, email, total, amountKobo: total * 100 };
  },
});

/** Public-safe order summary for the confirmation page (no phone/address/email). */
export const get = query({
  args: { orderNumber: v.string() },
  handler: async (ctx, { orderNumber }) => {
    const o = await ctx.db
      .query("orders")
      .withIndex("by_orderNumber", (q) => q.eq("orderNumber", orderNumber.trim().toUpperCase()))
      .unique();
    if (!o) return null;
    return {
      orderNumber: o.orderNumber,
      reference: o.reference,
      status: o.status,
      firstName: o.name.split(" ")[0],
      items: o.items.map((i) => ({ name: i.name, variantLabel: i.variantLabel, qty: i.qty, price: i.price })),
      subtotal: o.subtotal,
      deliveryFee: o.deliveryFee,
      discount: o.discount,
      total: o.total,
      createdAt: o._creationTime,
      paidAt: o.paidAt ?? null,
    };
  },
});

export const track = query({
  args: { orderNumber: v.string(), contact: v.string() },
  handler: async (ctx, { orderNumber, contact }) => {
    const o = await ctx.db
      .query("orders")
      .withIndex("by_orderNumber", (q) => q.eq("orderNumber", orderNumber.trim().toUpperCase()))
      .unique();
    const c = contact.trim().toLowerCase();
    if (!o || c.length < 5) return null;
    const match = c.includes("@") ? o.email === c : last10(o.phone) === last10(c) && last10(c).length === 10;
    if (!match) return null;
    return {
      orderNumber: o.orderNumber,
      status: o.status,
      createdAt: o._creationTime,
      paidAt: o.paidAt ?? null,
      state: o.state,
      items: o.items.map((i) => ({ name: i.name, variantLabel: i.variantLabel, qty: i.qty, price: i.price })),
      subtotal: o.subtotal,
      deliveryFee: o.deliveryFee,
      discount: o.discount,
      total: o.total,
    };
  },
});

// ───────────── Admin ─────────────

export const adminList = query({
  args: { status: v.optional(orderStatus) },
  handler: async (ctx, { status }) => {
    await requireAdmin(ctx);
    const q = status
      ? ctx.db.query("orders").withIndex("by_status", (x) => x.eq("status", status))
      : ctx.db.query("orders");
    const rows = await q.order("desc").take(500);
    return rows.map((o) => ({
      _id: o._id,
      orderNumber: o.orderNumber,
      name: o.name,
      phone: o.phone,
      state: o.state,
      total: o.total,
      status: o.status,
      itemCount: o.items.reduce((s, i) => s + i.qty, 0),
      createdAt: o._creationTime,
      stockIssue: o.stockIssue ?? false,
    }));
  },
});

export const adminGet = query({
  args: { id: v.id("orders") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    const o = await ctx.db.get(id);
    if (!o) return null;
    const items = await Promise.all(
      o.items.map(async (i) => ({ ...i, image: i.imageId ? await ctx.storage.getUrl(i.imageId) : null })),
    );
    const settings = await ctx.db.query("settings").withIndex("by_key", (q) => q.eq("key", "main")).unique();
    return { ...o, items, storeName: settings?.storeName ?? "OJB Logistics", storePhone: settings?.phone ?? "", storeEmail: settings?.email ?? "", storeAddress: settings?.address ?? "" };
  },
});

async function restock(ctx: MutationCtx, o: Doc<"orders">) {
  for (const it of o.items) {
    const p = await ctx.db.get(it.productId);
    if (!p) continue;
    if (p.variants.length > 0 && it.variantId) {
      await ctx.db.patch(p._id, {
        variants: p.variants.map((x) => (x.id === it.variantId ? { ...x, stock: x.stock + it.qty } : x)),
        sold: Math.max(0, p.sold - it.qty),
      });
    } else await ctx.db.patch(p._id, { stock: p.stock + it.qty, sold: Math.max(0, p.sold - it.qty) });
  }
}

export const updateStatus = mutation({
  args: { id: v.id("orders"), status: orderStatus },
  handler: async (ctx, { id, status }) => {
    await requireAdmin(ctx);
    const o = await ctx.db.get(id);
    if (!o) throw new ConvexError("Order not found");
    if (o.status === "pending") throw new ConvexError("This order is still awaiting payment. It becomes Paid automatically once Paystack confirms it.");
    if (status === "pending") throw new ConvexError("An order cannot go back to Pending");
    if (o.status === "cancelled") throw new ConvexError("Cancelled orders cannot be changed");
    if (status === o.status) return;
    if (status === "cancelled" && o.stockDeducted) {
      await restock(ctx, o);
      const c = await ctx.db.get(o.customerId);
      if (c) await ctx.db.patch(c._id, { orderCount: Math.max(0, c.orderCount - 1), totalSpent: Math.max(0, c.totalSpent - o.total) });
      await ctx.db.patch(id, { status, stockDeducted: false });
      return;
    }
    await ctx.db.patch(id, { status });
  },
});


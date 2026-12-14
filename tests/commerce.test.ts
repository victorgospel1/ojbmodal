/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { internal, api } from "../convex/_generated/api";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.ts");
const setup = () => convexTest(schema, modules);

const customer = {
  name: "Ada Obi",
  email: "ada@example.com",
  phone: "08012345678",
  address: "12 Ikot Ekpene Road",
  state: "Abia",
  lga: "Aba South",
};

async function seed(t: ReturnType<typeof setup>) {
  await t.mutation(internal.seed.run, {});
  const products = await t.run(async (ctx) => ctx.db.query("products").collect());
  return products;
}

describe("seed", () => {
  it("is idempotent", async () => {
    const t = setup();
    await seed(t);
    const again = await t.mutation(internal.seed.run, {});
    expect(again).toMatch(/Already seeded/);
  });
});

describe("order creation: never trusts the client", () => {
  it("recomputes prices, delivery and coupon on the server", async () => {
    const t = setup();
    const products = await seed(t);
    const p = products.find((x) => x.variants.length === 0)!;
    const res = await t.mutation(api.orders.create, { items: [{ productId: p._id, qty: 2 }], ...customer, couponCode: "welcome10" });
    const o = await t.run(async (ctx) => ctx.db.query("orders").first());
    expect(o!.subtotal).toBe(p.price * 2);
    expect(o!.discount).toBe(Math.floor((p.price * 2 * 10) / 100)); // WELCOME10 needs min 10,000
    expect(o!.deliveryFee).toBe(o!.subtotal - o!.discount >= 50000 ? 0 : 1500); // Abia = 1,500
    expect(res.amountKobo).toBe(o!.total * 100);
    expect(o!.status).toBe("pending");
    expect(o!.stockDeducted).toBe(false);
    // stock untouched until payment is confirmed
    const after = await t.run(async (ctx) => ctx.db.get(p._id));
    expect(after!.stock).toBe(p.stock);
  });

  it("rejects over-stock, bad phone, bad state, unknown variant and empty cart", async () => {
    const t = setup();
    const products = await seed(t);
    const plain = products.find((x) => x.variants.length === 0)!;
    const withVariants = products.find((x) => x.variants.length > 0)!;
    await expect(t.mutation(api.orders.create, { items: [{ productId: plain._id, qty: 20 }], ...customer }).then(() => t.mutation(api.orders.create, { items: [{ productId: plain._id, qty: 20 }, { productId: plain._id, qty: 20 }], ...customer }))).rejects.toThrow();
    await expect(t.mutation(api.orders.create, { items: [{ productId: plain._id, qty: 1 }], ...customer, phone: "123" })).rejects.toThrow();
    await expect(t.mutation(api.orders.create, { items: [{ productId: plain._id, qty: 1 }], ...customer, state: "Narnia" })).rejects.toThrow();
    await expect(t.mutation(api.orders.create, { items: [{ productId: withVariants._id, qty: 1 }], ...customer })).rejects.toThrow(); // must pick a variant
    await expect(t.mutation(api.orders.create, { items: [], ...customer })).rejects.toThrow();
  });
});

describe("payment confirmation", () => {
  async function makeOrder(t: ReturnType<typeof setup>) {
    const products = await seed(t);
    const p = products.find((x) => x.variants.length === 0)!;
    const res = await t.mutation(api.orders.create, { items: [{ productId: p._id, qty: 2 }], ...customer });
    return { p, res };
  }
  const paid = (reference: string, amountKobo: number, extra: Partial<{ currency: string; paystackStatus: string }> = {}) => ({
    reference, amountKobo, currency: "NGN", paystackStatus: "success", transactionId: "999", ...extra,
  });

  it("marks paid once, deducts stock once, and is idempotent", async () => {
    const t = setup();
    const { p, res } = await makeOrder(t);
    const first = await t.mutation(internal.payments.applyPayment, paid(res.reference, res.amountKobo));
    expect(first.result).toBe("paid");
    const second = await t.mutation(internal.payments.applyPayment, paid(res.reference, res.amountKobo));
    expect(second.result).toBe("already");
    const after = await t.run(async (ctx) => ({ p: await ctx.db.get(p._id), o: await ctx.db.query("orders").first(), c: await ctx.db.query("customers").first() }));
    expect(after.p!.stock).toBe(p.stock - 2); // deducted exactly once
    expect(after.p!.sold).toBe(p.sold + 2);
    expect(after.o!.status).toBe("paid");
    expect(after.c!.orderCount).toBe(1);
  });

  it("refuses a wrong amount, wrong currency, failed status or unknown reference", async () => {
    const t = setup();
    const { p, res } = await makeOrder(t);
    expect((await t.mutation(internal.payments.applyPayment, paid(res.reference, res.amountKobo - 100))).result).toBe("mismatch");
    expect((await t.mutation(internal.payments.applyPayment, paid(res.reference, res.amountKobo, { currency: "USD" }))).result).toBe("mismatch");
    expect((await t.mutation(internal.payments.applyPayment, paid(res.reference, res.amountKobo, { paystackStatus: "failed" }))).result).toBe("failed");
    expect((await t.mutation(internal.payments.applyPayment, paid("ojb_doesnotexist0000", 100))).result).toBe("not_found");
    const o = await t.run(async (ctx) => ctx.db.query("orders").first());
    expect(o!.status).toBe("pending");
    expect((await t.run(async (ctx) => ctx.db.get(p._id)))!.stock).toBe(p.stock);
  });

  it("confirmation + tracking only reveal data to the right person", async () => {
    const t = setup();
    const { res } = await makeOrder(t);
    const summary = await t.query(api.orders.get, { orderNumber: res.orderNumber });
    expect(JSON.stringify(summary)).not.toContain("ada@example.com");
    expect(JSON.stringify(summary)).not.toContain("08012345678");
    expect(await t.query(api.orders.track, { orderNumber: res.orderNumber, contact: "ADA@example.com" })).not.toBeNull();
    expect(await t.query(api.orders.track, { orderNumber: res.orderNumber, contact: "+234 801 234 5678" })).not.toBeNull();
    expect(await t.query(api.orders.track, { orderNumber: res.orderNumber, contact: "someone@else.com" })).toBeNull();
    expect(await t.query(api.orders.track, { orderNumber: res.orderNumber, contact: "08099999999" })).toBeNull();
  });
});

describe("webhook signature", () => {
  async function sign(secret: string, body: string) {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
    return [...new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  it("accepts a correctly signed charge.success and rejects forged ones", async () => {
    process.env.PAYSTACK_SECRET_KEY = "sk_test_secret";
    const t = setup();
    const products = await seed(t);
    const p = products.find((x) => x.variants.length === 0)!;
    const res = await t.mutation(api.orders.create, { items: [{ productId: p._id, qty: 1 }], ...customer });
    const body = JSON.stringify({ event: "charge.success", data: { reference: res.reference, status: "success", amount: res.amountKobo, currency: "NGN", id: 123 } });

    const forged = await t.fetch("/paystack-webhook", { method: "POST", body, headers: { "x-paystack-signature": "deadbeef" } });
    expect(forged.status).toBe(401);
    expect((await t.run(async (ctx) => ctx.db.query("orders").first()))!.status).toBe("pending");

    const ok = await t.fetch("/paystack-webhook", { method: "POST", body, headers: { "x-paystack-signature": await sign("sk_test_secret", body) } });
    expect(ok.status).toBe(200);
    expect((await t.run(async (ctx) => ctx.db.query("orders").first()))!.status).toBe("paid");
  });
});

describe("admin protection", () => {
  it("blocks every admin function without the owner identity", async () => {
    const t = setup();
    const products = await seed(t);
    await expect(t.query(api.admin.stats, {})).rejects.toThrow();
    await expect(t.query(api.orders.adminList, {})).rejects.toThrow();
    await expect(t.query(api.customers.adminList, {})).rejects.toThrow();
    await expect(t.mutation(api.products.remove, { id: products[0]._id })).rejects.toThrow();
    await expect(t.mutation(api.admin.generateUploadUrl, {})).rejects.toThrow();
    await expect(t.mutation(api.settings.update, { storeName: "x", email: "a@b.co", phone: "1", whatsapp: "2348000000000", address: "a", bannerText: "", defaultDeliveryFee: 0, freeDeliveryThreshold: 0 })).rejects.toThrow();
    expect((await t.query(api.admin.me, {})).isAdmin).toBe(false);
  });

  it("allows the owner (ADMIN_EMAIL) and rejects any other signed-in user", async () => {
    process.env.ADMIN_EMAIL = "owner@store.com";
    const t = setup();
    const ownerId = await t.run(async (ctx) => ctx.db.insert("users", { email: "owner@store.com" }));
    const strangerId = await t.run(async (ctx) => ctx.db.insert("users", { email: "evil@x.com" }));
    const owner = t.withIdentity({ subject: `${ownerId}|session1` });
    const stranger = t.withIdentity({ subject: `${strangerId}|session2` });
    await expect(owner.query(api.admin.stats, {})).resolves.toBeTruthy();
    await expect(stranger.query(api.admin.stats, {})).rejects.toThrow();
    expect((await owner.query(api.admin.me, {})).isAdmin).toBe(true);
    expect((await stranger.query(api.admin.me, {})).isAdmin).toBe(false);
  });
});

describe("cancellation restocks", () => {
  it("returns stock when a paid order is cancelled", async () => {
    process.env.ADMIN_EMAIL = "owner@store.com";
    const t = setup();
    const products = await seed(t);
    const p = products.find((x) => x.variants.length === 0)!;
    const res = await t.mutation(api.orders.create, { items: [{ productId: p._id, qty: 3 }], ...customer });
    await t.mutation(internal.payments.applyPayment, { reference: res.reference, paystackStatus: "success", amountKobo: res.amountKobo, currency: "NGN", transactionId: "1" });
    const ownerId = await t.run(async (ctx) => ctx.db.insert("users", { email: "owner@store.com" }));
    const owner = t.withIdentity({ subject: `${ownerId}|s` });
    const order = await t.run(async (ctx) => ctx.db.query("orders").first());
    await expect(owner.mutation(api.orders.updateStatus, { id: order!._id, status: "cancelled" })).resolves.toBeNull();
    expect((await t.run(async (ctx) => ctx.db.get(p._id)))!.stock).toBe(p.stock);
  });
});

import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { auth } from "./auth";
import { env } from "./env";

const http = httpRouter();
auth.addHttpRoutes(http);

function toHex(buf: ArrayBuffer) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Paystack webhook → https://<deployment>.convex.site/paystack-webhook
 * Authenticity is proven with the x-paystack-signature header (HMAC-SHA512 of the raw body
 * using your secret key). Anything unsigned or wrongly signed is rejected.
 */
http.route({
  path: "/paystack-webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const secret = env("PAYSTACK_SECRET_KEY");
    if (!secret) return new Response("Not configured", { status: 500 });

    const raw = await request.text();
    const signature = request.headers.get("x-paystack-signature") ?? "";
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
    const expected = toHex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw)));
    if (!safeEqual(expected, signature.toLowerCase())) return new Response("Invalid signature", { status: 401 });

    let event: { event?: string; data?: { reference?: string; status?: string; amount?: number; currency?: string; id?: number | string } };
    try {
      event = JSON.parse(raw);
    } catch {
      return new Response("Bad payload", { status: 400 });
    }

    if (event.event === "charge.success" && event.data?.reference) {
      const d = event.data;
      await ctx.runMutation(internal.payments.applyPayment, {
        reference: d.reference!,
        paystackStatus: d.status ?? "",
        amountKobo: d.amount ?? 0,
        currency: d.currency ?? "",
        transactionId: String(d.id ?? ""),
      });
    }
    // Always 200 for a correctly signed event so Paystack stops retrying.
    return new Response("ok", { status: 200 });
  }),
});

export default http;

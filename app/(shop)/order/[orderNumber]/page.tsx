"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useAction, useQuery } from "convex/react";
import { CheckCircle2, Loader2, MessageCircle, PackageSearch, TriangleAlert } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { useStore } from "@/lib/store";
import { useSettings } from "@/components/Providers";
import { dateTime, naira, STATUS_LABEL, waLink } from "@/lib/format";

export default function OrderPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const order = useQuery(api.orders.get, { orderNumber });
  const verify = useAction(api.payments.verify);
  const { clearCart } = useStore();
  const settings = useSettings();
  const [attempts, setAttempts] = useState(0);
  const [verifyState, setVerifyState] = useState<string>("");
  const cleared = useRef(false);

  const check = useCallback(async () => {
    if (!order) return;
    try {
      const r = await verify({ reference: order.reference });
      setVerifyState(r.state);
    } catch {
      setVerifyState("error");
    }
    setAttempts((a) => a + 1);
  }, [order, verify]);

  // While the order is still pending, ask the server to verify with Paystack (it re-checks, never trusts us).
  const pending = order?.status === "pending";
  useEffect(() => {
    if (!pending || attempts >= 6 || verifyState === "failed" || verifyState === "mismatch") return;
    const t = setTimeout(check, attempts === 0 ? 0 : 4000);
    return () => clearTimeout(t);
  }, [pending, attempts, check, verifyState]);

  // Empty the cart only once payment is confirmed.
  useEffect(() => {
    if (order && order.status !== "pending" && order.status !== "cancelled" && !cleared.current) {
      cleared.current = true;
      clearCart();
    }
  }, [order, clearCart]);

  if (order === undefined) {
    return <div className="container-x max-w-2xl py-12"><div className="skeleton h-72" /></div>;
  }
  if (order === null) {
    return (
      <div className="container-x max-w-xl py-16 text-center">
        <TriangleAlert className="mx-auto h-10 w-10 text-sale" />
        <h1 className="mt-3 text-xl font-semibold">Order not found</h1>
        <p className="mt-1 text-sm text-muted">Check the order number in your confirmation message.</p>
        <Link href="/track" className="btn-primary mt-5">Track an order</Link>
      </div>
    );
  }

  const paid = order.status !== "pending" && order.status !== "cancelled";

  return (
    <div className="container-x max-w-2xl py-8 sm:py-12">
      <div className="rounded-3xl border border-line p-6 text-center sm:p-10">
        {paid ? (
          <>
            <CheckCircle2 className="mx-auto h-14 w-14 text-ok" />
            <h1 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">Thank you, {order.firstName}!</h1>
            <p className="mt-2 text-sm text-muted">Your payment was confirmed and your order is being prepared.</p>
          </>
        ) : order.status === "cancelled" ? (
          <>
            <TriangleAlert className="mx-auto h-14 w-14 text-sale" />
            <h1 className="mt-4 text-2xl font-semibold">This order was cancelled</h1>
          </>
        ) : verifyState === "failed" ? (
          <>
            <TriangleAlert className="mx-auto h-14 w-14 text-sale" />
            <h1 className="mt-4 text-2xl font-semibold">Payment was not successful</h1>
            <p className="mt-2 text-sm text-muted">You have not been charged for this order. Your cart is still saved — you can try again.</p>
            <Link href="/checkout" className="btn-primary mt-5">Try payment again</Link>
          </>
        ) : verifyState === "mismatch" ? (
          <>
            <TriangleAlert className="mx-auto h-14 w-14 text-sale" />
            <h1 className="mt-4 text-2xl font-semibold">We need to check this payment</h1>
            <p className="mt-2 text-sm text-muted">The amount received did not match your order. Please contact us with order number {order.orderNumber}.</p>
          </>
        ) : attempts < 6 ? (
          <>
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-brand" />
            <h1 className="mt-4 text-xl font-semibold">Confirming your payment…</h1>
            <p className="mt-2 text-sm text-muted">Please don&apos;t close this page. This usually takes a few seconds.</p>
          </>
        ) : (
          <>
            <TriangleAlert className="mx-auto h-12 w-12 text-amber-500" />
            <h1 className="mt-4 text-xl font-semibold">We haven&apos;t received confirmation yet</h1>
            <p className="mt-2 text-sm text-muted">If money left your account it will be matched to this order automatically. You can also check again.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button type="button" className="btn-primary" onClick={() => { setAttempts(0); setVerifyState(""); }}>Check again</button>
              <Link href="/checkout" className="btn-outline">Back to checkout</Link>
            </div>
          </>
        )}

        <div className="mt-8 rounded-2xl bg-brand-50 p-4 text-left text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-muted">Order number</p>
              <p className="font-mono text-base font-semibold tracking-wide">{order.orderNumber}</p>
            </div>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold">{STATUS_LABEL[order.status]}</span>
          </div>
          <p className="mt-1 text-xs text-muted">{dateTime(order.createdAt)}</p>
          <ul className="mt-4 divide-y divide-brand-100">
            {order.items.map((i, k) => (
              <li key={k} className="flex justify-between gap-3 py-2">
                <span>{i.name}{i.variantLabel ? ` (${i.variantLabel})` : ""} × {i.qty}</span>
                <span className="font-medium">{naira(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-brand-100 pt-3">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{naira(order.subtotal)}</dd></div>
            {order.discount > 0 && <div className="flex justify-between text-ok"><dt>Discount</dt><dd>-{naira(order.discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{order.deliveryFee === 0 ? "Free" : naira(order.deliveryFee)}</dd></div>
            <div className="flex justify-between pt-1 text-base font-semibold"><dt>Total</dt><dd>{naira(order.total)}</dd></div>
          </dl>
        </div>

        <p className="mt-5 text-xs text-muted">Save your order number. You can track this order anytime with your email or phone number.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link href="/track" className="btn-primary"><PackageSearch className="h-4 w-4" /> Track order</Link>
          <Link href="/shop" className="btn-outline">Continue shopping</Link>
          <a href={waLink(settings.whatsapp, `Hello ${settings.storeName}, about my order ${order.orderNumber}`)} target="_blank" rel="noopener noreferrer" className="btn-outline">
            <MessageCircle className="h-4 w-4" /> WhatsApp us
          </a>
        </div>
      </div>
    </div>
  );
}

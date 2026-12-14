"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { Loader2, Lock, Tag } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { NIGERIAN_STATES } from "@/convex/lib/states";
import { EmptyState, ProductImage } from "@/components/ui";
import { useStore } from "@/lib/store";
import { useCartLines } from "@/lib/useCartLines";
import { openPaystack } from "@/lib/paystack";
import { naira } from "@/lib/format";
import { errMsg } from "@/lib/errors";

export default function CheckoutPage() {
  const router = useRouter();
  const { state: savedState, setState: saveState, lines } = useStore();
  const { rows, subtotal, loading, hasIssue } = useCartLines();
  const createOrder = useMutation(api.orders.create);

  const [form, setForm] = useState({ name: "", email: "", phone: "", address: "", state: "", lga: "", notes: "" });
  const [coupon, setCoupon] = useState("");
  const [appliedCode, setAppliedCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // returning customers: fill in what they used last time (this browser only)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("ojb-customer-v1");
      if (!raw) return;
      const c = JSON.parse(raw) as Partial<Record<"name" | "email" | "phone" | "address" | "lga", unknown>>;
      const str = (v: unknown) => (typeof v === "string" ? v.slice(0, 200) : "");
      setForm((f) => ({ ...f, name: f.name || str(c.name), email: f.email || str(c.email), phone: f.phone || str(c.phone), address: f.address || str(c.address), lga: f.lga || str(c.lga) }));
    } catch {
      /* private mode or corrupted value: just start with an empty form */
    }
  }, []);

  useEffect(() => {
    if (savedState) setForm((f) => (f.state ? f : { ...f, state: savedState }));
  }, [savedState]);

  const couponRes = useQuery(api.coupons.validate, appliedCode ? { code: appliedCode, subtotal } : "skip");
  const discount = couponRes?.ok ? couponRes.discount : 0;
  const quote = useQuery(api.delivery.quote, form.state ? { state: form.state, subtotal: Math.max(0, subtotal - discount) } : "skip");
  const fee = quote?.fee ?? 0;
  const total = subtotal - discount + fee;

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (hasIssue) return setError("Please fix the cart items marked in red first.");
    if (!form.state) return setError("Please choose your delivery state.");
    setBusy(true);
    try {
      const order = await createOrder({
        items: lines.map((l) => ({ productId: l.productId, variantId: l.variantId, qty: l.qty })),
        name: form.name,
        email: form.email,
        phone: form.phone,
        address: form.address,
        state: form.state,
        lga: form.lga,
        notes: form.notes || undefined,
        couponCode: couponRes?.ok ? appliedCode : undefined,
      });
      saveState(form.state);
      try {
        window.localStorage.setItem("ojb-customer-v1", JSON.stringify({ name: form.name, email: form.email, phone: form.phone, address: form.address, lga: form.lga }));
      } catch {
        /* ignore */
      }
      await openPaystack({
        email: order.email,
        amountKobo: order.amountKobo,
        reference: order.reference,
        orderNumber: order.orderNumber,
        name: form.name,
        onSuccess: () => router.push(`/order/${order.orderNumber}`),
        onClose: () => setBusy(false),
      });
    } catch (err) {
      setBusy(false);
      setError(errMsg(err, err instanceof Error && err.message.startsWith("Could not load") ? err.message : "Something went wrong. Please try again."));
    }
  }

  if (loading) return <div className="container-x py-10"><div className="skeleton h-96" /></div>;
  if (rows.length === 0) {
    return (
      <div className="container-x py-12">
        <EmptyState title="Your cart is empty" text="Add something to your cart before checking out." action={{ href: "/shop", label: "Start shopping" }} />
      </div>
    );
  }

  return (
    <div className="container-x py-6 sm:py-10">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight sm:text-3xl">Checkout</h1>
      <form onSubmit={pay} className="grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-4 text-base font-semibold">Contact</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="name">Full name</label>
                <input id="name" className="input" required minLength={2} maxLength={80} autoComplete="name" value={form.name} onChange={set("name")} />
              </div>
              <div>
                <label className="label" htmlFor="phone">Phone number</label>
                <input id="phone" className="input" required type="tel" inputMode="tel" autoComplete="tel" placeholder="08012345678" value={form.phone} onChange={set("phone")} />
              </div>
              <div>
                <label className="label" htmlFor="email">Email</label>
                <input id="email" className="input" required type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set("email")} />
              </div>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="mb-4 text-base font-semibold">Delivery address</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="address">Street address</label>
                <input id="address" className="input" required minLength={6} maxLength={250} autoComplete="street-address" placeholder="House number, street, landmark" value={form.address} onChange={set("address")} />
              </div>
              <div>
                <label className="label" htmlFor="state">State</label>
                <select id="state" className="input" required value={form.state} onChange={set("state")}>
                  <option value="">Choose state…</option>
                  {NIGERIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="lga">LGA / Area</label>
                <input id="lga" className="input" required minLength={2} maxLength={60} placeholder="e.g. Aba South" value={form.lga} onChange={set("lga")} />
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="notes">Delivery note (optional)</label>
                <textarea id="notes" className="input" rows={2} maxLength={300} placeholder="Anything the rider should know?" value={form.notes} onChange={set("notes")} />
              </div>
            </div>
          </section>
        </div>

        <aside className="h-fit space-y-4 rounded-2xl bg-brand-50 p-5 lg:sticky lg:top-40">
          <h2 className="text-lg font-semibold">Order summary</h2>
          <ul className="max-h-64 space-y-3 overflow-y-auto pr-1">
            {rows.map((r) => (
              <li key={r.key} className="flex gap-3">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white">
                  <ProductImage src={r.product.image} alt="" icon={r.product.categoryIcon} sizes="56px" />
                  <span className="absolute right-0 top-0 rounded-bl-lg bg-ink px-1.5 text-[10px] font-semibold text-white">{r.qty}</span>
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="line-clamp-2 leading-snug">{r.product.name}</p>
                  {r.label && <p className="text-xs text-muted">{r.label}</p>}
                  {r.issue && <p className="text-xs font-medium text-sale">{r.issue}</p>}
                </div>
                <span className="text-sm font-semibold">{naira(r.price * r.qty)}</span>
              </li>
            ))}
          </ul>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input className="input pl-9 uppercase" placeholder="Coupon code" aria-label="Coupon code" maxLength={20} value={coupon} onChange={(e) => setCoupon(e.target.value)} />
            </div>
            <button type="button" className="btn-outline" onClick={() => setAppliedCode(coupon.trim().toUpperCase())}>Apply</button>
          </div>
          {appliedCode && couponRes && (
            <p role="status" className={`text-xs font-medium ${couponRes.ok ? "text-ok" : "text-sale"}`}>
              {couponRes.ok ? `${appliedCode}: you save ${naira(couponRes.discount)}` : couponRes.message}
            </p>
          )}

          <dl className="space-y-2 border-t border-brand-100 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{naira(subtotal)}</dd></div>
            {discount > 0 && <div className="flex justify-between text-ok"><dt>Discount</dt><dd>-{naira(discount)}</dd></div>}
            <div className="flex justify-between">
              <dt className="text-muted">Delivery{form.state ? ` (${form.state})` : ""}</dt>
              <dd>{!form.state ? "Choose state" : quote === undefined ? "…" : fee === 0 ? "Free" : naira(fee)}</dd>
            </div>
            <div className="flex justify-between border-t border-brand-100 pt-3 text-lg font-semibold"><dt>Total</dt><dd>{naira(total)}</dd></div>
          </dl>

          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-medium text-sale">{error}</p>}

          <button type="submit" disabled={busy || !form.state || quote === undefined} className="btn-primary w-full py-3.5 text-base">
            {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Processing…</> : <><Lock className="h-4 w-4" /> Pay {naira(total)}</>}
          </button>
          <p className="text-center text-xs text-muted">
            Secure payment by Paystack (card, bank transfer, USSD). By paying you agree to our <Link href="/terms" className="underline">Terms</Link>.
          </p>
        </aside>
      </form>
    </div>
  );
}

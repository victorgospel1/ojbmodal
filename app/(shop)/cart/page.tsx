"use client";

import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useSettings } from "@/components/Providers";
import { EmptyState, ProductImage } from "@/components/ui";
import { useStore } from "@/lib/store";
import { useCartLines } from "@/lib/useCartLines";
import { naira } from "@/lib/format";

export default function CartPage() {
  const { setQty, removeLine } = useStore();
  const { rows, subtotal, loading, hasIssue } = useCartLines();
  const s = useSettings();

  return (
    <div className="container-x py-6 sm:py-10">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight sm:text-3xl">Shopping cart</h1>
      {loading ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => <div key={i} className="skeleton h-28" />)}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState title="Your cart is empty" text="Browse our collection and add something you love." action={{ href: "/shop", label: "Start shopping" }} />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <ul className="divide-y divide-line rounded-3xl border border-line">
            {rows.map((r) => (
              <li key={r.key} className="flex gap-4 p-4">
                <Link href={`/product/${r.product.slug}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-tile sm:h-28 sm:w-28">
                  <ProductImage src={r.product.image} alt={r.product.name} icon={r.product.categoryIcon} sizes="112px" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link href={`/product/${r.product.slug}`} className="line-clamp-2 text-sm font-medium hover:text-brand sm:text-base">{r.product.name}</Link>
                  {r.label && <p className="text-xs text-muted">{r.label}</p>}
                  {r.issue && <p className="mt-1 text-xs font-medium text-sale">{r.issue}</p>}
                  <div className="mt-auto flex items-end justify-between pt-3">
                    <div className="flex items-center rounded-full border border-line">
                      <button type="button" aria-label="Decrease quantity" className="p-2" onClick={() => setQty(r.key, r.qty - 1)}><Minus className="h-4 w-4" /></button>
                      <span className="w-8 text-center text-sm font-semibold">{r.qty}</span>
                      <button type="button" aria-label="Increase quantity" className="p-2" onClick={() => setQty(r.key, r.qty + 1)}><Plus className="h-4 w-4" /></button>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{naira(r.price * r.qty)}</p>
                      {r.qty > 1 && <p className="text-xs text-muted">{naira(r.price)} each</p>}
                    </div>
                  </div>
                </div>
                <button type="button" aria-label={`Remove ${r.product.name}`} onClick={() => removeLine(r.key)} className="self-start p-1.5 text-muted hover:text-sale">
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>

          <aside className="h-fit space-y-4 rounded-3xl bg-brand-50 p-5 lg:sticky lg:top-28">
            <h2 className="text-lg font-semibold">Order summary</h2>
            <div className="flex justify-between text-sm"><span className="text-muted">Subtotal</span><span className="font-semibold">{naira(subtotal)}</span></div>
            {s.freeDeliveryThreshold > 0 && (
              <div>
                <div className="h-2 overflow-hidden rounded-full bg-white" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round((subtotal / s.freeDeliveryThreshold) * 100))} aria-label="Progress to free delivery">
                  <div className="h-full rounded-full bg-ink transition-all duration-700" style={{ width: `${Math.min(100, (subtotal / s.freeDeliveryThreshold) * 100)}%` }} />
                </div>
              </div>
            )}
            <p className="text-xs text-muted">
              Delivery fee and coupons are calculated at checkout.
              {s.freeDeliveryThreshold > 0 && subtotal < s.freeDeliveryThreshold && <> Add {naira(s.freeDeliveryThreshold - subtotal)} more for free delivery.</>}
              {s.freeDeliveryThreshold > 0 && subtotal >= s.freeDeliveryThreshold && <> You qualify for free delivery 🎉</>}
            </p>
            <Link href="/checkout" aria-disabled={hasIssue} className={`btn-primary w-full py-3.5 ${hasIssue ? "pointer-events-none opacity-50" : ""}`}>
              Proceed to checkout
            </Link>
            {hasIssue && <p className="text-xs font-medium text-sale">Fix the items marked above to continue.</p>}
            <Link href="/shop" className="block text-center text-sm font-medium text-brand hover:underline">Continue shopping</Link>
          </aside>
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { naira } from "@/lib/format";
import { ProductImage } from "./ui";
import { useCartLines } from "@/lib/useCartLines";

export default function CartDrawer() {
  const { drawerOpen, setDrawerOpen, setQty, removeLine } = useStore();
  const { rows, subtotal, loading, hasIssue } = useCartLines();

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [drawerOpen, setDrawerOpen]);

  if (!drawerOpen) return null;
  return (
    <div className="fixed inset-0 z-[60] no-print" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div className="absolute inset-0 bg-ink/50" onClick={() => setDrawerOpen(false)} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex h-16 items-center justify-between border-b border-line px-5">
          <h2 className="text-base font-semibold">Your cart</h2>
          <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close cart" className="rounded-full p-2 hover:bg-brand-50">
            <X className="h-5 w-5" />
          </button>
        </div>

        {loading ? (
          <div className="space-y-4 p-5">
            {[0, 1].map((i) => (
              <div key={i} className="flex gap-3">
                <div className="skeleton h-20 w-20" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-4 w-3/4" />
                  <div className="skeleton h-4 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand">
              <ShoppingBag className="h-7 w-7" />
            </div>
            <p className="font-semibold">Your cart is empty</p>
            <p className="text-sm text-muted">Find something you love and add it here.</p>
            <Link href="/shop" onClick={() => setDrawerOpen(false)} className="btn-primary mt-2">
              Start shopping
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {rows.map((r) => (
                <li key={r.key} className="flex gap-3 py-4">
                  <Link href={`/product/${r.product.slug}`} onClick={() => setDrawerOpen(false)} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-tile">
                    <ProductImage src={r.product.image} alt={r.product.name} icon={r.product.categoryIcon} sizes="80px" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-medium">{r.product.name}</p>
                    {r.label && <p className="text-xs text-muted">{r.label}</p>}
                    <p className="mt-0.5 text-sm font-semibold">{naira(r.price)}</p>
                    {r.issue && <p className="text-xs font-medium text-sale">{r.issue}</p>}
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-line">
                        <button type="button" aria-label="Decrease quantity" className="p-1.5" onClick={() => setQty(r.key, r.qty - 1)}>
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-sm font-semibold" aria-live="polite">
                          {r.qty}
                        </span>
                        <button type="button" aria-label="Increase quantity" className="p-1.5" onClick={() => setQty(r.key, r.qty + 1)}>
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button type="button" aria-label={`Remove ${r.product.name}`} onClick={() => removeLine(r.key)} className="p-1.5 text-muted hover:text-sale">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="space-y-3 border-t border-line p-5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Subtotal</span>
                <span className="text-lg font-semibold">{naira(subtotal)}</span>
              </div>
              <p className="text-xs text-muted">Delivery and coupons are applied at checkout.</p>
              <Link href={hasIssue ? "/cart" : "/checkout"} onClick={() => setDrawerOpen(false)} className="btn-primary w-full">
                {hasIssue ? "Review cart" : "Checkout"}
              </Link>
              <Link href="/cart" onClick={() => setDrawerOpen(false)} className="btn-outline w-full">
                View full cart
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}


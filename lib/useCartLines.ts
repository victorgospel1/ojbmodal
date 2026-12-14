"use client";

import { useEffect, useMemo } from "react";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { lineKey, useStore } from "./store";

type LiveProduct = FunctionReturnType<typeof api.products.byIds>[number];

export type CartRow = {
  key: string;
  productId: Id<"products">;
  variantId?: string;
  qty: number;
  product: LiveProduct;
  price: number;
  label?: string;
  available: number;
  issue?: string;
};

/** Joins the localStorage cart with LIVE product data (prices/stock always come from the server). */
export function useCartLines() {
  const { lines, ready, removeLine } = useStore();
  const ids = useMemo(() => [...new Set(lines.map((l) => l.productId))], [lines]);
  const live = useQuery(api.products.byIds, ready ? { ids } : "skip");
  const loading = !ready || (lines.length > 0 && live === undefined);

  const rows = useMemo<CartRow[]>(() => {
    if (!live) return [];
    const map = new Map(live.map((p) => [p._id as string, p]));
    const out: CartRow[] = [];
    for (const l of lines) {
      const product = map.get(l.productId);
      if (!product) continue;
      let price = product.price;
      let label: string | undefined;
      let available = product.stock;
      if (product.variants.length > 0) {
        const v = product.variants.find((x) => x.id === l.variantId);
        if (!v) continue;
        price = v.price ?? product.price;
        label = [v.color, v.size].filter(Boolean).join(" / ") || "Standard";
        available = v.stock;
      }
      let issue: string | undefined;
      if (available <= 0) issue = "Out of stock — remove to continue";
      else if (l.qty > available) issue = `Only ${available} left — reduce quantity`;
      out.push({ key: lineKey(l), productId: l.productId, variantId: l.variantId, qty: l.qty, product, price, label, available, issue });
    }
    return out;
  }, [live, lines]);

  // Drop cart lines whose product was deleted/unpublished.
  useEffect(() => {
    if (!live) return;
    const valid = new Set(rows.map((r) => r.key));
    for (const l of lines) if (!valid.has(lineKey(l))) removeLine(lineKey(l));
  }, [live, rows, lines, removeLine]);

  const subtotal = rows.reduce((s, r) => s + r.price * r.qty, 0);
  return { rows, subtotal, loading, hasIssue: rows.some((r) => r.issue) };
}

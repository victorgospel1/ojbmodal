"use client";

import { useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { EmptyState, ProductGrid, ProductGridSkeleton } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function WishlistPage() {
  const { wishlist, ready } = useStore();
  const ids = useMemo(() => wishlist as Id<"products">[], [wishlist]);
  const products = useQuery(api.products.byIds, ready && ids.length > 0 ? { ids } : "skip");

  return (
    <div className="container-x py-6 sm:py-10">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight sm:text-3xl">Your wishlist</h1>
      {!ready || (ids.length > 0 && products === undefined) ? (
        <ProductGridSkeleton n={5} />
      ) : ids.length === 0 || !products || products.length === 0 ? (
        <EmptyState title="Nothing saved yet" text="Tap the heart on any product to save it here for later." action={{ href: "/shop", label: "Browse products" }} />
      ) : (
        <ProductGrid products={products} />
      )}
      <p className="mt-6 text-xs text-muted">Your wishlist is saved on this device.</p>
    </div>
  );
}

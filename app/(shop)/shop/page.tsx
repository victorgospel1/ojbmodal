import type { Metadata } from "next";
import { preloadQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import ShopView, { type ShopArgs } from "./ShopView";

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const num = (v: string | undefined) => {
  if (!v) return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : undefined;
};

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams;
  const q = one(sp.q);
  return {
    title: q ? `Search: ${q}` : "Shop all accessories",
    description: "Browse fashion and jewellery accessories — necklaces, earrings, watches, bags and more. Fixed prices in Naira.",
    alternates: { canonical: "/shop" },
  };
}

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const sortRaw = one(sp.sort);
  const sort = (["new", "price_asc", "price_desc", "popular"] as const).find((s) => s === sortRaw);
  const args: ShopArgs = {
    q: one(sp.q)?.slice(0, 80) || undefined,
    category: one(sp.category) || undefined,
    sort,
    min: num(one(sp.min)),
    max: num(one(sp.max)),
    sale: one(sp.sale) === "1" || undefined,
    page: num(one(sp.page)) || 1,
  };
  const preloaded = await preloadQuery(api.products.list, {
    search: args.q,
    categorySlug: args.category,
    sort: args.sort,
    minPrice: args.min,
    maxPrice: args.max,
    onSale: args.sale,
    page: args.page,
  });
  return <ShopView preloaded={preloaded} args={args} />;
}

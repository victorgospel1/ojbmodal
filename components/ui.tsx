"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronRight, Heart, ImageIcon, ShoppingBag } from "lucide-react";
import type { FunctionReturnType } from "convex/server";
import type { api } from "@/convex/_generated/api";
import { CategoryIcon } from "@/lib/icons";
import { pastelFor } from "@/lib/pastel";
import { m, reveal, staggerItem, staggerProps } from "./motion";
import { discountPct, naira } from "@/lib/format";
import { useState } from "react";
import { useStore } from "@/lib/store";

export type CardProduct = FunctionReturnType<typeof api.products.list>["items"][number];
export type HomeBannerLite = FunctionReturnType<typeof api.home.get>["banners"][number];

export function ProductImage({
  src,
  alt,
  icon,
  sizes = "(max-width:640px) 50vw, (max-width:1024px) 33vw, 240px",
  priority,
  className = "",
}: {
  src?: string | null;
  alt: string;
  icon?: string | null;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  if (src) {
    return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={`object-cover ${className}`} />;
  }
  return (
    <div className={`absolute inset-0 flex items-center justify-center ${className}`} style={{ background: pastelFor(alt) }} role="img" aria-label={alt}>
      <CategoryIcon name={icon} className="h-1/3 w-1/3 text-ink/20" />
    </div>
  );
}

export function SectionHeader({ title, href, linkLabel = "View all", eyebrow }: { title: string; href?: string; linkLabel?: string; eyebrow?: string }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
      <div>
        {eyebrow && <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{eyebrow}</p>}
        <h2 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{title}</h2>
      </div>
      {href && (
        <Link href={href} className="flex shrink-0 items-center gap-1 rounded-full border border-line px-4 py-2 text-xs font-semibold text-ink transition hover:border-ink hover:bg-ink hover:text-white sm:text-sm">
          {linkLabel} <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}

/**
 * The one product card used everywhere (white version of the dark reference card):
 * rounded white card, soft grey photo panel with a dark heart button, name, category,
 * big price and a rounded square bag button.
 */
function ProductTile({ p, priority, i = 0, className = "" }: { p: CardProduct; priority?: boolean; i?: number; className?: string }) {
  const { wishlist, toggleWish, addToCart } = useStore();
  const wished = wishlist.includes(p._id);
  const pct = discountPct(p.price, p.compareAtPrice);
  const quick = p.inStock && !p.hasVariants;
  const btn = "flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-ink text-white transition active:scale-95 sm:h-[54px] sm:w-[54px] sm:rounded-[18px]";
  return (
    <div className={`animate-rise group flex h-full min-w-0 flex-col rounded-[24px] bg-white p-1.5 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.18)] ring-1 ring-black/[0.06] sm:rounded-[30px] sm:p-2 ${className}`} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
      <div className="relative aspect-[1/0.84] overflow-hidden rounded-[18px] bg-tile sm:rounded-[23px]">
        <Link href={`/product/${p.slug}`} aria-label={p.name} className="absolute inset-0">
          <ProductImage src={p.image} alt={p.name} icon={p.categoryIcon} priority={priority} className="transition duration-700 group-hover:scale-105" />
        </Link>
        {!p.inStock ? (
          <span className="absolute left-2 top-2 rounded-full bg-ink px-2.5 py-1 text-[10px] font-semibold text-white sm:left-3 sm:top-3 sm:text-xs">Sold out</span>
        ) : pct > 0 ? (
          <span className="absolute left-2 top-2 rounded-full bg-accent px-2.5 py-1 text-[10px] font-semibold text-white sm:left-3 sm:top-3 sm:text-xs">-{pct}%</span>
        ) : null}
        <button type="button" onClick={() => toggleWish(p._id)} aria-pressed={wished} aria-label={wished ? "Remove from wishlist" : "Add to wishlist"} className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-ink text-white transition active:scale-90 sm:right-3 sm:top-3 sm:h-9 sm:w-9">
          <Heart className={`h-4 w-4 sm:h-[18px] sm:w-[18px] ${wished ? "fill-accent text-accent" : ""}`} />
        </button>
      </div>
      <div className="px-2 pt-2.5 sm:px-3 sm:pt-3.5">
        <Link href={`/product/${p.slug}`} className="line-clamp-1 text-[14px] font-semibold leading-tight tracking-tight sm:text-lg">{p.name}</Link>
        <p className="mt-0.5 truncate text-xs text-muted sm:text-sm">{p.categoryName}</p>
      </div>
      <div className="mt-auto flex items-end justify-between gap-2 px-2 pb-1 pt-3 sm:px-3 sm:pb-1.5 sm:pt-4">
        <div className="min-w-0">
          <p className="truncate text-[17px] font-semibold leading-none tracking-tight sm:text-[26px]">{naira(p.price)}</p>
          <span className="mt-1 block h-3.5 truncate text-[11px] text-muted sm:h-4 sm:text-[13px]">{p.compareAtPrice && p.compareAtPrice > p.price ? <s>{naira(p.compareAtPrice)}</s> : null}</span>
        </div>
        {quick ? (
          <button type="button" onClick={() => addToCart({ productId: p._id, qty: 1 })} aria-label={`Add ${p.name} to cart`} className={btn}>
            <ShoppingBag className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.7} />
          </button>
        ) : p.inStock ? (
          <Link href={`/product/${p.slug}`} aria-label={`Choose options for ${p.name}`} className={btn}>
            <ArrowUpRight className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.7} />
          </Link>
        ) : (
          <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-tile text-muted sm:h-[54px] sm:w-[54px] sm:rounded-[18px]"><ShoppingBag className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.7} /></span>
        )}
      </div>
    </div>
  );
}

/** Every product card in the shop is the same card. These names are kept so pages don't need to change. */
export function ProductCard({ p, priority, className = "", i = 0 }: { p: CardProduct; priority?: boolean; className?: string; i?: number }) {
  return <ProductTile p={p} priority={priority} className={className} i={i} />;
}
export function PhoneCard({ p, priority }: { p: CardProduct; priority?: boolean }) {
  return <ProductTile p={p} priority={priority} />;
}
export function ShopCard({ p, priority, i = 0 }: { p: CardProduct; priority?: boolean; i?: number }) {
  return <ProductTile p={p} priority={priority} i={i} />;
}
export function FeatureCard({ p }: { p: CardProduct }) {
  return <ProductTile p={p} />;
}

export function ProductGrid({ products, className = "" }: { products: CardProduct[]; className?: string }) {
  return (
    <div className={`grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-6 md:grid-cols-4 ${className}`}>
      {products.map((p) => (
        <ProductCard key={p._id} p={p} />
      ))}
    </div>
  );
}

/** Homepage product section: swipeable rail on phones, tidy grid on larger screens, cards pop in one after another. */
export function ProductRow({ title, href, products, eyebrow }: { title: string; href?: string; products: CardProduct[]; eyebrow?: string }) {
  if (products.length === 0) return null;
  return (
    <m.section {...reveal} className="container-x mt-16 sm:mt-24">
      <SectionHeader title={title} href={href} eyebrow={eyebrow} />
      <m.div
        {...staggerProps}
        className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-x-4 sm:gap-y-6 sm:overflow-visible sm:px-0 md:grid-cols-4"
      >
        {products.slice(0, 8).map((p, i) => (
          <m.div key={p._id} variants={staggerItem} className="w-[46%] shrink-0 snap-start sm:w-auto">
            <ProductCard p={p} priority={i < 2} />
          </m.div>
        ))}
      </m.div>
    </m.section>
  );
}

export function ProductGridSkeleton({ n = 10 }: { n?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-4">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i}>
          <div className="skeleton aspect-square" />
          <div className="skeleton mt-3 h-4 w-4/5" />
          <div className="skeleton mt-2 h-4 w-1/3" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: { href: string; label: string } }) {
  return (
    <div className="flex flex-col items-center rounded-2xl bg-brand-50 px-6 py-14 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white text-brand">
        <ImageIcon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {action && (
        <Link href={action.href} className="btn-primary mt-5">
          {action.label}
        </Link>
      )}
    </div>
  );
}

/** Centered "Favorite picks" block: filter pills on top, neat 4-column grid, an Add to cart button on every card. */
export function PickGrid({ eyebrow, title, sub, products, href }: { eyebrow?: string; title: string; sub?: string; products: CardProduct[]; href?: string }) {
  const [cat, setCat] = useState("");
  if (products.length === 0) return null;
  const cats = Array.from(new Set(products.map((p) => p.categoryName).filter(Boolean)));
  const list = cat ? products.filter((p) => p.categoryName === cat) : products;
  return (
    <section className="container-x mt-16 sm:mt-24">
      <div className="mx-auto mb-7 max-w-xl text-center sm:mb-9">
        {eyebrow && <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{eyebrow}</p>}
        <h2 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{title}</h2>
        {sub && <p className="mt-2 text-sm text-muted">{sub}</p>}
      </div>
      {cats.length > 1 && (
        <div className="no-scrollbar -mx-4 mb-7 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:justify-center sm:px-0" role="tablist" aria-label="Filter by category">
          {["", ...cats].map((c) => (
            <button key={c || "all"} role="tab" aria-selected={cat === c} onClick={() => setCat(c)} className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition sm:text-sm ${cat === c ? "border-ink bg-ink text-white" : "border-line text-ink/70 hover:border-ink hover:text-ink"}`}>
              {c || "All products"}
            </button>
          ))}
        </div>
      )}
      <div key={cat} className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 md:grid-cols-4">
        {list.slice(0, 8).map((p, i) => (
          <ProductCard key={p._id} p={p} i={i} />
        ))}
      </div>
      {href && (
        <div className="mt-9 flex justify-center">
          <Link href={href} className="inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3 text-sm font-semibold text-white transition hover:bg-black">
            View all products <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </section>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronRight, Heart, ImageIcon, ShoppingCart } from "lucide-react";
import { useRouter } from "next/navigation";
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
 * The one product card used everywhere (copied from the reference): rounded white card, soft grey photo panel
 * with a heart, old price + orange price (category on the right), name, short description, dark "Buy now" button.
 */
function ProductTile({ p, priority, i = 0, className = "" }: { p: CardProduct; priority?: boolean; i?: number; className?: string }) {
  const { wishlist, toggleWish, addToCart } = useStore();
  const wished = wishlist.includes(p._id);
  const pct = discountPct(p.price, p.compareAtPrice);
  const quick = p.inStock && !p.hasVariants;
  const cartBtn = "absolute bottom-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-ink shadow-[0_1px_6px_rgba(0,0,0,0.25)] transition active:scale-95 sm:h-8 sm:w-8";
  // Compact marketplace tile: small square photo, round cart button on the photo, small text, price + discount + old price underneath.
  return (
    <div className={`animate-rise group flex h-full min-w-0 flex-col ${className}`} style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}>
      <div className="relative aspect-square overflow-hidden rounded-[3px] bg-[#f4f4f4]">
        <Link href={`/product/${p.slug}`} aria-label={p.name} className="absolute inset-0">
          <ProductImage src={p.image} alt={p.name} icon={p.categoryIcon} priority={priority} className="transition duration-700 group-hover:scale-105" />
        </Link>
        {!p.inStock && <span className="absolute left-1.5 top-1.5 rounded-full bg-ink px-2 py-0.5 text-[9px] font-semibold text-white sm:text-[10px]">Sold out</span>}
        <button type="button" onClick={() => toggleWish(p._id)} aria-pressed={wished} aria-label={wished ? "Remove from wishlist" : "Add to wishlist"} className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white/85 text-ink">
          <Heart className={`h-3 w-3 ${wished ? "fill-accent text-accent" : ""}`} />
        </button>
        {quick ? (
          <button type="button" onClick={() => addToCart({ productId: p._id, qty: 1 }, true)} aria-label={`Add ${p.name} to cart`} className={cartBtn}><ShoppingCart className="h-3.5 w-3.5 sm:h-4 sm:w-4" /></button>
        ) : p.inStock ? (
          <Link href={`/product/${p.slug}`} aria-label={`Choose options for ${p.name}`} className={cartBtn}><ShoppingCart className="h-3.5 w-3.5 sm:h-4 sm:w-4" /></Link>
        ) : null}
      </div>
      <Link href={`/product/${p.slug}`} className="mt-1.5 line-clamp-1 text-[11.5px] leading-tight text-[#333] sm:text-[13px]">{p.name}</Link>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-1 gap-y-0.5">
        <b className="text-[13px] font-bold leading-none text-accent sm:text-[16px]">{naira(p.price)}</b>
        {pct > 0 && <span className="rounded-[3px] border border-accent px-[3px] text-[9px] font-medium leading-[14px] text-accent sm:text-[10px]">-{pct}%</span>}
        {pct > 0 && <s className="text-[10px] text-[#999] sm:text-xs">{naira(p.compareAtPrice!)}</s>}
      </div>
      <p className="mt-0.5 hidden line-clamp-1 text-[11px] text-[#999] sm:block">{p.categoryName}</p>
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
    <div className={`grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-4 sm:gap-x-3 sm:gap-y-5 md:grid-cols-5 lg:grid-cols-6 ${className}`}>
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
        className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-x-3 sm:gap-y-5 sm:overflow-visible sm:px-0 md:grid-cols-5 lg:grid-cols-6"
      >
        {products.slice(0, 12).map((p, i) => (
          <m.div key={p._id} variants={staggerItem} className="w-[31%] shrink-0 snap-start sm:w-auto">
            <ProductCard p={p} priority={i < 2} />
          </m.div>
        ))}
      </m.div>
    </m.section>
  );
}

export function ProductGridSkeleton({ n = 10 }: { n?: number }) {
  return (
    <div className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-4 sm:gap-x-3 md:grid-cols-5 lg:grid-cols-6">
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
      <div key={cat} className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-4 sm:gap-x-3 md:grid-cols-5 lg:grid-cols-6">
        {list.slice(0, 12).map((p, i) => (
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

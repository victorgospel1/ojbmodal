"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, ChevronRight, Heart, ImageIcon, Package, ShoppingBag, Tag } from "lucide-react";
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

/** The one product card used everywhere: white card, big photo (rounder at the bottom), name, category, price and stock, black Add to cart button and a heart. */
function BigCard({ p, priority, className = "", i = 0 }: { p: CardProduct; priority?: boolean; className?: string; i?: number }) {
  const { wishlist, toggleWish, addToCart } = useStore();
  const wished = wishlist.includes(p._id);
  const pct = discountPct(p.price, p.compareAtPrice);
  const quick = !p.hasVariants && p.inStock;
  const left = !p.inStock ? "Out of stock" : p.stock <= 20 ? `${p.stock} left` : "In stock";
  return (
    <m.div
      whileHover={{ y: -6 }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      className={`animate-rise group flex min-w-0 flex-col rounded-[28px] bg-white p-2 pb-3 shadow-[0_18px_40px_rgba(0,0,0,0.08)] ring-[3px] ring-white sm:rounded-[26px] sm:p-2 sm:pb-3 ${className}`}
      style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
    >
      <Link href={`/product/${p.slug}`} aria-label={p.name} className="relative block aspect-[1/1.02] overflow-hidden rounded-t-[20px] rounded-b-[30px] bg-tile sm:rounded-t-[18px] sm:rounded-b-[24px]">
        <ProductImage src={p.image} alt={p.name} icon={p.categoryIcon} priority={priority} className="transition duration-700 group-hover:scale-105" />
        {pct > 0 && <span className="absolute left-2.5 top-2.5 rounded-full bg-ink/80 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur sm:left-2.5 sm:top-2.5 sm:text-[10px]">{pct}% off</span>}
      </Link>
      <div className="flex flex-1 flex-col px-2 sm:px-2">
        <Link href={`/product/${p.slug}`} className="mt-3 line-clamp-2 min-h-[2.2em] text-[1.02rem] font-semibold leading-[1.1] tracking-tight hover:underline sm:mt-3 sm:text-[0.95rem]">
          {p.name}
        </Link>
        <p className="mt-1.5 truncate text-[13px] text-muted/80 sm:text-xs">{p.categoryName}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-ink/80 sm:text-xs">
          <span className="flex items-center gap-1.5">
            <Tag className="h-3.5 w-3.5 shrink-0" />
            <b className="font-semibold text-ink">{naira(p.price)}</b>
            {p.compareAtPrice && <s className="text-[11px] text-muted">{naira(p.compareAtPrice)}</s>}
          </span>
          <span className="flex items-center gap-1.5">
            <Package className="h-3.5 w-3.5 shrink-0" />
            <b className="font-semibold text-ink">{left}</b>
          </span>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 px-0.5 sm:mt-3 sm:gap-2 sm:px-0.5">
        {!p.inStock ? (
          <span className="flex h-11 flex-1 items-center justify-center rounded-full bg-tile text-xs font-semibold text-muted sm:h-10 sm:text-xs">Out of stock</span>
        ) : quick ? (
          <button type="button" onClick={() => addToCart({ productId: p._id, qty: 1 })} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#2d2d2d] to-[#0d0d0d] text-[13px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_4px_10px_rgba(0,0,0,0.2)] transition active:scale-[0.97] sm:h-10 sm:text-[13px]">
            Add to cart
          </button>
        ) : (
          <Link href={`/product/${p.slug}`} className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-b from-[#2d2d2d] to-[#0d0d0d] text-[13px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] sm:h-10 sm:text-[13px]">
            Choose options <ArrowUpRight className="h-4 w-4" />
          </Link>
        )}
        <button type="button" onClick={() => toggleWish(p._id)} aria-label={wished ? "Remove from wishlist" : "Add to wishlist"} aria-pressed={wished} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-white transition hover:scale-105 sm:h-10 sm:w-10">
          <Heart className={`h-[18px] w-[18px] text-sale sm:h-4 sm:w-4 ${wished ? "fill-sale" : ""}`} />
        </button>
      </div>
    </m.div>
  );
}

/** Flat shop-page card: grey photo tile with a category chip, name + price row, Add to cart and Buy now. */
export function ShopCard({ p, priority, i = 0 }: { p: CardProduct; priority?: boolean; i?: number }) {
  const { addToCart } = useStore();
  const router = useRouter();
  const quick = !p.hasVariants && p.inStock;
  const pct = discountPct(p.price, p.compareAtPrice);
  return (
    <div className="animate-rise group flex h-full min-w-0 flex-col" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
      <Link href={`/product/${p.slug}`} aria-label={p.name} className="relative block aspect-[1/0.92] overflow-hidden rounded-2xl bg-tile">
        <ProductImage src={p.image} alt={p.name} icon={p.categoryIcon} priority={priority} className="transition duration-700 group-hover:scale-105" />
        <span className="absolute right-2.5 top-2.5 max-w-[70%] truncate rounded-md bg-white px-2.5 py-1 text-[11px] font-medium shadow-sm">{p.categoryName}</span>
        {pct > 0 && <span className="absolute left-2.5 top-2.5 rounded-md bg-ink px-2 py-1 text-[11px] font-semibold text-white">-{pct}%</span>}
      </Link>
      <div className="mt-3 flex items-start justify-between gap-3">
        <Link href={`/product/${p.slug}`} className="line-clamp-1 min-w-0 text-[13px] font-medium leading-tight hover:underline sm:text-sm">{p.name}</Link>
        <p className="shrink-0 text-[13px] font-semibold leading-tight sm:text-[15px]">{naira(p.price)}</p>
      </div>
      <div className="mb-3 mt-1.5 flex h-4 items-center justify-between gap-2 text-[11px] text-muted">
        <span className="truncate">{!p.inStock ? "Out of stock" : typeof p.stock === "number" && p.stock <= 20 ? `${p.stock} left` : "In stock"}</span>
        {p.compareAtPrice && <s className="shrink-0">{naira(p.compareAtPrice)}</s>}
      </div>
      <div className="mt-auto grid grid-cols-2 gap-2">
        {!p.inStock ? (
          <span className="col-span-2 flex h-10 items-center justify-center rounded-full bg-tile text-xs font-semibold text-muted">Out of stock</span>
        ) : quick ? (
          <>
            <button type="button" onClick={() => addToCart({ productId: p._id, qty: 1 })} className="h-9 rounded-full border border-line bg-white text-[11px] font-semibold shadow-sm transition hover:border-ink active:scale-[0.97] ">Add to cart</button>
            <button type="button" onClick={() => { addToCart({ productId: p._id, qty: 1 }, false); router.push("/checkout"); }} className="h-9 rounded-full bg-gradient-to-b from-[#2d2d2d] to-[#0d0d0d] text-[11px] font-semibold text-white transition active:scale-[0.97]">Buy now</button>
          </>
        ) : (
          <Link href={`/product/${p.slug}`} className="col-span-2 flex h-10 items-center justify-center rounded-full bg-gradient-to-b from-[#2d2d2d] to-[#0d0d0d] text-xs font-semibold text-white sm:text-[13px]">Choose options</Link>
        )}
      </div>
    </div>
  );
}

/** Full-bleed photo card: tall photo inside a white ring, frosted blur at the bottom, name / category / price / stock over it, glass heart top-right, white pill button. */
export function FeatureCard({ p }: { p: CardProduct }) {
  const { wishlist, toggleWish, addToCart } = useStore();
  const wished = wishlist.includes(p._id);
  const quick = p.inStock && !p.hasVariants;
  const left = !p.inStock ? "Out of stock" : typeof p.stock === "number" && p.stock <= 20 ? `${p.stock} left` : "In stock";
  const pill = "mt-3.5 flex h-12 w-full items-center justify-center rounded-full bg-gradient-to-b from-white to-[#e9e9e9] text-[15px] font-medium text-ink shadow-[inset_0_-3px_8px_rgba(0,0,0,0.1),0_6px_18px_rgba(0,0,0,0.25)] transition active:scale-[0.98]";
  return (
    <div className="rounded-[40px] bg-white p-[7px] shadow-[0_22px_50px_rgba(0,0,0,0.14)] sm:rounded-[44px]">
      <div className="relative aspect-[1/1.5] overflow-hidden rounded-[34px] bg-tile sm:rounded-[38px]">
        <Link href={`/product/${p.slug}`} aria-label={p.name} className="absolute inset-0"><ProductImage src={p.image} alt={p.name} icon={p.categoryIcon} sizes="(max-width:640px) 76vw, 25vw" /></Link>
        {/* frosted blur + tint, strongest at the bottom */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%] bg-gradient-to-t from-black/70 via-black/35 to-transparent backdrop-blur-[14px] [mask-image:linear-gradient(to_top,#000_55%,transparent)]" />
        <button type="button" onClick={() => toggleWish(p._id)} aria-pressed={wished} aria-label={wished ? "Remove from wishlist" : "Add to wishlist"} className="absolute right-4 top-4 flex h-12 w-12 items-center justify-center rounded-full bg-white/20 text-white ring-1 ring-white/40 backdrop-blur-md transition active:scale-95">
          <Heart className={`h-[22px] w-[22px] ${wished ? "fill-white" : ""}`} strokeWidth={1.5} />
        </button>
        <div className="absolute inset-x-0 bottom-0 p-4 text-white">
          <Link href={`/product/${p.slug}`} className="line-clamp-2 text-[26px] font-medium leading-[1.04] tracking-tight">{p.name}</Link>
          <p className="mt-1 text-base text-white/55">{p.categoryName}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-[15px]">
            <span className="flex items-center gap-2"><Tag className="h-[18px] w-[18px] text-white/70" strokeWidth={1.5} /><span className="text-white/90">from <b className="font-semibold text-white">{naira(p.price)}</b></span></span>
            <span className="flex items-center gap-2"><Package className="h-[18px] w-[18px] text-white/70" strokeWidth={1.5} /><b className="font-semibold">{left}</b></span>
          </div>
          {quick ? (
            <button type="button" onClick={() => addToCart({ productId: p._id, qty: 1 })} className={pill}>Add to cart</button>
          ) : (
            <Link href={`/product/${p.slug}`} className={pill}>{p.inStock ? "Choose options" : "View"}</Link>
          )}
        </div>
      </div>
    </div>
  );
}

/** Used everywhere: the small neat card on phones, the big white card from tablet up. */
export function ProductCard({ p, priority, className = "", i = 0 }: { p: CardProduct; priority?: boolean; className?: string; i?: number }) {
  return (
    <>
      <div className={`h-full sm:hidden ${className}`}><PhoneCard p={p} priority={priority} /></div>
      <div className="hidden h-full sm:block"><BigCard p={p} priority={priority} className={className} i={i} /></div>
    </>
  );
}

/** Phone shop card (app style): small, neat. Grey photo tile with a heart, name, bold price, discount chip + old price, stock, round orange bag button. */
export function PhoneCard({ p, priority }: { p: CardProduct; priority?: boolean }) {
  const { wishlist, toggleWish, addToCart } = useStore();
  const wished = wishlist.includes(p._id);
  const pct = discountPct(p.price, p.compareAtPrice);
  const quick = p.inStock && !p.hasVariants;
  return (
    <div className="flex h-full min-w-0 flex-col rounded-xl border border-line/70 bg-white p-1 shadow-[0_1px_6px_rgba(0,0,0,0.05)]">
      <div className="relative aspect-[1/0.8] overflow-hidden rounded-lg bg-tile">
        <Link href={`/product/${p.slug}`} aria-label={p.name} className="absolute inset-0"><ProductImage src={p.image} alt={p.name} icon={p.categoryIcon} priority={priority} /></Link>
        {!p.inStock && <span className="absolute left-1.5 top-1.5 rounded bg-ink px-1.5 py-0.5 text-[9px] font-semibold text-white">Sold out</span>}
        <button type="button" onClick={() => toggleWish(p._id)} aria-pressed={wished} aria-label={wished ? "Remove from wishlist" : "Add to wishlist"} className="absolute bottom-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-white shadow">
          <Heart className={`h-3.5 w-3.5 ${wished ? "fill-accent text-accent" : "text-ink/50"}`} />
        </button>
      </div>
      <div className="flex flex-1 flex-col px-1.5 pb-1 pt-2">
        <Link href={`/product/${p.slug}`} className="line-clamp-2 min-h-[2.3em] text-xs font-semibold leading-snug">{p.name}</Link>
        <div className="mt-1 flex items-end justify-between gap-1">
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-tight">{naira(p.price)}</p>
            <div className="mt-0.5 flex h-4 items-center gap-1 text-[10px]">
              {pct > 0 ? <><span className="rounded bg-accent/10 px-1 py-px font-semibold text-accent">{pct}%</span><s className="truncate text-muted">{naira(p.compareAtPrice!)}</s></> : <span className="text-muted">{!p.inStock ? "Out of stock" : typeof p.stock === "number" && p.stock <= 20 ? `${p.stock} left` : "In stock"}</span>}
            </div>
          </div>
          {quick ? (
            <button type="button" onClick={() => addToCart({ productId: p._id, qty: 1 })} aria-label={`Add ${p.name} to cart`} className="mb-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-white active:scale-90"><ShoppingBag className="h-4 w-4" /></button>
          ) : p.inStock ? (
            <Link href={`/product/${p.slug}`} aria-label="Choose options" className="mb-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-white"><ArrowUpRight className="h-4 w-4" /></Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function ProductGrid({ products, className = "" }: { products: CardProduct[]; className?: string }) {
  return (
    <div className={`grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-6 md:grid-cols-4 lg:grid-cols-5 ${className}`}>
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
        className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-x-4 sm:gap-y-6 sm:overflow-visible sm:px-0 md:grid-cols-4 lg:grid-cols-5"
      >
        {products.slice(0, 10).map((p, i) => (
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
    <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-5">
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
      <div key={cat} className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 md:grid-cols-4 lg:grid-cols-5">
        {list.slice(0, 10).map((p, i) => (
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

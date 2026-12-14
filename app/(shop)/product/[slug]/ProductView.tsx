"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePreloadedQuery, type Preloaded } from "convex/react";
import { BadgeCheck, Check, Heart, MessageCircle, Minus, Plus, ShieldCheck, ShoppingCart, Truck } from "lucide-react";
import type { api } from "@/convex/_generated/api";
import { ProductImage, ProductRow } from "@/components/ui";
import { useSettings } from "@/components/Providers";
import { useStore } from "@/lib/store";
import { discountPct, naira, waLink } from "@/lib/format";

export default function ProductView({ preloaded }: { preloaded: Preloaded<typeof api.products.bySlug> }) {
  const p = usePreloadedQuery(preloaded);
  const settings = useSettings();
  const router = useRouter();
  const { addToCart, wishlist, toggleWish } = useStore();
  const [active, setActive] = useState(0);
  const [color, setColor] = useState<string | undefined>();
  const [size, setSize] = useState<string | undefined>();
  const [qty, setQty] = useState(1);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);

  const variants = useMemo(() => p?.variants ?? [], [p]);
  const colors = useMemo(() => [...new Set(variants.map((v) => v.color).filter(Boolean))] as string[], [variants]);
  const sizes = useMemo(() => [...new Set(variants.map((v) => v.size).filter(Boolean))] as string[], [variants]);

  if (!p) {
    return (
      <div className="container-x py-20 text-center">
        <h1 className="text-xl font-semibold">This product is no longer available</h1>
        <Link href="/shop" className="btn-primary mt-5">Back to shop</Link>
      </div>
    );
  }

  const needColor = colors.length > 0;
  const needSize = sizes.length > 0;
  const selected = variants.find((v) => (!needColor || v.color === color) && (!needSize || v.size === size));
  const variantComplete = variants.length === 0 || (selected && (!needColor || color) && (!needSize || size));
  const price = selected?.price ?? p.price;
  const available = variants.length > 0 ? (selected ? selected.stock : 0) : p.stock;
  const pct = discountPct(price, p.compareAtPrice);
  const wished = wishlist.includes(p._id);

  const optionStock = (c?: string, s?: string) =>
    variants.filter((v) => (!c || v.color === c) && (!s || v.size === s)).reduce((sum, v) => sum + v.stock, 0);

  function validate() {
    if (variants.length > 0 && !variantComplete) {
      setError(`Please choose ${[needColor && !color ? "a colour" : "", needSize && !size ? "a size" : ""].filter(Boolean).join(" and ")}.`);
      return false;
    }
    if (available < 1) {
      setError("Sorry, this option is out of stock.");
      return false;
    }
    setError("");
    return true;
  }

  function add(go: boolean) {
    if (!p || !validate()) return;
    addToCart({ productId: p._id, variantId: selected?.id, qty: Math.min(qty, available) }, !go);
    if (go) router.push("/checkout");
    else {
      setAdded(true);
      setTimeout(() => setAdded(false), 1800);
    }
  }

  const label = [color, size].filter(Boolean).join(" / ");
  const waText = `Hello ${settings.storeName}, I'm interested in "${p.name}"${label ? ` (${label})` : ""} — ${naira(price)}. ${(process.env.NEXT_PUBLIC_SITE_URL ?? "")}/product/${p.slug}`;

  const total = price * qty;
  const share = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) await navigator.share({ title: p.name, url });
      else await navigator.clipboard.writeText(url);
    } catch {}
  };
  const nImg = Math.max(1, p.images.length);
  let swipeX: number | null = null;
  const chip = (on: boolean, out: boolean) => `flex h-10 min-w-10 items-center justify-center rounded-xl px-3.5 text-[13px] transition disabled:opacity-35 ${on ? "border-[1.5px] border-ink bg-white" : "border-[1.5px] border-transparent bg-white shadow-[0_1px_6px_rgba(0,0,0,0.14)]"} ${out ? "line-through" : ""}`;
  // Phone layout copied from the reference: logo + menu dots, big floating photo, dots, white sheet with name, heart, text, price and outlined Add to cart.
  const mobile = (
    <div className="lg:hidden">
      <div
        className="relative h-[52vh] min-h-[340px] max-h-[520px] bg-white"
        onTouchStart={(e) => { swipeX = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (swipeX == null || nImg < 2) return;
          const dx = e.changedTouches[0].clientX - swipeX;
          swipeX = null;
          if (Math.abs(dx) > 40) setActive((i) => (i + (dx < 0 ? 1 : -1) + nImg) % nImg);
        }}
      >
        <button type="button" onClick={share} aria-label="Share" className="absolute right-6 top-6 z-10 grid h-8 w-8 grid-cols-2 place-content-center gap-1">
          {[0, 1, 2, 3].map((k) => <span key={k} className="h-2 w-2 rounded-full bg-[#9a9a9a]" />)}
        </button>
        <div className="absolute inset-x-8 bottom-12 top-16">
          {p.images[active] ? <Image src={p.images[active]} alt={p.name} fill sizes="100vw" priority className="object-contain" /> : <ProductImage src={null} alt={p.name} icon={null} />}
        </div>
        {nImg > 1 && (
          <div className="absolute inset-x-0 bottom-5 flex items-center justify-center gap-8">
            {p.images.map((src, i) => (
              <button key={src} type="button" onClick={() => setActive(i)} aria-label={`Show image ${i + 1}`} aria-current={i === active} className="flex h-4 w-4 items-center justify-center">
                <span className={`block rounded-full transition-all ${i === active ? "h-4 w-4 border-[3px] border-[#ddd] bg-[#b5b5b5]" : "h-[7px] w-[7px] bg-[#cfcfcf]"}`} />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* white sheet overlapping the photo */}
      <div className="relative -mt-6 rounded-[40px] bg-white px-7 pb-10 pt-8 shadow-[0_-18px_40px_-10px_rgba(0,0,0,0.12)]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[28px] font-bold leading-[1.1] tracking-tight text-ink">{p.name}</h1>
            {p.category && <p className="mt-1 text-[17px] italic text-[#777]">{p.category.name}</p>}
          </div>
          <button type="button" onClick={() => toggleWish(p._id)} aria-pressed={wished} aria-label={wished ? "Remove from wishlist" : "Add to wishlist"} className="mt-1 shrink-0">
            <Heart className={`h-8 w-8 ${wished ? "fill-[#e5484d] text-[#e5484d]" : "text-[#e5484d]"}`} strokeWidth={wished ? 0 : 1.8} />
          </button>
        </div>

        {p.description && <p className="mt-5 line-clamp-5 whitespace-pre-line text-[14px] leading-relaxed text-[#777]">{p.description}</p>}

        {needColor && (
          <div className="mt-5">
            <p className="text-sm font-medium text-ink">Select colour{color ? `: ${color}` : ""}</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {colors.map((c) => { const out = optionStock(c, size) < 1; return <button key={c} type="button" disabled={out} onClick={() => { setColor(c); setError(""); }} aria-pressed={color === c} className={chip(color === c, out)}>{c}</button>; })}
            </div>
          </div>
        )}
        {needSize && (
          <div className="mt-5">
            <p className="text-sm font-medium text-ink">Select size{size ? `: ${size}` : ""}</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {sizes.map((sz) => { const out = optionStock(color, sz) < 1; return <button key={sz} type="button" disabled={out} onClick={() => { setSize(sz); setError(""); }} aria-pressed={size === sz} className={chip(size === sz, out)}>{sz}</button>; })}
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between">
          <span className="text-sm font-medium text-ink">Quantity</span>
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Decrease quantity" className="flex h-9 w-9 items-center justify-center rounded-full shadow-[0_1px_6px_rgba(0,0,0,0.18)]" onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus className="h-4 w-4" /></button>
            <span className="w-6 text-center text-base font-semibold" aria-live="polite">{qty}</span>
            <button type="button" aria-label="Increase quantity" className="flex h-9 w-9 items-center justify-center rounded-full shadow-[0_1px_6px_rgba(0,0,0,0.18)]" onClick={() => setQty((q) => Math.min(Math.max(1, available || 20), 20, q + 1))}><Plus className="h-4 w-4" /></button>
          </div>
        </div>

        {error && <p role="alert" className="mt-3 text-sm font-medium text-sale">{error}</p>}
        {available > 0 && available <= 5 && <p className="mt-3 text-xs text-[#777]">Only {available} left</p>}

        <div className="mt-7 flex items-center justify-between gap-4">
          <div>
            {p.compareAtPrice && p.compareAtPrice > price && <p className="text-xs text-[#999] line-through">{naira(p.compareAtPrice * qty)}</p>}
            <p className="text-[26px] font-bold leading-tight tracking-tight text-ink">{naira(total)}</p>
          </div>
          <button type="button" onClick={() => add(false)} disabled={variants.length === 0 && available < 1} className="flex h-[50px] items-center rounded-full border-2 border-ink px-7 text-base font-bold text-ink transition active:bg-ink active:text-white disabled:opacity-40">
            {added ? <><Check className="mr-1.5 h-5 w-5" /> Added</> : available < 1 && variants.length === 0 ? "Out of stock" : "Add to cart"}
          </button>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <button type="button" onClick={() => add(true)} disabled={variants.length === 0 && available < 1} className="h-11 rounded-full bg-ink text-sm font-semibold text-white disabled:opacity-40">Buy now</button>
          <a href={waLink(settings.whatsapp, waText)} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center justify-center gap-2 rounded-full border border-[#25D366] bg-[#25D366]/10 text-sm font-semibold text-[#128C7E]"><MessageCircle className="h-4 w-4" /> WhatsApp</a>
        </div>
      </div>
    </div>
  );

  return (
    <>
    {mobile}
    <div className="container-x hidden py-8 lg:block">
      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-muted">
        <Link href="/" className="hover:text-brand">Home</Link> /{" "}
        {p.category && (
          <>
            <Link href={`/shop?category=${p.category.slug}`} className="hover:text-brand">{p.category.name}</Link> /{" "}
          </>
        )}
        <span className="text-ink">{p.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        {/* gallery */}
        <div className="min-w-0">
          <div className="relative aspect-square overflow-hidden rounded-3xl bg-tile">
            <ProductImage src={p.images[active]} alt={p.name} sizes="(max-width:1024px) 100vw, 600px" priority />
            {pct > 0 && <span className="absolute left-3 top-3 rounded-full bg-sale px-2.5 py-1 text-xs font-semibold text-white">-{pct}%</span>}
          </div>
          {p.images.length > 1 && (
            <ul className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
              {p.images.map((src, i) => (
                <li key={src}>
                  <button type="button" onClick={() => setActive(i)} aria-label={`Show image ${i + 1}`} aria-current={i === active} className={`relative block h-16 w-16 overflow-hidden rounded-xl bg-tile ring-2 sm:h-20 sm:w-20 ${i === active ? "ring-brand" : "ring-transparent hover:ring-line"}`}>
                    <Image src={src} alt="" fill sizes="80px" className="object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* details */}
        <div className="min-w-0">
          {p.category && <p className="text-xs font-semibold uppercase tracking-wide text-brand">{p.category.name}</p>}
          <h1 className="mt-1 text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">{p.name}</h1>

          <div className="mt-3 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-semibold">{naira(price)}</span>
            {p.compareAtPrice && <span className="text-base text-muted line-through">{naira(p.compareAtPrice)}</span>}
            {pct > 0 && <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-sale">Save {pct}%</span>}
          </div>

          <p className={`mt-2 flex items-center gap-1.5 text-sm font-medium ${available > 0 ? "text-ok" : "text-sale"}`}>
            {variants.length > 0 && !selected && (needColor || needSize) ? (
              <span className="text-muted">Choose options to see availability</span>
            ) : available > 0 ? (
              <>
                <Check className="h-4 w-4" /> In stock{available <= 5 ? ` — only ${available} left` : ""}
              </>
            ) : (
              "Out of stock"
            )}
          </p>

          {needColor && (
            <fieldset className="mt-6">
              <legend className="label">Colour{color ? `: ${color}` : ""}</legend>
              <div className="flex flex-wrap gap-2">
                {colors.map((c) => {
                  const out = optionStock(c, size) < 1;
                  return (
                    <button key={c} type="button" disabled={out} onClick={() => { setColor(c); setError(""); }} aria-pressed={color === c} className={`rounded-full border px-4 py-2 text-sm font-medium transition ${color === c ? "border-brand bg-brand text-white" : "border-line hover:border-brand"} ${out ? "cursor-not-allowed line-through opacity-40" : ""}`}>
                      {c}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}
          {needSize && (
            <fieldset className="mt-5">
              <legend className="label">Size{size ? `: ${size}` : ""}</legend>
              <div className="flex flex-wrap gap-2">
                {sizes.map((s) => {
                  const out = optionStock(color, s) < 1;
                  return (
                    <button key={s} type="button" disabled={out} onClick={() => { setSize(s); setError(""); }} aria-pressed={size === s} className={`min-w-12 rounded-full border px-4 py-2 text-sm font-medium transition ${size === s ? "border-brand bg-brand text-white" : "border-line hover:border-brand"} ${out ? "cursor-not-allowed line-through opacity-40" : ""}`}>
                      {s}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          <div className="mt-6 flex items-center gap-4">
            <div>
              <span className="label">Quantity</span>
              <div className="flex items-center rounded-full border border-line">
                <button type="button" aria-label="Decrease quantity" className="p-3" onClick={() => setQty((q) => Math.max(1, q - 1))}>
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center font-semibold" aria-live="polite">{qty}</span>
                <button type="button" aria-label="Increase quantity" className="p-3" onClick={() => setQty((q) => Math.min(Math.max(1, available || 20), 20, q + 1))}>
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {error && <p role="alert" className="mt-3 text-sm font-medium text-sale">{error}</p>}

          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={() => add(false)} className="btn-primary flex-1 py-3.5 sm:flex-none sm:px-8" disabled={variants.length === 0 && available < 1}>
              {added ? <><Check className="h-4 w-4" /> Added</> : <><ShoppingCart className="h-4 w-4" /> Add to cart</>}
            </button>
            <button type="button" onClick={() => add(true)} className="btn-outline flex-1 py-3.5 sm:flex-none sm:px-8" disabled={variants.length === 0 && available < 1}>
              Buy now
            </button>
            <button type="button" onClick={() => toggleWish(p._id)} aria-pressed={wished} aria-label={wished ? "Remove from wishlist" : "Add to wishlist"} className="flex h-[50px] w-[50px] items-center justify-center rounded-full border border-line hover:border-sale">
              <Heart className={`h-5 w-5 ${wished ? "fill-sale text-sale" : ""}`} />
            </button>
          </div>

          <a
            href={waLink(settings.whatsapp, waText)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex items-center justify-center gap-2 rounded-full border border-[#25D366] bg-[#25D366]/10 py-3 text-sm font-semibold text-[#128C7E] transition hover:bg-[#25D366]/20"
          >
            <MessageCircle className="h-5 w-5" /> Order / Ask about this product on WhatsApp
          </a>

          <div className="mt-6 flex items-start gap-3 rounded-2xl bg-brand-50 p-4 text-sm">
            <Truck className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
            <p>
              Delivery across Nigeria.{" "}
              {settings.freeDeliveryThreshold > 0 && <>Free delivery on orders above <strong>{naira(settings.freeDeliveryThreshold)}</strong>. </>}
              <Link href="/shipping-returns" className="font-medium text-brand underline">Shipping &amp; returns</Link>
            </p>
          </div>

          <ul className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px] font-medium text-muted">
            {[[ShieldCheck, "Secure Paystack payment"], [Truck, "Delivery across Nigeria"], [BadgeCheck, "Fixed, honest prices"]].map(([Icon, t]) => {
              const I = Icon as typeof Truck;
              return (
                <li key={t as string} className="flex flex-col items-center gap-1.5 rounded-2xl border border-line p-3">
                  <I className="h-5 w-5 text-ink" />
                  {t as string}
                </li>
              );
            })}
          </ul>

          <section className="mt-8">
            <h2 className="mb-2 text-base font-semibold">Description</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-muted">{p.description}</p>
          </section>
        </div>
      </div>

    </div>
    {p.related.length > 0 && (
      <div className="lg:-mx-0">
        <ProductRow title="You may also like" href={p.category ? `/shop?category=${p.category.slug}` : "/shop"} products={p.related} />
      </div>
    )}
    </>
  );
}

"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePreloadedQuery, type Preloaded } from "convex/react";
import { BadgeCheck, Check, ChevronLeft, Heart, MessageCircle, Minus, Plus, Share2, ShieldCheck, ShoppingBag, ShoppingCart, Truck } from "lucide-react";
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
  const mobile = (
    <div className="lg:hidden">
      {/* photo bleeds to the screen edges; round back / share buttons on top, thumbnails down the right */}
      <div className="relative h-[62vh] min-h-[380px] overflow-hidden bg-tile">
        <ProductImage src={p.images[active]} alt={p.name} sizes="100vw" priority />
        <button type="button" onClick={() => router.back()} aria-label="Back" className="absolute left-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-ink text-white"><ChevronLeft className="h-5 w-5" /></button>
        <button type="button" onClick={share} aria-label="Share" className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-ink text-white"><Share2 className="h-[18px] w-[18px]" /></button>
        {p.images.length > 1 && (
          <ul className="absolute right-3 top-20 flex max-h-[55%] flex-col gap-2 overflow-y-auto no-scrollbar">
            {p.images.map((src, i) => (
              <li key={src}>
                <button type="button" onClick={() => setActive(i)} aria-label={`Show image ${i + 1}`} className={`relative block h-12 w-12 overflow-hidden rounded-xl bg-white/70 ring-2 ${i === active ? "ring-ink" : "ring-white/60"}`}>
                  <Image src={src} alt="" fill sizes="48px" className="object-cover" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* white sheet overlapping the photo */}
      <div className="relative -mt-7 rounded-t-[32px] bg-white px-5 pb-8 pt-5 shadow-[0_-10px_30px_rgba(0,0,0,0.06)]">
        <div className="-mt-[3.1rem] mb-3 flex gap-2">
          {pct > 0 && <span className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-white">Discount {pct}%</span>}
          {p.category && <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink shadow-sm">{p.category.name}</span>}
        </div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[26px] font-semibold leading-tight tracking-tight">{p.name}</h1>
            <p className="mt-1 text-sm text-muted">
              {variants.length > 0 && !selected && (needColor || needSize) ? "Choose options" : available > 0 ? (available <= 5 ? `Only ${available} left` : "In stock") : "Out of stock"}
            </p>
          </div>
          <button type="button" onClick={() => toggleWish(p._id)} aria-pressed={wished} aria-label={wished ? "Remove from wishlist" : "Add to wishlist"} className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
            <Heart className={`h-6 w-6 ${wished ? "fill-sale text-sale" : ""}`} />
          </button>
        </div>

        {needColor && (
          <div className="mt-5">
            <p className="text-sm font-semibold">Select colour{color ? `: ${color}` : ""}</p>
            <div className="mt-2.5 flex flex-wrap gap-2.5">
              {colors.map((c) => {
                const out = optionStock(c, size) < 1;
                return <button key={c} type="button" disabled={out} onClick={() => { setColor(c); setError(""); }} aria-pressed={color === c} className={`rounded-full px-4 py-2.5 text-sm font-semibold transition ${color === c ? "bg-ink text-white" : "bg-tile"} ${out ? "line-through opacity-40" : ""}`}>{c}</button>;
              })}
            </div>
          </div>
        )}
        {needSize && (
          <div className="mt-5">
            <p className="text-sm font-semibold">Select size{size ? `: ${size}` : ""}</p>
            <div className="mt-2.5 flex flex-wrap gap-2.5">
              {sizes.map((sz) => {
                const out = optionStock(color, sz) < 1;
                return <button key={sz} type="button" disabled={out} onClick={() => { setSize(sz); setError(""); }} aria-pressed={size === sz} className={`flex h-12 min-w-12 items-center justify-center rounded-full px-3 text-sm font-semibold transition ${size === sz ? "bg-ink text-white" : "bg-tile"} ${out ? "line-through opacity-40" : ""}`}>{sz}</button>;
              })}
            </div>
          </div>
        )}

        <div className="mt-6 flex items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-semibold">Qty</p>
            <div className="flex items-center gap-1 rounded-full bg-tile p-1">
              <button type="button" aria-label="Decrease quantity" className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm" onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus className="h-4 w-4" /></button>
              <span className="w-9 text-center text-lg font-semibold" aria-live="polite">{qty}</span>
              <button type="button" aria-label="Increase quantity" className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm" onClick={() => setQty((q) => Math.min(Math.max(1, available || 20), 20, q + 1))}><Plus className="h-4 w-4" /></button>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold">Total price</p>
            {p.compareAtPrice && <p className="text-xs text-muted line-through">{naira(p.compareAtPrice * qty)}</p>}
            <p className="text-[26px] font-semibold leading-tight">{naira(total)}</p>
          </div>
        </div>

        {error && <p role="alert" className="mt-3 text-sm font-medium text-sale">{error}</p>}
        <button type="button" onClick={() => add(false)} disabled={variants.length === 0 && available < 1} className="mt-5 flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-gradient-to-b from-[#2d2d2d] to-black text-lg font-semibold text-white shadow-[0_8px_20px_rgba(0,0,0,0.25)] transition active:scale-[0.98] disabled:opacity-50">
          {added ? <><Check className="h-5 w-5" /> Added</> : <><ShoppingBag className="h-5 w-5" /> Add to Bag</>}
        </button>
        <button type="button" onClick={() => add(true)} disabled={variants.length === 0 && available < 1} className="mt-3 h-12 w-full rounded-full bg-tile text-sm font-semibold">Buy now</button>
        <a href={waLink(settings.whatsapp, waText)} target="_blank" rel="noopener noreferrer" className="mt-3 flex h-12 items-center justify-center gap-2 rounded-full border border-[#25D366] bg-[#25D366]/10 text-sm font-semibold text-[#128C7E]"><MessageCircle className="h-5 w-5" /> Ask on WhatsApp</a>

        <section className="mt-6">
          <h2 className="mb-1.5 text-base font-semibold">Description</h2>
          <p className="whitespace-pre-line text-sm leading-relaxed text-muted">{p.description}</p>
        </section>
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

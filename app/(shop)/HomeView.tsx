"use client";

import Image from "next/image";
import Link from "next/link";
import { usePreloadedQuery, type Preloaded } from "convex/react";
import { ChevronRight } from "lucide-react";
import type { api } from "@/convex/_generated/api";
import { FeatureCard, ProductCard, ProductImage, type CardProduct } from "@/components/ui";
import { m, reveal } from "@/components/motion";
import { Slideshow, type Slide } from "@/components/Slideshow";
import { discountPct, naira } from "@/lib/format";
import { useStore } from "@/lib/store";
import { useSettings } from "@/components/Providers";

/** Section title on the left, "View All >" on the right. */
function Head({ title, href }: { title: string; href: string }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4 sm:mb-5">
      <h2 className="text-lg font-semibold tracking-tight sm:text-[22px]">{title}</h2>
      <Link href={href} className="flex shrink-0 items-center gap-0.5 text-xs font-medium text-ink/70 transition hover:text-ink">
        View All <ChevronRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

/** A row of up to four product cards (swipes on phones). */
function Row({ title, href, products, className = "" }: { title: string; href: string; products: CardProduct[]; className?: string }) {
  if (products.length === 0) return null;
  return (
    <m.section {...reveal} className={`container-x mt-10 sm:mt-14 ${className}`}>
      <Head title={title} href={href} />
      <div className="no-scrollbar -mx-4 flex snap-x scroll-pl-4 gap-2.5 overflow-x-auto px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {products.slice(0, 6).map((p, i) => (
          <div key={p._id} className={`w-[46%] shrink-0 snap-start sm:w-auto ${i === 3 ? "hidden md:block" : i === 4 ? "hidden lg:block" : i === 5 ? "hidden xl:block" : ""}`}>
            <ProductCard p={p} i={i} />
          </div>
        ))}
      </div>
    </m.section>
  );
}

/** Rounded card at the top of the home page with a slowly moving welcome message. */
function WelcomeCard() {
  const s = useSettings();
  const parts = [
    `Welcome to ${s.storeName}`,
    "Quality materials at fixed prices",
    "Secure payment with Paystack",
    "Delivery across Nigeria",
    ...(s.bannerText ? [s.bannerText] : []),
  ];
  const run = (k: string) => (
    <div key={k} className="flex shrink-0 items-center" aria-hidden={k === "b"}>
      {parts.map((t, i) => (
        <span key={i} className="flex items-center text-sm font-medium text-white sm:text-[15px]">
          {t}
          <span className="mx-6 inline-block h-1.5 w-1.5 rounded-full bg-[#d4a850] sm:mx-8" />
        </span>
      ))}
    </div>
  );
  return (
    <section className="container-x pt-4 sm:pt-6">
      <div className="marquee relative overflow-hidden rounded-2xl bg-[#141414] py-3.5 sm:rounded-3xl sm:py-4" role="region" aria-label="Welcome">
        {/* two gold streaks frame the text; it fades out under them */}
        <span aria-hidden className="absolute inset-y-2.5 left-3 z-10 w-[3px] rounded-full bg-gradient-to-b from-[#f3d48a] via-[#d4a850] to-[#8a6a25] sm:left-5" />
        <span aria-hidden className="absolute inset-y-2.5 right-3 z-10 w-[3px] rounded-full bg-gradient-to-b from-[#f3d48a] via-[#d4a850] to-[#8a6a25] sm:right-5" />
        <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent_0,transparent_28px,#000_84px,#000_calc(100%-84px),transparent_calc(100%-28px),transparent_100%)]">
          <div className="marquee-track flex w-max">{run("a")}{run("b")}</div>
        </div>
      </div>
    </section>
  );
}

/** Phone home (app style): category pills, a neat grid of every product, and a photo-card section in the middle. */
function PhoneHome({ d }: { d: { newArrivals: CardProduct[]; deals: CardProduct[]; sale: CardProduct[]; bestSellers?: CardProduct[]; rows?: { products: CardProduct[] }[]; categories: { _id: string; name: string; slug: string }[] } }) {
  const all = [...d.newArrivals, ...d.deals, ...d.sale, ...(d.rows ?? []).flatMap((r) => r.products)].filter((p, i, a) => a.findIndex((x) => x._id === p._id) === i);
  const feature = ((d.bestSellers && d.bestSellers.length ? d.bestSellers : all.filter((p) => p.image)).slice(0, 4)) as CardProduct[];
  const first = all.slice(0, 6);
  const rest = all.slice(6);
  const grid = (list: CardProduct[]) => (
    <div className="grid grid-cols-2 items-stretch gap-2.5">
      {list.map((p, i) => <ProductCard key={p._id} p={p} i={i} />)}
    </div>
  );
  return (
    <div className="sm:hidden">
      <section className="container-x pt-3">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          <Link href="/shop" className="shrink-0 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white">All</Link>
          {d.categories.map((c) => (
            <Link key={c._id} href={`/shop?category=${c.slug}`} className="shrink-0 rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold">{c.name}</Link>
          ))}
        </div>
        <div className="mt-4">{grid(first)}</div>
      </section>

      {feature.length > 0 && (
        <section className="mt-8">
          <div className="container-x mb-3 flex items-end justify-between">
            <h2 className="text-xl font-semibold tracking-tight">Best Sellers</h2>
            <Link href="/shop?sort=popular" className="flex items-center text-[11px] font-semibold">See All <ChevronRight className="h-3 w-3" /></Link>
          </div>
          <div className="no-scrollbar flex snap-x scroll-pl-4 gap-3 overflow-x-auto px-4 pb-6">
            {feature.map((p) => <div key={p._id} className="w-[76%] shrink-0 snap-start"><FeatureCard p={p} /></div>)}
          </div>
        </section>
      )}

      {rest.length > 0 && (
        <section className="container-x">
          <h2 className="mb-3 text-xl font-semibold tracking-tight">All Products</h2>
          {grid(rest)}
        </section>
      )}
      <div className="container-x mt-5">
        <Link href="/shop" className="flex h-12 w-full items-center justify-center gap-1 rounded-full border border-ink text-sm font-semibold">Browse the whole shop <ChevronRight className="h-4 w-4" /></Link>
      </div>
    </div>
  );
}

export default function HomeView({ preloaded }: { preloaded: Preloaded<typeof api.home.get> }) {
  const d = usePreloadedQuery(preloaded);

  const pool = [...d.deals, ...d.sale, ...d.newArrivals].filter((p, i, a) => a.findIndex((x) => x._id === p._id) === i);
  const withImg = pool.filter((p) => p.image);
  const maxOff = Math.max(0, ...d.sale.map((p) => discountPct(p.price, p.compareAtPrice)));

  const sections = d.rows ?? [];
  const saleTitle = maxOff > 0 ? `Up To ${maxOff}% Off Selected Items` : "On Sale";

  // Admin "slide" banners first; otherwise build slides from the store's own products and offers.
  const adminSlides: Slide[] = d.banners
    .filter((b) => b.kind === "slide")
    .map((b) => ({ id: b._id, title: b.title, subtitle: b.subtitle, cta: b.cta, link: b.link, image: b.image, theme: b.theme }));
  // No admin slides yet: build them from real products (sale first, then new, then best sellers).
  const themes = ["peach", "sun", "sage", "sky", "lilac"];
  const autoSrc: { p: CardProduct; eyebrow: string }[] = [
    ...d.sale.map((p) => ({ p, eyebrow: `${discountPct(p.price, p.compareAtPrice)}% OFF THIS WEEK` })),
    ...d.newArrivals.map((p) => ({ p, eyebrow: "NEW IN THIS WEEK" })),
    ...d.bestSellers.map((p) => ({ p, eyebrow: "BEST SELLER" })),
  ].filter((x, k, arr) => x.p.image && arr.findIndex((y) => y.p._id === x.p._id) === k);
  const auto: Slide[] = autoSrc.slice(0, 5).map(({ p, eyebrow }, k) => {
    const off = discountPct(p.price, p.compareAtPrice);
    return {
      id: "a-" + p._id,
      eyebrow,
      title: p.name,
      cta: "Shop now",
      link: `/product/${p.slug}`,
      image: p.image,
      theme: themes[k % themes.length],
      price: naira(p.price),
      oldPrice: off > 0 && p.compareAtPrice ? naira(p.compareAtPrice) : undefined,
      category: p.categoryName,
      badge: off > 0 ? `${off}%` : undefined,
    };
  });
  const slides = adminSlides.length > 0 ? adminSlides : auto;

  return (
    <div className="pb-6">
      <WelcomeCard />
      <Slideshow slides={slides} />
      <PhoneHome d={d} />

      {/* TODAY'S BEST DEALS */}
      <Row title="Todays Best Deals For You!" href="/shop?sale=1" products={d.deals} className="hidden sm:block" />

      {/* BEST SELLERS: photo cards (tablet and up) */}
      {d.bestSellers.length > 0 && (
        <m.section {...reveal} className="container-x mt-10 hidden sm:mt-14 sm:block">
          <Head title="Best Sellers" href="/shop?sort=popular" />
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {d.bestSellers.slice(0, 5).map((p, i) => (
              <div key={p._id} className={i === 3 ? "hidden lg:block" : i === 4 ? "hidden xl:block" : ""}><FeatureCard p={p as CardProduct} /></div>
            ))}
          </div>
        </m.section>
      )}

      {/* ON SALE */}
      <Row title={saleTitle} href="/shop?sale=1" products={d.sale} className="hidden sm:block" />

      {/* ROWS AND ROWS: one row of product cards per category */}
      {sections.map((r) => (
        <Row key={r.title} title={r.title} href={r.href} products={r.products} className="hidden sm:block" />
      ))}
      <Row title="New Arrivals" href="/shop?sort=new" products={d.newArrivals} className="hidden sm:block" />

      {d.categories.length === 0 && d.newArrivals.length === 0 && (
        <section className="container-x mt-12 rounded-3xl bg-brand-50 p-10 text-center">
          <h2 className="text-lg font-semibold">The store is being stocked</h2>
          <p className="mt-1 text-sm text-muted">Add categories and products in the admin dashboard, or run the seed script, to fill this page.</p>
        </section>
      )}
    </div>
  );
}

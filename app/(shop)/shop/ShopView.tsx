"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePreloadedQuery, useQuery, type Preloaded } from "convex/react";
import { ArrowLeft, ArrowRight, ChevronDown, ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { EmptyState, FeatureCard, PhoneCard, ShopCard } from "@/components/ui";
import { naira } from "@/lib/format";
import { CategoryIcon } from "@/lib/icons";

export type ShopArgs = {
  q?: string;
  category?: string;
  sort?: "new" | "price_asc" | "price_desc" | "popular";
  min?: number;
  max?: number;
  sale?: boolean;
  page: number;
};

function buildHref(a: ShopArgs, patch: Partial<Record<keyof ShopArgs, string | number | boolean | undefined | null>>) {
  const merged: Record<string, unknown> = { ...a, ...patch };
  if (!("page" in patch)) merged.page = 1; // any filter change returns to page 1
  const p = new URLSearchParams();
  if (merged.q) p.set("q", String(merged.q));
  if (merged.category) p.set("category", String(merged.category));
  if (merged.sort && merged.sort !== "new") p.set("sort", String(merged.sort));
  if (merged.min !== undefined && merged.min !== null && merged.min !== "") p.set("min", String(merged.min));
  if (merged.max !== undefined && merged.max !== null && merged.max !== "") p.set("max", String(merged.max));
  if (merged.sale) p.set("sale", "1");
  if (Number(merged.page) > 1) p.set("page", String(merged.page));
  const qs = p.toString();
  return qs ? `/shop?${qs}` : "/shop";
}

export default function ShopView({ preloaded, args }: { preloaded: Preloaded<typeof api.products.list>; args: ShopArgs }) {
  const router = useRouter();
  const data = usePreloadedQuery(preloaded);
  const categories = useQuery(api.categories.list);
  const [open, setOpen] = useState(false);
  const rail = useRef<HTMLDivElement>(null);
  const [min, setMin] = useState(args.min?.toString() ?? "");
  const [max, setMax] = useState(args.max?.toString() ?? "");
  const activeCat = categories?.find((c) => c.slug === args.category);
  const hasFilters = !!(args.q || args.category || args.min !== undefined || args.max !== undefined || args.sale);

  const filters = (
    <div className="space-y-7">
      <div className="lg:hidden">
        <h3 className="mb-2 text-sm font-semibold">Category</h3>
        <ul className="space-y-0.5 text-sm">
          <li>
            <Link href={buildHref(args, { category: undefined })} onClick={() => setOpen(false)} className={`block rounded-lg px-3 py-1.5 ${!args.category ? "bg-ink font-semibold text-white" : "hover:bg-tile"}`}>
              All products
            </Link>
          </li>
          {(categories ?? []).map((c) => (
            <li key={c._id}>
              <Link href={buildHref(args, { category: c.slug })} onClick={() => setOpen(false)} className={`block rounded-lg px-3 py-1.5 ${args.category === c.slug ? "bg-ink font-semibold text-white" : "hover:bg-tile"}`}>
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setOpen(false);
          router.push(buildHref(args, { min: min.trim() === "" ? undefined : Number(min), max: max.trim() === "" ? undefined : Number(max) }));
        }}
      >
        <h3 className="mb-2 text-sm font-semibold">Price (₦)</h3>
        <div className="flex items-center gap-2">
          <input className="input" inputMode="numeric" pattern="[0-9]*" placeholder="Min" aria-label="Minimum price" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} />
          <span className="text-muted">–</span>
          <input className="input" inputMode="numeric" pattern="[0-9]*" placeholder={data.maxPrice ? naira(data.maxPrice) : "Max"} aria-label="Maximum price" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} />
        </div>
        <button type="submit" className="btn-outline mt-2 w-full">
          Apply price
        </button>
      </form>
      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" className="h-4 w-4 accent-[var(--color-brand)]" checked={!!args.sale} onChange={(e) => { setOpen(false); router.push(buildHref(args, { sale: e.target.checked })); }} />
        On sale only
      </label>
      {hasFilters && (
        <Link href="/shop" onClick={() => setOpen(false)} className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">
          <X className="h-3.5 w-3.5" /> Clear all filters
        </Link>
      )}
    </div>
  );

  const title = activeCat ? activeCat.name : args.q ? `Results for “${args.q}”` : args.sale ? "Best Deals" : "Shop";
  const [q, setQ] = useState(args.q ?? "");
  const rec = useQuery(api.products.list, { sort: "popular", page: 1 });
  const recItems = (rec?.items ?? []).slice(0, 8);
  const heroImg = data.items.find((x) => x.image)?.image;

  const sideLink = (href: string, label: string, on: boolean, badge?: number) => (
    <Link key={label} href={href} className={`flex items-center justify-between rounded-lg px-3 py-2 text-[13px] transition ${on ? "bg-tile font-medium" : "text-ink/70 hover:bg-tile"}`}>
      <span className="truncate">{label}</span>
      {badge !== undefined && <span className="ml-2 rounded bg-ink px-1.5 py-0.5 text-[10px] font-semibold text-white">{badge}</span>}
    </Link>
  );

  return (
    <div className="pb-10">
      {/* phone: app-style top bar, sort tabs, category icons */}
      <div className="sm:hidden">
        <div className="container-x flex items-center gap-2.5 pt-3">
          <button type="button" onClick={() => router.back()} aria-label="Back" className="flex h-10 w-8 shrink-0 items-center justify-center"><ArrowLeft className="h-5 w-5" /></button>
          <form onSubmit={(e) => { e.preventDefault(); router.push(buildHref(args, { q: q.trim() || undefined })); }} className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-line px-3">
            <Search className="h-4 w-4 shrink-0 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="What are you looking for?" aria-label="Search the shop" enterKeyHint="search" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted" />
          </form>
          <button type="button" onClick={() => setOpen(true)} className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-accent px-3 text-sm font-semibold text-accent"><SlidersHorizontal className="h-4 w-4" /> Filter</button>
        </div>
        <div className="container-x mt-3 flex border-b border-line text-[13px]">
          {([["Popular", "popular", undefined], ["Latest", "new", undefined], ["On Sale", args.sort, true]] as const).map(([label, sort, sale]) => {
            const on = sale ? !!args.sale : !args.sale && (args.sort ?? "new") === sort && args.sort !== "price_asc" && args.sort !== "price_desc";
            return (
              <Link key={label} href={sale ? buildHref(args, { sale: !args.sale }) : buildHref(args, { sort, sale: undefined })} className={`-mb-px flex-1 border-b-2 py-2.5 text-center font-semibold ${on ? "border-accent text-accent" : "border-transparent text-muted"}`}>{label}</Link>
            );
          })}
          <Link href={buildHref(args, { sort: args.sort === "price_asc" ? "price_desc" : "price_asc" })} className={`-mb-px flex flex-1 items-center justify-center gap-1 border-b-2 py-2.5 font-semibold ${args.sort?.startsWith("price") ? "border-accent text-accent" : "border-transparent text-muted"}`}>
            Price <ChevronDown className={`h-3.5 w-3.5 transition ${args.sort === "price_asc" ? "rotate-180" : ""}`} />
          </Link>
        </div>
        <div className="no-scrollbar mt-1 flex overflow-x-auto border-b border-line px-2">
          {[{ _id: "all", slug: "", name: "All", icon: "grid" as string | null }, ...(categories ?? [])].map((c) => {
            const on = (args.category ?? "") === c.slug;
            return (
              <Link key={c._id} href={buildHref(args, { category: c.slug || undefined })} aria-current={on ? "true" : undefined} className={`relative flex w-[76px] shrink-0 flex-col items-center gap-1.5 px-1 pb-3 pt-3 text-[11px] font-semibold leading-tight transition ${on ? "text-accent" : "text-ink/55"}`}>
                <CategoryIcon name={c.icon} className="h-[26px] w-[26px]" />
                <span className="line-clamp-2 min-h-[2.2em] w-full break-words text-center">{c.name}</span>
                {on && <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-accent" />}
              </Link>
            );
          })}
        </div>
      </div>

      {/* hero: full-bleed photo, giant cropped "Shop" word, title/search card sitting on the content edges */}
      <section className="relative hidden h-[250px] overflow-hidden bg-gradient-to-br from-[#3a3a3a] to-[#141414] sm:block sm:h-[340px] lg:h-[410px]">
        {heroImg && <Image src={heroImg} alt="" fill priority sizes="100vw" className="object-cover opacity-45" />}
        <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-4 select-none text-center text-[7.5rem] font-semibold leading-none tracking-tighter text-white sm:-bottom-[0.2em] sm:text-[16rem] lg:text-[21rem]">
          {args.q || activeCat ? title.slice(0, 9) : "Shop"}
        </span>
        <div className="container-x absolute inset-x-0 bottom-0">
          <div className="flex items-center justify-between gap-4 rounded-t-2xl bg-white px-4 py-4 sm:px-6 sm:py-5">
            <h1 className="truncate text-lg font-semibold tracking-tight sm:text-2xl">{activeCat ? activeCat.name : args.q ? `“${args.q}”` : "Give All You Need"}</h1>
            <form onSubmit={(e) => { e.preventDefault(); router.push(buildHref(args, { q: q.trim() || undefined })); }} className="hidden w-full max-w-md items-center gap-2 rounded-full border border-line bg-white py-1 pl-4 pr-1 sm:flex">
              <Search className="h-3.5 w-3.5 shrink-0 text-muted" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the shop" aria-label="Search the shop" className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted" />
              <button type="submit" className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white">Search</button>
            </form>
            <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-sm font-medium lg:hidden"><SlidersHorizontal className="h-4 w-4" /> Filters</button>
          </div>
        </div>
      </section>

      <div className="container-x mt-4 grid gap-6 sm:mt-6 lg:grid-cols-[170px_1fr] lg:gap-8">
        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <h2 className="mb-3 text-base font-semibold">Category</h2>
            <nav className="space-y-0.5">
              {sideLink(buildHref(args, { category: undefined }), "All Product", !args.category, data.total)}
              <div className="ml-4 space-y-0.5 border-l border-line pl-2">
                {(categories ?? []).map((c) => sideLink(buildHref(args, { category: c.slug }), c.name, args.category === c.slug))}
              </div>
              {sideLink(buildHref(args, { sort: "new", category: undefined }), "New Arrival", args.sort === "new" && !args.category)}
              {sideLink(buildHref(args, { sort: "popular" }), "Best Seller", args.sort === "popular")}
              {sideLink(buildHref(args, { sale: true }), "On Discount", !!args.sale)}
            </nav>
            <form
              className="mt-6 border-t border-line pt-5"
              onSubmit={(e) => { e.preventDefault(); router.push(buildHref(args, { min: min.trim() === "" ? undefined : Number(min), max: max.trim() === "" ? undefined : Number(max) })); }}
            >
              <h3 className="mb-2 text-sm font-semibold">Price (₦)</h3>
              <div className="flex items-center gap-2">
                <input className="input" inputMode="numeric" placeholder="Min" aria-label="Minimum price" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} />
                <input className="input" inputMode="numeric" placeholder="Max" aria-label="Maximum price" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} />
              </div>
              <button type="submit" className="btn-outline mt-2 w-full">Apply</button>
            </form>
            {hasFilters && <Link href="/shop" className="mt-4 inline-flex items-center gap-1 text-sm font-medium underline underline-offset-4"><X className="h-3.5 w-3.5" /> Clear all filters</Link>}
          </div>
        </aside>

        <div>
          <div className="mb-4 hidden items-center justify-between gap-3 text-sm sm:flex">
            <p className="text-muted">{data.total} {data.total === 1 ? "product" : "products"}</p>
            <select value={args.sort ?? "new"} onChange={(e) => router.push(buildHref(args, { sort: e.target.value }))} aria-label="Sort products" className="rounded-full border border-line bg-white px-4 py-2 text-sm font-medium focus:border-ink focus:outline-none">
              <option value="new">Newest</option>
              <option value="popular">Best selling</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </select>
          </div>
          {data.items.length === 0 ? (
            <EmptyState title="No products found" text="Try a different search or clear your filters." action={{ href: "/shop", label: "See all products" }} />
          ) : (
            <>
              <div className="grid grid-cols-3 gap-x-2 gap-y-4 sm:hidden">
                {data.items.map((p, i) => <PhoneCard key={p._id} p={p} priority={i < 2} />)}
              </div>
              <div className="hidden gap-x-3 gap-y-5 sm:grid sm:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5">
                {data.items.map((p, i) => <ShopCard key={p._id} p={p} i={i} priority={i < 3} />)}
              </div>
            </>
          )}

          {data.pages > 1 && (
            <nav aria-label="Pagination" className="mt-10 flex items-center justify-between gap-2 border-t border-line pt-5 text-sm">
              <Link aria-disabled={data.page <= 1} tabIndex={data.page <= 1 ? -1 : 0} href={buildHref(args, { page: Math.max(1, data.page - 1) })} className={`flex items-center gap-1.5 font-medium ${data.page <= 1 ? "pointer-events-none opacity-40" : "hover:underline"}`}>
                <ChevronLeft className="h-4 w-4" /> Previous
              </Link>
              <div className="flex items-center gap-1">
                {Array.from({ length: data.pages }).map((_, i) => i + 1).filter((n) => n === 1 || n === data.pages || Math.abs(n - data.page) <= 1).map((n, i, arr) => (
                  <span key={n} className="flex items-center gap-1">
                    {i > 0 && n - arr[i - 1] > 1 && <span className="px-1 text-muted">…</span>}
                    <Link href={buildHref(args, { page: n })} aria-current={n === data.page ? "page" : undefined} className={`flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs font-medium ${n === data.page ? "bg-tile" : "text-ink/60 hover:bg-tile"}`}>{n}</Link>
                  </span>
                ))}
              </div>
              <Link aria-disabled={data.page >= data.pages} tabIndex={data.page >= data.pages ? -1 : 0} href={buildHref(args, { page: Math.min(data.pages, data.page + 1) })} className={`flex items-center gap-1.5 font-medium ${data.page >= data.pages ? "pointer-events-none opacity-40" : "hover:underline"}`}>
                Next <ChevronRight className="h-4 w-4" />
              </Link>
            </nav>
          )}
        </div>
      </div>

      {recItems.length > 0 && (
        <section className="container-x mt-12 sm:mt-20">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-semibold tracking-tight sm:text-3xl">Explore our recommendations</h2>
            <div className="flex gap-1">
              <button type="button" aria-label="Scroll left" onClick={() => rail.current?.scrollBy({ left: -360, behavior: "smooth" })} className="rounded-full p-2 hover:bg-tile"><ArrowLeft className="h-5 w-5" /></button>
              <button type="button" aria-label="Scroll right" onClick={() => rail.current?.scrollBy({ left: 360, behavior: "smooth" })} className="rounded-full p-2 hover:bg-tile"><ArrowRight className="h-5 w-5" /></button>
            </div>
          </div>
          <div ref={rail} className="no-scrollbar -mx-4 flex snap-x scroll-pl-4 gap-5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {recItems.map((p) => (
              <div key={p._id} className="w-[31%] shrink-0 snap-start sm:w-[calc((100%-2.25rem)/4)] xl:w-[calc((100%-3rem)/5)]"><FeatureCard p={p} /></div>
            ))}
          </div>
        </section>
      )}

      <section className="container-x mt-16 hidden sm:mt-20 sm:block">
        <div className="-mx-2 flex flex-col justify-between gap-6 rounded-2xl bg-gradient-to-br from-[#2e2e2e] to-[#171717] p-7 text-white sm:flex-row sm:items-end sm:p-10">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">Ready to Get<br />Our New Stuff?</h2>
          <div className="max-w-sm">
            <p className="text-sm font-medium">Fresh materials land often</p>
            <p className="mt-1.5 text-sm text-white/60">See what just arrived in the shop and pick it up at a fixed price.</p>
            <Link href="/shop?sort=new" className="mt-4 inline-flex h-11 items-center rounded-full bg-white px-6 text-sm font-semibold text-ink">See new arrivals</Link>
          </div>
        </div>
      </section>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Filters</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close filters" className="rounded-full p-2 hover:bg-brand-50">
                <X className="h-5 w-5" />
              </button>
            </div>
            {filters}
          </div>
        </div>
      )}
    </div>
  );
}

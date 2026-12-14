"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useQuery } from "convex/react";
import { ChevronDown, Gift, Heart, MapPin, Menu, PackageSearch, Search, ShoppingBag, Sparkles, X } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { NIGERIAN_STATES } from "@/convex/lib/states";
import { useSettings } from "./Providers";
import { useStore } from "@/lib/store";
import { m } from "./motion";

/** Brand mark: the gold logo (public/logo-gold.png), transparent background. Fixed file, so it never depends on an upload. */
export function Logo({ light = false }: { light?: boolean }) {
  const s = useSettings();
  void light;
  return (
    <Link href="/" className="flex shrink-0 items-center" aria-label={`${s.storeName} home`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-gold.png" alt={s.storeName} width={668} height={596} className="h-10 w-auto shrink-0 sm:h-12 lg:h-14" />
    </Link>
  );
}

function SearchBar({ className = "", autoFocus = false, onDone, pill = false }: { className?: string; autoFocus?: boolean; onDone?: () => void; pill?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      role="search"
      className={`relative flex items-center ${className}`}
      onSubmit={(e) => {
        e.preventDefault();
        const term = q.trim();
        router.push(term ? `/shop?q=${encodeURIComponent(term)}` : "/shop");
        onDone?.();
      }}
    >
      {pill ? (
        <>
          <Sparkles className="pointer-events-none absolute left-4 h-4 w-4 text-ink/60" aria-hidden />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            type="search"
            enterKeyHint="search"
            maxLength={80}
            placeholder="Search for any product or brand"
            aria-label="Search products"
            className="h-11 w-full rounded-full border border-transparent bg-tile pl-11 pr-14 text-sm placeholder:text-muted focus:border-ink/30 focus:bg-white focus:outline-none"
          />
          <button type="submit" aria-label="Search" className="absolute right-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-ink text-white transition hover:bg-black">
            <Search className="h-4 w-4" />
          </button>
        </>
      ) : (
        <>
          <Search className="pointer-events-none absolute left-4 h-4 w-4 text-muted" aria-hidden />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            type="search"
            enterKeyHint="search"
            maxLength={80}
            autoFocus={autoFocus}
            placeholder="Search products…"
            aria-label="Search products"
            className="h-12 w-full rounded-full border border-line bg-white pl-11 pr-28 text-sm placeholder:text-muted/80 focus:border-ink focus:outline-none"
          />
          <button type="submit" className="absolute right-1.5 flex h-9 items-center rounded-full bg-ink px-5 text-xs font-semibold text-white transition hover:bg-black">
            Search
          </button>
        </>
      )}
    </form>
  );
}

export default function Header() {
  const s = useSettings();
  const categories = useQuery(api.categories.list);
  const { count, setDrawerOpen, wishlist, ready } = useStore();
  const [menu, setMenu] = useState(false);
  const [mega, setMega] = useState(false);
  const [searching, setSearching] = useState(false);
  const megaRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!mega) return;
    const close = (e: MouseEvent) => {
      if (!megaRef.current?.contains(e.target as Node)) setMega(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [mega]);

  useEffect(() => {
    document.body.style.overflow = menu ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menu]);

  const iconBtn = "relative flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-brand-50";

  return (
    <header className="sticky top-0 z-40 border-b border-line/60 bg-white/95 backdrop-blur no-print lg:border-0">

      {/* phone and tablet bar */}
      <div className="container-x lg:hidden">
        <div className="flex h-14 items-center justify-between gap-3 sm:h-[68px]">
          <Logo />
          <div className="flex items-center justify-end gap-1">
            <button type="button" className={iconBtn} aria-label="Search" aria-expanded={searching} onClick={() => setSearching((v) => !v)}>
              {searching ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
            </button>
            <Link href="/wishlist" aria-label="Wishlist" className={`${iconBtn} hidden sm:flex`}>
              <Heart className="h-5 w-5" />
              {ready && wishlist.length > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-sale" />}
            </Link>
            <button type="button" onClick={() => setDrawerOpen(true)} aria-label={`Cart, ${count} items`} className={iconBtn}>
              <ShoppingBag className="h-5 w-5" />
              {ready && count > 0 && <span className="absolute right-1 top-1 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-white">{count}</span>}
            </button>
            <button type="button" className={`${iconBtn} -mr-2`} aria-label="Open menu" onClick={() => setMenu(true)}>
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>

      {/* desktop: logo, big search, location / track / wishlist / cart, then the category row */}
      <div className="container-x hidden lg:block">
        <div className="flex h-[76px] items-center gap-8">
          <Logo />
          <SearchBar pill className="max-w-2xl flex-1" />
          <div className="ml-auto flex items-center gap-5 text-xs">
            <label className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 shrink-0" />
              <span className="flex flex-col leading-tight">
                <span className="text-[10px] text-muted">Delivering to</span>
                <DesktopState />
              </span>
            </label>
            <Link href="/track" className="flex items-center gap-1.5 font-medium transition hover:text-muted">
              <PackageSearch className="h-[18px] w-[18px]" /> Track order
            </Link>
            <Link href="/wishlist" className="relative flex items-center gap-1.5 font-medium transition hover:text-muted">
              <Heart className="h-[18px] w-[18px]" /> Wishlist
              {ready && wishlist.length > 0 && <span className="absolute -left-1 -top-1 h-2 w-2 rounded-full bg-sale" />}
            </Link>
            <button type="button" onClick={() => setDrawerOpen(true)} aria-label={`Cart, ${count} items`} className="relative flex items-center gap-1.5 font-medium transition hover:text-muted">
              <ShoppingBag className="h-[18px] w-[18px]" /> Cart
              {ready && count > 0 && (
                <m.span key={count} initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 520, damping: 14 }} className="absolute -left-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-sale px-1 text-[9px] font-semibold text-white">
                  {count}
                </m.span>
              )}
            </button>
          </div>
        </div>
        <nav className="flex h-11 items-center gap-6 border-b border-line text-[12px]" aria-label="Main">
          <div className="relative" ref={megaRef}>
            <button type="button" onClick={() => setMega((v) => !v)} aria-expanded={mega} className="flex items-center gap-1.5 font-semibold">
              <Menu className="h-3.5 w-3.5" /> All Categories <ChevronDown className="h-3 w-3" />
            </button>
            {mega && (
              <div className="absolute left-0 top-8 z-50 w-60 rounded-2xl border border-line bg-white p-2 shadow-xl">
                {(categories ?? []).map((c) => (
                  <Link key={c._id} href={`/shop?category=${c.slug}`} onClick={() => setMega(false)} className="block rounded-xl px-3 py-2 text-sm hover:bg-brand-50">
                    {c.name}
                  </Link>
                ))}
                <Link href="/shop" onClick={() => setMega(false)} className="mt-1 block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-brand-50">
                  View everything
                </Link>
              </div>
            )}
          </div>
          <span className="h-4 w-px bg-line" aria-hidden />
          {(categories ?? []).slice(0, 8).map((c) => (
            <Link key={c._id} href={`/shop?category=${c.slug}`} className="whitespace-nowrap text-muted transition hover:text-ink">
              {c.name}
            </Link>
          ))}
          <div className="ml-auto flex items-center gap-6">
            <Link href="/shop?sort=new" className="text-muted transition hover:text-ink">New Arrivals</Link>
            <Link href="/shop?sale=1" className="flex items-center gap-1.5 font-semibold transition hover:text-muted">
              <Gift className="h-3.5 w-3.5" /> Best Deals
            </Link>
          </div>
        </nav>
      </div>

      {searching && (
        <div className="container-x pb-4 lg:hidden">
          <SearchBar autoFocus className="mx-auto max-w-2xl" onDone={() => setSearching(false)} />
        </div>
      )}

      {/* mobile drawer: rendered on <body> so the header's blur effect cannot trap it inside the header bar */}
      {mounted && menu && createPortal(
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setMenu(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[82%] max-w-sm flex-col bg-white shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-line px-4">
              <Logo />
              <button type="button" onClick={() => setMenu(false)} aria-label="Close menu" className={iconBtn}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 text-sm">
              <label className="mb-3 flex items-center gap-2 rounded-2xl bg-brand-50 px-3 py-3">
                <MapPin className="h-4 w-4" />
                <MobileState />
              </label>
              <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted">Shop</p>
              <Link href="/shop" onClick={() => setMenu(false)} className="block rounded-xl px-3 py-2.5 font-semibold hover:bg-brand-50">All products</Link>
              {(categories ?? []).map((c) => (
                <Link key={c._id} href={`/shop?category=${c.slug}`} onClick={() => setMenu(false)} className="block rounded-xl px-3 py-2.5 hover:bg-brand-50">
                  {c.name}
                </Link>
              ))}
              <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wide text-muted">Help</p>
              {[
                ["/shop?sale=1", "Deals"],
                ["/wishlist", "Wishlist"],
                ["/track", "Track Order"],
                ["/about", "About"],
                ["/shipping-returns", "Shipping & Returns"],
                ["/faq", "FAQ"],
                ["/contact", "Contact"],
              ].map(([href, label]) => (
                <Link key={href} href={href} onClick={() => setMenu(false)} className="block rounded-xl px-3 py-2.5 hover:bg-brand-50">
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      , document.body)}
    </header>
  );
}

function MobileState() {
  const { state, setState } = useStore();
  return (
    <select value={state} onChange={(e) => setState(e.target.value)} aria-label="Choose delivery state" className="w-full bg-transparent text-sm font-medium focus:outline-none">
      <option value="">Delivering to… (choose state)</option>
      {NIGERIAN_STATES.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </select>
  );
}

function DesktopState() {
  const { state, setState } = useStore();
  return (
    <select value={state} onChange={(e) => setState(e.target.value)} aria-label="Choose delivery state" className="-ml-0.5 max-w-[9rem] cursor-pointer bg-transparent text-xs font-semibold focus:outline-none">
      <option value="">Choose your state</option>
      {NIGERIAN_STATES.map((st) => (
        <option key={st} value={st}>
          {st}
        </option>
      ))}
    </select>
  );
}

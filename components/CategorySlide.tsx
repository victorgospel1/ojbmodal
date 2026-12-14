"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ProductImage } from "@/components/ui";

export type CatTile = { id: string; name: string; slug: string; icon: string | null; image: string | null; count: number };

const PAGE = 5; // one big tile + four small ones
const INTERVAL = 6500;
const EASE = [0.21, 0.47, 0.32, 0.98] as const;

/** Dark "shop by material" slide: headline on the left, category photo tiles on the right. Pages through all categories. */
export function CategorySlide({ cats, tagline }: { cats: CatTile[]; tagline: string }) {
  const pages = Math.max(1, Math.ceil(cats.length / PAGE));
  const [pg, setPg] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  const go = useCallback((to: number) => setPg(((to % pages) + pages) % pages), [pages]);

  useEffect(() => {
    if (pages < 2 || paused || reduce) return;
    const t = setTimeout(() => go(pg + 1), INTERVAL);
    return () => clearTimeout(t);
  }, [pg, pages, paused, reduce, go]);

  if (cats.length === 0) return null;
  const list = cats.slice(pg * PAGE, pg * PAGE + PAGE);
  const [big, ...rest] = list;
  const k = rest.length;
  // phones: 2 columns; desktop: 3 columns beside the big tile. Odd leftovers stretch to fill the gap.
  const wide = (i: number) => (k === 1 ? "col-span-2 lg:row-span-2" : k === 2 ? "lg:col-span-2" : k === 3 && i === 2 ? "col-span-2" : "");
  const arrow = "flex h-10 w-10 items-center justify-center rounded-full border border-white/30 text-white transition hover:bg-white/10";

  return (
    <section className="container-x pt-3 sm:pt-4" aria-label="Shop by material">
      <div
        className="overflow-hidden rounded-[26px] bg-[#141414] text-white sm:rounded-[30px] lg:flex lg:min-h-[440px]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {/* text */}
        <div className="flex flex-col px-5 pb-4 pt-6 sm:px-10 sm:pt-9 lg:w-[36%] lg:py-12 lg:pl-16 lg:pr-5">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#d4a850] sm:text-[13px]">SHOP BY MATERIAL</p>
          <h2 className="mt-2 text-[1.9rem] font-semibold leading-[1.05] tracking-tight sm:mt-3 sm:text-5xl">Find what<br className="hidden lg:block" /> you need.</h2>
          <p className="mt-2 max-w-sm text-sm text-white/70 sm:mt-3 sm:text-lg">{tagline}</p>
          <div className="mt-4 flex items-center gap-3 lg:mt-auto lg:pt-8">
            <Link href="/shop" className="inline-flex h-11 items-center rounded-full bg-accent px-6 text-sm font-semibold text-white transition hover:brightness-95 sm:h-[50px] sm:text-base">
              Browse all <ArrowRight className="ml-1.5 h-4 w-4" />
            </Link>
            {pages > 1 && (
              <div className="ml-auto flex items-center gap-2 lg:ml-3">
                <span className="mr-1 text-sm text-white/50">{pg + 1} / {pages}</span>
                <button type="button" aria-label="Previous categories" onClick={() => go(pg - 1)} className={arrow}><ArrowLeft className="h-4 w-4" /></button>
                <button type="button" aria-label="Next categories" onClick={() => go(pg + 1)} className={arrow}><ArrowRight className="h-4 w-4" /></button>
              </div>
            )}
          </div>
        </div>

        {/* tiles */}
        <div className="p-3 sm:p-5 lg:flex-1 lg:pl-0">
          <AnimatePresence mode="wait" initial={false}>
            <m.div
              key={pg}
              initial={{ opacity: 0, x: reduce ? 0 : 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: reduce ? 0 : -24 }}
              transition={{ duration: reduce ? 0 : 0.35, ease: EASE }}
              className="grid h-full grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-[1.3fr_1fr_1fr] lg:grid-rows-2"
            >
              <Tile c={big} className="col-span-2 aspect-[16/9] lg:col-span-1 lg:row-span-2 lg:aspect-auto" big priority={pg === 0} />
              {rest.map((c, i) => (
                <Tile key={c.id} c={c} className={`aspect-[4/3] lg:aspect-auto ${i >= 2 ? "max-sm:hidden" : ""} ${wide(i)}`} />
              ))}
            </m.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

function Tile({ c, className = "", big, priority }: { c: CatTile; className?: string; big?: boolean; priority?: boolean }) {
  return (
    <Link href={`/shop?category=${c.slug}`} className={`group relative block min-h-[120px] overflow-hidden rounded-[20px] sm:rounded-3xl ${className}`}>
      <ProductImage src={c.image} alt={c.name} icon={c.icon} priority={priority} sizes={big ? "(max-width:1024px) 100vw, 30vw" : "(max-width:1024px) 50vw, 20vw"} className="transition duration-500 group-hover:scale-105" />
      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      <span className="absolute inset-x-4 bottom-3.5 sm:inset-x-5 sm:bottom-4">
        <span className={`block font-semibold leading-tight ${big ? "text-xl sm:text-[26px]" : "text-base sm:text-[21px]"}`}>{c.name}</span>
        {big && <span className="text-[13px] text-white/80 sm:text-sm">{c.count} product{c.count === 1 ? "" : "s"} →</span>}
      </span>
    </Link>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { themeOf } from "@/lib/banner-themes";

export type Slide = {
  id: string;
  eyebrow?: string; // pill text, e.g. "26% OFF THIS WEEK"
  title: string;
  subtitle?: string;
  cta?: string;
  link: string;
  image: string | null;
  theme: string;
  // product details (auto slides): shown as price row + floating card
  price?: string;
  oldPrice?: string;
  category?: string;
  badge?: string; // e.g. "26%"
};

const INTERVAL = 6000;
const EASE = [0.21, 0.47, 0.32, 0.98] as const;
const pad = (k: number) => String(k).padStart(2, "0");

/** Home slideshow: coloured text panel + big curved photo with badge, product card and next-slide previews. */
export function Slideshow({ slides }: { slides: Slide[] }) {
  const n = slides.length;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduce, setReduce] = useState(false);
  const touch = useRef<number | null>(null);

  useEffect(() => {
    setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  const go = useCallback((to: number) => setI(((to % n) + n) % n), [n]);

  useEffect(() => {
    if (n < 2 || paused || reduce) return;
    const t = setTimeout(() => go(i + 1), INTERVAL);
    return () => clearTimeout(t);
  }, [i, n, paused, reduce, go]);

  if (n === 0) return null;
  const idx = Math.min(i, n - 1);
  const s = slides[idx];
  const th = themeOf(s.theme);
  const dark = th.dark;
  const nexts = [1, 2].map((d) => slides[(idx + d) % n]).filter((x, k, a) => n > 1 && x.id !== s.id && a.findIndex((y) => y.id === x.id) === k && x.image);
  const arrowCls = `flex h-10 w-10 items-center justify-center rounded-full border transition sm:h-11 sm:w-11`;

  return (
    <section className="container-x pt-3 sm:pt-4" aria-roledescription="carousel" aria-label="Featured">
      <div
        className="relative overflow-hidden rounded-[26px] transition-colors duration-500 sm:rounded-[30px]"
        style={{ background: th.bg }}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={(e) => { setPaused(true); touch.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          const x0 = touch.current; touch.current = null;
          if (x0 != null) { const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1)); }
          setPaused(false);
        }}
      >
        <div className="flex flex-col-reverse md:min-h-[340px] md:flex-row lg:min-h-[400px]">
          {/* ---------- text ---------- */}
          <div className="relative z-10 flex flex-col px-5 pb-5 pt-12 sm:px-10 md:w-[49%] md:py-8 md:pl-12 md:pr-6 lg:pl-[72px]">
            <AnimatePresence mode="wait" initial={false}>
              <m.div
                key={s.id}
                initial={{ opacity: 0, y: reduce ? 0 : 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reduce ? 0 : -10 }}
                transition={{ duration: reduce ? 0 : 0.35, ease: EASE }}
                role="group"
                aria-roledescription="slide"
                aria-label={`${idx + 1} of ${n}`}
              >
                {s.eyebrow && (
                  <span className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold tracking-[0.12em] sm:h-[34px] sm:px-3.5 sm:text-[13px] ${dark ? "bg-white/10 text-accent" : "bg-white text-accent"}`}>
                    <span className="h-1.5 w-1.5 rounded-full bg-accent" /> {s.eyebrow}
                  </span>
                )}
                <h2 className={`mt-3 line-clamp-3 text-[1.9rem] font-semibold leading-[1.04] tracking-tight sm:mt-4 sm:text-4xl lg:text-[3.2rem] lg:tracking-[-0.025em] ${dark ? "text-white" : "text-ink"}`}>{s.title}</h2>
                {s.price ? (
                  <div className={`mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 sm:mt-4 ${dark ? "text-white" : "text-ink"}`}>
                    <span className="text-2xl font-semibold sm:text-[30px]">{s.price}</span>
                    {s.oldPrice && <span className="text-base line-through opacity-50 sm:text-[19px]">{s.oldPrice}</span>}
                    <span className="text-sm opacity-70 sm:text-base">{s.category ?? ""}</span>
                  </div>
                ) : s.subtitle ? (
                  <p className={`mt-3 line-clamp-2 text-sm sm:mt-4 sm:text-xl ${dark ? "text-white/75" : "text-ink/70"}`}>{s.subtitle}</p>
                ) : null}
                <div className="mt-4 flex flex-wrap gap-2.5 sm:mt-5 sm:gap-3">
                  <Link href={s.link} className="inline-flex h-11 items-center rounded-full bg-accent px-6 text-sm font-semibold text-white transition hover:brightness-95 sm:h-[52px] sm:px-[30px] sm:text-base">
                    {s.cta || "Shop now"} <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Link>
                  <Link href="/shop" className={`inline-flex h-11 items-center rounded-full border-[1.5px] px-5 text-sm font-semibold transition sm:h-[52px] sm:px-[30px] sm:text-base ${dark ? "border-white/60 text-white hover:bg-white/10" : "border-ink text-ink hover:bg-ink hover:text-white"}`}>
                    View all
                  </Link>
                </div>
                <ul className={`mt-4 hidden flex-wrap gap-x-5 gap-y-1 text-sm md:flex ${dark ? "text-white/75" : "text-ink/75"}`}>
                  {["Fixed prices", "Pay with Paystack", "Delivery in Nigeria"].map((t) => (
                    <li key={t} className="flex items-center gap-1.5"><span className="font-bold text-accent">✓</span>{t}</li>
                  ))}
                </ul>
              </m.div>
            </AnimatePresence>

            {n > 1 && (
              <div className={`mt-5 flex items-center gap-3 text-sm font-medium md:mt-auto md:pt-5 ${dark ? "text-white" : "text-ink"}`}>
                <span>{pad(idx + 1)}</span>
                <div className={`relative h-[3px] w-24 overflow-hidden rounded-full sm:w-[200px] ${dark ? "bg-white/20" : "bg-black/15"}`}>
                  <span
                    key={idx}
                    className="absolute inset-0 origin-left rounded-full bg-accent"
                    style={reduce ? { transform: `scaleX(${(idx + 1) / n})` } : { animation: `slide-fill ${INTERVAL}ms linear forwards`, animationPlayState: paused ? "paused" : "running" }}
                  />
                </div>
                <span className="opacity-50">{pad(n)}</span>
                <div className="ml-auto flex gap-2 md:ml-3">
                  <button type="button" aria-label="Previous slide" onClick={() => go(idx - 1)} className={`${arrowCls} ${dark ? "border-white/50 hover:bg-white/10" : "border-ink/70 hover:bg-ink hover:text-white"}`}><ArrowLeft className="h-4 w-4" /></button>
                  <button type="button" aria-label="Next slide" onClick={() => go(idx + 1)} className={`${arrowCls} ${dark ? "border-accent bg-accent text-white" : "border-ink bg-ink text-white hover:bg-ink/85"}`}><ArrowRight className="h-4 w-4" /></button>
                </div>
              </div>
            )}
          </div>

          {/* ---------- photo ---------- */}
          <div className="relative h-[200px] sm:h-[260px] md:h-auto md:flex-1">
            <AnimatePresence initial={false}>
              <m.div
                key={s.id}
                initial={{ opacity: 0, scale: reduce ? 1 : 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduce ? 0 : 0.5, ease: EASE }}
                className="absolute inset-0 overflow-hidden bg-black/5"
              >
                {s.image && <Image src={s.image} alt={s.title} fill priority={idx === 0} sizes="(max-width:768px) 100vw, 50vw" className="object-cover" />}
              </m.div>
            </AnimatePresence>

            {s.badge && (
              <div className="absolute right-4 top-3 flex h-[76px] w-[76px] rotate-12 flex-col items-center justify-center rounded-full bg-accent text-white shadow-[0_12px_30px_-10px_rgba(238,90,36,0.6)] md:right-8 md:top-6 md:h-[96px] md:w-[96px]">
                <b className="text-[22px] font-semibold leading-none md:text-[30px]">{s.badge}</b>
                <span className="text-[10px] tracking-[0.2em] md:text-[13px]">OFF</span>
              </div>
            )}

            {s.price && (
              <Link href={s.link} className={`absolute -bottom-6 left-3.5 right-3.5 flex items-center gap-2.5 rounded-[18px] p-2.5 shadow-[0_14px_30px_-12px_rgba(0,0,0,0.35)] md:-left-14 md:bottom-8 md:right-auto md:w-[330px] md:gap-3.5 md:rounded-[22px] md:p-3 md:shadow-[0_20px_50px_-15px_rgba(0,0,0,0.35)] ${dark ? "bg-[#1f1f1f]/90 text-white backdrop-blur" : "bg-white/95 text-ink"}`}>
                <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl md:h-16 md:w-16">
                  {s.image && <Image src={s.image} alt="" fill sizes="64px" className="object-cover" />}
                </span>
                <span className="min-w-0 flex-1">
                  {s.category && <span className="hidden text-[13px] opacity-60 md:block">{s.category}</span>}
                  <b className="block truncate text-sm font-semibold md:text-base">{s.title}</b>
                  <span className="text-[13px] opacity-80 md:text-[15px]">{s.price} {s.oldPrice && <s className="opacity-60">{s.oldPrice}</s>}</span>
                </span>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-lg text-white md:h-[42px] md:w-[42px]">+</span>
              </Link>
            )}

            {nexts.length > 0 && (
              <div className="absolute bottom-5 right-5 hidden gap-2.5 md:flex">
                {nexts.map((x) => (
                  <button key={x.id} type="button" aria-label={`Show ${x.title}`} onClick={() => go(slides.findIndex((y) => y.id === x.id))} className="relative h-[100px] w-[84px] overflow-hidden rounded-2xl border-2 border-white/90 transition hover:scale-105">
                    <Image src={x.image!} alt="" fill sizes="84px" className="object-cover" />
                    <span aria-hidden className="absolute inset-0 bg-black/25" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      {s.price && <div className="h-5 md:hidden" aria-hidden />}
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "convex/react";
import { ArrowUpRight, X } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { discountPct } from "@/lib/format";

const KEY = "ojb-ad-closed";

/** Small ad box pinned to the left edge of the screen. Uses an admin "promo" banner if there is one, otherwise the current sale. */
export default function AdBox() {
  const path = usePathname();
  const d = useQuery(api.home.get);
  const [open, setOpen] = useState(false);
  const hidden = path.startsWith("/checkout") || path.startsWith("/cart") || path.startsWith("/terms") || path.startsWith("/privacy");

  const promo = d?.banners.find((b) => b.kind === "promo");
  const saleItem = d?.sale.find((p) => p.image) ?? d?.sale[0];
  const maxOff = Math.max(0, ...(d?.sale ?? []).map((p) => discountPct(p.price, p.compareAtPrice)));
  const ad = promo
    ? { tag: promo.note || "Special offer", title: promo.title, text: promo.subtitle, cta: promo.cta || "Shop now", href: promo.link || "/shop", image: promo.image }
    : saleItem && maxOff > 0
      ? { tag: "On sale", title: `Up to ${maxOff}% off`, text: saleItem.name, cta: "Shop the sale", href: "/shop?sale=1", image: saleItem.image }
      : null;

  useEffect(() => {
    let closed = false;
    try {
      closed = sessionStorage.getItem(KEY) === "1";
    } catch {
      /* storage blocked: keep showing */
    }
    if (closed || hidden || !ad) return;
    const t = setTimeout(() => setOpen(true), 4000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hidden, !!ad]);

  function close() {
    setOpen(false);
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {
      /* ignore */
    }
  }

  if (!open || hidden || !ad) return null;
  return (
    <aside aria-label="Offer" className="no-print animate-rise fixed bottom-24 left-3 z-30 w-[210px] overflow-hidden rounded-3xl bg-white p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.2)] ring-1 ring-black/5 sm:w-[240px] lg:bottom-5 lg:left-5">
      <div className="relative aspect-[1/0.62] overflow-hidden rounded-[20px] bg-tile">
        {ad.image && <Image src={ad.image} alt="" fill sizes="240px" className="object-cover" />}
        <span className="absolute left-2 top-2 rounded-full bg-ink px-2.5 py-1 text-[10px] font-medium text-white">{ad.tag}</span>
        <button type="button" onClick={close} aria-label="Close offer" className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-ink shadow transition hover:bg-white">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="px-2.5 pb-2 pt-2.5">
        <p className="line-clamp-2 text-[15px] font-semibold leading-tight">{ad.title}</p>
        {ad.text && <p className="mt-0.5 line-clamp-1 text-xs text-muted">{ad.text}</p>}
        <Link href={ad.href} onClick={close} className="mt-2.5 flex h-9 w-full items-center justify-center gap-1 rounded-full bg-gradient-to-b from-[#2d2d2d] to-black text-xs font-medium text-white transition active:scale-[0.97]">
          {ad.cta} <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </aside>
  );
}

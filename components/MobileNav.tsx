"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Home, LayoutGrid, ShoppingBag } from "lucide-react";
import { useStore } from "@/lib/store";

/** Thumb-friendly bottom bar for phones. Hidden on product and checkout pages, which have their own bottom bar. */
export default function MobileNav() {
  const path = usePathname();
  const { count, wishlist, setDrawerOpen, ready } = useStore();
  if (path.startsWith("/product/") || path.startsWith("/checkout")) return null;

  const link = (href: string, label: string, Icon: typeof Home, badge?: boolean) => {
    const active = href === "/" ? path === "/" : path.startsWith(href.split("?")[0]);
    return (
      <Link href={href} aria-label={label} className={`relative flex h-11 w-11 items-center justify-center rounded-full transition ${active ? "bg-ink text-white" : "text-ink/70"}`} aria-current={active ? "page" : undefined}>
        <Icon className="h-5 w-5" />
        {badge && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-sale" />}
      </Link>
    );
  };

  return (
    <nav aria-label="Quick navigation" className="no-print fixed inset-x-0 bottom-3 z-40 mx-auto flex w-fit items-center gap-2 rounded-full bg-white/90 p-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.18)] ring-1 ring-black/5 backdrop-blur pb-[max(0.375rem,env(safe-area-inset-bottom))] lg:hidden">
      {link("/", "Home", Home)}
      {link("/shop", "Shop", LayoutGrid)}
      {link("/wishlist", "Wishlist", Heart, ready && wishlist.length > 0)}
      <button type="button" onClick={() => setDrawerOpen(true)} className="relative flex h-11 w-11 items-center justify-center rounded-full text-ink/70" aria-label={`Cart, ${count} items`}>
        <ShoppingBag className="h-5 w-5" />
        {ready && count > 0 && <span className="absolute right-0.5 top-0.5 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-sale px-1 text-[10px] font-semibold text-white">{count}</span>}
      </button>
    </nav>
  );
}

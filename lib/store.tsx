"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Id } from "@/convex/_generated/dataModel";

export type CartLine = { productId: Id<"products">; variantId?: string; qty: number };

export const lineKey = (l: { productId: string; variantId?: string }) => `${l.productId}:${l.variantId ?? ""}`;

type StoreCtx = {
  ready: boolean;
  lines: CartLine[];
  count: number;
  addToCart: (line: CartLine, openDrawer?: boolean) => void;
  setQty: (key: string, qty: number) => void;
  removeLine: (key: string) => void;
  clearCart: () => void;
  drawerOpen: boolean;
  setDrawerOpen: (v: boolean) => void;
  wishlist: string[];
  toggleWish: (id: string) => void;
  state: string;
  setState: (s: string) => void;
};

const Ctx = createContext<StoreCtx | null>(null);

const ID_RE = /^[a-z0-9]{20,40}$/; // Convex document id shape; guards against tampered localStorage
const CART_KEY = "ojb-cart-v1";
const WISH_KEY = "ojb-wishlist-v1";
const STATE_KEY = "ojb-state-v1";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: the cart just won't persist */
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [state, setStateRaw] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const raw = read<CartLine[]>(CART_KEY, []);
    setLines(
      Array.isArray(raw)
        ? raw.filter((l) => l && typeof l.productId === "string" && ID_RE.test(l.productId) && Number.isInteger(l.qty) && l.qty > 0).slice(0, 50)
        : [],
    );
    const w = read<string[]>(WISH_KEY, []);
    setWishlist(Array.isArray(w) ? w.filter((x) => typeof x === "string" && ID_RE.test(x)) : []);
    setStateRaw(read<string>(STATE_KEY, ""));
    setReady(true);
  }, []);

  // keep tabs in sync
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === CART_KEY) setLines(read<CartLine[]>(CART_KEY, []));
      if (e.key === WISH_KEY) setWishlist(read<string[]>(WISH_KEY, []));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const commit = useCallback((next: CartLine[]) => {
    setLines(next);
    write(CART_KEY, next);
  }, []);

  const addToCart = useCallback(
    (line: CartLine, openDrawer = true) => {
      const key = lineKey(line);
      const existing = lines.find((l) => lineKey(l) === key);
      const next = existing
        ? lines.map((l) => (lineKey(l) === key ? { ...l, qty: Math.min(20, l.qty + line.qty) } : l))
        : [...lines, { ...line, qty: Math.min(20, line.qty) }];
      commit(next);
      if (openDrawer) setDrawerOpen(true);
    },
    [lines, commit],
  );

  const setQty = useCallback(
    (key: string, qty: number) => {
      if (qty < 1) return commit(lines.filter((l) => lineKey(l) !== key));
      commit(lines.map((l) => (lineKey(l) === key ? { ...l, qty: Math.min(20, qty) } : l)));
    },
    [lines, commit],
  );

  const removeLine = useCallback((key: string) => commit(lines.filter((l) => lineKey(l) !== key)), [lines, commit]);
  const clearCart = useCallback(() => commit([]), [commit]);

  const toggleWish = useCallback(
    (id: string) => {
      const next = wishlist.includes(id) ? wishlist.filter((x) => x !== id) : [...wishlist, id];
      setWishlist(next);
      write(WISH_KEY, next);
    },
    [wishlist],
  );

  const setState = useCallback((s: string) => {
    setStateRaw(s);
    write(STATE_KEY, s);
  }, []);

  const value = useMemo<StoreCtx>(
    () => ({
      ready,
      lines,
      count: lines.reduce((s, l) => s + l.qty, 0),
      addToCart,
      setQty,
      removeLine,
      clearCart,
      drawerOpen,
      setDrawerOpen,
      wishlist,
      toggleWish,
      state,
      setState,
    }),
    [ready, lines, addToCart, setQty, removeLine, clearCart, drawerOpen, wishlist, toggleWish, state, setState],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore must be used inside StoreProvider");
  return v;
}

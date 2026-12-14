"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import { Check, X } from "lucide-react";

const points = [
  "All prices are fixed, in Naira.",
  "Pay securely with Paystack.",
  "We deliver across Nigeria.",
  "Refund or replacement if an item runs out after you pay.",
];

/** Pop-up card with a short version of the Terms & Conditions. Appears every time the site is opened. */
export default function TermsPopup() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const skip = path.startsWith("/terms") || path.startsWith("/privacy");

  useEffect(() => {
    if (skip) return;
    const t = setTimeout(() => setOpen(true), 1200);
    return () => clearTimeout(t);
  }, [skip]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  /** Shows on every full page load (open or refresh the site); closing hides it until the next load. */
  function close(_accepted: boolean) {
    void _accepted;
    setOpen(false);
  }

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="terms-title">
      <div className="absolute inset-0 bg-black/40" onClick={() => close(false)} />
      <div className="animate-rise relative w-full max-w-[360px] rounded-[36px] bg-white p-7 text-center shadow-[0_24px_60px_rgba(0,0,0,0.3)]">
        <button type="button" onClick={() => close(false)} aria-label="Close" className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-ink/50 transition hover:bg-tile hover:text-ink">
          <X className="h-5 w-5" />
        </button>
        <h2 id="terms-title" className="text-[26px] font-medium leading-tight tracking-tight">Terms &amp; Conditions</h2>
        <p className="mt-1.5 text-sm text-muted">The short version</p>
        <ul className="mt-5 divide-y divide-line text-left text-[15px]">
          {points.map((t) => (
            <li key={t} className="flex items-center gap-3 py-3">
              <Check className="h-[18px] w-[18px] shrink-0" strokeWidth={2.5} />
              <span>{t}</span>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => close(true)} className="mt-5 flex h-14 w-full items-center justify-center rounded-full bg-gradient-to-b from-[#2d2d2d] to-black text-[15px] font-medium text-white shadow-[0_8px_20px_rgba(0,0,0,0.25)] transition active:scale-[0.98]">
          I agree
        </button>
        <Link href="/terms" onClick={() => close(false)} className="mt-4 inline-block text-sm text-muted underline underline-offset-4 hover:text-ink">Read the full terms</Link>
      </div>
    </div>,
    document.body,
  );
}

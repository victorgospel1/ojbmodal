"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { ArrowUp, ArrowUpRight, AtSign, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { useSettings } from "./Providers";
import { Logo } from "./Header";
import { waLink } from "@/lib/format";

export function WhatsAppFab() {
  const s = useSettings();
  return (
    <a
      href={waLink(s.whatsapp, `Hello ${s.storeName}, I'd like to make an enquiry.`)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-24 right-4 z-30 lg:bottom-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105 no-print"
    >
      <MessageCircle className="h-6 w-6" />
    </a>
  );
}

export default function Footer() {
  const s = useSettings();
  const categories = useQuery(api.categories.list);
  const year = new Date().getFullYear();
  return (
    <footer className="no-print mx-2 mb-24 mt-16 overflow-hidden rounded-[28px] bg-[#111] text-white/70 sm:mx-4 sm:mt-24 sm:rounded-[40px] lg:mb-4">
      {/* top: brand + quick contact */}
      <div className="container-x relative py-10 sm:py-14">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <Logo light />
            <h2 className="mt-5 text-3xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
              Quality materials,<br />
              <span className="text-white/45">fixed honest prices.</span>
            </h2>
            <p className="mt-3 max-w-md text-sm text-white/55">Browse, pay securely with Paystack and get your order delivered anywhere in Nigeria.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={waLink(s.whatsapp, `Hello ${s.storeName}, I'd like to make an enquiry.`)} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-ink transition hover:bg-white/90">
              <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
            </a>
            <Link href="/shop" className="inline-flex h-12 items-center gap-2 rounded-full border border-white/20 px-6 text-sm font-semibold text-white transition hover:bg-white/10">
              Browse the shop <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* links */}
      <div className="container-x grid grid-cols-2 gap-x-6 gap-y-9 border-t border-white/10 py-10 lg:grid-cols-4">
        <FooterCol title="Shop">
          {(categories ?? []).slice(0, 6).map((c) => (
            <Link key={c._id} href={`/shop?category=${c.slug}`}>{c.name}</Link>
          ))}
          <Link href="/shop?sale=1">Best Deals</Link>
        </FooterCol>
        <FooterCol title="Help">
          <Link href="/track">Track your order</Link>
          <Link href="/shipping-returns">Shipping &amp; Returns</Link>
          <Link href="/faq">FAQ</Link>
          <Link href="/contact">Contact us</Link>
          <Link href="/wishlist">Wishlist</Link>
        </FooterCol>
        <FooterCol title="Company">
          <Link href="/about">About us</Link>
          <Link href="/terms">Terms &amp; Conditions</Link>
          <Link href="/privacy">Privacy Policy</Link>
        </FooterCol>
        <div className="col-span-2 lg:col-span-1">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Get in touch</h3>
          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-3"><Chip><MapPin className="h-4 w-4" /></Chip><span className="pt-1.5">{s.address}</span></li>
            <li className="flex items-center gap-3"><Chip><Phone className="h-4 w-4" /></Chip><a href={`tel:${s.phone.replace(/\s/g, "")}`} className="hover:text-white">{s.phone}</a></li>
            <li className="flex items-center gap-3"><Chip><Mail className="h-4 w-4" /></Chip><a href={`mailto:${s.email}`} className="break-all hover:text-white">{s.email}</a></li>
            {s.instagram && (
              <li className="flex items-center gap-3"><Chip><AtSign className="h-4 w-4" /></Chip><a href={s.instagram} target="_blank" rel="noopener noreferrer" className="hover:text-white">Follow us on Instagram</a></li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-5 text-xs sm:flex-row">
          <p>© {year} {s.storeName}. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/admin" className="opacity-60 hover:opacity-100">Owner login</Link>
            <a href="#main" className="flex items-center gap-1 font-medium text-white hover:text-white/70">Back to top <ArrowUp className="h-3.5 w-3.5" /></a>
          </div>
        </div>
      </div>
    </footer>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-white/80">{children}</span>;
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">{title}</h3>
      <div className="flex flex-col gap-2.5 text-sm [&_a:hover]:text-white">{children}</div>
    </div>
  );
}

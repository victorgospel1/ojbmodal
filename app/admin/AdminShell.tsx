"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useConvexAuth, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import {
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Package,
  Receipt,
  Settings,
  Store,
  Tag,
  Ticket,
  Truck,
  Users,
  X,
  Layers,
  Eye,
  EyeOff,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import { errMsgFromAuth } from "./authError";
import { useSettings } from "@/components/Providers";

const NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Layers },
  { href: "/admin/orders", label: "Orders", icon: Receipt },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/delivery", label: "Delivery", icon: Truck },
  { href: "/admin/banners", label: "Homepage", icon: ImageIcon },
  { href: "/admin/coupons", label: "Coupons", icon: Ticket },
  { href: "/admin/settings", label: "Store settings", icon: Settings },
];

function LoginForm() {
  const { signIn } = useAuthActions();
  const [flow, setFlow] = useState<"signIn" | "signUp">("signIn");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const s = useSettings();

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* brand panel */}
      <div className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-white/[0.07]" />
        <p className="relative text-xl font-semibold tracking-tight">{s.storeName}</p>
        <div className="relative">
          <h2 className="max-w-md text-4xl font-semibold leading-tight tracking-tight">Run your store from one place.</h2>
          <p className="mt-3 max-w-md text-white/75">Products, orders, delivery, coupons and banners, all in your control.</p>
        </div>
        <p className="relative text-xs text-white/60">Owner access only</p>
      </div>

      {/* form */}
      <div className="flex items-center justify-center bg-brand-50 p-4 sm:p-8 lg:bg-white">
        <form
          className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-7 shadow-xl shadow-brand/10 lg:shadow-none"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              await signIn("password", new FormData(e.currentTarget));
            } catch (err) {
              setError(errMsgFromAuth(err, flow));
            } finally {
              setBusy(false);
            }
          }}
        >
          <div>
            <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white lg:hidden"><Store className="h-6 w-6" /></span>
            <h1 className="text-2xl font-semibold tracking-tight">{flow === "signIn" ? "Welcome back" : "Create your owner account"}</h1>
            <p className="mt-1 text-sm text-muted">
              {flow === "signIn" ? `Sign in to manage ${s.storeName}.` : "First time only. Use the same email you set as ADMIN_EMAIL, and choose a password you will remember."}
            </p>
          </div>
          <input type="hidden" name="flow" value={flow} />
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" name="email" type="email" required autoComplete="username" autoCapitalize="none" placeholder="you@example.com" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <div className="relative">
              <input id="password" name="password" type={show ? "text" : "password"} required minLength={8} autoComplete={flow === "signIn" ? "current-password" : "new-password"} placeholder={flow === "signUp" ? "Choose a password (8+ characters)" : "Your password"} className="input pr-11" />
              <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted hover:text-ink">
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {flow === "signUp" && <p className="mt-1 text-xs text-muted">At least 8 characters. Tap the eye to see what you type.</p>}
          </div>
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-sale">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full py-3">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : flow === "signIn" ? "Sign in" : "Create account"}
          </button>
          <button type="button" className="w-full text-center text-sm font-medium text-brand hover:underline" onClick={() => { setFlow(flow === "signIn" ? "signUp" : "signIn"); setError(""); setShow(false); }}>
            {flow === "signIn" ? "First time? Create the owner account" : "Already have an account? Sign in"}
          </button>
          <Link href="/" className="block text-center text-xs text-muted hover:text-ink">← Back to store</Link>
        </form>
      </div>
    </div>
  );
}

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const me = useQuery(api.admin.me);
  const { signOut } = useAuthActions();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const s = useSettings();
  const stats = useQuery(api.admin.stats, isAuthenticated && me?.isAdmin ? {} : "skip");
  const todo = stats?.awaitingFulfilment ?? 0;

  if (isLoading || (isAuthenticated && me === undefined)) {
    return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-brand" /></div>;
  }
  if (!isAuthenticated) return <LoginForm />;
  if (!me?.isAdmin) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
        <h1 className="text-xl font-semibold">Not authorised</h1>
        <p className="max-w-sm text-sm text-muted">This account is not the store owner. Sign out and use the owner email.</p>
        <button className="btn-primary" onClick={() => void signOut()}>Sign out</button>
      </div>
    );
  }

  const nav = (
    <nav className="flex-1 space-y-0.5 overflow-y-auto p-3" aria-label="Admin">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
        return (
          <Link key={href} href={href} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition ${active ? "bg-ink text-white" : "text-ink/70 hover:bg-brand-50 hover:text-ink"}`}>
            <Icon className="h-4.5 w-4.5 h-[18px] w-[18px]" /> {label}
            {href === "/admin/orders" && todo > 0 && (
              <span className={`ml-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold ${active ? "bg-white text-ink" : "bg-sale text-white"}`}>{todo}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#f4f4f2] lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-line/70 bg-white lg:flex no-print">
        <div className="flex h-[72px] items-center gap-3 px-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white"><Tag className="h-[18px] w-[18px]" /></span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-semibold">{s.storeName}</span>
            <span className="block text-[11px] text-muted">Store admin</span>
          </span>
        </div>
        {nav}
        <div className="space-y-1 border-t border-line p-3 text-sm">
          <Link href="/" target="_blank" className="block rounded-full px-4 py-2 text-muted hover:bg-brand-50 hover:text-ink">View store ↗</Link>
          <button onClick={() => void signOut()} className="flex w-full items-center gap-2 rounded-full px-4 py-2 text-left text-muted hover:bg-brand-50 hover:text-ink"><LogOut className="h-4 w-4" /> Sign out</button>
          <p className="truncate px-3 pt-1 text-[11px] text-muted">{me.email}</p>
        </div>
      </aside>

      <div className="min-w-0">
        <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line/70 bg-white/95 px-4 backdrop-blur lg:hidden no-print">
          <button onClick={() => setOpen(true)} aria-label="Open admin menu" className="rounded-full p-2 hover:bg-brand-50"><Menu className="h-5 w-5" /></button>
          <span className="font-semibold">{s.storeName} admin</span>
          <button onClick={() => void signOut()} aria-label="Sign out" className="rounded-full p-2 hover:bg-brand-50"><LogOut className="h-5 w-5" /></button>
        </div>
        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
            <div className="absolute inset-y-0 left-0 flex w-72 flex-col bg-white">
              <div className="flex h-14 items-center justify-between border-b border-line px-4">
                <span className="font-semibold">Menu</span>
                <button onClick={() => setOpen(false)} aria-label="Close menu"><X className="h-5 w-5" /></button>
              </div>
              {nav}
            </div>
          </div>
        )}
        <main className="mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

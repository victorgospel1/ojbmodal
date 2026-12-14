"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "convex/react";
import { Check, PackageSearch } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { dateTime, naira, STATUS_LABEL, STATUS_STYLE } from "@/lib/format";

const STEPS = ["paid", "processing", "shipped", "delivered"] as const;

function Tracker() {
  const sp = useSearchParams();
  const [form, setForm] = useState({ orderNumber: sp.get("order") ?? "", contact: "" });
  const [submitted, setSubmitted] = useState<{ orderNumber: string; contact: string } | null>(null);
  const result = useQuery(api.orders.track, submitted ?? "skip");

  return (
    <div className="container-x max-w-2xl py-8 sm:py-12">
      <div className="mb-6 text-center">
        <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand"><PackageSearch className="h-7 w-7" /></span>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Track your order</h1>
        <p className="mt-1 text-sm text-muted">Enter your order number and the email or phone number you used at checkout.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted({ orderNumber: form.orderNumber.trim(), contact: form.contact.trim() });
        }}
        className="card space-y-4 p-5"
      >
        <div>
          <label className="label" htmlFor="on">Order number</label>
          <input id="on" className="input font-mono uppercase" placeholder="OJB-XXXXXXXX" required maxLength={20} value={form.orderNumber} onChange={(e) => setForm({ ...form, orderNumber: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="ct">Email or phone number</label>
          <input id="ct" className="input" placeholder="you@example.com or 08012345678" required maxLength={120} value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} />
        </div>
        <button className="btn-primary w-full py-3" type="submit">Track order</button>
      </form>

      {submitted && result === undefined && <div className="skeleton mt-6 h-48" />}
      {submitted && result === null && (
        <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-center text-sm font-medium text-sale">
          We couldn&apos;t find an order with those details. Please check and try again.
        </p>
      )}
      {result && (
        <div className="card mt-6 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-muted">Order</p>
              <p className="font-mono text-lg font-semibold">{result.orderNumber}</p>
              <p className="text-xs text-muted">Placed {dateTime(result.createdAt)} · Deliver to {result.state}</p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLE[result.status]}`}>{STATUS_LABEL[result.status]}</span>
          </div>

          {result.status === "pending" ? (
            <p className="mt-5 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Payment has not been confirmed for this order yet.</p>
          ) : result.status === "cancelled" ? (
            <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-sale">This order was cancelled.</p>
          ) : (
            <ol className="mt-6 grid grid-cols-4 gap-2" aria-label="Order progress">
              {STEPS.map((s, i) => {
                const reached = STEPS.indexOf(result.status as (typeof STEPS)[number]) >= i;
                return (
                  <li key={s} className="flex flex-col items-center text-center">
                    <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${reached ? "bg-brand text-white" : "bg-tile text-muted"}`}>
                      {reached ? <Check className="h-4 w-4" /> : i + 1}
                    </span>
                    <span className={`mt-1.5 text-[11px] font-medium ${reached ? "text-ink" : "text-muted"}`}>{STATUS_LABEL[s]}</span>
                  </li>
                );
              })}
            </ol>
          )}

          <ul className="mt-6 divide-y divide-line text-sm">
            {result.items.map((i, k) => (
              <li key={k} className="flex justify-between gap-3 py-2.5">
                <span>{i.name}{i.variantLabel ? ` (${i.variantLabel})` : ""} × {i.qty}</span>
                <span className="font-medium">{naira(i.price * i.qty)}</span>
              </li>
            ))}
            <li className="flex justify-between py-2.5 font-semibold"><span>Total</span><span>{naira(result.total)}</span></li>
          </ul>
        </div>
      )}
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense fallback={<div className="container-x py-12"><div className="skeleton h-64" /></div>}>
      <Tracker />
    </Suspense>
  );
}

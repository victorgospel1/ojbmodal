"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { AlertTriangle, Banknote, PackageCheck, ShoppingBag, TrendingUp } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { dateTime, naira } from "@/lib/format";
import { PageTitle, Panel, StatusBadge } from "./ui";
import { m, staggerItem, staggerProps } from "@/components/motion";
import { PASTELS } from "@/lib/pastel";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function SalesChart({ daily }: { daily: { from: number; revenue: number; orders: number }[] }) {
  if (daily.length === 0) return <p className="py-6 text-center text-sm text-muted">Chart will appear once your Convex functions are updated (run npx convex dev).</p>;
  const max = Math.max(...daily.map((d) => d.revenue), 1);
  const total = daily.reduce((s, d) => s + d.revenue, 0);
  return (
    <div>
      <p className="-mt-2 mb-4 text-2xl font-semibold tracking-tight">{naira(total)} <span className="text-xs font-medium text-muted">this week</span></p>
      <m.div {...staggerProps} className="flex h-40 items-end gap-2 sm:gap-3">
        {daily.map((d, i) => {
          const day = DAYS[new Date(d.from + 3_600_000).getUTCDay()];
          const h = Math.max(d.revenue > 0 ? 6 : 2, Math.round((d.revenue / max) * 100));
          const last = i === daily.length - 1;
          return (
            <m.div key={d.from} variants={staggerItem} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5" title={`${day}: ${naira(d.revenue)} (${d.orders} orders)`}>
              <span className="text-[10px] font-semibold text-muted opacity-0 transition group-hover:opacity-100">{d.revenue > 0 ? naira(d.revenue) : "–"}</span>
              <div className="w-full rounded-t-2xl rounded-b-md transition group-hover:opacity-80" style={{ height: `${h}%`, background: last ? "#141414" : PASTELS[i % PASTELS.length] }} />
              <span className={`text-[11px] ${last ? "font-semibold" : "text-muted"}`}>{last ? "Today" : day}</span>
            </m.div>
          );
        })}
      </m.div>
    </div>
  );
}

export default function AdminOverview() {
  const s = useQuery(api.admin.stats);
  if (!s) return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-28" />)}</div>;

  const cards = [
    { label: "Today's sales", value: naira(s.todayRevenue), icon: Banknote, sub: `${s.todayOrders} paid order${s.todayOrders === 1 ? "" : "s"} today` },
    { label: "Orders to fulfil", value: String(s.awaitingFulfilment), icon: PackageCheck, sub: "Paid or processing" },
    { label: "Total revenue", value: naira(s.totalRevenue), icon: TrendingUp, sub: `${s.totalOrders} paid orders overall` },
    { label: "Products", value: String(s.productCount), icon: ShoppingBag, sub: `${s.low.length} low on stock` },
  ];

  return (
    <>
      <PageTitle
        title="Overview"
        sub="How your store is doing"
        action={
          <div className="flex gap-2">
            <Link href="/admin/products/new" className="btn-primary">+ Add product</Link>
            <Link href="/admin/orders" className="btn-outline">View orders</Link>
          </div>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, sub }, i) => (
          <div key={label} className="rounded-3xl p-5" style={{ background: PASTELS[i] }}>
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-ink/70">{label}</p>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-white"><Icon className="h-4 w-4" /></span>
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight">{value}</p>
            <p className="mt-0.5 text-xs text-ink/60">{sub}</p>
          </div>
        ))}
      </div>

      {s.awaitingFulfilment > 0 && (
        <Link href="/admin/orders" className="mt-4 flex items-center justify-between gap-3 rounded-3xl bg-ink px-5 py-4 text-white transition hover:bg-black">
          <span className="flex items-center gap-3 text-sm font-semibold">
            <PackageCheck className="h-5 w-5" />
            {s.awaitingFulfilment} order{s.awaitingFulfilment === 1 ? "" : "s"} paid and waiting to be packed
          </span>
          <span className="text-sm font-semibold underline underline-offset-4">Open orders →</span>
        </Link>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Sales, last 7 days">
          <SalesChart daily={s.daily ?? []} />
        </Panel>
        <Panel title="Best sellers">
          {(s.best ?? []).length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">Your top products will show here after the first sales.</p>
          ) : (
            <ol className="space-y-3">
              {(s.best ?? []).map((p, i) => (
                <li key={p._id}>
                  <Link href={`/admin/products/${p._id}`} className="flex items-center gap-3 text-sm hover:opacity-80">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold" style={{ background: PASTELS[i % PASTELS.length] }}>{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
                    <span className="shrink-0 text-xs text-muted">{p.sold} sold</span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Recent orders">
          {s.recent.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">No orders yet. They will appear here the moment customers check out.</p>
          ) : (
            <ul className="divide-y divide-line">
              {s.recent.map((o) => (
                <li key={o._id}>
                  <Link href={`/admin/orders/${o._id}`} className="flex items-center justify-between gap-3 py-3 hover:bg-brand-50/50">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{o.name} <span className="font-mono text-xs font-normal text-muted">{o.orderNumber}</span></p>
                      <p className="text-xs text-muted">{dateTime(o.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={o.status} />
                      <span className="w-24 text-right text-sm font-semibold">{naira(o.total)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Low-stock alerts">
          {s.low.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">All products are well stocked.</p>
          ) : (
            <ul className="divide-y divide-line">
              {s.low.map((p) => (
                <li key={p._id}>
                  <Link href={`/admin/products/${p._id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:text-brand">
                    <span className="flex min-w-0 items-center gap-2"><AlertTriangle className={`h-4 w-4 shrink-0 ${p.stock === 0 ? "text-sale" : "text-amber-500"}`} /><span className="truncate">{p.name}</span></span>
                    <span className={`shrink-0 font-semibold ${p.stock === 0 ? "text-sale" : "text-amber-600"}`}>{p.stock === 0 ? "Out of stock" : `${p.stock} left`}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}

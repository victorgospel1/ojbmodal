"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { AlertTriangle, Download } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { dateTime, naira, STATUS_LABEL } from "@/lib/format";
import { PageTitle, StatusBadge, Table } from "../ui";

const STATUSES = ["pending", "paid", "processing", "shipped", "delivered", "cancelled"] as const;

export default function AdminOrders() {
  const [status, setStatus] = useState<(typeof STATUSES)[number] | "all">("all");
  const [q, setQ] = useState("");
  const orders = useQuery(api.orders.adminList, {});
  const counts: Record<string, number> = {};
  for (const o of orders ?? []) counts[o.status] = (counts[o.status] ?? 0) + 1;
  const list = (orders ?? []).filter((o) => status === "all" || o.status === status).filter((o) => {
    const t = q.trim().toLowerCase();
    return !t || o.orderNumber.toLowerCase().includes(t) || o.name.toLowerCase().includes(t) || o.phone.includes(t);
  });

  function exportCsv() {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [["Order", "Date", "Customer", "Phone", "State", "Items", "Total (NGN)", "Status"], ...list.map((o) => [o.orderNumber, new Date(o.createdAt).toISOString().slice(0, 16).replace("T", " "), o.name, o.phone, o.state, o.itemCount, o.total, STATUS_LABEL[o.status] ?? o.status])];
    const blob = new Blob(["\uFEFF" + rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <>
      <PageTitle title="Orders" sub={orders ? `${list.length} shown · newest first (latest 500)` : "Newest first (latest 500)"} action={<button type="button" onClick={exportCsv} disabled={list.length === 0} className="btn-outline"><Download className="h-4 w-4" /> Export CSV</button>} />
      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Filter by status">
        {(["all", ...STATUSES] as const).map((s) => (
          <button key={s} role="tab" aria-selected={status === s} onClick={() => setStatus(s)} className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${status === s ? "bg-brand text-white" : "bg-white text-ink ring-1 ring-line hover:ring-brand"}`}>
            {s === "all" ? "All" : STATUS_LABEL[s]}
            <span className={`ml-1.5 text-xs ${status === s ? "text-white/70" : "text-muted"}`}>{s === "all" ? orders?.length ?? 0 : counts[s] ?? 0}</span>
          </button>
        ))}
      </div>
      <input className="input mb-4 max-w-sm" placeholder="Search order no., name or phone…" aria-label="Search orders" value={q} onChange={(e) => setQ(e.target.value)} />
      {!orders ? (
        <div className="skeleton h-64" />
      ) : (
        <Table head={["Order", "Customer", "Date", "Items", "Total", "Status"]} empty={list.length === 0 ? "No orders match." : undefined}>
          {list.map((o) => (
            <tr key={o._id} className="hover:bg-brand-50/40">
              <td className="px-4 py-3 font-mono text-xs font-semibold"><Link href={`/admin/orders/${o._id}`} className="text-brand hover:underline">{o.orderNumber}</Link></td>
              <td className="px-4 py-3"><p className="font-medium">{o.name}</p><p className="text-xs text-muted">{o.phone} · {o.state}</p></td>
              <td className="px-4 py-3 text-muted">{dateTime(o.createdAt)}</td>
              <td className="px-4 py-3">{o.itemCount}</td>
              <td className="px-4 py-3 font-semibold">{naira(o.total)}</td>
              <td className="px-4 py-3"><div className="flex items-center gap-2"><StatusBadge status={o.status} />{o.stockIssue && <span title="Stock was short when payment arrived — check this order"><AlertTriangle className="h-4 w-4 text-amber-500" /></span>}</div></td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}

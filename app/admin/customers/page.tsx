"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { ChevronDown } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { dateTime, naira } from "@/lib/format";
import { PageTitle, StatusBadge, Table } from "../ui";

function History({ customerId }: { customerId: Id<"customers"> }) {
  const orders = useQuery(api.customers.orders, { customerId });
  if (!orders) return <div className="skeleton h-12" />;
  return (
    <ul className="divide-y divide-line text-sm">
      {orders.map((o) => (
        <li key={o._id} className="flex items-center justify-between gap-3 py-2">
          <Link href={`/admin/orders/${o._id}`} className="font-mono text-xs font-semibold text-brand hover:underline">{o.orderNumber}</Link>
          <span className="text-xs text-muted">{dateTime(o.createdAt)}</span>
          <StatusBadge status={o.status} />
          <span className="w-24 text-right font-semibold">{naira(o.total)}</span>
        </li>
      ))}
    </ul>
  );
}

export default function AdminCustomers() {
  const customers = useQuery(api.customers.adminList);
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const list = (customers ?? []).filter((c) => {
    const t = q.trim().toLowerCase();
    return !t || c.name.toLowerCase().includes(t) || c.email.includes(t) || c.phone.includes(t);
  });

  return (
    <>
      <PageTitle title="Customers" sub="Customers who have completed at least one paid order" />
      <input className="input mb-4 max-w-sm" placeholder="Search name, email or phone…" aria-label="Search customers" value={q} onChange={(e) => setQ(e.target.value)} />
      {!customers ? (
        <div className="skeleton h-64" />
      ) : (
        <Table head={["Customer", "Contact", "Orders", "Total spent", ""]} empty={list.length === 0 ? "No customers yet." : undefined}>
          {list.map((c) => (
            <>
              <tr key={c._id} className="cursor-pointer hover:bg-brand-50/40" onClick={() => setOpen(open === c._id ? null : c._id)}>
                <td className="px-4 py-3 font-medium">{c.name}</td>
                <td className="px-4 py-3 text-muted"><p>{c.email}</p><p className="text-xs">{c.phone}</p></td>
                <td className="px-4 py-3">{c.orderCount}</td>
                <td className="px-4 py-3 font-semibold">{naira(c.totalSpent)}</td>
                <td className="px-4 py-3 text-right"><ChevronDown className={`ml-auto h-4 w-4 transition ${open === c._id ? "rotate-180" : ""}`} aria-label="Show order history" /></td>
              </tr>
              {open === c._id && (
                <tr key={`${c._id}-h`}>
                  <td colSpan={5} className="bg-tile/50 px-6 py-3"><History customerId={c._id} /></td>
                </tr>
              )}
            </>
          ))}
        </Table>
      )}
    </>
  );
}

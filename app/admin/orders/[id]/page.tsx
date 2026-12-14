"use client";

import { useParams } from "next/navigation";
import Image from "next/image";
import { useMutation, useQuery } from "convex/react";
import { AlertTriangle, ImageIcon, Printer } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { dateTime, naira, STATUS_LABEL, waLink } from "@/lib/format";
import { errMsg } from "@/lib/errors";
import { BackLink, Notice, PageTitle, Panel, StatusBadge, useAction } from "../../ui";

const FLOW = ["paid", "processing", "shipped", "delivered", "cancelled"] as const;

export default function AdminOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const order = useQuery(api.orders.adminGet, { id: id as Id<"orders"> });
  const updateStatus = useMutation(api.orders.updateStatus);
  const { busy, msg, setMsg, run } = useAction();

  if (order === undefined) return <div className="skeleton h-96" />;
  if (order === null) return <p className="text-sm text-muted">Order not found.</p>;

  const locked = order.status === "pending" || order.status === "cancelled";

  return (
    <>
      <div className="no-print">
        <BackLink href="/admin/orders">Orders</BackLink>
        <PageTitle
          title={order.orderNumber}
          sub={`Placed ${dateTime(order._creationTime)}`}
          action={<button className="btn-outline" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print invoice</button>}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* The printable invoice */}
        <div id="invoice" className="space-y-6">
          <Panel>
            <div className="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
              <div>
                <p className="text-lg font-semibold text-brand-dark">{order.storeName}</p>
                <p className="text-xs text-muted">{order.storeAddress}</p>
                <p className="text-xs text-muted">{order.storePhone} · {order.storeEmail}</p>
              </div>
              <div className="text-right">
                <p className="text-xs uppercase tracking-wide text-muted">Invoice / Receipt</p>
                <p className="font-mono font-semibold">{order.orderNumber}</p>
                <p className="text-xs text-muted">{dateTime(order._creationTime)}</p>
                <div className="mt-1"><StatusBadge status={order.status} /></div>
              </div>
            </div>

            <div className="mb-5 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase text-muted">Bill / deliver to</p>
                <p className="mt-1 font-semibold">{order.name}</p>
                <p>{order.address}</p>
                <p>{order.lga}, {order.state}</p>
                <p>{order.phone}</p>
                <p>{order.email}</p>
              </div>
              {order.notes && (
                <div>
                  <p className="text-xs font-semibold uppercase text-muted">Delivery note</p>
                  <p className="mt-1">{order.notes}</p>
                </div>
              )}
            </div>

            <table className="w-full text-sm">
              <thead className="border-b border-line text-left text-xs uppercase text-muted">
                <tr><th className="py-2">Item</th><th className="py-2 text-right">Price</th><th className="py-2 text-right">Qty</th><th className="py-2 text-right">Total</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {order.items.map((i, k) => (
                  <tr key={k}>
                    <td className="py-3">
                      <div className="flex items-center gap-3">
                        <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-tile no-print">
                          {i.image ? <Image src={i.image} alt="" fill sizes="40px" className="object-cover" /> : <ImageIcon className="h-4 w-4 text-muted" />}
                        </span>
                        <span>{i.name}{i.variantLabel && <span className="block text-xs text-muted">{i.variantLabel}</span>}</span>
                      </div>
                    </td>
                    <td className="py-3 text-right">{naira(i.price)}</td>
                    <td className="py-3 text-right">{i.qty}</td>
                    <td className="py-3 text-right font-medium">{naira(i.price * i.qty)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <dl className="ml-auto mt-4 w-full max-w-xs space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{naira(order.subtotal)}</dd></div>
              {order.discount > 0 && <div className="flex justify-between text-ok"><dt>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</dt><dd>-{naira(order.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{order.deliveryFee === 0 ? "Free" : naira(order.deliveryFee)}</dd></div>
              <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><dt>Total</dt><dd>{naira(order.total)}</dd></div>
            </dl>
            {order.paidAt && <p className="mt-4 text-xs text-muted">Paid via Paystack on {dateTime(order.paidAt)} · Ref {order.reference}</p>}
          </Panel>
        </div>

        <div className="space-y-6 no-print">
          <Panel title="Order status">
            <div className="mb-3 flex items-center gap-2"><StatusBadge status={order.status} /></div>
            {order.status === "pending" ? (
              <p className="text-sm text-muted">Awaiting payment. This order becomes <strong>Paid</strong> automatically once Paystack confirms the payment — it can&apos;t be set by hand.</p>
            ) : order.status === "cancelled" ? (
              <p className="text-sm text-muted">This order is cancelled and can&apos;t be changed.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {FLOW.map((s) => (
                  <button
                    key={s}
                    disabled={busy || s === order.status}
                    onClick={() => {
                      if (s === "cancelled" && !confirm("Cancel this order? Stock will be returned. Refund the customer from your Paystack dashboard.")) return;
                      void run(() => updateStatus({ id: order._id, status: s }), `Status set to ${STATUS_LABEL[s]}`, errMsg);
                    }}
                    className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${s === order.status ? "border-brand bg-brand text-white" : s === "cancelled" ? "border-line text-sale hover:bg-red-50" : "border-line hover:border-brand"} disabled:cursor-default`}
                  >
                    {STATUS_LABEL[s]}
                  </button>
                ))}
              </div>
            )}
            {msg && <div className="mt-3"><Notice kind={msg.kind} onDone={() => setMsg(null)}>{msg.text}</Notice></div>}
            {locked && order.status === "cancelled" && order.paidAt && <p className="mt-3 text-xs text-muted">Remember to refund this payment from your Paystack dashboard.</p>}
          </Panel>

          {order.stockIssue && (
            <div className="flex gap-2 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <p>Stock was lower than the quantity ordered when this payment arrived. Check availability and contact the customer if needed.</p>
            </div>
          )}

          <Panel title="Contact customer">
            <div className="flex flex-col gap-2 text-sm">
              <a className="btn-outline" href={waLink(order.phone.replace(/^0/, "234").replace(/\D/g, ""), `Hello ${order.name}, this is ${order.storeName} about your order ${order.orderNumber}.`)} target="_blank" rel="noopener noreferrer">WhatsApp {order.phone}</a>
              <a className="btn-outline" href={`mailto:${order.email}?subject=${encodeURIComponent(`Your order ${order.orderNumber}`)}`}>Email {order.email}</a>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}

"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { errMsg } from "@/lib/errors";
import { naira } from "@/lib/format";
import { Notice, PageTitle, Panel, Table, useAction } from "../ui";

type Form = { id?: Id<"coupons">; code: string; type: "percent" | "fixed"; value: string; min: string; maxUses: string; expires: string; active: boolean };
const blank: Form = { code: "", type: "percent", value: "10", min: "", maxUses: "", expires: "", active: true };

export default function AdminCoupons() {
  const coupons = useQuery(api.coupons.adminList);
  const save = useMutation(api.coupons.save);
  const remove = useMutation(api.coupons.remove);
  const [f, setF] = useState<Form>(blank);
  const { busy, msg, setMsg, run } = useAction();

  return (
    <>
      <PageTitle title="Coupons" sub="Customers enter these at checkout. Discounts are verified on the server." />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {!coupons ? (
          <div className="skeleton h-48" />
        ) : (
          <Table head={["Code", "Discount", "Used", "Status", ""]} empty={coupons.length === 0 ? "No coupons yet." : undefined}>
            {coupons.map((c) => (
              <tr key={c._id}>
                <td className="px-4 py-3 font-mono font-semibold">{c.code}</td>
                <td className="px-4 py-3">
                  {c.type === "percent" ? `${c.value}% off` : `${naira(c.value)} off`}
                  {c.minSubtotal ? <span className="block text-xs text-muted">min. {naira(c.minSubtotal)}</span> : null}
                  {c.expiresAt ? <span className="block text-xs text-muted">until {new Date(c.expiresAt).toLocaleDateString("en-NG")}</span> : null}
                </td>
                <td className="px-4 py-3">{c.usedCount}{c.maxUses ? ` / ${c.maxUses}` : ""}</td>
                <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.active ? "bg-green-50 text-ok" : "bg-tile text-muted"}`}>{c.active ? "Active" : "Off"}</span></td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <button aria-label={`Edit ${c.code}`} className="rounded-full p-2 hover:bg-brand-50" onClick={() => setF({ id: c._id, code: c.code, type: c.type, value: String(c.value), min: c.minSubtotal ? String(c.minSubtotal) : "", maxUses: c.maxUses ? String(c.maxUses) : "", expires: c.expiresAt ? new Date(c.expiresAt).toISOString().slice(0, 10) : "", active: c.active })}><Pencil className="h-4 w-4" /></button>
                    <button aria-label={`Delete ${c.code}`} className="rounded-full p-2 text-sale hover:bg-red-50" onClick={() => confirm(`Delete coupon ${c.code}?`) && void run(() => remove({ id: c._id }), "Coupon deleted", errMsg)}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        )}

        <Panel title={f.id ? "Edit coupon" : "New coupon"} className="h-fit">
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await run(
                () =>
                  save({
                    id: f.id,
                    code: f.code,
                    type: f.type,
                    value: Number(f.value),
                    minSubtotal: f.min ? Number(f.min) : undefined,
                    maxUses: f.maxUses ? Number(f.maxUses) : undefined,
                    expiresAt: f.expires ? new Date(`${f.expires}T23:59:59+01:00`).getTime() : undefined,
                    active: f.active,
                  }),
                "Coupon saved",
                errMsg,
              );
              if (ok) setF(blank);
            }}
          >
            <div>
              <label className="label" htmlFor="cc">Code</label>
              <input id="cc" className="input font-mono uppercase" required maxLength={20} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} placeholder="WELCOME10" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="ct">Type</label>
                <select id="ct" className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as Form["type"] })}>
                  <option value="percent">Percent (%)</option>
                  <option value="fixed">Fixed (₦)</option>
                </select>
              </div>
              <div>
                <label className="label" htmlFor="cv">Value</label>
                <input id="cv" className="input" required inputMode="numeric" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value.replace(/\D/g, "") })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="cm">Min. spend (₦)</label>
                <input id="cm" className="input" inputMode="numeric" value={f.min} onChange={(e) => setF({ ...f, min: e.target.value.replace(/\D/g, "") })} placeholder="Optional" />
              </div>
              <div>
                <label className="label" htmlFor="cu">Max uses</label>
                <input id="cu" className="input" inputMode="numeric" value={f.maxUses} onChange={(e) => setF({ ...f, maxUses: e.target.value.replace(/\D/g, "") })} placeholder="Unlimited" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="ce">Expires on (optional)</label>
              <input id="ce" type="date" className="input" value={f.expires} onChange={(e) => setF({ ...f, expires: e.target.value })} />
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[var(--color-brand)]" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Active</label>
            {msg && <Notice kind={msg.kind} onDone={() => setMsg(null)}>{msg.text}</Notice>}
            <div className="flex gap-2">
              <button className="btn-primary flex-1" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : f.id ? "Save coupon" : "Create coupon"}</button>
              {f.id && <button type="button" className="btn-outline" onClick={() => setF(blank)}>Cancel</button>}
            </div>
          </form>
        </Panel>
      </div>
    </>
  );
}

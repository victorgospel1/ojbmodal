"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Loader2 } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { errMsg } from "@/lib/errors";
import { naira } from "@/lib/format";
import { Notice, PageTitle, Panel, useAction } from "../ui";

function RateRow({ state, fee, defaultFee }: { state: string; fee: number | null; defaultFee: number }) {
  const setRate = useMutation(api.delivery.setRate);
  const [val, setVal] = useState(fee === null ? "" : String(fee));
  const [err, setErr] = useState("");
  useEffect(() => setVal(fee === null ? "" : String(fee)), [fee]);

  async function commit() {
    const next = val.trim() === "" ? null : Number(val);
    if ((next === null && fee === null) || next === fee) return;
    setErr("");
    try {
      await setRate({ state, fee: next });
    } catch (e) {
      setErr(errMsg(e));
    }
  }

  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-white px-3 py-2">
      <span className="flex-1 text-sm font-medium">{state}</span>
      <div className="relative w-32">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">₦</span>
        <input
          className="input py-1.5 pl-7"
          inputMode="numeric"
          aria-label={`Delivery fee for ${state}`}
          placeholder={String(defaultFee)}
          value={val}
          onChange={(e) => setVal(e.target.value.replace(/\D/g, ""))}
          onBlur={() => void commit()}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        />
      </div>
      {err && <span className="text-xs text-sale">{err}</span>}
    </div>
  );
}

export default function AdminDelivery() {
  const data = useQuery(api.delivery.adminList);
  const settings = useQuery(api.settings.get);
  const updateSettings = useMutation(api.settings.update);
  const [fee, setFee] = useState("");
  const [threshold, setThreshold] = useState("");
  const { busy, msg, setMsg, run } = useAction();

  useEffect(() => {
    if (data) {
      setFee(String(data.defaultFee));
      setThreshold(String(data.threshold));
    }
  }, [data]);

  if (!data || !settings) return <div className="skeleton h-96" />;

  return (
    <>
      <PageTitle title="Delivery settings" sub="Delivery is calculated by the customer's state and checked again on the server" />
      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <Panel title="Defaults" className="h-fit">
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void run(
                () =>
                  updateSettings({
                    storeName: settings.storeName,
                    logoId: settings.logoId ?? undefined,
                    email: settings.email,
                    phone: settings.phone,
                    whatsapp: settings.whatsapp,
                    address: settings.address,
                    bannerText: settings.bannerText,
                    instagram: settings.instagram || undefined,
                    defaultDeliveryFee: Number(fee) || 0,
                    freeDeliveryThreshold: Number(threshold) || 0,
                  }),
                "Delivery settings saved",
                errMsg,
              );
            }}
          >
            <div>
              <label className="label" htmlFor="df">Default delivery fee (₦)</label>
              <input id="df" className="input" inputMode="numeric" value={fee} onChange={(e) => setFee(e.target.value.replace(/\D/g, ""))} />
              <p className="mt-1 text-xs text-muted">Used for any state without its own fee.</p>
            </div>
            <div>
              <label className="label" htmlFor="ft">Free delivery above (₦)</label>
              <input id="ft" className="input" inputMode="numeric" value={threshold} onChange={(e) => setThreshold(e.target.value.replace(/\D/g, ""))} />
              <p className="mt-1 text-xs text-muted">{Number(threshold) > 0 ? `Orders of ${naira(Number(threshold))} or more ship free.` : "0 = free delivery is switched off."}</p>
            </div>
            {msg && <Notice kind={msg.kind} onDone={() => setMsg(null)}>{msg.text}</Notice>}
            <button className="btn-primary w-full" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save defaults"}</button>
          </form>
        </Panel>

        <Panel title="Fee per state">
          <p className="mb-3 text-xs text-muted">Leave a state empty to use the default fee. Type a fee and press Enter or click away to save. Use 0 for free delivery to that state.</p>
          <div className="grid gap-2 md:grid-cols-2">
            {data.states.map((s) => <RateRow key={s.state} state={s.state} fee={s.fee} defaultFee={data.defaultFee} />)}
          </div>
        </Panel>
      </div>
    </>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { STATUS_LABEL, STATUS_STYLE } from "@/lib/format";

export function PageTitle({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Panel({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-6 ${className}`}>
      {title && <h2 className="mb-4 text-sm font-semibold">{title}</h2>}
      {children}
    </section>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[status] ?? "bg-tile"}`}>{STATUS_LABEL[status] ?? status}</span>;
}

export function Table({ head, children, empty }: { head: string[]; children: ReactNode; empty?: string }) {
  return (
    <div className="overflow-x-auto rounded-3xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="border-b border-line bg-brand-50/70 text-xs uppercase tracking-wide text-muted">
          <tr>{head.map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
      {empty && <p className="p-8 text-center text-sm text-muted">{empty}</p>}
    </div>
  );
}

export function Notice({ kind, children, onDone }: { kind: "ok" | "error"; children: ReactNode; onDone?: () => void }) {
  useEffect(() => {
    if (kind !== "ok" || !onDone) return;
    const t = setTimeout(onDone, 3500);
    return () => clearTimeout(t);
  }, [kind, onDone]);
  return (
    <p role={kind === "error" ? "alert" : "status"} className={`rounded-xl p-3 text-sm font-medium ${kind === "ok" ? "bg-green-50 text-ok" : "bg-red-50 text-sale"}`}>
      {children}
    </p>
  );
}

/** Small helper for "do async thing, show success/error" buttons. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  async function run(fn: () => Promise<unknown>, okText = "Saved", errFn?: (e: unknown) => string) {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      setMsg({ kind: "ok", text: okText });
      return true;
    } catch (e) {
      setMsg({ kind: "error", text: errFn ? errFn(e) : "Something went wrong" });
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, msg, setMsg, run };
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="mb-3 inline-block text-sm text-muted hover:text-brand">← {children}</Link>;
}

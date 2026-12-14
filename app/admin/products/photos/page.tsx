"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { ArrowLeft, Check, ImagePlus, Loader2, X } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { errMsg } from "@/lib/errors";
import { ALLOWED, MAX_BYTES, useUpload } from "@/lib/upload";
import { Notice, PageTitle } from "../../ui";

type Row = { key: string; file: File; url: string; productId: string; state: "ready" | "uploading" | "done" | "error"; msg?: string };

const norm = (s: string) => s.toLowerCase().replace(/\.[a-z0-9]+$/, "").replace(/[\s_\-.()]+\d{1,2}$/, "").replace(/[^a-z0-9]+/g, " ").trim();
const tokens = (s: string) => new Set(norm(s).split(" ").filter((t) => t.length > 1));

/** Best product for a file name: exact name, then name contained either way, then most shared words. */
function match(fileName: string, products: { _id: string; name: string }[]): string {
  const f = norm(fileName);
  if (!f) return "";
  let best = "";
  let bestScore = 0;
  const ft = tokens(fileName);
  for (const p of products) {
    const n = norm(p.name);
    let score = 0;
    if (n === f) score = 100;
    else if (n.includes(f) || f.includes(n)) score = 60 + Math.min(n.length, f.length);
    else {
      const pt = tokens(p.name);
      const shared = [...ft].filter((t) => pt.has(t)).length;
      score = (shared / Math.max(ft.size, pt.size)) * 50;
    }
    if (score > bestScore) {
      bestScore = score;
      best = p._id;
    }
  }
  return bestScore >= 25 ? best : "";
}

export default function BulkPhotos() {
  const products = useQuery(api.products.adminList);
  const upload = useUpload();
  const addImages = useMutation(api.products.addImages);
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const list = useMemo(() => (products ?? []).map((p) => ({ _id: p._id as string, name: p.name })), [products]);

  function pick(files: FileList | null) {
    if (!files || !products) return;
    setErr("");
    const next: Row[] = [];
    for (const file of Array.from(files)) {
      if (!ALLOWED.includes(file.type)) { setErr(`"${file.name}" skipped: use JPG, PNG, WebP or AVIF.`); continue; }
      if (file.size > MAX_BYTES) { setErr(`"${file.name}" skipped: larger than 5MB.`); continue; }
      next.push({ key: `${file.name}-${file.size}-${Math.random()}`, file, url: URL.createObjectURL(file), productId: match(file.name, list), state: "ready" });
    }
    setRows((r) => [...r, ...next]);
    if (input.current) input.current.value = "";
  }

  const setRow = (key: string, patch: Partial<Row>) => setRows((r) => r.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const ready = rows.filter((r) => r.productId && (r.state === "ready" || r.state === "error"));

  async function run() {
    setBusy(true);
    setErr("");
    // group by product so each product gets one update (keeps the 8-image limit check simple)
    const groups = new Map<string, Row[]>();
    for (const r of ready) groups.set(r.productId, [...(groups.get(r.productId) ?? []), r]);
    for (const [productId, items] of groups) {
      const ids: Id<"_storage">[] = [];
      const ok: Row[] = [];
      for (const r of items) {
        setRow(r.key, { state: "uploading", msg: undefined });
        try {
          ids.push(await upload(r.file));
          ok.push(r);
        } catch (e) {
          setRow(r.key, { state: "error", msg: errMsg(e) });
        }
      }
      if (ids.length === 0) continue;
      try {
        await addImages({ id: productId as Id<"products">, images: ids });
        for (const r of ok) setRow(r.key, { state: "done" });
      } catch (e) {
        for (const r of ok) setRow(r.key, { state: "error", msg: errMsg(e) });
      }
    }
    setBusy(false);
  }

  return (
    <>
      <Link href="/admin/products" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><ArrowLeft className="h-4 w-4" /> Products</Link>
      <PageTitle title="Bulk photo upload" sub="Pick many photos at once. Each is matched to a product by its file name, and you can change any match." />
      {err && <div className="mb-4"><Notice kind="error">{err}</Notice></div>}

      <button type="button" onClick={() => input.current?.click()} disabled={!products || busy} className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-white py-10 text-sm text-muted transition hover:border-brand hover:text-brand disabled:opacity-60">
        {products ? <ImagePlus className="h-7 w-7" /> : <Loader2 className="h-7 w-7 animate-spin" />}
        <span className="font-medium text-ink">Choose photos</span>
        <span>Name them like the product, e.g. <b>pearl-hair-clips.jpg</b>. Extra photos: <b>pearl-hair-clips-2.jpg</b></span>
      </button>
      <input ref={input} type="file" accept={ALLOWED.join(",")} multiple hidden onChange={(e) => pick(e.target.files)} />

      {rows.length > 0 && (
        <>
          <ul className="mt-5 divide-y divide-line overflow-hidden rounded-2xl bg-white ring-1 ring-line">
            {rows.map((r) => (
              <li key={r.key} className="flex items-center gap-3 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.url} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs text-muted">{r.file.name}</p>
                  <select value={r.productId} disabled={busy || r.state === "done"} onChange={(e) => setRow(r.key, { productId: e.target.value })} aria-label={`Product for ${r.file.name}`} className="input mt-1 py-1.5 text-sm">
                    <option value="">No match, skip this photo</option>
                    {list.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                  </select>
                  {r.msg && <p className="mt-1 text-xs text-red-600">{r.msg}</p>}
                </div>
                <div className="w-8 shrink-0 text-center">
                  {r.state === "uploading" && <Loader2 className="mx-auto h-5 w-5 animate-spin" />}
                  {r.state === "done" && <Check className="mx-auto h-5 w-5 text-green-600" />}
                  {(r.state === "ready" || r.state === "error") && !busy && (
                    <button type="button" aria-label="Remove" onClick={() => setRows((x) => x.filter((y) => y.key !== r.key))} className="text-muted hover:text-ink"><X className="mx-auto h-5 w-5" /></button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center gap-3">
            <button type="button" onClick={run} disabled={busy || ready.length === 0} className="btn-primary">
              {busy ? "Uploading…" : `Upload ${ready.length} photo${ready.length === 1 ? "" : "s"}`}
            </button>
            <span className="text-sm text-muted">{rows.filter((r) => !r.productId && r.state !== "done").length} without a match</span>
          </div>
        </>
      )}
    </>
  );
}

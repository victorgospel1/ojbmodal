"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { Eye, EyeOff, ImageIcon, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { naira } from "@/lib/format";
import { errMsg } from "@/lib/errors";
import { Notice, PageTitle, Table } from "../ui";

export default function AdminProducts() {
  const products = useQuery(api.products.adminList);
  const toggle = useMutation(api.products.toggle);
  const remove = useMutation(api.products.remove);
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const [view, setView] = useState<"all" | "published" | "draft" | "low">("all");

  const all = products ?? [];
  const tabs = [
    { k: "all", label: "All", n: all.length },
    { k: "published", label: "Published", n: all.filter((p) => p.status === "published").length },
    { k: "draft", label: "Drafts", n: all.filter((p) => p.status !== "published").length },
    { k: "low", label: "Low / out of stock", n: all.filter((p) => p.stock <= 5).length },
  ] as const;
  const list = all
    .filter((p) => view === "all" || (view === "published" ? p.status === "published" : view === "draft" ? p.status !== "published" : p.stock <= 5))
    .filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()));

  async function guard(fn: () => Promise<unknown>) {
    setErr("");
    try {
      await fn();
    } catch (e) {
      setErr(errMsg(e));
    }
  }

  return (
    <>
      <PageTitle title="Products" sub={products ? `${products.length} total` : undefined} action={<div className="flex gap-2"><Link href="/admin/products/photos" className="btn-outline"><ImageIcon className="h-4 w-4" /> Bulk photos</Link><Link href="/admin/products/new" className="btn-primary"><Plus className="h-4 w-4" /> Add product</Link></div>} />
      <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="Filter products">
        {tabs.map((t) => (
          <button key={t.k} role="tab" aria-selected={view === t.k} onClick={() => setView(t.k)} className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${view === t.k ? "bg-brand text-white" : "bg-white text-ink ring-1 ring-line hover:ring-brand"}`}>
            {t.label} <span className={`ml-1 text-xs ${view === t.k ? "text-white/70" : "text-muted"}`}>{t.n}</span>
          </button>
        ))}
      </div>
      <input className="input mb-4 max-w-sm" placeholder="Search products…" aria-label="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
      {err && <div className="mb-4"><Notice kind="error">{err}</Notice></div>}
      {!products ? (
        <div className="skeleton h-64" />
      ) : (
        <Table head={["Product", "Category", "Price", "Stock", "Status", ""]} empty={list.length === 0 ? "No products yet. Click “Add product” to create your first one." : undefined}>
          {list.map((p) => (
            <tr key={p._id} className="hover:bg-brand-50/40">
              <td className="px-4 py-3">
                <Link href={`/admin/products/${p._id}`} className="flex items-center gap-3">
                  <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-tile">
                    {p.image ? <Image src={p.image} alt="" fill sizes="44px" className="object-cover" /> : <ImageIcon className="h-4 w-4 text-muted" />}
                  </span>
                  <span className="line-clamp-2 font-medium">{p.name}</span>
                </Link>
              </td>
              <td className="px-4 py-3 text-muted">{p.categoryName}</td>
              <td className="px-4 py-3 font-semibold">{naira(p.price)}</td>
              <td className={`px-4 py-3 font-medium ${p.stock === 0 ? "text-sale" : p.stock <= 5 ? "text-amber-600" : ""}`}>{p.stock}</td>
              <td className="px-4 py-3">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.status === "published" ? "bg-green-50 text-ok" : "bg-tile text-muted"}`}>{p.status === "published" ? "Published" : "Draft"}</span>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center justify-end gap-1">
                  <button title={p.featured ? "Unfeature" : "Feature"} aria-label={p.featured ? "Remove from featured" : "Mark as featured"} onClick={() => guard(() => toggle({ id: p._id as Id<"products">, field: "featured" }))} className="rounded-full p-2 hover:bg-brand-50">
                    <Star className={`h-4 w-4 ${p.featured ? "fill-gold text-gold" : "text-muted"}`} />
                  </button>
                  <button title={p.status === "published" ? "Unpublish" : "Publish"} aria-label={p.status === "published" ? "Unpublish" : "Publish"} onClick={() => guard(() => toggle({ id: p._id as Id<"products">, field: "status" }))} className="rounded-full p-2 hover:bg-brand-50">
                    {p.status === "published" ? <Eye className="h-4 w-4 text-ok" /> : <EyeOff className="h-4 w-4 text-muted" />}
                  </button>
                  <Link href={`/admin/products/${p._id}`} aria-label={`Edit ${p.name}`} className="rounded-full p-2 hover:bg-brand-50"><Pencil className="h-4 w-4" /></Link>
                  <button
                    aria-label={`Delete ${p.name}`}
                    onClick={() => {
                      if (confirm(`Delete “${p.name}”? This cannot be undone. Past orders keep their own copy of the item.`)) void guard(() => remove({ id: p._id as Id<"products"> }));
                    }}
                    className="rounded-full p-2 text-sale hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}

"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useUpload } from "@/lib/upload";
import { errMsg } from "@/lib/errors";
import { Notice, Panel } from "../ui";

type Img = { id: Id<"_storage">; url: string };
type VariantRow = { id: string; color: string; size: string; stock: string; price: string };

export type ProductFormInitial = {
  _id: Id<"products">;
  name: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  categoryId: Id<"categories">;
  stock: number;
  featured: boolean;
  status: "draft" | "published";
  variants: { id: string; color?: string; size?: string; stock: number; price?: number }[];
  previews: { id: Id<"_storage">; url: string | null }[];
};

const newId = () => `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export default function ProductForm({ initial }: { initial?: ProductFormInitial }) {
  const router = useRouter();
  const categories = useQuery(api.categories.list);
  const create = useMutation(api.products.create);
  const update = useMutation(api.products.update);
  const upload = useUpload();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [price, setPrice] = useState(initial ? String(initial.price) : "");
  const [compare, setCompare] = useState(initial?.compareAtPrice ? String(initial.compareAtPrice) : "");
  const [categoryId, setCategoryId] = useState<string>(initial?.categoryId ?? "");
  const [stock, setStock] = useState(initial ? String(initial.stock) : "0");
  const [featured, setFeatured] = useState(initial?.featured ?? false);
  const [published, setPublished] = useState((initial?.status ?? "published") === "published");
  const [images, setImages] = useState<Img[]>((initial?.previews ?? []).filter((p) => p.url).map((p) => ({ id: p.id, url: p.url! })));
  const [useVariants, setUseVariants] = useState((initial?.variants.length ?? 0) > 0);
  const [variants, setVariants] = useState<VariantRow[]>(
    (initial?.variants ?? []).map((v) => ({ id: v.id, color: v.color ?? "", size: v.size ?? "", stock: String(v.stock), price: v.price ? String(v.price) : "" })),
  );
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    setUploading(true);
    try {
      const next: Img[] = [];
      for (const f of Array.from(files)) {
        if (images.length + next.length >= 8) throw new Error("Maximum 8 images per product.");
        const id = await upload(f);
        next.push({ id, url: URL.createObjectURL(f) });
      }
      setImages((cur) => [...cur, ...next]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!categoryId) return setError("Choose a category (create one under Categories first if the list is empty).");
    const priceN = Number(price);
    const compareN = compare.trim() ? Number(compare) : undefined;
    if (!Number.isInteger(priceN) || priceN < 1) return setError("Enter the price as a whole number of Naira.");
    if (compareN !== undefined && (!Number.isInteger(compareN) || compareN <= priceN)) return setError("The old (compare-at) price must be higher than the price.");

    let variantArgs: { id: string; color?: string; size?: string; stock: number; price?: number }[] = [];
    if (useVariants) {
      if (variants.length === 0) return setError("Add at least one variant, or switch variants off.");
      for (const v of variants) {
        if (!v.color.trim() && !v.size.trim()) return setError("Each variant needs a colour or a size.");
        if (!/^\d+$/.test(v.stock)) return setError("Variant stock must be a whole number.");
        if (v.price && !/^\d+$/.test(v.price)) return setError("Variant price must be a whole number.");
      }
      variantArgs = variants.map((v) => ({
        id: v.id,
        ...(v.color.trim() ? { color: v.color.trim() } : {}),
        ...(v.size.trim() ? { size: v.size.trim() } : {}),
        stock: Number(v.stock),
        ...(v.price ? { price: Number(v.price) } : {}),
      }));
    } else if (!/^\d+$/.test(stock)) return setError("Stock must be a whole number.");

    const args = {
      name,
      description,
      price: priceN,
      compareAtPrice: compareN,
      categoryId: categoryId as Id<"categories">,
      images: images.map((i) => i.id),
      variants: variantArgs,
      stock: useVariants ? 0 : Number(stock),
      featured,
      status: published ? ("published" as const) : ("draft" as const),
    };
    setSaving(true);
    try {
      if (initial) await update({ id: initial._id, ...args });
      else await create(args);
      router.push("/admin/products");
    } catch (err) {
      setError(errMsg(err));
      setSaving(false);
    }
  }

  const setV = (i: number, patch: Partial<VariantRow>) => setVariants((vs) => vs.map((v, k) => (k === i ? { ...v, ...patch } : v)));

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <div className="space-y-6">
        <Panel title="Details">
          <div className="space-y-4">
            <div>
              <label className="label" htmlFor="pname">Product name</label>
              <input id="pname" className="input" required minLength={2} maxLength={140} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="pdesc">Description</label>
              <textarea id="pdesc" className="input" rows={6} maxLength={5000} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
          </div>
        </Panel>

        <Panel title="Images">
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {images.map((img, i) => (
              <li key={img.id} className="group relative aspect-square overflow-hidden rounded-xl bg-tile">
                <Image src={img.url} alt={`Product image ${i + 1}`} fill sizes="140px" className="object-cover" unoptimized={img.url.startsWith("blob:")} />
                {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-brand px-2 py-0.5 text-[10px] font-semibold text-white">Main</span>}
                <button type="button" aria-label="Remove image" onClick={() => setImages((cur) => cur.filter((x) => x.id !== img.id))} className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1 shadow hover:text-sale">
                  <X className="h-3.5 w-3.5" />
                </button>
                {i > 0 && (
                  <button type="button" onClick={() => setImages((cur) => [img, ...cur.filter((x) => x.id !== img.id)])} className="absolute inset-x-0 bottom-0 bg-ink/70 py-1 text-[10px] font-semibold text-white opacity-0 transition group-hover:opacity-100 focus:opacity-100">
                    Make main
                  </button>
                )}
              </li>
            ))}
            {images.length < 8 && (
              <li>
                <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line text-xs text-muted transition hover:border-brand hover:text-brand">
                  {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
                  {uploading ? "Uploading…" : "Add images"}
                </button>
              </li>
            )}
          </ul>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={(e) => void onFiles(e.target.files)} />
          <p className="mt-3 text-xs text-muted">JPG, PNG, WebP or AVIF · max 5MB each · up to 8 images. The first image is the main one.</p>
        </Panel>

        <Panel title="Variants (sizes / colours)">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
            <input type="checkbox" className="h-4 w-4 accent-[var(--color-brand)]" checked={useVariants} onChange={(e) => { setUseVariants(e.target.checked); if (e.target.checked && variants.length === 0) setVariants([{ id: newId(), color: "", size: "", stock: "0", price: "" }]); }} />
            This product comes in different sizes or colours
          </label>
          {useVariants && (
            <div className="mt-4 space-y-3">
              {variants.map((v, i) => (
                <div key={v.id} className="grid grid-cols-2 gap-2 rounded-xl bg-tile/60 p-3 sm:grid-cols-[1fr_1fr_90px_110px_auto]">
                  <input className="input" placeholder="Colour (e.g. Gold)" aria-label="Colour" maxLength={30} value={v.color} onChange={(e) => setV(i, { color: e.target.value })} />
                  <input className="input" placeholder="Size (e.g. 7)" aria-label="Size" maxLength={30} value={v.size} onChange={(e) => setV(i, { size: e.target.value })} />
                  <input className="input" placeholder="Stock" aria-label="Stock" inputMode="numeric" value={v.stock} onChange={(e) => setV(i, { stock: e.target.value.replace(/\D/g, "") })} />
                  <input className="input" placeholder="Price ₦ (optional)" aria-label="Variant price" inputMode="numeric" value={v.price} onChange={(e) => setV(i, { price: e.target.value.replace(/\D/g, "") })} />
                  <button type="button" aria-label="Remove variant" onClick={() => setVariants((vs) => vs.filter((_, k) => k !== i))} className="flex items-center justify-center rounded-xl p-2 text-sale hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
              <button type="button" className="btn-outline" onClick={() => setVariants((vs) => [...vs, { id: newId(), color: "", size: "", stock: "0", price: "" }])}><Plus className="h-4 w-4" /> Add variant</button>
              <p className="text-xs text-muted">Leave a variant&apos;s price empty to use the main price. Total stock is the sum of all variants.</p>
            </div>
          )}
        </Panel>
      </div>

      <div className="space-y-6">
        <Panel title="Pricing & stock">
          <div className="space-y-4">
            <div>
              <label className="label" htmlFor="price">Price (₦)</label>
              <input id="price" className="input" required inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} placeholder="12500" />
            </div>
            <div>
              <label className="label" htmlFor="compare">Old price (₦) — optional</label>
              <input id="compare" className="input" inputMode="numeric" value={compare} onChange={(e) => setCompare(e.target.value.replace(/\D/g, ""))} placeholder="Shows a discount badge" />
            </div>
            {!useVariants && (
              <div>
                <label className="label" htmlFor="stock">Stock quantity</label>
                <input id="stock" className="input" inputMode="numeric" value={stock} onChange={(e) => setStock(e.target.value.replace(/\D/g, ""))} />
              </div>
            )}
          </div>
        </Panel>

        <Panel title="Organisation">
          <div className="space-y-4">
            <div>
              <label className="label" htmlFor="cat">Category</label>
              <select id="cat" className="input" required value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">Choose…</option>
                {(categories ?? []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[var(--color-brand)]" checked={featured} onChange={(e) => setFeatured(e.target.checked)} /> Featured product</label>
            <label className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[var(--color-brand)]" checked={published} onChange={(e) => setPublished(e.target.checked)} /> Published (visible in the store)</label>
          </div>
        </Panel>

        {error && <Notice kind="error">{error}</Notice>}
        <div className="flex gap-3">
          <button type="submit" disabled={saving || uploading} className="btn-primary flex-1 py-3">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : initial ? "Save changes" : "Create product"}
          </button>
          <button type="button" className="btn-outline" onClick={() => router.push("/admin/products")}>Cancel</button>
        </div>
      </div>
    </form>
  );
}

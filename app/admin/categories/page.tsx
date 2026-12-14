"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useMutation, useQuery } from "convex/react";
import { ImagePlus, Loader2, Pencil, Trash2 } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { CategoryIcon, ICON_KEYS } from "@/lib/icons";
import { useUpload } from "@/lib/upload";
import { errMsg } from "@/lib/errors";
import { Notice, PageTitle, Panel, Table, useAction } from "../ui";

type Editing = { id?: Id<"categories">; name: string; icon: string; order: string; imageId?: Id<"_storage">; imageUrl?: string | null };
const blank = (order: number): Editing => ({ name: "", icon: "gem", order: String(order) });

export default function AdminCategories() {
  const cats = useQuery(api.categories.list);
  const save = useMutation(api.categories.save);
  const remove = useMutation(api.categories.remove);
  const upload = useUpload();
  const fileRef = useRef<HTMLInputElement>(null);
  const [edit, setEdit] = useState<Editing>(blank(0));
  const [uploading, setUploading] = useState(false);
  const { busy, msg, setMsg, run } = useAction();

  async function onFile(f?: File) {
    if (!f) return;
    setUploading(true);
    try {
      const id = await upload(f);
      setEdit((e) => ({ ...e, imageId: id, imageUrl: URL.createObjectURL(f) }));
    } catch (e) {
      setMsg({ kind: "error", text: e instanceof Error ? e.message : "Upload failed" });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <>
      <PageTitle title="Categories" sub="Shown on the homepage, in the menu and in shop filters" />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {!cats ? (
          <div className="skeleton h-64" />
        ) : (
          <Table head={["Category", "Order", "Slug", ""]} empty={cats.length === 0 ? "No categories yet — add your first one." : undefined}>
            {cats.map((c) => (
              <tr key={c._id}>
                <td className="px-4 py-3">
                  <span className="flex items-center gap-3">
                    <span className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-brand-50 text-brand">
                      {c.image ? <Image src={c.image} alt="" fill sizes="40px" className="object-cover" /> : <CategoryIcon name={c.icon} className="h-4 w-4" />}
                    </span>
                    <span className="font-medium">{c.name}</span>
                  </span>
                </td>
                <td className="px-4 py-3">{c.order}</td>
                <td className="px-4 py-3 text-muted">{c.slug}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <button aria-label={`Edit ${c.name}`} className="rounded-full p-2 hover:bg-brand-50" onClick={() => setEdit({ id: c._id, name: c.name, icon: c.icon ?? "gem", order: String(c.order), imageUrl: c.image })}><Pencil className="h-4 w-4" /></button>
                    <button
                      aria-label={`Delete ${c.name}`}
                      className="rounded-full p-2 text-sale hover:bg-red-50"
                      onClick={() => confirm(`Delete category “${c.name}”?`) && void run(() => remove({ id: c._id }), "Category deleted", errMsg)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        )}

        <Panel title={edit.id ? "Edit category" : "New category"} className="h-fit">
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await run(
                () => save({ id: edit.id, name: edit.name, icon: edit.icon, imageId: edit.imageId, order: Number(edit.order) || 0 }),
                "Category saved",
                errMsg,
              );
              if (ok) setEdit(blank((cats?.length ?? 0) + 1));
            }}
          >
            <div>
              <label className="label" htmlFor="cn">Name</label>
              <input id="cn" className="input" required minLength={2} maxLength={40} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="co">Display order</label>
              <input id="co" className="input" inputMode="numeric" value={edit.order} onChange={(e) => setEdit({ ...edit, order: e.target.value.replace(/\D/g, "") })} />
            </div>
            <div>
              <span className="label">Icon (used when there is no image)</span>
              <div className="flex flex-wrap gap-1.5">
                {ICON_KEYS.map((k) => (
                  <button type="button" key={k} aria-label={`Icon ${k}`} aria-pressed={edit.icon === k} onClick={() => setEdit({ ...edit, icon: k })} className={`flex h-9 w-9 items-center justify-center rounded-lg border ${edit.icon === k ? "border-brand bg-brand-50 text-brand" : "border-line text-muted hover:border-brand"}`}>
                    <CategoryIcon name={k} className="h-4 w-4" />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="label">Image (optional, square works best)</span>
              <div className="flex items-center gap-3">
                <span className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-brand-50">
                  {edit.imageUrl ? <Image src={edit.imageUrl} alt="" fill sizes="56px" className="object-cover" unoptimized={edit.imageUrl.startsWith("blob:")} /> : <CategoryIcon name={edit.icon} className="h-5 w-5 text-brand" />}
                </span>
                <button type="button" className="btn-outline" disabled={uploading} onClick={() => fileRef.current?.click()}>
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} {edit.imageUrl ? "Change" : "Upload"}
                </button>
                {edit.imageUrl && <button type="button" className="text-xs text-muted hover:text-sale" onClick={() => setEdit({ ...edit, imageId: undefined, imageUrl: null })}>Remove</button>}
              </div>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
            </div>
            {msg && <Notice kind={msg.kind} onDone={() => setMsg(null)}>{msg.text}</Notice>}
            <div className="flex gap-2">
              <button className="btn-primary flex-1" disabled={busy || uploading}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : edit.id ? "Save category" : "Add category"}</button>
              {edit.id && <button type="button" className="btn-outline" onClick={() => setEdit(blank((cats?.length ?? 0) + 1))}>Cancel</button>}
            </div>
          </form>
        </Panel>
      </div>
    </>
  );
}

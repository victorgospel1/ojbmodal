"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useMutation, useQuery } from "convex/react";
import { ImagePlus, Loader2 } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useUpload } from "@/lib/upload";
import { errMsg } from "@/lib/errors";
import { Notice, PageTitle, Panel, useAction } from "../ui";

export default function AdminSettings() {
  const s = useQuery(api.settings.get);
  const update = useMutation(api.settings.update);
  const upload = useUpload();
  const fileRef = useRef<HTMLInputElement>(null);
  const [f, setF] = useState({ storeName: "", email: "", phone: "", whatsapp: "", address: "", bannerText: "", instagram: "" });
  const [logoId, setLogoId] = useState<Id<"_storage"> | undefined>();
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const { busy, msg, setMsg, run } = useAction();

  useEffect(() => {
    if (!s) return;
    setF({ storeName: s.storeName, email: s.email, phone: s.phone, whatsapp: s.whatsapp, address: s.address, bannerText: s.bannerText, instagram: s.instagram });
    setLogoId(s.logoId ?? undefined);
    setLogoUrl(s.logoUrl);
    // only (re)load from the server when the saved values change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s?.storeName, s?.email, s?.phone, s?.whatsapp, s?.address, s?.bannerText, s?.instagram, s?.logoUrl]);

  if (!s) return <div className="skeleton h-96" />;
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function onFile(file?: File) {
    if (!file) return;
    setUploading(true);
    try {
      setLogoId(await upload(file));
      setLogoUrl(URL.createObjectURL(file));
    } catch (e) {
      setMsg({ kind: "error", text: e instanceof Error ? e.message : "Upload failed" });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <>
      <PageTitle title="Store settings" sub="These details appear across the store, in the footer and on invoices" />
      <form
        className="grid gap-6 lg:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          void run(
            () =>
              update({
                storeName: f.storeName,
                logoId,
                email: f.email,
                phone: f.phone,
                whatsapp: f.whatsapp.replace(/\D/g, ""),
                address: f.address,
                bannerText: f.bannerText,
                instagram: f.instagram.trim() || undefined,
                defaultDeliveryFee: s.defaultDeliveryFee,
                freeDeliveryThreshold: s.freeDeliveryThreshold,
              }),
            "Settings saved",
            errMsg,
          );
        }}
      >
        <Panel title="Brand">
          <div className="space-y-4">
            <div>
              <label className="label" htmlFor="sn">Store name</label>
              <input id="sn" className="input" required minLength={2} maxLength={50} value={f.storeName} onChange={set("storeName")} />
            </div>
            <div>
              <span className="label">Logo</span>
              <div className="flex items-center gap-4">
                <span className="relative flex h-16 w-40 items-center justify-center overflow-hidden rounded-xl border border-line bg-tile/60">
                  {logoUrl ? <Image src={logoUrl} alt="Logo" fill sizes="160px" className="object-contain p-1.5" unoptimized={logoUrl.startsWith("blob:")} /> : <span className="text-xs text-muted">Text logo in use</span>}
                </span>
                <div className="flex flex-col items-start gap-1">
                  <button type="button" className="btn-outline" disabled={uploading} onClick={() => fileRef.current?.click()}>{uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} Upload logo</button>
                  {logoUrl && <button type="button" className="text-xs text-muted hover:text-sale" onClick={() => { setLogoId(undefined); setLogoUrl(null); }}>Remove logo</button>}
                </div>
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
              </div>
              <p className="mt-1 text-xs text-muted">A wide PNG/WebP with a transparent background looks best.</p>
            </div>
            <div>
              <label className="label" htmlFor="bt">Top banner text</label>
              <input id="bt" className="input" maxLength={140} value={f.bannerText} onChange={set("bannerText")} placeholder="Leave empty to hide the top bar" />
            </div>
          </div>
        </Panel>

        <Panel title="Contact">
          <div className="space-y-4">
            <div>
              <label className="label" htmlFor="se">Contact email</label>
              <input id="se" className="input" type="email" required value={f.email} onChange={set("email")} />
            </div>
            <div>
              <label className="label" htmlFor="sp">Phone</label>
              <input id="sp" className="input" required value={f.phone} onChange={set("phone")} />
            </div>
            <div>
              <label className="label" htmlFor="sw">WhatsApp number</label>
              <input id="sw" className="input" required inputMode="numeric" value={f.whatsapp} onChange={set("whatsapp")} placeholder="2348012345678" />
              <p className="mt-1 text-xs text-muted">International format, digits only (234 then the number without the leading 0). Powers every WhatsApp button.</p>
            </div>
            <div>
              <label className="label" htmlFor="sa">Address</label>
              <textarea id="sa" className="input" rows={2} required value={f.address} onChange={set("address")} />
            </div>
            <div>
              <label className="label" htmlFor="si">Instagram link (optional)</label>
              <input id="si" className="input" value={f.instagram} onChange={set("instagram")} placeholder="https://instagram.com/yourstore" />
            </div>
          </div>
        </Panel>

        <div className="space-y-3 lg:col-span-2">
          {msg && <Notice kind={msg.kind} onDone={() => setMsg(null)}>{msg.text}</Notice>}
          <button className="btn-primary px-8 py-3" disabled={busy || uploading}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save settings"}</button>
        </div>
      </form>
    </>
  );
}

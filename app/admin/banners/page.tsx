"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ArrowDown, ArrowUp, Eye, EyeOff, ImagePlus, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { BANNER_THEMES, THEME_KEYS, themeOf } from "@/lib/banner-themes";
import { useUpload } from "@/lib/upload";
import { errMsg } from "@/lib/errors";
import { naira } from "@/lib/format";
import { Notice, PageTitle, useAction } from "../ui";

type Kind = "hero" | "slide" | "card" | "spotlight" | "promo" | "wide" | "side" | "mosaic";

/** One entry per block of the homepage, in the same order customers see them. */
const SECTIONS: {
  kind: Kind;
  title: string;
  where: string;
  single?: boolean; // only one is used on the homepage, so you edit it instead of adding more
  add: string;
  photo?: string; // photo tip; undefined = no photo for this block
  titleLabel: string;
  textLabel?: string;
  tagLabel?: string; // small label shown on the photo
  noteLabel?: string; // optional extra short text (saved in the note field)
  button?: boolean;
  price?: boolean;
  empty: string;
}[] = [
  { kind: "hero", title: "Main headline", where: "The big words at the top of the home page.", single: true, add: "Set the headline", titleLabel: "Headline", textLabel: "Short paragraph", button: true, empty: "Using the default headline." },
  { kind: "card", title: "Big cards", where: "Cards that slide across the page. Add as many as you like.", add: "Add a card", photo: "Tall photo, portrait (about 800×1000)", titleLabel: "Name (e.g. product name)", textLabel: "Price or short line (e.g. ₦12,500)", tagLabel: "Small label on the photo (e.g. Necklaces)", empty: "No cards yet. Until you add some, your featured products are shown." },
  { kind: "spotlight", title: "Product of the month", where: "The big photo with text beside it.", single: true, add: "Set the product of the month", photo: "Square photo (about 1000×1000)", titleLabel: "Product name", textLabel: "Short description", price: true, button: true, empty: "Not set. Your best-selling product is shown automatically." },
  { kind: "wide", title: "Closing strip", where: "The wide message near the bottom of the page.", single: true, add: "Set the closing strip", titleLabel: "Message", textLabel: "Smaller line", button: true, empty: "No strip yet." },
];

type Form = {
  id?: Id<"banners">;
  kind: Kind;
  title: string;
  subtitle: string;
  cta: string;
  link: string;
  theme: string;
  order: number;
  note: string;
  active: boolean;
  imageId?: Id<"_storage">;
  image?: string | null;
};

const blank = (kind: Kind, order: number): Form => ({
  kind,
  title: "",
  subtitle: "",
  cta: kind === "card" ? "" : "Shop now",
  link: "/shop",
  theme: kind === "wide" ? "ink" : "pink",
  order,
  note: "",
  active: true,
});

const PRESET_LINKS: [string, string][] = [
  ["/shop", "All products"],
  ["/shop?sale=1", "Deals / on sale"],
  ["/shop?sort=new", "Newest products"],
];

/** Small picture of one item, so you can tell them apart at a glance. */
function Thumb({ b }: { b: { title: string; theme: string; image?: string | null; kind: string } }) {
  const t = themeOf(b.theme);
  return (
    <div className={`relative flex overflow-hidden rounded-2xl ${b.kind === "slide" || b.kind === "wide" || b.kind === "hero" ? "aspect-[16/8]" : "aspect-[4/5]"} items-end p-2`} style={{ background: t.bg }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {b.image && <img src={b.image} alt="" className="absolute inset-0 h-full w-full object-cover" />}
      <span className={`relative max-w-full truncate rounded-full px-2.5 py-1 text-[11px] font-semibold ${b.image || !t.dark ? "bg-white/85 text-ink" : "bg-white/20 text-white"}`}>{b.title || "Untitled"}</span>
    </div>
  );
}

export default function AdminBanners() {
  const banners = useQuery(api.banners.adminList);
  const products = useQuery(api.products.adminList);
  const categories = useQuery(api.categories.list);
  const save = useMutation(api.banners.save);
  const remove = useMutation(api.banners.remove);
  const upload = useUpload();
  const fileRef = useRef<HTMLInputElement>(null);
  const [f, setF] = useState<Form | null>(null);
  const [uploading, setUploading] = useState(false);
  const { busy, msg, setMsg, run } = useAction();
  const sec = f ? SECTIONS.find((s) => s.kind === f.kind) : undefined;

  useEffect(() => {
    if (!f) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setF(null);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [f]);

  async function onFile(file?: File) {
    if (!file) return;
    setUploading(true);
    try {
      const id = await upload(file);
      setF((x) => (x ? { ...x, imageId: id, image: URL.createObjectURL(file) } : x));
    } catch (e) {
      setMsg({ kind: "error", text: e instanceof Error ? e.message : "Upload failed" });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  type Row = NonNullable<typeof banners>[number];
  const toForm = (b: Row): Form => ({ id: b._id, kind: b.kind as Kind, title: b.title, subtitle: b.subtitle, cta: b.cta, link: b.link, theme: b.theme, order: b.order, note: b.note ?? "", active: b.active, imageId: b.imageId, image: b.image });
  const payload = (x: Form) => ({ id: x.id, kind: x.kind, title: x.title, subtitle: x.subtitle, cta: x.cta, link: x.link, theme: x.theme, order: x.order, note: x.kind === "spotlight" ? x.note.trim() || undefined : undefined, active: x.active, imageId: x.imageId });

  async function move(list: Row[], i: number, dir: -1 | 1) {
    const a = list[i];
    const b = list[i + dir];
    if (!a || !b) return;
    // give both a fresh, distinct order so the swap always sticks
    const base = Math.min(a.order, b.order);
    await run(async () => {
      await save(payload({ ...toForm(a), order: dir === 1 ? base + 1 : base }));
      await save(payload({ ...toForm(b), order: dir === 1 ? base : base + 1 }));
    }, "Order updated", errMsg);
  }

  const linkValue = f ? (PRESET_LINKS.some(([v]) => v === f.link) || (categories ?? []).some((c) => `/shop?category=${c.slug}` === f.link) ? f.link : "custom") : "";
  const hasPhoto = !!sec?.photo;
  const showColour = !!f && (!hasPhoto || !f.image);

  return (
    <>
      <PageTitle title="Homepage" sub="Each box below is one part of your homepage, from top to bottom. Pick one, add your photo and words, and save." />
      {msg && !f && <div className="mb-4"><Notice kind={msg.kind} onDone={() => setMsg(null)}>{msg.text}</Notice></div>}

      {!banners ? (
        <div className="skeleton h-64" />
      ) : (
        <div className="space-y-5">
          {SECTIONS.map((s, n) => {
            const items = banners.filter((b) => b.kind === s.kind).sort((a, b) => a.order - b.order);
            const canAdd = !s.single || items.length === 0;
            return (
              <section key={s.kind} className="rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white">{n + 1}</span>
                    <div>
                      <h2 className="text-lg font-semibold leading-tight">{s.title}</h2>
                      <p className="text-sm text-muted">{s.where}</p>
                    </div>
                  </div>
                  {canAdd && (
                    <button type="button" className="btn-primary" onClick={() => { setMsg(null); setF(blank(s.kind, items.length ? Math.max(...items.map((i) => i.order)) + 1 : 0)); }}>
                      <Plus className="h-4 w-4" /> {s.add}
                    </button>
                  )}
                </div>

                {items.length === 0 ? (
                  <p className="mt-4 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-muted">{s.empty}</p>
                ) : (
                  <ul className={`mt-4 grid gap-3 ${s.kind === "slide" || s.single ? "sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"}`}>
                    {items.map((b, i) => (
                      <li key={b._id} className={`rounded-2xl bg-brand-50 p-2 ${b.active ? "" : "opacity-60"}`}>
                        <Thumb b={b} />
                        <div className="mt-2 flex items-center justify-between gap-1">
                          <span className="min-w-0 truncate pl-1 text-xs text-muted">{b.active ? "Showing" : "Hidden"}</span>
                          <span className="flex shrink-0">
                            {items.length > 1 && (
                              <>
                                <button aria-label="Move earlier" disabled={i === 0 || busy} className="rounded-full p-1.5 hover:bg-white disabled:opacity-30" onClick={() => void move(items, i, -1)}><ArrowUp className="h-4 w-4" /></button>
                                <button aria-label="Move later" disabled={i === items.length - 1 || busy} className="rounded-full p-1.5 hover:bg-white disabled:opacity-30" onClick={() => void move(items, i, 1)}><ArrowDown className="h-4 w-4" /></button>
                              </>
                            )}
                            <button aria-label={b.active ? "Hide" : "Show"} title={b.active ? "Hide from homepage" : "Show on homepage"} disabled={busy} className="rounded-full p-1.5 hover:bg-white" onClick={() => void run(() => save(payload({ ...toForm(b), active: !b.active })), b.active ? "Hidden" : "Now showing", errMsg)}>
                              {b.active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                            </button>
                            <button aria-label={`Edit ${b.title}`} className="rounded-full p-1.5 hover:bg-white" onClick={() => { setMsg(null); setF(toForm(b)); }}><Pencil className="h-4 w-4" /></button>
                            <button aria-label={`Delete ${b.title}`} className="rounded-full p-1.5 text-sale hover:bg-white" onClick={() => confirm("Delete this? This cannot be undone.") && void run(() => remove({ id: b._id }), "Deleted", errMsg)}><Trash2 className="h-4 w-4" /></button>
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {s.kind === "card" && items.length === 0 && (
                  <button
                    type="button"
                    className="btn-outline mt-3"
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        const starters: [string, string, string, string][] = [
                          ["New Arrivals", "Fresh styles this week", "pink", "/shop?sort=new"],
                          ["Best Sellers", "Loved by our customers", "sun", "/shop"],
                          ["On Sale", "Limited-time prices", "lilac", "/shop?sale=1"],
                        ];
                        for (let i = 0; i < starters.length; i++) {
                          const [title, subtitle, theme, link] = starters[i];
                          await save({ kind: "card", title, subtitle, cta: "Shop", link, theme, order: i, active: true });
                        }
                      }, "3 starter cards added. Click the pencil on each to add its photo.", errMsg)
                    }
                  >
                    Add 3 starter cards
                  </button>
                )}
              </section>
            );
          })}

          {banners.some((b) => b.kind === "side" || b.kind === "mosaic" || b.kind === "slide") && (
            <section className="rounded-3xl bg-white p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Old banners (not shown any more)</h2>
              <ul className="mt-3 space-y-2">
                {banners.filter((b) => b.kind === "side" || b.kind === "mosaic" || b.kind === "slide").map((b) => (
                  <li key={b._id} className="flex items-center justify-between gap-3 rounded-xl bg-brand-50 px-3 py-2 text-sm">
                    <span className="truncate">{b.title}</span>
                    <button aria-label={`Delete ${b.title}`} className="rounded-full p-1.5 text-sale hover:bg-red-50" onClick={() => void run(() => remove({ id: b._id }), "Deleted", errMsg)}><Trash2 className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {/* the simple form: one photo, a few words, a button */}
      {f && sec && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={sec.title}>
          <div className="absolute inset-0 bg-ink/50" onClick={() => setF(null)} />
          <form
            className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-[32px] bg-white shadow-2xl sm:rounded-[32px]"
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await run(() => save(payload(f)), "Saved. It is live on your homepage.", errMsg);
              if (ok) setF(null);
            }}
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold">{f.id ? "Edit" : "Add"} · {sec.title}</h2>
                <p className="text-xs text-muted">{sec.where}</p>
              </div>
              <button type="button" aria-label="Close" onClick={() => setF(null)} className="rounded-full p-2 hover:bg-brand-50"><X className="h-5 w-5" /></button>
            </div>

            <div className="space-y-4 overflow-y-auto px-6 py-5">
              {hasPhoto && (
                <div>
                  <span className="label">Photo</span>
                  <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="group relative flex h-44 w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-line bg-brand-50 text-sm text-muted transition hover:border-ink">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {f.image && <img src={f.image} alt="" className="absolute inset-0 h-full w-full object-cover" />}
                    <span className={`relative flex items-center gap-2 rounded-full px-4 py-2 font-semibold ${f.image ? "bg-white/90 text-ink" : ""}`}>
                      {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} {f.image ? "Change photo" : "Click to upload a photo"}
                    </span>
                  </button>
                  <p className="mt-1 text-xs text-muted">{sec.photo}. JPG, PNG or WebP, up to 5MB.</p>
                  {f.image && <button type="button" className="mt-1 text-xs text-muted underline hover:text-sale" onClick={() => setF({ ...f, imageId: undefined, image: null })}>Remove photo</button>}
                  <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
                </div>
              )}

              {(f.kind === "card" || f.kind === "spotlight" || f.kind === "slide") && products && products.length > 0 && (
                <div>
                  <label className="label" htmlFor="bp">Quick fill from a product (optional)</label>
                  <select
                    id="bp"
                    className="input"
                    value=""
                    onChange={(e) => {
                      const p = products.find((x) => x._id === e.target.value);
                      if (!p) return;
                      const link = `/product/${p.slug}`;
                      setF(f.kind === "spotlight" ? { ...f, title: p.name.slice(0, 80), note: naira(p.price), link } : f.kind === "card" ? { ...f, title: p.name.slice(0, 80), subtitle: naira(p.price), cta: p.categoryName.slice(0, 24), link } : { ...f, title: p.name.slice(0, 80), subtitle: naira(p.price), link });
                    }}
                  >
                    <option value="">Choose a product…</option>
                    {products.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                  </select>
                </div>
              )}

              <div>
                <label className="label" htmlFor="bt">{sec.titleLabel}</label>
                <input id="bt" className="input" required maxLength={80} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
              </div>
              {sec.textLabel && (
                <div>
                  <label className="label" htmlFor="bs">{sec.textLabel}</label>
                  <input id="bs" className="input" maxLength={160} value={f.subtitle} onChange={(e) => setF({ ...f, subtitle: e.target.value })} />
                </div>
              )}
              {sec.price && (
                <div>
                  <label className="label" htmlFor="bn">Price (e.g. ₦12,500)</label>
                  <input id="bn" className="input" maxLength={40} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
                </div>
              )}
              {sec.noteLabel && (
                <div>
                  <label className="label" htmlFor="bnl">{sec.noteLabel}</label>
                  <input id="bnl" className="input" maxLength={40} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
                </div>
              )}
              {sec.tagLabel && (
                <div>
                  <label className="label" htmlFor="bc">{sec.tagLabel}</label>
                  <input id="bc" className="input" maxLength={24} value={f.cta} onChange={(e) => setF({ ...f, cta: e.target.value })} />
                </div>
              )}
              {sec.button && (
                <div>
                  <label className="label" htmlFor="bc">Button words</label>
                  <input id="bc" className="input" maxLength={24} value={f.cta} onChange={(e) => setF({ ...f, cta: e.target.value })} />
                </div>
              )}

              <div>
                <label className="label" htmlFor="bl">{sec.button ? "Where the button goes" : "Where it goes when clicked"}</label>
                <select
                  id="bl"
                  className="input"
                  value={linkValue}
                  onChange={(e) => setF({ ...f, link: e.target.value === "custom" ? (linkValue === "custom" ? f.link : "/") : e.target.value })}
                >
                  {PRESET_LINKS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  {(categories ?? []).map((c) => <option key={c._id} value={`/shop?category=${c.slug}`}>Category: {c.name}</option>)}
                  <option value="custom">{f.link.startsWith("/product/") ? "A single product (chosen above)" : "Another page or link…"}</option>
                </select>
                {linkValue === "custom" && !f.link.startsWith("/product/") && (
                  <input className="input mt-2" aria-label="Link" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} placeholder="/about or https://…" />
                )}
              </div>

              {showColour && (
                <div>
                  <span className="label">{hasPhoto ? "Background colour (used until you add a photo)" : "Background colour"}</span>
                  <div className="flex flex-wrap gap-2">
                    {THEME_KEYS.map((t) => (
                      <button type="button" key={t} aria-label={BANNER_THEMES[t].label} aria-pressed={f.theme === t} title={BANNER_THEMES[t].label} onClick={() => setF({ ...f, theme: t })} className={`h-8 w-8 rounded-full ring-2 ring-offset-2 ${f.theme === t ? "ring-ink" : "ring-transparent"}`} style={{ background: BANNER_THEMES[t].bg }} />
                    ))}
                  </div>
                </div>
              )}

              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-[var(--color-brand)]" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Show this on the homepage
              </label>
              {msg && <Notice kind={msg.kind} onDone={() => setMsg(null)}>{msg.text}</Notice>}
            </div>

            <div className="flex gap-2 border-t border-line px-6 py-4">
              <button type="button" className="btn-outline" onClick={() => setF(null)}>Cancel</button>
              <button className="btn-primary flex-1" disabled={busy || uploading}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : f.id ? "Save changes" : "Add to homepage"}</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

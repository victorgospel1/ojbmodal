import { mutation, query } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import { assertImage, DEFAULT_SETTINGS, getSettingsDoc, requireAdmin } from "./lib";

export const get = query({
  args: {},
  handler: async (ctx) => {
    const s = await getSettingsDoc(ctx);
    const base = s ?? { ...DEFAULT_SETTINGS, instagram: undefined, logoId: undefined };
    return {
      storeName: base.storeName,
      logoUrl: base.logoId ? await ctx.storage.getUrl(base.logoId) : null,
      logoId: base.logoId ?? null,
      email: base.email,
      phone: base.phone,
      whatsapp: base.whatsapp,
      address: base.address,
      bannerText: base.bannerText,
      defaultDeliveryFee: base.defaultDeliveryFee,
      freeDeliveryThreshold: base.freeDeliveryThreshold,
      instagram: base.instagram ?? "",
    };
  },
});

export const update = mutation({
  args: {
    storeName: v.string(),
    logoId: v.optional(v.id("_storage")),
    email: v.string(),
    phone: v.string(),
    whatsapp: v.string(),
    address: v.string(),
    bannerText: v.string(),
    defaultDeliveryFee: v.number(),
    freeDeliveryThreshold: v.number(),
    instagram: v.optional(v.string()),
  },
  handler: async (ctx, a) => {
    await requireAdmin(ctx);
    if (a.storeName.trim().length < 2) throw new ConvexError("Store name is required");
    if (!/^\d{10,15}$/.test(a.whatsapp)) throw new ConvexError("WhatsApp number must be digits only in international format, e.g. 2348012345678");
    if (!/^\S+@\S+\.\S+$/.test(a.email)) throw new ConvexError("Enter a valid contact email");
    for (const n of [a.defaultDeliveryFee, a.freeDeliveryThreshold])
      if (!Number.isInteger(n) || n < 0) throw new ConvexError("Amounts must be whole numbers (0 or more)");
    if (a.instagram && !/^https:\/\/[^\s]+$/.test(a.instagram)) throw new ConvexError("Instagram link must start with https://");
    if (a.logoId) await assertImage(ctx, a.logoId);
    const existing = await getSettingsDoc(ctx);
    const data = { ...a, key: "main", storeName: a.storeName.trim() };
    if (existing) {
      if (existing.logoId && existing.logoId !== a.logoId) await ctx.storage.delete(existing.logoId);
      await ctx.db.replace(existing._id, data);
    } else await ctx.db.insert("settings", data);
  },
});

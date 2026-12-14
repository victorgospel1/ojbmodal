import { internalMutation } from "./_generated/server";
import { slugify } from "./lib";
import type { MutationCtx } from "./_generated/server";

/**
 * Sample data so the store looks alive on day one.
 * Run once:   npx convex run seed:run
 * Products are created WITHOUT photos (upload real ones from /admin → Products).
 */
export const run = internalMutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("categories").first();
    if (existing) return "Already seeded — nothing changed.";

    await ctx.db.insert("settings", {
      key: "main",
      storeName: "OJB Logistics",
      email: "hello@ojblogistics.com",
      phone: "+234 800 000 0000",
      whatsapp: "2348000000000",
      address: "Aba, Abia State, Nigeria",
      bannerText: "Free delivery on orders above ₦50,000 · Pay securely with Paystack",
      defaultDeliveryFee: 3500,
      freeDeliveryThreshold: 50000,
    });

    const cats: Record<string, ReturnType<typeof Object>> = {};
    const catDefs = [
      ["Necklaces", "gem"],
      ["Earrings", "sparkles"],
      ["Bracelets", "link"],
      ["Rings", "circle"],
      ["Watches", "watch"],
      ["Bags", "bag"],
      ["Belts", "tag"],
      ["Sunglasses", "glasses"],
      ["Hair Accessories", "crown"],
    ] as const;
    for (let i = 0; i < catDefs.length; i++) {
      const [name, icon] = catDefs[i];
      cats[name] = await ctx.db.insert("categories", { name, slug: slugify(name), icon, order: i });
    }

    type P = [string, string, number, number | null, string, boolean, ("size" | "color" | null), string[]?];
    const rings = ["6", "7", "8", "9"];
    const watchColors = ["Gold", "Silver", "Rose Gold"];
    const bagColors = ["Black", "Tan", "Cream"];
    const products: P[] = [
      ["Gold Plated Layered Necklace", "Necklaces", 12500, 16000, "Delicate three-layer chain necklace in tarnish-resistant gold plating. Adjustable length, lightweight for all-day wear.", true, null],
      ["Pearl Pendant Choker", "Necklaces", 9800, null, "Freshwater-style pearls on a fine chain with an extender. Elegant for weddings, church and dinner dates.", false, null],
      ["Stainless Steel Cuban Chain", "Necklaces", 18500, 22000, "Heavy 6mm Cuban link chain that will not fade or turn your skin green. Secure lobster clasp.", true, null],
      ["Crystal Drop Earrings", "Earrings", 6500, 8500, "Sparkling crystal drops on hypoallergenic posts. Light enough to wear from morning to night.", true, null],
      ["Gold Hoop Earrings (Medium)", "Earrings", 5500, null, "Classic 30mm hoops with a smooth polished finish. A wardrobe staple that goes with everything.", false, null],
      ["Pearl Stud Set (3 pairs)", "Earrings", 7200, 9500, "Three pairs of pearl studs in different sizes. Gift-boxed and ready to give.", false, null],
      ["Charm Bracelet with Heart", "Bracelets", 8200, null, "Adjustable chain bracelet with a heart charm and tiny crystal accents.", false, null],
      ["Beaded Stretch Bracelet Set", "Bracelets", 4500, 6000, "Set of five handmade stretch bracelets in mixed natural-stone tones.", true, null],
      ["Tennis Bracelet (Silver)", "Bracelets", 15800, null, "Sparkling line of cubic zirconia on a secure fold-over clasp.", false, null],
      ["Minimal Band Ring", "Rings", 4800, null, "Smooth stainless steel band that stacks beautifully. Choose your size.", false, "size", rings],
      ["Solitaire Crystal Ring", "Rings", 7600, 9800, "A single brilliant crystal in a four-prong setting. Choose your size.", true, "size", rings],
      ["Twisted Rope Ring", "Rings", 5200, null, "Rope-twist design in polished gold tone. Choose your size.", false, "size", rings],
      ["Classic Analog Wristwatch", "Watches", 28500, 35000, "Stainless steel case, scratch-resistant glass, quartz movement, 3ATM water resistance. Choose your colour.", true, "color", watchColors],
      ["Slim Mesh Strap Watch", "Watches", 21000, null, "Ultra-thin face with an adjustable mesh strap that fits any wrist. Choose your colour.", false, "color", watchColors],
      ["Square Face Ladies Watch", "Watches", 19500, 24000, "Vintage-inspired square dial with a fine link bracelet. Choose your colour.", false, "color", watchColors],
      ["Leather Crossbody Bag", "Bags", 32000, 40000, "Soft faux-leather crossbody with zip closure, inner pocket and adjustable strap. Choose your colour.", true, "color", bagColors],
      ["Structured Tote Bag", "Bags", 38500, null, "Roomy tote that holds a 14-inch laptop. Reinforced handles and magnetic closure. Choose your colour.", false, "color", bagColors],
      ["Mini Clutch Purse", "Bags", 14500, 18000, "Pocket-sized evening clutch with a detachable chain strap. Choose your colour.", false, "color", bagColors],
      ["Genuine Leather Belt", "Belts", 11500, null, "Full-grain leather belt with a brushed metal buckle.", false, null],
      ["Woven Fashion Belt", "Belts", 6800, 8500, "Stretch woven belt in a neutral tone, comfortable with jeans or dresses.", false, null],
      ["Oversized Square Sunglasses", "Sunglasses", 9500, 12500, "UV400 protection with a bold square frame. Includes pouch and cleaning cloth.", true, null],
      ["Retro Round Shades", "Sunglasses", 8800, null, "Lightweight round frames with polarised lenses.", false, null],
      ["Satin Scrunchie Set (5)", "Hair Accessories", 3200, 4200, "Five silky satin scrunchies that protect hair from breakage.", false, null],
      ["Pearl Hair Clips (Set of 4)", "Hair Accessories", 3800, null, "Four pearl-trimmed snap clips for quick, elegant styling.", false, null],
    ];

    for (const [name, cat, price, compare, desc, featured, variantKind, options] of products) {
      const variants = options
        ? options.map((o, i) => ({
            id: `v${i + 1}`,
            ...(variantKind === "size" ? { size: o } : { color: o }),
            stock: 3 + ((i * 7 + name.length) % 12),
          }))
        : [];
      await ctx.db.insert("products", {
        name,
        slug: slugify(name),
        description: desc,
        price,
        ...(compare ? { compareAtPrice: compare } : {}),
        categoryId: cats[cat] as never,
        images: [],
        variants,
        stock: options ? 0 : 6 + (name.length % 20),
        featured,
        status: "published",
        sold: (name.length * 3) % 40,
      });
    }

    const lagosRegion: [string, number][] = [["Lagos", 2500], ["Abia", 1500], ["FCT (Abuja)", 4000], ["Rivers", 3000], ["Anambra", 2500], ["Imo", 2500]];
    for (const [state, fee] of lagosRegion) await ctx.db.insert("deliveryRates", { state, fee });

    await ctx.db.insert("coupons", { code: "WELCOME10", type: "percent", value: 10, minSubtotal: 10000, usedCount: 0, active: true });

    await insertDefaultBanners(ctx);

    return "Seeded: 9 categories, 24 products, delivery rates, coupon WELCOME10 and homepage banners.";
  },
});

/** The homepage banners of the current design: one headline, three collection tiles, one closing strip. */
async function insertDefaultBanners(ctx: MutationCtx) {
  const banner = (kind: "hero" | "promo" | "wide", order: number, title: string, subtitle: string, cta: string, link: string, theme: string) =>
    ctx.db.insert("banners", { kind, order, title, subtitle, cta, link, theme, active: true });
  await banner("hero", 0, "Beautifully Stylish, Naturally You", "Fresh jewellery and accessories at fixed, honest prices. Secure Paystack payment and delivery across Nigeria.", "Explore Products", "/shop", "ink");
  await banner("promo", 0, "Everyday Jewellery", "Layer it, stack it, love it", "Shop now", "/shop?category=necklaces", "pink");
  await banner("promo", 1, "Bags & Clutches", "Carry it with style", "Shop now", "/shop?category=bags", "sun");
  await banner("promo", 2, "Shades Season", "UV400 protection, bold looks", "Shop now", "/shop?category=sunglasses", "lilac");
  await banner("wide", 0, "Free Delivery On Orders Above ₦50,000", "Pay securely with Paystack. Delivery across Nigeria.", "Order Now", "/shop", "ink");
}

/**
 * One-time upgrade for stores seeded with the first design:
 *   npx convex run seed:refreshBanners
 * Removes banners that have no uploaded photo and puts back the current defaults. Banners with photos are kept.
 */
export const refreshBanners = internalMutation({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query("banners").collect();
    for (const b of all) if (!b.imageId) await ctx.db.delete(b._id);
    await insertDefaultBanners(ctx);
    return "Homepage banners refreshed.";
  },
});

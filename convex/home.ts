import { query } from "./_generated/server";
import { cardProduct, categoryMap } from "./lib";

/** One round trip for the whole homepage (kind to slow mobile networks). */
export const get = query({
  args: {},
  handler: async (ctx) => {
    const cats = await categoryMap(ctx);
    const categories = [...cats.values()].sort((a, b) => a.order - b.order);
    const products = await ctx.db.query("products").withIndex("by_status", (q) => q.eq("status", "published")).collect();
    products.sort((a, b) => b._creationTime - a._creationTime);

    const card = (p: (typeof products)[number]) => cardProduct(ctx, p, cats);
    const onSale = products.filter((p) => p.compareAtPrice !== undefined);
    const featured = products.filter((p) => p.featured);

    const deals = (onSale.length >= 5 ? onSale : [...onSale, ...featured, ...products]).filter(
      (p, i, arr) => arr.findIndex((x) => x._id === p._id) === i,
    );

    const rows = [];
    for (const c of categories) {
      const inCat = products.filter((p) => p.categoryId === c._id).sort((a, b) => b.sold - a.sold || b._creationTime - a._creationTime);
      if (inCat.length === 0) continue;
      rows.push({
        title: `Bestsellers in ${c.name}`,
        href: `/shop?category=${c.slug}`,
        products: await Promise.all(inCat.slice(0, 6).map(card)),
      });
      if (rows.length === 8) break;
    }

    const bannerRows = await ctx.db.query("banners").collect();
    const banners = await Promise.all(
      bannerRows
        .filter((b) => b.active)
        .sort((a, b) => a.order - b.order)
        .map(async (b) => ({
          _id: b._id,
          kind: b.kind,
          title: b.title,
          subtitle: b.subtitle,
          cta: b.cta,
          note: b.note,
          link: b.link || "/shop",
          theme: b.theme,
          image: b.imageId ? await ctx.storage.getUrl(b.imageId) : null,
        })),
    );

    return {
      categories: await Promise.all(
        categories.map(async (c) => ({
          _id: c._id,
          name: c.name,
          slug: c.slug,
          icon: c.icon ?? null,
          image: c.imageId ? await ctx.storage.getUrl(c.imageId) : null,
          count: products.filter((p) => p.categoryId === c._id).length,
        })),
      ),
      deals: await Promise.all(deals.slice(0, 12).map(card)),
      sale: await Promise.all(onSale.slice(0, 12).map(card)),
      newArrivals: await Promise.all(products.slice(0, 12).map(card)),
      rows,
      bestSellers: await Promise.all(
        [...products]
          .sort((a, b) => b.sold - a.sold || b._creationTime - a._creationTime)
          .slice(0, 6)
          .map(async (p) => ({ ...(await card(p)), description: p.description.slice(0, 110) })),
      ),
      banners,
      top: await (async () => {
        const best = [...products].sort((a, b) => b.sold - a.sold || b._creationTime - a._creationTime)[0];
        return best ? { ...(await card(best)), description: best.description.slice(0, 240) } : null;
      })(),
    };
  },
});

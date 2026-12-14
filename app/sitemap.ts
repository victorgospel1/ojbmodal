import type { MetadataRoute } from "next";
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const now = new Date();
  const statics = ["", "/shop", "/about", "/contact", "/faq", "/shipping-returns", "/terms", "/privacy", "/track"].map((p) => ({
    url: `${base}${p}`,
    lastModified: now,
    changeFrequency: p === "" || p === "/shop" ? ("daily" as const) : ("monthly" as const),
    priority: p === "" ? 1 : p === "/shop" ? 0.9 : 0.4,
  }));
  try {
    const [products, categories] = await Promise.all([fetchQuery(api.products.slugs), fetchQuery(api.categories.list)]);
    return [
      ...statics,
      ...categories.map((c) => ({ url: `${base}/shop?category=${c.slug}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.7 })),
      ...products.map((p) => ({ url: `${base}/product/${p.slug}`, lastModified: new Date(p.updated), changeFrequency: "weekly" as const, priority: 0.8 })),
    ];
  } catch {
    return statics;
  }
}

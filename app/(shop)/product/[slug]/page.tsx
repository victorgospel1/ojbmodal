import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchQuery, preloadQuery, preloadedQueryResult } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import ProductView from "./ProductView";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await fetchQuery(api.products.bySlug, { slug });
  if (!p) return { title: "Product not found" };
  const desc = p.description.replace(/\s+/g, " ").slice(0, 155);
  return {
    title: p.name,
    description: desc,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: {
      type: "website",
      title: p.name,
      description: desc,
      url: `/product/${p.slug}`,
      images: p.images[0] ? [{ url: p.images[0] }] : undefined,
    },
    twitter: { card: "summary_large_image", title: p.name, description: desc, images: p.images[0] ? [p.images[0]] : undefined },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const preloaded = await preloadQuery(api.products.bySlug, { slug });
  const p = preloadedQueryResult(preloaded);
  if (!p) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description,
    image: p.images,
    category: p.category?.name,
    url: `${siteUrl}/product/${p.slug}`,
    offers: {
      "@type": "Offer",
      priceCurrency: "NGN",
      price: p.price,
      availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${siteUrl}/product/${p.slug}`,
      itemCondition: "https://schema.org/NewCondition",
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ProductView preloaded={preloaded} />
    </>
  );
}

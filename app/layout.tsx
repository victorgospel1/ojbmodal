import type { Metadata, Viewport } from "next";
import { preloadQuery, fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import Providers from "@/components/Providers";
import "./globals.css";

export const dynamic = "force-dynamic";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export async function generateMetadata(): Promise<Metadata> {
  let name = "OJB Logistics";
  try {
    name = (await fetchQuery(api.settings.get)).storeName;
  } catch {
    /* backend not reachable yet: fall back to the default name */
  }
  return {
    metadataBase: new URL(siteUrl),
    title: { default: `${name} — Fashion & Jewellery Accessories`, template: `%s | ${name}` },
    description: `Shop fashion and jewellery accessories at ${name}. Fixed prices in Naira, secure Paystack payment and delivery across Nigeria.`,
    openGraph: { type: "website", siteName: name, locale: "en_NG" },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = { themeColor: "#1e40af", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
    return (
      <html lang="en" data-scroll-behavior="smooth">
        <body style={{ fontFamily: "system-ui", padding: 32 }}>
          <h1>Setup needed</h1>
          <p>
            Set <code>NEXT_PUBLIC_CONVEX_URL</code> in <code>.env.local</code> (run <code>npx convex dev</code> to get it) and restart.
          </p>
        </body>
      </html>
    );
  }
  const preloadedSettings = await preloadQuery(api.settings.get);
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <Providers preloadedSettings={preloadedSettings}>{children}</Providers>
      </body>
    </html>
  );
}

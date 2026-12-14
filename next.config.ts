import type { NextConfig } from "next";

const convexHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_CONVEX_URL ?? "").hostname;
  } catch {
    return undefined;
  }
})();

const config: NextConfig = {
  images: {
    // Product images live in Convex file storage (served from the deployment's .convex.cloud host)
    remotePatterns: [
      { protocol: "https", hostname: "**.convex.cloud" },
      ...(convexHost ? [{ protocol: "https" as const, hostname: convexHost }] : []),
    ],
    formats: ["image/avif", "image/webp"],
  },
  poweredByHeader: false,
};

export default config;

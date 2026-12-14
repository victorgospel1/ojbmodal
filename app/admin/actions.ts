"use server";

import { headers } from "next/headers";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

/**
 * Local development convenience: lets the admin page sign in automatically.
 * Returns credentials only for requests on localhost in a non-production build,
 * so the admin is never auto-opened on a deployed site.
 */
export async function getLocalAdminCredentials(): Promise<{ email: string; password: string } | null> {
  if (process.env.NODE_ENV === "production") return null;
  if (process.env.ADMIN_AUTO_LOGIN !== "1") return null;

  const host = ((await headers()).get("host") ?? "").split(":")[0].trim().toLowerCase();
  if (!LOCAL_HOSTS.has(host)) return null;

  const email = process.env.ADMIN_EMAIL?.trim();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return null;

  return { email, password };
}

import type { Metadata } from "next";
import StaticPageView from "@/components/StaticContent";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How we handle your personal data.",
  alternates: { canonical: "/privacy" },
};

export default function Page() {
  return <StaticPageView page="privacy" />;
}

import type { Metadata } from "next";
import StaticPageView from "@/components/StaticContent";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Reach us on WhatsApp, phone or email.",
  alternates: { canonical: "/contact" },
};

export default function Page() {
  return <StaticPageView page="contact" />;
}

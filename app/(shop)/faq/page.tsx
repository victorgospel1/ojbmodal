import type { Metadata } from "next";
import StaticPageView from "@/components/StaticContent";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Answers about ordering, payment and delivery.",
  alternates: { canonical: "/faq" },
};

export default function Page() {
  return <StaticPageView page="faq" />;
}

import type { Metadata } from "next";
import StaticPageView from "@/components/StaticContent";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Terms for ordering from the store.",
  alternates: { canonical: "/terms" },
};

export default function Page() {
  return <StaticPageView page="terms" />;
}

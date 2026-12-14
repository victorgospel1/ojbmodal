import type { Metadata } from "next";
import StaticPageView from "@/components/StaticContent";

export const metadata: Metadata = {
  title: "About us",
  description: "Who we are and how shopping works.",
  alternates: { canonical: "/about" },
};

export default function Page() {
  return <StaticPageView page="about" />;
}

import type { Metadata } from "next";
import StaticPageView from "@/components/StaticContent";

export const metadata: Metadata = {
  title: "Shipping & Returns",
  description: "Delivery fees, times and our returns policy.",
  alternates: { canonical: "/shipping-returns" },
};

export default function Page() {
  return <StaticPageView page="shipping" />;
}

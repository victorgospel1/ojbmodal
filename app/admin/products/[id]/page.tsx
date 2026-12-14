"use client";

import { useParams } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { BackLink, PageTitle } from "../../ui";
import ProductForm from "../ProductForm";

export default function EditProduct() {
  const { id } = useParams<{ id: string }>();
  const product = useQuery(api.products.adminGet, { id: id as Id<"products"> });
  return (
    <>
      <BackLink href="/admin/products">Products</BackLink>
      <PageTitle title="Edit product" />
      {product === undefined ? <div className="skeleton h-96" /> : product === null ? <p className="text-sm text-muted">Product not found.</p> : <ProductForm key={product._id} initial={product} />}
    </>
  );
}

"use client";

import { BackLink, PageTitle } from "../../ui";
import ProductForm from "../ProductForm";

export default function NewProduct() {
  return (
    <>
      <BackLink href="/admin/products">Products</BackLink>
      <PageTitle title="Add product" />
      <ProductForm />
    </>
  );
}

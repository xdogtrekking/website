"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import type { Product } from "@/config/catalog";
import { AddToCart } from "./AddToCart";

function ProductPageCartInner({ product }: { product: Product }) {
  const params = useSearchParams();
  const requested = params.get("collection")?.trim() ?? "";
  const member = Boolean(requested && (product.collectionIds ?? []).includes(requested));
  return <AddToCart product={product} collectionId={member ? requested : undefined} />;
}

/** Product-page add. A collection query stores collectionId only when the product belongs to that collection. */
export function ProductPageCart({ product }: { product: Product }) {
  return (
    <Suspense fallback={<AddToCart product={product} />}>
      <ProductPageCartInner product={product} />
    </Suspense>
  );
}

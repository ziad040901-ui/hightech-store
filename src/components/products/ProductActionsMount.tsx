"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";

const ProductDetailActions = dynamic(() => import("./ProductDetailActions"), {
  ssr: false,
  loading: () => (
    <div
      aria-label="Chargement du module panier"
      className="h-12 w-48 animate-pulse rounded-full bg-white/15"
    />
  ),
});

type ProductActionsMountProps = ComponentProps<typeof ProductDetailActions>;

// Screenshot hint for section 6.5: this buy action is shipped as a separate client chunk.
export default function ProductActionsMount(props: ProductActionsMountProps) {
  return <ProductDetailActions {...props} />;
}

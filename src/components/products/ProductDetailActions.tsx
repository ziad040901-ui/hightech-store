"use client";

import { ShoppingCart } from "lucide-react";
import { startTransition } from "react";
import { useOptimisticCart } from "@/hooks/useOptimisticCart";
import type { Product } from "@/lib/store";

export default function ProductDetailActions(product: Product) {
  const { addToCart, isAdding } = useOptimisticCart();

  return (
    <button
      type="button"
      onClick={() => {
        startTransition(() => {
          addToCart(product, { source: "product_detail" });
        });
      }}
      disabled={isAdding}
      className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-slate-950 shadow-[0_18px_45px_rgba(255,255,255,0.16)] transition duration-300 hover:-translate-y-0.5 hover:bg-slate-100 disabled:opacity-60"
    >
      <ShoppingCart size={18} />
      {isAdding ? "Ajout..." : "Ajouter au panier"}
    </button>
  );
}

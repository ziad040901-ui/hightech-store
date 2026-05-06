/**
 * 📋 SECTION 6.5 - Code Splitting & Lazy Loading
 * 
 * Composant dynamique pour les actions de détail produit
 * Charge le composant côté client après l'hydratation
 * Réduit le JavaScript initial et améliore le FCP (First Contentful Paint)
 */

"use client";

import dynamic from "next/dynamic";
import { Product } from "@/lib/store";

/**
 * Lazy load ProductDetailActions
 * - ssr: false = Charger uniquement côté client
 * - loading = Fallback UI pendant le chargement
 */
const ProductDetailActionsLazy = dynamic(
  () => import("@/components/products/ProductDetailActions"),
  {
    ssr: false,
    loading: () => (
      <button
        disabled
        className="inline-flex items-center justify-center gap-2 rounded-full bg-white/10 px-7 py-3.5 text-sm font-semibold text-slate-950 opacity-50"
      >
        Chargement...
      </button>
    ),
  }
);

export function ProductDetailActionsWrapper(product: Product) {
  return <ProductDetailActionsLazy {...product} />;
}

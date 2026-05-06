import type { Metadata } from "next";
import ProductsExplorer from "@/components/products/ProductsExplorer";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  DEFAULT_PRODUCTS_LIMIT,
  getCatalogCategories,
} from "@/lib/product-catalog";
import {
  getCachedCatalogProducts,
  getCachedPaginatedProducts,
} from "@/lib/product-cache";
import {
  buildBreadcrumbJsonLd,
  buildProductListJsonLd,
  buildProductsMetadata,
  siteConfig,
} from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildProductsMetadata();

type ProductsPageProps = {
  searchParams?: Promise<{
    category?: string;
  }>;
};

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = searchParams ? await searchParams : undefined;
  const initialCategory = params?.category || "Tous";
  const initialFilters = {
    category: initialCategory,
    sortBy: "name" as const,
    minPrice: 0,
    maxPrice: 3000,
    search: "",
  };

  const [initialData, allProducts] = await Promise.all([
    getCachedPaginatedProducts(initialFilters, 1, DEFAULT_PRODUCTS_LIMIT),
    getCachedCatalogProducts(),
  ]);

  return (
    <>
      <JsonLd data={buildProductListJsonLd(allProducts)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Accueil", item: siteConfig.siteUrl },
          { name: "Produits", item: `${siteConfig.siteUrl}/products` },
        ])}
      />
      <ProductsExplorer
        categories={getCatalogCategories()}
        initialCategory={initialCategory}
        initialData={initialData}
      />
    </>
  );
}

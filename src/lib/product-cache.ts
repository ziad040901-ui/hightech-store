import { unstable_cache } from "next/cache";
import {
  DEFAULT_PRODUCTS_LIMIT,
  getAllCatalogProducts,
  getCatalogProductById,
  paginateProducts,
  type CatalogProduct,
  type PaginatedProductsResult,
  type ProductFilters,
} from "@/lib/product-catalog";
import { getOrSetRuntimeCache, runtimeCacheMode } from "@/lib/runtime-cache";

export const PRODUCTS_CACHE_TAG = "products";
export const PRODUCTS_LIST_CACHE_TAG = "products:list";
export const PRODUCT_DETAIL_CACHE_TAG = "products:detail";
export const PRODUCTS_CACHE_REVALIDATE_SECONDS = 60;

type NormalizedProductFilters = Required<
  Pick<ProductFilters, "search" | "category" | "minPrice" | "maxPrice" | "sortBy">
>;

function normalizeProductFilters(filters: ProductFilters = {}): NormalizedProductFilters {
  return {
    search: filters.search || "",
    category: filters.category || "Tous",
    minPrice: filters.minPrice ?? 0,
    maxPrice: filters.maxPrice ?? Number.MAX_SAFE_INTEGER,
    sortBy: filters.sortBy ?? "name",
  };
}

export function serializeProductFilters(filters: ProductFilters = {}) {
  return JSON.stringify(normalizeProductFilters(filters));
}

const getCachedAllCatalogProductsInternal = unstable_cache(
  async () =>
    getOrSetRuntimeCache<CatalogProduct[]>(
      "catalog:products:all",
      PRODUCTS_CACHE_REVALIDATE_SECONDS,
      getAllCatalogProducts
    ),
  ["catalog-products-all"],
  {
    revalidate: PRODUCTS_CACHE_REVALIDATE_SECONDS,
    tags: [PRODUCTS_CACHE_TAG, PRODUCTS_LIST_CACHE_TAG],
  }
);

const getCachedCatalogProductByIdInternal = unstable_cache(
  async (productId: number) =>
    getOrSetRuntimeCache<CatalogProduct | null>(
      `catalog:products:detail:${productId}`,
      PRODUCTS_CACHE_REVALIDATE_SECONDS,
      () => getCatalogProductById(productId)
    ),
  ["catalog-product-by-id"],
  {
    revalidate: PRODUCTS_CACHE_REVALIDATE_SECONDS,
    tags: [PRODUCTS_CACHE_TAG, PRODUCT_DETAIL_CACHE_TAG],
  }
);

const getCachedPaginatedProductsInternal = unstable_cache(
  async (serializedFilters: string, page: number, limit: number) =>
    getOrSetRuntimeCache<PaginatedProductsResult>(
      `catalog:products:paginated:${serializedFilters}:${page}:${limit}`,
      PRODUCTS_CACHE_REVALIDATE_SECONDS,
      () => paginateProducts(JSON.parse(serializedFilters) as ProductFilters, page, limit)
    ),
  ["catalog-products-paginated"],
  {
    revalidate: PRODUCTS_CACHE_REVALIDATE_SECONDS,
    tags: [PRODUCTS_CACHE_TAG, PRODUCTS_LIST_CACHE_TAG],
  }
);

// Screenshot hint for section 6.7: expose this in route headers/UI to prove Redis or memory fallback.
export function getProductRuntimeCacheMode() {
  return runtimeCacheMode;
}

export async function getCachedCatalogProducts() {
  return getCachedAllCatalogProductsInternal();
}

export async function getCachedCatalogProductById(productId: number) {
  return getCachedCatalogProductByIdInternal(productId);
}

export async function getCachedPaginatedProducts(
  filters: ProductFilters = {},
  page = 1,
  limit = DEFAULT_PRODUCTS_LIMIT
) {
  return getCachedPaginatedProductsInternal(serializeProductFilters(filters), page, limit);
}

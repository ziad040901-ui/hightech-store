import { categories, products } from "@/lib/products";

export type CatalogProduct = (typeof products)[number];

export type ProductSort = "name" | "price-low" | "price-high";

export type ProductFilters = {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: ProductSort;
};

export type PaginatedProductsResult = {
  products: CatalogProduct[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
};

export const DEFAULT_PRODUCTS_LIMIT = 8;

export function getCatalogCategories() {
  return categories;
}

export function getAllCatalogProducts() {
  return products;
}

export function getCatalogProductById(productId: number) {
  return products.find((product) => product.id === productId) ?? null;
}

export function filterProducts({
  search = "",
  category = "Tous",
  minPrice = 0,
  maxPrice = Number.MAX_SAFE_INTEGER,
  sortBy = "name",
}: ProductFilters = {}) {
  const normalizedSearch = search.trim().toLowerCase();

  const filtered = products.filter((product) => {
    const matchesSearch =
      normalizedSearch.length === 0 ||
      product.name.toLowerCase().includes(normalizedSearch) ||
      product.description.toLowerCase().includes(normalizedSearch);

    const matchesCategory = category === "Tous" || product.category === category;
    const matchesPrice = product.price >= minPrice && product.price <= maxPrice;

    return matchesSearch && matchesCategory && matchesPrice;
  });

  filtered.sort((a, b) => {
    switch (sortBy) {
      case "price-low":
        return a.price - b.price;
      case "price-high":
        return b.price - a.price;
      case "name":
      default:
        return a.name.localeCompare(b.name);
    }
  });

  return filtered;
}

export function paginateProducts(
  filters: ProductFilters,
  page = 1,
  limit = DEFAULT_PRODUCTS_LIMIT
): PaginatedProductsResult {
  const safePage = Math.max(1, page);
  const safeLimit = Math.max(1, limit);
  const filtered = filterProducts(filters);
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const startIndex = (safePage - 1) * safeLimit;
  const paginated = filtered.slice(startIndex, startIndex + safeLimit);

  return {
    products: paginated,
    total,
    page: safePage,
    limit: safeLimit,
    totalPages,
    hasMore: safePage < totalPages,
  };
}

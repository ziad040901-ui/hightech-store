import { categories, products } from "@/lib/products";
import {
  generateSearchSuggestions,
  searchProducts,
  suggestCorrection,
  type SearchResult,
  type SearchSuggestion,
} from "@/lib/search-engine";

export type CatalogProduct = (typeof products)[number];

export type ProductSort = "name" | "price-low" | "price-high" | "relevance";

export type ProductFilters = {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: ProductSort;
};

export type ProductWithSearch = CatalogProduct & {
  searchScore?: number;
  matchType?: SearchResult["matchType"];
  correctedTerm?: string;
  matchedTerm?: string;
};

export type PaginatedProductsResult = {
  products: ProductWithSearch[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
  searchCorrection?: {
    original: string;
    corrected: string;
    confidence: number;
  };
  searchSuggestions?: SearchSuggestion[];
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
}: ProductFilters = {}): ProductWithSearch[] {
  // 📋 SECTION 8.3 - Advanced search with fuzzy matching and relevance scoring
  const trimmedSearch = search.trim();

  let filtered: ProductWithSearch[] = [];

  // Phase 1: Search with fuzzy matching if search term provided
  if (trimmedSearch.length > 0) {
    const searchResults = searchProducts(trimmedSearch, products, {
      fuzzyThreshold: 2,
      minScoreThreshold: 0.3,
    });

    // Map search results to products with search metadata
    filtered = searchResults.map((result) => ({
      ...result.product,
      searchScore: result.score,
      matchType: result.matchType,
      correctedTerm: result.correctedTerm,
      matchedTerm: result.matchedTerm,
    }));
  } else {
    // No search term: return all products without search scores
    filtered = products.map((p) => ({ ...p }));
  }

  // Phase 2: Apply category filter
  if (category !== "Tous") {
    filtered = filtered.filter((product) => product.category === category);
  }

  // Phase 3: Apply price filter
  filtered = filtered.filter(
    (product) => product.price >= minPrice && product.price <= maxPrice
  );

  // Phase 4: Sort results
  filtered.sort((a, b) => {
    switch (sortBy) {
      case "price-low":
        return a.price - b.price;
      case "price-high":
        return b.price - a.price;
      case "relevance":
        // Sort by search score (descending), then by name
        if (a.searchScore !== undefined && b.searchScore !== undefined) {
          return b.searchScore - a.searchScore;
        }
        return a.name.localeCompare(b.name);
      case "name":
        if (trimmedSearch.length > 0) {
          return (b.searchScore ?? 0) - (a.searchScore ?? 0) || a.name.localeCompare(b.name);
        }
        return a.name.localeCompare(b.name);
      default:
        return a.name.localeCompare(b.name);
    }
  });

  return filtered;
}

/**
 * Enhanced filterProducts that also returns search correction suggestion
 * Used by paginateProducts to include correction in response
 */
export function filterProductsWithCorrection({
  search = "",
  category = "Tous",
  minPrice = 0,
  maxPrice = Number.MAX_SAFE_INTEGER,
  sortBy = "name",
}: ProductFilters = {}): {
  products: ProductWithSearch[];
  correction?: { original: string; corrected: string; confidence: number };
  suggestions: SearchSuggestion[];
} {
  const filtered = filterProducts({
    search,
    category,
    minPrice,
    maxPrice,
    sortBy,
  });

  const suggestions =
    search.trim().length > 0
      ? generateSearchSuggestions(search, products, { maxSuggestions: 4 })
      : [];
  let correction: { original: string; corrected: string; confidence: number } | undefined;

  // Check for typo corrections if there are no results or if fuzzy matching corrected the query.
  if (search.trim().length > 0) {
    const suggestion = suggestCorrection(search, products);
    const bestCorrectedTerm =
      filtered.find((product) => product.correctedTerm)?.correctedTerm || suggestion?.corrected;

    if (bestCorrectedTerm && bestCorrectedTerm.toLowerCase() !== search.trim().toLowerCase()) {
      correction = {
        original: search,
        corrected: bestCorrectedTerm,
        confidence: suggestion?.confidence ?? filtered[0]?.searchScore ?? 0.7,
      };
    }
  }

  return { products: filtered, correction, suggestions };
}

export function paginateProducts(
  filters: ProductFilters,
  page = 1,
  limit = DEFAULT_PRODUCTS_LIMIT
): PaginatedProductsResult {
  const safePage = Math.max(1, page);
  const safeLimit = Math.max(1, limit);
  
  const { products: filtered, correction, suggestions } = filterProductsWithCorrection(filters);
  
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const startIndex = (safePage - 1) * safeLimit;
  const paginated = filtered.slice(startIndex, startIndex + safeLimit);

  const result: PaginatedProductsResult = {
    products: paginated,
    total,
    page: safePage,
    limit: safeLimit,
    totalPages,
    hasMore: safePage < totalPages,
  };

  if (correction) {
    result.searchCorrection = correction;
  }

  if (suggestions.length > 0) {
    result.searchSuggestions = suggestions;
  }

  return result;
}

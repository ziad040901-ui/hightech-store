// 📋 SECTION 8.3 - Search Relevance & Typo Tolerance
// Advanced search with fuzzy matching, typo tolerance, and relevance scoring

import type { CatalogProduct } from "@/lib/product-catalog";

/**
 * Calculates Levenshtein distance between two strings
 * Measures minimum edits needed to transform one string into another
 * @param a - First string
 * @param b - Second string
 * @returns Levenshtein distance (lower = more similar)
 */
export function levenshteinDistance(a: string, b: string): number {
  const aLen = a.length;
  const bLen = b.length;

  if (aLen === 0) return bLen;
  if (bLen === 0) return aLen;

  const matrix: number[][] = Array.from({ length: bLen + 1 }, () =>
    Array(aLen + 1).fill(0)
  );

  for (let i = 0; i <= aLen; i++) matrix[0][i] = i;
  for (let i = 0; i <= bLen; i++) matrix[i][0] = i;

  for (let j = 1; j <= bLen; j++) {
    for (let i = 1; i <= aLen; i++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1, // deletion
        matrix[j - 1][i] + 1, // insertion
        matrix[j - 1][i - 1] + cost // substitution
      );
    }
  }

  return matrix[bLen][aLen];
}

/**
 * Calculates similarity score between two strings (0-1)
 * Uses Levenshtein distance normalized by length
 * @param a - First string
 * @param b - Second string
 * @param maxDistance - Maximum distance to consider as match (default: 2)
 * @returns Similarity score 0-1 (1 = exact match, 0 = no match)
 */
export function calculateSimilarity(
  a: string,
  b: string,
  maxDistance = 2
): number {
  const distance = levenshteinDistance(a.toLowerCase(), b.toLowerCase());

  // If distance exceeds threshold, no match
  if (distance > maxDistance) {
    return 0;
  }

  // Normalize distance to 0-1 scale
  const maxLen = Math.max(a.length, b.length);
  return 1 - distance / maxLen;
}

function normalizeSearchText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(value: string) {
  return normalizeSearchText(value)
    .split(" ")
    .filter((word) => word.length > 0);
}

export function fuzzyMatch(
  query: string,
  candidate: string,
  maxDistance = 2
): { matched: boolean; score: number; distance: number; correctedTerm?: string } {
  const normalizedQuery = normalizeSearchText(query);
  const normalizedCandidate = normalizeSearchText(candidate);

  if (!normalizedQuery || !normalizedCandidate) {
    return { matched: false, score: 0, distance: Number.POSITIVE_INFINITY };
  }

  if (normalizedCandidate === normalizedQuery) {
    return { matched: true, score: 1, distance: 0 };
  }

  if (normalizedCandidate.startsWith(normalizedQuery)) {
    return { matched: true, score: 0.95, distance: 0 };
  }

  if (normalizedCandidate.includes(normalizedQuery)) {
    return { matched: true, score: 0.9, distance: 0 };
  }

  let best = {
    matched: false,
    score: 0,
    distance: Number.POSITIVE_INFINITY,
    correctedTerm: undefined as string | undefined,
  };

  for (const word of tokenize(candidate)) {
    const distance = levenshteinDistance(normalizedQuery, word);
    const dynamicDistance = Math.min(maxDistance, Math.max(1, Math.floor(word.length * 0.34)));
    const score = distance <= dynamicDistance ? 1 - distance / Math.max(word.length, 1) : 0;

    if (score > best.score) {
      best = {
        matched: score > 0,
        score,
        distance,
        correctedTerm: word,
      };
    }
  }

  return best;
}

export interface SearchResult {
  product: CatalogProduct;
  score: number;
  matchType:
    | "exact-name"
    | "start-name"
    | "contains-name"
    | "fuzzy-name"
    | "description"
    | "category";
  correctedTerm?: string;
  matchedTerm?: string;
}

export interface SearchSuggestion {
  term: string;
  productCount: number;
  confidence: number; // 0-1, higher = more confident
}

/**
 * Performs intelligent search on products with fuzzy matching
 * @param searchTerm - User search input
 * @param products - Array of products to search
 * @param options - Search options
 * @returns Array of SearchResult objects sorted by relevance score
 */
export function searchProducts(
  searchTerm: string,
  products: CatalogProduct[],
  options: {
    fuzzyThreshold?: number; // Max Levenshtein distance (default: 2)
    minScoreThreshold?: number; // Min score to include (default: 0.3)
    maxResults?: number; // Max results to return (default: 100)
  } = {}
): SearchResult[] {
  const { fuzzyThreshold = 2, minScoreThreshold = 0.3, maxResults = 100 } = options;
  const normalized = searchTerm.trim().toLowerCase();

  if (normalized.length === 0) {
    return [];
  }

  const results: SearchResult[] = [];
  const seenProductIds = new Set<number>();

  // Score each product
  for (const product of products) {
    const productNameLower = normalizeSearchText(product.name);
    const descriptionLower = normalizeSearchText(product.description);
    const categoryLower = normalizeSearchText(product.category);

    let bestScore = 0;
    let bestMatchType: SearchResult["matchType"] = "category";
    let correctedTerm: string | undefined;
    let matchedTerm: string | undefined;

    // 1. Exact full product name match (highest priority) - score: 1.0
    if (productNameLower === normalized) {
      bestScore = 1.0;
      bestMatchType = "exact-name";
      matchedTerm = product.name;
    }
    // 2. Name starts with search term - score: 0.95
    else if (productNameLower.startsWith(normalized)) {
      bestScore = 0.95;
      bestMatchType = "start-name";
      matchedTerm = product.name;
    }
    // 3. Name contains search term - score: 0.9
    else if (productNameLower.includes(normalized)) {
      bestScore = 0.9;
      bestMatchType = "contains-name";
      matchedTerm = product.name;
    }
    // 4. Fuzzy name match (Levenshtein distance on name tokens)
    else if (normalized.length >= 3) {
      const nameMatch = fuzzyMatch(normalized, product.name, fuzzyThreshold);
      if (nameMatch.matched && nameMatch.score > 0.6) {
        bestScore = 0.84 * nameMatch.score;
        bestMatchType = "fuzzy-name";
        matchedTerm = nameMatch.correctedTerm || product.name;
        if (nameMatch.distance > 0) {
          correctedTerm = nameMatch.correctedTerm || product.name;
        }
      }

      const descriptionMatch = fuzzyMatch(normalized, product.description, fuzzyThreshold);
      if (descriptionLower.includes(normalized) && bestScore < 0.7) {
        bestScore = 0.7;
        bestMatchType = "description";
        matchedTerm = normalized;
      } else if (descriptionMatch.matched && descriptionMatch.score > 0.64 && bestScore < 0.62) {
        bestScore = 0.62 * descriptionMatch.score;
        bestMatchType = "description";
        matchedTerm = descriptionMatch.correctedTerm;
        correctedTerm = descriptionMatch.distance > 0 ? descriptionMatch.correctedTerm : correctedTerm;
      }

      const categoryMatch = fuzzyMatch(normalized, product.category, fuzzyThreshold);
      if (categoryLower.includes(normalized) && bestScore < 0.55) {
        bestScore = 0.55;
        bestMatchType = "category";
        matchedTerm = product.category;
      } else if (categoryMatch.matched && categoryMatch.score > 0.7 && bestScore < 0.48) {
        bestScore = 0.48 * categoryMatch.score;
        bestMatchType = "category";
        matchedTerm = categoryMatch.correctedTerm || product.category;
        correctedTerm = categoryMatch.distance > 0 ? categoryMatch.correctedTerm : correctedTerm;
      }
    }
    // 5. Exact match in description for short queries
    else if (descriptionLower.includes(normalized)) {
      bestScore = 0.7;
      bestMatchType = "description";
      matchedTerm = normalized;
    }
    // 6. Category match
    else if (categoryLower.includes(normalized)) {
      bestScore = 0.55;
      bestMatchType = "category";
      matchedTerm = product.category;
    }

    // Add to results if score meets threshold and product not already included
    if (bestScore >= minScoreThreshold && !seenProductIds.has(product.id)) {
      results.push({
        product,
        score: bestScore,
        matchType: bestMatchType,
        correctedTerm,
        matchedTerm,
      });
      seenProductIds.add(product.id);
    }
  }

  // Sort by score (descending) and then by relevance tier
  results.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }

    // Tie-breaker: prioritize by match type
    const priorityMap: Record<SearchResult["matchType"], number> = {
      "exact-name": 5,
      "start-name": 4,
      "contains-name": 3,
      "fuzzy-name": 2,
      description: 2,
      category: 1,
    };
    return priorityMap[b.matchType] - priorityMap[a.matchType];
  });

  return results.slice(0, maxResults);
}

/**
 * Generates search suggestions based on available products
 * @param searchTerm - User search input
 * @param products - Array of products
 * @param options - Options
 * @returns Array of suggestions sorted by relevance
 */
export function generateSearchSuggestions(
  searchTerm: string,
  products: CatalogProduct[],
  options: {
    maxSuggestions?: number; // Max suggestions to return (default: 5)
    minProductCount?: number; // Min products for suggestion (default: 1)
  } = {}
): SearchSuggestion[] {
  const { maxSuggestions = 5, minProductCount = 1 } = options;
  const normalized = searchTerm.trim().toLowerCase();

  if (normalized.length < 2) {
    return [];
  }

  const suggestionMap = new Map<string, { count: number; score: number }>();

  // Collect product names and categories as suggestions
  for (const product of products) {
    const nameLower = product.name.toLowerCase();
    const categoryLower = product.category.toLowerCase();

    // Exact product name match
    if (nameLower.includes(normalized)) {
      const key = product.name;
      const current = suggestionMap.get(key) || { count: 0, score: 0 };
      current.count++;
      current.score = Math.max(current.score, 1.0); // Exact match
      suggestionMap.set(key, current);
    }

    // Fuzzy product name token match
    const nameMatch = fuzzyMatch(normalized, product.name, 2);
    if (nameMatch.matched && nameMatch.score > 0.6 && nameMatch.score < 1.0) {
      const key = product.name;
      const current = suggestionMap.get(key) || { count: 0, score: 0 };
      current.count++;
      current.score = Math.max(current.score, nameMatch.score);
      suggestionMap.set(key, current);
    }

    // Category match
    if (categoryLower.includes(normalized) && categoryLower !== normalized) {
      const key = product.category;
      const current = suggestionMap.get(key) || { count: 0, score: 0 };
      current.count++;
      current.score = Math.max(current.score, 0.8);
      suggestionMap.set(key, current);
    }
  }

  // Convert to array and filter by minimum product count
  const suggestions: SearchSuggestion[] = Array.from(suggestionMap)
    .filter(([, { count }]) => count >= minProductCount)
    .map(([term, { count, score }]) => ({
      term,
      productCount: count,
      confidence: score,
    }));

  // Sort by confidence (descending) and count (descending)
  suggestions.sort((a, b) => {
    if (b.confidence !== a.confidence) {
      return b.confidence - a.confidence;
    }
    return b.productCount - a.productCount;
  });

  return suggestions.slice(0, maxSuggestions);
}

/**
 * Formats a search result with highlighting and score display
 * @param result - SearchResult object
 * @returns Formatted display string
 */
export function formatSearchResult(result: SearchResult): string {
  const scorePercent = Math.round(result.score * 100);
  const matchLabel = {
    "exact-name": "Exact match",
    "start-name": "Begins with",
    "contains-name": "Contains",
    "fuzzy-name": "Similar",
    description: "Description",
    category: "Category",
  }[result.matchType];

  let display = `${result.product.name} (${matchLabel}, ${scorePercent}%)`;
  if (result.correctedTerm) {
    display += ` → Did you mean "${result.correctedTerm}"?`;
  }
  return display;
}

/**
 * Checks if search term has typos and suggests corrections
 * @param searchTerm - User search input
 * @param products - Array of products
 * @returns Correction suggestion or null
 */
export function suggestCorrection(
  searchTerm: string,
  products: CatalogProduct[]
): { corrected: string; confidence: number } | null {
  const normalized = searchTerm.trim().toLowerCase();

  if (normalized.length < 3) {
    return null;
  }

  let bestMatch: { term: string; similarity: number } | null = null;

  // Check product names
  for (const product of products) {
    const match = fuzzyMatch(normalized, product.name, 2);
    const similarity = match.score;
    if (match.matched && similarity > 0.65 && similarity < 1.0) {
      if (!bestMatch || similarity > bestMatch.similarity) {
        bestMatch = { term: match.correctedTerm || product.name, similarity };
      }
    }
  }

  if (bestMatch && bestMatch.similarity > 0.65) {
    return {
      corrected: bestMatch.term,
      confidence: bestMatch.similarity,
    };
  }

  return null;
}

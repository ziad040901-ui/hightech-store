"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Loader2, Search, SlidersHorizontal } from "lucide-react";
import { motion } from "framer-motion";
import {
  trackAnalyticsEvent,
  trackViewItemList,
} from "@/lib/analytics-client";
import ProductCard from "@/components/ProductCard";
import VisualSearch from "@/components/visual-search/VisualSearch";
import type { ProductWithSearch, PaginatedProductsResult, ProductSort } from "@/lib/product-catalog";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0 },
};

type ProductsExplorerProps = {
  categories: string[];
  initialCategory: string;
  initialData: PaginatedProductsResult;
};

type QueryFilters = {
  search: string;
  category: string;
  minPrice: number;
  maxPrice: number;
  sortBy: ProductSort;
};

async function fetchProductsPage({
  pageParam,
  filters,
}: {
  pageParam: number;
  filters: QueryFilters;
}) {
  const params = new URLSearchParams({
    page: String(pageParam),
    limit: String(8),
    search: filters.search,
    category: filters.category,
    minPrice: String(filters.minPrice),
    maxPrice: String(filters.maxPrice),
    sortBy: filters.sortBy,
  });

  const response = await fetch(`/api/products?${params.toString()}`);
  if (!response.ok) {
    throw new Error("Impossible de charger les produits.");
  }

  return (await response.json()) as PaginatedProductsResult;
}

export default function ProductsExplorer({
  categories,
  initialCategory,
  initialData,
}: ProductsExplorerProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 3000]);
  const [sortBy, setSortBy] = useState<ProductSort>("name");
  const [showFilters, setShowFilters] = useState(false);
  const [isPending, startTransition] = useTransition();
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const hasTrackedInitialFilters = useRef(false);

  const deferredSearch = useDeferredValue(searchTerm);
  const filters = useMemo<QueryFilters>(
    () => ({
      search: deferredSearch,
      category: selectedCategory,
      minPrice: priceRange[0],
      maxPrice: priceRange[1],
      sortBy,
    }),
    [deferredSearch, priceRange, selectedCategory, sortBy]
  );
  const usesInitialFilters =
    deferredSearch === "" &&
    selectedCategory === initialCategory &&
    priceRange[0] === 0 &&
    priceRange[1] === 3000 &&
    sortBy === "name";

  const query = useInfiniteQuery({
    queryKey: ["products", filters],
    queryFn: ({ pageParam = 1 }) => fetchProductsPage({ pageParam, filters }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
    initialData: usesInitialFilters
      ? {
          pages: [initialData],
          pageParams: [1],
        }
      : undefined,
  });

  const visibleProducts = useMemo<ProductWithSearch[]>(
    () => query.data?.pages.flatMap((page) => page.products) ?? [],
    [query.data]
  );

  const summary = query.data?.pages[0] ?? initialData;

  useEffect(() => {
    const element = sentinelRef.current;
    if (!element) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && query.hasNextPage && !query.isFetchingNextPage) {
          query.fetchNextPage();
        }
      },
      { rootMargin: "220px", threshold: 0.1 }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [query.fetchNextPage, query.hasNextPage, query.isFetchingNextPage]);

  useEffect(() => {
    trackViewItemList(visibleProducts, "catalogue_produits", {
      category: selectedCategory,
      sort_by: sortBy,
      total_results: summary.total,
      visible_count: visibleProducts.length,
    });
  }, [selectedCategory, sortBy, summary.total, visibleProducts.length, visibleProducts]);

  useEffect(() => {
    if (!hasTrackedInitialFilters.current) {
      hasTrackedInitialFilters.current = true;
      return;
    }

    trackAnalyticsEvent("filter_applied", {
      search: deferredSearch || "",
      category: selectedCategory,
      min_price: priceRange[0],
      max_price: priceRange[1],
      sort_by: sortBy,
    });
  }, [deferredSearch, priceRange, selectedCategory, sortBy]);

  return (
    <div className="min-h-screen bg-transparent">
      <div className="container mx-auto px-4 py-10 lg:py-14">
        <motion.section
          className="lux-panel overflow-hidden rounded-[2.4rem] p-8 md:p-10"
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-end">
            <div>
              <p className="lux-kicker">Curated catalogue</p>
              <h1 className="mt-5 max-w-4xl text-4xl font-semibold text-white md:text-5xl lg:text-6xl">
                Luxury watches, premium audio and connected essentials.
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
                Browse a cleaner, more editorial product listing with refined spacing, elevated cards and a storefront designed for premium conversion.
              </p>
            </div>

            <div className="grid place-items-center gap-4 sm:grid-cols-3">
              <div className="flex min-h-36 w-full flex-col items-center justify-center rounded-[1.7rem] border border-white/10 bg-white/5 p-5 text-center">
                <p className="text-xs uppercase tracking-[0.28em] text-slate-400">References</p>
                <p className="mt-3 text-3xl font-semibold text-white">{summary.total}</p>
              </div>
              <div className="flex min-h-36 w-full flex-col items-center justify-center rounded-[1.7rem] border border-white/10 bg-white/5 p-5 text-center">
                <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Selection</p>
                <p className="mt-3 text-3xl font-semibold text-white">{categories.length - 1}</p>
              </div>
              <div className="flex min-h-36 w-full flex-col items-center justify-center rounded-[1.7rem] border border-white/10 bg-white/5 p-5 text-center">
                <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Stripe</p>
                <p className="mt-3 text-3xl font-semibold text-white">Live</p>
              </div>
            </div>
          </div>
        </motion.section>

        <motion.section
          className="mt-8 rounded-[2.2rem] border border-white/10 bg-[#07111e]/90 p-6 shadow-[0_24px_70px_rgba(2,6,23,0.32)] md:p-8"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08 }}
        >
          <div className="flex flex-col gap-4 lg:flex-row">
            <div className="relative flex-1">
              <Search
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                size={20}
              />
              <input
                type="text"
                placeholder="Rechercher une reference..."
                value={searchTerm}
                onChange={(event) => {
                  const value = event.target.value;
                  startTransition(() => setSearchTerm(value));
                }}
                className="w-full rounded-full border border-white/10 bg-[#030915] py-4 pl-12 pr-4 text-white placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
              />
            </div>

            <div className="w-full lg:w-56">
              <select
                value={sortBy}
                onChange={(event) =>
                  startTransition(() => setSortBy(event.target.value as ProductSort))
                }
                className="w-full rounded-full border border-white/10 bg-[#030915] px-5 py-4 text-white focus:border-sky-400/60 focus:outline-none"
              >
                {deferredSearch ? (
                  <>
                    <option value="relevance">Par pertinence</option>
                    <option value="name">Trier par nom</option>
                    <option value="price-low">Prix croissant</option>
                    <option value="price-high">Prix decroissant</option>
                  </>
                ) : (
                  <>
                    <option value="name">Trier par nom</option>
                    <option value="price-low">Prix croissant</option>
                    <option value="price-high">Prix decroissant</option>
                  </>
                )}
              </select>
            </div>

            <button
              onClick={() => setShowFilters((value) => !value)}
              className="flex items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-5 py-4 text-white transition hover:bg-white/10 lg:hidden"
            >
              <SlidersHorizontal size={20} />
              Filtres
            </button>
          </div>

          <div className={`mt-6 border-t border-white/10 pt-6 ${showFilters ? "block" : "hidden lg:block"}`}>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Categorie
                </label>
                <select
                  value={selectedCategory}
                  onChange={(event) =>
                    startTransition(() => setSelectedCategory(event.target.value))
                  }
                  className="w-full rounded-[1.2rem] border border-white/10 bg-[#030915] px-4 py-3 text-white focus:border-sky-400/60 focus:outline-none"
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Prix minimum: {priceRange[0]} EUR
                </label>
                <input
                  type="range"
                  min="0"
                  max="3000"
                  step="50"
                  value={priceRange[0]}
                  onChange={(event) =>
                    startTransition(() =>
                      setPriceRange([Number(event.target.value), priceRange[1]])
                    )
                  }
                  className="w-full accent-sky-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Prix maximum: {priceRange[1]} EUR
                </label>
                <input
                  type="range"
                  min="0"
                  max="3000"
                  step="50"
                  value={priceRange[1]}
                  onChange={(event) =>
                    startTransition(() =>
                      setPriceRange([priceRange[0], Number(event.target.value)])
                    )
                  }
                  className="w-full accent-sky-400"
                />
              </div>
            </div>
          </div>
        </motion.section>

        <VisualSearch />

        <div className="mb-6 mt-8 flex items-center justify-between gap-4">
          <p className="text-slate-300">
            {summary.total} produit{summary.total > 1 ? "s" : ""} trouve{summary.total > 1 ? "s" : ""}
          </p>
          {isPending && (
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Loader2 className="animate-spin" size={16} />
              Mise a jour...
            </div>
          )}
        </div>

        {/* 📋 SECTION 8.3 - Search Correction Suggestion */}
        {(summary.searchCorrection || summary.searchSuggestions?.length) && deferredSearch && (
          <motion.div
            className="mb-6 rounded-[1.6rem] border border-amber-500/40 bg-amber-500/10 p-4"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {summary.searchCorrection ? (
              <>
                <p className="text-sm text-amber-200">
                  Did you mean{" "}
                  <span className="font-semibold">"{summary.searchCorrection.corrected}"</span>
                  {" "}instead of{" "}
                  <span className="font-semibold">"{summary.searchCorrection.original}"</span>
                  {" "}?
                </p>
                <button
                  onClick={() => {
                    startTransition(() => setSearchTerm(summary.searchCorrection!.corrected));
                  }}
                  className="mt-2 inline-block rounded-full bg-amber-500/20 px-4 py-2 text-sm font-medium text-amber-200 transition hover:bg-amber-500/30"
                >
                  Apply correction ({Math.round(summary.searchCorrection.confidence * 100)}%)
                </button>
              </>
            ) : null}

            {summary.searchSuggestions?.length ? (
              <div className={summary.searchCorrection ? "mt-4" : ""}>
                <p className="text-xs uppercase tracking-[0.24em] text-amber-300/80">
                  Suggestions
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {summary.searchSuggestions.map((suggestion) => (
                    <button
                      key={suggestion.term}
                      type="button"
                      onClick={() => startTransition(() => setSearchTerm(suggestion.term))}
                      className="rounded-full border border-amber-300/20 bg-amber-400/10 px-3 py-2 text-xs font-semibold text-amber-100 transition hover:bg-amber-400/20"
                    >
                      {suggestion.term} - {Math.round(suggestion.confidence * 100)}%
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </motion.div>
        )}

        {query.isError ? (
          <div className="rounded-[2rem] border border-red-500/30 bg-red-500/10 p-6 text-red-100">
            Impossible de charger les produits.
          </div>
        ) : visibleProducts.length === 0 ? (
          <div className="rounded-[2rem] border border-white/10 bg-[#07111e]/80 py-16 text-center">
            <h3 className="text-xl font-semibold text-white">Aucun produit trouve</h3>
            <p className="mt-2 text-slate-300">Essayez de modifier vos filtres.</p>
          </div>
        ) : (
          <>
            <motion.div
              className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
            >
              {visibleProducts.map((product, index) => (
                <motion.div key={`${product.id}-${index}`} variants={itemVariants} className="relative">
                  {/* 📋 SECTION 8.3 - Search score and match type badge */}
                  {product.searchScore !== undefined && deferredSearch && (
                    <div className="absolute top-3 right-3 z-10 flex gap-2">
                      <div className="rounded-lg bg-sky-500/20 px-2 py-1 text-xs font-semibold text-sky-200 backdrop-blur-sm">
                        {Math.round(product.searchScore * 100)}%
                      </div>
                      {product.matchType && (
                        <div className={`rounded-lg px-2 py-1 text-xs font-medium backdrop-blur-sm ${
                          product.matchType === "exact-name"
                            ? "bg-green-500/20 text-green-200"
                            : product.matchType === "start-name"
                            ? "bg-cyan-500/20 text-cyan-200"
                            : product.matchType === "contains-name"
                            ? "bg-indigo-500/20 text-indigo-200"
                            : product.matchType === "fuzzy-name"
                            ? "bg-blue-500/20 text-blue-200"
                            : "bg-slate-500/20 text-slate-200"
                        }`}>
                          {product.matchType === "exact-name"
                            ? "Exact"
                            : product.matchType === "start-name"
                            ? "Debut"
                            : product.matchType === "contains-name"
                            ? "Nom"
                            : product.matchType === "fuzzy-name"
                            ? "Similaire"
                            : "Description"}
                        </div>
                      )}
                      {product.correctedTerm ? (
                        <div className="rounded-lg bg-amber-500/20 px-2 py-1 text-xs font-medium text-amber-100 backdrop-blur-sm">
                          {product.correctedTerm}
                        </div>
                      ) : null}
                    </div>
                  )}
                  <ProductCard {...product} priority={index < 4} />
                </motion.div>
              ))}
            </motion.div>

            <div ref={sentinelRef} className="flex flex-col items-center justify-center gap-4 py-12">
              {query.isFetchingNextPage && (
                <div className="flex items-center gap-2 text-slate-300">
                  <Loader2 className="animate-spin" size={20} />
                  Chargement...
                </div>
              )}

              {query.hasNextPage && !query.isFetchingNextPage && (
                <button
                  onClick={() => query.fetchNextPage()}
                  className="rounded-full border border-white/10 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:border-sky-400/40 hover:bg-white/10"
                >
                  Charger plus
                </button>
              )}

              {!query.hasNextPage && visibleProducts.length > 0 && (
                <p className="text-sm text-slate-500">Fin des resultats</p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

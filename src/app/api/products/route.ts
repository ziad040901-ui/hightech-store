import { NextResponse } from "next/server";
import {
  DEFAULT_PRODUCTS_LIMIT,
  type ProductSort,
} from "@/lib/product-catalog";
import { getCachedPaginatedProducts, getProductRuntimeCacheMode } from "@/lib/product-cache";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const page = Number(searchParams.get("page") || "1");
  const limit = Number(searchParams.get("limit") || String(DEFAULT_PRODUCTS_LIMIT));
  const search = searchParams.get("search") || "";
  const category = searchParams.get("category") || "Tous";
  const minPrice = Number(searchParams.get("minPrice") || "0");
  const maxPrice = Number(searchParams.get("maxPrice") || String(Number.MAX_SAFE_INTEGER));
  const sortBy = (searchParams.get("sortBy") || "name") as ProductSort;

  const result = await getCachedPaginatedProducts(
    {
      search,
      category,
      minPrice,
      maxPrice,
      sortBy,
    },
    page,
    limit
  );

  return NextResponse.json(result, {
    headers: {
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      "CDN-Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      "Vercel-CDN-Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      "X-Product-Cache-Mode": getProductRuntimeCacheMode(),
    },
  });
}

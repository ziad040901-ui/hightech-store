import { products } from "@/lib/products";

export const PERSONALIZATION_VISITOR_COOKIE = "hightech-visitor";
export const PREFERRED_CATEGORY_COOKIE = "preferred-category";
export const VIEWED_PRODUCTS_COOKIE = "viewed-products";
export const USER_SEGMENT_COOKIE = "user-segment";

export type DeviceType = "mobile" | "desktop";
export type VisitorType = "new" | "returning";

export type PersonalizationContext = {
  preferredCategory: string | null;
  viewedProductIds: number[];
  userSegment: string;
  deviceType: DeviceType;
  visitorType: VisitorType;
};

export const DEFAULT_PERSONALIZATION_CONTEXT: PersonalizationContext = {
  preferredCategory: null,
  viewedProductIds: [],
  userSegment: "new-desktop-general",
  deviceType: "desktop",
  visitorType: "new",
};

export function getProductCategoryById(productId: number) {
  return products.find((product) => product.id === productId)?.category ?? null;
}

export function parseViewedProducts(value: string | undefined | null) {
  if (!value) {
    return [];
  }

  return value
    .split(",")
    .map((id) => Number(id))
    .filter((id) => Number.isInteger(id) && id > 0)
    .slice(0, 8);
}

export function serializeViewedProducts(productIds: number[]) {
  return Array.from(new Set(productIds))
    .filter((id) => Number.isInteger(id) && id > 0)
    .slice(0, 8)
    .join(",");
}

export function buildUserSegment(input: {
  visitorType: VisitorType;
  deviceType: DeviceType;
  preferredCategory: string | null;
}) {
  const category = input.preferredCategory
    ? input.preferredCategory.toLowerCase().replace(/[^a-z0-9]+/g, "-")
    : "general";

  return `${input.visitorType}-${input.deviceType}-${category}`;
}

export function getRecommendedProducts(context: PersonalizationContext, limit = 4) {
  const viewedIds = new Set(context.viewedProductIds);
  const preferredCategory = context.preferredCategory;

  const categoryMatches = preferredCategory
    ? products.filter(
        (product) => product.category === preferredCategory && !viewedIds.has(product.id)
      )
    : [];

  const fallback = products.filter(
    (product) => !viewedIds.has(product.id) && product.category !== preferredCategory
  );

  return [...categoryMatches, ...fallback].slice(0, limit);
}

export function getRecentlyViewedProducts(productIds: number[], limit = 3) {
  return productIds
    .map((id) => products.find((product) => product.id === id))
    .filter((product): product is (typeof products)[number] => Boolean(product))
    .slice(0, limit);
}

export function getPersonalizedCategories(context: PersonalizationContext) {
  const categorySet = new Set(products.map((product) => product.category));

  if (context.preferredCategory && categorySet.has(context.preferredCategory)) {
    categorySet.delete(context.preferredCategory);
    return [context.preferredCategory, ...Array.from(categorySet)].slice(0, 4);
  }

  return Array.from(categorySet).slice(0, 4);
}

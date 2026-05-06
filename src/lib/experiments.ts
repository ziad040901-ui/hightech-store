export const HOME_EXPERIMENT_NAME = "homepage_redesign";
export const HOME_VARIANT_COOKIE = "ab-test-homepage";
export const PRODUCT_LAYOUT_EXPERIMENT_NAME = "product_layout_7030";
export const PRODUCT_LAYOUT_VARIANT_COOKIE = "ab-test-product-layout";

export type HomeVariant = "a" | "b";
export type ProductLayoutVariant = "a" | "b";

export function isHomeVariant(value: string | null | undefined): value is HomeVariant {
  return value === "a" || value === "b";
}

export function pickHomeVariant(): HomeVariant {
  return Math.random() < 0.5 ? "a" : "b";
}

export function isProductLayoutVariant(
  value: string | null | undefined
): value is ProductLayoutVariant {
  return value === "a" || value === "b";
}

export function pickProductLayoutVariant(): ProductLayoutVariant {
  return Math.random() < 0.7 ? "a" : "b";
}

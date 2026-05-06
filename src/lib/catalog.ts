import { products } from "@/lib/products";

export type TrustedCartItem = {
  id: number;
  sku: string;
  name: string;
  description?: string;
  imageUrl?: string;
  price: number;
  quantity: number;
};

export function getProductSku(productId: number) {
  return `APL-${String(productId).padStart(4, "0")}`;
}

export function resolveTrustedCartItems(
  items: Array<{ id?: string | number; quantity?: number }>
): TrustedCartItem[] {
  return items.map((item, index) => {
    const rawId = Number(item.id);
    if (!Number.isInteger(rawId)) {
      throw new Error(`Produit ${index + 1} invalide.`);
    }

    const product = products.find((entry) => entry.id === rawId);
    if (!product) {
      throw new Error(`Produit ${rawId} introuvable.`);
    }

    const quantity = Math.max(1, Math.trunc(Number(item.quantity) || 1));

    return {
      id: product.id,
      sku: getProductSku(product.id),
      name: product.name,
      description: product.description,
      imageUrl: product.imageUrl,
      price: product.price,
      quantity,
    };
  });
}

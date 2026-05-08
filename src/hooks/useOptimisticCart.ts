import { useMutation, useQueryClient } from "@tanstack/react-query";
import { trackAddToCart } from "@/lib/analytics-client";
import { event as gaEvent } from "@/lib/gtag";
import { dataLayerPush } from "@/lib/gtm";
import type { Product } from "@/lib/store";
import { useCartStore } from "@/lib/store";

type AddToCartPayload = {
  product: Product;
  source?: string;
};

export function useOptimisticCart() {
  const queryClient = useQueryClient();
  const { addItem } = useCartStore();

  const addToCartMutation = useMutation({
    mutationFn: async ({ product }: AddToCartPayload) => {
      await new Promise((resolve) => setTimeout(resolve, 250));
      return { success: true, product };
    },
    onMutate: async ({ product, source }) => {
      await queryClient.cancelQueries({ queryKey: ["cart"] });
      const previousCart = useCartStore.getState();
      addItem(product);
      trackAddToCart(product, source);
      // Example GA4 custom event using the reusable helper from src/lib/gtag.ts.
      gaEvent({
        action: "add_to_cart",
        category: "ecommerce",
        label: product.name,
        value: product.price,
      });
      dataLayerPush({
        event: "add_to_cart",
        ecommerce: {
          currency: "EUR",
          value: product.price,
          items: [
            {
              item_id: String(product.id),
              item_name: product.name,
              item_category: product.category,
              price: product.price,
              quantity: 1,
            },
          ],
        },
        source: source || "product_card",
      });
      return { previousCart };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousCart) {
        useCartStore.setState(context.previousCart);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });

  return {
    addToCart: (product: Product, options?: { source?: string }) =>
      addToCartMutation.mutate({
        product,
        source: options?.source,
      }),
    isAdding: addToCartMutation.isPending,
    error: addToCartMutation.error,
  };
}

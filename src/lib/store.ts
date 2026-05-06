import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { products } from '@/lib/products';

export interface Product {
  id: number;
  name: string;
  price: number;
  imageUrl: string;
  description: string;
  category: string;
}

export interface CartItem extends Product {
  quantity: number;
}

const FALLBACK_IMAGE_URL = '/iphone.jpg';

function sanitizeImageUrl(imageUrl?: string | null) {
  return typeof imageUrl === 'string' && imageUrl.trim().length > 0
    ? imageUrl
    : FALLBACK_IMAGE_URL;
}

function normalizeCartItems(items: unknown): CartItem[] {
  if (!Array.isArray(items)) {
    return [];
  }

  return items
    .map((item) => {
      if (!item || typeof item !== 'object') {
        return null;
      }

      const candidate = item as Partial<CartItem>;
      const catalogProduct = products.find((product) => product.id === candidate.id);
      const quantity = Math.max(1, Math.trunc(Number(candidate.quantity) || 1));

      if (!catalogProduct && typeof candidate.id !== 'number') {
        return null;
      }

      return {
        id: catalogProduct?.id ?? Number(candidate.id),
        name: catalogProduct?.name ?? candidate.name ?? 'Produit',
        price: catalogProduct?.price ?? (Number(candidate.price) || 0),
        imageUrl: sanitizeImageUrl(catalogProduct?.imageUrl ?? candidate.imageUrl),
        description: catalogProduct?.description ?? candidate.description ?? '',
        category: catalogProduct?.category ?? candidate.category ?? 'Catalogue',
        quantity,
      };
    })
    .filter((item): item is CartItem => item !== null);
}

interface CartStore {
  items: CartItem[];
  addItem: (product: Product) => void;
  removeItem: (id: number) => void;
  updateQuantity: (id: number, quantity: number) => void;
  clearCart: () => void;
  getTotal: () => number;
  getItemCount: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (product) => {
        const items = normalizeCartItems(get().items);
        const safeProduct = {
          ...product,
          imageUrl: sanitizeImageUrl(product.imageUrl),
        };
        const existingItem = items.find(item => item.id === product.id);

        if (existingItem) {
          set({
            items: items.map(item =>
              item.id === product.id
                ? { ...item, quantity: item.quantity + 1 }
                : item
            ),
          });
        } else {
          set({ items: [...items, { ...safeProduct, quantity: 1 }] });
        }
      },
      removeItem: (id) => {
        set({ items: get().items.filter(item => item.id !== id) });
      },
      updateQuantity: (id, quantity) => {
        set({
          items: get()
            .items
            .map(item =>
              item.id === id ? { ...item, quantity: Math.max(0, quantity) } : item
            )
            .filter(item => item.quantity > 0),
        });
      },
      clearCart: () => set({ items: [] }),
      getTotal: () => {
        return get().items.reduce((total, item) => total + item.price * item.quantity, 0);
      },
      getItemCount: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0);
      },
    }),
    {
      name: 'cart-storage',
      merge: (persistedState, currentState) => {
        const typedState = persistedState as Partial<CartStore> | undefined;

        return {
          ...currentState,
          ...typedState,
          items: normalizeCartItems(typedState?.items),
        };
      },
    }
  )
);

"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface CartItem {
  productId: string;
  variantId: string | null;
  slug: string;
  name: string;
  variantName: string | null;
  imageUrl: string | null;
  /** Display-only unit price in paise; checkout server recalculates from Postgres. */
  unitPricePaise: number;
  quantity: number;
  maxStock: number;
}

export interface CartOrderPayloadItem {
  productId: string;
  variantId: string | null;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;
  addItem: (item: CartItem) => void;
  removeItem: (productId: string, variantId?: string | null) => void;
  updateQuantity: (
    productId: string,
    quantity: number,
    variantId?: string | null,
  ) => void;
  clearCart: () => void;
  getTotalItems: () => number;
  getSubtotalPaise: () => number;
  toOrderPayload: () => CartOrderPayloadItem[];
}

function matchesItem(
  item: CartItem,
  productId: string,
  variantId: string | null = null,
): boolean {
  return item.productId === productId && (item.variantId ?? null) === variantId;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      hasHydrated: false,
      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),
      addItem: (incoming) =>
        set((state) => {
          const variantId = incoming.variantId ?? null;
          const existingIndex = state.items.findIndex((item) =>
            matchesItem(item, incoming.productId, variantId),
          );

          if (existingIndex === -1) {
            const safeQty = Math.max(
              1,
              Math.min(incoming.quantity, Math.max(1, incoming.maxStock)),
            );
            return {
              items: [...state.items, { ...incoming, variantId, quantity: safeQty }],
            };
          }

          const nextItems = state.items.map((item, idx) => {
            if (idx !== existingIndex) {
              return item;
            }
            const nextMax = Math.max(1, incoming.maxStock);
            const nextQty = Math.min(nextMax, item.quantity + incoming.quantity);
            return {
              ...item,
              unitPricePaise: incoming.unitPricePaise,
              maxStock: incoming.maxStock,
              quantity: Math.max(1, nextQty),
            };
          });

          return { items: nextItems };
        }),
      removeItem: (productId, variantId = null) =>
        set((state) => ({
          items: state.items.filter(
            (item) => !matchesItem(item, productId, variantId),
          ),
        })),
      updateQuantity: (productId, quantity, variantId = null) =>
        set((state) => {
          if (quantity <= 0) {
            return {
              items: state.items.filter(
                (item) => !matchesItem(item, productId, variantId),
              ),
            };
          }

          return {
            items: state.items.map((item) => {
              if (!matchesItem(item, productId, variantId)) {
                return item;
              }
              const clamped = Math.min(
                Math.max(1, item.maxStock),
                Math.max(1, Math.floor(quantity)),
              );
              return { ...item, quantity: clamped };
            }),
          };
        }),
      clearCart: () => set({ items: [] }),
      getTotalItems: () =>
        get().items.reduce((sum, item) => sum + item.quantity, 0),
      getSubtotalPaise: () =>
        get().items.reduce(
          (sum, item) => sum + item.unitPricePaise * item.quantity,
          0,
        ),
      toOrderPayload: () =>
        get().items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
        })),
    }),
    {
      name: "the3dlab-cart-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);

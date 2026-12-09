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

export interface AppliedCouponPreview {
  code: string;
  discountPaise: number;
  label: string;
}

interface CartState {
  items: CartItem[];
  savedItems: CartItem[];
  appliedCoupon: AppliedCouponPreview | null;
  isDrawerOpen: boolean;
  hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;
  setDrawerOpen: (open: boolean) => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: CartItem, openCartDrawer?: boolean) => void;
  removeItem: (productId: string, variantId?: string | null) => void;
  updateQuantity: (
    productId: string,
    quantity: number,
    variantId?: string | null,
  ) => void;
  saveForLater: (productId: string, variantId?: string | null) => void;
  moveToCart: (productId: string, variantId?: string | null) => void;
  removeSavedItem: (productId: string, variantId?: string | null) => void;
  syncStockAndPrices: (
    updates: Array<{
      productId: string;
      variantId: string | null;
      unitPricePaise: number;
      maxStock: number;
    }>,
  ) => void;
  setAppliedCoupon: (coupon: AppliedCouponPreview | null) => void;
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
      savedItems: [],
      appliedCoupon: null,
      isDrawerOpen: false,
      hasHydrated: false,
      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),
      setDrawerOpen: (open) => set({ isDrawerOpen: open }),
      openDrawer: () => set({ isDrawerOpen: true }),
      closeDrawer: () => set({ isDrawerOpen: false }),
      addItem: (incoming, openCartDrawer = true) =>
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
              isDrawerOpen: openCartDrawer ? true : state.isDrawerOpen,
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

          return {
            items: nextItems,
            isDrawerOpen: openCartDrawer ? true : state.isDrawerOpen,
          };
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
      saveForLater: (productId, variantId = null) =>
        set((state) => {
          const target = state.items.find((item) =>
            matchesItem(item, productId, variantId),
          );
          if (!target) return state;
          const alreadySaved = state.savedItems.some((item) =>
            matchesItem(item, productId, variantId),
          );
          return {
            items: state.items.filter(
              (item) => !matchesItem(item, productId, variantId),
            ),
            savedItems: alreadySaved
              ? state.savedItems
              : [...state.savedItems, target],
          };
        }),
      moveToCart: (productId, variantId = null) =>
        set((state) => {
          const target = state.savedItems.find((item) =>
            matchesItem(item, productId, variantId),
          );
          if (!target) return state;
          const existsInCart = state.items.some((item) =>
            matchesItem(item, productId, variantId),
          );
          return {
            savedItems: state.savedItems.filter(
              (item) => !matchesItem(item, productId, variantId),
            ),
            items: existsInCart
              ? state.items
              : [...state.items, { ...target, quantity: Math.max(1, target.quantity) }],
          };
        }),
      removeSavedItem: (productId, variantId = null) =>
        set((state) => ({
          savedItems: state.savedItems.filter(
            (item) => !matchesItem(item, productId, variantId),
          ),
        })),
      syncStockAndPrices: (updates) =>
        set((state) => ({
          items: state.items.map((item) => {
            const match = updates.find(
              (u) =>
                u.productId === item.productId &&
                (u.variantId ?? null) === (item.variantId ?? null),
            );
            if (!match) return item;
            return {
              ...item,
              unitPricePaise: match.unitPricePaise,
              maxStock: match.maxStock,
              quantity:
                match.maxStock <= 0
                  ? item.quantity
                  : Math.min(item.quantity, match.maxStock),
            };
          }),
        })),
      setAppliedCoupon: (coupon) => set({ appliedCoupon: coupon }),
      clearCart: () => set({ items: [], appliedCoupon: null }),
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
      partialize: (state) => ({
        items: state.items,
        savedItems: state.savedItems,
        appliedCoupon: state.appliedCoupon,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);

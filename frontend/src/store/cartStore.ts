import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CartItem, CustomizationSelection, Product } from '../types';
import { supabase } from '../config/supabase';
import { apiRequest } from '../config/api';

export interface CartEntry extends CartItem {
  cartKey: string;
}

export function buildCartKey(
  productId: string,
  selectedColor?: string,
  customization?: CustomizationSelection
): string {
  const customPart = customization
    ? JSON.stringify({
        d: customization.preferredDimensions?.trim() || '',
        w: customization.woodType?.trim() || '',
        f: customization.finishColor?.trim() || '',
        n: customization.customNotes?.trim() || '',
      })
    : '';
  return `${productId}::${selectedColor || 'default'}::${customPart}`;
}

interface CartState {
  items: CartEntry[];
  syncing: boolean;
  activeUserId: string | null;
  activeAccessToken: string | null;

  setAuthContext: (userId: string | null, accessToken: string | null) => void;
  addItem: (
    product: Product,
    quantity?: number,
    selectedColor?: string,
    customization?: CustomizationSelection
  ) => void;
  removeItem: (cartKey: string) => void;
  updateQuantity: (cartKey: string, quantity: number) => void;
  clearCart: () => void;
  mergeGuestCartWithAccount: (userId: string, accessToken: string) => Promise<void>;
  getTotalItems: () => number;
  getSubtotal: () => number;
}

async function syncCartEntryToDb(
  userId: string | null,
  accessToken: string | null,
  entry: CartEntry
) {
  if (!userId) return;

  if (accessToken) {
    try {
      await apiRequest(
        '/api/customer/cart/item',
        { method: 'PUT', body: JSON.stringify(entry) },
        accessToken
      );
      return;
    } catch {
      // Fallback to direct Supabase RLS client if backend API is unavailable
    }
  }

  if (supabase) {
    try {
      await supabase.from('cart_items').upsert(
        {
          user_id: userId,
          cart_key: entry.cartKey,
          product_id: entry.product.id,
          product_snapshot: entry.product,
          quantity: entry.quantity,
          selected_color: entry.selectedColor || '',
          customization: entry.customization || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,cart_key' }
      );
    } catch {
      // Non-fatal if cart_items table is not provisioned yet
    }
  }
}

async function deleteCartEntryFromDb(
  userId: string | null,
  accessToken: string | null,
  cartKey: string
) {
  if (!userId) return;

  if (accessToken) {
    try {
      await apiRequest(
        `/api/customer/cart/item?cartKey=${encodeURIComponent(cartKey)}`,
        { method: 'DELETE' },
        accessToken
      );
      return;
    } catch {
      // Fallback
    }
  }

  if (supabase) {
    try {
      await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', userId)
        .eq('cart_key', cartKey);
    } catch {
      // Non-fatal
    }
  }
}

async function clearDbCart(userId: string | null, accessToken: string | null) {
  if (!userId) return;

  if (accessToken) {
    try {
      await apiRequest('/api/customer/cart', { method: 'DELETE' }, accessToken);
      return;
    } catch {
      // Fallback
    }
  }

  if (supabase) {
    try {
      await supabase.from('cart_items').delete().eq('user_id', userId);
    } catch {
      // Non-fatal
    }
  }
}

let authContextEpoch = 0;
let localMutationSeq = 0;

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      syncing: false,
      activeUserId: null,
      activeAccessToken: null,

      setAuthContext: (userId, accessToken) => {
        if (get().activeUserId !== userId) {
          authContextEpoch += 1;
        }
        set({ activeUserId: userId, activeAccessToken: accessToken });
      },

      addItem: (product, quantity = 1, selectedColor, customization) => {
        localMutationSeq += 1;
        const resolvedColor = selectedColor || product.colors[0]?.name || 'Natural Teak';
        const cartKey = buildCartKey(product.id, resolvedColor, customization);
        let targetEntry: CartEntry | null = null;

        set((state) => {
          const existingIndex = state.items.findIndex((item) => item.cartKey === cartKey);
          if (existingIndex > -1) {
            const updated = [...state.items];
            targetEntry = {
              ...updated[existingIndex],
              quantity: updated[existingIndex].quantity + quantity,
            };
            updated[existingIndex] = targetEntry;
            return { items: updated };
          }

          targetEntry = {
            cartKey,
            product,
            quantity,
            selectedColor: resolvedColor,
            customization,
          };

          return {
            items: [...state.items, targetEntry],
          };
        });

        if (targetEntry) {
          void syncCartEntryToDb(get().activeUserId, get().activeAccessToken, targetEntry);
        }
      },

      removeItem: (cartKey) => {
        localMutationSeq += 1;
        set((state) => ({
          items: state.items.filter((item) => item.cartKey !== cartKey),
        }));
        void deleteCartEntryFromDb(get().activeUserId, get().activeAccessToken, cartKey);
      },

      updateQuantity: (cartKey, quantity) => {
        localMutationSeq += 1;
        if (quantity <= 0) {
          get().removeItem(cartKey);
          return;
        }
        let updatedEntry: CartEntry | null = null;
        set((state) => ({
          items: state.items.map((item) => {
            if (item.cartKey === cartKey) {
              updatedEntry = { ...item, quantity };
              return updatedEntry;
            }
            return item;
          }),
        }));

        if (updatedEntry) {
          void syncCartEntryToDb(get().activeUserId, get().activeAccessToken, updatedEntry);
        }
      },

      clearCart: () => {
        authContextEpoch += 1;
        localMutationSeq += 1;
        const uid = get().activeUserId;
        const token = get().activeAccessToken;
        set({ items: [] });
        void clearDbCart(uid, token);
      },

      mergeGuestCartWithAccount: async (userId, accessToken) => {
        const capturedEpoch = ++authContextEpoch;
        const capturedMutationSeq = localMutationSeq;
        const localGuestItems = get().items;
        set({ activeUserId: userId, activeAccessToken: accessToken, syncing: true });

        // 1. Try backend merge API first
        try {
          const res = await apiRequest<{ items: CartEntry[] }>(
            '/api/customer/cart/merge',
            {
              method: 'POST',
              body: JSON.stringify({ guestItems: localGuestItems }),
            },
            accessToken
          );
          if (capturedEpoch !== authContextEpoch || get().activeUserId !== userId) {
            return;
          }
          if (Array.isArray(res.items)) {
            if (localMutationSeq === capturedMutationSeq) {
              set({ items: res.items, syncing: false });
            } else {
              set({ syncing: false });
            }
            return;
          }
        } catch {
          // Fallback to direct Supabase merge if backend server is offline or testing in jsdom
        }

        if (capturedEpoch !== authContextEpoch || get().activeUserId !== userId) {
          return;
        }

        // 2. Fallback: merge directly against Supabase cart_items with RLS
        if (supabase) {
          try {
            const { data: existingRows, error } = await supabase
              .from('cart_items')
              .select('*')
              .eq('user_id', userId)
              .order('created_at', { ascending: true });

            if (capturedEpoch !== authContextEpoch || get().activeUserId !== userId) {
              return;
            }

            if (!error) {
              const mergedMap = new Map<string, CartEntry>();

              (existingRows ?? []).forEach((row: any) => {
                mergedMap.set(row.cart_key, {
                  cartKey: row.cart_key,
                  product: row.product_snapshot,
                  quantity: row.quantity,
                  selectedColor: row.selected_color,
                  customization: row.customization || undefined,
                });
              });

              for (const guestItem of localGuestItems) {
                const existing = mergedMap.get(guestItem.cartKey);
                const mergedQty = existing
                  ? Math.max(existing.quantity, guestItem.quantity)
                  : guestItem.quantity;

                const entry: CartEntry = {
                  ...guestItem,
                  quantity: mergedQty,
                };
                mergedMap.set(guestItem.cartKey, entry);

                await supabase.from('cart_items').upsert(
                  {
                    user_id: userId,
                    cart_key: entry.cartKey,
                    product_id: entry.product.id,
                    product_snapshot: entry.product,
                    quantity: entry.quantity,
                    selected_color: entry.selectedColor || '',
                    customization: entry.customization || null,
                    updated_at: new Date().toISOString(),
                  },
                  { onConflict: 'user_id,cart_key' }
                );
              }

              if (capturedEpoch !== authContextEpoch || get().activeUserId !== userId) {
                return;
              }
              if (localMutationSeq === capturedMutationSeq) {
                set({ items: Array.from(mergedMap.values()), syncing: false });
              } else {
                set({ syncing: false });
              }
              return;
            }
          } catch {
            // Preserve local guest cart safely
          }
        }

        set({ syncing: false });
      },

      getTotalItems: () => get().items.reduce((sum, item) => sum + item.quantity, 0),

      getSubtotal: () =>
        get().items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    }),
    {
      name: 'msp-furnitures-cart-v1',
      partialize: (state) => ({ items: state.items }),
    }
  )
);

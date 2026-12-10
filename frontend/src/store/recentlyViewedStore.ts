import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface RecentlyViewedState {
  productIds: string[];
  addViewed: (productId: string) => void;
  clearViewed: () => void;
}

export const useRecentlyViewedStore = create<RecentlyViewedState>()(
  persist(
    (set) => ({
      productIds: [],
      addViewed: (productId) => {
        set((state) => {
          const filtered = state.productIds.filter((id) => id !== productId);
          return { productIds: [productId, ...filtered].slice(0, 8) };
        });
      },
      clearViewed: () => set({ productIds: [] }),
    }),
    {
      name: 'msp-furnitures-recently-viewed-v1',
    }
  )
);

import { create } from 'zustand';
import { CATEGORIES } from '../data/categories';
import { PRODUCTS } from '../data/products';
import { supabase } from '../config/supabase';
import { Category, Product } from '../types';

interface CatalogState {
  products: Product[];
  categories: Category[];
  loading: boolean;
  loadedFromDb: boolean;
  fetchCatalog: () => Promise<void>;
  setProducts: (products: Product[]) => void;
  setCategories: (categories: Category[]) => void;
}

function mapDbProduct(row: any): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    categorySlug: row.category_slug,
    price: Number(row.price),
    shortDescription: row.short_description || '',
    fullDescription: row.full_description || '',
    images: Array.isArray(row.images) ? row.images : [],
    material: row.material || '',
    dimensions: row.dimensions || '',
    colors: Array.isArray(row.colors)
      ? row.colors
      : [{ name: 'Natural Teak', hex: '#A6754B' }],
    featured: Boolean(row.featured),
    bestseller: Boolean(row.bestseller),
    customizable: Boolean(row.customizable),
    stockQuantity: typeof row.stock_quantity === 'number' ? row.stock_quantity : 10,
    inStock: row.in_stock !== false,
    createdAt: row.created_at || new Date().toISOString(),
  };
}

function mapDbCategory(row: any): Category {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    tagline: row.tagline || '',
    description: row.description || '',
    image: row.image || '',
    displayOrder: row.display_order ?? 0,
  };
}

export const useCatalogStore = create<CatalogState>((set) => ({
  products: PRODUCTS.map((p) => ({ ...p, stockQuantity: 10, inStock: true })),
  categories: CATEGORIES,
  loading: false,
  loadedFromDb: false,

  fetchCatalog: async () => {
    if (!supabase) return;
    set({ loading: true });

    try {
      const [{ data: catRows, error: catErr }, { data: prodRows, error: prodErr }] =
        await Promise.all([
          supabase
            .from('categories')
            .select('*')
            .order('display_order', { ascending: true }),
          supabase
            .from('products')
            .select('*')
            .order('created_at', { ascending: false }),
        ]);

      set((state) => ({
        categories:
          !catErr && catRows && catRows.length > 0
            ? catRows.map(mapDbCategory)
            : state.categories,
        products:
          !prodErr && prodRows && prodRows.length > 0
            ? prodRows.map(mapDbProduct)
            : state.products,
        loadedFromDb: Boolean(
          (!catErr && catRows && catRows.length > 0) ||
            (!prodErr && prodRows && prodRows.length > 0)
        ),
        loading: false,
      }));
    } catch {
      set({ loading: false });
    }
  },

  setProducts: (products) => set({ products }),
  setCategories: (categories) => set({ categories }),
}));

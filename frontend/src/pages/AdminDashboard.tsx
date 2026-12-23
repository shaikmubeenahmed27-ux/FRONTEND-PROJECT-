import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Boxes,
  CheckCircle2,
  ClipboardList,
  Edit3,
  FolderTree,
  ImagePlus,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShoppingBag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { apiRequest } from '../config/api';
import { useAuthStore } from '../store/authStore';
import { useCatalogStore } from '../store/catalogStore';
import { useToastStore } from '../store/toastStore';
import { CustomerOrder, CustomEnquiryRecord, ProductColor } from '../types';
import { formatINR } from '../utils/format';

type AdminTab = 'products' | 'categories' | 'orders' | 'enquiries' | 'customers';

interface AdminProductRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  category_slug: string;
  price: number;
  short_description: string;
  full_description: string;
  images: string[];
  material: string;
  dimensions: string;
  colors: ProductColor[];
  featured: boolean;
  bestseller: boolean;
  customizable: boolean;
  stock_quantity: number;
  in_stock: boolean;
  created_at?: string;
}

interface AdminCategoryRow {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  image: string;
  display_order: number;
}

interface AdminCustomerRow {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  role: string;
  created_at: string;
}

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
] as const;

const PAYMENT_STATUSES = [
  'Unpaid',
  'Pending',
  'Pending Verification',
  'Paid',
  'Failed',
  'Cancelled',
  'Refunded',
] as const;

const ENQUIRY_STATUSES = [
  'Submitted',
  'Under Review',
  'Quoted',
  'In Progress',
  'Completed',
] as const;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

function getPaymentBadge(status?: string) {
  switch (status) {
    case 'Paid':
      return 'bg-[#256D4B]/10 text-[#256D4B] border-[#256D4B]/30';
    case 'Failed':
      return 'bg-red-50 text-red-700 border-red-200';
    case 'Cancelled':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    default:
      return 'bg-cream text-walnut border-beige';
  }
}

export function AdminDashboard() {
  const session = useAuthStore((s) => s.session);
  const profile = useAuthStore((s) => s.profile);
  const fetchCatalog = useCatalogStore((s) => s.fetchCatalog);
  const showToast = useToastStore((s) => s.showToast);

  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [categories, setCategories] = useState<AdminCategoryRow[]>([]);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [enquiries, setEnquiries] = useState<CustomEnquiryRecord[]>([]);
  const [customers, setCustomers] = useState<AdminCustomerRow[]>([]);

  const [productSearch, setProductSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');

  // Product modal / drawer state
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [pName, setPName] = useState('');
  const [pSlug, setPSlug] = useState('');
  const [pCategorySlug, setPCategorySlug] = useState('');
  const [pPrice, setPPrice] = useState('');
  const [pStockQty, setPStockQty] = useState('10');
  const [pInStock, setPInStock] = useState(true);
  const [pMaterial, setPMaterial] = useState('Seasoned Nilambur Teakwood');
  const [pDimensions, setPDimensions] = useState('');
  const [pShortDesc, setPShortDesc] = useState('');
  const [pFullDesc, setPFullDesc] = useState('');
  const [pImages, setPImages] = useState<string[]>([]);
  const [pNewImageUrl, setPNewImageUrl] = useState('');
  const [pColorsText, setPColorsText] = useState('Natural Teak (#A6754B), Rich Walnut (#5B3826)');
  const [pFeatured, setPFeatured] = useState(false);
  const [pBestseller, setPBestseller] = useState(false);
  const [pCustomizable, setPCustomizable] = useState(true);

  // Category modal / drawer state
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [savingCategory, setSavingCategory] = useState(false);
  const [cName, setCName] = useState('');
  const [cSlug, setCSlug] = useState('');
  const [cTagline, setCTagline] = useState('');
  const [cDescription, setCDescription] = useState('');
  const [cImage, setCImage] = useState('');
  const [cDisplayOrder, setCDisplayOrder] = useState('0');

  const accessToken = session?.access_token;

  const loadAllAdminData = useCallback(async () => {
    if (!accessToken) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setApiError(null);

    try {
      const [prodRes, catRes, ordRes, enqRes, custRes] = await Promise.all([
        apiRequest<{ products: AdminProductRow[] }>('/api/admin/products', {}, accessToken),
        apiRequest<{ categories: AdminCategoryRow[] }>('/api/admin/categories', {}, accessToken),
        apiRequest<{ orders: CustomerOrder[] }>('/api/admin/orders', {}, accessToken),
        apiRequest<{ enquiries: CustomEnquiryRecord[] }>('/api/admin/enquiries', {}, accessToken),
        apiRequest<{ customers: AdminCustomerRow[] }>('/api/admin/customers', {}, accessToken),
      ]);

      setProducts(prodRes.products || []);
      setCategories(catRes.categories || []);
      setOrders(ordRes.orders || []);
      setEnquiries(enqRes.enquiries || []);
      setCustomers(custRes.customers || []);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'Could not reach Admin API. Ensure the backend server is running and schema.sql is applied.'
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'All') return orders;
    return orders.filter((o) => o.status === orderStatusFilter);
  }, [orders, orderStatusFilter]);

  const openCreateProduct = () => {
    setEditingProductId(null);
    setPName('');
    setPSlug('');
    setPCategorySlug(categories[0]?.slug || 'teakwood-sofas');
    setPPrice('');
    setPStockQty('10');
    setPInStock(true);
    setPMaterial('Seasoned Nilambur Teakwood');
    setPDimensions('');
    setPShortDesc('');
    setPFullDesc('');
    setPImages([]);
    setPNewImageUrl('');
    setPColorsText('Natural Teak (#A6754B), Rich Walnut (#5B3826)');
    setPFeatured(false);
    setPBestseller(false);
    setPCustomizable(true);
    setShowProductForm(true);
  };

  const openEditProduct = (product: AdminProductRow) => {
    setEditingProductId(product.id);
    setPName(product.name);
    setPSlug(product.slug);
    setPCategorySlug(product.category_slug);
    setPPrice(String(product.price));
    setPStockQty(String(product.stock_quantity ?? 10));
    setPInStock(product.in_stock !== false);
    setPMaterial(product.material);
    setPDimensions(product.dimensions);
    setPShortDesc(product.short_description);
    setPFullDesc(product.full_description);
    setPImages(product.images || []);
    setPNewImageUrl('');
    setPColorsText(
      Array.isArray(product.colors) && product.colors.length > 0
        ? product.colors.map((c) => `${c.name} (${c.hex})`).join(', ')
        : 'Natural Teak (#A6754B)'
    );
    setPFeatured(Boolean(product.featured));
    setPBestseller(Boolean(product.bestseller));
    setPCustomizable(product.customizable !== false);
    setShowProductForm(true);
  };

  const parseColors = (text: string): ProductColor[] => {
    const entries = text
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsed: ProductColor[] = [];
    for (const entry of entries) {
      const match = entry.match(/^(.+?)\s*\((#[0-9a-fA-F]{3,8})\)$/);
      if (match) {
        parsed.push({ name: match[1].trim(), hex: match[2].trim() });
      } else {
        parsed.push({ name: entry, hex: '#5B3826' });
      }
    }
    return parsed.length > 0 ? parsed : [{ name: 'Natural Teak', hex: '#A6754B' }];
  };

  const handleImageFileUpload = async (
    file: File | undefined,
    target: 'product' | 'category'
  ) => {
    if (!file || !accessToken) return;
    if (!file.type.startsWith('image/')) {
      showToast({ title: 'Please select a valid image file', type: 'warning' });
      return;
    }

    setUploadingImage(true);
    try {
      const base64Data = await readFileAsBase64(file);
      const res = await apiRequest<{ url: string; path: string }>(
        '/api/admin/upload-image',
        {
          method: 'POST',
          body: JSON.stringify({
            fileName: file.name,
            contentType: file.type,
            base64Data,
          }),
        },
        accessToken
      );

      if (target === 'product') {
        setPImages((prev) => [...prev, res.url]);
      } else {
        setCImage(res.url);
      }

      showToast({
        title: 'Image uploaded to Supabase Storage',
        type: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Image upload failed',
        description: err instanceof Error ? err.message : 'Check Storage bucket and permissions.',
        type: 'error',
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;

    const selectedCat = categories.find((c) => c.slug === pCategorySlug);
    const categoryName = selectedCat?.name || pCategorySlug || 'Other Furniture';
    const priceNum = Number(pPrice);
    const stockNum = Math.max(0, Number.parseInt(pStockQty || '0', 10) || 0);

    if (!pName.trim() || Number.isNaN(priceNum) || priceNum < 0 || pImages.length === 0) {
      showToast({
        title: 'Missing required product details',
        description: 'Enter product name, valid price, and at least one image URL or uploaded image.',
        type: 'warning',
      });
      return;
    }

    setSavingProduct(true);
    try {
      const payload = {
        name: pName.trim(),
        slug: (pSlug.trim() || slugify(pName)).trim(),
        category: categoryName,
        category_slug: pCategorySlug || slugify(categoryName),
        price: priceNum,
        short_description: pShortDesc.trim() || `${pName.trim()} crafted in ${pMaterial.trim()}.`,
        full_description:
          pFullDesc.trim() ||
          pShortDesc.trim() ||
          `${pName.trim()} made to order by MSP FURNITURES artisans.`,
        images: pImages,
        material: pMaterial.trim() || 'Seasoned Teakwood',
        dimensions: pDimensions.trim() || 'Standard Showroom Dimensions',
        colors: parseColors(pColorsText),
        featured: pFeatured,
        bestseller: pBestseller,
        customizable: pCustomizable,
        stock_quantity: stockNum,
        in_stock: pInStock && stockNum > 0,
      };

      if (editingProductId) {
        await apiRequest(
          `/api/admin/products/${editingProductId}`,
          { method: 'PUT', body: JSON.stringify(payload) },
          accessToken
        );
        showToast({ title: 'Product updated', type: 'success' });
      } else {
        await apiRequest(
          '/api/admin/products',
          { method: 'POST', body: JSON.stringify(payload) },
          accessToken
        );
        showToast({ title: 'New product created', type: 'success' });
      }

      setShowProductForm(false);
      await loadAllAdminData();
      await fetchCatalog();
    } catch (err) {
      showToast({
        title: 'Could not save product',
        description: err instanceof Error ? err.message : 'Please verify product fields.',
        type: 'error',
      });
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (product: AdminProductRow) => {
    if (!accessToken) return;
    if (!window.confirm(`Delete "${product.name}" from the catalog?`)) return;

    try {
      await apiRequest(`/api/admin/products/${product.id}`, { method: 'DELETE' }, accessToken);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      await fetchCatalog();
      showToast({ title: 'Product deleted', type: 'info' });
    } catch (err) {
      showToast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Could not delete product.',
        type: 'error',
      });
    }
  };

  const openCreateCategory = () => {
    setEditingCategoryId(null);
    setCName('');
    setCSlug('');
    setCTagline('');
    setCDescription('');
    setCImage('');
    setCDisplayOrder(String(categories.length + 1));
    setShowCategoryForm(true);
  };

  const openEditCategory = (cat: AdminCategoryRow) => {
    setEditingCategoryId(cat.id);
    setCName(cat.name);
    setCSlug(cat.slug);
    setCTagline(cat.tagline || '');
    setCDescription(cat.description || '');
    setCImage(cat.image || '');
    setCDisplayOrder(String(cat.display_order ?? 0));
    setShowCategoryForm(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;

    if (!cName.trim() || !cImage.trim()) {
      showToast({
        title: 'Category name and image are required',
        type: 'warning',
      });
      return;
    }

    setSavingCategory(true);
    try {
      const payload = {
        name: cName.trim(),
        slug: (cSlug.trim() || slugify(cName)).trim(),
        tagline: cTagline.trim(),
        description: cDescription.trim(),
        image: cImage.trim(),
        display_order: Math.max(0, Number.parseInt(cDisplayOrder || '0', 10) || 0),
      };

      if (editingCategoryId) {
        await apiRequest(
          `/api/admin/categories/${editingCategoryId}`,
          { method: 'PUT', body: JSON.stringify(payload) },
          accessToken
        );
        showToast({ title: 'Category updated', type: 'success' });
      } else {
        await apiRequest(
          '/api/admin/categories',
          { method: 'POST', body: JSON.stringify(payload) },
          accessToken
        );
        showToast({ title: 'Category created', type: 'success' });
      }

      setShowCategoryForm(false);
      await loadAllAdminData();
      await fetchCatalog();
    } catch (err) {
      showToast({
        title: 'Could not save category',
        description: err instanceof Error ? err.message : 'Please check category details.',
        type: 'error',
      });
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (cat: AdminCategoryRow) => {
    if (!accessToken) return;
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;

    try {
      await apiRequest(`/api/admin/categories/${cat.id}`, { method: 'DELETE' }, accessToken);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      await fetchCatalog();
      showToast({ title: 'Category deleted', type: 'info' });
    } catch (err) {
      showToast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Could not delete category.',
        type: 'error',
      });
    }
  };

  const handleOrderStatusChange = async (orderId: string, status: string) => {
    if (!accessToken) return;
    try {
      const res = await apiRequest<{ order: CustomerOrder }>(
        `/api/admin/orders/${orderId}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        },
        accessToken
      );
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: res.order.status } : o))
      );
      showToast({
        title: 'Order status updated',
        description: `Order marked as ${status}.`,
        type: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Status update failed',
        description: err instanceof Error ? err.message : 'Could not update order status.',
        type: 'error',
      });
    }
  };

  const handlePaymentStatusChange = async (orderId: string, payment_status: string) => {
    if (!accessToken) return;
    try {
      const res = await apiRequest<{ order: CustomerOrder }>(
        `/api/admin/orders/${orderId}/payment-status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ payment_status }),
        },
        accessToken
      );
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                payment_status: res.order.payment_status,
                status: res.order.status,
              }
            : o
        )
      );
      showToast({
        title: 'Payment status updated',
        description: `Payment marked as ${payment_status}.`,
        type: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Payment status update failed',
        description: err instanceof Error ? err.message : 'Could not update payment status.',
        type: 'error',
      });
    }
  };

  const handleEnquiryStatusChange = async (enquiryId: string, status: string) => {
    if (!accessToken) return;
    try {
      const res = await apiRequest<{ enquiry: CustomEnquiryRecord }>(
        `/api/admin/enquiries/${enquiryId}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        },
        accessToken
      );
      setEnquiries((prev) =>
        prev.map((enq) => (enq.id === enquiryId ? { ...enq, status: res.enquiry.status } : enq))
      );
      showToast({
        title: 'Enquiry status updated',
        description: `Marked as ${status}.`,
        type: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Enquiry update failed',
        description: err instanceof Error ? err.message : 'Could not update enquiry status.',
        type: 'error',
      });
    }
  };

  const tabs: { id: AdminTab; label: string; count: number; icon: typeof Package }[] = [
    { id: 'products', label: 'Products', count: products.length, icon: Boxes },
    { id: 'categories', label: 'Categories', count: categories.length, icon: FolderTree },
    { id: 'orders', label: 'Orders', count: orders.length, icon: ShoppingBag },
    { id: 'enquiries', label: 'Enquiries', count: enquiries.length, icon: ClipboardList },
    { id: 'customers', label: 'Customers', count: customers.length, icon: Users },
  ];

  return (
    <>
      <SeoHead
        title="Admin Dashboard"
        description="MSP FURNITURES store administration — manage products, categories, customer orders, and enquiries."
      />

      <div className="bg-cream min-h-[82vh] pb-16">
        <div className="bg-chocolate text-cream border-b border-walnut/40 py-9">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-gold font-semibold flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" />
                Authorized Admin Workspace
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold mt-1">
                MSP FURNITURES Admin
              </h1>
              <p className="text-xs sm:text-sm text-cream/75 mt-1">
                Signed in as {profile?.full_name || profile?.email || 'Administrator'}
              </p>
            </div>
            <button
              type="button"
              onClick={loadAllAdminData}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-walnut hover:bg-gold hover:text-chocolate text-cream text-xs font-semibold transition-colors self-start sm:self-center"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh Store Data</span>
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-6">
          {/* Overview Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-beige p-4 shadow-soft">
              <p className="text-xs uppercase tracking-wider text-chocolate/60 font-semibold">
                Catalog Products
              </p>
              <p className="font-serif text-2xl font-bold text-chocolate mt-1">{products.length}</p>
            </div>
            <div className="bg-white rounded-xl border border-beige p-4 shadow-soft">
              <p className="text-xs uppercase tracking-wider text-chocolate/60 font-semibold">
                Categories
              </p>
              <p className="font-serif text-2xl font-bold text-chocolate mt-1">{categories.length}</p>
            </div>
            <div className="bg-white rounded-xl border border-beige p-4 shadow-soft">
              <p className="text-xs uppercase tracking-wider text-chocolate/60 font-semibold">
                Customer Orders
              </p>
              <p className="font-serif text-2xl font-bold text-chocolate mt-1">{orders.length}</p>
            </div>
            <div className="bg-white rounded-xl border border-beige p-4 shadow-soft">
              <p className="text-xs uppercase tracking-wider text-chocolate/60 font-semibold">
                Custom Enquiries
              </p>
              <p className="font-serif text-2xl font-bold text-chocolate mt-1">{enquiries.length}</p>
            </div>
          </div>

          {apiError && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 text-sm text-amber-900">
              <p className="font-semibold">Admin API Notice</p>
              <p className="text-xs mt-1">{apiError}</p>
            </div>
          )}

          {/* Navigation Tabs */}
          <div className="flex flex-wrap gap-2 bg-white rounded-xl border border-beige p-2 shadow-soft">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                    active
                      ? 'bg-walnut text-cream'
                      : 'text-chocolate/80 hover:bg-cream hover:text-chocolate'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      active ? 'bg-gold text-chocolate' : 'bg-cream text-walnut'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl border border-beige p-12 text-center shadow-card space-y-3">
              <Loader2 className="w-7 h-7 animate-spin text-walnut mx-auto" />
              <p className="text-sm text-chocolate/70">Loading admin workspace...</p>
            </div>
          ) : (
            <>
              {/* ================= PRODUCTS TAB ================= */}
              {activeTab === 'products' && (
                <section className="bg-white rounded-2xl border border-beige p-5 sm:p-6 shadow-card space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-chocolate/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        placeholder="Search products by name, category or slug..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={openCreateProduct}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-walnut hover:bg-chocolate text-cream text-xs sm:text-sm font-medium transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add New Product</span>
                    </button>
                  </div>

                  {products.length === 0 ? (
                    <div className="rounded-xl bg-cream/50 border border-dashed border-beige p-8 text-center space-y-2">
                      <p className="font-serif text-lg font-semibold text-chocolate">
                        No Products in Supabase Database Yet
                      </p>
                      <p className="text-xs text-chocolate/70 max-w-xl mx-auto">
                        Run <code className="font-mono">backend/supabase/seed_catalog.sql</code> in
                        your Supabase SQL Editor to import the showroom catalog, or click &ldquo;Add
                        New Product&rdquo; above.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-beige text-[11px] uppercase tracking-wider text-chocolate/65">
                            <th className="py-3 pr-4">Product</th>
                            <th className="py-3 px-4">Category</th>
                            <th className="py-3 px-4">Price</th>
                            <th className="py-3 px-4">Stock</th>
                            <th className="py-3 pl-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-beige/70">
                          {filteredProducts.map((product) => (
                            <tr key={product.id} className="hover:bg-cream/30">
                              <td className="py-3.5 pr-4">
                                <div className="flex items-center gap-3">
                                  <img
                                    src={product.images?.[0] || ''}
                                    alt={product.name}
                                    className="w-12 h-12 rounded-lg object-cover bg-cream border border-beige shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <p className="font-medium text-chocolate truncate max-w-[260px]">
                                      {product.name}
                                    </p>
                                    <p className="text-xs text-chocolate/55 font-mono truncate">
                                      {product.slug}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-xs text-chocolate/80">
                                {product.category}
                              </td>
                              <td className="py-3.5 px-4 font-semibold text-chocolate">
                                {formatINR(Number(product.price))}
                              </td>
                              <td className="py-3.5 px-4">
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                                    product.in_stock && product.stock_quantity > 0
                                      ? 'bg-[#256D4B]/10 text-[#256D4B] border-[#256D4B]/30'
                                      : 'bg-red-50 text-red-700 border-red-200'
                                  }`}
                                >
                                  {product.in_stock && product.stock_quantity > 0
                                    ? `In Stock (${product.stock_quantity})`
                                    : 'Out of Stock'}
                                </span>
                              </td>
                              <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => openEditProduct(product)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-beige hover:bg-cream text-xs font-medium text-chocolate mr-2"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteProduct(product)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-red-200 hover:bg-red-50 text-xs font-medium text-red-700"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Delete</span>
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}

              {/* ================= CATEGORIES TAB ================= */}
              {activeTab === 'categories' && (
                <section className="bg-white rounded-2xl border border-beige p-5 sm:p-6 shadow-card space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="font-serif text-xl font-semibold text-chocolate">
                        Product Categories
                      </h2>
                      <p className="text-xs text-chocolate/70">
                        Organize furniture collections shown across the storefront.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={openCreateCategory}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-walnut hover:bg-chocolate text-cream text-xs sm:text-sm font-medium transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Category</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {categories.map((cat) => (
                      <div
                        key={cat.id}
                        className="rounded-xl border border-beige overflow-hidden bg-cream/30 flex flex-col"
                      >
                        <img
                          src={cat.image}
                          alt={cat.name}
                          className="w-full h-36 object-cover bg-cream"
                        />
                        <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="font-serif text-lg font-semibold text-chocolate">
                                {cat.name}
                              </h3>
                              <span className="text-[11px] font-mono text-chocolate/55">
                                #{cat.display_order}
                              </span>
                            </div>
                            <p className="text-xs text-chocolate/70 mt-1 line-clamp-2">
                              {cat.tagline || cat.description}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 pt-2 border-t border-beige">
                            <button
                              type="button"
                              onClick={() => openEditCategory(cat)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-beige bg-white hover:bg-cream text-xs font-medium text-chocolate"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCategory(cat)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-red-200 bg-white hover:bg-red-50 text-xs font-medium text-red-700"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* ================= ORDERS TAB ================= */}
              {activeTab === 'orders' && (
                <section className="bg-white rounded-2xl border border-beige p-5 sm:p-6 shadow-card space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="font-serif text-xl font-semibold text-chocolate">
                        All Customer Orders
                      </h2>
                      <p className="text-xs text-chocolate/70">
                        Update crafting and dispatch status as orders progress.
                      </p>
                    </div>
                    <select
                      aria-label="Filter orders by status"
                      value={orderStatusFilter}
                      onChange={(e) => setOrderStatusFilter(e.target.value)}
                      className="px-3.5 py-2 rounded-lg border border-beige bg-cream/40 text-xs font-medium text-chocolate focus:outline-none focus:border-walnut"
                    >
                      <option value="All">All Statuses</option>
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  {filteredOrders.length === 0 ? (
                    <div className="p-8 text-center text-sm text-chocolate/65 bg-cream/40 rounded-xl border border-dashed border-beige">
                      No orders match the selected filter.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredOrders.map((order) => (
                        <article
                          key={order.id}
                          className="rounded-xl border border-beige p-4 sm:p-5 bg-cream/20 space-y-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-beige pb-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2.5">
                                <span className="font-serif text-lg font-semibold text-chocolate">
                                  {order.order_number}
                                </span>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full border text-xs font-semibold ${getPaymentBadge(
                                    order.payment_status
                                  )}`}
                                >
                                  Payment: {order.payment_status || 'Unpaid'}
                                </span>
                              </div>
                              <p className="text-xs text-chocolate/65 mt-1">
                                {new Date(order.created_at).toLocaleString('en-IN')} · Customer:{' '}
                                <span className="font-medium text-chocolate">
                                  {order.customer?.full_name ||
                                    order.shipping_address?.full_name ||
                                    'Registered Customer'}
                                </span>{' '}
                                ({order.customer?.email || order.shipping_address?.phone || 'N/A'})
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-bold text-chocolate">
                                {formatINR(Number(order.total_amount))}
                              </span>
                              <select
                                aria-label={`Payment status for ${order.order_number}`}
                                value={order.payment_status || 'Unpaid'}
                                onChange={(e) => handlePaymentStatusChange(order.id, e.target.value)}
                                className="px-2.5 py-1.5 rounded-lg border border-beige bg-white text-xs font-medium text-chocolate focus:outline-none focus:border-walnut"
                              >
                                {PAYMENT_STATUSES.map((ps) => (
                                  <option key={ps} value={ps}>
                                    Pay: {ps}
                                  </option>
                                ))}
                              </select>
                              <select
                                aria-label={`Status for ${order.order_number}`}
                                value={order.status}
                                onChange={(e) => handleOrderStatusChange(order.id, e.target.value)}
                                className="px-3 py-1.5 rounded-lg border border-walnut/30 bg-white text-xs font-semibold text-chocolate focus:outline-none focus:border-walnut"
                              >
                                {ORDER_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                          {order.payment_transaction_id && (
                            <p className="text-xs font-mono text-walnut bg-white rounded-md px-3 py-1.5 border border-beige">
                              Transaction / UTR Ref: {order.payment_transaction_id}
                            </p>
                          )}

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                            <div>
                              <p className="font-semibold uppercase tracking-wider text-chocolate/60 mb-1">
                                Items
                              </p>
                              <ul className="space-y-1 text-chocolate/80">
                                {(order.items || []).map((item, idx) => (
                                  <li key={`${order.id}-item-${idx}`}>
                                    {item.name} × {item.quantity}{' '}
                                    {item.selectedColor ? `(${item.selectedColor})` : ''} —{' '}
                                    <span className="font-semibold">
                                      {formatINR(item.price * item.quantity)}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                            {order.shipping_address && (
                              <div>
                                <p className="font-semibold uppercase tracking-wider text-chocolate/60 mb-1">
                                  Delivery Details
                                </p>
                                <p className="text-chocolate/80">
                                  {order.shipping_address.full_name} ({order.shipping_address.phone})
                                </p>
                                <p className="text-chocolate/70">
                                  {order.shipping_address.address_line}, {order.shipping_address.city}
                                  {order.shipping_address.state
                                    ? `, ${order.shipping_address.state}`
                                    : ''}{' '}
                                  - {order.shipping_address.pincode}
                                </p>
                              </div>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* ================= ENQUIRIES TAB ================= */}
              {activeTab === 'enquiries' && (
                <section className="bg-white rounded-2xl border border-beige p-5 sm:p-6 shadow-card space-y-5">
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-chocolate">
                      Custom Furniture Enquiries
                    </h2>
                    <p className="text-xs text-chocolate/70">
                      Review bespoke customer requests and update review status.
                    </p>
                  </div>

                  {enquiries.length === 0 ? (
                    <div className="p-8 text-center text-sm text-chocolate/65 bg-cream/40 rounded-xl border border-dashed border-beige">
                      No custom furniture enquiries received yet.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {enquiries.map((enq) => (
                        <article
                          key={enq.id}
                          className="rounded-xl border border-beige p-4 sm:p-5 bg-cream/20 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-beige pb-3">
                            <div>
                              <h3 className="font-serif text-lg font-semibold text-chocolate">
                                {enq.furniture_type} — {enq.customer_name}
                              </h3>
                              <p className="text-xs text-chocolate/65">
                                Phone: {enq.phone_number}
                                {enq.email ? ` · Email: ${enq.email}` : ''} ·{' '}
                                {new Date(enq.created_at).toLocaleDateString('en-IN')}
                              </p>
                            </div>
                            <select
                              aria-label={`Status for enquiry ${enq.id}`}
                              value={enq.status}
                              onChange={(e) => handleEnquiryStatusChange(enq.id, e.target.value)}
                              className="px-3 py-1.5 rounded-lg border border-walnut/30 bg-white text-xs font-semibold text-chocolate focus:outline-none focus:border-walnut"
                            >
                              {ENQUIRY_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                            <div>
                              <span className="text-chocolate/55 block">Wood Type</span>
                              <span className="font-medium text-chocolate">{enq.wood_type}</span>
                            </div>
                            <div>
                              <span className="text-chocolate/55 block">Dimensions</span>
                              <span className="font-medium text-chocolate">{enq.dimensions}</span>
                            </div>
                            <div>
                              <span className="text-chocolate/55 block">Colour / Finish</span>
                              <span className="font-medium text-chocolate">{enq.color_finish}</span>
                            </div>
                            <div>
                              <span className="text-chocolate/55 block">Budget Range</span>
                              <span className="font-medium text-chocolate">{enq.budget}</span>
                            </div>
                          </div>
                          <p className="text-xs text-chocolate/80 bg-white rounded-lg border border-beige p-3">
                            {enq.description}
                          </p>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* ================= CUSTOMERS TAB ================= */}
              {activeTab === 'customers' && (
                <section className="bg-white rounded-2xl border border-beige p-5 sm:p-6 shadow-card space-y-5">
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-chocolate">
                      Registered Users
                    </h2>
                    <p className="text-xs text-chocolate/70">
                      Customer accounts registered on the MSP FURNITURES platform.
                    </p>
                  </div>

                  {customers.length === 0 ? (
                    <div className="p-8 text-center text-sm text-chocolate/65 bg-cream/40 rounded-xl border border-dashed border-beige">
                      No registered profiles found yet.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-beige text-[11px] uppercase tracking-wider text-chocolate/65">
                            <th className="py-3 pr-4">Name</th>
                            <th className="py-3 px-4">Email</th>
                            <th className="py-3 px-4">Phone</th>
                            <th className="py-3 px-4">City / PIN</th>
                            <th className="py-3 pl-4">Role</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-beige/70">
                          {customers.map((c) => (
                            <tr key={c.id} className="hover:bg-cream/30">
                              <td className="py-3 pr-4 font-medium text-chocolate">
                                {c.full_name || 'Customer'}
                              </td>
                              <td className="py-3 px-4 text-xs text-chocolate/80">{c.email}</td>
                              <td className="py-3 px-4 text-xs text-chocolate/80">
                                {c.phone || '—'}
                              </td>
                              <td className="py-3 px-4 text-xs text-chocolate/80">
                                {c.city ? `${c.city}${c.pincode ? ` - ${c.pincode}` : ''}` : '—'}
                              </td>
                              <td className="py-3 pl-4">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                                    c.role === 'admin'
                                      ? 'bg-chocolate text-cream border-chocolate'
                                      : 'bg-cream text-walnut border-beige'
                                  }`}
                                >
                                  {c.role || 'customer'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </div>

      {/* ================= PRODUCT FORM MODAL ================= */}
      {showProductForm && (
        <div className="fixed inset-0 z-50 bg-chocolate/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-beige shadow-card w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-beige pb-3">
              <h2 className="font-serif text-2xl font-semibold text-chocolate">
                {editingProductId ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setShowProductForm(false)}
                className="p-1.5 rounded-lg hover:bg-cream text-chocolate"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={pName}
                    onChange={(e) => {
                      setPName(e.target.value);
                      if (!editingProductId) setPSlug(slugify(e.target.value));
                    }}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    URL Slug *
                  </label>
                  <input
                    type="text"
                    required
                    value={pSlug}
                    onChange={(e) => setPSlug(slugify(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-cream/30 text-sm font-mono text-chocolate focus:outline-none focus:border-walnut"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    Category *
                  </label>
                  <select
                    value={pCategorySlug}
                    onChange={(e) => setPCategorySlug(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    Price (INR) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={pPrice}
                    onChange={(e) => setPPrice(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    Stock Quantity
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={pStockQty}
                    onChange={(e) => setPStockQty(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    Wood / Material *
                  </label>
                  <input
                    type="text"
                    required
                    value={pMaterial}
                    onChange={(e) => setPMaterial(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    Dimensions *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 210 × 90 × 82 cm"
                    value={pDimensions}
                    onChange={(e) => setPDimensions(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                  Short Description *
                </label>
                <input
                  type="text"
                  required
                  value={pShortDesc}
                  onChange={(e) => setPShortDesc(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                  Full Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={pFullDesc}
                  onChange={(e) => setPFullDesc(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                  Finish Colours (Name (#Hex), comma-separated)
                </label>
                <input
                  type="text"
                  value={pColorsText}
                  onChange={(e) => setPColorsText(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                />
              </div>

              {/* Images Upload + URLs */}
              <div className="space-y-2.5 bg-cream/40 rounded-xl border border-beige p-4">
                <label className="block text-xs font-semibold uppercase tracking-wider text-chocolate/75">
                  Product Images *
                </label>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-white border border-beige hover:border-walnut text-xs font-medium text-chocolate cursor-pointer">
                    {uploadingImage ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="w-3.5 h-3.5 text-walnut" />
                    )}
                    <span>{uploadingImage ? 'Uploading...' : 'Upload to Supabase Storage'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingImage}
                      onChange={(e) => {
                        handleImageFileUpload(e.target.files?.[0], 'product');
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                  </label>
                  <div className="flex-1 flex gap-2 min-w-[220px]">
                    <input
                      type="text"
                      value={pNewImageUrl}
                      onChange={(e) => setPNewImageUrl(e.target.value)}
                      placeholder="/images/products/... or https://..."
                      className="flex-1 px-3 py-1.5 rounded-md border border-beige bg-white text-xs text-chocolate focus:outline-none focus:border-walnut"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (pNewImageUrl.trim()) {
                          setPImages((prev) => [...prev, pNewImageUrl.trim()]);
                          setPNewImageUrl('');
                        }
                      }}
                      className="px-3 py-1.5 rounded-md bg-walnut text-cream text-xs font-medium"
                    >
                      Add URL
                    </button>
                  </div>
                </div>

                {pImages.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 pt-2">
                    {pImages.map((imgUrl, idx) => (
                      <div key={`${imgUrl}-${idx}`} className="relative rounded-lg overflow-hidden border border-beige bg-white">
                        <img src={imgUrl} alt="Product preview" className="w-full h-16 object-cover" />
                        <button
                          type="button"
                          onClick={() => setPImages((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute top-1 right-1 p-0.5 rounded bg-chocolate/80 text-cream"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-5 pt-1 text-xs text-chocolate">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pInStock}
                    onChange={(e) => setPInStock(e.target.checked)}
                    className="rounded border-beige text-walnut"
                  />
                  <span>In Stock</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pFeatured}
                    onChange={(e) => setPFeatured(e.target.checked)}
                    className="rounded border-beige text-walnut"
                  />
                  <span>Featured Piece</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pBestseller}
                    onChange={(e) => setPBestseller(e.target.checked)}
                    className="rounded border-beige text-walnut"
                  />
                  <span>Best Seller</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pCustomizable}
                    onChange={(e) => setPCustomizable(e.target.checked)}
                    className="rounded border-beige text-walnut"
                  />
                  <span>Customizable</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-beige">
                <button
                  type="button"
                  onClick={() => setShowProductForm(false)}
                  className="px-4 py-2 rounded-md border border-beige text-xs font-semibold text-chocolate hover:bg-cream"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-walnut hover:bg-chocolate disabled:opacity-60 text-cream text-xs font-semibold"
                >
                  {savingProduct ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  <span>{editingProductId ? 'Save Changes' : 'Create Product'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= CATEGORY FORM MODAL ================= */}
      {showCategoryForm && (
        <div className="fixed inset-0 z-50 bg-chocolate/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-beige shadow-card w-full max-w-lg p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-beige pb-3">
              <h2 className="font-serif text-2xl font-semibold text-chocolate">
                {editingCategoryId ? 'Edit Category' : 'Add Category'}
              </h2>
              <button
                type="button"
                onClick={() => setShowCategoryForm(false)}
                className="p-1.5 rounded-lg hover:bg-cream text-chocolate"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    Category Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={cName}
                    onChange={(e) => {
                      setCName(e.target.value);
                      if (!editingCategoryId) setCSlug(slugify(e.target.value));
                    }}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    Slug *
                  </label>
                  <input
                    type="text"
                    required
                    value={cSlug}
                    onChange={(e) => setCSlug(slugify(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-cream/30 text-sm font-mono text-chocolate focus:outline-none focus:border-walnut"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    Tagline
                  </label>
                  <input
                    type="text"
                    value={cTagline}
                    onChange={(e) => setCTagline(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                    Order
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={cDisplayOrder}
                    onChange={(e) => setCDisplayOrder(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-chocolate/75 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={cDescription}
                  onChange={(e) => setCDescription(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-beige bg-cream/30 text-sm text-chocolate focus:outline-none focus:border-walnut"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-chocolate/75">
                  Category Image *
                </label>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-cream border border-beige hover:border-walnut text-xs font-medium text-chocolate cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5 text-walnut" />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        handleImageFileUpload(e.target.files?.[0], 'category');
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                  </label>
                  <input
                    type="text"
                    required
                    value={cImage}
                    onChange={(e) => setCImage(e.target.value)}
                    placeholder="/images/categories/..."
                    className="flex-1 px-3 py-2 rounded-md border border-beige bg-cream/30 text-xs text-chocolate focus:outline-none focus:border-walnut"
                  />
                </div>
                {cImage && (
                  <img
                    src={cImage}
                    alt="Category preview"
                    className="w-full h-28 object-cover rounded-lg border border-beige"
                  />
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-beige">
                <button
                  type="button"
                  onClick={() => setShowCategoryForm(false)}
                  className="px-4 py-2 rounded-md border border-beige text-xs font-semibold text-chocolate hover:bg-cream"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCategory}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-walnut hover:bg-chocolate disabled:opacity-60 text-cream text-xs font-semibold"
                >
                  {savingCategory ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  <span>{editingCategoryId ? 'Save Category' : 'Create Category'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

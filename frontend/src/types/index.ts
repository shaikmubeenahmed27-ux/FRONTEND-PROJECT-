export type CategorySlug =
  | 'teakwood-sofas'
  | 'takht'
  | 'teapoys'
  | 'divans'
  | 'dining-sets'
  | 'beds'
  | 'wooden-cupboards'
  | 'wooden-wardrobes'
  | 'tables-and-chairs'
  | 'other-furniture'
  | string;

export type CategoryName =
  | 'Teakwood Sofas'
  | 'Takht'
  | 'Teapoys'
  | 'Divans'
  | 'Dining Sets'
  | 'Beds'
  | 'Wooden Cupboards'
  | 'Wooden Wardrobes'
  | 'Tables & Chairs'
  | 'Other Furniture'
  | string;

export type UserRole = 'customer' | 'admin';

export interface Category {
  id: string;
  name: CategoryName;
  slug: CategorySlug;
  description: string;
  image: string;
  tagline: string;
  displayOrder?: number;
}

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: CategoryName;
  categorySlug: CategorySlug;
  price: number;
  shortDescription: string;
  fullDescription: string;
  images: string[];
  material: string;
  dimensions: string;
  colors: ProductColor[];
  featured: boolean;
  bestseller: boolean;
  customizable: boolean;
  stockQuantity?: number;
  inStock?: boolean;
  createdAt: string;
}

export interface CustomizationSelection {
  preferredDimensions?: string;
  woodType?: string;
  finishColor?: string;
  customNotes?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedColor?: string;
  customization?: CustomizationSelection;
}

export interface Testimonial {
  id: string;
  customerName: string;
  city: string;
  rating: number;
  productPurchased: string;
  review: string;
  isSample: true;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

export interface CustomerProfile {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  house_flat_no?: string;
  street_area?: string;
  landmark?: string;
  address: string;
  city: string;
  state?: string;
  pincode: string;
  country?: string;
  role?: UserRole;
  created_at?: string;
  updated_at?: string;
}

export interface CustomerAddress {
  id: string;
  user_id?: string;
  label: string;
  full_name: string;
  phone: string;
  house_flat_no?: string;
  street_area?: string;
  landmark?: string;
  address_line: string;
  city: string;
  state: string;
  pincode: string;
  country?: string;
  is_default: boolean;
  created_at?: string;
}

export interface ShippingAddressSnapshot {
  full_name: string;
  phone: string;
  house_flat_no?: string;
  street_area?: string;
  landmark?: string;
  address_line: string;
  city: string;
  state?: string;
  pincode: string;
  country?: string;
}

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  category: string;
  price: number;
  quantity: number;
  selectedColor?: string;
  customization?: CustomizationSelection;
  image?: string;
}

export interface PaymentTransaction {
  id: string;
  gateway: string;
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  utr_reference?: string;
  amount: number;
  currency: string;
  status: string;
  method?: string;
  failure_reason?: string;
  created_at: string;
}

export interface CustomerOrder {
  id: string;
  user_id: string;
  order_number: string;
  status: string;
  payment_status?: string;
  payment_method?: string;
  subtotal_amount?: number;
  shipping_amount?: number;
  shipping_address?: ShippingAddressSnapshot;
  items: OrderItemSnapshot[];
  total_amount: number;
  notes: string;
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  payment_transaction_id?: string;
  upi_uri?: string;
  customer?: {
    id: string;
    full_name: string;
    email: string;
    phone: string;
  } | null;
  created_at: string;
}

export interface CustomEnquiryRecord {
  id: string;
  user_id: string;
  customer_name: string;
  phone_number: string;
  email: string;
  furniture_type: string;
  wood_type: string;
  dimensions: string;
  color_finish: string;
  budget: string;
  description: string;
  status: string;
  created_at: string;
}

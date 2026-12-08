export type OrderStatus =
  | "placed"
  | "accepted"
  | "preparing"
  | "ready"
  | "out_for_delivery"
  | "delivered"
  | "rejected";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  placed: "Received",
  accepted: "Preparing",
  preparing: "Preparing",
  ready: "Preparing",
  out_for_delivery: "On the way",
  delivered: "Delivered",
  rejected: "Rejected",
};

export const TRACKING_STEPS: OrderStatus[] = [
  "placed",
  "preparing",
  "out_for_delivery",
  "delivered",
];

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
}

export interface Seller {
  id: string;
  business_name: string;
  slug: string;
  owner_name: string;
  phone: string;
  email: string | null;
  location: string;
  description: string | null;
  logo_url: string | null;
  cover_url: string | null;
  status: string;
  owner_id?: string | null;
}

export interface Product {
  id: string;
  seller_id: string;
  category_id: string | null;
  title: string;
  slug: string;
  description: string | null;
  price: number;
  stock: number;
  images: string[];
  brand?: string | null;
  sku?: string | null;
  is_active: boolean;
  is_featured: boolean;
  sellers?: Pick<Seller, "business_name" | "slug" | "status" | "location"> & { phone?: string } | null;
  categories?: Pick<Category, "name" | "slug"> | null;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  title: string;
  unit_price: number;
  quantity: number;
  image_url: string | null;
}

export interface Order {
  id: string;
  order_number: string;
  customer_id: string;
  seller_id: string;
  delivery_address: string;
  phone: string;
  payment_method: string;
  status: OrderStatus;
  total: number;
  area?: string | null;
  landmark?: string | null;
  delivery_fee?: number;
  payment_reference?: string | null;
  payment_status?: string;
  created_at: string;
  sellers?: Pick<Seller, "business_name" | "slug"> | null;
  order_items?: OrderItem[];
}

export interface CartRow {
  id: string;
  quantity: number;
  product_id: string;
  products: Product | null;
}

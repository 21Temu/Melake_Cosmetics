export interface User {
  id: number;
  username?: string;
  email: string;
  full_name: string;
  phone: string;
  phone_number?: string;
  address?: string;
  is_staff: boolean;
  is_superuser?: boolean;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  image?: string;
  description?: string;
}

export interface Product {
  id: number;
  product_id?: number;
  name: string;
  product_name?: string;
  slug?: string;
  description: string;
  price: number;
  stock: number;
  category: Category | string;
  category_name?: string;
  image: string;
  product_image?: string;
  is_featured?: boolean;
  status?: boolean;
  sold_count?: number;
  created_at?: string;
}

export interface CartItem {
  id: number;
  product: Product;
  quantity: number;
}

export interface Bank {
  id: number;
  bank_name: string;
  account_name: string;
  account_number: string;
}

export interface OrderItem {
  id: number;
  product: Product;
  quantity: number;
  price: number;
}

export interface Order {
  id: number;
  order_number: string;
  user: User;
  items: OrderItem[];
  total_amount: number;
  status: 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  shipping_address: string;
  payment_method: 'bank_transfer' | 'chapa' | '';
  bank_name?: string;
  bank?: Bank;
  payment_proof?: string;
  created_at: string;
}

export interface Message {
  id?: number;
  message_id: number;
  sender: number;
  receiver: number;
  message: string;
  is_read: boolean;
  created_at: string;
  sender_name: string;
  receiver_name: string;
  sender_full_name: string;
  receiver_full_name: string;
  sender_is_staff: boolean;
  receiver_is_staff: boolean;
}

export interface Conversation {
  user_id: number;
  username: string;
  full_name: string;
  last_message: string;
  last_message_time: string;
  unread_count: number;
}

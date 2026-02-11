export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'served' | 'cancelled';

export interface Category {
  id: string;
  name: string;
  sort_order: number;
  created_at: string;
}

export interface MenuItem {
  id: string;
  category_id: string;
  name: string;
  description: string;
  price: number;
  image_url: string | null;
  available: boolean;
  sort_order: number;
  created_at: string;
}

export interface MenuItemWithCategory extends MenuItem {
  categories: Category;
}

export interface Order {
  id: string;
  table_number: string;
  status: OrderStatus;
  total_price: number;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  menu_item_id: string;
  quantity: number;
  price_at_order: number;
  notes: string | null;
  menu_items?: MenuItem;
}

export interface OrderWithItems extends Order {
  order_items: (OrderItem & { menu_items: MenuItem })[];
}

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
  notes: string;
}

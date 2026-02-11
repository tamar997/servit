-- SerVit Database Schema
-- Run this in your Supabase SQL Editor to set up the database

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Categories table
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Menu items table
CREATE TABLE menu_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price DECIMAL(10,2) NOT NULL,
  image_url TEXT,
  available BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Orders table
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  table_number TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'preparing', 'ready', 'served', 'cancelled')),
  total_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Order items table
CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id UUID NOT NULL REFERENCES menu_items(id),
  quantity INTEGER NOT NULL DEFAULT 1,
  price_at_order DECIMAL(10,2) NOT NULL,
  notes TEXT
);

-- Indexes for performance
CREATE INDEX idx_menu_items_category ON menu_items(category_id);
CREATE INDEX idx_menu_items_available ON menu_items(available);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_table ON orders(table_number);
CREATE INDEX idx_order_items_order ON order_items(order_id);

-- Enable Row Level Security
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- Allow public read on categories and available menu items
CREATE POLICY "Categories are viewable by everyone" ON categories FOR SELECT USING (true);
CREATE POLICY "Menu items are viewable by everyone" ON menu_items FOR SELECT USING (true);
CREATE POLICY "Anyone can insert menu items" ON menu_items FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update menu items" ON menu_items FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete menu items" ON menu_items FOR DELETE USING (true);

-- Orders: anyone can create, view, and update
CREATE POLICY "Anyone can create orders" ON orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view orders" ON orders FOR SELECT USING (true);
CREATE POLICY "Anyone can update orders" ON orders FOR UPDATE USING (true);

-- Order items: anyone can create and view
CREATE POLICY "Anyone can create order items" ON order_items FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view order items" ON order_items FOR SELECT USING (true);

-- Categories management
CREATE POLICY "Anyone can insert categories" ON categories FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update categories" ON categories FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete categories" ON categories FOR DELETE USING (true);

-- Enable realtime for all tables
ALTER PUBLICATION supabase_realtime ADD TABLE categories;
ALTER PUBLICATION supabase_realtime ADD TABLE menu_items;
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
ALTER PUBLICATION supabase_realtime ADD TABLE order_items;

-- Function to auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Seed data
INSERT INTO categories (name, sort_order) VALUES
  ('Appetizers', 1),
  ('Main Courses', 2),
  ('Sides', 3),
  ('Desserts', 4),
  ('Drinks', 5);

INSERT INTO menu_items (category_id, name, description, price, sort_order) VALUES
  ((SELECT id FROM categories WHERE name = 'Appetizers'), 'Bruschetta', 'Toasted bread with tomatoes, garlic, and fresh basil', 8.50, 1),
  ((SELECT id FROM categories WHERE name = 'Appetizers'), 'Caesar Salad', 'Romaine lettuce, croutons, parmesan, caesar dressing', 10.00, 2),
  ((SELECT id FROM categories WHERE name = 'Appetizers'), 'Soup of the Day', 'Ask your server for today''s selection', 7.00, 3),
  ((SELECT id FROM categories WHERE name = 'Main Courses'), 'Grilled Salmon', 'Atlantic salmon with lemon butter sauce and vegetables', 24.00, 1),
  ((SELECT id FROM categories WHERE name = 'Main Courses'), 'Ribeye Steak', '12oz ribeye with mashed potatoes and asparagus', 32.00, 2),
  ((SELECT id FROM categories WHERE name = 'Main Courses'), 'Mushroom Risotto', 'Creamy arborio rice with wild mushrooms and parmesan', 18.00, 3),
  ((SELECT id FROM categories WHERE name = 'Main Courses'), 'Chicken Parmesan', 'Breaded chicken with marinara sauce and mozzarella', 20.00, 4),
  ((SELECT id FROM categories WHERE name = 'Sides'), 'French Fries', 'Crispy golden fries with sea salt', 5.00, 1),
  ((SELECT id FROM categories WHERE name = 'Sides'), 'Grilled Vegetables', 'Seasonal vegetables with olive oil and herbs', 6.50, 2),
  ((SELECT id FROM categories WHERE name = 'Sides'), 'Garlic Bread', 'Toasted bread with garlic butter', 4.50, 3),
  ((SELECT id FROM categories WHERE name = 'Desserts'), 'Tiramisu', 'Classic Italian coffee-flavored dessert', 9.00, 1),
  ((SELECT id FROM categories WHERE name = 'Desserts'), 'Chocolate Lava Cake', 'Warm chocolate cake with molten center', 11.00, 2),
  ((SELECT id FROM categories WHERE name = 'Desserts'), 'Crème Brûlée', 'Vanilla custard with caramelized sugar top', 9.50, 3),
  ((SELECT id FROM categories WHERE name = 'Drinks'), 'Sparkling Water', 'San Pellegrino 500ml', 3.50, 1),
  ((SELECT id FROM categories WHERE name = 'Drinks'), 'Fresh Lemonade', 'Freshly squeezed lemonade', 4.50, 2),
  ((SELECT id FROM categories WHERE name = 'Drinks'), 'Espresso', 'Double shot espresso', 3.00, 3),
  ((SELECT id FROM categories WHERE name = 'Drinks'), 'House Wine (Glass)', 'Red or white, ask your server', 8.00, 4);

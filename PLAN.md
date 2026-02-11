# SerVit - Restaurant Menu & Kitchen Management System

## Architecture Overview

**Stack:**
- **Framework:** Next.js 14 (App Router) — deployed on Vercel
- **Database:** Supabase (PostgreSQL + built-in Realtime via WebSockets)
- **Styling:** Tailwind CSS
- **Language:** TypeScript

**Why Supabase?**
- Free tier supports 500 concurrent connections (covers 400 customers + kitchen)
- Built-in Realtime engine (WebSocket-based) — no custom WS server needed
- Works perfectly on Vercel's serverless architecture (no persistent server needed for WS)
- Row-Level Security for kitchen vs. customer access

---

## Database Schema

### Tables

1. **`categories`** — Menu categories (Appetizers, Mains, Desserts, Drinks...)
   - `id` (uuid, PK)
   - `name` (text)
   - `sort_order` (int)
   - `created_at` (timestamp)

2. **`menu_items`** — Dishes offered by the kitchen
   - `id` (uuid, PK)
   - `category_id` (uuid, FK → categories)
   - `name` (text)
   - `description` (text)
   - `price` (decimal)
   - `image_url` (text, nullable)
   - `available` (boolean, default true) — kitchen can toggle on/off
   - `sort_order` (int)
   - `created_at` (timestamp)

3. **`orders`** — Customer orders
   - `id` (uuid, PK)
   - `table_number` (text) — identifies the customer/table
   - `status` (enum: 'pending' | 'preparing' | 'ready' | 'served' | 'cancelled')
   - `total_price` (decimal)
   - `created_at` (timestamp)
   - `updated_at` (timestamp)

4. **`order_items`** — Individual items in an order
   - `id` (uuid, PK)
   - `order_id` (uuid, FK → orders)
   - `menu_item_id` (uuid, FK → menu_items)
   - `quantity` (int)
   - `price_at_order` (decimal) — snapshot of price at order time
   - `notes` (text, nullable) — special instructions

---

## Pages / Routes

### Customer-Facing (`/`)
1. **`/`** — Landing page: enter table number
2. **`/menu`** — Browse menu by category, add items to cart
3. **`/cart`** — Review selected items, submit order
4. **`/order/[id]`** — Track order status in real-time

### Kitchen Panel (`/kitchen`)
1. **`/kitchen`** — Login/auth gate (simple password)
2. **`/kitchen/orders`** — Live dashboard of incoming orders with status management
3. **`/kitchen/menu`** — CRUD interface to add/edit/remove/toggle menu items

---

## Real-Time Features (Supabase Realtime)

| Event | Channel | Who Listens |
|-------|---------|-------------|
| New order placed | `orders` table INSERT | Kitchen panel |
| Order status changed | `orders` table UPDATE | Customer order tracking page |
| Menu item toggled/changed | `menu_items` table UPDATE/INSERT/DELETE | All customer menu pages |

---

## Implementation Steps

### Phase 1: Project Setup
- [ ] Initialize Next.js 14 project with TypeScript + Tailwind
- [ ] Set up Supabase project (tables, RLS policies, realtime enabled)
- [ ] Configure Supabase client in the app
- [ ] Set up environment variables

### Phase 2: Database & API Layer
- [ ] Create Supabase migration files for all tables
- [ ] Set up Supabase client utilities (server + browser)
- [ ] Create TypeScript types matching the schema

### Phase 3: Customer Menu Page
- [ ] Landing page with table number input
- [ ] Menu page — fetches categories + available items
- [ ] Cart functionality (client-side state)
- [ ] Order submission (insert into orders + order_items)
- [ ] Order tracking page with real-time status updates

### Phase 4: Kitchen Panel
- [ ] Simple password-based auth for kitchen access
- [ ] Live orders dashboard — subscribes to new/updated orders
- [ ] Order status management (pending → preparing → ready → served)
- [ ] Menu management — add/edit/delete/toggle menu items

### Phase 5: Real-Time Sync
- [ ] Customer menu auto-updates when kitchen changes items
- [ ] Kitchen sees new orders instantly
- [ ] Customer sees order status changes instantly

### Phase 6: Polish & Deploy
- [ ] Responsive design (mobile-first for customers, desktop for kitchen)
- [ ] Error handling & loading states
- [ ] Deploy to Vercel
- [ ] Seed data (sample menu items)

---

## Scalability Notes (400 concurrent users)
- Supabase Realtime handles WebSocket connections server-side
- Next.js on Vercel uses Edge/Serverless — scales automatically
- Menu data can be cached client-side and updated via realtime subscriptions
- Orders are write-heavy but reads are scoped (customer sees only their order)

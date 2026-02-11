import { Category, MenuItem, Order, OrderItem, OrderWithItems, OrderStatus } from '@/types/database';

// --- Helpers ---
let _idCounter = 0;
function uuid(): string {
  _idCounter++;
  return `mock-${Date.now()}-${_idCounter}-${Math.random().toString(36).slice(2, 8)}`;
}

function now(): string {
  return new Date().toISOString();
}

// --- Event Emitter for real-time ---
type Listener = (payload: any) => void;
const listeners: Record<string, Listener[]> = {};

export function subscribe(channel: string, listener: Listener) {
  if (!listeners[channel]) listeners[channel] = [];
  listeners[channel].push(listener);
}

export function unsubscribe(channel: string, listener: Listener) {
  if (!listeners[channel]) return;
  listeners[channel] = listeners[channel].filter((l) => l !== listener);
}

function emit(table: string, eventType: string, newRow: any, oldRow?: any) {
  const channel = table;
  if (!listeners[channel]) return;
  listeners[channel].forEach((fn) =>
    fn({ eventType, new: newRow, old: oldRow || {} })
  );
}

// --- Seed Data ---
const catAppetizers = uuid();
const catMains = uuid();
const catSides = uuid();
const catDesserts = uuid();
const catDrinks = uuid();

const categoriesStore: Category[] = [
  { id: catAppetizers, name: 'Appetizers', sort_order: 1, created_at: now() },
  { id: catMains, name: 'Main Courses', sort_order: 2, created_at: now() },
  { id: catSides, name: 'Sides', sort_order: 3, created_at: now() },
  { id: catDesserts, name: 'Desserts', sort_order: 4, created_at: now() },
  { id: catDrinks, name: 'Drinks', sort_order: 5, created_at: now() },
];

const menuItemsStore: MenuItem[] = [
  { id: uuid(), category_id: catAppetizers, name: 'Bruschetta', description: 'Toasted bread with tomatoes, garlic, and fresh basil', price: 8.5, image_url: null, available: true, sort_order: 1, created_at: now() },
  { id: uuid(), category_id: catAppetizers, name: 'Caesar Salad', description: 'Romaine lettuce, croutons, parmesan, caesar dressing', price: 10, image_url: null, available: true, sort_order: 2, created_at: now() },
  { id: uuid(), category_id: catAppetizers, name: 'Soup of the Day', description: 'Ask your server for today\'s selection', price: 7, image_url: null, available: true, sort_order: 3, created_at: now() },
  { id: uuid(), category_id: catMains, name: 'Grilled Salmon', description: 'Atlantic salmon with lemon butter sauce and vegetables', price: 24, image_url: null, available: true, sort_order: 1, created_at: now() },
  { id: uuid(), category_id: catMains, name: 'Ribeye Steak', description: '12oz ribeye with mashed potatoes and asparagus', price: 32, image_url: null, available: true, sort_order: 2, created_at: now() },
  { id: uuid(), category_id: catMains, name: 'Mushroom Risotto', description: 'Creamy arborio rice with wild mushrooms and parmesan', price: 18, image_url: null, available: true, sort_order: 3, created_at: now() },
  { id: uuid(), category_id: catMains, name: 'Chicken Parmesan', description: 'Breaded chicken with marinara sauce and mozzarella', price: 20, image_url: null, available: true, sort_order: 4, created_at: now() },
  { id: uuid(), category_id: catSides, name: 'French Fries', description: 'Crispy golden fries with sea salt', price: 5, image_url: null, available: true, sort_order: 1, created_at: now() },
  { id: uuid(), category_id: catSides, name: 'Grilled Vegetables', description: 'Seasonal vegetables with olive oil and herbs', price: 6.5, image_url: null, available: true, sort_order: 2, created_at: now() },
  { id: uuid(), category_id: catSides, name: 'Garlic Bread', description: 'Toasted bread with garlic butter', price: 4.5, image_url: null, available: true, sort_order: 3, created_at: now() },
  { id: uuid(), category_id: catDesserts, name: 'Tiramisu', description: 'Classic Italian coffee-flavored dessert', price: 9, image_url: null, available: true, sort_order: 1, created_at: now() },
  { id: uuid(), category_id: catDesserts, name: 'Chocolate Lava Cake', description: 'Warm chocolate cake with molten center', price: 11, image_url: null, available: true, sort_order: 2, created_at: now() },
  { id: uuid(), category_id: catDesserts, name: 'Crème Brûlée', description: 'Vanilla custard with caramelized sugar top', price: 9.5, image_url: null, available: true, sort_order: 3, created_at: now() },
  { id: uuid(), category_id: catDrinks, name: 'Sparkling Water', description: 'San Pellegrino 500ml', price: 3.5, image_url: null, available: true, sort_order: 1, created_at: now() },
  { id: uuid(), category_id: catDrinks, name: 'Fresh Lemonade', description: 'Freshly squeezed lemonade', price: 4.5, image_url: null, available: true, sort_order: 2, created_at: now() },
  { id: uuid(), category_id: catDrinks, name: 'Espresso', description: 'Double shot espresso', price: 3, image_url: null, available: true, sort_order: 3, created_at: now() },
  { id: uuid(), category_id: catDrinks, name: 'House Wine (Glass)', description: 'Red or white, ask your server', price: 8, image_url: null, available: true, sort_order: 4, created_at: now() },
];

const ordersStore: Order[] = [];
const orderItemsStore: OrderItem[] = [];

// --- Query Builder (mimics Supabase chaining) ---
type FilterFn<T> = (item: T) => boolean;

class MockQueryBuilder<T extends Record<string, any>> {
  private store: T[];
  private filters: FilterFn<T>[] = [];
  private orderByField: string | null = null;
  private orderAsc = true;
  private selectFields: string = '*';
  private isSingle = false;
  private tableName: string;

  constructor(tableName: string, store: T[]) {
    this.tableName = tableName;
    this.store = store;
  }

  select(fields: string = '*') {
    this.selectFields = fields;
    return this;
  }

  eq(field: string, value: any) {
    this.filters.push((item) => item[field] === value);
    return this;
  }

  order(field: string, opts?: { ascending?: boolean }) {
    this.orderByField = field;
    this.orderAsc = opts?.ascending !== false;
    return this;
  }

  single() {
    this.isSingle = true;
    return this;
  }

  async then(resolve: (result: { data: any; error: any }) => void) {
    resolve(this.execute());
  }

  execute(): { data: any; error: any } {
    let results = [...this.store];

    for (const filter of this.filters) {
      results = results.filter(filter);
    }

    if (this.orderByField) {
      const field = this.orderByField;
      const asc = this.orderAsc;
      results.sort((a, b) => {
        if (a[field] < b[field]) return asc ? -1 : 1;
        if (a[field] > b[field]) return asc ? 1 : -1;
        return 0;
      });
    }

    // Join relations
    if (this.selectFields.includes('order_items')) {
      results = results.map((order: any) => {
        const items = orderItemsStore
          .filter((oi) => oi.order_id === order.id)
          .map((oi) => ({
            ...oi,
            menu_items: menuItemsStore.find((mi) => mi.id === oi.menu_item_id) || null,
          }));
        return { ...order, order_items: items };
      });
    }

    if (this.isSingle) {
      return { data: results[0] || null, error: results[0] ? null : { message: 'Not found' } };
    }

    return { data: results, error: null };
  }
}

class MockInsertBuilder<T extends Record<string, any>> {
  private store: T[];
  private rows: any[];
  private tableName: string;
  private doSelect = false;
  private isSingle = false;

  constructor(tableName: string, store: T[], rows: any | any[]) {
    this.tableName = tableName;
    this.store = store;
    this.rows = Array.isArray(rows) ? rows : [rows];
  }

  select() {
    this.doSelect = true;
    return this;
  }

  single() {
    this.isSingle = true;
    return this;
  }

  async then(resolve: (result: { data: any; error: any }) => void) {
    resolve(this.execute());
  }

  execute(): { data: any; error: any } {
    const created: T[] = [];
    for (const row of this.rows) {
      const newRow = { id: uuid(), created_at: now(), ...row } as T;
      this.store.push(newRow);
      created.push(newRow);
      emit(this.tableName, 'INSERT', newRow);
    }

    if (!this.doSelect) return { data: null, error: null };
    if (this.isSingle) return { data: created[0], error: null };
    return { data: created, error: null };
  }
}

class MockUpdateBuilder<T extends Record<string, any>> {
  private store: T[];
  private updates: Partial<T>;
  private filters: FilterFn<T>[] = [];
  private tableName: string;
  private doSelect = false;
  private isSingle = false;

  constructor(tableName: string, store: T[], updates: Partial<T>) {
    this.tableName = tableName;
    this.store = store;
    this.updates = updates;
  }

  eq(field: string, value: any) {
    this.filters.push((item) => (item as any)[field] === value);
    return this;
  }

  select() {
    this.doSelect = true;
    return this;
  }

  single() {
    this.isSingle = true;
    return this;
  }

  async then(resolve: (result: { data: any; error: any }) => void) {
    resolve(this.execute());
  }

  execute(): { data: any; error: any } {
    const updated: T[] = [];
    for (let i = 0; i < this.store.length; i++) {
      const match = this.filters.every((fn) => fn(this.store[i]));
      if (match) {
        this.store[i] = { ...this.store[i], ...this.updates, updated_at: now() };
        updated.push(this.store[i]);
        emit(this.tableName, 'UPDATE', this.store[i]);
      }
    }

    if (!this.doSelect) return { data: null, error: null };
    if (this.isSingle) return { data: updated[0] || null, error: null };
    return { data: updated, error: null };
  }
}

class MockDeleteBuilder<T extends Record<string, any>> {
  private store: T[];
  private filters: FilterFn<T>[] = [];
  private tableName: string;

  constructor(tableName: string, store: T[]) {
    this.tableName = tableName;
    this.store = store;
  }

  eq(field: string, value: any) {
    this.filters.push((item) => (item as any)[field] === value);
    return this;
  }

  async then(resolve: (result: { data: any; error: any }) => void) {
    resolve(this.execute());
  }

  execute(): { data: any; error: any } {
    const toRemove: T[] = [];
    for (let i = this.store.length - 1; i >= 0; i--) {
      const match = this.filters.every((fn) => fn(this.store[i]));
      if (match) {
        toRemove.push(this.store[i]);
        this.store.splice(i, 1);
      }
    }
    toRemove.forEach((row) => emit(this.tableName, 'DELETE', {}, row));
    return { data: null, error: null };
  }
}

class MockTableClient<T extends Record<string, any>> {
  private tableName: string;
  private store: T[];

  constructor(tableName: string, store: T[]) {
    this.tableName = tableName;
    this.store = store;
  }

  select(fields: string = '*') {
    const qb = new MockQueryBuilder<T>(this.tableName, this.store);
    return qb.select(fields);
  }

  insert(rows: any | any[]) {
    return new MockInsertBuilder<T>(this.tableName, this.store, rows);
  }

  update(updates: Partial<T>) {
    return new MockUpdateBuilder<T>(this.tableName, this.store, updates);
  }

  delete() {
    return new MockDeleteBuilder<T>(this.tableName, this.store);
  }
}

// --- Channel mock for real-time subscriptions ---
type ChannelCallback = (payload: any) => void;

class MockChannel {
  private subscriptions: { table: string; event: string; filter?: string; callback: ChannelCallback }[] = [];
  private boundListeners: { channel: string; listener: Listener }[] = [];

  on(
    _eventSource: string,
    config: { event: string; schema: string; table: string; filter?: string },
    callback: ChannelCallback
  ) {
    this.subscriptions.push({
      table: config.table,
      event: config.event,
      filter: config.filter,
      callback,
    });
    return this;
  }

  subscribe() {
    for (const sub of this.subscriptions) {
      const listener: Listener = (payload) => {
        if (sub.event !== '*' && payload.eventType !== sub.event.toUpperCase()) return;

        // Filter check (e.g. "id=eq.xxx")
        if (sub.filter) {
          const match = sub.filter.match(/^(\w+)=eq\.(.+)$/);
          if (match) {
            const [, field, value] = match;
            const row = payload.new || payload.old;
            if (row && row[field] !== value) return;
          }
        }

        callback(payload);
      };

      const callback = sub.callback;
      subscribe(sub.table, listener);
      this.boundListeners.push({ channel: sub.table, listener });
    }
    return this;
  }

  unsubscribe() {
    for (const bl of this.boundListeners) {
      unsubscribe(bl.channel, bl.listener);
    }
    this.boundListeners = [];
  }
}

// --- Tables map ---
const tables: Record<string, any[]> = {
  categories: categoriesStore,
  menu_items: menuItemsStore,
  orders: ordersStore,
  order_items: orderItemsStore,
};

// --- Public mock client (same interface as supabase) ---
export const mockClient = {
  from(table: string) {
    const store = tables[table];
    if (!store) throw new Error(`Mock: unknown table "${table}"`);
    return new MockTableClient(table, store);
  },

  channel(_name: string) {
    return new MockChannel();
  },

  removeChannel(channel: any) {
    if (channel && typeof channel.unsubscribe === 'function') {
      channel.unsubscribe();
    }
  },
};

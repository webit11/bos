import { sqliteTable, text, real, integer } from 'drizzle-orm/sqlite-core';

export const brandsTable = sqliteTable('brands', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  logo: text('logo'),
  description: text('description'),
  status: text('status').default('active'),
  receiptSettings: text('receipt_settings'), // JSON stringified
});

export const branchesTable = sqliteTable('branches', {
  id: text('id').primaryKey(),
  brandId: text('brand_id').notNull(),
  name: text('name').notNull(),
  location: text('location'),
  phone: text('phone'),
  managerName: text('manager_name'),
  status: text('status').default('active'),
  warehouseId: text('warehouse_id'),
  receiptSettings: text('receipt_settings'), // JSON stringified
});

export const warehousesTable = sqliteTable('warehouses', {
  id: text('id').primaryKey(),
  brandId: text('brand_id').notNull(),
  name: text('name').notNull(),
  location: text('location'),
  assignedBranchId: text('assigned_branch_id'),
  supervisorName: text('supervisor_name'),
});

export const categoriesTable = sqliteTable('categories', {
  id: text('id').primaryKey(),
  brandId: text('brand_id').notNull(),
  name: text('name').notNull(),
  description: text('description'),
});

export const usersTable = sqliteTable('users', {
  id: text('id').primaryKey(),
  username: text('username').notNull(),
  email: text('email').notNull(),
  password: text('password'),
  name: text('name').notNull(),
  role: text('role').notNull(),
  brandId: text('brand_id').notNull(),
  branchId: text('branch_id').notNull(),
  avatar: text('avatar'),
  isClockedIn: integer('is_clocked_in').default(0),
  currentShiftId: text('current_shift_id'),
  status: text('status').default('active'),
  phone: text('phone'),
  branchIds: text('branch_ids'), // JSON stringified
  warehouseId: text('warehouse_id'),
  warehouseIds: text('warehouse_ids'), // JSON stringified
  shift: text('shift'),
  salaryType: text('salary_type'),
  employmentStatus: text('employment_status'),
  baseSalary: real('base_salary'),
});

export const ingredientsTable = sqliteTable('ingredients', {
  id: text('id').primaryKey(),
  brandId: text('brand_id').notNull(),
  name: text('name').notNull(),
  category: text('category'),
  unit: text('unit').notNull(),
  purchaseUnit: text('purchase_unit'),
  purchasePrice: real('purchase_price'),
  purchaseQuantity: real('purchase_quantity'),
  minStock: real('min_stock'),
  costPerUnit: real('cost_per_unit'),
  stocks: text('stocks'), // JSON stringified object
  status: text('status').default('active'),
  notes: text('notes'),
});

export const productsTable = sqliteTable('products', {
  id: text('id').primaryKey(),
  brandId: text('brand_id').notNull(),
  name: text('name').notNull(),
  category: text('category'),
  price: real('price').notNull(),
  hpp: real('hpp'),
  description: text('description'),
  image: text('image'),
  recipe: text('recipe'), // JSON stringified RecipeItem[]
  toppings: text('toppings'), // JSON stringified ProductTopping[]
  variants: text('variants'), // JSON stringified ProductVariant[]
  status: text('status').default('active'),
});

export const expensesTable = sqliteTable('expenses', {
  id: text('id').primaryKey(),
  brandId: text('brand_id').notNull(),
  branchId: text('branch_id').notNull(),
  category: text('category').notNull(),
  amount: real('amount').notNull(),
  description: text('description'),
  date: text('date').notNull(),
  proofUrl: text('proof_url'),
});

export const ordersTable = sqliteTable('orders', {
  id: text('id').primaryKey(),
  brandId: text('brand_id').notNull(),
  branchId: text('branch_id').notNull(),
  orderNumber: text('order_number').notNull(),
  totalAmount: real('total_amount').notNull(),
  paymentMethod: text('payment_method').notNull(),
  items: text('items').notNull(), // JSON stringified OrderItem[]
  createdAt: text('created_at').notNull(),
  cashierName: text('cashier_name'),
  customerName: text('customer_name'),
  subtotal: real('subtotal'),
  discount: real('discount'),
  tax: real('tax'),
  status: text('status').default('completed'),
});

export const transfersTable = sqliteTable('transfers', {
  id: text('id').primaryKey(),
  brandId: text('brand_id').notNull(),
  fromLocationId: text('from_location_id').notNull(),
  toLocationId: text('to_location_id').notNull(),
  status: text('status').notNull(),
  createdAt: text('created_at').notNull(),
  createdByName: text('created_by_name'),
  items: text('items').notNull(), // JSON stringified
  notes: text('notes'),
});

export const attendanceTable = sqliteTable('attendance', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  userName: text('user_name').notNull(),
  branchId: text('branch_id').notNull(),
  clockIn: text('clock_in').notNull(),
  clockOut: text('clock_out'),
  date: text('date').notNull(),
  shiftName: text('shift_name'),
  status: text('status'),
});

export const shiftsTable = sqliteTable('shifts', {
  id: text('id').primaryKey(),
  branchId: text('branch_id').notNull(),
  userId: text('user_id').notNull(),
  userName: text('user_name').notNull(),
  startTime: text('start_time').notNull(),
  endTime: text('end_time'),
  startCash: real('start_cash').notNull(),
  endCash: real('end_cash'),
  totalSales: real('total_sales'),
  status: text('status').notNull(),
});

export const tenantsTable = sqliteTable('tenants', {
  id: text('id').primaryKey(),
  companyName: text('company_name').notNull(),
  slug: text('slug').notNull(),
  email: text('email').notNull(),
  phone: text('phone'),
  planId: text('plan_id').notNull(),
  status: text('status').notNull(),
  createdAt: text('created_at').notNull(),
  expiryDate: text('expiry_date'),
  maxBranches: integer('max_branches'),
  maxUsers: integer('max_users'),
  modulesEnabled: text('modules_enabled'), // JSON stringified array
});

export const subscriptionPlansTable = sqliteTable('subscription_plans', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  price: real('price').notNull(),
  billingCycle: text('billing_cycle').notNull(),
  features: text('features'), // JSON stringified
  isPopular: integer('is_popular').default(0),
});

export const announcementsTable = sqliteTable('announcements', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  targetRole: text('target_role'),
  targetTenantId: text('target_tenant_id'),
  createdAt: text('created_at').notNull(),
  publishedBy: text('published_by'),
  priority: text('priority'),
});

export const systemSettingsTable = sqliteTable('system_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(), // JSON stringified
});

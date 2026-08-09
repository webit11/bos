import { db, sqlite } from './index';
import * as schema from './schema';
import { 
  INITIAL_BRANDS, INITIAL_BRANCHES, INITIAL_USERS, INITIAL_INGREDIENTS, 
  INITIAL_PRODUCTS, INITIAL_EXPENSES, INITIAL_ORDERS, INITIAL_TRANSFERS, 
  INITIAL_ATTENDANCE, INITIAL_SHIFTS, INITIAL_WAREHOUSES, INITIAL_CATEGORIES 
} from '../../src/data/seedData';
import { 
  INITIAL_TENANTS, INITIAL_SUBSCRIPTION_PLANS, INITIAL_ANNOUNCEMENTS, 
  INITIAL_SYSTEM_SETTINGS 
} from '../../src/data/superAdminSeedData';

export function initializeAndSeedDb() {
  // Create tables if not exist
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS brands (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      logo TEXT,
      description TEXT,
      status TEXT DEFAULT 'active',
      receipt_settings TEXT
    );

    CREATE TABLE IF NOT EXISTS branches (
      id TEXT PRIMARY KEY,
      brand_id TEXT NOT NULL,
      name TEXT NOT NULL,
      location TEXT,
      phone TEXT,
      manager_name TEXT,
      status TEXT DEFAULT 'active',
      warehouse_id TEXT,
      receipt_settings TEXT
    );

    CREATE TABLE IF NOT EXISTS warehouses (
      id TEXT PRIMARY KEY,
      brand_id TEXT NOT NULL,
      name TEXT NOT NULL,
      location TEXT,
      assigned_branch_id TEXT,
      supervisor_name TEXT
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      brand_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      email TEXT NOT NULL,
      password TEXT,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      brand_id TEXT NOT NULL,
      branch_id TEXT NOT NULL,
      avatar TEXT,
      is_clocked_in INTEGER DEFAULT 0,
      current_shift_id TEXT,
      status TEXT DEFAULT 'active',
      phone TEXT,
      branch_ids TEXT,
      warehouse_id TEXT,
      warehouse_ids TEXT,
      shift TEXT,
      salary_type TEXT,
      employment_status TEXT,
      base_salary REAL
    );

    CREATE TABLE IF NOT EXISTS ingredients (
      id TEXT PRIMARY KEY,
      brand_id TEXT NOT NULL,
      name TEXT NOT NULL,
      category TEXT,
      unit TEXT NOT NULL,
      purchase_unit TEXT,
      purchase_price REAL,
      purchase_quantity REAL,
      min_stock REAL,
      cost_per_unit REAL,
      stocks TEXT,
      status TEXT DEFAULT 'active',
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      brand_id TEXT NOT NULL,
      name TEXT NOT NULL,
      category TEXT,
      price REAL NOT NULL,
      hpp REAL,
      description TEXT,
      image TEXT,
      recipe TEXT,
      toppings TEXT,
      variants TEXT,
      status TEXT DEFAULT 'active'
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      brand_id TEXT NOT NULL,
      branch_id TEXT NOT NULL,
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      description TEXT,
      date TEXT NOT NULL,
      proof_url TEXT
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      brand_id TEXT NOT NULL,
      branch_id TEXT NOT NULL,
      order_number TEXT NOT NULL,
      total_amount REAL NOT NULL,
      payment_method TEXT NOT NULL,
      items TEXT NOT NULL,
      created_at TEXT NOT NULL,
      cashier_name TEXT,
      customer_name TEXT,
      subtotal REAL,
      discount REAL,
      tax REAL,
      status TEXT DEFAULT 'completed'
    );

    CREATE TABLE IF NOT EXISTS transfers (
      id TEXT PRIMARY KEY,
      brand_id TEXT NOT NULL,
      from_location_id TEXT NOT NULL,
      to_location_id TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      created_by_name TEXT,
      items TEXT NOT NULL,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      branch_id TEXT NOT NULL,
      clock_in TEXT NOT NULL,
      clock_out TEXT,
      date TEXT NOT NULL,
      shift_name TEXT,
      status TEXT
    );

    CREATE TABLE IF NOT EXISTS shifts (
      id TEXT PRIMARY KEY,
      branch_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT,
      start_cash REAL NOT NULL,
      end_cash REAL,
      total_sales REAL,
      status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tenants (
      id TEXT PRIMARY KEY,
      company_name TEXT NOT NULL,
      slug TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      plan_id TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expiry_date TEXT,
      max_branches INTEGER,
      max_users INTEGER,
      modules_enabled TEXT
    );

    CREATE TABLE IF NOT EXISTS subscription_plans (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      billing_cycle TEXT NOT NULL,
      features TEXT,
      is_popular INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      target_role TEXT,
      target_tenant_id TEXT,
      created_at TEXT NOT NULL,
      published_by TEXT,
      priority TEXT
    );

    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  // Check if seeding is needed
  const brandCount = db.select().from(schema.brandsTable).all().length;
  if (brandCount > 0) {
    console.log('Database already populated. Skipping initial seed.');
    return;
  }

  console.log('Populating database with initial seed data...');

  // Brands
  for (const b of INITIAL_BRANDS) {
    db.insert(schema.brandsTable).values({
      id: b.id,
      name: b.name,
      logo: b.logo || '',
      description: b.description || '',
      status: b.status || 'active',
      receiptSettings: b.receiptSettings ? JSON.stringify(b.receiptSettings) : null
    }).run();
  }

  // Branches
  for (const br of INITIAL_BRANCHES) {
    db.insert(schema.branchesTable).values({
      id: br.id,
      brandId: br.brandId,
      name: br.name,
      location: br.location,
      phone: br.phone,
      managerName: br.managerName || '',
      status: br.status || 'active',
      warehouseId: br.warehouseId || null,
      receiptSettings: br.receiptSettings ? JSON.stringify(br.receiptSettings) : null
    }).run();
  }

  // Warehouses
  for (const w of INITIAL_WAREHOUSES) {
    db.insert(schema.warehousesTable).values({
      id: w.id,
      brandId: w.brandId,
      name: w.name,
      location: w.location,
      assignedBranchId: w.assignedBranchId,
      supervisorName: w.supervisorName || ''
    }).run();
  }

  // Categories
  for (const c of INITIAL_CATEGORIES) {
    db.insert(schema.categoriesTable).values({
      id: c.id,
      brandId: c.brandId,
      name: c.name,
      description: c.description || ''
    }).run();
  }

  // Users
  for (const u of INITIAL_USERS) {
    db.insert(schema.usersTable).values({
      id: u.id,
      username: u.username,
      email: u.email,
      password: u.password || 'password',
      name: u.name,
      role: u.role,
      brandId: u.brandId,
      branchId: u.branchId,
      avatar: u.avatar || '',
      isClockedIn: u.isClockedIn ? 1 : 0,
      currentShiftId: u.currentShiftId || null,
      status: u.status || 'active',
      phone: u.phone || '',
      branchIds: u.branchIds ? JSON.stringify(u.branchIds) : null,
      warehouseId: u.warehouseId || null,
      warehouseIds: u.warehouseIds ? JSON.stringify(u.warehouseIds) : null,
      shift: u.shift || '',
      salaryType: u.salaryType || null,
      employmentStatus: u.employmentStatus || null,
      baseSalary: u.baseSalary || 0
    }).run();
  }

  // Ingredients
  for (const ing of INITIAL_INGREDIENTS) {
    db.insert(schema.ingredientsTable).values({
      id: ing.id,
      brandId: ing.brandId,
      name: ing.name,
      category: ing.category,
      unit: ing.unit,
      purchaseUnit: ing.purchaseUnit || '',
      purchasePrice: ing.purchasePrice || 0,
      purchaseQuantity: ing.purchaseQuantity || 0,
      minStock: ing.minStock,
      costPerUnit: ing.costPerUnit,
      stocks: JSON.stringify(ing.stocks || {}),
      status: ing.status || 'active',
      notes: ing.notes || ''
    }).run();
  }

  // Products
  for (const p of INITIAL_PRODUCTS) {
    db.insert(schema.productsTable).values({
      id: p.id,
      brandId: p.brandId,
      name: p.name,
      category: p.category,
      price: p.price,
      hpp: p.cost || 0,
      description: '',
      image: p.image || '',
      recipe: p.recipe ? JSON.stringify(p.recipe) : null,
      toppings: p.toppings ? JSON.stringify(p.toppings) : null,
      variants: p.variants ? JSON.stringify(p.variants) : null,
      status: p.status || 'active'
    }).run();
  }

  // Expenses
  for (const ex of INITIAL_EXPENSES) {
    db.insert(schema.expensesTable).values({
      id: ex.id,
      brandId: ex.brandId,
      branchId: ex.branchId,
      category: ex.category,
      amount: ex.amount,
      description: ex.notes || '',
      date: ex.date,
      proofUrl: ex.receiptPhoto || ''
    }).run();
  }

  // Orders
  for (const ord of INITIAL_ORDERS) {
    db.insert(schema.ordersTable).values({
      id: ord.id,
      brandId: ord.brandId,
      branchId: ord.branchId,
      orderNumber: ord.orderNo || ord.id,
      totalAmount: ord.total || 0,
      paymentMethod: ord.paymentMethod || 'CASH',
      items: JSON.stringify(ord.items || []),
      createdAt: ord.timestamp || new Date().toISOString(),
      cashierName: ord.cashierName || '',
      customerName: ord.customerName || '',
      subtotal: ord.subtotal || ord.total || 0,
      discount: ord.discount || 0,
      tax: 0,
      status: ord.status || 'completed'
    }).run();
  }

  // Transfers
  for (const tr of INITIAL_TRANSFERS) {
    db.insert(schema.transfersTable).values({
      id: tr.id,
      brandId: tr.brandId,
      fromLocationId: tr.fromBranchId || '',
      toLocationId: tr.toBranchId || '',
      status: tr.status,
      createdAt: tr.timestamp || new Date().toISOString(),
      createdByName: tr.operatorName || '',
      items: JSON.stringify(tr.items || []),
      notes: tr.notes || ''
    }).run();
  }

  // Attendance
  for (const att of INITIAL_ATTENDANCE) {
    db.insert(schema.attendanceTable).values({
      id: att.id,
      userId: att.userId,
      userName: att.userName,
      branchId: att.branchId,
      clockIn: att.timestamp || new Date().toISOString(),
      clockOut: null,
      date: att.timestamp ? att.timestamp.split('T')[0] : new Date().toISOString().split('T')[0],
      shiftName: att.notes || 'Default',
      status: 'present'
    }).run();
  }

  // Shifts
  for (const sh of INITIAL_SHIFTS) {
    db.insert(schema.shiftsTable).values({
      id: sh.id,
      branchId: sh.branchId,
      userId: sh.userId,
      userName: sh.userName,
      startTime: sh.startTime,
      endTime: sh.endTime || null,
      startCash: sh.openingCash || 0,
      endCash: sh.actualCash || 0,
      totalSales: sh.expectedCash || 0,
      status: sh.status
    }).run();
  }

  // Tenants
  for (const t of INITIAL_TENANTS) {
    db.insert(schema.tenantsTable).values({
      id: t.id,
      companyName: t.name || '',
      slug: t.subdomain || '',
      email: t.ownerEmail || '',
      phone: t.phone || '',
      planId: t.planId,
      status: t.status,
      createdAt: t.createdAt,
      expiryDate: t.expiredAt || '',
      maxBranches: t.branchCount || 5,
      maxUsers: t.activeUsersCount || 10,
      modulesEnabled: JSON.stringify([])
    }).run();
  }

  // Subscription Plans
  for (const sp of INITIAL_SUBSCRIPTION_PLANS) {
    db.insert(schema.subscriptionPlansTable).values({
      id: sp.id,
      name: sp.name,
      price: sp.priceMonthly || 0,
      billingCycle: 'monthly',
      features: sp.limits ? JSON.stringify(sp.limits) : null,
      isPopular: sp.isPopular ? 1 : 0
    }).run();
  }

  // Announcements
  for (const ann of INITIAL_ANNOUNCEMENTS) {
    db.insert(schema.announcementsTable).values({
      id: ann.id,
      title: ann.title,
      content: ann.content,
      targetRole: ann.targetRoles ? JSON.stringify(ann.targetRoles) : 'all',
      targetTenantId: ann.targetTenantId || 'all',
      createdAt: ann.publishedAt || new Date().toISOString(),
      publishedBy: 'System Admin',
      priority: ann.priority || 'normal'
    }).run();
  }

  // System Settings
  if (INITIAL_SYSTEM_SETTINGS) {
    db.insert(schema.systemSettingsTable).values({
      key: 'system_settings',
      value: JSON.stringify(INITIAL_SYSTEM_SETTINGS)
    }).run();
  }

  console.log('Database successfully seeded with initial MSME & SaaS data!');
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { calculatePayroll } from '../lib/payrollCalculator';
import { 
  User, Branch, Ingredient, Product, Expense, Order, 
  TransferOrder, Attendance, Shift, OrderItem, TransferItem, TransferStatus, ExpenseCategory,
  Brand, Warehouse, Category, PurchaseEntry, SalaryRule, PayrollSlip,
  POSSettings, ReceiptSettings, VariantGroup, VariantOption, ProductVariantGroupAssignment,
  InventoryTransaction, MaterialCategory, UnitOfMeasurement,
  CustomerOrderingSettings, CustomerViewSettings, PrepRecipe, PrepRecipeProduction, WarehouseSettings,
  OfflineQueueItem, TenantCompany, SubscriptionPlan, BillingInvoice, SupportTicket,
  Announcement, SuperAdminAuditLog, SystemSettings, WhiteLabelConfig, SecurityConfig,
  SupportChannel, FAQItem, TroubleshootingGuideItem, SuperAdminAccount, SuperAdminPermission, TenantSummaryData
} from '../types';
import { 
  INITIAL_BRANCHES, INITIAL_USERS, INITIAL_INGREDIENTS, 
  INITIAL_PRODUCTS, INITIAL_EXPENSES, INITIAL_ORDERS, 
  INITIAL_TRANSFERS, INITIAL_ATTENDANCE, INITIAL_SHIFTS,
  INITIAL_BRANDS, INITIAL_WAREHOUSES, INITIAL_CATEGORIES,
  INITIAL_PURCHASES, INITIAL_SALARY_RULES, INITIAL_PAYROLL_SLIPS,
  INITIAL_PREP_RECIPES
} from '../data/seedData';
import {
  INITIAL_TENANTS, INITIAL_SUBSCRIPTION_PLANS, INITIAL_BILLING_INVOICES,
  INITIAL_SUPPORT_TICKETS, INITIAL_ANNOUNCEMENTS, INITIAL_AUDIT_LOGS,
  INITIAL_SYSTEM_SETTINGS, INITIAL_WHITE_LABEL_CONFIG, INITIAL_SECURITY_CONFIG,
  INITIAL_SUPPORT_CHANNELS, INITIAL_FAQS, INITIAL_TROUBLESHOOTING_GUIDES,
  INITIAL_SUPER_ADMIN_ACCOUNTS
} from '../data/superAdminSeedData';
import { 
  getZonedDateParts, 
  formatInBusinessTz, 
  ZonedDateParts 
} from '../lib/workingDateService';
import { calculateProductHPP } from '../utils/costing';
import { 
  fetchInitialDbState, 
  saveOrderToDb, 
  saveProductToDb, 
  saveIngredientToDb, 
  saveExpenseToDb, 
  saveUserToDb 
} from '../lib/apiClient';

export const INITIAL_VARIANT_GROUPS: VariantGroup[] = [
  {
    id: 'vg-1',
    brandId: 'brand-1',
    name: 'Ukuran (Size)',
    selectionType: 'single',
    isRequired: true,
    options: [
      { id: 'vo-1-1', name: 'Regular', priceModifier: 0, status: 'active' },
      { id: 'vo-1-2', name: 'Medium', priceModifier: 3000, status: 'active' },
      { id: 'vo-1-3', name: 'Large', priceModifier: 5000, status: 'active' }
    ]
  },
  {
    id: 'vg-2',
    brandId: 'brand-1',
    name: 'Suhu (Temperature)',
    selectionType: 'single',
    isRequired: true,
    options: [
      { id: 'vo-2-1', name: 'Dingin (Cold)', priceModifier: 0, status: 'active' },
      { id: 'vo-2-2', name: 'Hangat (Hot)', priceModifier: 0, status: 'active' }
    ]
  },
  {
    id: 'vg-3',
    brandId: 'brand-1',
    name: 'Level Gula (Sugar Level)',
    selectionType: 'single',
    isRequired: false,
    options: [
      { id: 'vo-3-1', name: 'No Sugar', priceModifier: 0, status: 'active' },
      { id: 'vo-3-2', name: 'Less Sugar (70%)', priceModifier: 0, status: 'active' },
      { id: 'vo-3-3', name: 'Normal Sugar (100%)', priceModifier: 0, status: 'active' },
      { id: 'vo-3-4', name: 'Extra Sugar (120%)', priceModifier: 0, status: 'active' }
    ]
  },
  {
    id: 'vg-4',
    brandId: 'brand-1',
    name: 'Topping Tambahan',
    selectionType: 'multiple',
    isRequired: false,
    options: [
      { id: 'vo-4-1', name: 'Nata de Coco', priceModifier: 3000, status: 'active' }
    ]
  }
];

interface StateContextType {
  currentUser: User | null;
  brands: Brand[];
  branches: Branch[];
  warehouses: Warehouse[];
  categories: Category[];
  purchases: PurchaseEntry[];
  ingredients: Ingredient[];
  products: Product[];
  expenses: Expense[];
  orders: Order[];
  transfers: TransferOrder[];
  attendance: Attendance[];
  shifts: Shift[];
  users: User[];
  salaryRules: SalaryRule[];
  payrollSlips: PayrollSlip[];
  inventoryTransactions: InventoryTransaction[];
  materialCategories: MaterialCategory[];
  unitsOfMeasurement: UnitOfMeasurement[];
  prepRecipes: PrepRecipe[];
  
  // Actions
  addPrepRecipe: (recipe: Omit<PrepRecipe, 'id' | 'stocks' | 'productions'>) => void;
  updatePrepRecipe: (id: string, recipe: Partial<PrepRecipe>) => void;
  deletePrepRecipe: (id: string) => { success: boolean; error?: string };
  producePrepRecipe: (id: string, branchId: string, qtyProduced: number, operatorName: string) => { success: boolean; error?: string };
  logInventoryTransaction: (tx: Omit<InventoryTransaction, 'id' | 'timestamp'>) => void;
  login: (usernameOrEmail: string, password: string) => { success: boolean; error?: string; requireAttendance?: boolean };
  logout: () => void;
  clockIn: (photo: string, gps: { lat: number; lng: number; address: string }, device: string) => void;
  clockOut: (photo: string, gps: { lat: number; lng: number; address: string }, actualCash: number, notes: string) => { shift: Shift };
  updateOpeningCash: (shiftId: string, amount: number) => void;
  addOrder: (items: OrderItem[], paymentMethod: 'CASH' | 'QRIS', cashPaid?: number, discount?: number) => Order;
  addExpense: (category: ExpenseCategory, amount: number, notes: string, brandId: string, branchId: string, receiptPhoto?: string, scope?: 'branch' | 'warehouse' | 'owner', date?: string) => void;
  updateExpense: (id: string, updatedFields: Partial<Expense>) => void;
  approveExpense: (id: string, approverName: string) => void;
  rejectExpense: (id: string) => void;
  
  // Material settings actions
  addMaterialCategory: (name: string, description?: string, brandId?: string) => void;
  updateMaterialCategory: (id: string, name: string, description?: string, brandId?: string) => void;
  deleteMaterialCategory: (id: string) => { success: boolean; error?: string };
  addUnitOfMeasurement: (name: string, description?: string) => void;
  updateUnitOfMeasurement: (id: string, name: string, description?: string) => void;
  deleteUnitOfMeasurement: (id: string) => { success: boolean; error?: string };
  
  // Stock operations (supports branches & warehouses)
  adjustStock: (ingredientId: string, locationId: string, newQty: number, notes: string, opname?: boolean) => void;
  stockIn: (ingredientId: string, locationId: string, addedQty: number, notes: string) => void;
  stockOut: (ingredientId: string, locationId: string, removedQty: number, notes: string, isWaste?: boolean) => void;
  
  // Transfers (between branches or warehouses)
  createTransfer: (fromLocationId: string, toLocationId: string, items: TransferItem[], notes: string) => void;
  updateTransferStatus: (transferId: string, nextStatus: TransferStatus) => void;
  
  // Entity Adders for Owner
  addBrand: (brand: Omit<Brand, 'id'>) => void;
  updateBrand: (id: string, brand: Partial<Brand>) => void;
  deleteBrand: (id: string) => { success: boolean; error?: string };
  addBranch: (branch: Omit<Branch, 'id'>) => void;
  updateBranch: (id: string, branch: Partial<Branch>) => void;
  deleteBranch: (id: string) => { success: boolean; error?: string };
  addWarehouse: (wh: Omit<Warehouse, 'id'>) => void;
  deleteWarehouse: (id: string) => { success: boolean; error?: string };
  addCategory: (cat: Omit<Category, 'id'>) => void;
  deleteCategory: (id: string) => { success: boolean; error?: string };
  addUser: (usr: Omit<User, 'id' | 'isClockedIn'> & { password?: string }) => void;
  updateUser: (id: string, usr: Partial<User>) => void;
  deleteUser: (id: string) => { success: boolean; error?: string };
  
  // Product actions
  addProduct: (product: Omit<Product, 'id'>) => void;
  updateProduct: (id: string, product: Product) => void;
  deleteProduct: (id: string) => { success: boolean; error?: string };
  
  // Purchasing actions (Refined Purchase Entry)
  addPurchaseEntry: (entry: Omit<PurchaseEntry, 'id' | 'timestamp'>) => void;
  deletePurchase: (id: string) => { success: boolean; error?: string };
  deleteExpense: (id: string) => { success: boolean; error?: string };
  
  // Raw Material Catalog Actions
  addIngredient: (ing: Omit<Ingredient, 'id'>) => void;
  updateIngredient: (id: string, ing: Partial<Ingredient>) => void;
  deleteIngredient: (id: string) => { success: boolean; error?: string };

  // Payroll actions
  addSalaryRule: (rule: SalaryRule) => void;
  generatePayrollSlips: (month: string) => void;
  updatePayrollSlipStatus: (id: string, status: 'draft' | 'reviewed' | 'paid' | 'pending' | 'approved' | 'cancelled', paymentDetails?: Partial<PayrollSlip>) => void;
  updatePayrollSlip: (id: string, updatedFields: Partial<PayrollSlip>) => void;
  deleteSalaryRule: (userId: string) => { success: boolean; error?: string };
  deletePayrollSlip: (id: string) => { success: boolean; error?: string };
  deleteTransfer: (id: string) => { success: boolean; error?: string };

  // Variant Group Actions
  variantGroups: VariantGroup[];
  addVariantGroup: (group: Omit<VariantGroup, 'id'>) => void;
  updateVariantGroup: (id: string, group: Partial<VariantGroup>) => void;
  deleteVariantGroup: (id: string) => { success: boolean; error?: string };

  // Settings
  posSettings: POSSettings;
  updatePOSSettings: (settings: Partial<POSSettings>) => void;
  warehouseSettings: WarehouseSettings;
  updateWarehouseSettings: (settings: Partial<WarehouseSettings>) => void;
  receiptSettings: ReceiptSettings;
  updateReceiptSettings: (settings: Partial<ReceiptSettings>, targetType?: 'global' | 'brand' | 'branch', targetId?: string) => void;
  getReceiptSettingsForBranch: (branchId: string) => ReceiptSettings;

  // Centralized Global Working Date Service
  businessTimezone: string;
  workingDate: string;
  workingDateFormatted: string;
  workingDateParts: ZonedDateParts;
  workingTimezoneAbbrev: string;
  workingDateWithTz: string;
  formatDateInBusinessTz: (
    timestamp?: string | number | Date,
    options?: { includeTime?: boolean; includeTz?: boolean; format?: 'short' | 'long' | 'dateOnly' | 'timeOnly' }
  ) => string;
  
  // QR Customer Settings
  qrOrderingSettingsList: CustomerOrderingSettings[];
  qrViewSettingsList: CustomerViewSettings[];
  updateQrOrderingSettings: (brandId: string, branchId: string, settings: Partial<CustomerOrderingSettings>) => void;
  updateQrViewSettings: (brandId: string, branchId: string, settings: Partial<CustomerViewSettings>) => void;
  getQrOrderingSettingsForBranch: (brandId: string, branchId: string) => CustomerOrderingSettings;
  getQrViewSettingsForBranch: (brandId: string, branchId: string) => CustomerViewSettings;
  
  // QR Ordering actions
  addQrOrder: (brandId: string, branchId: string, items: OrderItem[], customerName: string, notes?: string, tableNumber?: string, paymentMethod?: 'CASH' | 'QRIS', qrId?: string, customerSessionId?: string) => Order;
  updateQrOrderStatus: (
    orderId: string,
    status: 'new' | 'accepted' | 'preparing' | 'ready' | 'completed' | 'cancelled' | 'cancelled_by_customer',
    paymentStatus?: 'unpaid' | 'paid',
    paymentMethod?: 'CASH' | 'QRIS',
    cashPaid?: number,
    notes?: string
  ) => void;
  
  resetDatabase: () => void;
  resetOperationalData: () => void;
  developmentReset: () => void;
  selectedBrandId: string;
  setSelectedBrandId: (id: string) => void;

  // Offline Mode Engine
  isOnline: boolean;
  isOffline: boolean;
  isForceOffline: boolean;
  setIsForceOffline: (val: boolean) => void;
  offlineQueue: OfflineQueueItem[];
  lastSyncTime: string | null;
  syncOfflineData: () => { success: boolean; syncedCount: number };
  clearOfflineQueue: () => void;

  // Super Admin & Multi-Tenant Platform State
  tenants: TenantCompany[];
  subscriptionPlans: SubscriptionPlan[];
  billingInvoices: BillingInvoice[];
  supportTickets: SupportTicket[];
  supportChannels: SupportChannel[];
  faqs: FAQItem[];
  troubleshootingGuides: TroubleshootingGuideItem[];
  announcements: Announcement[];
  superAdminAuditLogs: SuperAdminAuditLog[];
  systemSettings: SystemSettings;
  whiteLabelConfig: WhiteLabelConfig;
  securityConfig: SecurityConfig;
  superAdminAccounts: SuperAdminAccount[];

  // Super Admin Actions & Secure Administrative Tools
  addSuperAdminAccount: (account: Omit<SuperAdminAccount, 'id' | 'createdAt'>) => void;
  updateSuperAdminAccount: (id: string, updates: Partial<SuperAdminAccount>) => void;
  deleteSuperAdminAccount: (id: string) => void;
  resetTenantOwnerPassword: (tenantId: string) => { success: boolean; tempPassword?: string; message: string };
  sendTenantNotification: (tenantId: string, title: string, content: string, bannerType?: 'info' | 'warning' | 'billing' | 'promotion') => void;
  retryFailedBroadcastDeliveries: (announcementId: string) => { retriedCount: number; newlyDelivered: number };
  getTenantSummaryData: (tenantId: string) => TenantSummaryData | null;
  addTenant: (tenant: Omit<TenantCompany, 'id' | 'createdAt' | 'expiredAt' | 'storageUsedGb' | 'activeUsersCount' | 'brandCount' | 'branchCount' | 'warehouseCount' | 'monthlyTransactions'>) => TenantCompany;
  updateTenantStatus: (tenantId: string, status: TenantCompany['status']) => void;
  updateTenantPlan: (tenantId: string, planId: string) => void;
  deleteTenant: (tenantId: string) => { success: boolean; error?: string };
  addSubscriptionPlan: (plan: Omit<SubscriptionPlan, 'id'>) => void;
  updateSubscriptionPlan: (planId: string, plan: Partial<SubscriptionPlan>) => void;
  deleteSubscriptionPlan: (planId: string) => { success: boolean; error?: string };
  reorderSubscriptionPlans: (newPlans: SubscriptionPlan[]) => void;
  duplicateSubscriptionPlan: (planId: string) => SubscriptionPlan | undefined;
  bulkMigrateTenantsPlan: (fromPlanId: string, toPlanId: string) => { success: boolean; count: number; error?: string };
  addAnnouncement: (announcement: Partial<Announcement> & { title: string; content: string }) => Announcement;
  updateAnnouncement: (id: string, announcement: Partial<Announcement>) => void;
  deleteAnnouncement: (id: string) => void;
  duplicateAnnouncement: (id: string) => Announcement | undefined;
  publishAnnouncement: (id: string) => void;
  archiveAnnouncement: (id: string) => void;
  acknowledgeAnnouncement: (announcementId: string, user: { id: string; name: string; tenantId?: string; tenantName?: string; role?: string }, acknowledged?: boolean) => void;

  // Support & Ticket Actions
  createSupportTicket: (ticketData: Omit<SupportTicket, 'id' | 'ticketNumber' | 'createdAt' | 'updatedAt' | 'messages' | 'history'> & { initialMessage: string; attachments?: any[] }) => SupportTicket;
  replySupportTicket: (ticketId: string, text: string, isInternalNote?: boolean, attachments?: any[]) => void;
  updateTicketStatus: (ticketId: string, status: SupportTicket['status']) => void;
  updateTicketPriority: (ticketId: string, priority: SupportTicket['priority']) => void;
  assignTicketAgent: (ticketId: string, agentName: string) => void;
  
  // Support Channel Management
  addSupportChannel: (channel: Omit<SupportChannel, 'id'>) => void;
  updateSupportChannel: (id: string, channel: Partial<SupportChannel>) => void;
  deleteSupportChannel: (id: string) => void;
  reorderSupportChannels: (newChannels: SupportChannel[]) => void;

  addSuperAdminAuditLog: (action: string, target: string, details: string, severity?: SuperAdminAuditLog['severity']) => void;
  updateSystemSettings: (settings: Partial<SystemSettings>) => void;
  updateWhiteLabelConfig: (config: Partial<WhiteLabelConfig>) => void;
  updateSecurityConfig: (config: Partial<SecurityConfig>) => void;
  triggerSystemBackup: () => { success: boolean; backupId: string; timestamp: string };
}

const StateContext = createContext<StateContextType | undefined>(undefined);

export const useStateContext = () => {
  const context = useContext(StateContext);
  if (!context) {
    throw new Error('useStateContext must be used within a StateProvider');
  }
  return context;
};

const CURRENT_DB_VERSION = 'waktunya_jeruk_v20';

export const StateProvider = ({ children }: { children: ReactNode }) => {
  // Purge old local storage keys if version mismatched
  if (typeof window !== 'undefined') {
    if (localStorage.getItem('bos_db_version') !== CURRENT_DB_VERSION) {
      const keysToClear = [
        'bos_current_user', 'bos_selected_brand_id', 'bos_brands', 'bos_branches',
        'bos_warehouses', 'bos_categories', 'bos_purchases', 'bos_ingredients',
        'bos_prep_recipes', 'bos_products', 'bos_expenses', 'bos_orders',
        'bos_transfers', 'bos_attendance', 'bos_shifts', 'bos_users',
        'bos_salary_rules', 'bos_payroll_slips', 'bos_variant_groups',
        'bos_pos_settings', 'bos_receipt_settings', 'bos_inventory_transactions',
        'bos_material_categories', 'bos_units_of_measurement',
        'bos_qr_ordering_settings_list', 'bos_qr_view_settings_list'
      ];
      keysToClear.forEach(k => localStorage.removeItem(k));
      localStorage.setItem('bos_db_version', CURRENT_DB_VERSION);
    }
  }

  // Load state or set defaults
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('bos_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [selectedBrandId, setSelectedBrandId] = useState<string>(() => {
    return localStorage.getItem('bos_selected_brand_id') || '';
  });

  useEffect(() => {
    localStorage.setItem('bos_selected_brand_id', selectedBrandId);
  }, [selectedBrandId]);

  const [brands, setBrands] = useState<Brand[]>(() => {
    const saved = localStorage.getItem('bos_brands');
    return saved ? JSON.parse(saved) : INITIAL_BRANDS;
  });

  const [branches, setBranches] = useState<Branch[]>(() => {
    const saved = localStorage.getItem('bos_branches');
    return saved ? JSON.parse(saved) : INITIAL_BRANCHES;
  });

  const [warehouses, setWarehouses] = useState<Warehouse[]>(() => {
    const saved = localStorage.getItem('bos_warehouses');
    return saved ? JSON.parse(saved) : INITIAL_WAREHOUSES;
  });

  const [categories, setCategories] = useState<Category[]>(() => {
    const saved = localStorage.getItem('bos_categories');
    return saved ? JSON.parse(saved) : INITIAL_CATEGORIES;
  });

  const [purchases, setPurchases] = useState<PurchaseEntry[]>(() => {
    const saved = localStorage.getItem('bos_purchases');
    return saved ? JSON.parse(saved) : INITIAL_PURCHASES;
  });

  const [salaryRules, setSalaryRules] = useState<SalaryRule[]>(() => {
    const saved = localStorage.getItem('bos_salary_rules');
    return saved ? JSON.parse(saved) : INITIAL_SALARY_RULES;
  });

  const [payrollSlips, setPayrollSlips] = useState<PayrollSlip[]>(() => {
    const saved = localStorage.getItem('bos_payroll_slips');
    return saved ? JSON.parse(saved) : INITIAL_PAYROLL_SLIPS;
  });

  const [variantGroups, setVariantGroups] = useState<VariantGroup[]>(() => {
    const saved = localStorage.getItem('bos_variant_groups');
    return saved ? JSON.parse(saved) : INITIAL_VARIANT_GROUPS;
  });

  const [ingredients, setIngredients] = useState<Ingredient[]>(() => {
    const saved = localStorage.getItem('bos_ingredients');
    if (!saved) return INITIAL_INGREDIENTS;
    try {
      const parsed: Ingredient[] = JSON.parse(saved);
      const updated = parsed.map(ing => {
        const seed = INITIAL_INGREDIENTS.find(i => i.id === ing.id);
        if (seed) {
          return { ...ing, costPerUnit: seed.costPerUnit, name: seed.name, notes: seed.notes, unit: seed.unit };
        }
        return ing;
      });
      INITIAL_INGREDIENTS.forEach(seed => {
        if (!updated.some(i => i.id === seed.id)) {
          updated.push(seed);
        }
      });
      return updated;
    } catch {
      return INITIAL_INGREDIENTS;
    }
  });

  const [prepRecipes, setPrepRecipes] = useState<PrepRecipe[]>(() => {
    const saved = localStorage.getItem('bos_prep_recipes');
    if (!saved) return INITIAL_PREP_RECIPES;
    try {
      const parsed: PrepRecipe[] = JSON.parse(saved);
      const updated = parsed.map(pr => {
        const seed = INITIAL_PREP_RECIPES.find(s => s.id === pr.id);
        if (seed) {
          return { ...pr, name: seed.name, outputQty: seed.outputQty, outputUnit: seed.outputUnit || 'ml', ingredients: seed.ingredients };
        }
        return pr;
      });
      INITIAL_PREP_RECIPES.forEach(seed => {
        if (!updated.some(pr => pr.id === seed.id)) {
          updated.push(seed);
        }
      });
      return updated;
    } catch {
      return INITIAL_PREP_RECIPES;
    }
  });

  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('bos_products');
    if (!saved) return INITIAL_PRODUCTS;
    try {
      const parsed: Product[] = JSON.parse(saved);
      const updated = parsed.map(p => {
        const seed = INITIAL_PRODUCTS.find(s => s.id === p.id);
        if (seed) {
          return { ...p, recipe: seed.recipe };
        }
        return p;
      });
      INITIAL_PRODUCTS.forEach(seed => {
        if (!updated.some(p => p.id === seed.id)) {
          updated.push(seed);
        }
      });
      return updated;
    } catch {
      return INITIAL_PRODUCTS;
    }
  });

  const [expenses, setExpenses] = useState<Expense[]>(() => {
    const saved = localStorage.getItem('bos_expenses');
    return saved ? JSON.parse(saved) : INITIAL_EXPENSES;
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    const saved = localStorage.getItem('bos_orders');
    return saved ? JSON.parse(saved) : INITIAL_ORDERS;
  });

  const [transfers, setTransfers] = useState<TransferOrder[]>(() => {
    const saved = localStorage.getItem('bos_transfers');
    return saved ? JSON.parse(saved) : INITIAL_TRANSFERS;
  });

  const [attendance, setAttendance] = useState<Attendance[]>(() => {
    const saved = localStorage.getItem('bos_attendance');
    return saved ? JSON.parse(saved) : INITIAL_ATTENDANCE;
  });

  const [shifts, setShifts] = useState<Shift[]>(() => {
    const saved = localStorage.getItem('bos_shifts');
    return saved ? JSON.parse(saved) : INITIAL_SHIFTS;
  });

  const [posSettings, setPOSSettings] = useState<POSSettings>(() => {
    const saved = localStorage.getItem('bos_pos_settings');
    const parsed = saved ? JSON.parse(saved) : {};
    return {
      showProductCost: false,
      showInventoryAlerts: true,
      enableDiscounts: true,
      enableManualPrice: false,
      enableOrderNotes: true,
      enableReceiptPrinting: true,
      enableQRIS: true,
      defaultPaymentMethod: 'CASH',
      receiptHeader: 'Waktunya Jeruk',
      receiptFooter: 'Terima kasih atas kunjungan Anda!',
      showBusinessInfo: true,
      cashierInterfaceMode: 'grid',
      posHistoryRetention: '30',
      businessTimezone: 'Asia/Makassar',
      ...parsed
    };
  });

  // ================= CENTRALIZED GLOBAL WORKING DATE SERVICE ENGINE =================
  const activeBusinessTz = posSettings.businessTimezone || 'Asia/Makassar';
  const [workingDateParts, setWorkingDateParts] = useState<ZonedDateParts>(() => 
    getZonedDateParts(new Date(), activeBusinessTz)
  );

  useEffect(() => {
    const checkWorkingDate = () => {
      const currentTz = posSettings.businessTimezone || 'Asia/Makassar';
      const newParts = getZonedDateParts(new Date(), currentTz);
      setWorkingDateParts(prev => {
        if (!prev || prev.dateStr !== newParts.dateStr || prev.timeShortStr !== newParts.timeShortStr || prev.tzAbbrev !== newParts.tzAbbrev) {
          return newParts;
        }
        return prev;
      });
    };

    checkWorkingDate();
    const intervalId = setInterval(checkWorkingDate, 1000);
    return () => clearInterval(intervalId);
  }, [posSettings.businessTimezone]);

  const workingDate = workingDateParts.dateStr;
  const workingDateFormatted = workingDateParts.formattedLong;
  const workingTimezoneAbbrev = workingDateParts.tzAbbrev;
  const workingDateWithTz = workingDateParts.dateWithTz;

  const formatDateInBusinessTzContext = (
    timestamp?: string | number | Date,
    options?: { includeTime?: boolean; includeTz?: boolean; format?: 'short' | 'long' | 'dateOnly' | 'timeOnly' }
  ) => {
    return formatInBusinessTz(timestamp, posSettings.businessTimezone || 'Asia/Makassar', options);
  };

  const [warehouseSettings, setWarehouseSettings] = useState<WarehouseSettings>(() => {
    const saved = localStorage.getItem('bos_warehouse_settings');
    const parsed = saved ? JSON.parse(saved) : {};
    return {
      dailyTargetSalesCups: 200,
      minStockCoverageDays: 3,
      criticalStockAlertLevelDays: 1,
      ...parsed
    };
  });

  useEffect(() => {
    localStorage.setItem('bos_warehouse_settings', JSON.stringify(warehouseSettings));
  }, [warehouseSettings]);

  // Super Admin States
  const [tenants, setTenants] = useState<TenantCompany[]>(() => {
    const saved = localStorage.getItem('bos_tenants');
    return saved ? JSON.parse(saved) : INITIAL_TENANTS;
  });

  const [subscriptionPlans, setSubscriptionPlans] = useState<SubscriptionPlan[]>(() => {
    const saved = localStorage.getItem('bos_subscription_plans');
    return saved ? JSON.parse(saved) : INITIAL_SUBSCRIPTION_PLANS;
  });

  const [billingInvoices, setBillingInvoices] = useState<BillingInvoice[]>(() => {
    const saved = localStorage.getItem('bos_billing_invoices');
    return saved ? JSON.parse(saved) : INITIAL_BILLING_INVOICES;
  });

  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(() => {
    const saved = localStorage.getItem('bos_support_tickets');
    return saved ? JSON.parse(saved) : INITIAL_SUPPORT_TICKETS;
  });

  const [supportChannels, setSupportChannels] = useState<SupportChannel[]>(() => {
    const saved = localStorage.getItem('bos_support_channels');
    return saved ? JSON.parse(saved) : INITIAL_SUPPORT_CHANNELS;
  });

  const [faqs, setFaqs] = useState<FAQItem[]>(() => {
    const saved = localStorage.getItem('bos_faqs');
    return saved ? JSON.parse(saved) : INITIAL_FAQS;
  });

  const [troubleshootingGuides, setTroubleshootingGuides] = useState<TroubleshootingGuideItem[]>(() => {
    const saved = localStorage.getItem('bos_troubleshooting_guides');
    return saved ? JSON.parse(saved) : INITIAL_TROUBLESHOOTING_GUIDES;
  });

  const [announcements, setAnnouncements] = useState<Announcement[]>(() => {
    const saved = localStorage.getItem('bos_announcements');
    return saved ? JSON.parse(saved) : INITIAL_ANNOUNCEMENTS;
  });

  const [superAdminAuditLogs, setSuperAdminAuditLogs] = useState<SuperAdminAuditLog[]>(() => {
    const saved = localStorage.getItem('bos_superadmin_audit_logs');
    return saved ? JSON.parse(saved) : INITIAL_AUDIT_LOGS;
  });

  const [systemSettings, setSystemSettings] = useState<SystemSettings>(() => {
    const saved = localStorage.getItem('bos_system_settings');
    return saved ? JSON.parse(saved) : INITIAL_SYSTEM_SETTINGS;
  });

  const [whiteLabelConfig, setWhiteLabelConfig] = useState<WhiteLabelConfig>(() => {
    const saved = localStorage.getItem('bos_whitelabel_config');
    return saved ? JSON.parse(saved) : INITIAL_WHITE_LABEL_CONFIG;
  });

  const [securityConfig, setSecurityConfig] = useState<SecurityConfig>(() => {
    const saved = localStorage.getItem('bos_security_config');
    return saved ? JSON.parse(saved) : INITIAL_SECURITY_CONFIG;
  });

  const [superAdminAccounts, setSuperAdminAccounts] = useState<SuperAdminAccount[]>(() => {
    const saved = localStorage.getItem('bos_super_admin_accounts');

    // Migration: accounts stored before the password feature lack `password`.
    // Merge stored data with seed defaults so every account can log in.
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as SuperAdminAccount[];
        return (Array.isArray(parsed) ? parsed : []).map(acc => {
          const seedMatch = INITIAL_SUPER_ADMIN_ACCOUNTS.find(s => s.email.toLowerCase() === (acc.email || '').toLowerCase());
          return {
            ...seedMatch,
            ...acc,
            password: acc.password || seedMatch?.password || ''
          };
        });
      } catch {
        return INITIAL_SUPER_ADMIN_ACCOUNTS;
      }
    }
    return INITIAL_SUPER_ADMIN_ACCOUNTS;
  });

  useEffect(() => { localStorage.setItem('bos_tenants', JSON.stringify(tenants)); }, [tenants]);
  useEffect(() => { localStorage.setItem('bos_subscription_plans', JSON.stringify(subscriptionPlans)); }, [subscriptionPlans]);
  useEffect(() => { localStorage.setItem('bos_billing_invoices', JSON.stringify(billingInvoices)); }, [billingInvoices]);
  useEffect(() => { localStorage.setItem('bos_support_tickets', JSON.stringify(supportTickets)); }, [supportTickets]);
  useEffect(() => { localStorage.setItem('bos_support_channels', JSON.stringify(supportChannels)); }, [supportChannels]);
  useEffect(() => { localStorage.setItem('bos_faqs', JSON.stringify(faqs)); }, [faqs]);
  useEffect(() => { localStorage.setItem('bos_troubleshooting_guides', JSON.stringify(troubleshootingGuides)); }, [troubleshootingGuides]);
  useEffect(() => { localStorage.setItem('bos_announcements', JSON.stringify(announcements)); }, [announcements]);
  useEffect(() => { localStorage.setItem('bos_superadmin_audit_logs', JSON.stringify(superAdminAuditLogs)); }, [superAdminAuditLogs]);
  useEffect(() => { localStorage.setItem('bos_system_settings', JSON.stringify(systemSettings)); }, [systemSettings]);
  useEffect(() => { localStorage.setItem('bos_whitelabel_config', JSON.stringify(whiteLabelConfig)); }, [whiteLabelConfig]);
  useEffect(() => { localStorage.setItem('bos_security_config', JSON.stringify(securityConfig)); }, [securityConfig]);
  useEffect(() => { localStorage.setItem('bos_super_admin_accounts', JSON.stringify(superAdminAccounts)); }, [superAdminAccounts]);

  // Sync state with SQLite backend database
  useEffect(() => {
    fetchInitialDbState().then(data => {
      if (data && data.products && data.products.length > 0) {
        if (data.brands) setBrands(data.brands);
        if (data.branches) setBranches(data.branches);
        if (data.warehouses) setWarehouses(data.warehouses);
        if (data.categories) setCategories(data.categories);
        if (data.users) setUsers(data.users);
        if (data.ingredients) setIngredients(data.ingredients);
        if (data.products) setProducts(data.products);
        if (data.expenses) setExpenses(data.expenses);
        if (data.orders) setOrders(data.orders);
        if (data.transfers) setTransfers(data.transfers);
        if (data.tenants) setTenants(data.tenants);
      }
    });
  }, []);

  // Save new orders and products to SQLite database
  useEffect(() => {
    if (orders && orders.length > 0) {
      const latestOrder = orders[0];
      if (latestOrder) saveOrderToDb(latestOrder);
    }
  }, [orders]);

  useEffect(() => {
    if (products && products.length > 0) {
      const latestProduct = products[products.length - 1];
      if (latestProduct) saveProductToDb(latestProduct);
    }
  }, [products]);



  const [receiptSettings, setReceiptSettings] = useState<ReceiptSettings>(() => {
    const saved = localStorage.getItem('bos_receipt_settings');
    return saved ? JSON.parse(saved) : {
      logo: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=100',
      businessName: 'Waktunya Jeruk Group',
      branchName: 'Cabang Utama Denpasar',
      address: 'Jl. Teuku Umar No. 102, Denpasar, Bali',
      phone: '0812-3456-7890',
      footer: 'Hubungi kami untuk waralaba / kritik & saran.',
      taxInfo: 'Pajak PB1 10% Terhitung',
      qrisInfo: 'Dinamis via Midtrans / QRIS',
      qrisImage: ''
    };
  });

  const [qrOrderingSettingsList, setQrOrderingSettingsList] = useState<CustomerOrderingSettings[]>(() => {
    const saved = localStorage.getItem('bos_qr_ordering_settings_list');
    if (saved) return JSON.parse(saved);
    const defaults: CustomerOrderingSettings[] = [
      { brandId: 'brand-1', branchId: 'all', enableTableNumbers: true },
      { brandId: 'brand-1', branchId: 'branch-1', enableTableNumbers: true },
      { brandId: 'brand-1', branchId: 'branch-2', enableTableNumbers: true },
      { brandId: 'brand-1', branchId: 'branch-3', enableTableNumbers: true }
    ];
    return defaults;
  });

  const [qrViewSettingsList, setQrViewSettingsList] = useState<CustomerViewSettings[]>(() => {
    const saved = localStorage.getItem('bos_qr_view_settings_list');
    if (saved) return JSON.parse(saved);
    const defaults: CustomerViewSettings[] = [
      {
        brandId: 'brand-1',
        branchId: 'all',
        coverImage: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=800&auto=format&fit=crop&q=80',
        logo: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=200&auto=format&fit=crop&q=80',
        banner: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=600&auto=format&fit=crop&q=80',
        welcomeMessage: 'Selamat Datang di Waktunya Jeruk! Minuman segar olahan jeruk & teh berkualitas untuk harimu.',
        themeColor: '#f97316',
        featuredCategories: ['Es Jeruk', 'Lemon Series'],
        promotionalBanners: ['Promo Segar: Beli 2 Gratis 1 Es Teh Original setiap Senin!', 'Diskon 10% pembayaran QRIS!'],
        estimatedPrepTime: '5-10 menit'
      },
      {
        brandId: 'brand-1',
        branchId: 'branch-1',
        coverImage: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=800&auto=format&fit=crop&q=80',
        logo: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=200&auto=format&fit=crop&q=80',
        banner: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=600&auto=format&fit=crop&q=80',
        welcomeMessage: 'Selamat Datang di Waktunya Jeruk Cabang Denpasar!',
        themeColor: '#f97316',
        featuredCategories: ['Es Jeruk', 'Lemon Series'],
        promotionalBanners: ['Promo Denpasar: Beli 2 Es Jeruk Yakult Gratis 1 Es Teh!'],
        estimatedPrepTime: '5-10 menit'
      },
      {
        brandId: 'brand-1',
        branchId: 'branch-2',
        coverImage: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=800&auto=format&fit=crop&q=80',
        logo: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=200&auto=format&fit=crop&q=80',
        banner: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=600&auto=format&fit=crop&q=80',
        welcomeMessage: 'Selamat Datang di Waktunya Jeruk Cabang Kuta!',
        themeColor: '#f97316',
        featuredCategories: ['Es Jeruk', 'Lemon Series'],
        promotionalBanners: ['Kuta Specials: Diskon Sore Hari 15%!'],
        estimatedPrepTime: '5-10 menit'
      },
      {
        brandId: 'brand-1',
        branchId: 'branch-3',
        coverImage: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=800&auto=format&fit=crop&q=80',
        logo: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=200&auto=format&fit=crop&q=80',
        banner: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=600&auto=format&fit=crop&q=80',
        welcomeMessage: 'Selamat Datang di Waktunya Jeruk Cabang Renon!',
        themeColor: '#f97316',
        featuredCategories: ['Es Jeruk', 'Lemon Series'],
        promotionalBanners: ['Renon Specials: Free Upsize setiap Jumat!'],
        estimatedPrepTime: '5-10 menit'
      }
    ];
    return defaults;
  });

  useEffect(() => {
    localStorage.setItem('bos_qr_ordering_settings_list', JSON.stringify(qrOrderingSettingsList));
  }, [qrOrderingSettingsList]);

  useEffect(() => {
    localStorage.setItem('bos_qr_view_settings_list', JSON.stringify(qrViewSettingsList));
  }, [qrViewSettingsList]);

  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('bos_users');
    let parsed: User[] = saved ? JSON.parse(saved) : INITIAL_USERS;
    
    // CRITICAL: Ensure superadmin account is always present even if bos_users was saved previously
    const hasSuperAdmin = parsed.some(u => u.role === 'superadmin' || u.username === 'superadmin');
    if (!hasSuperAdmin) {
      const superAdminSeed = INITIAL_USERS.find(u => u.role === 'superadmin');
      if (superAdminSeed) {
        parsed = [superAdminSeed, ...parsed];
      }
    }
    
    // CRITICAL: Reactivate owner and superadmin accounts if they got set to inactive
    return parsed.map(u => (u.role === 'owner' || u.role === 'superadmin') ? { ...u, status: 'active' } : u);
  });

  useEffect(() => {
    if (ingredients && ingredients.length > 0) {
      const latestIng = ingredients[ingredients.length - 1];
      if (latestIng) saveIngredientToDb(latestIng);
    }
  }, [ingredients]);

  useEffect(() => {
    if (expenses && expenses.length > 0) {
      const latestExp = expenses[0];
      if (latestExp) saveExpenseToDb(latestExp);
    }
  }, [expenses]);

  useEffect(() => {
    if (users && users.length > 0) {
      const latestUser = users[users.length - 1];
      if (latestUser) saveUserToDb(latestUser);
    }
  }, [users]);

  const [materialCategories, setMaterialCategories] = useState<MaterialCategory[]>(() => {
    const saved = localStorage.getItem('bos_material_categories');
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed.map((cat: any) => cat.brandId ? cat : { ...cat, brandId: 'brand-1' });
    }
    const defaultCats = [
      { id: 'mc-1', name: 'Produce', description: 'Buah segar (Jeruk, Lemon)' },
      { id: 'mc-2', name: 'Water', description: 'Air minum & galon' },
      { id: 'mc-3', name: 'Tea', description: 'Daun teh berkualitas' },
      { id: 'mc-4', name: 'Ingredients', description: 'Bahan perasa & pemanis' },
      { id: 'mc-5', name: 'Beverages', description: 'Minuman kemasan' },
      { id: 'mc-6', name: 'Packaging', description: 'Kemasan, gelas & sedotan' },
      { id: 'mc-7', name: 'Toppings', description: 'Topping tambahan' }
    ];
    return defaultCats.map(c => ({ ...c, id: `${c.id}-brand-1`, brandId: 'brand-1' }));
  });

  const [unitsOfMeasurement, setUnitsOfMeasurement] = useState<UnitOfMeasurement[]>(() => {
    const saved = localStorage.getItem('bos_units_of_measurement');
    return saved ? JSON.parse(saved) : [
      { id: 'uom-1', name: 'gram', description: 'Satuan berat gram' },
      { id: 'uom-2', name: 'kg', description: 'Satuan berat kilogram (1000g)' },
      { id: 'uom-3', name: 'ml', description: 'Satuan volume mililiter' },
      { id: 'uom-4', name: 'liter', description: 'Satuan volume liter (1000ml)' },
      { id: 'uom-5', name: 'pcs', description: 'Satuan kuantitas per biji' },
      { id: 'uom-6', name: 'box', description: 'Satuan karton / kardus besar' },
      { id: 'uom-7', name: 'pack', description: 'Satuan kemasan plastik' },
      { id: 'uom-8', name: 'botol', description: 'Satuan botol utuh' }
    ];
  });

  const [inventoryTransactions, setInventoryTransactions] = useState<InventoryTransaction[]>(() => {
    const saved = localStorage.getItem('bos_inventory_transactions');
    if (saved) return JSON.parse(saved);
    
    // Default high-quality seed transactions
    return [
      {
        id: 'tx-seed-1',
        brandId: 'brand-1',
        branchId: 'branch-wh', // Gudang Pusat
        ingredientId: 'ing-jeruk',
        type: 'stock_opname',
        qty: 50000,
        timestamp: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(),
        notes: 'Opname Stok Awal Bulan Jeruk - Gudang Pusat',
        operatorName: 'Agus Wijaya'
      },
      {
        id: 'tx-seed-2',
        brandId: 'brand-1',
        branchId: 'branch-wh', // Gudang Pusat
        ingredientId: 'ing-jeruk',
        type: 'transfer_sent',
        qty: -10000,
        timestamp: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
        notes: 'Transfer Keluar (TRF-20260702-001) ke Cabang Utama Denpasar',
        operatorName: 'Agus Wijaya'
      },
      {
        id: 'tx-seed-3',
        brandId: 'brand-1',
        branchId: 'branch-1', // Cabang Utama Denpasar
        ingredientId: 'ing-jeruk',
        type: 'transfer_received',
        qty: 10000,
        timestamp: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
        notes: 'Transfer Masuk (TRF-20260702-001) dari Gudang Pusat',
        operatorName: 'Budi Santoso'
      },
      {
        id: 'tx-seed-4',
        brandId: 'brand-1',
        branchId: 'branch-1', // Cabang Utama Denpasar
        ingredientId: 'ing-jeruk',
        type: 'stock_out',
        qty: -300,
        timestamp: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
        notes: 'Pengurangan otomatis transaksi POS (2x Es Jeruk Original)',
        operatorName: 'Sistem'
      }
    ];
  });

  // Offline State Engine
  const [isOnline, setIsOnline] = useState<boolean>(() => typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [isForceOffline, setIsForceOfflineState] = useState<boolean>(() => {
    return localStorage.getItem('bos_force_offline') === 'true';
  });
  const [offlineQueue, setOfflineQueue] = useState<OfflineQueueItem[]>(() => {
    const saved = localStorage.getItem('bos_offline_queue');
    return saved ? JSON.parse(saved) : [];
  });
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(() => {
    return localStorage.getItem('bos_last_sync_time') || null;
  });

  const setIsForceOffline = (val: boolean) => {
    setIsForceOfflineState(val);
    localStorage.setItem('bos_force_offline', val ? 'true' : 'false');
  };

  const isOffline = !isOnline || isForceOffline;

  // Window network event listeners
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Sync offlineQueue to localStorage
  useEffect(() => {
    localStorage.setItem('bos_offline_queue', JSON.stringify(offlineQueue));
  }, [offlineQueue]);

  // Push items to offline queue
  const enqueueOfflineItem = (type: OfflineQueueItem['type'], details: string, entityId: string) => {
    const newItem: OfflineQueueItem = {
      id: `off-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type,
      timestamp: new Date().toISOString(),
      details,
      entityId,
      status: 'pending'
    };
    setOfflineQueue(prev => [newItem, ...prev]);
  };

  // Sync offline data engine
  const syncOfflineData = () => {
    const pendingItems = offlineQueue.filter(i => i.status === 'pending');
    if (pendingItems.length === 0) {
      return { success: true, syncedCount: 0 };
    }

    const now = new Date().toISOString();
    setOfflineQueue(prev => prev.map(item => ({ ...item, status: 'synced' as const })));
    setOrders(prev => prev.map(o => o.isOffline ? { ...o, isOffline: false, syncStatus: 'synced' as const } : o));
    setAttendance(prev => prev.map(a => a.isOffline ? { ...a, isOffline: false, syncStatus: 'synced' as const } : a));
    setShifts(prev => prev.map(s => s.isOffline ? { ...s, isOffline: false, syncStatus: 'synced' as const } : s));
    setExpenses(prev => prev.map(e => e.isOffline ? { ...e, isOffline: false, syncStatus: 'synced' as const } : e));

    setLastSyncTime(now);
    localStorage.setItem('bos_last_sync_time', now);

    return { success: true, syncedCount: pendingItems.length };
  };

  const clearOfflineQueue = () => {
    setOfflineQueue([]);
    localStorage.removeItem('bos_offline_queue');
  };

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('bos_inventory_transactions', JSON.stringify(inventoryTransactions));
  }, [inventoryTransactions]);

  useEffect(() => {
    localStorage.setItem('bos_current_user', currentUser ? JSON.stringify(currentUser) : '');
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      const latestUser = users.find(u => u.id === currentUser.id);
      if (latestUser) {
        if (
          latestUser.brandId !== currentUser.brandId ||
          latestUser.branchId !== currentUser.branchId ||
          latestUser.branchIds?.join(',') !== currentUser.branchIds?.join(',') ||
          latestUser.name !== currentUser.name ||
          latestUser.avatar !== currentUser.avatar ||
          latestUser.status !== currentUser.status ||
          latestUser.isClockedIn !== currentUser.isClockedIn ||
          latestUser.currentShiftId !== currentUser.currentShiftId
        ) {
          setCurrentUser(latestUser);
        }
      }
    }
  }, [users, currentUser]);

  useEffect(() => {
    localStorage.setItem('bos_brands', JSON.stringify(brands));
  }, [brands]);

  useEffect(() => {
    localStorage.setItem('bos_branches', JSON.stringify(branches));
  }, [branches]);

  useEffect(() => {
    localStorage.setItem('bos_warehouses', JSON.stringify(warehouses));
  }, [warehouses]);

  useEffect(() => {
    localStorage.setItem('bos_categories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem('bos_purchases', JSON.stringify(purchases));
  }, [purchases]);

  useEffect(() => {
    localStorage.setItem('bos_salary_rules', JSON.stringify(salaryRules));
  }, [salaryRules]);

  useEffect(() => {
    localStorage.setItem('bos_payroll_slips', JSON.stringify(payrollSlips));
  }, [payrollSlips]);

  useEffect(() => {
    localStorage.setItem('bos_variant_groups', JSON.stringify(variantGroups));
  }, [variantGroups]);

  useEffect(() => {
    localStorage.setItem('bos_ingredients', JSON.stringify(ingredients));
  }, [ingredients]);

  useEffect(() => {
    localStorage.setItem('bos_prep_recipes', JSON.stringify(prepRecipes));
  }, [prepRecipes]);

  // Recalculate product costs automatically when ingredients or prepRecipes change
  useEffect(() => {
    setProducts(prevProducts => {
      let isChanged = false;
      const updated = prevProducts.map(p => {
        const calculatedCost = calculateProductHPP(p, ingredients, prepRecipes);
        if (Math.abs(calculatedCost - p.cost) > 0.01) {
          isChanged = true;
          return { ...p, cost: calculatedCost };
        }
        return p;
      });
      return isChanged ? updated : prevProducts;
    });
  }, [ingredients, prepRecipes]);

  useEffect(() => {
    localStorage.setItem('bos_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('bos_expenses', JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem('bos_orders', JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem('bos_transfers', JSON.stringify(transfers));
  }, [transfers]);

  useEffect(() => {
    localStorage.setItem('bos_attendance', JSON.stringify(attendance));
  }, [attendance]);

  useEffect(() => {
    localStorage.setItem('bos_shifts', JSON.stringify(shifts));
  }, [shifts]);

  useEffect(() => {
    localStorage.setItem('bos_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem('bos_pos_settings', JSON.stringify(posSettings));
  }, [posSettings]);

  useEffect(() => {
    localStorage.setItem('bos_receipt_settings', JSON.stringify(receiptSettings));
  }, [receiptSettings]);

  useEffect(() => {
    localStorage.setItem('bos_material_categories', JSON.stringify(materialCategories));
  }, [materialCategories]);

  useEffect(() => {
    localStorage.setItem('bos_units_of_measurement', JSON.stringify(unitsOfMeasurement));
  }, [unitsOfMeasurement]);

  useEffect(() => {
    localStorage.setItem('bos_tenants', JSON.stringify(tenants));
  }, [tenants]);

  useEffect(() => {
    localStorage.setItem('bos_subscription_plans', JSON.stringify(subscriptionPlans));
  }, [subscriptionPlans]);

  useEffect(() => {
    localStorage.setItem('bos_billing_invoices', JSON.stringify(billingInvoices));
  }, [billingInvoices]);

  useEffect(() => {
    localStorage.setItem('bos_support_tickets', JSON.stringify(supportTickets));
  }, [supportTickets]);

  useEffect(() => {
    localStorage.setItem('bos_announcements', JSON.stringify(announcements));
  }, [announcements]);

  useEffect(() => {
    localStorage.setItem('bos_superadmin_audit_logs', JSON.stringify(superAdminAuditLogs));
  }, [superAdminAuditLogs]);

  useEffect(() => {
    localStorage.setItem('bos_system_settings', JSON.stringify(systemSettings));
  }, [systemSettings]);

  useEffect(() => {
    localStorage.setItem('bos_whitelabel_config', JSON.stringify(whiteLabelConfig));
  }, [whiteLabelConfig]);

  useEffect(() => {
    localStorage.setItem('bos_security_config', JSON.stringify(securityConfig));
  }, [securityConfig]);

  // Actions
  const logInventoryTransaction = (txData: Omit<InventoryTransaction, 'id' | 'timestamp'>) => {
    const newTx: InventoryTransaction = {
      ...txData,
      id: `tx-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: new Date().toISOString()
    };
    setInventoryTransactions(prev => [newTx, ...prev]);
  };

  // Backend Shift Validator (Super Admin, Owner & Manager exempt, others require active open shift)
  const hasActiveShift = (user: User | null): boolean => {
    if (!user) return false;
    if (user.role === 'superadmin' || user.role === 'owner' || user.role === 'manager') return true;
    if (!user.isClockedIn || !user.currentShiftId) return false;
    return shifts.some(s => s.id === user.currentShiftId && s.status === 'open' && s.userId === user.id);
  };

  const login = (usernameOrEmail: string, passwordInput: string) => {
    const normalizedInput = usernameOrEmail.trim().toLowerCase();

    // Priority: Super Admin accounts (RBAC) authenticate before users list
    const saAccount = superAdminAccounts.find(a =>
      a.email.toLowerCase() === normalizedInput ||
      (a.username && a.username.toLowerCase() === normalizedInput)
    );

    if (saAccount) {
      if (saAccount.status === 'suspended') {
        return { success: false, error: 'Akun Super Admin ditangguhkan' };
      }
      if (saAccount.password !== passwordInput) {
        return { success: false, error: 'Password yang Anda masukkan salah' };
      }

      // Update lastLoginAt on the account
      setSuperAdminAccounts(prev => prev.map(a =>
        a.id === saAccount.id
          ? { ...a, lastLoginAt: new Date().toISOString() }
          : a
      ));

      // Derive a User object for the session
      const saUser: User = {
        id: saAccount.id,
        username: saAccount.username || saAccount.email,
        email: saAccount.email,
        password: saAccount.password,
        name: saAccount.name,
        role: 'superadmin',
        brandId: 'all',
        branchId: 'all',
        avatar: saAccount.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
        isClockedIn: false,
        status: 'active'
      };
      setCurrentUser(saUser);
      return { success: true, requireAttendance: false };
    }

    let user = users.find(u => u.username.toLowerCase() === normalizedInput || u.email.toLowerCase() === normalizedInput);

    // Safety Fallback: guarantee superadmin account lookup
    if (!user && (normalizedInput === 'superadmin' || normalizedInput === 'admin@bosplatform.com')) {
      user = INITIAL_USERS.find(u => u.role === 'superadmin') || {
        id: 'user-superadmin',
        username: 'superadmin',
        email: 'admin@bosplatform.com',
        password: 'superadmin',
        name: 'Super Admin Platform',
        role: 'superadmin',
        brandId: 'all',
        branchId: 'all',
        avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100&auto=format&fit=crop&q=80',
        isClockedIn: false,
        status: 'active'
      };
      setUsers(prev => [user!, ...prev.filter(u => u.id !== user!.id)]);
    }

    if (!user) {
      return { success: false, error: 'Username atau Email tidak ditemukan' };
    }

    if (user.status === 'inactive' && user.role !== 'owner' && user.role !== 'superadmin') {
      return { success: false, error: 'Akun Anda dinonaktifkan' };
    }

    // Verify Password (all default seeded accounts have their passwords matching their usernames)
    const storedPass = user.password || user.username;
    if (storedPass !== passwordInput) {
      return { success: false, error: 'Password yang Anda masukkan salah' };
    }

    // Super Admin, Owner & Manager don't need clock-in shift
    if (user.role === 'superadmin' || user.role === 'owner' || user.role === 'manager') {
      setCurrentUser(user);
      return { success: true, requireAttendance: false };
    }

    // Cashier, Warehouse, and Operational staff: Check if an active open shift exists
    const activeShift = shifts.find(s => s.userId === user.id && s.status === 'open');
    if (activeShift) {
      const updatedUser = {
        ...user,
        isClockedIn: true,
        currentShiftId: activeShift.id
      };
      setCurrentUser(updatedUser);
      setUsers(prev => prev.map(u => u.id === user.id ? updatedUser : u));
      return { success: true, requireAttendance: false };
    } else {
      const updatedUser = {
        ...user,
        isClockedIn: false,
        currentShiftId: undefined
      };
      setCurrentUser(updatedUser);
      setUsers(prev => prev.map(u => u.id === user.id ? updatedUser : u));
      return { success: true, requireAttendance: true };
    }
  };

  const logout = () => {
    setCurrentUser(null);
  };

  // Super Admin Methods
  const addSuperAdminAuditLog = (action: string, target: string, details: string, severity: SuperAdminAuditLog['severity'] = 'info') => {
    const newLog: SuperAdminAuditLog = {
      id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      adminName: currentUser?.name || 'Super Admin Platform',
      adminEmail: currentUser?.email || 'admin@bosplatform.com',
      action,
      target,
      ipAddress: '180.252.88.12',
      details,
      severity
    };
    setSuperAdminAuditLogs(prev => [newLog, ...prev]);
  };

  // Super Admin Management Actions (RBAC)
  const addSuperAdminAccount = (accountData: Omit<SuperAdminAccount, 'id' | 'createdAt'>) => {
    const newAcc: SuperAdminAccount = {
      ...accountData,
      id: `sa-${Date.now()}`,
      createdAt: new Date().toISOString()
    };
    setSuperAdminAccounts(prev => [...prev, newAcc]);
    addSuperAdminAuditLog(
      'SUPER_ADMIN_CREATED',
      `Admin: ${newAcc.name} (${newAcc.email})`,
      `Membuat akun Super Admin baru '${newAcc.name}' dengan peran '${newAcc.roleTitle}' dan hak akses: ${newAcc.permissions.join(', ')}`,
      'info'
    );
  };

  const updateSuperAdminAccount = (id: string, updates: Partial<SuperAdminAccount>) => {
    setSuperAdminAccounts(prev => prev.map(acc => {
      if (acc.id === id) {
        return { ...acc, ...updates };
      }
      return acc;
    }));
    addSuperAdminAuditLog(
      'SUPER_ADMIN_UPDATED',
      `Admin ID: ${id}`,
      `Memperbarui data & hak akses akun Super Admin ID ${id}`,
      'info'
    );
  };

  const deleteSuperAdminAccount = (id: string) => {
    const target = superAdminAccounts.find(a => a.id === id);
    if (target?.isPrimarySuperAdmin) {
      addSuperAdminAuditLog(
        'SUPER_ADMIN_DELETE_BLOCKED',
        `Admin: ${target.name}`,
        `Upaya menghapus Primary Super Admin diblokir oleh sistem keamanan platform.`,
        'danger'
      );
      return;
    }
    setSuperAdminAccounts(prev => prev.filter(acc => acc.id !== id));
    addSuperAdminAuditLog(
      'SUPER_ADMIN_DELETED',
      `Admin ID: ${id}`,
      `Menghapus akun Super Admin ${target?.name || id} dari platform SaaS.`,
      'warning'
    );
  };

  // Secure Administrative Tools (No Data Access / Customer Privacy Safe)
  const resetTenantOwnerPassword = (tenantId: string) => {
    const tenant = tenants.find(t => t.id === tenantId);
    if (!tenant) return { success: false, message: 'Tenant tidak ditemukan' };

    const tempPassword = `BOS-${Math.floor(100000 + Math.random() * 900000)}`;
    
    // Update matching owner user if found
    const ownerUser = users.find(u => u.role === 'owner' && u.email.toLowerCase() === tenant.ownerEmail.toLowerCase());
    if (ownerUser) {
      setUsers(prev => prev.map(u => u.id === ownerUser.id ? { ...u, password: tempPassword } : u));
    }

    addSuperAdminAuditLog(
      'OWNER_PASSWORD_RESET',
      `Tenant: ${tenant.name} (${tenant.ownerEmail})`,
      `Mengirim instruksi reset password dan sandi sementara aman (${tempPassword}) ke email personal owner: ${tenant.ownerEmail}`,
      'warning'
    );

    return {
      success: true,
      tempPassword,
      message: `Instruksi reset password dan kata sandi sementara (${tempPassword}) berhasil dikirim ke email owner ${tenant.ownerEmail}.`
    };
  };

  const sendTenantNotification = (tenantId: string, title: string, content: string, bannerType: 'info' | 'warning' | 'billing' | 'promotion' = 'info') => {
    const tenant = tenants.find(t => t.id === tenantId);
    const newAnn: Announcement = {
      id: `ann-direct-${Date.now()}`,
      title,
      content,
      targetAudience: 'individual_tenant',
      targetTenantId: tenantId,
      bannerType,
      status: 'published',
      publishedAt: new Date().toISOString(),
      createdByName: currentUser?.name || 'Super Admin Platform',
      priority: bannerType === 'warning' ? 'high' : 'medium',
      deliveryChannel: 'both'
    };

    setAnnouncements(prev => [newAnn, ...prev]);

    addSuperAdminAuditLog(
      'TENANT_NOTIFICATION_SENT',
      `Tenant: ${tenant?.name || tenantId}`,
      `Mengirim pesan administratif langsung: "${title}" ke dasbor & email owner ${tenant?.ownerEmail || tenantId}`,
      'info'
    );
  };

  const retryFailedBroadcastDeliveries = (announcementId: string) => {
    let retriedCount = 0;
    let newlyDelivered = 0;

    setAnnouncements(prev => prev.map(ann => {
      if (ann.id !== announcementId) return ann;

      const updatedDeliveries = ann.deliveries?.map(d => {
        if (d.status === 'failed') {
          retriedCount++;
          newlyDelivered++;
          return {
            ...d,
            status: 'delivered' as const,
            sentAt: new Date().toISOString(),
            failureReason: undefined,
            retryCount: (d.retryCount || 0) + 1
          };
        }
        return d;
      }) || [];

      const currentSummary = ann.deliverySummary || {
        totalRecipients: updatedDeliveries.length || 10,
        deliveredCount: 0,
        failedCount: 0,
        openRatePercent: 0,
        clickRatePercent: 0
      };

      const newDelivered = currentSummary.deliveredCount + newlyDelivered;
      const newFailed = Math.max(0, currentSummary.failedCount - newlyDelivered);

      const historyItem = {
        id: `hist-retry-${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: 'RETRY_FAILED_EMAILS',
        status: 'retried' as const,
        details: `Berhasil mengulang pengiriman ke ${retriedCount} penerima yang sebelumnya gagal.`,
        actorName: currentUser?.name || 'Super Admin'
      };

      return {
        ...ann,
        deliveries: updatedDeliveries,
        deliverySummary: {
          ...currentSummary,
          deliveredCount: newDelivered,
          failedCount: newFailed
        },
        deliveryHistory: [...(ann.deliveryHistory || []), historyItem]
      };
    }));

    addSuperAdminAuditLog(
      'BROADCAST_RETRY_EXECUTED',
      `Announcement ID: ${announcementId}`,
      `Mengeksekusi ulang pengiriman email broadcast gagal (${retriedCount} penerima diproses ulang).`,
      'info'
    );

    return { retriedCount, newlyDelivered };
  };

  const getTenantSummaryData = (tenantId: string): TenantSummaryData | null => {
    const tenant = tenants.find(t => t.id === tenantId);
    if (!tenant) return null;

    const ownerUser = users.find(u => u.role === 'owner' && (u.email.toLowerCase() === tenant.ownerEmail.toLowerCase() || u.username === tenant.subdomain.split('.')[0]));
    const tenantLogs = superAdminAuditLogs.filter(l => l.tenantId === tenantId || l.target.includes(tenant.name));
    const tenantInvoices = billingInvoices.filter(i => i.tenantId === tenantId);
    const tenantTickets = supportTickets.filter(t => t.tenantId === tenantId);

    return {
      tenant,
      ownerUser,
      totalUsers: tenant.activeUsersCount || 1,
      totalBranches: tenant.branchCount || 1,
      totalProducts: 48,
      totalOrders: tenant.monthlyTransactions || 1200,
      totalRevenue: (tenant.monthlyTransactions || 1200) * 28000,
      recentAuditLogs: tenantLogs.slice(0, 10),
      recentInvoices: tenantInvoices,
      recentTickets: tenantTickets
    };
  };

  const addTenant = (tenantData: Omit<TenantCompany, 'id' | 'createdAt' | 'expiredAt' | 'storageUsedGb' | 'activeUsersCount' | 'brandCount' | 'branchCount' | 'warehouseCount' | 'monthlyTransactions'>) => {
    const plan = subscriptionPlans.find(p => p.id === tenantData.planId) || subscriptionPlans[0];
    const newTenant: TenantCompany = {
      ...tenantData,
      id: `comp-${Date.now()}`,
      planName: plan.name,
      createdAt: new Date().toISOString(),
      expiredAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      storageUsedGb: 0.1,
      activeUsersCount: 1,
      brandCount: 1,
      branchCount: 1,
      warehouseCount: 0,
      monthlyTransactions: 0
    };

    setTenants(prev => [newTenant, ...prev]);

    // Automatically provision Tenant Owner account for personal or business email
    const existingOwner = users.find(u => u.email.toLowerCase() === tenantData.ownerEmail.toLowerCase());
    if (!existingOwner) {
      const newOwnerUser: User = {
        id: `user-owner-${Date.now()}`,
        username: tenantData.subdomain.split('.')[0] || `owner${Date.now()}`,
        email: tenantData.ownerEmail,
        password: 'password123',
        name: tenantData.ownerName,
        role: 'owner',
        brandId: 'all',
        branchId: 'all',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
        isClockedIn: false,
        status: 'active'
      };
      setUsers(prev => [...prev, newOwnerUser]);
    }

    addSuperAdminAuditLog(
      'TENANT_CREATED',
      `Tenant: ${newTenant.name}`,
      `Mendaftarkan akun bisnis tenant baru '${newTenant.name}' (${newTenant.subdomain}). Email personal owner '${newTenant.ownerEmail}' otomatis dikonfigurasi sebagai Tenant Owner.`,
      'info'
    );

    return newTenant;
  };

  const updateTenantStatus = (tenantId: string, status: TenantCompany['status']) => {
    setTenants(prev => prev.map(t => t.id === tenantId ? { ...t, status } : t));
    const target = tenants.find(t => t.id === tenantId)?.name || tenantId;
    addSuperAdminAuditLog('TENANT_STATUS_UPDATED', `Tenant: ${target}`, `Mengubah status tenant ${target} menjadi ${status.toUpperCase()}`, status === 'suspended' ? 'warning' : 'info');
  };

  const updateTenantPlan = (tenantId: string, planId: string) => {
    const plan = subscriptionPlans.find(p => p.id === planId);
    if (!plan) return;
    setTenants(prev => prev.map(t => t.id === tenantId ? { ...t, planId, planName: plan.name } : t));
    const target = tenants.find(t => t.id === tenantId)?.name || tenantId;
    addSuperAdminAuditLog('TENANT_PLAN_UPGRADED', `Tenant: ${target}`, `Mengubah paket langganan tenant ${target} ke ${plan.name}`, 'info');
  };

  const deleteTenant = (tenantId: string) => {
    const target = tenants.find(t => t.id === tenantId)?.name || tenantId;
    setTenants(prev => prev.filter(t => t.id !== tenantId));
    addSuperAdminAuditLog('TENANT_DELETED', `Tenant: ${target}`, `Menghapus perusahaan tenant ${target} dari platform SaaS`, 'danger');
    return { success: true };
  };

  const addSubscriptionPlan = (planData: Omit<SubscriptionPlan, 'id'>) => {
    const newPlan: SubscriptionPlan = {
      ...planData,
      id: `plan-${Date.now()}`
    };
    setSubscriptionPlans(prev => [...prev, newPlan]);
    addSuperAdminAuditLog('PLAN_CREATED', `Plan: ${newPlan.name}`, `Membuat paket langganan SaaS baru: ${newPlan.name}`, 'info');
  };

  const updateSubscriptionPlan = (planId: string, planData: Partial<SubscriptionPlan>) => {
    setSubscriptionPlans(prev => prev.map(p => p.id === planId ? { ...p, ...planData } : p));
    const target = subscriptionPlans.find(p => p.id === planId)?.name || planId;
    addSuperAdminAuditLog('PLAN_UPDATED', `Plan: ${target}`, `Memperbarui konfigurasi & limit paket ${target}`, 'info');
  };

  const deleteSubscriptionPlan = (planId: string) => {
    const assignedTenants = tenants.filter(t => t.planId === planId);
    if (assignedTenants.length > 0) {
      const tenantNames = assignedTenants.map(t => t.name).slice(0, 3).join(', ');
      const extraCount = assignedTenants.length > 3 ? ` dan ${assignedTenants.length - 3} lainnya` : '';
      return { 
        success: false, 
        error: `Paket langganan ini tidak dapat dihapus karena masih digunakan oleh ${assignedTenants.length} perusahaan tenant (${tenantNames}${extraCount}). Pindahkan tenant tersebut ke paket lain terlebih dahulu.` 
      };
    }
    const target = subscriptionPlans.find(p => p.id === planId)?.name || planId;
    setSubscriptionPlans(prev => prev.filter(p => p.id !== planId));
    addSuperAdminAuditLog('PLAN_DELETED', `Plan: ${target}`, `Menghapus paket langganan ${target}`, 'danger');
    return { success: true };
  };

  const reorderSubscriptionPlans = (newPlans: SubscriptionPlan[]) => {
    setSubscriptionPlans(newPlans);
    addSuperAdminAuditLog('PLANS_REORDERED', 'Plans List', 'Memperbarui urutan posisi paket langganan SaaS', 'info');
  };

  const duplicateSubscriptionPlan = (planId: string) => {
    const existing = subscriptionPlans.find(p => p.id === planId);
    if (!existing) return undefined;
    const duplicated: SubscriptionPlan = {
      ...existing,
      id: `plan-${Date.now()}`,
      name: `${existing.name} (Copy)`,
      status: 'active',
      isPopular: false,
      badge: undefined,
      limits: { ...existing.limits }
    };
    setSubscriptionPlans(prev => [...prev, duplicated]);
    addSuperAdminAuditLog('PLAN_DUPLICATED', `Plan: ${duplicated.name}`, `Menduplikasi paket ${existing.name} menjadi ${duplicated.name}`, 'info');
    return duplicated;
  };

  const bulkMigrateTenantsPlan = (fromPlanId: string, toPlanId: string) => {
    const targetPlan = subscriptionPlans.find(p => p.id === toPlanId);
    if (!targetPlan) return { success: false, count: 0, error: 'Paket tujuan tidak ditemukan.' };
    
    let count = 0;
    setTenants(prev => prev.map(t => {
      if (t.planId === fromPlanId) {
        count++;
        return { ...t, planId: toPlanId, planName: targetPlan.name };
      }
      return t;
    }));

    addSuperAdminAuditLog('TENANTS_BULK_MIGRATED', `From: ${fromPlanId} To: ${toPlanId}`, `Memindahkan ${count} perusahaan tenant dari paket ID ${fromPlanId} ke ${targetPlan.name}`, 'info');
    return { success: true, count };
  };

  const addAnnouncement = (data: Partial<Announcement> & { title: string; content: string }) => {
    const newAnn: Announcement = {
      id: `ann-${Date.now()}`,
      title: data.title,
      subtitle: data.subtitle || '',
      content: data.content,
      targetAudience: data.targetAudience || 'all',
      targetRoles: data.targetRoles || ['superadmin', 'owner', 'manager'],
      targetTenantId: data.targetTenantId,
      targetTenantIds: data.targetTenantIds || [],
      targetPlans: data.targetPlans || [],
      bannerType: data.bannerType || 'feature_update',
      status: data.status || 'published',
      publishedAt: data.publishedAt || new Date().toISOString(),
      scheduledAt: data.scheduledAt,
      expiresAt: data.expiresAt,
      priority: data.priority || 'medium',
      isSticky: !!data.isSticky,
      requireAcknowledgment: !!data.requireAcknowledgment,
      customColor: data.customColor,
      imageUrl: data.imageUrl,
      videoUrl: data.videoUrl,
      actionUrl: data.actionUrl,
      actionText: data.actionText,
      releaseNotes: data.releaseNotes || [],
      createdByName: currentUser?.name || 'Super Admin Platform',
      readCount: 0,
      acknowledgmentCount: 0,
      readLogs: [],
      updatedAt: new Date().toISOString()
    };
    setAnnouncements(prev => [newAnn, ...prev]);
    addSuperAdminAuditLog('ANNOUNCEMENT_CREATED', `Broadcast: ${newAnn.title}`, `Membuat pengumuman broadcast (${newAnn.status})`, 'info');
    return newAnn;
  };

  const updateAnnouncement = (id: string, data: Partial<Announcement>) => {
    setAnnouncements(prev => prev.map(a => a.id === id ? { ...a, ...data, updatedAt: new Date().toISOString() } : a));
    addSuperAdminAuditLog('ANNOUNCEMENT_UPDATED', `Announcement ID: ${id}`, `Memperbarui pengumuman ID ${id}`, 'info');
  };

  const deleteAnnouncement = (id: string) => {
    setAnnouncements(prev => prev.filter(a => a.id !== id));
    addSuperAdminAuditLog('ANNOUNCEMENT_DELETED', `Announcement ID: ${id}`, `Menghapus pengumuman ID ${id}`, 'warning');
  };

  const duplicateAnnouncement = (id: string) => {
    const target = announcements.find(a => a.id === id);
    if (!target) return undefined;
    const dup: Announcement = {
      ...target,
      id: `ann-${Date.now()}`,
      title: `${target.title} (Salinan)`,
      status: 'draft',
      publishedAt: new Date().toISOString(),
      readCount: 0,
      acknowledgmentCount: 0,
      readLogs: [],
      updatedAt: new Date().toISOString()
    };
    setAnnouncements(prev => [dup, ...prev]);
    addSuperAdminAuditLog('ANNOUNCEMENT_DUPLICATED', `Broadcast: ${dup.title}`, `Menduplikasi pengumuman ${target.title}`, 'info');
    return dup;
  };

  const publishAnnouncement = (id: string) => {
    const now = new Date().toISOString();
    setAnnouncements(prev => prev.map(a => a.id === id ? { ...a, status: 'published', publishedAt: now, updatedAt: now } : a));
    addSuperAdminAuditLog('ANNOUNCEMENT_PUBLISHED', `Announcement ID: ${id}`, `Mempublikasikan pengumuman ID ${id}`, 'info');
  };

  const archiveAnnouncement = (id: string) => {
    setAnnouncements(prev => prev.map(a => a.id === id ? { ...a, status: 'archived', updatedAt: new Date().toISOString() } : a));
    addSuperAdminAuditLog('ANNOUNCEMENT_ARCHIVED', `Announcement ID: ${id}`, `Mengarsip pengumuman ID ${id}`, 'info');
  };

  const acknowledgeAnnouncement = (announcementId: string, user: { id: string; name: string; tenantId?: string; tenantName?: string; role?: string }, acknowledged: boolean = false) => {
    setAnnouncements(prev => prev.map(a => {
      if (a.id === announcementId) {
        const existingLogs = a.readLogs || [];
        const existingIdx = existingLogs.findIndex(l => l.userId === user.id);
        const now = new Date().toISOString();

        let updatedLogs = [...existingLogs];
        let newAckCount = a.acknowledgmentCount || 0;
        let newReadCount = a.readCount || 0;

        if (existingIdx > -1) {
          const prevLog = updatedLogs[existingIdx];
          const wasAcked = prevLog.acknowledged;
          updatedLogs[existingIdx] = {
            ...prevLog,
            readAt: prevLog.readAt || now,
            acknowledged: acknowledged || prevLog.acknowledged,
            acknowledgedAt: acknowledged && !wasAcked ? now : prevLog.acknowledgedAt
          };
          if (acknowledged && !wasAcked) {
            newAckCount += 1;
          }
        } else {
          updatedLogs.push({
            userId: user.id,
            userName: user.name,
            tenantId: user.tenantId,
            tenantName: user.tenantName,
            role: user.role,
            readAt: now,
            acknowledged: !!acknowledged,
            acknowledgedAt: acknowledged ? now : undefined
          });
          newReadCount += 1;
          if (acknowledged) newAckCount += 1;
        }

        return {
          ...a,
          readCount: newReadCount,
          acknowledgmentCount: newAckCount,
          readLogs: updatedLogs
        };
      }
      return a;
    }));
  };

  const createSupportTicket = (ticketData: Omit<SupportTicket, 'id' | 'ticketNumber' | 'createdAt' | 'updatedAt' | 'messages' | 'history'> & { initialMessage: string; attachments?: any[] }) => {
    const timestamp = new Date().toISOString();
    const ticketId = `tick-${Date.now()}`;
    const ticketNumber = `TICK-${Math.floor(1000 + Math.random() * 9000)}`;

    const initialMsgObj = {
      id: `msg-${Date.now()}`,
      sender: (currentUser?.role === 'superadmin' ? 'superadmin' : 'tenant') as any,
      senderName: ticketData.requesterName || currentUser?.name || 'User',
      senderRole: ticketData.requesterRole || currentUser?.role || 'User',
      senderAvatar: currentUser?.avatar,
      text: ticketData.initialMessage,
      timestamp,
      attachments: ticketData.attachments || []
    };

    const initialHistory = {
      id: `hist-${Date.now()}`,
      timestamp,
      actorName: currentUser?.name || ticketData.requesterName || 'Pelanggan',
      action: 'TIKET_DIBUAT',
      details: `Tiket #${ticketNumber} berhasil dibuat dengan prioritas ${ticketData.priority.toUpperCase()}`
    };

    const newTicket: SupportTicket = {
      ...ticketData,
      id: ticketId,
      ticketNumber,
      status: ticketData.status || 'open',
      createdAt: timestamp,
      updatedAt: timestamp,
      messages: [initialMsgObj],
      history: [initialHistory]
    };

    setSupportTickets(prev => [newTicket, ...prev]);
    addSuperAdminAuditLog('TICKET_CREATED', `Ticket #${ticketNumber}`, `Membuka tiket baru: ${ticketData.subject} (${ticketData.tenantName})`, 'info');
    return newTicket;
  };

  const replySupportTicket = (ticketId: string, text: string, isInternalNote?: boolean, attachments?: any[]) => {
    const timestamp = new Date().toISOString();
    const isSuperAdmin = currentUser?.role === 'superadmin';
    const senderType = isSuperAdmin ? 'superadmin' : 'tenant';

    const newMsg = {
      id: `msg-${Date.now()}`,
      sender: senderType as any,
      senderName: currentUser?.name || (isSuperAdmin ? 'Super Admin Tech Support' : 'Tenant User'),
      senderRole: isSuperAdmin ? 'Super Admin Support' : (currentUser?.role || 'User'),
      senderAvatar: currentUser?.avatar,
      text,
      timestamp,
      isInternalNote: !!isInternalNote,
      attachments: attachments || []
    };

    const newHistoryItem = {
      id: `hist-${Date.now()}`,
      timestamp,
      actorName: currentUser?.name || 'User',
      action: isInternalNote ? 'CATATAN_INTERNAL_DITAMBAHKAN' : 'BALASAN_DIKIRIM',
      details: isInternalNote ? 'Menambahkan catatan internal staf' : `Mengirim balasan ${senderType === 'superadmin' ? 'ke tenant' : 'ke support desk'}`
    };

    setSupportTickets(prev => prev.map(t => {
      if (t.id === ticketId) {
        return {
          ...t,
          status: isSuperAdmin && !isInternalNote && t.status === 'open' ? 'in_progress' : t.status,
          updatedAt: timestamp,
          messages: [...t.messages, newMsg],
          history: [...(t.history || []), newHistoryItem]
        };
      }
      return t;
    }));

    addSuperAdminAuditLog(
      isInternalNote ? 'TICKET_NOTE_ADDED' : 'TICKET_REPLIED', 
      `Ticket ID: ${ticketId}`, 
      isInternalNote ? `Menambahkan catatan internal pada tiket #${ticketId}` : `Mengirim balasan ke tiket support #${ticketId}`, 
      'info'
    );
  };

  const updateTicketStatus = (ticketId: string, status: SupportTicket['status']) => {
    const timestamp = new Date().toISOString();
    const historyItem = {
      id: `hist-${Date.now()}`,
      timestamp,
      actorName: currentUser?.name || 'Super Admin',
      action: 'STATUS_UPDATED',
      details: `Mengubah status tiket menjadi ${status.toUpperCase()}`
    };

    setSupportTickets(prev => prev.map(t => {
      if (t.id === ticketId) {
        return {
          ...t,
          status,
          updatedAt: timestamp,
          history: [...(t.history || []), historyItem]
        };
      }
      return t;
    }));
    addSuperAdminAuditLog('TICKET_STATUS_UPDATED', `Ticket ID: ${ticketId}`, `Mengubah status tiket #${ticketId} menjadi ${status.toUpperCase()}`, 'info');
  };

  const updateTicketPriority = (ticketId: string, priority: SupportTicket['priority']) => {
    const timestamp = new Date().toISOString();
    const historyItem = {
      id: `hist-${Date.now()}`,
      timestamp,
      actorName: currentUser?.name || 'Super Admin',
      action: 'PRIORITY_UPDATED',
      details: `Mengubah prioritas tiket menjadi ${priority.toUpperCase()}`
    };

    setSupportTickets(prev => prev.map(t => {
      if (t.id === ticketId) {
        return {
          ...t,
          priority,
          updatedAt: timestamp,
          history: [...(t.history || []), historyItem]
        };
      }
      return t;
    }));
    addSuperAdminAuditLog('TICKET_PRIORITY_UPDATED', `Ticket ID: ${ticketId}`, `Mengubah prioritas tiket #${ticketId} menjadi ${priority.toUpperCase()}`, 'info');
  };

  const assignTicketAgent = (ticketId: string, agentName: string) => {
    const timestamp = new Date().toISOString();
    const historyItem = {
      id: `hist-${Date.now()}`,
      timestamp,
      actorName: currentUser?.name || 'Super Admin',
      action: 'AGENT_ASSIGNED',
      details: `Menugaskan tiket ke ${agentName}`
    };

    setSupportTickets(prev => prev.map(t => {
      if (t.id === ticketId) {
        return {
          ...t,
          assignedAgent: agentName,
          updatedAt: timestamp,
          history: [...(t.history || []), historyItem]
        };
      }
      return t;
    }));
    addSuperAdminAuditLog('TICKET_AGENT_ASSIGNED', `Ticket ID: ${ticketId}`, `Menugaskan agen ${agentName} ke tiket #${ticketId}`, 'info');
  };

  const addSupportChannel = (channel: Omit<SupportChannel, 'id'>) => {
    const newChan: SupportChannel = {
      ...channel,
      id: `chan-${Date.now()}`
    };
    setSupportChannels(prev => [...prev, newChan]);
    addSuperAdminAuditLog('SUPPORT_CHANNEL_ADDED', `Channel: ${newChan.channelName}`, `Menambahkan saluran dukungan baru ${newChan.channelName}`, 'info');
  };

  const updateSupportChannel = (id: string, channel: Partial<SupportChannel>) => {
    setSupportChannels(prev => prev.map(c => c.id === id ? { ...c, ...channel } : c));
    addSuperAdminAuditLog('SUPPORT_CHANNEL_UPDATED', `Channel ID: ${id}`, `Memperbarui saluran dukungan ID ${id}`, 'info');
  };

  const deleteSupportChannel = (id: string) => {
    setSupportChannels(prev => prev.filter(c => c.id !== id));
    addSuperAdminAuditLog('SUPPORT_CHANNEL_DELETED', `Channel ID: ${id}`, `Menghapus saluran dukungan ID ${id}`, 'warning');
  };

  const reorderSupportChannels = (newChannels: SupportChannel[]) => {
    setSupportChannels(newChannels);
  };

  const updateSystemSettings = (settings: Partial<SystemSettings>) => {
    setSystemSettings(prev => ({ ...prev, ...settings }));
    addSuperAdminAuditLog('SYSTEM_SETTINGS_UPDATED', `Platform Config`, `Memperbarui konfigurasi platform SaaS`, 'info');
  };

  const updateWhiteLabelConfig = (config: Partial<WhiteLabelConfig>) => {
    setWhiteLabelConfig(prev => ({ ...prev, ...config }));
    addSuperAdminAuditLog('WHITE_LABEL_UPDATED', `White Label Portal`, `Memperbarui preferensi white-label & custom CSS`, 'info');
  };

  const updateSecurityConfig = (config: Partial<SecurityConfig>) => {
    setSecurityConfig(prev => ({ ...prev, ...config }));
    addSuperAdminAuditLog('SECURITY_CONFIG_UPDATED', `Security Settings`, `Memperbarui konfigurasi keamanan, MFA, dan IP Whitelist`, 'warning');
  };

  const triggerSystemBackup = () => {
    const backupId = `backup-snap-${Date.now()}`;
    const timestamp = new Date().toISOString();
    addSuperAdminAuditLog('SYSTEM_BACKUP_TRIGGERED', `Snapshot ${backupId}`, `Pencadangan data otomatis (Database & File Storage) berhasil dieksekusi.`, 'info');
    return { success: true, backupId, timestamp };
  };

  const clockIn = (photo: string, gps: { lat: number; lng: number; address: string }, device: string) => {
    if (!currentUser) return;

    const timestamp = new Date().toISOString();
    const attendanceId = `att-${Date.now()}`;
    const shiftId = `shift-${Date.now()}`;

    // 1. Create Attendance Log
    const newAtt: Attendance = {
      id: attendanceId,
      userId: currentUser.id,
      userName: currentUser.name,
      role: currentUser.role,
      brandId: currentUser.brandId,
      branchId: currentUser.branchId,
      type: 'clock_in',
      timestamp,
      photo,
      latitude: gps.lat,
      longitude: gps.lng,
      address: gps.address,
      device,
      isOffline: isOffline,
      syncStatus: isOffline ? 'pending' : 'synced'
    };

    // 2. Create Shift starting with expectedCash 0 until they input opening cash
    const newShift: Shift = {
      id: shiftId,
      userId: currentUser.id,
      userName: currentUser.name,
      brandId: currentUser.brandId,
      branchId: currentUser.branchId,
      startTime: timestamp,
      startSelfie: photo,
      startGps: gps,
      expectedCash: 0, 
      status: 'open',
      isOffline: isOffline,
      syncStatus: isOffline ? 'pending' : 'synced'
    };

    if (isOffline) {
      enqueueOfflineItem('attendance', `Absensi Clock In (${currentUser.name})`, newAtt.id);
      enqueueOfflineItem('shift', `Buka Shift (${currentUser.name})`, newShift.id);
    }

    // 3. Update active user states
    const updatedUser = {
      ...currentUser,
      isClockedIn: true,
      currentShiftId: shiftId
    };

    setAttendance(prev => [newAtt, ...prev]);
    setShifts(prev => [newShift, ...prev]);
    setCurrentUser(updatedUser);
    setUsers(prev => prev.map(u => u.id === currentUser.id ? updatedUser : u));
  };

  const updateOpeningCash = (shiftId: string, amount: number) => {
    setShifts(prev => prev.map(s => {
      if (s.id === shiftId) {
        return {
          ...s,
          openingCash: amount,
          expectedCash: amount
        };
      }
      return s;
    }));
  };

  const clockOut = (photo: string, gps: { lat: number; lng: number; address: string }, actualCash: number, notes: string) => {
    if (!currentUser || !currentUser.currentShiftId) {
      throw new Error('Tidak ada shift aktif untuk dikeluarkan');
    }

    const timestamp = new Date().toISOString();
    const attendanceId = `att-${Date.now()}`;
    const shiftId = currentUser.currentShiftId;

    // 1. Create Attendance Out Log
    const newAtt: Attendance = {
      id: attendanceId,
      userId: currentUser.id,
      userName: currentUser.name,
      role: currentUser.role,
      brandId: currentUser.brandId,
      branchId: currentUser.branchId,
      type: 'clock_out',
      timestamp,
      photo,
      latitude: gps.lat,
      longitude: gps.lng,
      address: gps.address,
      device: 'Mobile Camera Capture (Shift Close)',
      notes,
      isOffline: isOffline,
      syncStatus: isOffline ? 'pending' : 'synced'
    };

    // 2. Find and update existing shift
    const existingShift = shifts.find(s => s.id === shiftId);
    if (!existingShift) {
      throw new Error('Shift data tidak ditemukan');
    }

    const difference = actualCash - existingShift.expectedCash;

    const updatedShift: Shift = {
      ...existingShift,
      endTime: timestamp,
      endSelfie: photo,
      endGps: gps,
      actualCash,
      difference,
      notes,
      status: 'closed',
      isOffline: isOffline,
      syncStatus: isOffline ? 'pending' : 'synced'
    };

    if (isOffline) {
      enqueueOfflineItem('attendance', `Absensi Clock Out (${currentUser.name})`, newAtt.id);
      enqueueOfflineItem('shift', `Tutup Shift (${currentUser.name})`, updatedShift.id);
    }

    // 3. Update state - Immediately invalidate shift and keep user logged in so App redirects to Start Shift page
    const updatedUser = {
      ...currentUser,
      isClockedIn: false,
      currentShiftId: undefined
    };

    setAttendance(prev => [newAtt, ...prev]);
    setShifts(prev => prev.map(s => s.id === shiftId ? updatedShift : s));
    setUsers(prev => prev.map(u => u.id === currentUser.id ? updatedUser : u));
    setCurrentUser(updatedUser);

    return { shift: updatedShift };
  };

  const addOrder = (items: OrderItem[], paymentMethod: 'CASH' | 'QRIS', cashPaid?: number, discount = 0, customerName?: string, notes?: string) => {
    if (!currentUser) throw new Error('Silakan login terlebih dahulu');
    if (!hasActiveShift(currentUser)) {
      throw new Error('You must start your shift before accessing the system (Anda harus memiliki shift aktif untuk melakukan transaksi POS).');
    }
    const branchId = currentUser.branchId;
    const brandId = currentUser.brandId;
    if (!branchId || branchId === 'all') {
      throw new Error('Anda harus ditugaskan ke cabang tertentu untuk melakukan POS');
    }

    const subtotal = items.reduce((acc, item) => acc + ((item.price || 0) * (item.qty || 0)), 0);
    const total = Math.max(0, subtotal - (discount || 0));
    const orderNo = `TRX-${new Date().toISOString().slice(0,10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNo,
      brandId,
      branchId,
      cashierId: currentUser.id,
      cashierName: currentUser.name,
      items,
      subtotal,
      discount,
      total,
      paymentMethod,
      timestamp: new Date().toISOString(),
      cashPaid,
      change: paymentMethod === 'CASH' && cashPaid ? Math.max(0, cashPaid - total) : undefined,
      customerName,
      notes,
      isOffline: isOffline,
      syncStatus: isOffline ? 'pending' : 'synced'
    };

    if (isOffline) {
      enqueueOfflineItem('order', `Order POS ${orderNo} - Rp ${total.toLocaleString('id-ID')}`, newOrder.id);
    }

    // Determine which prep recipes have stock before updating states
    const prepWithStockMap: Record<string, boolean> = {};
    items.forEach(cartItem => {
      const prod = products.find(p => p.id === cartItem.productId);
      if (!prod) return;
      prod.recipe.forEach(bom => {
        if (bom.type === 'prep') {
          const prepRecipe = prepRecipes.find(pr => pr.id === bom.ingredientId);
          if (prepRecipe && (prepRecipe.stocks[branchId] || 0) > 0) {
            prepWithStockMap[bom.ingredientId] = true;
          }
        }
      });
    });

    // 1a. Deduct Inventory Recipe BOM dynamically from this branch
    setIngredients(prevIngredients => {
      const updated = [...prevIngredients];
      
      items.forEach(cartItem => {
        const prod = products.find(p => p.id === cartItem.productId);
        if (!prod) return;

        // Base recipe ingredients deduction
        prod.recipe.forEach(bom => {
          if (bom.type === 'prep') {
            if (!prepWithStockMap[bom.ingredientId]) {
              const prepRecipe = prepRecipes.find(pr => pr.id === bom.ingredientId);
              if (prepRecipe) {
                prepRecipe.ingredients.forEach(recipeIng => {
                  const ing = updated.find(i => i.id === recipeIng.ingredientId);
                  if (ing) {
                    const currentStock = ing.stocks[branchId] !== undefined ? ing.stocks[branchId] : 0;
                    const consumedQty = (recipeIng.qty / prepRecipe.outputQty) * bom.qty * cartItem.qty;
                    ing.stocks[branchId] = Math.max(0, currentStock - consumedQty);
                  }
                });
              }
            }
          } else {
            const ing = updated.find(i => i.id === bom.ingredientId);
            if (ing) {
              const currentStock = ing.stocks[branchId] !== undefined ? ing.stocks[branchId] : 0;
              ing.stocks[branchId] = Math.max(0, currentStock - (bom.qty * cartItem.qty));
            }
          }
        });

        // Toppings ingredients deduction
        cartItem.selectedToppings.forEach(toppingItem => {
          const toppingDef = prod.toppings.find(t => t.name === toppingItem.name);
          if (toppingDef && toppingDef.ingredientId && toppingDef.qty) {
            const ing = updated.find(i => i.id === toppingDef.ingredientId);
            if (ing) {
              const currentStock = ing.stocks[branchId] !== undefined ? ing.stocks[branchId] : 0;
              ing.stocks[branchId] = Math.max(0, currentStock - (toppingDef.qty * cartItem.qty));
            }
          }
        });
      });

      return updated;
    });

    // 1b. Deduct Prep Recipes stock directly (for prep recipes only, when stock is available)
    setPrepRecipes(prevPrepRecipes => {
      const updated = prevPrepRecipes.map(pr => ({ ...pr, stocks: { ...pr.stocks } }));
      items.forEach(cartItem => {
        const prod = products.find(p => p.id === cartItem.productId);
        if (!prod) return;

        prod.recipe.forEach(bom => {
          if (bom.type === 'prep' && prepWithStockMap[bom.ingredientId]) {
            const prepRecipe = updated.find(pr => pr.id === bom.ingredientId);
            if (prepRecipe) {
              const currentPrepStock = prepRecipe.stocks[branchId] || 0;
              const consumedQty = bom.qty * cartItem.qty;
              prepRecipe.stocks[branchId] = Math.max(0, currentPrepStock - consumedQty);
            }
          }
        });
      });
      return updated;
    });

    // Log transactions for POS recipe and topping deductions
    const txLogs: Omit<InventoryTransaction, 'id' | 'timestamp'>[] = [];
    const brandIdToUse = brandId === 'all' ? 'brand-1' : brandId;

    items.forEach(cartItem => {
      const prod = products.find(p => p.id === cartItem.productId);
      if (!prod) return;

      prod.recipe.forEach(bom => {
        if (bom.type === 'prep') {
          const prepRecipe = prepRecipes.find(pr => pr.id === bom.ingredientId);
          if (prepRecipe) {
            if (prepWithStockMap[bom.ingredientId]) {
              // Log direct prep stock deduction
              const totalPrepQty = bom.qty * cartItem.qty;
              txLogs.push({
                brandId: brandIdToUse,
                branchId,
                ingredientId: bom.ingredientId,
                type: 'stock_out',
                qty: -totalPrepQty,
                notes: `POS: Potongan produk setengah jadi (${prepRecipe.name}) untuk ${cartItem.qty}x ${cartItem.productName} (${orderNo})`,
                operatorName: currentUser.name
              });
            } else {
              // Log raw materials consumption
              prepRecipe.ingredients.forEach(recipeIng => {
                const consumedQty = (recipeIng.qty / prepRecipe.outputQty) * bom.qty * cartItem.qty;
                txLogs.push({
                  brandId: brandIdToUse,
                  branchId,
                  ingredientId: recipeIng.ingredientId,
                  type: 'stock_out',
                  qty: -consumedQty,
                  notes: `POS: Potongan resep prep (${prepRecipe.name}) untuk ${cartItem.qty}x ${cartItem.productName} (${orderNo})`,
                  operatorName: currentUser.name
                });
              });
            }
          }
        } else {
          const totalQty = bom.qty * cartItem.qty;
          txLogs.push({
            brandId: brandIdToUse,
            branchId,
            ingredientId: bom.ingredientId,
            type: 'stock_out',
            qty: -totalQty,
            notes: `POS: Potongan resep untuk ${cartItem.qty}x ${cartItem.productName} (${orderNo})`,
            operatorName: currentUser.name
          });
        }
      });

      if (cartItem.selectedToppings) {
        cartItem.selectedToppings.forEach(toppingItem => {
          const toppingDef = prod.toppings?.find(t => t.name === toppingItem.name);
          if (toppingDef && toppingDef.ingredientId && toppingDef.qty) {
            const totalQty = toppingDef.qty * cartItem.qty;
            txLogs.push({
              brandId: brandIdToUse,
              branchId,
              ingredientId: toppingDef.ingredientId,
              type: 'stock_out',
              qty: -totalQty,
              notes: `POS: Potongan topping ${toppingItem.name} untuk ${cartItem.qty}x ${cartItem.productName} (${orderNo})`,
              operatorName: currentUser.name
            });
          }
        });
      }
    });

    if (txLogs.length > 0) {
      setInventoryTransactions(prev => [
        ...txLogs.map(log => ({
          ...log,
          id: `tx-${Date.now()}-${Math.floor(100000 + Math.random() * 900000)}`,
          timestamp: new Date().toISOString()
        })),
        ...prev
      ]);
    }

    // 2. Add to orders list
    setOrders(prev => [newOrder, ...prev]);

    // 3. Update the expected cash in active shift if payment method is CASH
    if (paymentMethod === 'CASH' && currentUser.currentShiftId) {
      setShifts(prevShifts => prevShifts.map(s => {
        if (s.id === currentUser.currentShiftId) {
          return {
            ...s,
            expectedCash: s.expectedCash + total
          };
        }
        return s;
      }));
    }

    return newOrder;
  };

  const addQrOrder = (
    brandId: string,
    branchId: string,
    items: OrderItem[],
    customerName: string,
    notes?: string,
    tableNumber?: string,
    paymentMethod: 'CASH' | 'QRIS' = 'CASH',
    qrId?: string,
    customerSessionId?: string
  ): Order => {
    const subtotal = items.reduce((acc, item) => acc + ((item.price || 0) * (item.qty || 0)), 0);
    const total = subtotal;
    const orderNo = `QR-${new Date().toISOString().slice(0,10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;

    // Resolve assigned cashier for this branch automatically
    const cashiers = users.filter(u => u.role === 'kasir' && u.branchId === branchId);
    const assignedCashier = cashiers.length > 0 ? cashiers[0] : null;

    // Resolve settings to determine if Table Number is enabled or disabled
    const settings = qrOrderingSettingsList.find(s => s.brandId === brandId && s.branchId === branchId) ||
                     qrOrderingSettingsList.find(s => s.brandId === brandId && s.branchId === 'all');
    const tableNumberEnabled = settings ? settings.enableTableNumbers : true;
    const finalTableNumber = tableNumberEnabled ? tableNumber : '';

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNo,
      brandId,
      branchId,
      cashierId: assignedCashier ? assignedCashier.id : '',
      cashierName: assignedCashier ? assignedCashier.name : '',
      items,
      subtotal,
      discount: 0,
      total,
      paymentMethod,
      timestamp: new Date().toISOString(),
      customerName,
      notes,
      status: 'new',
      isQrOrder: true,
      tableNumber: finalTableNumber,
      qrId,
      customerSessionId,
      paymentStatus: 'unpaid'
    };

    setOrders(prev => [newOrder, ...prev]);
    return newOrder;
  };

  const updateQrOrderStatus = (
    orderId: string,
    status: 'new' | 'accepted' | 'preparing' | 'ready' | 'completed' | 'cancelled' | 'cancelled_by_customer',
    paymentStatus?: 'unpaid' | 'paid',
    paymentMethod?: 'CASH' | 'QRIS',
    cashPaid?: number,
    notes?: string
  ) => {
    setOrders(prevOrders => {
      const targetOrder = prevOrders.find(o => o.id === orderId);
      if (!targetOrder) return prevOrders;

      const updatedOrder = { 
        ...targetOrder, 
        status, 
        notes: notes !== undefined ? notes : targetOrder.notes 
      } as any;

      if (paymentStatus) {
        updatedOrder.paymentStatus = paymentStatus;
      }

      if (paymentMethod) {
        updatedOrder.paymentMethod = paymentMethod;
      }

      if (cashPaid !== undefined) {
        updatedOrder.cashPaid = cashPaid;
        updatedOrder.change = updatedOrder.paymentMethod === 'CASH' ? Math.max(0, cashPaid - targetOrder.total) : undefined;
      }

      if (status === 'accepted' && !targetOrder.isQrOrder) {
        updatedOrder.isQrOrder = true;
      }

      // DEDUCT STOCK ON ACCEPTED
      if (status === 'accepted' && !targetOrder.stockDeducted) {
        updatedOrder.stockDeducted = true;

        const prepWithStockMap: Record<string, boolean> = {};
        targetOrder.items.forEach(cartItem => {
          const prod = products.find(p => p.id === cartItem.productId);
          if (!prod) return;
          prod.recipe.forEach(bom => {
            if (bom.type === 'prep') {
              const prepRecipe = prepRecipes.find(pr => pr.id === bom.ingredientId);
              if (prepRecipe && (prepRecipe.stocks[targetOrder.branchId] || 0) > 0) {
                prepWithStockMap[bom.ingredientId] = true;
              }
            }
          });
        });

        setIngredients(prevIngredients => {
          const updatedIngredients = [...prevIngredients];

          targetOrder.items.forEach(cartItem => {
            const prod = products.find(p => p.id === cartItem.productId);
            if (!prod) return;

            prod.recipe.forEach(bom => {
              if (bom.type === 'prep') {
                if (!prepWithStockMap[bom.ingredientId]) {
                  const prepRecipe = prepRecipes.find(pr => pr.id === bom.ingredientId);
                  if (prepRecipe) {
                    prepRecipe.ingredients.forEach(recipeIng => {
                      const ing = updatedIngredients.find(i => i.id === recipeIng.ingredientId);
                      if (ing) {
                        const currentStock = ing.stocks[targetOrder.branchId] !== undefined ? ing.stocks[targetOrder.branchId] : 0;
                        const consumedQty = (recipeIng.qty / prepRecipe.outputQty) * bom.qty * cartItem.qty;
                        ing.stocks[targetOrder.branchId] = Math.max(0, currentStock - consumedQty);
                      }
                    });
                  }
                }
              } else {
                const ing = updatedIngredients.find(i => i.id === bom.ingredientId);
                if (ing) {
                  const currentStock = ing.stocks[targetOrder.branchId] !== undefined ? ing.stocks[targetOrder.branchId] : 0;
                  ing.stocks[targetOrder.branchId] = Math.max(0, currentStock - (bom.qty * cartItem.qty));
                }
              }
            });

            if (cartItem.selectedToppings) {
              cartItem.selectedToppings.forEach(toppingItem => {
                const toppingDef = prod.toppings?.find(t => t.name === toppingItem.name);
                if (toppingDef && toppingDef.ingredientId && toppingDef.qty) {
                  const ing = updatedIngredients.find(i => i.id === toppingDef.ingredientId);
                  if (ing) {
                    const currentStock = ing.stocks[targetOrder.branchId] !== undefined ? ing.stocks[targetOrder.branchId] : 0;
                    ing.stocks[targetOrder.branchId] = Math.max(0, currentStock - (toppingDef.qty * cartItem.qty));
                  }
                }
              });
            }
          });

          return updatedIngredients;
        });

        // Deduct from Prep Recipes stock directly (if semi-finished stock is used)
        setPrepRecipes(prevPrepRecipes => {
          const updated = prevPrepRecipes.map(pr => ({ ...pr, stocks: { ...pr.stocks } }));
          targetOrder.items.forEach(cartItem => {
            const prod = products.find(p => p.id === cartItem.productId);
            if (!prod) return;

            prod.recipe.forEach(bom => {
              if (bom.type === 'prep' && prepWithStockMap[bom.ingredientId]) {
                const prepRecipe = updated.find(pr => pr.id === bom.ingredientId);
                if (prepRecipe) {
                  const currentPrepStock = prepRecipe.stocks[targetOrder.branchId] || 0;
                  const consumedQty = bom.qty * cartItem.qty;
                  prepRecipe.stocks[targetOrder.branchId] = Math.max(0, currentPrepStock - consumedQty);
                }
              }
            });
          });
          return updated;
        });

        const txLogs: Omit<InventoryTransaction, 'id' | 'timestamp'>[] = [];
        const brandIdToUse = targetOrder.brandId === 'all' ? 'brand-1' : targetOrder.brandId;

        targetOrder.items.forEach(cartItem => {
          const prod = products.find(p => p.id === cartItem.productId);
          if (!prod) return;

          prod.recipe.forEach(bom => {
            if (bom.type === 'prep') {
              const prepRecipe = prepRecipes.find(pr => pr.id === bom.ingredientId);
              if (prepRecipe) {
                if (prepWithStockMap[bom.ingredientId]) {
                  const totalPrepQty = bom.qty * cartItem.qty;
                  txLogs.push({
                    brandId: brandIdToUse,
                    branchId: targetOrder.branchId,
                    ingredientId: bom.ingredientId,
                    type: 'stock_out',
                    qty: -totalPrepQty,
                    notes: `QR Order Accepted: Potongan produk setengah jadi (${prepRecipe.name}) untuk ${cartItem.qty}x ${cartItem.productName} (${targetOrder.orderNo})`,
                    operatorName: currentUser?.name || 'Sistem QR Order'
                  });
                } else {
                  prepRecipe.ingredients.forEach(recipeIng => {
                    const consumedQty = (recipeIng.qty / prepRecipe.outputQty) * bom.qty * cartItem.qty;
                    txLogs.push({
                      brandId: brandIdToUse,
                      branchId: targetOrder.branchId,
                      ingredientId: recipeIng.ingredientId,
                      type: 'stock_out',
                      qty: -consumedQty,
                      notes: `QR Order Accepted: Potongan resep prep (${prepRecipe.name}) untuk ${cartItem.qty}x ${cartItem.productName} (${targetOrder.orderNo})`,
                      operatorName: currentUser?.name || 'Sistem QR Order'
                    });
                  });
                }
              }
            } else {
              const totalQty = bom.qty * cartItem.qty;
              txLogs.push({
                brandId: brandIdToUse,
                branchId: targetOrder.branchId,
                ingredientId: bom.ingredientId,
                type: 'stock_out',
                qty: -totalQty,
                notes: `QR Order Accepted: Potongan resep untuk ${cartItem.qty}x ${cartItem.productName} (${targetOrder.orderNo})`,
                operatorName: currentUser?.name || 'Sistem QR Order'
              });
            }
          });

          if (cartItem.selectedToppings) {
            cartItem.selectedToppings.forEach(toppingItem => {
              const toppingDef = prod.toppings?.find(t => t.name === toppingItem.name);
              if (toppingDef && toppingDef.ingredientId && toppingDef.qty) {
                const totalQty = toppingDef.qty * cartItem.qty;
                txLogs.push({
                  brandId: brandIdToUse,
                  branchId: targetOrder.branchId,
                  ingredientId: toppingDef.ingredientId,
                  type: 'stock_out',
                  qty: -totalQty,
                  notes: `QR Order Accepted: Potongan topping ${toppingItem.name} untuk ${cartItem.qty}x ${cartItem.productName} (${targetOrder.orderNo})`,
                  operatorName: currentUser?.name || 'Sistem QR Order'
                });
              }
            });
          }
        });

        if (txLogs.length > 0) {
          setInventoryTransactions(prev => [
            ...txLogs.map(log => ({
              ...log,
              id: `tx-${Date.now()}-${Math.floor(100000 + Math.random() * 900000)}`,
              timestamp: new Date().toISOString()
            })),
            ...prev
          ]);
        }
      }

      // RESTORE STOCK IF CANCELLED
      if ((status === 'cancelled' || status === 'cancelled_by_customer') && targetOrder.stockDeducted && !targetOrder.stockRestored) {
        updatedOrder.stockRestored = true;

        setIngredients(prevIngredients => {
          const restoredIngredients = [...prevIngredients];

          targetOrder.items.forEach(cartItem => {
            const prod = products.find(p => p.id === cartItem.productId);
            if (!prod) return;

            prod.recipe.forEach(bom => {
              if (bom.type === 'prep') {
                const prepRecipe = prepRecipes.find(pr => pr.id === bom.ingredientId);
                if (prepRecipe) {
                  prepRecipe.ingredients.forEach(recipeIng => {
                    const ing = restoredIngredients.find(i => i.id === recipeIng.ingredientId);
                    if (ing) {
                      const currentStock = ing.stocks[targetOrder.branchId] !== undefined ? ing.stocks[targetOrder.branchId] : 0;
                      const restoredQty = (recipeIng.qty / prepRecipe.outputQty) * bom.qty * cartItem.qty;
                      ing.stocks[targetOrder.branchId] = currentStock + restoredQty;
                    }
                  });
                }
              } else {
                const ing = restoredIngredients.find(i => i.id === bom.ingredientId);
                if (ing) {
                  const currentStock = ing.stocks[targetOrder.branchId] !== undefined ? ing.stocks[targetOrder.branchId] : 0;
                  ing.stocks[targetOrder.branchId] = currentStock + (bom.qty * cartItem.qty);
                }
              }
            });

            if (cartItem.selectedToppings) {
              cartItem.selectedToppings.forEach(toppingItem => {
                const toppingDef = prod.toppings?.find(t => t.name === toppingItem.name);
                if (toppingDef && toppingDef.ingredientId && toppingDef.qty) {
                  const ing = restoredIngredients.find(i => i.id === toppingDef.ingredientId);
                  if (ing) {
                    const currentStock = ing.stocks[targetOrder.branchId] !== undefined ? ing.stocks[targetOrder.branchId] : 0;
                    ing.stocks[targetOrder.branchId] = currentStock + (toppingDef.qty * cartItem.qty);
                  }
                }
              });
            }
          });

          return restoredIngredients;
        });

        const restoreLogs: Omit<InventoryTransaction, 'id' | 'timestamp'>[] = [];
        const brandIdToUse = targetOrder.brandId === 'all' ? 'brand-1' : targetOrder.brandId;

        targetOrder.items.forEach(cartItem => {
          const prod = products.find(p => p.id === cartItem.productId);
          if (!prod) return;

          prod.recipe.forEach(bom => {
            if (bom.type === 'prep') {
              const prepRecipe = prepRecipes.find(pr => pr.id === bom.ingredientId);
              if (prepRecipe) {
                prepRecipe.ingredients.forEach(recipeIng => {
                  const restoredQty = (recipeIng.qty / prepRecipe.outputQty) * bom.qty * cartItem.qty;
                  restoreLogs.push({
                    brandId: brandIdToUse,
                    branchId: targetOrder.branchId,
                    ingredientId: recipeIng.ingredientId,
                    type: 'stock_in',
                    qty: restoredQty,
                    notes: `QR Order Cancelled (${status === 'cancelled_by_customer' ? 'Customer' : 'Kasir'}): Pengembalian resep prep (${prepRecipe.name}) ${cartItem.qty}x ${cartItem.productName} (${targetOrder.orderNo})`,
                    operatorName: currentUser?.name || 'Sistem QR Order'
                  });
                });
              }
            } else {
              const totalQty = bom.qty * cartItem.qty;
              restoreLogs.push({
                brandId: brandIdToUse,
                branchId: targetOrder.branchId,
                ingredientId: bom.ingredientId,
                type: 'stock_in',
                qty: totalQty,
                notes: `QR Order Cancelled (${status === 'cancelled_by_customer' ? 'Customer' : 'Kasir'}): Pengembalian resep ${cartItem.qty}x ${cartItem.productName} (${targetOrder.orderNo})`,
                operatorName: currentUser?.name || 'Sistem QR Order'
              });
            }
          });

          if (cartItem.selectedToppings) {
            cartItem.selectedToppings.forEach(toppingItem => {
              const toppingDef = prod.toppings?.find(t => t.name === toppingItem.name);
              if (toppingDef && toppingDef.ingredientId && toppingDef.qty) {
                const totalQty = toppingDef.qty * cartItem.qty;
                restoreLogs.push({
                  brandId: brandIdToUse,
                  branchId: targetOrder.branchId,
                  ingredientId: toppingDef.ingredientId,
                  type: 'stock_in',
                  qty: totalQty,
                  notes: `QR Order Cancelled (${status === 'cancelled_by_customer' ? 'Customer' : 'Kasir'}): Pengembalian topping ${toppingItem.name} untuk ${cartItem.qty}x ${cartItem.productName} (${targetOrder.orderNo})`,
                  operatorName: currentUser?.name || 'Sistem QR Order'
                });
              }
            });
          }
        });

        if (restoreLogs.length > 0) {
          setInventoryTransactions(prev => [
            ...restoreLogs.map(log => ({
              ...log,
              id: `tx-${Date.now()}-${Math.floor(100000 + Math.random() * 900000)}`,
              timestamp: new Date().toISOString()
            })),
            ...prev
          ]);
        }
      }

      // INTEGRATE WITH SHIFT CASH FOR COMPLETED & PAID CASH ORDERS
      const isPaidNow = paymentStatus === 'paid' || targetOrder.paymentStatus === 'paid';
      if (status === 'completed' && isPaidNow && !targetOrder.addedToShift) {
        updatedOrder.addedToShift = true;
        updatedOrder.paymentStatus = 'paid';

        if (updatedOrder.paymentMethod === 'CASH' && currentUser && currentUser.currentShiftId) {
          setShifts(prevShifts => prevShifts.map(s => {
            if (s.id === currentUser.currentShiftId) {
              return {
                ...s,
                expectedCash: s.expectedCash + targetOrder.total
              };
            }
            return s;
          }));
        }
      }

      if (currentUser) {
        updatedOrder.cashierId = currentUser.id;
        updatedOrder.cashierName = currentUser.name;
      }

      return prevOrders.map(o => o.id === orderId ? updatedOrder : o);
    });
  };

  const addExpense = (
    category: ExpenseCategory, 
    amount: number, 
    notes: string, 
    brandId: string, 
    branchId: string, 
    receiptPhoto?: string,
    scope: 'branch' | 'warehouse' | 'owner' = 'branch',
    date?: string
  ) => {
    if (!currentUser) return;
    if (!hasActiveShift(currentUser)) {
      throw new Error('You must start your shift before accessing the system (Anda harus memiliki shift aktif untuk mencatat pengeluaran).');
    }

    const isAutoApproved = currentUser.role === 'owner';

    const newExp: Expense = {
      id: `exp-${Date.now()}`,
      brandId,
      branchId,
      category,
      amount,
      date: date || new Date().toISOString().slice(0, 10),
      notes,
      status: isAutoApproved ? 'approved' : 'pending',
      requestedBy: currentUser.name,
      approvedBy: isAutoApproved ? currentUser.name : undefined,
      approvalDate: isAutoApproved ? new Date().toISOString().slice(0, 10) : undefined,
      receiptPhoto,
      scope
    };

    setExpenses(prev => [newExp, ...prev]);
  };

  const updateExpense = (id: string, updatedFields: Partial<Expense>) => {
    setExpenses(prev => prev.map(exp => {
      if (exp.id === id) {
        return {
          ...exp,
          ...updatedFields
        };
      }
      return exp;
    }));
  };

  const approveExpense = (id: string, approverName: string) => {
    setExpenses(prev => prev.map(exp => {
      if (exp.id === id) {
        return {
          ...exp,
          status: 'approved',
          approvedBy: approverName,
          approvalDate: new Date().toISOString().slice(0, 10)
        };
      }
      return exp;
    }));
  };

  const rejectExpense = (id: string) => {
    setExpenses(prev => prev.map(exp => {
      if (exp.id === id) {
        return {
          ...exp,
          status: 'rejected'
        };
      }
      return exp;
    }));
  };

  // Material Settings Actions
  const addMaterialCategory = (name: string, description?: string, brandId?: string) => {
    const newCat: MaterialCategory = {
      id: `mc-${Date.now()}`,
      name,
      description,
      brandId: brandId || selectedBrandId || undefined
    };
    setMaterialCategories(prev => [...prev, newCat]);
  };

  const updateMaterialCategory = (id: string, name: string, description?: string, brandId?: string) => {
    setMaterialCategories(prev => prev.map(cat => {
      if (cat.id === id) {
        return { 
          ...cat, 
          name, 
          description, 
          brandId: brandId || cat.brandId || selectedBrandId || undefined 
        };
      }
      return cat;
    }));
  };

  const deleteMaterialCategory = (id: string) => {
    // Check if any ingredient uses this category
    const cat = materialCategories.find(c => c.id === id);
    if (cat) {
      // Filter by the brand of the category being deleted to make sure isolation is respected
      const isUsed = ingredients.some(ing => 
        ing.brandId === cat.brandId && ing.category.toLowerCase() === cat.name.toLowerCase()
      );
      if (isUsed) {
        return { success: false, error: 'Kategori ini sedang digunakan oleh bahan baku aktif pada brand ini. Tidak bisa dihapus.' };
      }
    }
    setMaterialCategories(prev => prev.filter(cat => cat.id !== id));
    return { success: true };
  };

  const addUnitOfMeasurement = (name: string, description?: string) => {
    const newUom: UnitOfMeasurement = {
      id: `uom-${Date.now()}`,
      name,
      description
    };
    setUnitsOfMeasurement(prev => [...prev, newUom]);
  };

  const updateUnitOfMeasurement = (id: string, name: string, description?: string) => {
    setUnitsOfMeasurement(prev => prev.map(uom => {
      if (uom.id === id) {
        return { ...uom, name, description };
      }
      return uom;
    }));
  };

  const deleteUnitOfMeasurement = (id: string) => {
    // Check if any ingredient uses this unit
    const uom = unitsOfMeasurement.find(u => u.id === id);
    if (uom) {
      const isUsed = ingredients.some(ing => ing.unit.toLowerCase() === uom.name.toLowerCase());
      if (isUsed) {
        return { success: false, error: 'Satuan ini sedang digunakan oleh bahan baku aktif. Tidak bisa dihapus.' };
      }
    }
    setUnitsOfMeasurement(prev => prev.filter(uom => uom.id !== id));
    return { success: true };
  };

  // Stock operations (supports both branches & warehouses)
  const adjustStock = (ingredientId: string, locationId: string, newQty: number, notes: string, opname = false) => {
    if (!currentUser) return;
    if (!hasActiveShift(currentUser)) {
      throw new Error('You must start your shift before accessing the system (Anda harus memiliki shift aktif untuk mengoperasikan stok).');
    }
    
    const ingredient = ingredients.find(i => i.id === ingredientId);
    const prevStock = ingredient ? (ingredient.stocks[locationId] || 0) : 0;
    const diff = newQty - prevStock;

    setIngredients(prev => prev.map(ing => {
      if (ing.id === ingredientId) {
        return {
          ...ing,
          stocks: {
            ...ing.stocks,
            [locationId]: newQty
          }
        };
      }
      return ing;
    }));

    logInventoryTransaction({
      brandId: currentUser.brandId === 'all' ? 'brand-1' : currentUser.brandId,
      branchId: locationId,
      ingredientId,
      type: opname ? 'stock_opname' : 'adjustment',
      qty: diff,
      notes: notes || (opname ? 'Opname Stok Fisik' : 'Penyesuaian manual'),
      operatorName: currentUser.name
    });
  };

  const stockIn = (ingredientId: string, locationId: string, addedQty: number, notes: string) => {
    if (!currentUser) return;
    if (!hasActiveShift(currentUser)) {
      throw new Error('You must start your shift before accessing the system (Anda harus memiliki shift aktif untuk memasukkan stok).');
    }
    
    setIngredients(prev => prev.map(ing => {
      if (ing.id === ingredientId) {
        const currentVal = ing.stocks[locationId] || 0;
        return {
          ...ing,
          stocks: {
            ...ing.stocks,
            [locationId]: currentVal + addedQty
          }
        };
      }
      return ing;
    }));

    logInventoryTransaction({
      brandId: currentUser.brandId === 'all' ? 'brand-1' : currentUser.brandId,
      branchId: locationId,
      ingredientId,
      type: 'stock_in',
      qty: addedQty,
      notes: notes || 'Stok Masuk',
      operatorName: currentUser.name
    });
  };

  const stockOut = (ingredientId: string, locationId: string, removedQty: number, notes: string, isWaste = false) => {
    if (!currentUser) return;
    if (!hasActiveShift(currentUser)) {
      throw new Error('You must start your shift before accessing the system (Anda harus memiliki shift aktif untuk mengeluarkan stok).');
    }
    
    setIngredients(prev => prev.map(ing => {
      if (ing.id === ingredientId) {
        const currentVal = ing.stocks[locationId] || 0;
        return {
          ...ing,
          stocks: {
            ...ing.stocks,
            [locationId]: Math.max(0, currentVal - removedQty)
          }
        };
      }
      return ing;
    }));

    logInventoryTransaction({
      brandId: currentUser.brandId === 'all' ? 'brand-1' : currentUser.brandId,
      branchId: locationId,
      ingredientId,
      type: isWaste ? 'waste' : 'stock_out',
      qty: -removedQty,
      notes: notes || (isWaste ? 'Cacat/Waste' : 'Stok Keluar'),
      operatorName: currentUser.name
    });
  };

  const createTransfer = (fromLocationId: string, toLocationId: string, items: TransferItem[], notes: string) => {
    if (!currentUser) return;
    if (!hasActiveShift(currentUser)) {
      throw new Error('You must start your shift before accessing the system (Anda harus memiliki shift aktif untuk membuat mutasi).');
    }
    const transferNo = `TRF-${new Date().toISOString().slice(0,10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
    const brandId = currentUser.brandId === 'all' ? 'brand-1' : currentUser.brandId;
    
    const newTr: TransferOrder = {
      id: `tr-${Date.now()}`,
      transferNo,
      brandId,
      fromBranchId: fromLocationId,
      toBranchId: toLocationId,
      items,
      status: 'draft',
      timestamp: new Date().toISOString(),
      notes,
      operatorName: currentUser.name
    };
    setTransfers(prev => [newTr, ...prev]);
  };

  const updateTransferStatus = (transferId: string, nextStatus: TransferStatus) => {
    if (!currentUser) return;
    if (!hasActiveShift(currentUser)) {
      throw new Error('You must start your shift before accessing the system (Anda harus memiliki shift aktif untuk mengubah status mutasi).');
    }

    setTransfers(prevTransfers => {
      const target = prevTransfers.find(t => t.id === transferId);
      if (!target) return prevTransfers;

      const currentStatus = target.status;
      if (currentStatus === nextStatus) return prevTransfers;

      const txLogs: Omit<InventoryTransaction, 'id' | 'timestamp'>[] = [];
      const brandId = target.brandId || 'brand-1';

      // 1. Build transaction logs synchronously outside the setters
      if (nextStatus === 'sent' && currentStatus === 'draft') {
        target.items.forEach(item => {
          const isPrep = item.type === 'prep' || (!item.type && prepRecipes.some(pr => pr.id === item.ingredientId));
          const destName = branches.find(b => b.id === target.toBranchId)?.name || 'Cabang Tujuan';
          txLogs.push({
            brandId,
            branchId: target.fromBranchId,
            ingredientId: item.ingredientId,
            type: 'transfer_sent',
            qty: -item.qty,
            notes: `Mutasi Keluar ${isPrep ? '[Prep] ' : ''}(${target.transferNo}) ke ${destName}`,
            operatorName: currentUser.name
          });
        });
      }

      if ((nextStatus === 'received' || nextStatus === 'completed') && currentStatus === 'sent') {
        target.items.forEach(item => {
          const isPrep = item.type === 'prep' || (!item.type && prepRecipes.some(pr => pr.id === item.ingredientId));
          const srcName = branches.find(b => b.id === target.fromBranchId)?.name || (target.fromBranchId === 'branch-3' ? 'Gudang Pusat Gatsu' : 'Cabang Asal');
          txLogs.push({
            brandId,
            branchId: target.toBranchId,
            ingredientId: item.ingredientId,
            type: 'transfer_received',
            qty: item.qty,
            notes: `Mutasi Masuk ${isPrep ? '[Prep] ' : ''}(${target.transferNo}) dari ${srcName}`,
            operatorName: currentUser.name
          });
        });
      }

      if (nextStatus === 'completed' && currentStatus === 'draft') {
        target.items.forEach(item => {
          const isPrep = item.type === 'prep' || (!item.type && prepRecipes.some(pr => pr.id === item.ingredientId));
          const destName = branches.find(b => b.id === target.toBranchId)?.name || 'Cabang Tujuan';
          const srcName = branches.find(b => b.id === target.fromBranchId)?.name || (target.fromBranchId === 'branch-3' ? 'Gudang Pusat Gatsu' : 'Cabang Asal');
          txLogs.push({
            brandId,
            branchId: target.fromBranchId,
            ingredientId: item.ingredientId,
            type: 'transfer_sent',
            qty: -item.qty,
            notes: `Mutasi Keluar ${isPrep ? '[Prep] ' : ''}(${target.transferNo}) ke ${destName}`,
            operatorName: currentUser.name
          });
          txLogs.push({
            brandId,
            branchId: target.toBranchId,
            ingredientId: item.ingredientId,
            type: 'transfer_received',
            qty: item.qty,
            notes: `Mutasi Masuk ${isPrep ? '[Prep] ' : ''}(${target.transferNo}) dari ${srcName}`,
            operatorName: currentUser.name
          });
        });
      }

      // 2. Update Ingredients stock (for raw materials only)
      setIngredients(prevIngredients => {
        const updated = [...prevIngredients];
        target.items.forEach(item => {
          const isPrep = item.type === 'prep' || (!item.type && prepRecipes.some(pr => pr.id === item.ingredientId));
          if (!isPrep) {
            const ing = updated.find(i => i.id === item.ingredientId);
            if (ing) {
              // Deduct from sender if transitioning from draft
              if (currentStatus === 'draft' && (nextStatus === 'sent' || nextStatus === 'completed')) {
                if (ing.stocks[target.fromBranchId] !== undefined) {
                  ing.stocks[target.fromBranchId] = Math.max(0, ing.stocks[target.fromBranchId] - item.qty);
                }
              }
              // Add to receiver if transitioning to received or completed
              if ((nextStatus === 'received' || nextStatus === 'completed') && (currentStatus === 'draft' || currentStatus === 'sent')) {
                const currentStock = ing.stocks[target.toBranchId] || 0;
                ing.stocks[target.toBranchId] = currentStock + item.qty;
              }
            }
          }
        });
        return updated;
      });

      // 3. Update Prep Recipes stock (for prep recipes only)
      setPrepRecipes(prevPrepRecipes => {
        const updated = prevPrepRecipes.map(pr => ({ ...pr, stocks: { ...pr.stocks } }));
        target.items.forEach(item => {
          const isPrep = item.type === 'prep' || (!item.type && prevPrepRecipes.some(pr => pr.id === item.ingredientId));
          if (isPrep) {
            const prep = updated.find(pr => pr.id === item.ingredientId);
            if (prep) {
              // Deduct from sender if transitioning from draft
              if (currentStatus === 'draft' && (nextStatus === 'sent' || nextStatus === 'completed')) {
                const fromStock = prep.stocks[target.fromBranchId] || 0;
                prep.stocks[target.fromBranchId] = Math.max(0, fromStock - item.qty);
              }
              // Add to receiver if transitioning to received or completed
              if ((nextStatus === 'received' || nextStatus === 'completed') && (currentStatus === 'draft' || currentStatus === 'sent')) {
                const toStock = prep.stocks[target.toBranchId] || 0;
                prep.stocks[target.toBranchId] = toStock + item.qty;
              }
            }
          }
        });
        return updated;
      });

      if (txLogs.length > 0) {
        setInventoryTransactions(prev => [
          ...txLogs.map(log => ({
            ...log,
            id: `tx-${Date.now()}-${Math.floor(100000 + Math.random() * 900000)}`,
            timestamp: new Date().toISOString()
          })),
          ...prev
        ]);
      }

      return prevTransfers.map(t => t.id === transferId ? { ...t, status: nextStatus } : t);
    });
  };

  // Add Brand
  const addBrand = (brandData: Omit<Brand, 'id'>) => {
    const newBrand: Brand = {
      ...brandData,
      id: `brand-${Date.now()}`,
      status: 'active'
    };
    setBrands(prev => [...prev, newBrand]);
  };

  const updateBrand = (id: string, updatedFields: Partial<Brand>) => {
    setBrands(prev => prev.map(b => b.id === id ? { ...b, ...updatedFields } : b));
  };

  const deleteBrand = (id: string): { success: boolean; error?: string } => {
    setBrands(prev => prev.filter(b => b.id !== id));
    setBranches(prev => prev.filter(b => b.brandId !== id));
    setProducts(prev => prev.filter(p => p.brandId !== id));
    setVariantGroups(prev => prev.filter(vg => vg.brandId !== id));
    setIngredients(prev => prev.filter(i => i.brandId !== id));
    setUsers(prev => prev.filter(u => u.brandId !== id || u.role === 'owner'));
    return { success: true };
  };

  // Add Branch
  const addBranch = (branchData: Omit<Branch, 'id'>) => {
    const newBranch: Branch = {
      ...branchData,
      id: `branch-${Date.now()}`
    };
    setBranches(prev => [...prev, newBranch]);
  };

  // Add Warehouse
  const addWarehouse = (whData: Omit<Warehouse, 'id'>) => {
    const newWh: Warehouse = {
      ...whData,
      id: `wh-${Date.now()}`
    };
    setWarehouses(prev => [...prev, newWh]);
  };

  // Add Category
  const addCategory = (catData: Omit<Category, 'id'>) => {
    const newCat: Category = {
      ...catData,
      id: `cat-${Date.now()}`
    };
    setCategories(prev => [...prev, newCat]);
  };

  // Add User
  const addUser = (userData: Omit<User, 'id' | 'isClockedIn'> & { password?: string }) => {
    const userId = `user-${Date.now()}`;
    const newUser: User = {
      ...userData,
      id: userId,
      isClockedIn: false,
      status: userData.status || 'active',
      password: userData.password || userData.username // fallback
    };
    
    // Auto-provision a matching salary rule for Payroll integration
    const newRule: SalaryRule = {
      id: `rule-${Date.now()}-${userId}`,
      userId: userId,
      type: userData.salaryType || (userData.role === 'manager' ? 'monthly' : userData.role === 'warehouse' ? 'daily' : 'hourly'),
      baseRate: userData.baseSalary || (userData.role === 'manager' ? 4500000 : userData.role === 'warehouse' ? 150000 : 15000),
      overtimeRate: userData.role === 'manager' ? 25000 : userData.role === 'warehouse' ? 15000 : 10000,
      lateDeductionRate: userData.role === 'manager' ? 50000 : userData.role === 'warehouse' ? 20000 : 10000,
      bonus: 0,
      status: 'active'
    };

    setUsers(prev => [...prev, newUser]);
    setSalaryRules(prev => [...prev, newRule]);
  };

  // Update User (reset passwords, toggle active status, change branches/roles)
  const updateUser = (id: string, updatedFields: Partial<User>) => {
    setUsers(prev => prev.map(u => u.id === id ? { ...u, ...updatedFields } : u));
    
    // Automatically synchronize the updated fields (salary settings, role, status) to their SalaryRule
    setSalaryRules(prevRules => {
      const idx = prevRules.findIndex(r => r.userId === id);
      if (idx > -1) {
        const updated = [...prevRules];
        const oldRule = updated[idx];
        updated[idx] = {
          ...oldRule,
          type: updatedFields.salaryType || oldRule.type,
          baseRate: updatedFields.baseSalary !== undefined ? updatedFields.baseSalary : oldRule.baseRate,
          overtimeRate: updatedFields.role 
            ? (updatedFields.role === 'manager' ? 25000 : updatedFields.role === 'warehouse' ? 15000 : 10000)
            : oldRule.overtimeRate,
          lateDeductionRate: updatedFields.role 
            ? (updatedFields.role === 'manager' ? 50000 : updatedFields.role === 'warehouse' ? 20000 : 10000)
            : oldRule.lateDeductionRate,
          status: updatedFields.status === 'inactive' ? 'inactive' : 'active'
        };
        return updated;
      } else {
        // If they didn't have one, create it now to be fully integrated
        const role = updatedFields.role || 'cashier';
        const newRule: SalaryRule = {
          id: `rule-${Date.now()}-${id}`,
          userId: id,
          type: updatedFields.salaryType || (role === 'manager' ? 'monthly' : role === 'warehouse' ? 'daily' : 'hourly'),
          baseRate: updatedFields.baseSalary || (role === 'manager' ? 4500000 : role === 'warehouse' ? 150000 : 15000),
          overtimeRate: role === 'manager' ? 25000 : role === 'warehouse' ? 15000 : 10000,
          lateDeductionRate: role === 'manager' ? 50000 : role === 'warehouse' ? 20000 : 10000,
          bonus: 0,
          status: updatedFields.status === 'inactive' ? 'inactive' : 'active'
        };
        return [...prevRules, newRule];
      }
    });

    // If updating current user, refresh state
    if (currentUser && currentUser.id === id) {
      setCurrentUser(prev => prev ? { ...prev, ...updatedFields } : null);
    }
  };

  // Product actions
  const addProduct = (prodData: Omit<Product, 'id'>) => {
    const newProduct: Product = {
      ...prodData,
      id: `prod-${Date.now()}`
    };
    setProducts(prev => [...prev, newProduct]);
  };

  const updateProduct = (id: string, updatedProd: Product) => {
    setProducts(prev => prev.map(p => p.id === id ? updatedProd : p));
  };

  const deleteProduct = (id: string): { success: boolean; error?: string } => {
    setProducts(prev => prev.filter(p => p.id !== id));
    return { success: true };
  };

  const deletePurchase = (id: string): { success: boolean; error?: string } => {
    const pe = purchases.find(p => p.id === id);
    if (!pe) return { success: true };
    
    // Check if ingredient stock is enough to deduct
    const ing = ingredients.find(i => i.name.toLowerCase() === pe.name.toLowerCase());
    if (ing) {
      const currentStock = ing.stocks[pe.warehouseId] || 0;
      if (currentStock < pe.qty) {
        return {
          success: false,
          error: `Tidak dapat menghapus pembelian ini karena stok "${pe.name}" di gudang sudah digunakan dan sisa stok saat ini (${currentStock} ${pe.unit}) kurang dari jumlah pembelian (${pe.qty} ${pe.unit}).`
        };
      }
      
      // Deduct stock
      setIngredients(prev => prev.map(i => {
        if (i.id === ing.id) {
          const updatedStocks = { ...i.stocks };
          updatedStocks[pe.warehouseId] = Math.max(0, (updatedStocks[pe.warehouseId] || 0) - pe.qty);
          return { ...i, stocks: updatedStocks };
        }
        return i;
      }));

      logInventoryTransaction({
        brandId: pe.brandId || 'brand-1',
        branchId: pe.warehouseId,
        ingredientId: ing.id,
        type: 'stock_out',
        qty: -pe.qty,
        notes: `Pembatalan pengadaan: ${pe.name} (${pe.qty} ${pe.unit}) ditarik kembali`,
        operatorName: currentUser?.name || 'Sistem'
      });
    }
    
    setPurchases(prev => prev.filter(p => p.id !== id));
    return { success: true };
  };

  const deleteExpense = (id: string): { success: boolean; error?: string } => {
    const exp = expenses.find(e => e.id === id);
    if (exp && exp.status === 'approved' && exp.notes.startsWith('Salary -')) {
      return {
        success: false,
        error: 'Pengeluaran gaji yang sudah disetujui/dibayarkan tidak dapat dihapus secara manual. Silakan batalkan pembayaran payroll terkait.'
      };
    }
    setExpenses(prev => prev.filter(e => e.id !== id));
    return { success: true };
  };

  const deleteSalaryRule = (userId: string): { success: boolean; error?: string } => {
    setSalaryRules(prev => prev.filter(r => r.userId !== userId));
    return { success: true };
  };

  const deletePayrollSlip = (id: string): { success: boolean; error?: string } => {
    const slip = payrollSlips.find(s => s.id === id);
    if (!slip) return { success: true };
    if (slip.status === 'paid') {
      return {
        success: false,
        error: 'Slip gaji yang sudah DIBAYARKAN (Lunas) tidak dapat dihapus karena sudah tercatat dalam pengeluaran operasional.'
      };
    }
    setPayrollSlips(prev => prev.filter(s => s.id !== id));
    return { success: true };
  };

  const deleteTransfer = (id: string): { success: boolean; error?: string } => {
    const tr = transfers.find(t => t.id === id);
    if (!tr) return { success: true };
    if (tr.status !== 'draft') {
      return {
        success: false,
        error: 'Mutasi transfer hanya dapat dihapus saat berstatus DRAFT. Status yang sudah dikirim (Sent), diterima (Received), atau selesai (Completed) tidak dapat dihapus untuk melindungi integritas data inventaris.'
      };
    }
    setTransfers(prev => prev.filter(t => t.id !== id));
    return { success: true };
  };

  // Refined Purchase Entry Actions
  const addPurchaseEntry = (entry: Omit<PurchaseEntry, 'id' | 'timestamp'>) => {
    if (!hasActiveShift(currentUser)) {
      throw new Error('You must start your shift before accessing the system (Anda harus memiliki shift aktif untuk mencatat pengadaan).');
    }
    const newEntry: PurchaseEntry = {
      ...entry,
      id: `pe-${Date.now()}`,
      timestamp: new Date().toISOString()
    };
    setPurchases(prev => [newEntry, ...prev]);

    // Automatically log a stock_in transaction for tracking
    const existingIngredient = ingredients.find(i => i.name.toLowerCase() === entry.name.toLowerCase());
    const ingredientId = existingIngredient ? existingIngredient.id : `ing-new-${Date.now()}`;
    const conversionFactor = existingIngredient ? (existingIngredient.purchaseQuantity || 1) : 1;

    // Log transaction for the branch (where operational consumption happens)
    logInventoryTransaction({
      brandId: entry.brandId || 'brand-1',
      branchId: entry.branchId || entry.warehouseId,
      ingredientId,
      type: 'stock_in',
      qty: entry.qty * conversionFactor,
      notes: entry.notes || 'Pengadaan (Procurement) otomatis/manual',
      operatorName: currentUser?.name || 'Sistem'
    });

    // If warehouse is different, also log a transaction for the warehouse
    if (entry.branchId && entry.warehouseId && entry.branchId !== entry.warehouseId) {
      logInventoryTransaction({
        brandId: entry.brandId || 'brand-1',
        branchId: entry.warehouseId,
        ingredientId,
        type: 'stock_in',
        qty: entry.qty * conversionFactor,
        notes: `Pengadaan (Procurement) di gudang penanggung jawab`,
        operatorName: currentUser?.name || 'Sistem'
      });
    }

    // Automatically add purchased quantity to the assigned Warehouse and Branch inventory
    setIngredients(prev => {
      const existingIdx = prev.findIndex(i => i.name.toLowerCase() === entry.name.toLowerCase());
      if (existingIdx > -1) {
        const copy = [...prev];
        const ing = copy[existingIdx];
        const conversionFactor = ing.purchaseQuantity || 1;
        const updatedStocks = { ...ing.stocks };
        
        // Update Warehouse Stock
        if (entry.warehouseId) {
          updatedStocks[entry.warehouseId] = (updatedStocks[entry.warehouseId] || 0) + (entry.qty * conversionFactor);
        }
        // Update Branch Stock
        if (entry.branchId) {
          updatedStocks[entry.branchId] = (updatedStocks[entry.branchId] || 0) + (entry.qty * conversionFactor);
        }
        
        // Update purchase details if recorded
        const computedPurchasePrice = Math.round(entry.cost / entry.qty);
        copy[existingIdx] = {
          ...ing,
          purchaseUnit: entry.unit || ing.purchaseUnit,
          purchasePrice: computedPurchasePrice,
          costPerUnit: Math.round(computedPurchasePrice / conversionFactor) || ing.costPerUnit || 0,
          stocks: updatedStocks
        };
        return copy;
      } else {
        // Create new ingredient in the catalog
        const stocks: Record<string, number> = {};
        if (entry.warehouseId) {
          stocks[entry.warehouseId] = entry.qty;
        }
        if (entry.branchId) {
          stocks[entry.branchId] = entry.qty;
        }

        const newIng: Ingredient = {
          id: `ing-${Date.now()}`,
          brandId: entry.brandId,
          name: entry.name,
          category: entry.category,
          unit: entry.unit,
          purchaseUnit: entry.unit,
          purchasePrice: Math.round(entry.cost / entry.qty) || 0,
          purchaseQuantity: 1,
          minStock: 100, // default min stock
          costPerUnit: Math.round(entry.cost / entry.qty) || 0,
          stocks
        };
        return [...prev, newIng];
      }
    });
  };

  // Prep Recipe Actions
  const addPrepRecipe = (recipeData: Omit<PrepRecipe, 'id' | 'stocks' | 'productions'>) => {
    const newRecipe: PrepRecipe = {
      ...recipeData,
      id: `pr-${Date.now()}`,
      stocks: {},
      productions: []
    };
    setPrepRecipes(prev => [...prev, newRecipe]);
  };

  const updatePrepRecipe = (id: string, updatedFields: Partial<PrepRecipe>) => {
    setPrepRecipes(prev => prev.map(r => r.id === id ? { ...r, ...updatedFields } : r));
  };

  const deletePrepRecipe = (id: string): { success: boolean; error?: string } => {
    const isUsedInProductRecipes = products.some(p => p.recipe.some(bom => bom.ingredientId === id && bom.type === 'prep'));
    if (isUsedInProductRecipes) {
      return { success: false, error: 'Resep ini sedang digunakan dalam BOM menu aktif. Tidak bisa dihapus.' };
    }
    setPrepRecipes(prev => prev.filter(r => r.id !== id));
    return { success: true };
  };

  const producePrepRecipe = (id: string, branchId: string, qtyProduced: number, operatorName: string): { success: boolean; error?: string } => {
    if (!hasActiveShift(currentUser)) {
      return { success: false, error: 'You must start your shift before accessing the system (Anda harus memiliki shift aktif untuk memproduksi resep prep).' };
    }
    const prep = prepRecipes.find(r => r.id === id);
    if (!prep) return { success: false, error: 'Resep prep tidak ditemukan' };

    const requiredIngredients = prep.ingredients.map(ing => {
      const neededQty = (ing.qty / prep.outputQty) * qtyProduced;
      return { ingredientId: ing.ingredientId, neededQty };
    });

    for (const req of requiredIngredients) {
      const rawIng = ingredients.find(i => i.id === req.ingredientId);
      if (!rawIng) {
        return { success: false, error: `Bahan baku dengan ID ${req.ingredientId} tidak ditemukan` };
      }
      const currentStock = rawIng.stocks[branchId] || 0;
      if (currentStock < req.neededQty) {
        return { 
          success: false, 
          error: `Stok bahan baku "${rawIng.name}" tidak mencukupi di cabang ini. Diperlukan: ${req.neededQty} ${rawIng.unit}, Tersedia: ${currentStock} ${rawIng.unit}.`
        };
      }
    }

    setIngredients(prevIngs => prevIngs.map(raw => {
      const req = requiredIngredients.find(r => r.ingredientId === raw.id);
      if (req) {
        const currentStock = raw.stocks[branchId] || 0;
        const newStock = Math.max(0, currentStock - req.neededQty);
        return {
          ...raw,
          stocks: {
            ...raw.stocks,
            [branchId]: Number(newStock.toFixed(2))
          }
        };
      }
      return raw;
    }));

    requiredIngredients.forEach(req => {
      const rawIng = ingredients.find(i => i.id === req.ingredientId);
      if (rawIng) {
        logInventoryTransaction({
          brandId: prep.brandId,
          branchId,
          ingredientId: req.ingredientId,
          type: 'stock_out',
          qty: -req.neededQty,
          notes: `Produksi Prep Recipe: ${prep.name} (+${qtyProduced} ${prep.outputUnit})`,
          operatorName
        });
      }
    });

    setPrepRecipes(prevPreps => prevPreps.map(pr => {
      if (pr.id === id) {
        const currentStock = pr.stocks[branchId] || 0;
        const newStock = currentStock + qtyProduced;
        const newProduction: PrepRecipeProduction = {
          id: `p-prod-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          branchId,
          qtyProduced,
          timestamp: new Date().toISOString(),
          operatorName
        };
        return {
          ...pr,
          stocks: {
            ...pr.stocks,
            [branchId]: Number(newStock.toFixed(2))
          },
          productions: [newProduction, ...(pr.productions || [])]
        };
      }
      return pr;
    }));

    return { success: true };
  };

  // Raw Material Catalog Actions
  const addIngredient = (ingData: Omit<Ingredient, 'id'>) => {
    const purchasePrice = ingData.purchasePrice || 0;
    const purchaseQuantity = ingData.purchaseQuantity || 1;
    const calculatedCost = purchasePrice > 0 ? Math.round(purchasePrice / purchaseQuantity) : ingData.costPerUnit || 0;

    const newIng: Ingredient = {
      ...ingData,
      costPerUnit: calculatedCost,
      id: `ing-${Date.now()}`
    };
    setIngredients(prev => [...prev, newIng]);
  };

  const updateIngredient = (id: string, updatedFields: Partial<Ingredient>) => {
    setIngredients(prev => prev.map(i => {
      if (i.id === id) {
        const merged = { ...i, ...updatedFields };
        const pPrice = merged.purchasePrice || 0;
        const pQty = merged.purchaseQuantity || 1;
        const calculatedCost = pPrice > 0 ? Math.round(pPrice / pQty) : merged.costPerUnit || 0;
        return {
          ...merged,
          costPerUnit: calculatedCost
        };
      }
      return i;
    }));
  };

  const deleteIngredient = (id: string): { success: boolean; error?: string } => {
    // Check if ingredient is used in any product recipes
    const isUsedInRecipes = products.some(p => p.recipe.some(bom => bom.ingredientId === id));
    // Check if ingredient is used in historical transfers
    const isUsedInTransfers = transfers.some(t => t.items.some(item => item.ingredientId === id));

    if (isUsedInRecipes || isUsedInTransfers) {
      // Allow marking as inactive instead of deleting
      setIngredients(prev => prev.map(i => i.id === id ? { ...i, status: 'inactive' } : i));
      return { 
        success: false, 
        error: 'Bahan baku ini tidak bisa dihapus karena sudah digunakan dalam resep produk atau riwayat transaksi. Status bahan telah otomatis diubah menjadi NONAKTIF.' 
      };
    }

    setIngredients(prev => prev.filter(i => i.id !== id));
    return { success: true };
  };

  // Payroll Actions
  const addSalaryRule = (rule: SalaryRule) => {
    setSalaryRules(prev => {
      const exists = prev.findIndex(r => r.userId === rule.userId);
      if (exists > -1) {
        const updated = [...prev];
        updated[exists] = rule;
        return updated;
      }
      return [...prev, rule];
    });
  };

  const generatePayrollSlips = (month: string) => {
    if (!hasActiveShift(currentUser)) {
      throw new Error('You must start your shift before accessing the system (Anda harus memiliki shift aktif untuk memproses slip gaji).');
    }
    const employees = users.filter(u => {
      if (u.role === 'owner') return false;
      if (u.status === 'inactive') return false;
      const rule = salaryRules.find(r => r.userId === u.id);
      if (rule && rule.status === 'inactive') return false;
      return true;
    });
    
    const newSlips: PayrollSlip[] = employees.map(emp => {
      const rule: SalaryRule = salaryRules.find(r => r.userId === emp.id) || {
        id: `rule-${Date.now()}-${emp.id}`,
        userId: emp.id,
        type: emp.salaryType || (emp.role === 'manager' ? 'monthly' : emp.role === 'warehouse' ? 'daily' : 'hourly'),
        baseRate: emp.baseSalary !== undefined && emp.baseSalary > 0 ? emp.baseSalary : (emp.role === 'manager' ? 4500000 : emp.role === 'warehouse' ? 150000 : 15000),
        overtimeRate: emp.role === 'manager' ? 25000 : emp.role === 'warehouse' ? 15000 : 10000,
        lateDeductionRate: emp.role === 'manager' ? 50000 : emp.role === 'warehouse' ? 20000 : 10000,
        bonus: 0,
        allowance: 0,
        status: 'active'
      };

      const calc = calculatePayroll(rule, shifts, month);

      return {
        id: `slip-${Date.now()}-${emp.id}`,
        brandId: emp.brandId,
        branchId: emp.branchId,
        userId: emp.id,
        userName: emp.name,
        role: emp.role,
        month,
        baseSalary: calc.baseSalary,
        overtimePay: calc.overtimePay,
        deductions: calc.totalDeductions,
        bonus: calc.bonus,
        allowance: calc.allowance,
        adjustments: 0,
        totalSalary: calc.estimatedFinalSalary,
        workingDays: calc.workingDays,
        workingHours: Math.round(calc.workingHours * 10) / 10,
        overtimeHours: Math.round(calc.overtimeHours * 10) / 10,
        lateCount: calc.lateCount,
        status: 'draft',
        needsRecalculation: false,
        generatedDate: new Date().toISOString()
      };
    });

    setPayrollSlips(prev => {
      const otherMonths = prev.filter(s => s.month !== month);
      return [...otherMonths, ...newSlips];
    });
  };

  const updatePayrollSlipStatus = (
    id: string, 
    status: 'draft' | 'reviewed' | 'paid' | 'pending' | 'approved' | 'cancelled',
    paymentDetails?: Partial<PayrollSlip>
  ) => {
    setPayrollSlips(prev => {
      const slip = prev.find(s => s.id === id);
      if (slip && status === 'paid' && slip.status !== 'paid') {
        const emp = users.find(u => u.id === slip.userId);
        const bId = emp ? emp.branchId : 'branch-1';
        
        const finalPaymentDate = paymentDetails?.paymentDate || slip.paymentDate || new Date().toISOString().split('T')[0];
        const finalMethod = paymentDetails?.paymentMethod || slip.paymentMethod || 'Cash';
        const finalNotes = paymentDetails?.paymentNotes || slip.paymentNotes || `Salary - ${slip.userName} - ${slip.month}`;
        const finalProof = paymentDetails?.proofPhoto || slip.proofPhoto || undefined;

        setExpenses(prevExpenses => {
          if (prevExpenses.some(e => e.notes === `Salary - ${slip.userName} - ${slip.month}`)) {
            return prevExpenses;
          }
          const newSalaryExpense: Expense = {
            id: `exp-salary-${Date.now()}`,
            brandId: slip.brandId || 'brand-1',
            branchId: bId === 'all' ? 'branch-1' : bId,
            category: 'Payroll',
            amount: slip.totalSalary,
            date: finalPaymentDate,
            notes: `Salary - ${slip.userName} - ${slip.month} (${finalMethod}). Keterangan: ${finalNotes}`,
            status: 'approved',
            requestedBy: 'System',
            approvedBy: 'Owner',
            approvalDate: new Date().toISOString(),
            receiptPhoto: finalProof,
            scope: 'branch'
          };
          return [newSalaryExpense, ...prevExpenses];
        });
      }
      return prev.map(s => s.id === id ? { ...s, status, ...paymentDetails } : s);
    });
  };

  const updatePayrollSlip = (id: string, updatedFields: Partial<PayrollSlip>) => {
    setPayrollSlips(prev => prev.map(s => s.id === id ? { ...s, ...updatedFields } : s));
  };

  const updateBranch = (id: string, updatedFields: Partial<Branch>) => {
    setBranches(prev => prev.map(b => b.id === id ? { ...b, ...updatedFields } : b));
  };

  const deleteBranch = (id: string): { success: boolean; error?: string } => {
    setBranches(prev => prev.filter(b => b.id !== id));
    setUsers(prev => prev.map(u => u.branchId === id ? { ...u, branchId: '' } : u));
    return { success: true };
  };

  const deleteWarehouse = (id: string): { success: boolean; error?: string } => {
    setWarehouses(prev => prev.filter(w => w.id !== id));
    return { success: true };
  };

  const deleteCategory = (id: string): { success: boolean; error?: string } => {
    const categoryObj = categories.find(c => c.id === id);
    if (!categoryObj) return { success: true };
    setCategories(prev => prev.filter(c => c.id !== id));
    setProducts(prev => prev.map(p => p.category === categoryObj.name || p.category === id ? { ...p, category: 'Uncategorized' } : p));
    return { success: true };
  };

  const deleteUser = (id: string): { success: boolean; error?: string } => {
    const userObj = users.find(u => u.id === id);
    if (!userObj) return { success: true };
    if (userObj.role === 'owner') {
      return {
        success: false,
        error: 'Akun Pemilik (Owner) tidak dapat dihapus.'
      };
    }
    setUsers(prev => prev.filter(u => u.id !== id));
    return { success: true };
  };

  const addVariantGroup = (group: Omit<VariantGroup, 'id'>) => {
    const newGroup: VariantGroup = {
      ...group,
      id: `vg-${Date.now()}`
    };
    setVariantGroups(prev => [...prev, newGroup]);
  };

  const updateVariantGroup = (id: string, updatedFields: Partial<VariantGroup>) => {
    setVariantGroups(prev => prev.map(vg => vg.id === id ? { ...vg, ...updatedFields } : vg));
  };

  const deleteVariantGroup = (id: string): { success: boolean; error?: string } => {
    setVariantGroups(prev => prev.filter(vg => vg.id !== id));
    // Also remove assignments from products
    setProducts(prev => prev.map(p => {
      if (p.variantGroupAssignments) {
        return {
          ...p,
          variantGroupAssignments: p.variantGroupAssignments.filter(a => a.groupId !== id)
        };
      }
      return p;
    }));
    return { success: true };
  };

  const updatePOSSettings = (settings: Partial<POSSettings>) => {
    setPOSSettings(prev => ({ ...prev, ...settings }));
  };

  const updateWarehouseSettings = (settings: Partial<WarehouseSettings>) => {
    setWarehouseSettings(prev => ({ ...prev, ...settings }));
  };

  const getReceiptSettingsForBranch = (branchId: string): ReceiptSettings => {
    const branch = branches.find(b => b.id === branchId);
    if (!branch) return receiptSettings;
    
    const brand = brands.find(b => b.id === branch.brandId);
    const brandReceipt = brand?.receiptSettings;
    const branchReceipt = branch.receiptSettings;

    // If branch uses global settings (or default unconfigured), return merged global settings with branch identity
    if (branchReceipt?.useGlobalSettings !== false) {
      const globalMerged = {
        ...receiptSettings,
        ...(brandReceipt || {}),
        branchName: branch.name,
        address: branch.location || receiptSettings.address || '',
        phone: branch.phone || receiptSettings.phone || ''
      };
      if (!globalMerged.businessName && brand) {
        globalMerged.businessName = brand.name;
      }
      return globalMerged;
    }

    // Otherwise branch has custom override: global fallback -> brand customizer -> branch customizer
    const merged = {
      ...receiptSettings,
      ...(brandReceipt || {}),
      ...(branchReceipt || {})
    };

    // Fallback names if not specified
    if (!merged.businessName && brand) {
      merged.businessName = brand.name;
    }
    if (!merged.branchName && branch) {
      merged.branchName = branch.name;
    }

    return merged;
  };

  const updateReceiptSettings = (
    settings: Partial<ReceiptSettings>,
    targetType: 'global' | 'brand' | 'branch' = 'global',
    targetId?: string
  ) => {
    if (targetType === 'brand' && targetId) {
      setBrands(prev => prev.map(b => {
        if (b.id === targetId) {
          const currentReceipt = b.receiptSettings || {
            logo: '', businessName: b.name, branchName: '', address: '', phone: '', footer: '', taxInfo: '', qrisInfo: '', header: '', qrisImage: ''
          };
          return {
            ...b,
            receiptSettings: {
              ...currentReceipt,
              ...settings
            }
          };
        }
        return b;
      }));
    } else if (targetType === 'branch' && targetId) {
      setBranches(prev => prev.map(br => {
        if (br.id === targetId) {
          const currentReceipt = br.receiptSettings || {
            logo: '', businessName: '', branchName: br.name, address: br.location, phone: br.phone, footer: '', taxInfo: '', qrisInfo: '', header: '', qrisImage: ''
          };
          return {
            ...br,
            receiptSettings: {
              ...currentReceipt,
              ...settings
            }
          };
        }
        return br;
      }));
    } else {
      setReceiptSettings(prev => ({ ...prev, ...settings }));
    }
  };

  const updateQrOrderingSettings = (brandId: string, branchId: string, settings: Partial<CustomerOrderingSettings>) => {
    setQrOrderingSettingsList(prev => {
      const exists = prev.some(s => s.brandId === brandId && s.branchId === branchId);
      if (exists) {
        return prev.map(s => (s.brandId === brandId && s.branchId === branchId) ? { ...s, ...settings } : s);
      } else {
        return [...prev, { brandId, branchId, enableTableNumbers: true, ...settings } as CustomerOrderingSettings];
      }
    });
  };

  const updateQrViewSettings = (brandId: string, branchId: string, settings: Partial<CustomerViewSettings>) => {
    setQrViewSettingsList(prev => {
      const exists = prev.some(s => s.brandId === brandId && s.branchId === branchId);
      if (exists) {
        return prev.map(s => (s.brandId === brandId && s.branchId === branchId) ? { ...s, ...settings } : s);
      } else {
        return [...prev, {
          brandId,
          branchId,
          coverImage: '',
          logo: '',
          banner: '',
          welcomeMessage: 'Welcome',
          themeColor: '#10b981',
          featuredCategories: [],
          promotionalBanners: [],
          estimatedPrepTime: '10 mins',
          ...settings
        } as CustomerViewSettings];
      }
    });
  };

  const getQrOrderingSettingsForBranch = (brandId: string, branchId: string): CustomerOrderingSettings => {
    const exact = qrOrderingSettingsList.find(s => s.brandId === brandId && s.branchId === branchId);
    if (exact) return exact;
    const brandLevel = qrOrderingSettingsList.find(s => s.brandId === brandId && s.branchId === 'all');
    if (brandLevel) return brandLevel;
    return { brandId, branchId, enableTableNumbers: true };
  };

  const getQrViewSettingsForBranch = (brandId: string, branchId: string): CustomerViewSettings => {
    const exact = qrViewSettingsList.find(s => s.brandId === brandId && s.branchId === branchId);
    if (exact) return exact;
    const brandLevel = qrViewSettingsList.find(s => s.brandId === brandId && s.branchId === 'all');
    if (brandLevel) return brandLevel;
    
    return {
      brandId,
      branchId,
      coverImage: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=800&auto=format&fit=crop&q=80',
      logo: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=200&auto=format&fit=crop&q=80',
      banner: 'https://images.unsplash.com/photo-1498804103079-a6351b050096?w=600&auto=format&fit=crop&q=80',
      welcomeMessage: 'Selamat Datang di Toko Kami! Silakan pesan menu favorit Anda.',
      themeColor: '#10b981',
      featuredCategories: [],
      promotionalBanners: [],
      estimatedPrepTime: '10 menit'
    };
  };

  const resetDatabase = () => {
    if (selectedBrandId) {
      // 1. Filter out and reset active brand's data
      const otherIngredients = ingredients.filter(ing => ing.brandId !== selectedBrandId);
      const seedIngredients = INITIAL_INGREDIENTS.filter(ing => ing.brandId === selectedBrandId);
      const newIngredients = [...otherIngredients, ...seedIngredients];
      setIngredients(newIngredients);

      const otherPrep = prepRecipes.filter(pr => pr.brandId !== selectedBrandId);
      const seedPrep = INITIAL_PREP_RECIPES.filter(pr => pr.brandId === selectedBrandId);
      const newPrep = [...otherPrep, ...seedPrep];
      setPrepRecipes(newPrep);

      const otherProducts = products.filter(p => p.brandId !== selectedBrandId);
      const seedProducts = INITIAL_PRODUCTS.filter(p => p.brandId === selectedBrandId);
      const newProducts = [...otherProducts, ...seedProducts];
      setProducts(newProducts);

      const otherPurchases = purchases.filter(p => p.brandId !== selectedBrandId);
      const seedPurchases = INITIAL_PURCHASES.filter(p => p.brandId === selectedBrandId);
      const newPurchases = [...otherPurchases, ...seedPurchases];
      setPurchases(newPurchases);

      const otherExpenses = expenses.filter(e => e.brandId !== selectedBrandId);
      const seedExpenses = INITIAL_EXPENSES.filter(e => e.brandId === selectedBrandId);
      const newExpenses = [...otherExpenses, ...seedExpenses];
      setExpenses(newExpenses);

      const otherOrders = orders.filter(o => o.brandId !== selectedBrandId);
      const seedOrders = INITIAL_ORDERS.filter(o => o.brandId === selectedBrandId);
      const newOrders = [...otherOrders, ...seedOrders];
      setOrders(newOrders);

      const otherTransfers = transfers.filter(t => t.brandId !== selectedBrandId);
      const seedTransfers = INITIAL_TRANSFERS.filter(t => t.brandId === selectedBrandId);
      const newTransfers = [...otherTransfers, ...seedTransfers];
      setTransfers(newTransfers);

      const brandBranchIds = new Set(branches.filter(b => b.brandId === selectedBrandId).map(b => b.id));
      
      const otherAttendance = attendance.filter(a => !brandBranchIds.has(a.branchId));
      const seedAttendance = INITIAL_ATTENDANCE.filter(a => brandBranchIds.has(a.branchId));
      setAttendance([...otherAttendance, ...seedAttendance]);

      const otherShifts = shifts.filter(s => !brandBranchIds.has(s.branchId));
      const seedShifts = INITIAL_SHIFTS.filter(s => brandBranchIds.has(s.branchId));
      setShifts([...otherShifts, ...seedShifts]);

      const brandUserIds = new Set(users.filter(u => u.brandId === selectedBrandId).map(u => u.id));

      const otherRules = salaryRules.filter(r => !brandUserIds.has(r.userId));
      const seedRules = INITIAL_SALARY_RULES.filter(r => brandUserIds.has(r.userId));
      setSalaryRules([...otherRules, ...seedRules]);

      const otherSlips = payrollSlips.filter(s => s.brandId !== selectedBrandId);
      const seedSlips = INITIAL_PAYROLL_SLIPS.filter(s => s.brandId === selectedBrandId);
      setPayrollSlips([...otherSlips, ...seedSlips]);

      const otherTx = inventoryTransactions.filter(tx => tx.brandId !== selectedBrandId);
      setInventoryTransactions(otherTx);

      const defaultCats = [
        { id: 'mc-1', name: 'Produce', description: 'Buah segar (Jeruk, Lemon)' },
        { id: 'mc-2', name: 'Water', description: 'Air minum & galon' },
        { id: 'mc-3', name: 'Tea', description: 'Daun teh berkualitas' },
        { id: 'mc-4', name: 'Ingredients', description: 'Bahan perasa & pemanis' },
        { id: 'mc-5', name: 'Beverages', description: 'Minuman kemasan' },
        { id: 'mc-6', name: 'Packaging', description: 'Kemasan, gelas & sedotan' },
        { id: 'mc-7', name: 'Toppings', description: 'Topping tambahan' }
      ];
      const otherCategories = materialCategories.filter(cat => cat.brandId !== selectedBrandId);
      const seedCategories = defaultCats.map(c => ({ ...c, id: `${c.id}-${selectedBrandId}`, brandId: selectedBrandId }));
      const newCategories = [...otherCategories, ...seedCategories];
      setMaterialCategories(newCategories);

      localStorage.setItem('bos_ingredients', JSON.stringify(newIngredients));
      localStorage.setItem('bos_prep_recipes', JSON.stringify(newPrep));
      localStorage.setItem('bos_products', JSON.stringify(newProducts));
      localStorage.setItem('bos_purchases', JSON.stringify(newPurchases));
      localStorage.setItem('bos_expenses', JSON.stringify(newExpenses));
      localStorage.setItem('bos_orders', JSON.stringify(newOrders));
      localStorage.setItem('bos_transfers', JSON.stringify(newTransfers));
      localStorage.setItem('bos_inventory_transactions', JSON.stringify(otherTx));
      localStorage.setItem('bos_material_categories', JSON.stringify(newCategories));
    } else {
      // Global full reset
      localStorage.removeItem('bos_current_user');
      localStorage.removeItem('bos_brands');
      localStorage.removeItem('bos_branches');
      localStorage.removeItem('bos_warehouses');
      localStorage.removeItem('bos_categories');
      localStorage.removeItem('bos_purchases');
      localStorage.removeItem('bos_ingredients');
      localStorage.removeItem('bos_prep_recipes');
      localStorage.removeItem('bos_products');
      localStorage.removeItem('bos_expenses');
      localStorage.removeItem('bos_orders');
      localStorage.removeItem('bos_transfers');
      localStorage.removeItem('bos_attendance');
      localStorage.removeItem('bos_shifts');
      localStorage.removeItem('bos_users');
      localStorage.removeItem('bos_salary_rules');
      localStorage.removeItem('bos_payroll_slips');
      localStorage.removeItem('bos_variant_groups');
      localStorage.removeItem('bos_pos_settings');
      localStorage.removeItem('bos_receipt_settings');
      localStorage.removeItem('bos_inventory_transactions');
      localStorage.removeItem('bos_material_categories');

      setCurrentUser(null);
      setBrands(INITIAL_BRANDS);
      setBranches(INITIAL_BRANCHES);
      setWarehouses(INITIAL_WAREHOUSES);
      setCategories(INITIAL_CATEGORIES);
      setPurchases(INITIAL_PURCHASES);
      setIngredients(INITIAL_INGREDIENTS);
      setPrepRecipes(INITIAL_PREP_RECIPES);
      setProducts(INITIAL_PRODUCTS);
      setExpenses(INITIAL_EXPENSES);
      setOrders(INITIAL_ORDERS);
      setTransfers(INITIAL_TRANSFERS);
      setAttendance(INITIAL_ATTENDANCE);
      setShifts(INITIAL_SHIFTS);
      setUsers(INITIAL_USERS);
      setSalaryRules(INITIAL_SALARY_RULES);
      setPayrollSlips(INITIAL_PAYROLL_SLIPS);
      setVariantGroups(INITIAL_VARIANT_GROUPS);
      setInventoryTransactions([]);
      setPOSSettings({
        showProductCost: false,
        showInventoryAlerts: true,
        enableDiscounts: true,
        enableManualPrice: false,
        enableOrderNotes: true,
        enableReceiptPrinting: true,
        enableQRIS: true,
        defaultPaymentMethod: 'CASH',
        receiptHeader: 'BOS MSME Kopi',
        receiptFooter: 'Terima kasih atas kunjungan Anda!',
        showBusinessInfo: true,
        cashierInterfaceMode: 'grid'
      });
      setReceiptSettings({
        logo: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=100',
        businessName: 'BOS MSME Group',
        branchName: 'Cabang Utama Denpasar',
        address: 'Jl. Teuku Umar No. 100, Denpasar, Bali',
        phone: '081123456789',
        footer: 'Hubungi kami untuk waralaba / kritik & saran.',
        taxInfo: 'Pajak PB1 10% Terhitung',
        qrisInfo: 'Dinamis via Midtrans / QRIS'
      });
    }
  };

  const resetOperationalData = () => {
    if (selectedBrandId) {
      // Clear active brand's operational data only
      const newOrders = orders.filter(o => o.brandId !== selectedBrandId);
      const newPurchases = purchases.filter(p => p.brandId !== selectedBrandId);
      const newExpenses = expenses.filter(e => e.brandId !== selectedBrandId);
      const newTransfers = transfers.filter(t => t.brandId !== selectedBrandId);
      const newTx = inventoryTransactions.filter(tx => tx.brandId !== selectedBrandId);
      const newSlips = payrollSlips.filter(s => s.brandId !== selectedBrandId);

      const brandBranchIds = new Set(branches.filter(b => b.brandId === selectedBrandId).map(b => b.id));
      const newAttendance = attendance.filter(a => !brandBranchIds.has(a.branchId));
      const newShifts = shifts.filter(s => !brandBranchIds.has(s.branchId));

      // Reset ingredient stocks to 0 for active brand
      const newIngredients = ingredients.map(ing => {
        if (ing.brandId === selectedBrandId) {
          return { ...ing, stocks: {} };
        }
        return ing;
      });

      // Reset prep recipe stocks to 0 and clear production logs for active brand
      const newPrepRecipes = prepRecipes.map(pr => {
        if (pr.brandId === selectedBrandId) {
          return { ...pr, stocks: {}, productions: [] };
        }
        return pr;
      });

      setOrders(newOrders);
      setPurchases(newPurchases);
      setExpenses(newExpenses);
      setTransfers(newTransfers);
      setInventoryTransactions(newTx);
      setPayrollSlips(newSlips);
      setAttendance(newAttendance);
      setShifts(newShifts);
      setIngredients(newIngredients);
      setPrepRecipes(newPrepRecipes);

      localStorage.setItem('bos_orders', JSON.stringify(newOrders));
      localStorage.setItem('bos_purchases', JSON.stringify(newPurchases));
      localStorage.setItem('bos_expenses', JSON.stringify(newExpenses));
      localStorage.setItem('bos_transfers', JSON.stringify(newTransfers));
      localStorage.setItem('bos_inventory_transactions', JSON.stringify(newTx));
      localStorage.setItem('bos_payroll_slips', JSON.stringify(newSlips));
      localStorage.setItem('bos_attendance', JSON.stringify(newAttendance));
      localStorage.setItem('bos_shifts', JSON.stringify(newShifts));
      localStorage.setItem('bos_ingredients', JSON.stringify(newIngredients));
      localStorage.setItem('bos_prep_recipes', JSON.stringify(newPrepRecipes));
    } else {
      // Clear global operational & transactional data across all brands
      const newOrders: Order[] = [];
      const newPurchases: PurchaseEntry[] = [];
      const newExpenses: Expense[] = [];
      const newTransfers: TransferOrder[] = [];
      const newTx: InventoryTransaction[] = [];
      const newSlips: PayrollSlip[] = [];
      const newAttendance: Attendance[] = [];
      const newShifts: Shift[] = [];

      // Reset all inventory balances to zero while keeping raw material and prep recipe definitions intact
      const newIngredients = ingredients.map(ing => ({ ...ing, stocks: {} }));
      const newPrepRecipes = prepRecipes.map(pr => ({ ...pr, stocks: {}, productions: [] }));

      setOrders(newOrders);
      setPurchases(newPurchases);
      setExpenses(newExpenses);
      setTransfers(newTransfers);
      setInventoryTransactions(newTx);
      setPayrollSlips(newSlips);
      setAttendance(newAttendance);
      setShifts(newShifts);
      setIngredients(newIngredients);
      setPrepRecipes(newPrepRecipes);

      localStorage.setItem('bos_orders', JSON.stringify(newOrders));
      localStorage.setItem('bos_purchases', JSON.stringify(newPurchases));
      localStorage.setItem('bos_expenses', JSON.stringify(newExpenses));
      localStorage.setItem('bos_transfers', JSON.stringify(newTransfers));
      localStorage.setItem('bos_inventory_transactions', JSON.stringify(newTx));
      localStorage.setItem('bos_payroll_slips', JSON.stringify(newSlips));
      localStorage.setItem('bos_attendance', JSON.stringify(newAttendance));
      localStorage.setItem('bos_shifts', JSON.stringify(newShifts));
      localStorage.setItem('bos_ingredients', JSON.stringify(newIngredients));
      localStorage.setItem('bos_prep_recipes', JSON.stringify(newPrepRecipes));
    }
  };

  const developmentReset = resetOperationalData;

  return (
    <StateContext.Provider value={{
      currentUser,
      brands,
      branches,
      warehouses,
      categories,
      purchases,
      ingredients,
      prepRecipes,
      products,
      expenses,
      orders,
      transfers,
      attendance,
      shifts,
      users,
      salaryRules,
      payrollSlips,
      variantGroups,
      inventoryTransactions,
      materialCategories,
      unitsOfMeasurement,
      logInventoryTransaction,
      posSettings,
      businessTimezone: activeBusinessTz,
      workingDate,
      workingDateFormatted,
      workingDateParts,
      workingTimezoneAbbrev,
      workingDateWithTz,
      formatDateInBusinessTz: formatDateInBusinessTzContext,
      receiptSettings,
      
      addPrepRecipe,
      updatePrepRecipe,
      deletePrepRecipe,
      producePrepRecipe,
      
      addVariantGroup,
      updateVariantGroup,
      deleteVariantGroup,

      login,
      logout,
      clockIn,
      clockOut,
      updateOpeningCash,
      addOrder,
      addExpense,
      updateExpense,
      approveExpense,
      rejectExpense,
      
      addMaterialCategory,
      updateMaterialCategory,
      deleteMaterialCategory,
      addUnitOfMeasurement,
      updateUnitOfMeasurement,
      deleteUnitOfMeasurement,
      adjustStock,
      stockIn,
      stockOut,
      createTransfer,
      updateTransferStatus,
      
      addBrand,
      updateBrand,
      deleteBrand,
      addBranch,
      updateBranch,
      deleteBranch,
      addWarehouse,
      deleteWarehouse,
      addCategory,
      deleteCategory,
      addUser,
      updateUser,
      deleteUser,
      
      addProduct,
      updateProduct,
      deleteProduct,
      
      addPurchaseEntry,
      deletePurchase,
      deleteExpense,
      
      addIngredient,
      updateIngredient,
      deleteIngredient,

      addSalaryRule,
      generatePayrollSlips,
      updatePayrollSlipStatus,
      updatePayrollSlip,
      deleteSalaryRule,
      deletePayrollSlip,
      deleteTransfer,
      updatePOSSettings,
      warehouseSettings,
      updateWarehouseSettings,
      getReceiptSettingsForBranch,
      
      qrOrderingSettingsList,
      qrViewSettingsList,
      updateQrOrderingSettings,
      updateQrViewSettings,
      getQrOrderingSettingsForBranch,
      getQrViewSettingsForBranch,
      
      addQrOrder,
      updateQrOrderStatus,
      
      resetDatabase,
      resetOperationalData,
      developmentReset,
      selectedBrandId,
      setSelectedBrandId,

      // Offline Mode Engine
      isOnline,
      isOffline,
      isForceOffline,
      setIsForceOffline,
      offlineQueue,
      lastSyncTime,
      syncOfflineData,
      clearOfflineQueue,

      // Super Admin & Multi-Tenant Platform State
      tenants,
      subscriptionPlans,
      billingInvoices,
      supportTickets,
      supportChannels,
      faqs,
      troubleshootingGuides,
      announcements,
      superAdminAuditLogs,
      systemSettings,
      whiteLabelConfig,
      securityConfig,
      superAdminAccounts,

      // Super Admin Actions & Secure Administrative Tools
      addSuperAdminAccount,
      updateSuperAdminAccount,
      deleteSuperAdminAccount,
      resetTenantOwnerPassword,
      sendTenantNotification,
      retryFailedBroadcastDeliveries,
      getTenantSummaryData,
      addTenant,
      updateTenantStatus,
      updateTenantPlan,
      deleteTenant,
      addSubscriptionPlan,
      updateSubscriptionPlan,
      deleteSubscriptionPlan,
      reorderSubscriptionPlans,
      duplicateSubscriptionPlan,
      bulkMigrateTenantsPlan,
      addAnnouncement,
      updateAnnouncement,
      deleteAnnouncement,
      duplicateAnnouncement,
      publishAnnouncement,
      archiveAnnouncement,
      acknowledgeAnnouncement,

      // Support & Ticket Actions
      createSupportTicket,
      replySupportTicket,
      updateTicketStatus,
      updateTicketPriority,
      assignTicketAgent,

      // Support Channel Management
      addSupportChannel,
      updateSupportChannel,
      deleteSupportChannel,
      reorderSupportChannels,

      addSuperAdminAuditLog,
      updateSystemSettings,
      updateWhiteLabelConfig,
      updateSecurityConfig,
      triggerSystemBackup
    }}>
      {children}
    </StateContext.Provider>
  );
};

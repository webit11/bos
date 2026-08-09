/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Role = 'superadmin' | 'owner' | 'manager' | 'warehouse' | 'cashier';

export interface Brand {
  id: string;
  name: string;
  logo?: string;
  description?: string;
  status?: 'active' | 'inactive';
  receiptSettings?: ReceiptSettings;
}

export interface MaterialCategory {
  id: string;
  name: string;
  description?: string;
  brandId?: string;
}

export interface UnitOfMeasurement {
  id: string;
  name: string;
  description?: string;
}

export interface Warehouse {
  id: string;
  brandId: string;
  name: string;
  location: string;
  assignedBranchId: string; // The branch this warehouse belongs or is assigned to
  supervisorName?: string;
  locationType?: 'warehouse';
}

export interface Category {
  id: string;
  brandId: string;
  name: string;
  description?: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  password?: string; // stored for simulation of password reset
  name: string;
  role: Role;
  brandId: string; // "all" for owner, specific id for others
  branchId: string; // "all" for owner, specific id for others
  avatar: string;
  isClockedIn: boolean;
  currentShiftId?: string;
  status: 'active' | 'inactive'; // activate/deactivate
  phone?: string;
  branchIds?: string[]; // for multi-branch support, e.g. for managers
  warehouseId?: string;  // assigned warehouse
  warehouseIds?: string[]; // for multi-warehouse support (e.g. managers/staff)
  shift?: string;        // shift details, e.g., 'Pagi', 'Malam'
  salaryType?: 'monthly' | 'daily' | 'hourly'; // salary type
  employmentStatus?: 'Full-time' | 'Part-time' | 'Contract' | 'Daily'; // employment status
  baseSalary?: number;   // operational salary base rate
}

export interface Branch {
  id: string;
  brandId: string;
  name: string;
  location: string;
  phone: string;
  managerName?: string;
  status?: 'active' | 'inactive';
  warehouseId?: string;
  receiptSettings?: ReceiptSettings;
  locationType?: 'branch';
}

export interface Ingredient {
  id: string;
  brandId: string;
  name: string;
  category: string;
  unit: string;
  purchaseUnit?: string;
  purchasePrice?: number;
  purchaseQuantity?: number;
  minStock: number;
  costPerUnit: number;
  stocks: { [locationId: string]: number };
  status?: 'active' | 'inactive';
  notes?: string;
}

export interface RecipeItem {
  ingredientId: string;
  qty: number; // quantity needed (e.g., 18 for espresso g, 150 for milk ml)
  type?: 'raw' | 'prep'; // 'raw' for raw material, 'prep' for semi-finished prep recipe
}

export interface PrepRecipeIngredient {
  ingredientId: string; // raw material ingredient ID
  qty: number;
}

export interface PrepRecipeProduction {
  id: string;
  branchId: string;
  qtyProduced: number;
  timestamp: string;
  operatorName: string;
}

export interface PrepRecipe {
  id: string;
  brandId: string;
  name: string;
  outputQty: number; // formula output amount, e.g. 7000
  outputUnit: string; // formula output unit, e.g. ml
  ingredients: PrepRecipeIngredient[];
  stocks: { [locationId: string]: number }; // branchId -> stock level
  productions: PrepRecipeProduction[];
}

export interface ProductVariant {
  name: string;
  priceModifier: number; // e.g., +Rp 2.000
}

export interface ProductTopping {
  id: string;
  name: string;
  price: number; // e.g. Rp 3.000
  ingredientId?: string; // auto-deduct this ingredient when topping selected
  qty?: number;
}

export interface VariantOption {
  id: string;
  name: string;
  priceModifier: number;
  status: 'active' | 'inactive';
}

export interface VariantGroup {
  id: string;
  brandId: string;
  name: string; // e.g., "Size", "Toppings"
  selectionType: 'single' | 'multiple';
  isRequired: boolean;
  options: VariantOption[];
}

export interface ProductVariantGroupAssignment {
  groupId: string;
  isRequired: boolean;
  order: number;
  defaultOptionId?: string;
}

export interface Product {
  id: string;
  brandId: string;
  name: string;
  category: string; // Category Name or Category ID
  price: number; // Base selling price
  cost: number; // Base COGS (calculated from recipe BOM)
  image: string;
  recipe: RecipeItem[];
  variants: ProductVariant[];
  toppings: ProductTopping[];
  status: 'active' | 'inactive';
  variantGroupAssignments?: ProductVariantGroupAssignment[];
}

export type InventoryTxType = 
  | 'stock_in' 
  | 'stock_out' 
  | 'adjustment' 
  | 'waste' 
  | 'transfer_sent' 
  | 'transfer_received' 
  | 'stock_opname';

export interface InventoryTransaction {
  id: string;
  brandId: string;
  branchId: string; // branch or warehouse ID
  ingredientId: string;
  type: InventoryTxType;
  qty: number; // change quantity (positive or negative)
  timestamp: string;
  notes: string;
  operatorName: string;
}

export type TransferStatus = 'draft' | 'sent' | 'received' | 'completed';

export interface TransferItem {
  ingredientId: string;
  qty: number;
  type?: 'raw' | 'prep';
}

export interface TransferOrder {
  id: string;
  transferNo: string;
  brandId: string;
  fromBranchId: string; // branch or warehouse ID
  toBranchId: string; // branch or warehouse ID
  items: TransferItem[];
  status: TransferStatus;
  timestamp: string;
  notes: string;
  operatorName: string;
}

export type ExpenseCategory = 
  | 'Listrik' 
  | 'Air' 
  | 'Internet' 
  | 'Sewa' 
  | 'Transportasi' 
  | 'Perlengkapan' 
  | 'Pemeliharaan' 
  | 'Payroll'
  | 'Lainnya'
  | 'Ice & Water Gallons'
  | 'Electricity'
  | 'Cleaning'
  | 'Manager Salary'
  | 'Marketing'
  | 'Taxes'
  | 'Warehouse Rent'
  | 'Hosting & Software'
  | 'Administration'
  | 'Operational Supplies';

export interface Expense {
  id: string;
  brandId: string;
  branchId: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  notes: string;
  status: 'pending' | 'approved' | 'rejected';
  requestedBy: string;
  approvedBy?: string;
  approvalDate?: string;
  receiptPhoto?: string;
  scope?: 'branch' | 'warehouse' | 'owner';
  approvalNotes?: string;
}

export interface Attendance {
  id: string;
  userId: string;
  userName: string;
  role: Role;
  brandId: string;
  branchId: string;
  type: 'clock_in' | 'clock_out';
  timestamp: string;
  photo: string; // Base64 capture or mock image URL
  latitude: number;
  longitude: number;
  address: string;
  device: string;
  notes?: string;
  isOffline?: boolean;
  syncStatus?: 'synced' | 'pending';
}

export interface Shift {
  id: string;
  userId: string;
  userName: string;
  brandId: string;
  branchId: string;
  startTime: string;
  endTime?: string;
  startSelfie: string;
  endSelfie?: string;
  startGps: {
    lat: number;
    lng: number;
    address: string;
  };
  endGps?: {
    lat: number;
    lng: number;
    address: string;
  };
  expectedCash: number; // expected in drawer based on transactions
  openingCash?: number; // modal kas awal
  actualCash?: number; // actual counted by cashier
  difference?: number; // actualCash - expectedCash
  notes?: string;
  status: 'open' | 'closed';
  isOffline?: boolean;
  syncStatus?: 'synced' | 'pending';
}

export interface OrderItem {
  id: string; // Unique item ID for cart item matching variant/toppings
  productId: string;
  productName: string;
  qty: number;
  price: number; // Final unit price with variant & toppings
  selectedVariant?: string;
  selectedToppings: { name: string; price: number }[];
  selectedVariantOptions?: { groupName: string; optionName: string; priceModifier: number }[];
  notes?: string;
}

export interface Order {
  id: string;
  orderNo: string;
  brandId: string;
  branchId: string;
  cashierId: string;
  cashierName: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: 'CASH' | 'QRIS';
  timestamp: string;
  cashPaid?: number; // for CASH
  change?: number; // for CASH
  status?: string;
  invoiceNo?: string;
  customerName?: string;
  notes?: string;
  isQrOrder?: boolean;
  tableNumber?: string;
  qrId?: string;
  customerSessionId?: string;
  paymentStatus?: 'unpaid' | 'paid';
  stockDeducted?: boolean;
  stockRestored?: boolean;
  addedToShift?: boolean;
  isOffline?: boolean;
  syncStatus?: 'synced' | 'pending';
}

export interface PurchaseEntry {
  id: string;
  brandId: string;
  branchId: string;
  warehouseId: string;
  purchaseDate: string;
  category: string;
  name: string;
  qty: number;
  unit: string;
  cost: number;
  receiptPhoto?: string;
  notes?: string;
  operatorName: string;
  timestamp: string;
}

export interface SalaryRule {
  id: string;
  userId: string;
  type: 'monthly' | 'daily' | 'hourly';
  baseRate: number;
  overtimeRate: number;
  lateDeductionRate: number;
  bonus: number;
  allowance?: number;
  status?: 'active' | 'inactive';

  // Dynamic Payroll Scheme Settings
  standardWorkingDays?: number; // e.g. 22 or 26 days
  workingHoursPerDay?: number;  // e.g. 8 hours
  shiftSchedule?: string;       // e.g. '09:00 - 17:00'
  minWorkingHours?: number;     // e.g. 4 hours minimum daily or guarantee
  maxDailyHours?: number;       // e.g. 10 hours maximum daily cap
  gracePeriodMinutes?: number;  // Grace period e.g. 15 minutes
  lateDeductionType?: 'fixed' | 'proportional'; // Fixed rate vs proportional per min
  overtimeRounding?: 'exact' | '15min' | '30min'; // Rounding policy
  unpaidLeaveDays?: number;     // Unpaid leave deduction count
}

export interface PayrollSlip {
  id: string;
  brandId: string;
  branchId: string;
  userId: string;
  userName: string;
  role: string;
  month: string;
  baseSalary: number;
  overtimePay: number;
  deductions: number;
  bonus: number;
  allowance?: number;
  adjustments: number;
  adjustmentNotes?: string;
  totalSalary: number;
  workingDays: number;
  workingHours: number;
  overtimeHours: number;
  lateCount: number;
  status: 'draft' | 'reviewed' | 'paid' | 'pending' | 'approved' | 'cancelled';
  needsRecalculation?: boolean;
  generatedDate: string;
  paymentMethod?: 'Cash' | 'Bank Transfer';
  paymentDate?: string;
  paymentNotes?: string;
  proofPhoto?: string;
}

export interface WarehouseSettings {
  dailyTargetSalesCups: number;
  minStockCoverageDays: number;
  criticalStockAlertLevelDays: number;
}

export interface POSSettings {
  showProductCost: boolean;
  showInventoryAlerts: boolean;
  enableDiscounts: boolean;
  enableManualPrice: boolean;
  enableOrderNotes: boolean;
  enableReceiptPrinting: boolean;
  enableQRIS: boolean;
  defaultPaymentMethod: 'CASH' | 'QRIS';
  receiptFooter: string;
  receiptHeader: string;
  showBusinessInfo: boolean;
  cashierInterfaceMode: 'grid' | 'list';
  posHistoryRetention?: '7' | '30' | '90' | '180' | '365' | 'all';
  businessTimezone?: string;
}

export type QRCodeType = 'qris_image' | 'website' | 'digital_menu' | 'google_review' | 'whatsapp' | 'instagram' | 'facebook' | 'tiktok' | 'custom_url';
export type QRCodePosition = 'top' | 'bottom';
export type QRCodeSize = 'small' | 'medium' | 'large';

export interface CustomQRCodeConfig {
  id: string;
  type: QRCodeType;
  label: string;
  urlOrImage: string; // URL string or base64 image data
  enabled: boolean;
  position: QRCodePosition; // 'top' | 'bottom'
  size: QRCodeSize; // 'small' | 'medium' | 'large'
}

export interface ReceiptSettings {
  logo: string;
  businessName: string;
  branchName: string;
  address: string;
  phone: string;
  footer: string;
  taxInfo: string;
  qrisInfo: string;
  header?: string;
  qrisImage?: string;
  paperWidth?: '58mm' | '80mm';
  showLogo?: boolean;
  showTaxInfo?: boolean;
  showQRIS?: boolean;
  showCashierName?: boolean;
  showCustomerCopy?: boolean;
  useGlobalSettings?: boolean;
  qrCodes?: CustomQRCodeConfig[];
}

export interface CustomerOrderingSettings {
  brandId: string;
  branchId: string;
  enableTableNumbers: boolean;
  enableSound?: boolean;
  selectedSound?: 'bell' | 'chime' | 'ding' | 'digital';
  customSoundAudio?: string; // base64 or audio URL
  repeatCount?: '1x' | '2x' | '3x' | 'until_opened';
}

export interface CustomerViewSettings {
  brandId: string;
  branchId: string;
  coverImage?: string;
  logo?: string;
  banner?: string;
  welcomeMessage?: string;
  themeColor?: string;
  featuredCategories?: string[];
  promotionalBanners?: string[];
  estimatedPrepTime?: string;
  recommendationMode?: 'auto' | 'manual';
  recommendedProductIds?: string[];
}

export interface OfflineQueueItem {
  id: string;
  type: 'order' | 'attendance' | 'shift' | 'expense' | 'inventory';
  timestamp: string;
  details: string;
  entityId: string;
  status: 'pending' | 'synced';
}

// Super Admin & Multi-Tenant Platform Interfaces
export interface TenantCompany {
  id: string;
  name: string;
  ownerName: string;
  ownerEmail: string;
  phone: string;
  subdomain: string;
  customDomain?: string;
  planId: string; // 'plan-free' | 'plan-starter' | 'plan-pro' | 'plan-enterprise'
  planName: string;
  status: 'active' | 'suspended' | 'trial' | 'expired' | 'canceled';
  createdAt: string;
  expiredAt: string;
  storageUsedGb: number;
  activeUsersCount: number;
  brandCount: number;
  branchCount: number;
  warehouseCount: number;
  monthlyTransactions: number;
  logoUrl?: string;
  notes?: string;
}

export interface PlanFeatureLimits {
  maxBrands: number;
  maxBranches: number;
  maxWarehouses: number;
  maxEmployees: number;
  storageLimitGb: number;
  maxMonthlyTransactions: number;
  maxMonthlyApiRequests?: number;
  qrOrdering: boolean;
  voiceOrder?: boolean;
  biAnalytics: boolean;
  advancedPayroll: boolean;
  customReceipt: boolean;
  multiWarehouse: boolean;
  apiAccess: boolean;
  whiteLabeling: boolean;
  posAdvanced?: boolean;
  inventoryManagement?: boolean;
  aiFeatures?: boolean;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  description: string;
  priceMonthly: number;
  priceYearly: number;
  trialDays?: number;
  badge?: string;
  isPopular?: boolean;
  limits: PlanFeatureLimits;
  status: 'active' | 'archived' | 'inactive';
}

export interface BillingInvoice {
  id: string;
  invoiceNumber: string;
  tenantId: string;
  tenantName: string;
  planName: string;
  amount: number;
  billingCycle: 'monthly' | 'yearly';
  status: 'paid' | 'pending' | 'overdue' | 'refunded';
  invoiceDate: string;
  dueDate: string;
  paidDate?: string;
  paymentMethod: 'credit_card' | 'bank_transfer' | 'qris_enterprise' | 'manual';
  downloadUrl?: string;
}

export interface SupportChannel {
  id: string;
  channelName: string;
  type: 'whatsapp' | 'zalo' | 'telegram' | 'messenger' | 'instagram' | 'email' | 'website' | 'livechat' | 'phone' | 'custom';
  contactUrl: string;
  icon?: string;
  displayOrder: number;
  isActive: boolean;
  description?: string;
  businessHours?: string;
  responseTimeEstimate?: string;
}

export interface SupportTicketAttachment {
  id: string;
  name: string;
  url: string;
  type: 'image' | 'pdf' | 'log' | 'file';
  size?: string;
}

export interface SupportTicketMessage {
  id: string;
  sender: 'tenant' | 'superadmin' | 'agent';
  senderName: string;
  senderRole?: string;
  senderAvatar?: string;
  text: string;
  timestamp: string;
  isInternalNote?: boolean;
  attachments?: SupportTicketAttachment[];
}

export interface SupportTicketHistoryItem {
  id: string;
  timestamp: string;
  actorName: string;
  action: string;
  details?: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  tenantId: string;
  tenantName: string;
  requesterName: string;
  requesterEmail: string;
  requesterPhone?: string;
  requesterRole?: string;
  subject: string;
  priority: 'low' | 'medium' | 'high' | 'urgent' | 'critical';
  status: 'open' | 'pending' | 'in_progress' | 'resolved' | 'closed';
  category: 'billing' | 'technical' | 'feature_request' | 'account' | 'hardware' | 'other';
  assignedAgent?: string;
  createdAt: string;
  updatedAt: string;
  messages: SupportTicketMessage[];
  history?: SupportTicketHistoryItem[];
  deviceInfo?: {
    browser?: string;
    os?: string;
    screenResolution?: string;
    appVersion?: string;
    tenantId?: string;
  };
}

export interface FAQItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}

export interface TroubleshootingGuideItem {
  id: string;
  title: string;
  category: string;
  steps: string[];
  recommendedSolution: string;
}

export interface AnnouncementReadLog {
  userId: string;
  userName: string;
  tenantId?: string;
  tenantName?: string;
  role?: string;
  readAt: string;
  acknowledged?: boolean;
  acknowledgedAt?: string;
}

export interface BroadcastDeliveryItem {
  id: string;
  tenantId: string;
  tenantName: string;
  ownerEmail: string;
  channel: 'in_app' | 'email' | 'both';
  status: 'delivered' | 'failed' | 'pending' | 'opened' | 'clicked';
  sentAt: string;
  openedAt?: string;
  clickedAt?: string;
  failureReason?: string;
  retryCount: number;
}

export interface BroadcastDeliverySummary {
  totalRecipients: number;
  deliveredCount: number;
  failedCount: number;
  openRatePercent: number;
  clickRatePercent: number;
}

export interface BroadcastDeliveryHistory {
  id: string;
  timestamp: string;
  action: string;
  status: 'success' | 'failed' | 'scheduled' | 'retried';
  details: string;
  actorName: string;
}

export interface Announcement {
  id: string;
  title: string;
  subtitle?: string;
  content: string;
  targetAudience: 'all' | 'trial_users' | 'active_paid' | 'expired_subs' | 'plan_free' | 'plan_starter' | 'plan_pro' | 'plan_enterprise' | 'specific_tenant' | 'selected_plans' | 'individual_tenant';
  targetRoles?: ('superadmin' | 'owner' | 'manager' | 'cashier' | 'warehouse')[];
  targetTenantId?: string;
  targetTenantIds?: string[];
  targetPlans?: string[];
  bannerType: 'info' | 'warning' | 'feature_update' | 'maintenance' | 'new_release' | 'billing' | 'security_alert' | 'promotion';
  status: 'published' | 'draft' | 'scheduled' | 'archived' | 'expired';
  publishedAt: string;
  scheduledAt?: string;
  expiresAt?: string;
  priority?: 'low' | 'medium' | 'high' | 'critical';
  isSticky?: boolean;
  requireAcknowledgment?: boolean;
  customColor?: string;
  imageUrl?: string;
  videoUrl?: string;
  actionUrl?: string;
  actionText?: string;
  releaseNotes?: string[];
  createdByName: string;
  readCount?: number;
  acknowledgmentCount?: number;
  readLogs?: AnnouncementReadLog[];
  updatedAt?: string;
  
  // Real-Time Email & Broadcast Extensions
  deliveryChannel?: 'in_app' | 'email' | 'both';
  deliverySummary?: BroadcastDeliverySummary;
  deliveries?: BroadcastDeliveryItem[];
  deliveryHistory?: BroadcastDeliveryHistory[];
}

export interface SuperAdminAuditLog {
  id: string;
  timestamp: string;
  adminName: string;
  adminEmail: string;
  adminRole?: string;
  action: string;
  target: string;
  tenantName?: string;
  tenantId?: string;
  entityType?: 'Tenant' | 'SubscriptionPlan' | 'User' | 'SystemSettings' | 'Security' | 'Database' | 'Auth' | 'Billing' | 'API';
  entityId?: string;
  ipAddress: string;
  details: string;
  severity: 'info' | 'warning' | 'danger' | 'critical';
  status?: 'success' | 'failed' | 'pending' | 'unauthorized';
  requestId?: string;
  userAgent?: string;
  browser?: string;
  os?: string;
  location?: string;
  apiEndpoint?: string;
  sessionId?: string;
  beforeValue?: Record<string, any> | string;
  afterValue?: Record<string, any> | string;
  timeline?: {
    time: string;
    event: string;
    status?: 'success' | 'failed' | 'info' | 'warning';
    note?: string;
  }[];
}

export interface SystemSettings {
  platformName: string;
  companyLegalName: string;
  supportEmail: string;
  maintenanceMode: boolean;
  allowNewSignups: boolean;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  storageProvider: 'local' | 's3' | 'gcs';
  storageBucketName: string;
  paymentGatewayKey: string;
  defaultTrialDays: number;
  autoBackupIntervalHours: number;
}

export interface WhiteLabelConfig {
  appName: string;
  companyTitle: string;
  logoUrl: string;
  faviconUrl: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  customCss: string;
  supportPortalUrl: string;
  loginBgUrl: string;
  emailHeaderBanner: string;
  
  // Platform Identity
  shortName?: string;
  tagline?: string;
  companyLegalName?: string;
  
  // Brand Assets
  darkLogoUrl?: string;
  loginLogoUrl?: string;
  emailLogoUrl?: string;
  appIconUrl?: string;
  splashScreenUrl?: string;
  
  // Color & Theme
  successColor?: string;
  warningColor?: string;
  dangerColor?: string;
  backgroundColor?: string;
  sidebarTheme?: 'dark' | 'light' | 'brand';
  buttonStyle?: 'rounded' | 'pill' | 'square';
  fontFamily?: string;
  
  // Domain & White-Label
  customDomain?: string;
  defaultSubdomain?: string;
  sslStatus?: 'active' | 'pending' | 'provisioning';
  defaultTenantUrlPattern?: string;
  allowTenantCustomCname?: boolean;
  
  // Login Experience
  welcomeTitle?: string;
  welcomeMessage?: string;
  footerText?: string;
  copyrightText?: string;
  termsUrl?: string;
  privacyUrl?: string;
  
  // Email Branding
  emailSenderName?: string;
  emailSenderEmail?: string;
  emailLogoUrlHeader?: string;
  emailFooterText?: string;
  emailSignature?: string;
  
  // Document Branding
  invoiceLogoUrl?: string;
  pdfHeaderTitle?: string;
  pdfFooterText?: string;
  reportWatermark?: string;
  receiptLogoUrl?: string;
  receiptHeaderText?: string;
  
  // Mobile App Branding
  mobileAppName?: string;
  mobilePackageId?: string;
  mobileSplashUrl?: string;
  mobileAppIconUrl?: string;
  mobileThemeColor?: string;
}

export interface SecurityConfig {
  requireMfaForAdmins: boolean;
  ipWhitelist: string[];
  maxFailedLoginAttempts: number;
  sessionTimeoutMinutes: number;
  activeAdminSessions: Array<{
    id: string;
    adminName: string;
    ip: string;
    device: string;
    location: string;
    lastActive: string;
  }>;
}

export type SuperAdminPermission = 
  | 'billing_management'
  | 'customer_support'
  | 'subscription_management'
  | 'broadcast_management'
  | 'platform_analytics'
  | 'system_configuration';

export interface SuperAdminAccount {
  id: string;
  name: string;
  email: string;
  username?: string;
  phone?: string;
  password: string;        // wajib — dipakai untuk login
  roleTitle: string;
  permissions: SuperAdminPermission[];
  status: 'active' | 'suspended';
  isPrimarySuperAdmin: boolean;
  createdAt: string;
  lastLoginAt?: string;
  avatarUrl?: string;
}

export interface TenantSummaryData {
  tenant: TenantCompany;
  ownerUser?: User;
  totalUsers: number;
  totalBranches: number;
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
  recentAuditLogs: SuperAdminAuditLog[];
  recentInvoices: BillingInvoice[];
  recentTickets: SupportTicket[];
}





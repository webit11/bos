/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  Branch, User, Ingredient, Product, Expense, Order, 
  TransferOrder, Attendance, Shift, Brand, Warehouse, Category, PurchaseEntry, SalaryRule, PayrollSlip 
} from '../types';

export const INITIAL_BRANDS: Brand[] = [
  { id: 'brand-1', name: 'Waktunya Jeruk', description: 'Brand minuman segar olahan jeruk, teh, dan lemon berkualitas' }
];

export const INITIAL_BRANCHES: Branch[] = [
  { id: 'branch-1', brandId: 'brand-1', name: 'Cabang 1 – Depan She Collection', location: 'Jl. Raya She Collection No. 88', phone: '0812-3456-7890', managerName: 'Budi Santoso' },
  { id: 'branch-2', brandId: 'brand-1', name: 'Cabang 2 – Dangin Carik', location: 'Jl. Raya Dangin Carik No. 12', phone: '0812-9876-5432', managerName: 'Dewi Lestari' },
  { id: 'branch-wh', brandId: 'brand-1', name: 'Gudang Dukuh', location: 'Jl. Dukuh No. 1, Pusat Distribusi', phone: '0813-5555-8888', managerName: 'Agus Wijaya' }
];

export const INITIAL_WAREHOUSES: Warehouse[] = [
  { id: 'wh-1', brandId: 'brand-1', name: 'Gudang Dukuh', location: 'Jl. Dukuh No. 1, Pusat Distribusi', assignedBranchId: 'branch-wh' },
  { id: 'wh-2', brandId: 'brand-1', name: 'Gudang Cabang 1 – Depan She Collection', location: 'Jl. Raya She Collection No. 88-B', assignedBranchId: 'branch-1' },
  { id: 'wh-3', brandId: 'brand-1', name: 'Gudang Cabang 2 – Dangin Carik', location: 'Jl. Raya Dangin Carik No. 12-B', assignedBranchId: 'branch-2' }
];

export const INITIAL_CATEGORIES: Category[] = [
  { id: 'cat-1', brandId: 'brand-1', name: 'Original' },
  { id: 'cat-2', brandId: 'brand-1', name: 'Jeruk Series' },
  { id: 'cat-3', brandId: 'brand-1', name: 'Teh Series' },
  { id: 'cat-4', brandId: 'brand-1', name: 'Lemon Series' }
];

export const INITIAL_SALARY_RULES: SalaryRule[] = [
  { id: 'rule-1', userId: 'user-manager', type: 'monthly', baseRate: 4500000, overtimeRate: 25000, lateDeductionRate: 50000, bonus: 500000 },
  { id: 'rule-2', userId: 'user-warehouse', type: 'daily', baseRate: 150000, overtimeRate: 15000, lateDeductionRate: 20000, bonus: 200000 },
  { id: 'rule-3', userId: 'user-cashier', type: 'hourly', baseRate: 15000, overtimeRate: 10000, lateDeductionRate: 10000, bonus: 100000 }
];

export const INITIAL_PAYROLL_SLIPS: PayrollSlip[] = [
  {
    id: 'slip-1',
    brandId: 'brand-1',
    branchId: 'branch-1',
    userId: 'user-cashier',
    userName: 'Siti Rahma',
    role: 'cashier',
    month: '2026-06',
    baseSalary: 15000 * 160,
    overtimePay: 10000 * 5,
    deductions: 10000 * 2,
    bonus: 100000,
    adjustments: 50000,
    adjustmentNotes: 'Bonus pelayanan ramah dan penutupan kasir tepat waktu',
    totalSalary: 15000 * 160 + 50000 - 20000 + 100000 + 50000,
    workingDays: 20,
    workingHours: 165,
    overtimeHours: 5,
    lateCount: 2,
    status: 'paid',
    generatedDate: '2026-06-30T17:00:00-07:00'
  }
];

export const INITIAL_USERS: User[] = [
  {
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
  },
  {
    id: 'user-owner',
    username: 'owner',
    email: 'wibawa081@gmail.com',
    password: 'owner',
    name: 'Wibawa Nugraha',
    role: 'owner',
    brandId: 'all',
    branchId: 'all',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
    isClockedIn: false,
    status: 'active'
  },
  {
    id: 'user-manager',
    username: 'manager',
    email: 'manager@waktunyajeruk.com',
    password: 'manager',
    name: 'Budi Santoso',
    role: 'manager',
    brandId: 'brand-1',
    branchId: 'branch-1',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    isClockedIn: true,
    currentShiftId: 'shift-manager-today',
    status: 'active'
  },
  {
    id: 'user-warehouse',
    username: 'gudang',
    email: 'warehouse@waktunyajeruk.com',
    password: 'gudang',
    name: 'Agus Wijaya',
    role: 'warehouse',
    brandId: 'brand-1',
    branchId: 'branch-wh',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
    isClockedIn: false,
    status: 'active'
  },
  {
    id: 'user-cashier',
    username: 'kasir',
    email: 'cashier@waktunyajeruk.com',
    password: 'kasir',
    name: 'Siti Rahma',
    role: 'cashier',
    brandId: 'brand-1',
    branchId: 'branch-1',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
    isClockedIn: false,
    status: 'active'
  },
  {
    id: 'user-cashier-2',
    username: 'kasir2',
    email: 'kasir2@waktunyajeruk.com',
    password: 'kasir',
    name: 'Dewi Lestari',
    role: 'cashier',
    brandId: 'brand-1',
    branchId: 'branch-2',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80',
    isClockedIn: false,
    status: 'active'
  }
];

export const INITIAL_INGREDIENTS: Ingredient[] = [
  // Produce
  {
    id: 'ing-jeruk',
    brandId: 'brand-1',
    name: 'Jeruk Segar',
    category: 'Produce',
    unit: 'g',
    minStock: 5000,
    costPerUnit: 10,
    status: 'active',
    notes: 'Jeruk Segar Rp 10.000/kg (1kg menghasilkan 500ml jus peras, konsumsi 50ml/cup)',
    purchasePrice: 10000,
    purchaseQuantity: 1000,
    purchaseUnit: 'kg',
    stocks: { 'branch-1': 15000, 'branch-2': 10000, 'branch-wh': 80000, 'wh-1': 80000, 'wh-2': 15000, 'wh-3': 10000 }
  },
  {
    id: 'ing-lemon',
    brandId: 'brand-1',
    name: 'Lemon Segar',
    category: 'Produce',
    unit: 'pcs',
    minStock: 50,
    costPerUnit: 8000,
    status: 'active',
    notes: 'Lemon Segar Rp 8.000/biji (1 lemon = 4 porsi, 0.25 biji/cup)',
    purchasePrice: 8000,
    purchaseQuantity: 1,
    purchaseUnit: 'biji',
    stocks: { 'branch-1': 100, 'branch-2': 80, 'branch-wh': 500, 'wh-1': 500, 'wh-2': 100, 'wh-3': 80 }
  },
  {
    id: 'ing-es-batu',
    brandId: 'brand-1',
    name: 'Es Batu',
    category: 'Produce',
    unit: 'porsi',
    minStock: 100,
    costPerUnit: 300,
    status: 'active',
    notes: 'Es Batu Kristal - Rp 30.000 / 100 porsi (Rp 300/porsi)',
    purchasePrice: 30000,
    purchaseQuantity: 100,
    purchaseUnit: 'porsi',
    stocks: { 'branch-1': 1000, 'branch-2': 800, 'branch-wh': 5000, 'wh-1': 5000, 'wh-2': 1000, 'wh-3': 800 }
  },

  // Water
  {
    id: 'ing-air-galon',
    brandId: 'brand-1',
    name: 'Air Galon',
    category: 'Water',
    unit: 'ml',
    minStock: 10000,
    costPerUnit: 0.5263157894736842,
    status: 'active',
    notes: 'Air minum galon 19 Liter - Rp 10.000 (Rp 0.5263/ml)',
    purchasePrice: 10000,
    purchaseQuantity: 19000,
    purchaseUnit: 'galon',
    stocks: { 'branch-1': 50000, 'branch-2': 40000, 'branch-wh': 300000, 'wh-1': 300000, 'wh-2': 50000, 'wh-3': 40000 }
  },

  // Tea Leaves
  {
    id: 'ing-teh-dandang',
    brandId: 'brand-1',
    name: 'Teh Dandang',
    category: 'Tea Leaves',
    unit: 'g',
    minStock: 1000,
    costPerUnit: 122.22222222222223,
    status: 'active',
    notes: 'Teh Dandang - Rp 55.000 / 10 box x 45g (450g total, Rp 122.22/g)',
    purchasePrice: 55000,
    purchaseQuantity: 450,
    purchaseUnit: 'pack',
    stocks: { 'branch-1': 3000, 'branch-2': 2000, 'branch-wh': 15000, 'wh-1': 15000, 'wh-2': 3000, 'wh-3': 2000 }
  },
  {
    id: 'ing-teh-tongtji',
    brandId: 'brand-1',
    name: 'Teh Tong Tji',
    category: 'Tea Leaves',
    unit: 'g',
    minStock: 1000,
    costPerUnit: 137.5,
    status: 'active',
    notes: 'Teh Tong Tji - Rp 55.000 / 10 box x 40g (400g total, Rp 137.50/g)',
    purchasePrice: 55000,
    purchaseQuantity: 400,
    purchaseUnit: 'pack',
    stocks: { 'branch-1': 3000, 'branch-2': 2000, 'branch-wh': 15000, 'wh-1': 15000, 'wh-2': 3000, 'wh-3': 2000 }
  },
  {
    id: 'ing-teh-tjapdaun',
    brandId: 'brand-1',
    name: 'Teh Tjap Daun',
    category: 'Tea Leaves',
    unit: 'g',
    minStock: 1000,
    costPerUnit: 160,
    status: 'active',
    notes: 'Teh Tjap Daun - Rp 8.000 / 50g (Rp 160/g)',
    purchasePrice: 8000,
    purchaseQuantity: 50,
    purchaseUnit: 'pack',
    stocks: { 'branch-1': 3000, 'branch-2': 2000, 'branch-wh': 15000, 'wh-1': 15000, 'wh-2': 3000, 'wh-3': 2000 }
  },
  {
    id: 'ing-teh-orig',
    brandId: 'brand-1',
    name: 'Daun Teh Original',
    category: 'Tea Leaves',
    unit: 'g',
    minStock: 1000,
    costPerUnit: 122.22222222222223,
    status: 'active',
    notes: 'Daun teh original',
    stocks: { 'branch-1': 3000, 'branch-2': 2000, 'branch-wh': 15000, 'wh-1': 15000, 'wh-2': 3000, 'wh-3': 2000 }
  },
  {
    id: 'ing-teh-melati',
    brandId: 'brand-1',
    name: 'Daun Teh Melati',
    category: 'Tea Leaves',
    unit: 'g',
    minStock: 1000,
    costPerUnit: 137.5,
    status: 'active',
    notes: 'Daun teh melati aromatik',
    stocks: { 'branch-1': 3000, 'branch-2': 2000, 'branch-wh': 15000, 'wh-1': 15000, 'wh-2': 3000, 'wh-3': 2000 }
  },
  {
    id: 'ing-teh-earlgrey',
    brandId: 'brand-1',
    name: 'Daun Teh Earl Grey',
    category: 'Tea Leaves',
    unit: 'g',
    minStock: 1000,
    costPerUnit: 160,
    status: 'active',
    notes: 'Daun teh earl grey bermutu tinggi',
    stocks: { 'branch-1': 3000, 'branch-2': 2000, 'branch-wh': 15000, 'wh-1': 15000, 'wh-2': 3000, 'wh-3': 2000 }
  },

  // Sweeteners & Ingredients
  {
    id: 'ing-gula-pasir',
    brandId: 'brand-1',
    name: 'Gula Pasir',
    category: 'Sweeteners & Ingredients',
    unit: 'g',
    minStock: 2000,
    costPerUnit: 17,
    status: 'active',
    notes: 'Gula pasir tebu - Rp 850.000 / 50kg (Rp 17/g)',
    purchasePrice: 850000,
    purchaseQuantity: 50000,
    purchaseUnit: 'sak',
    stocks: { 'branch-1': 12000, 'branch-2': 8000, 'branch-wh': 60000, 'wh-1': 60000, 'wh-2': 12000, 'wh-3': 8000 }
  },
  {
    id: 'ing-skm',
    brandId: 'brand-1',
    name: 'Susu Kental Manis (SKM)',
    category: 'Sweeteners & Ingredients',
    unit: 'g',
    minStock: 1000,
    costPerUnit: 40.98360655737705,
    status: 'active',
    notes: 'Susu Kental Manis (SKM) - Rp 20.000 / 488g (20ml penggunaan/cup)',
    purchasePrice: 20000,
    purchaseQuantity: 488,
    purchaseUnit: 'kaleng',
    stocks: { 'branch-1': 4000, 'branch-2': 3000, 'branch-wh': 20000, 'wh-1': 20000, 'wh-2': 4000, 'wh-3': 3000 }
  },
  {
    id: 'ing-bubuk-krimer',
    brandId: 'brand-1',
    name: 'Bubuk Krimer',
    category: 'Sweeteners & Ingredients',
    unit: 'g',
    minStock: 1000,
    costPerUnit: 40.98360655737705,
    status: 'active',
    notes: 'Bubuk krimer / kental manis',
    stocks: { 'branch-1': 4000, 'branch-2': 3000, 'branch-wh': 20000, 'wh-1': 20000, 'wh-2': 4000, 'wh-3': 3000 }
  },
  {
    id: 'ing-sirup-mangga',
    brandId: 'brand-1',
    name: 'Sirup Mangga',
    category: 'Sweeteners & Ingredients',
    unit: 'ml',
    minStock: 1000,
    costPerUnit: 37.5,
    status: 'active',
    notes: 'Sirup Mangga - Rp 15.000 / botol 400ml (Rp 37.5/ml, 20ml penggunaan/cup)',
    purchasePrice: 15000,
    purchaseQuantity: 400,
    purchaseUnit: 'botol',
    stocks: { 'branch-1': 3000, 'branch-2': 2000, 'branch-wh': 12000, 'wh-1': 12000, 'wh-2': 3000, 'wh-3': 2000 }
  },
  {
    id: 'ing-sirup-leci',
    brandId: 'brand-1',
    name: 'Sirup Leci',
    category: 'Sweeteners & Ingredients',
    unit: 'ml',
    minStock: 1000,
    costPerUnit: 37.5,
    status: 'active',
    notes: 'Sirup Leci - Rp 15.000 / botol 400ml (Rp 37.5/ml, 20ml penggunaan/cup)',
    purchasePrice: 15000,
    purchaseQuantity: 400,
    purchaseUnit: 'botol',
    stocks: { 'branch-1': 3000, 'branch-2': 2000, 'branch-wh': 12000, 'wh-1': 12000, 'wh-2': 3000, 'wh-3': 2000 }
  },

  // Beverages
  {
    id: 'ing-yakult',
    brandId: 'brand-1',
    name: 'Yakult',
    category: 'Beverages',
    unit: 'pcs',
    minStock: 50,
    costPerUnit: 2000,
    status: 'active',
    notes: 'Yakult botol - Rp 2.000/botol',
    purchasePrice: 2000,
    purchaseQuantity: 1,
    purchaseUnit: 'botol',
    stocks: { 'branch-1': 120, 'branch-2': 80, 'branch-wh': 600, 'wh-1': 600, 'wh-2': 120, 'wh-3': 80 }
  },
  {
    id: 'ing-hydro-coco',
    brandId: 'brand-1',
    name: 'Hydro Coco',
    category: 'Beverages',
    unit: 'ml',
    minStock: 1000,
    costPerUnit: 25,
    status: 'active',
    notes: 'Hydro Coco 1L - Rp 25.000 (Rp 25/ml, porsi 200ml/cup)',
    purchasePrice: 25000,
    purchaseQuantity: 1000,
    purchaseUnit: 'karton',
    stocks: { 'branch-1': 5000, 'branch-2': 3000, 'branch-wh': 20000, 'wh-1': 20000, 'wh-2': 5000, 'wh-3': 3000 }
  },
  {
    id: 'ing-sprite-1l',
    brandId: 'brand-1',
    name: 'Sprite 1 Liter',
    category: 'Beverages',
    unit: 'ml',
    minStock: 1000,
    costPerUnit: 10,
    status: 'active',
    notes: 'Sprite 1L - Rp 10.000 (Rp 10/ml, porsi 200ml/cup)',
    purchasePrice: 10000,
    purchaseQuantity: 1000,
    purchaseUnit: 'botol',
    stocks: { 'branch-1': 5000, 'branch-2': 3000, 'branch-wh': 20000, 'wh-1': 20000, 'wh-2': 5000, 'wh-3': 3000 }
  },

  // Toppings
  {
    id: 'ing-selasih',
    brandId: 'brand-1',
    name: 'Selasih',
    category: 'Toppings',
    unit: 'g',
    minStock: 500,
    costPerUnit: 20,
    status: 'active',
    notes: 'Biji selasih direndam matang',
    stocks: { 'branch-1': 2000, 'branch-2': 1500, 'branch-wh': 10000, 'wh-1': 10000, 'wh-2': 2000, 'wh-3': 1500 }
  },
  {
    id: 'ing-nata-de-coco',
    brandId: 'brand-1',
    name: 'Nata de Coco',
    category: 'Toppings',
    unit: 'g',
    minStock: 1000,
    costPerUnit: 25,
    status: 'active',
    notes: 'Nata de coco potong dadu',
    stocks: { 'branch-1': 4000, 'branch-2': 3000, 'branch-wh': 20000, 'wh-1': 20000, 'wh-2': 4000, 'wh-3': 3000 }
  },

  // Packaging
  {
    id: 'ing-gelas-16oz',
    brandId: 'brand-1',
    name: 'Cup 22 oz',
    category: 'Packaging',
    unit: 'pcs',
    minStock: 200,
    costPerUnit: 600,
    status: 'active',
    notes: 'Gelas Plastik Cup 22 oz - Rp 600/pcs',
    purchasePrice: 600,
    purchaseQuantity: 1,
    purchaseUnit: 'pcs',
    stocks: { 'branch-1': 1500, 'branch-2': 1000, 'branch-wh': 8000, 'wh-1': 8000, 'wh-2': 1500, 'wh-3': 1000 }
  },
  {
    id: 'ing-tutup-gelas',
    brandId: 'brand-1',
    name: 'Tutup Gelas',
    category: 'Packaging',
    unit: 'pcs',
    minStock: 200,
    costPerUnit: 100,
    status: 'active',
    notes: 'Tutup gelas bening cembung',
    stocks: { 'branch-1': 1500, 'branch-2': 1000, 'branch-wh': 8000, 'wh-1': 8000, 'wh-2': 1500, 'wh-3': 1000 }
  },
  {
    id: 'ing-sedotan-besar',
    brandId: 'brand-1',
    name: 'Sedotan Steril',
    category: 'Packaging',
    unit: 'pcs',
    minStock: 200,
    costPerUnit: 40,
    status: 'active',
    notes: 'Sedotan Steril - Rp 20.000 / 500 pcs (Rp 40/pcs)',
    purchasePrice: 20000,
    purchaseQuantity: 500,
    purchaseUnit: 'pack',
    stocks: { 'branch-1': 1500, 'branch-2': 1000, 'branch-wh': 8000, 'wh-1': 8000, 'wh-2': 1500, 'wh-3': 1000 }
  },
  {
    id: 'ing-sedotan-kecil',
    brandId: 'brand-1',
    name: 'Sedotan Kecil',
    category: 'Packaging',
    unit: 'pcs',
    minStock: 200,
    costPerUnit: 40,
    status: 'active',
    notes: 'Sedotan steril kecil - Rp 20.000 / 500 pcs (Rp 40/pcs)',
    stocks: { 'branch-1': 1500, 'branch-2': 1000, 'branch-wh': 8000, 'wh-1': 8000, 'wh-2': 1500, 'wh-3': 1000 }
  },
  {
    id: 'ing-kresek-kecil',
    brandId: 'brand-1',
    name: 'Kresek Kecil',
    category: 'Packaging',
    unit: 'pcs',
    minStock: 100,
    costPerUnit: 100,
    status: 'active',
    notes: 'Kresek kantong 1 cup',
    stocks: { 'branch-1': 800, 'branch-2': 500, 'branch-wh': 4000, 'wh-1': 4000, 'wh-2': 800, 'wh-3': 500 }
  },
  {
    id: 'ing-kresek-besar',
    brandId: 'brand-1',
    name: 'Kresek Besar',
    category: 'Packaging',
    unit: 'pcs',
    minStock: 100,
    costPerUnit: 200,
    status: 'active',
    notes: 'Kresek kantong 2-4 cup',
    stocks: { 'branch-1': 800, 'branch-2': 500, 'branch-wh': 4000, 'wh-1': 4000, 'wh-2': 800, 'wh-3': 500 }
  }
];

export const INITIAL_PREP_RECIPES: any[] = [
  {
    id: 'pr-1',
    brandId: 'brand-1',
    name: 'Sirup Gula',
    outputQty: 9000,
    outputUnit: 'ml',
    ingredients: [
      { ingredientId: 'ing-gula-pasir', qty: 2000 },
      { ingredientId: 'ing-air-galon', qty: 7000 }
    ],
    stocks: {
      'branch-1': 18000,
      'branch-2': 9000,
      'branch-wh': 45000
    },
    productions: [
      {
        id: 'p-prod-1',
        branchId: 'branch-1',
        qtyProduced: 9000,
        timestamp: '2026-07-20T09:00:00-07:00',
        operatorName: 'Budi Santoso'
      }
    ]
  },
  {
    id: 'pr-2',
    brandId: 'brand-1',
    name: 'Biang Teh Standar',
    outputQty: 4500,
    outputUnit: 'ml',
    ingredients: [
      { ingredientId: 'ing-teh-dandang', qty: 20 },
      { ingredientId: 'ing-teh-tongtji', qty: 20 },
      { ingredientId: 'ing-teh-tjapdaun', qty: 20 },
      { ingredientId: 'ing-air-galon', qty: 4500 }
    ],
    stocks: {
      'branch-1': 20000,
      'branch-2': 10000,
      'branch-wh': 50000
    },
    productions: [
      {
        id: 'p-prod-2',
        branchId: 'branch-1',
        qtyProduced: 4500,
        timestamp: '2026-07-20T08:30:00-07:00',
        operatorName: 'Budi Santoso'
      }
    ]
  },
  {
    id: 'pr-jus-jeruk',
    brandId: 'brand-1',
    name: 'Air Jeruk',
    outputQty: 500,
    outputUnit: 'ml',
    ingredients: [
      { ingredientId: 'ing-jeruk', qty: 1000 }
    ],
    stocks: {
      'branch-1': 5000,
      'branch-2': 2500,
      'branch-wh': 15000
    },
    productions: [
      {
        id: 'p-prod-3',
        branchId: 'branch-1',
        qtyProduced: 500,
        timestamp: '2026-07-20T08:00:00-07:00',
        operatorName: 'Budi Santoso'
      }
    ]
  }
];

const DEFAULT_PACKAGING_RECIPE = [
  { ingredientId: 'ing-gelas-16oz', qty: 1 },
  { ingredientId: 'ing-sedotan-besar', qty: 1 },
  { ingredientId: 'ing-es-batu', qty: 1 }
];

const DEFAULT_TOPPINGS = [
  { id: 'top-1', name: 'Selasih', price: 0, ingredientId: 'ing-selasih', qty: 5 },
  { id: 'top-2', name: 'Nata de Coco', price: 1000, ingredientId: 'ing-nata-de-coco', qty: 30 }
];

export const INITIAL_PRODUCTS: Product[] = [
  // Original
  {
    id: 'prod-1',
    brandId: 'brand-1',
    name: 'Teh WJ Ori',
    category: 'Original',
    price: 5000,
    cost: 1580,
    image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=300&auto=format&fit=crop&q=80',
    recipe: [
      { ingredientId: 'pr-2', qty: 200, type: 'prep' },
      { ingredientId: 'pr-1', qty: 150, type: 'prep' },
      ...DEFAULT_PACKAGING_RECIPE
    ],
    variants: [],
    toppings: DEFAULT_TOPPINGS,
    status: 'active'
  },
  {
    id: 'prod-2',
    brandId: 'brand-1',
    name: 'Jeruk Ori',
    category: 'Original',
    price: 6000,
    cost: 2568,
    image: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=300&auto=format&fit=crop&q=80',
    recipe: [
      { ingredientId: 'pr-jus-jeruk', qty: 50, type: 'prep' },
      { ingredientId: 'pr-1', qty: 150, type: 'prep' },
      ...DEFAULT_PACKAGING_RECIPE
    ],
    variants: [],
    toppings: DEFAULT_TOPPINGS,
    status: 'active'
  },
  {
    id: 'prod-3',
    brandId: 'brand-1',
    name: 'Lemon Ori',
    category: 'Original',
    price: 7000,
    cost: 3673,
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=300&auto=format&fit=crop&q=80',
    recipe: [
      { ingredientId: 'ing-lemon', qty: 0.25 },
      { ingredientId: 'pr-1', qty: 150, type: 'prep' },
      { ingredientId: 'ing-air-galon', qty: 200 },
      ...DEFAULT_PACKAGING_RECIPE
    ],
    variants: [],
    toppings: DEFAULT_TOPPINGS,
    status: 'active'
  },

  // Jeruk Series
  {
    id: 'prod-4',
    brandId: 'brand-1',
    name: 'Jeruk Yakult',
    category: 'Jeruk Series',
    price: 9000,
    cost: 4568,
    image: 'https://images.unsplash.com/photo-1621263764928-df1444c5e859?w=300&auto=format&fit=crop&q=80',
    recipe: [
      { ingredientId: 'pr-jus-jeruk', qty: 50, type: 'prep' },
      { ingredientId: 'ing-yakult', qty: 1 },
      { ingredientId: 'pr-1', qty: 150, type: 'prep' },
      ...DEFAULT_PACKAGING_RECIPE
    ],
    variants: [],
    toppings: DEFAULT_TOPPINGS,
    status: 'active'
  },
  {
    id: 'prod-5',
    brandId: 'brand-1',
    name: 'Jeruk KM',
    category: 'Jeruk Series',
    price: 8000,
    cost: 3388,
    image: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=300&auto=format&fit=crop&q=80',
    recipe: [
      { ingredientId: 'pr-jus-jeruk', qty: 50, type: 'prep' },
      { ingredientId: 'ing-skm', qty: 20 },
      { ingredientId: 'pr-1', qty: 150, type: 'prep' },
      ...DEFAULT_PACKAGING_RECIPE
    ],
    variants: [],
    toppings: DEFAULT_TOPPINGS,
    status: 'active'
  },
  {
    id: 'prod-6',
    brandId: 'brand-1',
    name: 'Jeruk Soda',
    category: 'Jeruk Series',
    price: 9000,
    cost: 4568,
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=300&auto=format&fit=crop&q=80',
    recipe: [
      { ingredientId: 'pr-jus-jeruk', qty: 50, type: 'prep' },
      { ingredientId: 'ing-sprite-1l', qty: 200 },
      { ingredientId: 'pr-1', qty: 150, type: 'prep' },
      ...DEFAULT_PACKAGING_RECIPE
    ],
    variants: [],
    toppings: DEFAULT_TOPPINGS,
    status: 'active'
  },
  {
    id: 'prod-7',
    brandId: 'brand-1',
    name: 'Jeruk Kelapa',
    category: 'Jeruk Series',
    price: 10000,
    cost: 7568,
    image: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=300&auto=format&fit=crop&q=80',
    recipe: [
      { ingredientId: 'pr-jus-jeruk', qty: 50, type: 'prep' },
      { ingredientId: 'ing-hydro-coco', qty: 200 },
      { ingredientId: 'pr-1', qty: 150, type: 'prep' },
      ...DEFAULT_PACKAGING_RECIPE
    ],
    variants: [],
    toppings: DEFAULT_TOPPINGS,
    status: 'active'
  },

  // Teh Series
  {
    id: 'prod-8',
    brandId: 'brand-1',
    name: 'Teh Lemon',
    category: 'Teh Series',
    price: 8000,
    cost: 3580,
    image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=300&auto=format&fit=crop&q=80',
    recipe: [
      { ingredientId: 'pr-2', qty: 200, type: 'prep' },
      { ingredientId: 'ing-lemon', qty: 0.25 },
      { ingredientId: 'pr-1', qty: 150, type: 'prep' },
      ...DEFAULT_PACKAGING_RECIPE
    ],
    variants: [],
    toppings: DEFAULT_TOPPINGS,
    status: 'active'
  },
  {
    id: 'prod-9',
    brandId: 'brand-1',
    name: 'Teh Creamer',
    category: 'Teh Series',
    price: 8000,
    cost: 2400,
    image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=300&auto=format&fit=crop&q=80',
    recipe: [
      { ingredientId: 'pr-2', qty: 200, type: 'prep' },
      { ingredientId: 'ing-skm', qty: 20 },
      { ingredientId: 'pr-1', qty: 150, type: 'prep' },
      ...DEFAULT_PACKAGING_RECIPE
    ],
    variants: [],
    toppings: DEFAULT_TOPPINGS,
    status: 'active'
  },
  {
    id: 'prod-10',
    brandId: 'brand-1',
    name: 'Teh Yakult',
    category: 'Teh Series',
    price: 8000,
    cost: 4046,
    image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=300&auto=format&fit=crop&q=80',
    recipe: [
      { ingredientId: 'pr-2', qty: 200, type: 'prep' },
      { ingredientId: 'ing-yakult', qty: 1 },
      { ingredientId: 'pr-1', qty: 150, type: 'prep' },
      ...DEFAULT_PACKAGING_RECIPE
    ],
    variants: [],
    toppings: DEFAULT_TOPPINGS,
    status: 'active'
  },
  {
    id: 'prod-10-mangga',
    brandId: 'brand-1',
    name: 'Teh Mangga',
    category: 'Teh Series',
    price: 8000,
    cost: 2796,
    image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=300&auto=format&fit=crop&q=80',
    recipe: [
      { ingredientId: 'pr-2', qty: 200, type: 'prep' },
      { ingredientId: 'ing-sirup-mangga', qty: 20 },
      { ingredientId: 'pr-1', qty: 150, type: 'prep' },
      ...DEFAULT_PACKAGING_RECIPE
    ],
    variants: [],
    toppings: DEFAULT_TOPPINGS,
    status: 'active'
  },
  {
    id: 'prod-11',
    brandId: 'brand-1',
    name: 'Teh Leci',
    category: 'Teh Series',
    price: 8000,
    cost: 2796,
    image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=300&auto=format&fit=crop&q=80',
    recipe: [
      { ingredientId: 'pr-2', qty: 200, type: 'prep' },
      { ingredientId: 'ing-sirup-leci', qty: 20 },
      { ingredientId: 'pr-1', qty: 150, type: 'prep' },
      ...DEFAULT_PACKAGING_RECIPE
    ],
    variants: [],
    toppings: DEFAULT_TOPPINGS,
    status: 'active'
  },

  // Lemon Series
  {
    id: 'prod-12',
    brandId: 'brand-1',
    name: 'Lemon Yakult',
    category: 'Lemon Series',
    price: 10000,
    cost: 5673,
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=300&auto=format&fit=crop&q=80',
    recipe: [
      { ingredientId: 'ing-lemon', qty: 0.25 },
      { ingredientId: 'ing-yakult', qty: 1 },
      { ingredientId: 'pr-1', qty: 150, type: 'prep' },
      { ingredientId: 'ing-air-galon', qty: 200 },
      ...DEFAULT_PACKAGING_RECIPE
    ],
    variants: [],
    toppings: DEFAULT_TOPPINGS,
    status: 'active'
  },
  {
    id: 'prod-13',
    brandId: 'brand-1',
    name: 'Lemon KM',
    category: 'Lemon Series',
    price: 9000,
    cost: 4493,
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=300&auto=format&fit=crop&q=80',
    recipe: [
      { ingredientId: 'ing-lemon', qty: 0.25 },
      { ingredientId: 'ing-skm', qty: 20 },
      { ingredientId: 'pr-1', qty: 150, type: 'prep' },
      { ingredientId: 'ing-air-galon', qty: 200 },
      ...DEFAULT_PACKAGING_RECIPE
    ],
    variants: [],
    toppings: DEFAULT_TOPPINGS,
    status: 'active'
  },
  {
    id: 'prod-14',
    brandId: 'brand-1',
    name: 'Lemon Soda',
    category: 'Lemon Series',
    price: 8000,
    cost: 5673,
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=300&auto=format&fit=crop&q=80',
    recipe: [
      { ingredientId: 'ing-lemon', qty: 0.25 },
      { ingredientId: 'ing-sprite-1l', qty: 200 },
      { ingredientId: 'pr-1', qty: 150, type: 'prep' },
      ...DEFAULT_PACKAGING_RECIPE
    ],
    variants: [],
    toppings: DEFAULT_TOPPINGS,
    status: 'active'
  },
  {
    id: 'prod-15',
    brandId: 'brand-1',
    name: 'Lemon Kelapa',
    category: 'Lemon Series',
    price: 10000,
    cost: 8673,
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=300&auto=format&fit=crop&q=80',
    recipe: [
      { ingredientId: 'ing-lemon', qty: 0.25 },
      { ingredientId: 'ing-hydro-coco', qty: 200 },
      { ingredientId: 'pr-1', qty: 150, type: 'prep' },
      ...DEFAULT_PACKAGING_RECIPE
    ],
    variants: [],
    toppings: DEFAULT_TOPPINGS,
    status: 'active'
  }
];

export const INITIAL_EXPENSES: Expense[] = [
  { id: 'exp-1', brandId: 'brand-1', branchId: 'branch-1', category: 'Listrik', amount: 450000, date: '2026-07-01', notes: 'Tagihan listrik Cabang 1 She Collection', status: 'approved', requestedBy: 'Budi Santoso', approvedBy: 'Wibawa Nugraha', approvalDate: '2026-07-02' },
  { id: 'exp-2', brandId: 'brand-1', branchId: 'branch-1', category: 'Air', amount: 120000, date: '2026-07-01', notes: 'Tagihan air PDAM Cabang 1 She Collection', status: 'approved', requestedBy: 'Budi Santoso', approvedBy: 'Wibawa Nugraha', approvalDate: '2026-07-02' },
  { id: 'exp-3', brandId: 'brand-1', branchId: 'branch-2', category: 'Perlengkapan', amount: 150000, date: '2026-07-03', notes: 'Pembelian tisue & spons pembersih Cabang 2 Dangin Carik', status: 'approved', requestedBy: 'Dewi Lestari', approvedBy: 'Wibawa Nugraha', approvalDate: '2026-07-04' }
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'ord-1',
    orderNo: 'TRX-20260722-001',
    brandId: 'brand-1',
    branchId: 'branch-1',
    cashierId: 'user-cashier',
    cashierName: 'Siti Rahma',
    items: [
      { id: 'ord-item-1', productId: 'prod-2', productName: 'Jeruk Ori', qty: 2, price: 6000, selectedVariant: 'Reguler', selectedToppings: [] },
      { id: 'ord-item-2', productId: 'prod-4', productName: 'Jeruk Yakult', qty: 1, price: 10000, selectedVariant: 'Reguler', selectedToppings: [{ name: 'Nata de Coco', price: 1000 }] }
    ],
    subtotal: 22000,
    discount: 0,
    total: 22000,
    paymentMethod: 'CASH',
    timestamp: '2026-07-22T10:15:00-07:00',
    cashPaid: 50000,
    change: 28000
  },
  {
    id: 'ord-2',
    orderNo: 'TRX-20260722-002',
    brandId: 'brand-1',
    branchId: 'branch-1',
    cashierId: 'user-cashier',
    cashierName: 'Siti Rahma',
    items: [
      { id: 'ord-item-3', productId: 'prod-1', productName: 'Teh WJ Ori', qty: 4, price: 5000, selectedVariant: 'Reguler', selectedToppings: [{ name: 'Selasih', price: 0 }] }
    ],
    subtotal: 20000,
    discount: 0,
    total: 20000,
    paymentMethod: 'QRIS',
    timestamp: '2026-07-22T14:30:00-07:00'
  },
  {
    id: 'ord-3',
    orderNo: 'TRX-20260723-001',
    brandId: 'brand-1',
    branchId: 'branch-2',
    cashierId: 'user-cashier-2',
    cashierName: 'Dewi Lestari',
    items: [
      { id: 'ord-item-4', productId: 'prod-8', productName: 'Teh Lemon', qty: 2, price: 8000, selectedVariant: 'Reguler', selectedToppings: [] },
      { id: 'ord-item-5', productId: 'prod-12', productName: 'Lemon Yakult', qty: 2, price: 10000, selectedVariant: 'Reguler', selectedToppings: [] }
    ],
    subtotal: 36000,
    discount: 0,
    total: 36000,
    paymentMethod: 'QRIS',
    timestamp: '2026-07-23T11:20:00-07:00'
  },
  {
    id: 'ord-4',
    orderNo: 'TRX-20260723-002',
    brandId: 'brand-1',
    branchId: 'branch-1',
    cashierId: 'user-manager',
    cashierName: 'Budi Santoso',
    items: [
      { id: 'ord-item-6', productId: 'prod-7', productName: 'Jeruk Kelapa', qty: 2, price: 10000, selectedVariant: 'Reguler', selectedToppings: [] },
      { id: 'ord-item-7', productId: 'prod-15', productName: 'Lemon Kelapa', qty: 1, price: 10000, selectedVariant: 'Reguler', selectedToppings: [] }
    ],
    subtotal: 30000,
    discount: 0,
    total: 30000,
    paymentMethod: 'CASH',
    timestamp: '2026-07-23T15:10:00-07:00',
    cashPaid: 50000,
    change: 20000
  }
];

export const INITIAL_TRANSFERS: TransferOrder[] = [
  {
    id: 'tr-1',
    transferNo: 'TRF-20260720-001',
    brandId: 'brand-1',
    fromBranchId: 'branch-wh',
    toBranchId: 'branch-1',
    items: [
      { ingredientId: 'ing-jeruk', qty: 20000 },
      { ingredientId: 'ing-lemon', qty: 10000 },
      { ingredientId: 'ing-gelas-16oz', qty: 1000 }
    ],
    status: 'completed',
    timestamp: '2026-07-20T11:00:00-07:00',
    notes: 'Kirim stok rutin jeruk, lemon, dan gelas ke Cabang 1 She Collection',
    operatorName: 'Agus Wijaya'
  },
  {
    id: 'tr-2',
    transferNo: 'TRF-20260722-001',
    brandId: 'brand-1',
    fromBranchId: 'branch-wh',
    toBranchId: 'branch-2',
    items: [
      { ingredientId: 'ing-gula-pasir', qty: 10000 },
      { ingredientId: 'ing-teh-orig', qty: 2000 },
      { ingredientId: 'ing-sirup-mangga', qty: 2000 }
    ],
    status: 'sent',
    timestamp: '2026-07-22T14:00:00-07:00',
    notes: 'Kirim pasokan gula pasir & teh ke Cabang 2 Dangin Carik',
    operatorName: 'Agus Wijaya'
  }
];

export const INITIAL_ATTENDANCE: Attendance[] = [
  {
    id: 'att-1',
    userId: 'user-manager',
    userName: 'Budi Santoso',
    role: 'manager',
    brandId: 'brand-1',
    branchId: 'branch-1',
    type: 'clock_in',
    timestamp: '2026-07-23T07:45:00-07:00',
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    latitude: -8.6743,
    longitude: 115.2125,
    address: 'Jl. Raya She Collection No. 88, Cabang 1',
    device: 'iPhone 15 Pro'
  }
];

export const INITIAL_SHIFTS: Shift[] = [
  {
    id: 'shift-manager-today',
    userId: 'user-manager',
    userName: 'Budi Santoso',
    brandId: 'brand-1',
    branchId: 'branch-1',
    startTime: '2026-07-23T07:45:00-07:00',
    startSelfie: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    startGps: {
      lat: -8.6743,
      lng: 115.2125,
      address: 'Jl. Raya She Collection No. 88, Cabang 1'
    },
    openingCash: 300000,
    expectedCash: 330000,
    status: 'open'
  }
];

export const INITIAL_PURCHASES: PurchaseEntry[] = [
  {
    id: 'pe-1',
    brandId: 'brand-1',
    branchId: 'branch-wh',
    warehouseId: 'wh-1',
    purchaseDate: '2026-07-20',
    category: 'Produce',
    name: 'Jeruk',
    qty: 50000,
    unit: 'g',
    cost: 1000000,
    notes: 'Restock jeruk segar 50kg Gudang Dukuh',
    receiptPhoto: 'https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=100&auto=format&fit=crop&q=80',
    operatorName: 'Agus Wijaya',
    timestamp: '2026-07-20T09:00:00-07:00'
  },
  {
    id: 'pe-2',
    brandId: 'brand-1',
    branchId: 'branch-wh',
    warehouseId: 'wh-1',
    purchaseDate: '2026-07-21',
    category: 'Packaging',
    name: 'Gelas Plastik 16 oz',
    qty: 5000,
    unit: 'pcs',
    cost: 2000000,
    notes: 'Pembelian gelas plastik 16oz logo Waktunya Jeruk',
    operatorName: 'Agus Wijaya',
    timestamp: '2026-07-21T08:00:00-07:00'
  }
];

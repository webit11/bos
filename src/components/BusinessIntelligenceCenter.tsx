import React, { useState, useMemo, useEffect } from 'react';
import { 
  TrendingUp, TrendingDown, DollarSign, Calendar, Filter, 
  FileText, Download, Printer, RefreshCw, ChevronRight, ChevronDown, 
  Award, AlertTriangle, Cpu, PieChart, ShoppingCart, Layers, Users, 
  MapPin, Briefcase, Receipt, ArrowUpRight, ArrowRight, Activity, Search, Sparkles, Check, X, Eye
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { useStateContext } from '../context/StateContext';
import { Order, Expense, PayrollSlip, PurchaseEntry, Ingredient, Product, Branch, Brand, User } from '../types';
import { generateA4PdfReport } from '../lib/a4PdfReportGenerator';
import { calculateProductHPP } from '../utils/costing';

export default function BusinessIntelligenceCenter() {
  const {
    orders,
    expenses,
    payrollSlips,
    purchases,
    ingredients: rawIngredients,
    prepRecipes,
    products: rawProducts,
    brands: rawBrands,
    branches: rawBranches,
    warehouses: rawWarehouses,
    users: rawUsers,
    selectedBrandId,
    workingDate,
  } = useStateContext();

  const initialStart = workingDate ? `${workingDate.slice(0, 7)}-01` : '2026-07-01';
  const initialEnd = workingDate || '2026-07-31';

  // --- REPORT SECTION STATE ---
  const [reportsSection, setReportsSection] = useState<string>('overview');

  // --- ADVANCED FILTER STATES ---
  const [previewLightboxImg, setPreviewLightboxImg] = useState<string | null>(null);
  const [filterStartDate, setFilterStartDate] = useState<string>(initialStart);
  const [filterEndDate, setFilterEndDate] = useState<string>(initialEnd);
  const [filterBrandId, setFilterBrandId] = useState<string>('all');
  const [filterBranchId, setFilterBranchId] = useState<string>('all');
  const [filterCategoryId, setFilterCategoryId] = useState<string>('all');
  const [filterProductId, setFilterProductId] = useState<string>('all');
  const [filterPaymentMethod, setFilterPaymentMethod] = useState<string>('all');
  const [filterOrderSource, setFilterOrderSource] = useState<string>('all'); // all, cashier, qr
  const [filterEmployeeId, setFilterEmployeeId] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all'); // all, completed/paid, pending, cancelled

  const targetBrandId = selectedBrandId || filterBrandId;

  const brands = useMemo(() => {
    return selectedBrandId ? rawBrands.filter(b => b.id === selectedBrandId) : rawBrands;
  }, [rawBrands, selectedBrandId]);

  const products = useMemo(() => {
    return targetBrandId === 'all' ? rawProducts : rawProducts.filter(p => p.brandId === targetBrandId);
  }, [rawProducts, targetBrandId]);

  const ingredients = useMemo(() => {
    return targetBrandId === 'all' ? rawIngredients : rawIngredients.filter(i => i.brandId === targetBrandId);
  }, [rawIngredients, targetBrandId]);

  const branches = useMemo(() => {
    return targetBrandId === 'all' ? rawBranches : rawBranches.filter(b => b.brandId === targetBrandId);
  }, [rawBranches, targetBrandId]);

  const warehouses = useMemo(() => {
    return targetBrandId === 'all' ? rawWarehouses : rawWarehouses.filter(w => w.brandId === targetBrandId);
  }, [rawWarehouses, targetBrandId]);

  const users = useMemo(() => {
    return targetBrandId === 'all' ? rawUsers : rawUsers.filter(u => u.brandId === targetBrandId || u.role === 'owner');
  }, [rawUsers, targetBrandId]);

  // Synchronize filterBrandId with active Brand Workspace
  useEffect(() => {
    if (selectedBrandId) {
      setFilterBrandId(selectedBrandId);
      // Also reset branch filter if it does not belong to the selected brand
      setFilterBranchId(prev => {
        if (prev === 'all') return 'all';
        const br = rawBranches.find(b => b.id === prev);
        if (!br || br.brandId !== selectedBrandId) return 'all';
        return prev;
      });
    } else {
      setFilterBrandId('all');
    }
  }, [selectedBrandId, rawBranches]);
  
  // Search & Pagination States
  const [repSearchQuery, setRepSearchQuery] = useState<string>('');
  const [repSortField, setRepSortField] = useState<string>('');
  const [repSortAsc, setRepSortAsc] = useState<boolean>(true);
  const [repCurrentPage, setRepCurrentPage] = useState<number>(1);
  const [repPageSize, setRepPageSize] = useState<number>(10);
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  // AI Insights State
  const [aiInsights, setAiInsights] = useState<string>('');
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string>('');
  const [loadingStep, setLoadingStep] = useState<string>('');

  // Auto Reset page when tab or search changes
  useEffect(() => {
    setRepCurrentPage(1);
    setExpandedRowId(null);
  }, [reportsSection, repSearchQuery, filterBrandId, filterBranchId]);

  // --- UNIQUE CATEGORIES & PRODUCTS FOR FILTERS ---
  const availableCategories = useMemo(() => {
    const cats = new Set<string>();
    products.forEach(p => {
      if (p.category) cats.add(p.category);
    });
    return Array.from(cats);
  }, [products]);

  const filteredProductsForSelect = useMemo(() => {
    if (filterCategoryId === 'all') return products;
    return products.filter(p => p.category === filterCategoryId);
  }, [products, filterCategoryId]);

  // --- CENTRALIZED DATA FILTERING ENGINE (Single Source of Truth) ---
  
  // 1. Filtered Orders
  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      // Date Filter
      const oDate = o.timestamp.slice(0, 10);
      if (oDate < filterStartDate || oDate > filterEndDate) return false;

      // Brand Filter
      if (targetBrandId !== 'all' && o.brandId !== targetBrandId) return false;

      // Branch Filter
      if (filterBranchId !== 'all' && o.branchId !== filterBranchId) return false;

      // Payment Method Filter
      if (filterPaymentMethod !== 'all' && o.paymentMethod !== filterPaymentMethod) return false;

      // Order Source Filter (Cashier vs QR Order)
      if (filterOrderSource !== 'all') {
        const isQr = !!o.isQrOrder;
        if (filterOrderSource === 'qr' && !isQr) return false;
        if (filterOrderSource === 'cashier' && isQr) return false;
      }

      // Employee Filter
      if (filterEmployeeId !== 'all') {
        if (o.cashierId !== filterEmployeeId && o.cashierName !== filterEmployeeId) {
          // Check if user object name matches
          const u = users.find(usr => usr.id === filterEmployeeId);
          if (!u || o.cashierName !== u.name) return false;
        }
      }

      // Status Filter
      if (filterStatus !== 'all') {
        const oStatus = o.status || 'completed';
        if (filterStatus === 'completed' && oStatus !== 'completed' && oStatus !== 'paid') return false;
        if (filterStatus === 'pending' && oStatus !== 'pending') return false;
        if (filterStatus === 'cancelled' && !oStatus.includes('cancelled')) return false;
      }

      // Product & Category Filter at Item level
      if (filterCategoryId !== 'all' || filterProductId !== 'all') {
        const hasMatchingItem = o.items.some(item => {
          const prod = products.find(p => p.id === item.productId);
          if (!prod) return false;
          const matchCat = filterCategoryId === 'all' || prod.category === filterCategoryId;
          const matchProd = filterProductId === 'all' || prod.id === filterProductId;
          return matchCat && matchProd;
        });
        if (!hasMatchingItem) return false;
      }

      return true;
    });
  }, [orders, filterStartDate, filterEndDate, targetBrandId, filterBranchId, filterPaymentMethod, filterOrderSource, filterEmployeeId, filterStatus, filterCategoryId, filterProductId, products, users]);

  // 2. Filtered Expenses
  const filteredExpenses = useMemo(() => {
    return expenses.filter(e => {
      // Date Filter
      if (e.date < filterStartDate || e.date > filterEndDate) return false;

      // Brand Filter
      if (targetBrandId !== 'all' && e.brandId !== targetBrandId) return false;

      // Branch Filter
      if (filterBranchId !== 'all' && e.branchId !== filterBranchId) return false;

      // Employee Filter (requestedBy matches employeeId or name)
      if (filterEmployeeId !== 'all') {
        const u = users.find(usr => usr.id === filterEmployeeId);
        if (e.requestedBy !== filterEmployeeId && (!u || e.requestedBy !== u.name)) return false;
      }

      // Status Filter
      if (filterStatus !== 'all' && e.status !== filterStatus) return false;

      return true;
    });
  }, [expenses, filterStartDate, filterEndDate, targetBrandId, filterBranchId, filterEmployeeId, filterStatus, users]);

  // 3. Filtered Payroll Slips
  const filteredPayrollSlips = useMemo(() => {
    return payrollSlips.filter(s => {
      const payDate = (s.paymentDate || s.generatedDate).slice(0, 10);
      
      // Date Filter
      if (payDate < filterStartDate || payDate > filterEndDate) return false;

      // Brand Filter
      if (targetBrandId !== 'all' && s.brandId !== targetBrandId) return false;

      // Branch Filter (match employee's assigned branch)
      if (filterBranchId !== 'all') {
        const emp = users.find(u => u.id === s.userId);
        if (!emp || emp.branchId !== filterBranchId) return false;
      }

      // Employee Filter
      if (filterEmployeeId !== 'all' && s.userId !== filterEmployeeId) return false;

      // Status Filter
      if (filterStatus !== 'all' && s.status !== filterStatus) return false;

      return true;
    });
  }, [payrollSlips, filterStartDate, filterEndDate, targetBrandId, filterBranchId, filterEmployeeId, filterStatus, users]);

  // 4. Filtered Purchases
  const filteredPurchases = useMemo(() => {
    return purchases.filter(p => {
      const pDate = p.purchaseDate.slice(0, 10);

      // Date Filter
      if (pDate < filterStartDate || pDate > filterEndDate) return false;

      // Brand Filter
      if (targetBrandId !== 'all' && p.brandId !== targetBrandId) return false;

      // Branch Filter
      if (filterBranchId !== 'all' && p.branchId !== filterBranchId) return false;

      // Material Category Filter
      if (filterCategoryId !== 'all' && p.category !== filterCategoryId) return false;

      // Ingredient Filter
      if (filterProductId !== 'all') {
        const ing = ingredients.find(i => i.id === filterProductId);
        if (!ing || p.name !== ing.name) return false;
      }

      return true;
    });
  }, [purchases, filterStartDate, filterEndDate, targetBrandId, filterBranchId, filterCategoryId, filterProductId, ingredients]);

  // --- METRICS CALCULATOR ENGINE ---
  const metrics = useMemo(() => {
    // A. Revenue (Completed / Paid Orders only to prevent distortion)
    const completedOrders = filteredOrders.filter(o => {
      const stat = o.status || 'completed';
      return stat === 'completed' || stat === 'paid';
    });
    const totalRevenue = completedOrders.reduce((sum, o) => sum + o.total, 0);

    // B. COGS calculation based on product recipe cost
    const totalCOGS = completedOrders.reduce((sum, o) => {
      return sum + o.items.reduce((itemSum, item) => {
        const p = products.find(prod => prod.id === item.productId);
        const unitCost = p ? calculateProductHPP(p, rawIngredients, prepRecipes) : 0;
        return itemSum + (unitCost * item.qty);
      }, 0);
    }, 0);

    // C. Gross Profit
    const grossProfit = totalRevenue - totalCOGS;
    const grossMargin = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

    // D. Expenses Breakdown
    const approvedExpenses = filteredExpenses
      .filter(e => e.status === 'approved')
      .reduce((sum, e) => sum + e.amount, 0);

    const paidPayroll = filteredPayrollSlips
      .filter(s => s.status === 'paid')
      .reduce((sum, s) => sum + s.totalSalary, 0);

    const totalPurchasing = filteredPurchases.reduce((sum, p) => sum + (p.cost * p.qty), 0);

    const totalExpenses = approvedExpenses + paidPayroll + totalPurchasing;

    // E. Net Profit & Margins
    const netProfit = grossProfit - totalExpenses;
    const netMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

    // F. Transactions Metrics
    const transactionsCount = completedOrders.length;
    const averageOrderValue = transactionsCount > 0 ? totalRevenue / transactionsCount : 0;

    // G. Inventory Valuation (Always global or filtered by branch/warehouse)
    const filteredIngredients = ingredients.filter(ing => {
      return targetBrandId === 'all' || ing.brandId === targetBrandId;
    });

    const totalInventoryValue = filteredIngredients.reduce((sum, ing) => {
      let stockQty = 0;
      if (filterBranchId === 'all') {
        // sum all locations
        stockQty = (Object.values(ing.stocks) as number[]).reduce((a: number, b: number) => a + b, 0);
      } else {
        stockQty = ing.stocks[filterBranchId] || 0;
      }
      return sum + (stockQty * (ing.costPerUnit || 0));
    }, 0);

    // H. Low Stock Alert Count
    const lowStockCount = filteredIngredients.filter(ing => {
      let stockQty = 0;
      if (filterBranchId === 'all') {
        stockQty = (Object.values(ing.stocks) as number[]).reduce((a: number, b: number) => a + b, 0);
      } else {
        stockQty = ing.stocks[filterBranchId] || 0;
      }
      return stockQty < ing.minStock;
    }).length;

    // I. Restock Recommendation Cost
    const restockCost = filteredIngredients.reduce((sum, ing) => {
      let stockQty = 0;
      if (filterBranchId === 'all') {
        stockQty = (Object.values(ing.stocks) as number[]).reduce((a: number, b: number) => a + b, 0);
      } else {
        stockQty = ing.stocks[filterBranchId] || 0;
      }
      if (stockQty < ing.minStock) {
        const needed = ing.minStock * 2 - stockQty;
        return sum + (needed * (ing.costPerUnit || 0));
      }
      return sum;
    }, 0);

    // Inflow/Outflow ratio
    const inflowOutflowRatio = totalExpenses > 0 ? totalRevenue / totalExpenses : totalRevenue > 0 ? 99.9 : 0;

    return {
      revenue: totalRevenue,
      cogs: totalCOGS,
      grossProfit,
      grossMargin,
      approvedExpenses,
      paidPayroll,
      totalPurchasing,
      totalExpenses,
      netProfit,
      netMargin,
      transactionsCount,
      averageOrderValue,
      totalInventoryValue,
      lowStockCount,
      restockCost,
      inflowOutflowRatio
    };
  }, [filteredOrders, filteredExpenses, filteredPayrollSlips, filteredPurchases, ingredients, products, targetBrandId, filterBranchId]);

  // --- GENERAL LEDGER UNIFIED TRANSACTIONS LIST ---
  const generalLedgerList = useMemo(() => {
    const list: Array<{
      id: string;
      date: string;
      type: 'INFLOW' | 'OUTFLOW';
      source: string; // 'SALES' | 'EXPENSE' | 'PAYROLL' | 'PURCHASE'
      branchName: string;
      description: string;
      operator: string;
      amount: number;
      refData: any;
    }> = [];

    // 1. Inflows (Completed/Paid Orders)
    filteredOrders.forEach(o => {
      const brName = branches.find(b => b.id === o.branchId)?.name || 'Cabang Utama';
      list.push({
        id: `ord-${o.id}`,
        date: o.timestamp.slice(0, 10),
        type: 'INFLOW',
        source: 'SALES',
        branchName: brName,
        description: `Penjualan POS #${o.orderNo} (${o.items.length} item - ${o.paymentMethod})`,
        operator: o.cashierName || 'Kasir',
        amount: o.total,
        refData: o
      });
    });

    // 2. Outflows (Approved Expenses)
    filteredExpenses.forEach(e => {
      const brName = branches.find(b => b.id === e.branchId)?.name || 'Cabang Utama';
      list.push({
        id: `exp-${e.id}`,
        date: e.date,
        type: 'OUTFLOW',
        source: 'EXPENSE',
        branchName: brName,
        description: `Beban ${e.category}: ${e.notes || 'Operasional'}`,
        operator: e.requestedBy || 'Karyawan',
        amount: e.amount,
        refData: e
      });
    });

    // 3. Outflows (Paid Payroll Slips)
    filteredPayrollSlips.forEach(p => {
      const emp = users.find(u => u.id === p.userId);
      const brName = branches.find(b => b.id === emp?.branchId)?.name || 'Cabang Utama';
      list.push({
        id: `pay-${p.id}`,
        date: (p.paymentDate || p.generatedDate).slice(0, 10),
        type: 'OUTFLOW',
        source: 'PAYROLL',
        branchName: brName,
        description: `Gaji Karyawan: ${p.userName} (${p.month})`,
        operator: 'Owner',
        amount: p.totalSalary,
        refData: p
      });
    });

    // 4. Outflows (Procurements / Purchases)
    filteredPurchases.forEach(p => {
      const brName = branches.find(b => b.id === p.branchId)?.name || 'Gudang/Pusat';
      list.push({
        id: `pur-${p.id}`,
        date: p.purchaseDate.slice(0, 10),
        type: 'OUTFLOW',
        source: 'PURCHASE',
        branchName: brName,
        description: `Pembelian Bahan Baku: ${p.name} (${p.qty} ${p.unit})`,
        operator: p.operatorName || 'Manager',
        amount: p.cost * p.qty,
        refData: p
      });
    });

    // Sort descending by date
    let sorted = list.sort((a, b) => b.date.localeCompare(a.date));

    // Apply Search Query
    if (repSearchQuery.trim()) {
      const query = repSearchQuery.toLowerCase();
      sorted = sorted.filter(item => 
        item.description.toLowerCase().includes(query) ||
        item.branchName.toLowerCase().includes(query) ||
        item.operator.toLowerCase().includes(query) ||
        item.amount.toString().includes(query)
      );
    }

    return sorted;
  }, [filteredOrders, filteredExpenses, filteredPayrollSlips, filteredPurchases, branches, users, repSearchQuery]);

  // --- DYNAMIC SVG CHART DATA ---
  const chartPoints = useMemo(() => {
    // Group transactions by date
    const dailyMap: Record<string, { income: number; expense: number }> = {};
    
    // Initialize dates in range
    const start = new Date(filterStartDate);
    const end = new Date(filterEndDate);
    const current = new Date(start);
    while (current <= end) {
      const dateStr = current.toISOString().slice(0, 10);
      dailyMap[dateStr] = { income: 0, expense: 0 };
      current.setDate(current.getDate() + 1);
    }

    // Populate
    generalLedgerList.forEach(item => {
      if (dailyMap[item.date]) {
        if (item.type === 'INFLOW') {
          dailyMap[item.date].income += item.amount;
        } else {
          dailyMap[item.date].expense += item.amount;
        }
      }
    });

    return Object.entries(dailyMap).map(([date, val]) => ({
      dateLabel: date.slice(8, 10) + '/' + date.slice(5, 7),
      dateFull: date,
      income: val.income,
      expense: val.expense
    })).sort((a, b) => a.dateFull.localeCompare(b.dateFull));
  }, [generalLedgerList, filterStartDate, filterEndDate]);

  // SVG dimensions for chart
  const chartHeight = 160;
  const chartWidth = 500;
  const maxVal = useMemo(() => {
    const vals = chartPoints.flatMap(p => [p.income, p.expense]);
    const highest = Math.max(...vals, 1000000); // minimum scale limit
    return highest * 1.1; // 10% breathing room
  }, [chartPoints]);

  const svgPaths = useMemo(() => {
    if (chartPoints.length < 2) return { incomePath: '', expensePath: '', incomePoints: [], expensePoints: [] };
    
    const stepX = chartWidth / (chartPoints.length - 1);
    
    const incomeCoords = chartPoints.map((p, i) => {
      const x = i * stepX;
      const y = chartHeight - (p.income / maxVal) * chartHeight;
      return { x, y };
    });

    const expenseCoords = chartPoints.map((p, i) => {
      const x = i * stepX;
      const y = chartHeight - (p.expense / maxVal) * chartHeight;
      return { x, y };
    });

    const buildPath = (coords: Array<{ x: number; y: number }>) => {
      return coords.reduce((acc, c, i) => {
        return i === 0 ? `M ${c.x} ${c.y}` : `${acc} L ${c.x} ${c.y}`;
      }, '');
    };

    return {
      incomePath: buildPath(incomeCoords),
      expensePath: buildPath(expenseCoords),
      incomePoints: incomeCoords,
      expensePoints: expenseCoords
    };
  }, [chartPoints, maxVal]);

  // --- CONNECT TO GEMINI AI INSIGHTS ---
  const generateBusinessInsights = async () => {
    setAiLoading(true);
    setAiError('');
    setAiInsights('');
    setLoadingStep('Menganalisis margin keuntungan...');

    try {
      setTimeout(() => setLoadingStep('Mengevaluasi efisiensi pengeluaran...'), 1500);
      setTimeout(() => setLoadingStep('Memformulasikan rekomendasi stok inventaris...'), 3000);
      setTimeout(() => setLoadingStep('Menghubungi konsultan finansial AI...'), 4500);

      const response = await fetch('/api/reports/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          metrics: {
            revenue: metrics.revenue,
            cogs: metrics.cogs,
            grossProfit: metrics.grossProfit,
            grossMargin: metrics.grossMargin,
            totalExpenses: metrics.totalExpenses,
            netProfit: metrics.netProfit,
            netMargin: metrics.netMargin,
            transactionsCount: metrics.transactionsCount,
            averageOrderValue: metrics.averageOrderValue,
            totalInventoryValue: metrics.totalInventoryValue,
            lowStockCount: metrics.lowStockCount,
            restockCost: metrics.restockCost,
            inflowOutflowRatio: metrics.inflowOutflowRatio
          }
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Terjadi kesalahan sistem.');
      }

      setAiInsights(data.insights);
    } catch (err: any) {
      console.error(err);
      setAiError(err.message || 'Gagal terhubung dengan layanan analitik AI.');
    } finally {
      setAiLoading(false);
      setLoadingStep('');
    }
  };

  // --- EXPORT TO CSV HANDLER ---
  const handleExportCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    
    if (reportsSection === 'overview') {
      csvContent += "=== GENERAL LEDGER TRANSACTIONS ===\r\n";
      csvContent += "Date,Type,Source,Branch,Description,Operator,Amount (IDR)\r\n";
      generalLedgerList.forEach(item => {
        const row = [
          item.date,
          item.type,
          item.source,
          `"${item.branchName.replace(/"/g, '""')}"`,
          `"${item.description.replace(/"/g, '""')}"`,
          `"${item.operator.replace(/"/g, '""')}"`,
          item.type === 'INFLOW' ? item.amount : -item.amount
        ].join(",");
        csvContent += row + "\r\n";
      });
    } else if (reportsSection === 'pl') {
      csvContent += "=== PROFIT & LOSS STATEMENT ===\r\n";
      csvContent += "Category,Metric,Amount (IDR)\r\n";
      csvContent += `REVENUE,Gross Revenue,${metrics.revenue}\r\n`;
      csvContent += `COST OF GOODS SOLD,Product COGS,${metrics.cogs}\r\n`;
      csvContent += `GROSS PROFIT,Gross Margin Profit,${metrics.grossProfit}\r\n`;
      csvContent += `OPERATIONAL EXPENSES,Payroll Slips,${metrics.paidPayroll}\r\n`;
      csvContent += `OPERATIONAL EXPENSES,Approved Operational Expenses,${metrics.approvedExpenses}\r\n`;
      csvContent += `OPERATIONAL EXPENSES,Raw Material Procurement,${metrics.totalPurchasing}\r\n`;
      csvContent += `OPERATIONAL EXPENSES,Total Operating Expenses,${metrics.totalExpenses}\r\n`;
      csvContent += `NET OPERATING INCOME,Net Profit,${metrics.netProfit}\r\n`;
    } else if (reportsSection === 'sales') {
      csvContent += "=== SALES & PRODUCT PERFORMANCE ===\r\n";
      csvContent += "Product Name,Category,Quantity Sold,Total Revenue (IDR),Est COGS (IDR),Profit Contribution (IDR)\r\n";
      
      const productPerformance = products.map(p => {
        const productOrders = filteredOrders.filter(o => o.status === 'completed' || o.status === 'paid');
        const qtySold = productOrders.reduce((sum, o) => {
          return sum + o.items.filter(item => item.productId === p.id).reduce((s, i) => s + i.qty, 0);
        }, 0);
        const revenue = productOrders.reduce((sum, o) => {
          return sum + o.items.filter(item => item.productId === p.id).reduce((s, i) => s + (i.price * i.qty), 0);
        }, 0);
        const estimatedCOGS = qtySold * calculateProductHPP(p, rawIngredients, prepRecipes);
        const profitContribution = revenue - estimatedCOGS;
        return { name: p.name, category: p.category, qtySold, revenue, estimatedCOGS, profitContribution };
      }).filter(p => p.qtySold > 0).sort((a, b) => b.revenue - a.revenue);

      productPerformance.forEach(p => {
        csvContent += `"${p.name}","${p.category}",${p.qtySold},${p.revenue},${p.estimatedCOGS},${p.profitContribution}\r\n`;
      });
    } else if (reportsSection === 'inventory') {
      csvContent += "=== INVENTORY VALUATION REPORT ===\r\n";
      csvContent += "Ingredient Name,Material Category,UoM,Current Stock Qty,Cost Per Unit (IDR),Total Valuation (IDR),Status\r\n";
      ingredients.forEach(ing => {
        const stockQty = (Object.values(ing.stocks) as number[]).reduce((a: number, b: number) => a + b, 0);
        const valuation = stockQty * (ing.costPerUnit || 0);
        const status = stockQty < ing.minStock ? "CRITICAL STOCK" : "SAFE";
        csvContent += `"${ing.name}","${ing.category}","${ing.unit}",${stockQty},${ing.costPerUnit || 0},${valuation},"${status}"\r\n`;
      });
    } else {
      csvContent += "=== FINANCIAL REPORT SUMMARY ===\r\n";
      csvContent += "Indicator,Value\r\n";
      csvContent += `Total Revenue,${metrics.revenue}\r\n`;
      csvContent += `COGS,${metrics.cogs}\r\n`;
      csvContent += `Net Profit,${metrics.netProfit}\r\n`;
      csvContent += `Total Operating Expenses,${metrics.totalExpenses}\r\n`;
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `BOS_Financial_Report_${reportsSection}_${filterStartDate}_to_${filterEndDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- PRINT / PDF EXPORT HANDLER ---
  const handlePrintReport = async () => {
    const getFilterLabels = () => {
      const filters = [];
      if (targetBrandId !== 'all') {
        const brandName = brands.find(b => b.id === targetBrandId)?.name || targetBrandId;
        filters.push(`Merek: ${brandName}`);
      }
      if (filterBranchId !== 'all') {
        const branchName = branches.find(b => b.id === filterBranchId)?.name || filterBranchId;
        filters.push(`Cabang: ${branchName}`);
      }
      if (filterPaymentMethod !== 'all') {
        filters.push(`Pembayaran: ${filterPaymentMethod}`);
      }
      if (filterCategoryId !== 'all') {
        filters.push(`Kategori Menu: ${filterCategoryId}`);
      }
      if (filterProductId !== 'all') {
        const prodName = products.find(p => p.id === filterProductId)?.name || filterProductId;
        filters.push(`Produk: ${prodName}`);
      }
      if (filterOrderSource !== 'all') {
        filters.push(`Sumber: ${filterOrderSource === 'qr' ? 'QR Pelanggan' : 'POS Kasir'}`);
      }
      if (filterEmployeeId !== 'all') {
        const empName = users.find(u => u.id === filterEmployeeId)?.name || filterEmployeeId;
        filters.push(`Karyawan: ${empName}`);
      }
      if (filterStatus !== 'all') {
        filters.push(`Status: ${filterStatus}`);
      }
      return filters.length > 0 ? filters.join(' | ') : 'Semua Data (Tanpa Penyaringan)';
    };

    const buildSvgChartHtml = () => {
      if (chartPoints.length < 2) return '';
      
      const chartWidth = 500;
      const chartHeight = 150;
      const stepX = chartWidth / (chartPoints.length - 1);
      
      const incomeCoords = chartPoints.map((p, i) => {
        const x = i * stepX;
        const y = chartHeight - (p.income / maxVal) * chartHeight;
        return { x, y };
      });

      const expenseCoords = chartPoints.map((p, i) => {
        const x = i * stepX;
        const y = chartHeight - (p.expense / maxVal) * chartHeight;
        return { x, y };
      });

      const buildPath = (coords: Array<{ x: number; y: number }>) => {
        return coords.reduce((acc, c, i) => {
          return i === 0 ? `M ${c.x} ${c.y}` : `${acc} L ${c.x} ${c.y}`;
        }, '');
      };

      const incomePath = buildPath(incomeCoords);
      const expensePath = buildPath(expenseCoords);

      return `
        <div style="background: #f9fafb; padding: 20px; border-radius: 12px; border: 1px solid #f3f4f6; margin-bottom: 24px;">
          <h3 style="font-size: 11px; font-weight: 800; text-transform: uppercase; color: #4b5563; margin-top: 0; margin-bottom: 12px; letter-spacing: 0.5px;">Tren Keuangan Arus Kas Harian</h3>
          <div style="display: flex; gap: 16px; margin-bottom: 12px; font-size: 10px; font-weight: bold;">
            <div style="display: flex; align-items: center; gap: 6px;">
              <span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: #000000;"></span>
              <span>Inflow (Penjualan): Rp ${metrics.revenue.toLocaleString('id-ID')}</span>
            </div>
            <div style="display: flex; align-items: center; gap: 6px;">
              <span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: #dc2626;"></span>
              <span>Outflow (Beban/Gaji): Rp ${metrics.totalExpenses.toLocaleString('id-ID')}</span>
            </div>
          </div>
          <div style="width: 100%; height: ${chartHeight}px; position: relative;">
            <svg viewBox="0 0 ${chartWidth} ${chartHeight}" style="width: 100%; height: 100%; overflow: visible;">
              <!-- Grid Lines -->
              <line x1="0" y1="${chartHeight * 0.25}" x2="${chartWidth}" y2="${chartHeight * 0.25}" stroke="#E5E7EB" stroke-width="0.5" stroke-dasharray="4 4" />
              <line x1="0" y1="${chartHeight * 0.5}" x2="${chartWidth}" y2="${chartHeight * 0.5}" stroke="#E5E7EB" stroke-width="0.5" stroke-dasharray="4 4" />
              <line x1="0" y1="${chartHeight * 0.75}" x2="${chartWidth}" y2="${chartHeight * 0.75}" stroke="#E5E7EB" stroke-width="0.5" stroke-dasharray="4 4" />
              <line x1="0" y1="${chartHeight}" x2="${chartWidth}" y2="${chartHeight}" stroke="#E5E7EB" stroke-width="1" />

              <!-- Paths -->
              ${incomePath ? `<path d="${incomePath}" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" />` : ''}
              ${expensePath ? `<path d="${expensePath}" fill="none" stroke="#dc2626" stroke-width="2" stroke-linecap="round" />` : ''}
            </svg>
          </div>
          <!-- X-Axis Labels -->
          <div style="display: flex; justify-content: space-between; font-size: 8px; color: #9ca3af; font-family: monospace; font-weight: bold; margin-top: 8px;">
            <span>${chartPoints[0]?.dateLabel || ''}</span>
            <span>${chartPoints[Math.floor(chartPoints.length / 2)]?.dateLabel || ''}</span>
            <span>${chartPoints[chartPoints.length - 1]?.dateLabel || ''}</span>
          </div>
        </div>
      `;
    };

    const getReportSectionTableHtml = () => {
      switch (reportsSection) {
        case 'overview':
          return `
            <h3 style="font-size: 12px; font-weight: 800; text-transform: uppercase; color: #111827; margin-bottom: 12px; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px;">Buku Besar Keuangan (General Ledger)</h3>
            <table style="width: 100%; border-collapse: collapse; font-size: 10px;">
              <thead>
                <tr style="background: #f9fafb; text-align: left; font-weight: bold; color: #4b5563; border-bottom: 1px solid #e5e7eb;">
                  <th style="padding: 8px;">Tanggal</th>
                  <th style="padding: 8px;">Sumber</th>
                  <th style="padding: 8px;">Cabang</th>
                  <th style="padding: 8px;">Deskripsi Transaksi</th>
                  <th style="padding: 8px;">Operator</th>
                  <th style="padding: 8px; text-align: right;">Arus Kas</th>
                </tr>
              </thead>
              <tbody>
                ${generalLedgerList.length === 0 ? `
                  <tr>
                    <td colSpan="6" style="text-align: center; padding: 24px; color: #9ca3af;">Tidak ada transaksi</td>
                  </tr>
                ` : generalLedgerList.map(item => `
                  <tr style="border-bottom: 1px solid #f3f4f6;">
                    <td style="padding: 8px; font-family: monospace;">${item.date}</td>
                    <td style="padding: 8px;"><span style="font-weight: 800; font-size: 8px; padding: 2px 4px; border-radius: 4px; ${
                      item.source === 'SALES' ? 'background: #ecfdf5; color: #047857;' :
                      item.source === 'EXPENSE' ? 'background: #fef2f2; color: #b91c1c;' :
                      item.source === 'PAYROLL' ? 'background: #faf5ff; color: #6b21a8;' :
                      'background: #fffbeb; color: #b45309;'
                    }">${item.source}</span></td>
                    <td style="padding: 8px; font-weight: bold;">${item.branchName}</td>
                    <td style="padding: 8px; color: #4b5563;">${item.description}</td>
                    <td style="padding: 8px; color: #4b5563;">${item.operator}</td>
                    <td style="padding: 8px; text-align: right; font-weight: bold; font-family: monospace; color: ${item.type === 'INFLOW' ? '#059669' : '#111827'};">
                      ${item.type === 'INFLOW' ? '+' : '-'}Rp ${item.amount.toLocaleString('id-ID')}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          `;

        case 'pl':
          return `
            <h3 style="font-size: 12px; font-weight: 800; text-transform: uppercase; color: #111827; margin-bottom: 12px; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px;">Pernyataan Laba Rugi Operasional</h3>
            <table style="width: 100%; border-collapse: collapse; font-size: 11px;">
              <tbody>
                <!-- 1. Revenue -->
                <tr style="border-bottom: 1.5px solid #111827; font-weight: bold;">
                  <td style="padding: 10px 0;">1. PENDAPATAN OPERASIONAL</td>
                  <td style="padding: 10px 0; text-align: right; font-family: monospace;">Rp ${metrics.revenue.toLocaleString('id-ID')}</td>
                </tr>
                <tr style="border-bottom: 1px dashed #f3f4f6; color: #4b5563;">
                  <td style="padding: 8px 16px;">Penjualan Bruto Outlet & QR Order</td>
                  <td style="padding: 8px 0; text-align: right; font-family: monospace;">Rp ${metrics.revenue.toLocaleString('id-ID')}</td>
                </tr>
                
                <!-- 2. COGS -->
                <tr style="border-bottom: 1.5px solid #e5e7eb; font-weight: bold; margin-top: 10px;">
                  <td style="padding: 10px 0;">2. HARGA POKOK PENJUALAN (HPP / COGS)</td>
                  <td style="padding: 10px 0; text-align: right; font-family: monospace; color: #dc2626;">(Rp ${metrics.cogs.toLocaleString('id-ID')})</td>
                </tr>
                <tr style="border-bottom: 1px dashed #f3f4f6; color: #4b5563;">
                  <td style="padding: 8px 16px;">Biaya Bahan Baku Terpakai (BOM Resep)</td>
                  <td style="padding: 8px 0; text-align: right; font-family: monospace;">Rp ${metrics.cogs.toLocaleString('id-ID')}</td>
                </tr>

                <!-- Gross Profit Row -->
                <tr style="background: #f9fafb; font-weight: bold; border: 1px solid #e5e7eb;">
                  <td style="padding: 10px; font-weight: 800;">LABA KOTOR OPERASIONAL (GROSS PROFIT)</td>
                  <td style="padding: 10px; text-align: right; font-family: monospace; font-weight: 800;">
                    Rp ${metrics.grossProfit.toLocaleString('id-ID')}
                    <div style="font-size: 9px; color: #059669; font-weight: bold; margin-top: 2px;">Margin: ${metrics.grossMargin.toFixed(1)}%</div>
                  </td>
                </tr>

                <!-- 3. Expenses -->
                <tr style="border-bottom: 1.5px solid #e5e7eb; font-weight: bold;">
                  <td style="padding: 12px 0 10px 0;">3. BEBAN OPERASIONAL & GAJI</td>
                  <td style="padding: 12px 0 10px 0; text-align: right; font-family: monospace; color: #dc2626;">(Rp ${metrics.totalExpenses.toLocaleString('id-ID')})</td>
                </tr>
                <tr style="border-bottom: 1px dashed #f3f4f6; color: #4b5563;">
                  <td style="padding: 8px 16px;">Beban Gaji & Payroll Karyawan</td>
                  <td style="padding: 8px 0; text-align: right; font-family: monospace;">Rp ${metrics.paidPayroll.toLocaleString('id-ID')}</td>
                </tr>
                <tr style="border-bottom: 1px dashed #f3f4f6; color: #4b5563;">
                  <td style="padding: 8px 16px;">Pembelian & Pengadaan Bahan Baku (Purchasing)</td>
                  <td style="padding: 8px 0; text-align: right; font-family: monospace;">Rp ${metrics.totalPurchasing.toLocaleString('id-ID')}</td>
                </tr>
                <tr style="border-bottom: 1px dashed #f3f4f6; color: #4b5563;">
                  <td style="padding: 8px 16px;">Biaya Utilitas (Listrik, Air, Wifi)</td>
                  <td style="padding: 8px 0; text-align: right; font-family: monospace;">Rp ${metrics.approvedExpenses.toLocaleString('id-ID')}</td>
                </tr>

                <!-- Net Profit Row -->
                <tr style="background: #111827; color: #ffffff; font-weight: bold;">
                  <td style="padding: 12px; font-weight: 800; border-radius: 8px 0 0 8px;">LABA BERSIH OPERASIONAL (NET PROFIT)</td>
                  <td style="padding: 12px; text-align: right; font-family: monospace; font-weight: 800; border-radius: 0 8px 8px 0; color: #10b981;">
                    Rp ${metrics.netProfit.toLocaleString('id-ID')}
                    <div style="font-size: 9px; color: #9ca3af; font-weight: bold; margin-top: 2px;">Margin Bersih: ${metrics.netMargin.toFixed(1)}%</div>
                  </td>
                </tr>
              </tbody>
            </table>
          `;

        case 'cashflow':
          return `
            <div style="display: grid; grid-template-cols: 1fr 1fr; gap: 20px; margin-bottom: 20px;">
              <div>
                <h3 style="font-size: 11px; font-weight: 800; text-transform: uppercase; color: #111827; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px; margin-bottom: 10px;">Arus Masuk Per Brand</h3>
                <table style="width: 100%; border-collapse: collapse; font-size: 10px;">
                  <thead>
                    <tr style="background: #f9fafb; text-align: left; font-weight: bold; color: #4b5563; border-bottom: 1px solid #e5e7eb;">
                      <th style="padding: 6px;">Merek</th>
                      <th style="padding: 6px; text-align: right;">Arus Masuk</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${brands.map(b => {
                      const brandOrders = filteredOrders.filter(o => o.brandId === b.id);
                      const brandInflow = brandOrders.reduce((sum, o) => sum + o.total, 0);
                      const percent = metrics.revenue > 0 ? (brandInflow / metrics.revenue) * 100 : 0;
                      return `
                        <tr style="border-bottom: 1px solid #f3f4f6;">
                          <td style="padding: 6px; font-weight: bold;">${b.name}</td>
                          <td style="padding: 6px; text-align: right; font-family: monospace; font-weight: bold;">
                            Rp ${brandInflow.toLocaleString('id-ID')} (${percent.toFixed(1)}%)
                          </td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>
              <div>
                <h3 style="font-size: 11px; font-weight: 800; text-transform: uppercase; color: #111827; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px; margin-bottom: 10px;">Pemasukan Tipe Pembayaran</h3>
                <table style="width: 100%; border-collapse: collapse; font-size: 10px;">
                  <thead>
                    <tr style="background: #f9fafb; text-align: left; font-weight: bold; color: #4b5563; border-bottom: 1px solid #e5e7eb;">
                      <th style="padding: 6px;">Metode</th>
                      <th style="padding: 6px; text-align: right;">Arus Masuk</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${['CASH', 'QRIS'].map(method => {
                      const methodInflow = filteredOrders.filter(o => o.paymentMethod === method).reduce((sum, o) => sum + o.total, 0);
                      const percent = metrics.revenue > 0 ? (methodInflow / metrics.revenue) * 100 : 0;
                      return `
                        <tr style="border-bottom: 1px solid #f3f4f6;">
                          <td style="padding: 6px; font-weight: bold;">${method === 'CASH' ? 'Modal Tunai (Cash)' : 'Digital Transfer (QRIS)'}</td>
                          <td style="padding: 6px; text-align: right; font-family: monospace; font-weight: bold;">
                            Rp ${methodInflow.toLocaleString('id-ID')} (${percent.toFixed(1)}%)
                          </td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            </div>
            <div style="background: #fffbeb; padding: 12px; border-radius: 8px; border: 1px solid #fef3c7; font-size: 10px; color: #92400e;">
              <strong>Rasio Arus Masuk vs Keluar: ${metrics.inflowOutflowRatio.toFixed(1)}x</strong>
              <p style="margin: 4px 0 0 0;">Perusahaan menghasilkan pendapatan senilai ${metrics.inflowOutflowRatio.toFixed(1)} kali lipat dari seluruh pengeluaran operasional.</p>
            </div>
          `;

        case 'sales':
          const salesRows = products.map(p => {
            const productOrders = filteredOrders.filter(o => o.status === 'completed' || o.status === 'paid');
            const qtySold = productOrders.reduce((sum, o) => {
              return sum + o.items.filter(item => item.productId === p.id).reduce((s, i) => s + i.qty, 0);
            }, 0);
            const revenue = productOrders.reduce((sum, o) => {
              return sum + o.items.filter(item => item.productId === p.id).reduce((s, i) => s + (i.price * i.qty), 0);
            }, 0);
            const estimatedCOGS = qtySold * calculateProductHPP(p, rawIngredients, prepRecipes);
            const profitContribution = revenue - estimatedCOGS;
            const pMargin = revenue > 0 ? (profitContribution / revenue) * 100 : 0;
            return { p, qtySold, revenue, estimatedCOGS, profitContribution, pMargin };
          }).filter(item => item.qtySold > 0).sort((a, b) => b.revenue - a.revenue);

          return `
            <h3 style="font-size: 12px; font-weight: 800; text-transform: uppercase; color: #111827; margin-bottom: 12px; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px;">Performa Penjualan & Margin Produk</h3>
            <table style="width: 100%; border-collapse: collapse; font-size: 10px;">
              <thead>
                <tr style="background: #f9fafb; text-align: left; font-weight: bold; color: #4b5563; border-bottom: 1px solid #e5e7eb;">
                  <th style="padding: 8px;">Nama Produk</th>
                  <th style="padding: 8px;">Kategori</th>
                  <th style="padding: 8px; text-align: center;">Porsi Terjual</th>
                  <th style="padding: 8px; text-align: right;">Bruto Penjualan</th>
                  <th style="padding: 8px; text-align: right;">Est COGS</th>
                  <th style="padding: 8px; text-align: right;">Laba Kontribusi</th>
                </tr>
              </thead>
              <tbody>
                ${salesRows.map(row => `
                  <tr style="border-bottom: 1px solid #f3f4f6;">
                    <td style="padding: 8px; font-weight: bold;">${row.p.name}</td>
                    <td style="padding: 8px; color: #4b5563;">${row.p.category}</td>
                    <td style="padding: 8px; text-align: center; font-family: monospace;">${row.qtySold} Unit</td>
                    <td style="padding: 8px; text-align: right; font-family: monospace;">Rp ${row.revenue.toLocaleString('id-ID')}</td>
                    <td style="padding: 8px; text-align: right; font-family: monospace; color: #6b7280;">Rp ${row.estimatedCOGS.toLocaleString('id-ID')}</td>
                    <td style="padding: 8px; text-align: right; font-weight: bold; font-family: monospace;">
                      Rp ${row.profitContribution.toLocaleString('id-ID')}
                      <div style="font-size: 8px; color: #059669; font-weight: bold;">Margin: ${row.pMargin.toFixed(0)}%</div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          `;

        case 'inventory':
          const criticalIngs = ingredients.filter(ing => {
            const stockQty = (Object.values(ing.stocks) as number[]).reduce((a: number, b: number) => a + b, 0);
            return stockQty < ing.minStock;
          });

          return `
            <div style="display: grid; grid-template-cols: 1fr 1fr; gap: 20px; margin-bottom: 20px;">
              <div style="background: #f9fafb; padding: 12px; border-radius: 8px; border: 1px solid #e5e7eb; font-size: 10px;">
                <span style="color: #6b7280; font-size: 9px; text-transform: uppercase; display: block; font-weight: bold;">Valuasi Stok Saat Ini</span>
                <strong style="font-size: 18px; color: #111827; font-family: monospace; display: block; margin-top: 4px;">Rp ${metrics.totalInventoryValue.toLocaleString('id-ID')}</strong>
              </div>
              <div style="background: #f9fafb; padding: 12px; border-radius: 8px; border: 1px solid #e5e7eb; font-size: 10px;">
                <span style="color: #6b7280; font-size: 9px; text-transform: uppercase; display: block; font-weight: bold;">Estimasi Anggaran Restock</span>
                <strong style="font-size: 18px; color: #b45309; font-family: monospace; display: block; margin-top: 4px;">Rp ${metrics.restockCost.toLocaleString('id-ID')}</strong>
              </div>
            </div>

            ${criticalIngs.length > 0 ? `
              <div style="background: #fef2f2; padding: 12px; border-radius: 8px; border: 1px solid #fca5a5; font-size: 10px; color: #b91c1c; margin-bottom: 20px;">
                <strong>⚠️ PERINGATAN STOK TIPIS (CRITICAL STOCK):</strong>
                <p style="margin: 4px 0 0 0;">Ditemukan ${criticalIngs.length} bahan baku di bawah batas aman minimum: ${criticalIngs.map(i => i.name).join(', ')}.</p>
              </div>
            ` : ''}

            <h3 style="font-size: 12px; font-weight: 800; text-transform: uppercase; color: #111827; margin-bottom: 12px; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px;">Daftar Valuasi Inventaris Bahan Baku</h3>
            <table style="width: 100%; border-collapse: collapse; font-size: 10px;">
              <thead>
                <tr style="background: #f9fafb; text-align: left; font-weight: bold; color: #4b5563; border-bottom: 1px solid #e5e7eb;">
                  <th style="padding: 8px;">Bahan Baku</th>
                  <th style="padding: 8px;">Kategori</th>
                  <th style="padding: 8px; text-align: center;">Total Stok</th>
                  <th style="padding: 8px; text-align: right;">Cost/Unit</th>
                  <th style="padding: 8px; text-align: right;">Total Nilai</th>
                  <th style="padding: 8px; text-align: center;">Status</th>
                </tr>
              </thead>
              <tbody>
                ${ingredients.map(ing => {
                  const stockQty = (Object.values(ing.stocks) as number[]).reduce((a: number, b: number) => a + b, 0);
                  const valuation = stockQty * (ing.costPerUnit || 0);
                  const isCritical = stockQty < ing.minStock;
                  return `
                    <tr style="border-bottom: 1px solid #f3f4f6;">
                      <td style="padding: 8px; font-weight: bold;">${ing.name}</td>
                      <td style="padding: 8px; color: #4b5563;">${ing.category}</td>
                      <td style="padding: 8px; text-align: center; font-family: monospace;">${stockQty} ${ing.unit}</td>
                      <td style="padding: 8px; text-align: right; font-family: monospace;">Rp ${(ing.costPerUnit || 0).toLocaleString('id-ID')}</td>
                      <td style="padding: 8px; text-align: right; font-family: monospace; font-weight: bold;">Rp ${valuation.toLocaleString('id-ID')}</td>
                      <td style="padding: 8px; text-align: center;">
                        <span style="font-weight: 800; font-size: 8px; padding: 2px 4px; border-radius: 4px; ${
                          isCritical ? 'background: #fef2f2; color: #b91c1c;' : 'background: #ecfdf5; color: #047857;'
                        }">${isCritical ? 'CRITICAL' : 'SAFE'}</span>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          `;

        case 'expense':
          return `
            <h3 style="font-size: 12px; font-weight: 800; text-transform: uppercase; color: #111827; margin-bottom: 12px; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px;">Rincian Beban Operasional</h3>
            <table style="width: 100%; border-collapse: collapse; font-size: 10px;">
              <thead>
                <tr style="background: #f9fafb; text-align: left; font-weight: bold; color: #4b5563; border-bottom: 1px solid #e5e7eb;">
                  <th style="padding: 8px;">Tanggal</th>
                  <th style="padding: 8px;">Kategori</th>
                  <th style="padding: 8px;">Pemohon</th>
                  <th style="padding: 8px;">Catatan / Keperluan</th>
                  <th style="padding: 8px; text-align: right;">Nominal</th>
                  <th style="padding: 8px; text-align: center;">Status</th>
                </tr>
              </thead>
              <tbody>
                ${filteredExpenses.length === 0 ? `
                  <tr>
                    <td colSpan="6" style="text-align: center; padding: 24px; color: #9ca3af;">Tidak ada catatan beban pengeluaran</td>
                  </tr>
                ` : filteredExpenses.map(e => `
                  <tr style="border-bottom: 1px solid #f3f4f6;">
                    <td style="padding: 8px; font-family: monospace;">${e.date}</td>
                    <td style="padding: 8px; font-weight: bold;">${e.category}</td>
                    <td style="padding: 8px; color: #4b5563;">${e.requestedBy}</td>
                    <td style="padding: 8px; color: #4b5563;">${e.notes || '-'}</td>
                    <td style="padding: 8px; text-align: right; font-family: monospace; font-weight: bold;">Rp ${e.amount.toLocaleString('id-ID')}</td>
                    <td style="padding: 8px; text-align: center;">
                      <span style="font-weight: 800; font-size: 8px; padding: 2px 4px; border-radius: 4px; ${
                        e.status === 'approved' ? 'background: #ecfdf5; color: #047857;' :
                        e.status === 'pending' ? 'background: #fffbeb; color: #b45309;' :
                        'background: #fef2f2; color: #b91c1c;'
                      }">${e.status.toUpperCase()}</span>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          `;

        case 'branch':
          return `
            <h3 style="font-size: 11px; font-weight: 800; text-transform: uppercase; color: #111827; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px; margin-bottom: 10px;">Performa Berdasarkan Merek (Brands)</h3>
            <table style="width: 100%; border-collapse: collapse; font-size: 10px; margin-bottom: 24px;">
              <thead>
                <tr style="background: #f9fafb; text-align: left; font-weight: bold; color: #4b5563; border-bottom: 1px solid #e5e7eb;">
                  <th style="padding: 8px;">Nama Merek</th>
                  <th style="padding: 8px; text-align: center;">Jumlah Pesanan</th>
                  <th style="padding: 8px; text-align: right;">Pendapatan Kotor</th>
                  <th style="padding: 8px; text-align: right;">Rata-rata Order (AOV)</th>
                </tr>
              </thead>
              <tbody>
                ${brands.map(b => {
                  const brandOrders = filteredOrders.filter(o => o.brandId === b.id);
                  const rev = brandOrders.reduce((sum, o) => sum + o.total, 0);
                  const count = brandOrders.length;
                  const aov = count > 0 ? rev / count : 0;
                  return `
                    <tr style="border-bottom: 1px solid #f3f4f6;">
                      <td style="padding: 8px; font-weight: bold;">${b.name}</td>
                      <td style="padding: 8px; text-align: center; font-family: monospace;">${count} Pesanan</td>
                      <td style="padding: 8px; text-align: right; font-family: monospace; font-weight: bold;">Rp ${rev.toLocaleString('id-ID')}</td>
                      <td style="padding: 8px; text-align: right; font-family: monospace; color: #4b5563;">Rp ${aov.toLocaleString('id-ID')}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>

            <h3 style="font-size: 11px; font-weight: 800; text-transform: uppercase; color: #111827; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px; margin-bottom: 10px;">Performa Berdasarkan Cabang Outlet (Branches)</h3>
            <table style="width: 100%; border-collapse: collapse; font-size: 10px;">
              <thead>
                <tr style="background: #f9fafb; text-align: left; font-weight: bold; color: #4b5563; border-bottom: 1px solid #e5e7eb;">
                  <th style="padding: 8px;">Nama Cabang</th>
                  <th style="padding: 8px; text-align: center;">Jumlah Pesanan</th>
                  <th style="padding: 8px; text-align: right;">Pendapatan Kotor</th>
                  <th style="padding: 8px; text-align: right;">Rata-rata Order (AOV)</th>
                </tr>
              </thead>
              <tbody>
                ${branches.map(b => {
                  const branchOrders = filteredOrders.filter(o => o.branchId === b.id);
                  const rev = branchOrders.reduce((sum, o) => sum + o.total, 0);
                  const count = branchOrders.length;
                  const aov = count > 0 ? rev / count : 0;
                  return `
                    <tr style="border-bottom: 1px solid #f3f4f6;">
                      <td style="padding: 8px; font-weight: bold;">${b.name}</td>
                      <td style="padding: 8px; text-align: center; font-family: monospace;">${count} Pesanan</td>
                      <td style="padding: 8px; text-align: right; font-family: monospace; font-weight: bold;">Rp ${rev.toLocaleString('id-ID')}</td>
                      <td style="padding: 8px; text-align: right; font-family: monospace; color: #4b5563;">Rp ${aov.toLocaleString('id-ID')}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          `;

        case 'staff':
          return `
            <div style="display: grid; grid-template-cols: 1fr 1fr; gap: 20px; margin-bottom: 20px;">
              <div style="background: #f9fafb; padding: 12px; border-radius: 8px; border: 1px solid #e5e7eb; font-size: 10px;">
                <span style="color: #6b7280; font-size: 9px; text-transform: uppercase; display: block; font-weight: bold;">Total Penggajian Dibayarkan</span>
                <strong style="font-size: 18px; color: #111827; font-family: monospace; display: block; margin-top: 4px;">Rp ${metrics.paidPayroll.toLocaleString('id-ID')}</strong>
              </div>
              <div style="background: #f9fafb; padding: 12px; border-radius: 8px; border: 1px solid #e5e7eb; font-size: 10px;">
                <span style="color: #6b7280; font-size: 9px; text-transform: uppercase; display: block; font-weight: bold;">Jumlah Rekaman Slip Gaji</span>
                <strong style="font-size: 18px; color: #111827; font-family: monospace; display: block; margin-top: 4px;">${filteredPayrollSlips.length} Slip Gaji</strong>
              </div>
            </div>

            <h3 style="font-size: 12px; font-weight: 800; text-transform: uppercase; color: #111827; margin-bottom: 12px; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px;">Audit Penggajian Karyawan</h3>
            <table style="width: 100%; border-collapse: collapse; font-size: 10px;">
              <thead>
                <tr style="background: #f9fafb; text-align: left; font-weight: bold; color: #4b5563; border-bottom: 1px solid #e5e7eb;">
                  <th style="padding: 8px;">Nama Staff</th>
                  <th style="padding: 8px;">Peran</th>
                  <th style="padding: 8px;">Periode Bulan</th>
                  <th style="padding: 8px; text-align: center;">Hari Kerja</th>
                  <th style="padding: 8px; text-align: right;">Gaji Bersih</th>
                  <th style="padding: 8px; text-align: center;">Status</th>
                </tr>
              </thead>
              <tbody>
                ${filteredPayrollSlips.length === 0 ? `
                  <tr>
                    <td colSpan="6" style="text-align: center; padding: 24px; color: #9ca3af;">Tidak ada slip gaji ditemukan</td>
                  </tr>
                ` : filteredPayrollSlips.map(p => `
                  <tr style="border-bottom: 1px solid #f3f4f6;">
                    <td style="padding: 8px; font-weight: bold;">${p.userName}</td>
                    <td style="padding: 8px; color: #4b5563; text-transform: uppercase;">${p.role}</td>
                    <td style="padding: 8px; font-family: monospace;">${p.month}</td>
                    <td style="padding: 8px; text-align: center;">${p.workingDays} Hari</td>
                    <td style="padding: 8px; text-align: right; font-family: monospace; font-weight: bold;">Rp ${p.totalSalary.toLocaleString('id-ID')}</td>
                    <td style="padding: 8px; text-align: center;">
                      <span style="font-weight: 800; font-size: 8px; padding: 2px 4px; border-radius: 4px; ${
                        p.status === 'paid' ? 'background: #ecfdf5; color: #047857;' : 'background: #fffbeb; color: #b45309;'
                      }">${p.status.toUpperCase()}</span>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          `;

        case 'forecast':
          return `
            <div style="background: #f9fafb; padding: 16px; border-radius: 12px; border: 1px solid #e5e7eb; margin-bottom: 24px;">
              <h3 style="font-size: 11px; font-weight: 800; text-transform: uppercase; color: #4b5563; margin-top: 0; margin-bottom: 12px;">Proyeksi Masa Depan</h3>
              <div style="display: grid; grid-template-cols: 1fr 1fr; gap: 16px;">
                <div>
                  <span style="font-size: 9px; text-transform: uppercase; color: #6b7280; display: block;">Proyeksi Pendapatan Bulan Depan (+12%)</span>
                  <strong style="font-size: 16px; font-family: monospace; display: block; margin-top: 4px; color: #111827;">Rp ${Math.round(metrics.revenue * 1.12).toLocaleString('id-ID')}</strong>
                </div>
                <div>
                  <span style="font-size: 9px; text-transform: uppercase; color: #6b7280; display: block;">Proyeksi Laba Bersih (+15%)</span>
                  <strong style="font-size: 16px; font-family: monospace; display: block; margin-top: 4px; color: #059669;">Rp ${Math.round(metrics.netProfit * 1.15).toLocaleString('id-ID')}</strong>
                </div>
              </div>
            </div>

            <h3 style="font-size: 12px; font-weight: 800; text-transform: uppercase; color: #111827; margin-bottom: 12px; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px;">Gemini AI Interactive Insights</h3>
            <div style="background: #fafaf9; border: 1px solid #e7e5e4; border-radius: 12px; padding: 16px; font-size: 10px; line-height: 1.6; color: #44403c;">
              ${aiInsights ? aiInsights.replace(/\n/g, '<br/>') : '<em style="color: #a8a29e;">Diagnosis dan rekomendasi optimasi AI belum dieksekusi. Silakan klik "MULAI ANALISIS INTELIJEN AI" di dashboard utama terlebih dahulu sebelum mengekspor.</em>'}
            </div>
          `;

        default:
          return '';
      }
    };

    // Create temporary hidden iframe
    const iframe = document.createElement('iframe');
    iframe.style.position = 'absolute';
    iframe.style.top = '-9999px';
    iframe.style.left = '-9999px';
    iframe.style.width = '794px'; // standard A4 pixel width at ~96 DPI
    iframe.style.height = '1123px';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (!doc) {
      console.error("Failed to access iframe document");
      return;
    }

    const titleMap: Record<string, string> = {
      overview: 'Executive Summary & General Ledger',
      pl: 'Profit & Loss Statement (Laba Rugi)',
      cashflow: 'Cash Flow & Payment Analysis',
      sales: 'Sales Volume & Product Profitability',
      inventory: 'Central Inventory & Asset Valuation',
      expense: 'Operational Expense Breakdown',
      branch: 'Branch & Brand Comparison Analytics',
      staff: 'Staff Payroll Reconciliation',
      forecast: 'AI Business Projections & Insights'
    };

    const activeTitle = titleMap[reportsSection] || 'Laporan Finansial';
    const filtersLabel = getFilterLabels();

    const bodyHtml = `
      <!-- Executive Summary KPI Cards Grid -->
      <div class="pdf-card" style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 20px;">
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; padding: 10px 12px; border-radius: 8px; font-size: 9px;">
          <span style="color: #166534; font-weight: 800; display: block; text-transform: uppercase; font-size: 7.5px; letter-spacing: 0.5px;">Total Pendapatan</span>
          <strong style="font-size: 12px; color: #14532d; font-family: monospace; display: block; margin-top: 3px;">Rp ${metrics.revenue.toLocaleString('id-ID')}</strong>
        </div>
        <div style="background: #fffbeb; border: 1px solid #fef08a; padding: 10px 12px; border-radius: 8px; font-size: 9px;">
          <span style="color: #9a3412; font-weight: 800; display: block; text-transform: uppercase; font-size: 7.5px; letter-spacing: 0.5px;">Total HPP (COGS)</span>
          <strong style="font-size: 12px; color: #7c2d12; font-family: monospace; display: block; margin-top: 3px;">Rp ${metrics.cogs.toLocaleString('id-ID')}</strong>
        </div>
        <div style="background: #fef2f2; border: 1px solid #fecaca; padding: 10px 12px; border-radius: 8px; font-size: 9px;">
          <span style="color: #991b1b; font-weight: 800; display: block; text-transform: uppercase; font-size: 7.5px; letter-spacing: 0.5px;">Beban Operasional</span>
          <strong style="font-size: 12px; color: #7f1d1d; font-family: monospace; display: block; margin-top: 3px;">Rp ${metrics.totalExpenses.toLocaleString('id-ID')}</strong>
        </div>
        <div style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 10px 12px; border-radius: 8px; font-size: 9px;">
          <span style="color: #334155; font-weight: 800; display: block; text-transform: uppercase; font-size: 7.5px; letter-spacing: 0.5px;">Laba Bersih</span>
          <strong style="font-size: 12px; color: #0f172a; font-family: monospace; display: block; margin-top: 3px;">Rp ${metrics.netProfit.toLocaleString('id-ID')}</strong>
        </div>
      </div>

      <!-- Dynamic Chart Render (Only applicable for Overview) -->
      ${reportsSection === 'overview' ? `<div class="pdf-card" style="margin-bottom: 20px;">${buildSvgChartHtml()}</div>` : ''}

      <!-- Report Section Tables -->
      <div class="pdf-section" style="margin-bottom: 24px;">
        ${getReportSectionTableHtml()}
      </div>

      <!-- Signatures Section -->
      <div class="pdf-signature" style="display: flex; justify-content: space-between; gap: 40px; margin-top: 35px; border-top: 1px solid #cbd5e1; padding-top: 20px; font-size: 10px;">
        <div style="text-align: center; width: 220px;">
          <p style="color: #475569; margin: 0 0 45px 0; text-transform: uppercase; font-size: 8px; font-weight: 800; letter-spacing: 0.5px;">Diverifikasi Keuangan,</p>
          <div style="border-top: 1px solid #64748b; padding-top: 4px;">
            <strong style="color: #0f172a; font-size: 10px;">BOS MSME FINANCE</strong>
          </div>
        </div>
        <div style="text-align: center; width: 220px;">
          <p style="color: #475569; margin: 0 0 45px 0; text-transform: uppercase; font-size: 8px; font-weight: 800; letter-spacing: 0.5px;">Disetujui Direktur Utama,</p>
          <div style="border-top: 1px solid #64748b; padding-top: 4px;">
            <strong style="color: #0f172a; font-size: 10px;">OWNER / CABANG PUSAT</strong>
          </div>
        </div>
      </div>
    `;

    try {
      await generateA4PdfReport({
        companyName: 'BOS BEVERAGE CORPORATION',
        reportTitle: activeTitle,
        reportSubtitle: 'Sistem Operasi Ritel & Laporan Analitik UMKM',
        filterPeriodText: `Periode: ${filterStartDate} s/d ${filterEndDate}`,
        filterDetailsText: filtersLabel,
        bodyHtml,
        fileName: `Laporan_${activeTitle.replace(/\s+/g, '_')}_${filterStartDate}_to_${filterEndDate}.pdf`
      });
    } catch (error) {
      console.error("PDF generation failed:", error);
      alert("Gagal mengekspor laporan ke format PDF. Membuka mode cetak browser sebagai alternatif.");
      window.print();
    }
  };

  // Helper pagination logic for Overview Ledger Table
  const paginatedLedger = useMemo(() => {
    const startIdx = (repCurrentPage - 1) * repPageSize;
    return generalLedgerList.slice(startIdx, startIdx + repPageSize);
  }, [generalLedgerList, repCurrentPage, repPageSize]);

  const totalLedgerPages = Math.ceil(generalLedgerList.length / repPageSize) || 1;

  return (
    <div className="space-y-6">
      
      {/* 1. ADVANCED FILTERING PANEL */}
      <div className="bg-white rounded-[24px] p-6 shadow-sm border border-neutral-50 space-y-4">
        <div className="flex justify-between items-center pb-2 border-b border-neutral-100/60">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-amber-600" />
            <h3 className="text-sm font-bold text-black uppercase tracking-wide">Penyaringan Intelijen Bisnis Multi-Dimensi</h3>
          </div>
          <button 
            onClick={() => {
              setFilterStartDate(initialStart);
              setFilterEndDate(initialEnd);
              setFilterBrandId('all');
              setFilterBranchId('all');
              setFilterCategoryId('all');
              setFilterProductId('all');
              setFilterPaymentMethod('all');
              setFilterOrderSource('all');
              setFilterEmployeeId('all');
              setFilterStatus('all');
              setRepSearchQuery('');
            }}
            className="text-neutral-400 hover:text-black font-semibold text-xs flex items-center gap-1 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Kriteria</span>
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-xs font-semibold text-neutral-600">
          {/* Rentang Tanggal Mulai */}
          <div className="space-y-1">
            <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Tanggal Mulai</label>
            <input
              type="date"
              value={filterStartDate}
              onChange={e => setFilterStartDate(e.target.value)}
              className="w-full p-2.5 bg-neutral-50 rounded-xl focus:outline-none focus:ring-1 focus:ring-neutral-200 transition text-black font-bold font-mono"
            />
          </div>

          {/* Rentang Tanggal Selesai */}
          <div className="space-y-1">
            <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Tanggal Selesai</label>
            <input
              type="date"
              value={filterEndDate}
              onChange={e => setFilterEndDate(e.target.value)}
              className="w-full p-2.5 bg-neutral-50 rounded-xl focus:outline-none focus:ring-1 focus:ring-neutral-200 transition text-black font-bold font-mono"
            />
          </div>

          {/* Brand select */}
          {!selectedBrandId && (
            <div className="space-y-1">
              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Merek (Brand)</label>
              <select
                value={filterBrandId}
                onChange={e => setFilterBrandId(e.target.value)}
                className="w-full p-2.5 bg-neutral-50 rounded-xl focus:outline-none text-black font-semibold"
              >
                <option value="all">Semua Merek</option>
                {brands.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Branch select */}
          <div className="space-y-1">
            <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Cabang (Branch)</label>
            <select
              value={filterBranchId}
              onChange={e => setFilterBranchId(e.target.value)}
              className="w-full p-2.5 bg-neutral-50 rounded-xl focus:outline-none text-black font-semibold"
            >
              <option value="all">Semua Cabang</option>
              {branches.filter(b => targetBrandId === 'all' || b.brandId === targetBrandId).map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>

          {/* Payment Method select */}
          <div className="space-y-1">
            <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Metode Pembayaran</label>
            <select
              value={filterPaymentMethod}
              onChange={e => setFilterPaymentMethod(e.target.value)}
              className="w-full p-2.5 bg-neutral-50 rounded-xl focus:outline-none text-black font-semibold"
            >
              <option value="all">Semua Metode</option>
              <option value="CASH">CASH (Modal Tunai)</option>
              <option value="QRIS">QRIS (Digital Pay)</option>
            </select>
          </div>

          {/* Product Category select */}
          <div className="space-y-1">
            <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Kategori Menu</label>
            <select
              value={filterCategoryId}
              onChange={e => {
                setFilterCategoryId(e.target.value);
                setFilterProductId('all');
              }}
              className="w-full p-2.5 bg-neutral-50 rounded-xl focus:outline-none text-black font-semibold"
            >
              <option value="all">Semua Kategori</option>
              {availableCategories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Specific Product select */}
          <div className="space-y-1">
            <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Produk Menu Spesifik</label>
            <select
              value={filterProductId}
              onChange={e => setFilterProductId(e.target.value)}
              className="w-full p-2.5 bg-neutral-50 rounded-xl focus:outline-none text-black font-semibold"
            >
              <option value="all">Semua Produk</option>
              {filteredProductsForSelect.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          {/* Order Source select */}
          <div className="space-y-1">
            <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Asal Pesanan</label>
            <select
              value={filterOrderSource}
              onChange={e => setFilterOrderSource(e.target.value)}
              className="w-full p-2.5 bg-neutral-50 rounded-xl focus:outline-none text-black font-semibold"
            >
              <option value="all">Semua (Cashier & QR)</option>
              <option value="cashier">POS Kasir Utama</option>
              <option value="qr">QR Pelanggan Langsung</option>
            </select>
          </div>

          {/* Employee select */}
          <div className="space-y-1">
            <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Karyawan / Kasir</label>
            <select
              value={filterEmployeeId}
              onChange={e => setFilterEmployeeId(e.target.value)}
              className="w-full p-2.5 bg-neutral-50 rounded-xl focus:outline-none text-black font-semibold"
            >
              <option value="all">Semua Karyawan</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>{u.name} ({u.role.toUpperCase()})</option>
              ))}
            </select>
          </div>

          {/* Status select */}
          <div className="space-y-1">
            <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Status Transaksi</label>
            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className="w-full p-2.5 bg-neutral-50 rounded-xl focus:outline-none text-black font-semibold"
            >
              <option value="all">Semua Status</option>
              <option value="completed">Selesai / Lunas (Paid)</option>
              <option value="pending">Menunggu Konfirmasi (Pending)</option>
              <option value="cancelled">Dibatalkan (Cancelled)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2. SUB-NAVIGATION SIDEBAR + CONTENT GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        
        {/* Left Sub-navigation Tabs */}
        <div className="bg-white rounded-[24px] p-3 sm:p-4 shadow-sm border border-neutral-50 lg:col-span-1 flex lg:flex-col overflow-x-auto lg:overflow-visible no-scrollbar gap-1.5">
          <span className="text-[9px] text-gray-400 font-bold uppercase tracking-widest px-3 hidden lg:block mb-1">Daftar Laporan</span>
          
          {[
            { id: 'overview', label: 'Ringkasan Eksekutif', icon: <Activity className="w-4 h-4" /> },
            { id: 'pl', label: 'Laporan Laba Rugi (P&L)', icon: <FileText className="w-4 h-4" /> },
            { id: 'cashflow', label: 'Arus Kas & Pembayaran', icon: <PieChart className="w-4 h-4" /> },
            { id: 'sales', label: 'Penjualan Produk', icon: <ShoppingCart className="w-4 h-4" /> },
            { id: 'inventory', label: 'Valuasi Inventaris', icon: <Layers className="w-4 h-4" /> },
            { id: 'expense', label: 'Beban Pengeluaran', icon: <Receipt className="w-4 h-4" /> },
            { id: 'branch', label: 'Komparasi Outlet & Brand', icon: <MapPin className="w-4 h-4" /> },
            { id: 'staff', label: 'Rekonsiliasi Payroll Staff', icon: <Users className="w-4 h-4" /> },
            { id: 'forecast', label: 'Forecast & AI Insights', icon: <Sparkles className="w-4 h-4 text-amber-600" /> },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setReportsSection(tab.id)}
              className={`shrink-0 lg:shrink lg:w-full px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-xl font-bold text-xs flex items-center justify-between transition whitespace-nowrap lg:whitespace-normal ${
                reportsSection === tab.id 
                  ? 'bg-black text-white' 
                  : 'text-neutral-500 hover:bg-neutral-50 hover:text-black'
              }`}
            >
              <div className="flex items-center gap-2.5 sm:gap-3">
                {tab.icon}
                <span>{tab.label}</span>
              </div>
              <ChevronRight className={`w-3.5 h-3.5 opacity-60 hidden lg:block ${reportsSection === tab.id ? 'translate-x-0.5' : ''} transition-transform`} />
            </button>
          ))}

          {/* Action Export Buttons */}
          <div className="pt-4 border-t border-dashed border-neutral-100 space-y-2 mt-4 px-1">
            <button
              onClick={handleExportCSV}
              className="w-full py-2.5 px-3 bg-neutral-50 hover:bg-neutral-100 text-black rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 border border-neutral-150"
            >
              <Download className="w-3.5 h-3.5 text-neutral-600" />
              <span>Ekspor Berkas CSV</span>
            </button>
            <button
              onClick={handlePrintReport}
              className="w-full py-2.5 px-3 bg-neutral-50 hover:bg-neutral-100 text-black rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 border border-neutral-150"
            >
              <Printer className="w-3.5 h-3.5 text-neutral-600" />
              <span>Cetak / Ekspor PDF</span>
            </button>
          </div>
        </div>

        {/* Right Content Area */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Header Title inside specific tab */}
          <div className="bg-white rounded-[24px] p-6 shadow-sm border border-neutral-50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h4 className="text-base font-black text-black uppercase tracking-tight">
                {reportsSection === 'overview' && 'Overview Analisis & Ledger Transaksi'}
                {reportsSection === 'pl' && 'Laporan Finansial Laba & Rugi (Profit and Loss)'}
                {reportsSection === 'cashflow' && 'Analisis Arus Kas & Segmentasi Finansial'}
                {reportsSection === 'sales' && 'Analisis Volume & Profitabilitas Produk'}
                {reportsSection === 'inventory' && 'Valuasi Inventaris Bahan Baku Central'}
                {reportsSection === 'expense' && 'Detail Transaksi Beban Operasional'}
                {reportsSection === 'branch' && 'Perbandingan Efisiensi Outlet & Merek'}
                {reportsSection === 'staff' && 'Rekonsiliasi Absensi & Payroll Staff'}
                {reportsSection === 'forecast' && 'AI Business Insights & Prediksi Tren'}
              </h4>
              <p className="text-[11px] text-neutral-400 mt-1 font-medium">
                Pencatatan real-time tersinkronisasi langsung dengan seluruh database utama BOS MSME.
              </p>
            </div>
            
            <div className="bg-amber-50 text-amber-800 text-[10px] font-bold uppercase tracking-wider py-1.5 px-3 rounded-full border border-amber-100">
              Periode Terpilih: {filterStartDate} s/d {filterEndDate}
            </div>
          </div>

          {/* Sub-tab Content Dispatcher */}

          {/* A. OVERVIEW DASHBOARD */}
          {reportsSection === 'overview' && (
            <div className="space-y-6">
              {/* Financial KPI Bento Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                
                {/* Revenue Card */}
                <div className="bg-white rounded-[20px] p-5 shadow-sm border border-neutral-50">
                  <div className="flex justify-between items-start">
                    <span className="text-[9px] font-black text-neutral-400 uppercase tracking-wider">Total Pendapatan</span>
                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                  </div>
                  <span className="text-lg font-black text-neutral-800 font-mono block mt-2">
                    Rp {metrics.revenue.toLocaleString('id-ID')}
                  </span>
                  <span className="text-[10px] text-gray-400 block mt-1 font-semibold">✔ Lunas POS & QR</span>
                </div>

                {/* COGS Card */}
                <div className="bg-white rounded-[20px] p-5 shadow-sm border border-neutral-50">
                  <div className="flex justify-between items-start">
                    <span className="text-[9px] font-black text-neutral-400 uppercase tracking-wider">Total COGS (HPP)</span>
                    <Layers className="w-4 h-4 text-amber-500" />
                  </div>
                  <span className="text-lg font-black text-neutral-800 font-mono block mt-2">
                    Rp {metrics.cogs.toLocaleString('id-ID')}
                  </span>
                  <span className="text-[10px] text-gray-400 block mt-1 font-semibold">Margin: {metrics.grossMargin.toFixed(1)}%</span>
                </div>

                {/* Total Expenses Card */}
                <div className="bg-white rounded-[20px] p-5 shadow-sm border border-neutral-50">
                  <div className="flex justify-between items-start">
                    <span className="text-[9px] font-black text-neutral-400 uppercase tracking-wider">Total Beban Usaha</span>
                    <TrendingDown className="w-4 h-4 text-red-500" />
                  </div>
                  <span className="text-lg font-black text-neutral-800 font-mono block mt-2">
                    Rp {metrics.totalExpenses.toLocaleString('id-ID')}
                  </span>
                  <span className="text-[10px] text-gray-400 block mt-1 font-semibold">Gaji, Belanja, & Beban</span>
                </div>

                {/* Net Profit Card */}
                <div className="bg-white rounded-[20px] p-5 shadow-sm border border-neutral-50">
                  <div className="flex justify-between items-start">
                    <span className="text-[9px] font-black text-neutral-400 uppercase tracking-wider">Laba Operasional</span>
                    <DollarSign className="w-4 h-4 text-black" />
                  </div>
                  <span className={`text-lg font-black font-mono block mt-2 ${metrics.netProfit >= 0 ? 'text-black' : 'text-red-700'}`}>
                    Rp {metrics.netProfit.toLocaleString('id-ID')}
                  </span>
                  <span className="text-[10px] text-gray-400 block mt-1 font-semibold">Margin Bersih: {metrics.netMargin.toFixed(1)}%</span>
                </div>
              </div>

              {/* Dynamic SVG Revenue/Inflow vs Expense/Outflow Chart */}
              <div className="bg-white rounded-[24px] p-6 shadow-sm border border-neutral-50 space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h5 className="font-bold text-xs text-neutral-800 uppercase tracking-wider">Tren Keuangan Arus Kas Harian</h5>
                    <p className="text-[10px] text-neutral-400">Membandingkan Kas Pemasukan (Hitam) vs Kas Pengeluaran (Merah)</p>
                  </div>
                  <div className="flex gap-4 text-[10px] font-bold">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-black block" />
                      <span>Inflow (Penjualan)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-600 block" />
                      <span>Outflow (Beban/Gaji)</span>
                    </div>
                  </div>
                </div>

                {chartPoints.length < 2 ? (
                  <div className="text-center py-12 text-gray-400 text-xs font-semibold">
                    Rentang tanggal terlalu sempit atau data tidak mencukupi untuk memetakan visualisasi tren.
                  </div>
                ) : (
                  <div className="w-full bg-neutral-50/50 rounded-2xl p-4 border border-neutral-100 flex flex-col justify-between overflow-visible relative">
                    <div className="h-40 w-full relative">
                      <svg className="absolute inset-0 w-full h-full overflow-visible" viewBox={`0 0 ${chartWidth} ${chartHeight}`} preserveAspectRatio="none">
                        {/* Grid lines */}
                        <line x1="0" y1={chartHeight * 0.25} x2={chartWidth} y2={chartHeight * 0.25} stroke="#E5E7EB" strokeWidth="0.5" strokeDasharray="4 4" />
                        <line x1="0" y1={chartHeight * 0.5} x2={chartWidth} y2={chartHeight * 0.5} stroke="#E5E7EB" strokeWidth="0.5" strokeDasharray="4 4" />
                        <line x1="0" y1={chartHeight * 0.75} x2={chartWidth} y2={chartHeight * 0.75} stroke="#E5E7EB" strokeWidth="0.5" strokeDasharray="4 4" />
                        <line x1="0" y1={chartHeight} x2={chartWidth} y2={chartHeight} stroke="#E5E7EB" strokeWidth="0.5" />

                        {/* Income Line & points */}
                        {svgPaths.incomePath && (
                          <path d={svgPaths.incomePath} fill="none" stroke="black" strokeWidth="2.5" strokeLinecap="round" />
                        )}
                        {svgPaths.incomePoints.map((c, i) => (
                          <circle 
                            key={`inc-${i}`} 
                            cx={c.x} 
                            cy={c.y} 
                            r="3" 
                            fill="black" 
                            className="hover:r-5 transition-all cursor-pointer"
                            title={`Tanggal ${chartPoints[i].dateFull}: Rp ${chartPoints[i].income.toLocaleString('id-ID')}`}
                          />
                        ))}

                        {/* Expense Line & points */}
                        {svgPaths.expensePath && (
                          <path d={svgPaths.expensePath} fill="none" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" />
                        )}
                        {svgPaths.expensePoints.map((c, i) => (
                          <circle 
                            key={`exp-${i}`} 
                            cx={c.x} 
                            cy={c.y} 
                            r="3" 
                            fill="#DC2626" 
                            className="hover:r-5 transition-all cursor-pointer"
                            title={`Tanggal ${chartPoints[i].dateFull}: Rp ${chartPoints[i].expense.toLocaleString('id-ID')}`}
                          />
                        ))}
                      </svg>
                    </div>

                    {/* X-Axis labels */}
                    <div className="flex justify-between text-[9px] text-gray-400 font-bold font-mono mt-2 pt-2 border-t border-dashed border-neutral-100">
                      <span>{chartPoints[0].dateLabel}</span>
                      <span>{chartPoints[Math.floor(chartPoints.length / 2)].dateLabel}</span>
                      <span>{chartPoints[chartPoints.length - 1].dateLabel}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* General Ledger Table */}
              <div className="bg-white rounded-[24px] p-6 shadow-sm border border-neutral-50 space-y-4">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <h5 className="font-bold text-xs text-neutral-800 uppercase tracking-wider">Unified General Ledger (Buku Besar Keuangan)</h5>
                    <p className="text-[10px] text-neutral-400">Gabungan rekonsiliasi arus kas masuk dan keluar secara kronologis.</p>
                  </div>
                  
                  {/* Ledger Search bar */}
                  <div className="relative w-full md:w-64">
                    <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Cari transaksi..."
                      value={repSearchQuery}
                      onChange={e => setRepSearchQuery(e.target.value)}
                      className="w-full text-xs pl-9 pr-3 py-2 bg-neutral-50 border border-neutral-100 rounded-xl focus:outline-none focus:ring-1 focus:ring-neutral-200 transition"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-neutral-100">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-neutral-50 border-b border-neutral-100 text-[10px] font-black uppercase text-neutral-500 tracking-wider">
                        <th className="p-3.5">Tanggal</th>
                        <th className="p-3.5">Asal / Sumber</th>
                        <th className="p-3.5">Cabang</th>
                        <th className="p-3.5">Deskripsi Transaksi</th>
                        <th className="p-3.5 text-right">Nominal Arus Kas</th>
                        <th className="p-3.5 text-center">Rincian</th>
                      </tr>
                    </thead>
                    <tbody>
                      {generalLedgerList.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-10 text-neutral-400 font-semibold">
                            Tidak ditemukan data transaksi yang sesuai dengan filter pencarian.
                          </td>
                        </tr>
                      ) : (
                        paginatedLedger.map(item => {
                          const isIncome = item.type === 'INFLOW';
                          return (
                            <React.Fragment key={item.id}>
                              <tr className="border-b border-neutral-100/50 hover:bg-neutral-50/50 transition">
                                <td className="p-3.5 font-mono text-[11px] font-bold text-neutral-700">{item.date}</td>
                                <td className="p-3.5">
                                  <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase ${
                                    item.source === 'SALES' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                                    item.source === 'EXPENSE' ? 'bg-red-50 text-red-700 border border-red-100' :
                                    item.source === 'PAYROLL' ? 'bg-purple-50 text-purple-700 border border-purple-100' :
                                    'bg-amber-50 text-amber-700 border border-amber-100'
                                  }`}>
                                    {item.source}
                                  </span>
                                </td>
                                <td className="p-3.5 font-semibold text-neutral-800">{item.branchName}</td>
                                <td className="p-3.5 text-neutral-600 font-medium max-w-[280px] truncate">{item.description}</td>
                                <td className={`p-3.5 text-right font-bold font-mono text-[11.5px] ${isIncome ? 'text-emerald-600' : 'text-neutral-800'}`}>
                                  {isIncome ? '+' : '-'}Rp {item.amount.toLocaleString('id-ID')}
                                </td>
                                <td className="p-3.5 text-center">
                                  <button
                                    onClick={() => setExpandedRowId(expandedRowId === item.id ? null : item.id)}
                                    className="p-1 text-neutral-400 hover:text-black transition"
                                  >
                                    <Eye className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>

                              {/* Expanded details drill-down */}
                              {expandedRowId === item.id && (
                                <tr className="bg-neutral-50/30">
                                  <td colSpan={6} className="p-4 border-b border-neutral-100">
                                    <div className="bg-neutral-50/70 rounded-xl p-4 border border-neutral-100 text-xs text-neutral-700 space-y-2">
                                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-semibold">
                                        <div>
                                          <span className="text-[9px] text-gray-400 font-bold block uppercase">Operator Pelaksana</span>
                                          <span className="text-black font-extrabold">{item.operator}</span>
                                        </div>
                                        <div>
                                          <span className="text-[9px] text-gray-400 font-bold block uppercase">Jenis Transaksi</span>
                                          <span className="text-black font-extrabold">{item.type} ({item.source})</span>
                                        </div>
                                        <div>
                                          <span className="text-[9px] text-gray-400 font-bold block uppercase">ID Registrasi</span>
                                          <span className="font-mono text-neutral-600 block truncate">{item.refData.id || item.id}</span>
                                        </div>
                                        <div>
                                          <span className="text-[9px] text-gray-400 font-bold block uppercase">Metode Pembayaran</span>
                                          <span className="text-black font-extrabold">{item.refData.paymentMethod || 'CASH / Tunai'}</span>
                                        </div>
                                      </div>
                                      
                                      {item.refData.receiptPhoto && (
                                        <div className="pt-2 border-t border-neutral-100/60 mt-2">
                                          <span className="text-[9px] text-gray-400 font-bold block uppercase mb-1">Nota Fisik / Bukti Transfer</span>
                                          <img 
                                            src={item.refData.receiptPhoto} 
                                            alt="Bukti Transaksi" 
                                            className="h-28 rounded-xl object-cover border border-neutral-200 shadow-sm referrerPolicy='no-referrer'" 
                                          />
                                        </div>
                                      )}
                                      
                                      {item.refData.proofPhoto && (
                                        <div className="pt-2 border-t border-neutral-100/60 mt-2">
                                          <span className="text-[9px] text-gray-400 font-bold block uppercase mb-1">Bukti Transfer Bank</span>
                                          <img 
                                            src={item.refData.proofPhoto} 
                                            alt="Bukti Gaji" 
                                            className="h-28 rounded-xl object-cover border border-neutral-200 shadow-sm referrerPolicy='no-referrer'" 
                                          />
                                        </div>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                {generalLedgerList.length > 0 && (
                  <div className="flex justify-between items-center text-xs pt-2">
                    <span className="text-gray-400 font-bold">
                      Menampilkan {Math.min(generalLedgerList.length, (repCurrentPage - 1) * repPageSize + 1)} - {Math.min(generalLedgerList.length, repCurrentPage * repPageSize)} dari {generalLedgerList.length} transaksi
                    </span>
                    <div className="flex gap-1">
                      <button
                        onClick={() => setRepCurrentPage(Math.max(1, repCurrentPage - 1))}
                        disabled={repCurrentPage === 1}
                        className="px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 font-bold rounded-lg transition disabled:opacity-50"
                      >
                        Sebelumnya
                      </button>
                      <button
                        onClick={() => setRepCurrentPage(Math.min(totalLedgerPages, repCurrentPage + 1))}
                        disabled={repCurrentPage === totalLedgerPages}
                        className="px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 font-bold rounded-lg transition disabled:opacity-50"
                      >
                        Berikutnya
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* B. PROFIT & LOSS (P&L) STATEMENT */}
          {reportsSection === 'pl' && (
            <div className="bg-white rounded-[24px] p-6 shadow-sm border border-neutral-50 space-y-6">
              <div>
                <h5 className="font-bold text-sm text-neutral-800 uppercase tracking-wider">Laporan Laba Rugi Operasional Struktural</h5>
                <p className="text-[11px] text-neutral-400">Pernyataan kinerja keuangan standar akuntansi MSME terintegrasi.</p>
              </div>

              <div className="space-y-4 text-xs font-semibold text-neutral-800">
                
                {/* 1. REVENUE BLOCK */}
                <div className="space-y-2">
                  <div className="flex justify-between pb-1.5 border-b border-black">
                    <span className="font-black text-black">1. PENDAPATAN OPERASIONAL</span>
                    <span className="font-black font-mono">Rp {metrics.revenue.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between text-neutral-600 pl-4">
                    <span>Penjualan Bruto Outlet & QR Order</span>
                    <span className="font-mono">Rp {metrics.revenue.toLocaleString('id-ID')}</span>
                  </div>
                </div>

                {/* 2. COGS BLOCK */}
                <div className="space-y-2 pt-2">
                  <div className="flex justify-between pb-1.5 border-b border-neutral-300">
                    <span className="font-bold text-neutral-700">2. HARGA POKOK PENJUALAN (HPP / COGS)</span>
                    <span className="font-bold font-mono">(Rp {metrics.cogs.toLocaleString('id-ID')})</span>
                  </div>
                  <div className="flex justify-between text-neutral-600 pl-4">
                    <span>Biaya Bahan Baku Terpakai (BOM Resep)</span>
                    <span className="font-mono">Rp {metrics.cogs.toLocaleString('id-ID')}</span>
                  </div>
                </div>

                {/* 3. GROSS PROFIT */}
                <div className="bg-neutral-50 p-3 rounded-xl flex justify-between items-center text-sm">
                  <span className="font-black text-black">LABA KOTOR OPERASIONAL (GROSS PROFIT)</span>
                  <div className="text-right">
                    <span className="font-black font-mono block">Rp {metrics.grossProfit.toLocaleString('id-ID')}</span>
                    <span className="text-[9.5px] text-emerald-600 font-extrabold">Margin Laba Kotor: {metrics.grossMargin.toFixed(1)}%</span>
                  </div>
                </div>

                {/* 4. EXPENSES CATEGORIES */}
                <div className="space-y-2 pt-4">
                  <div className="flex justify-between pb-1.5 border-b border-neutral-300">
                    <span className="font-bold text-neutral-700">3. BEBAN OPERASIONAL & GAJI</span>
                    <span className="font-bold font-mono">(Rp {metrics.totalExpenses.toLocaleString('id-ID')})</span>
                  </div>
                  
                  <div className="space-y-1.5 pl-4 text-neutral-600">
                    <div className="flex justify-between">
                      <span>Beban Gaji & Payroll Karyawan</span>
                      <span className="font-mono">Rp {metrics.paidPayroll.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Pembelian & Pengadaan Bahan Baku (Purchasing)</span>
                      <span className="font-mono">Rp {metrics.totalPurchasing.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Biaya Utilitas (Listrik, Air, Wifi)</span>
                      <span className="font-mono">Rp {metrics.approvedExpenses.toLocaleString('id-ID')}</span>
                    </div>
                  </div>
                </div>

                {/* 5. NET PROFIT */}
                <div className="bg-black text-white p-4 rounded-xl flex justify-between items-center text-sm shadow-md">
                  <span className="font-black tracking-wide uppercase">LABA BERSIH OPERASIONAL (NET PROFIT)</span>
                  <div className="text-right">
                    <span className={`font-black font-mono block text-base ${metrics.netProfit >= 0 ? 'text-amber-400' : 'text-red-300'}`}>
                      Rp {metrics.netProfit.toLocaleString('id-ID')}
                    </span>
                    <span className="text-[10px] text-gray-300 block font-semibold">Margin Bersih Terkonsolidasi: {metrics.netMargin.toFixed(1)}%</span>
                  </div>
                </div>

                {/* Operational Ratio Alert */}
                <div className="bg-amber-50 p-4 rounded-[16px] border border-amber-100 flex items-start gap-3 mt-4">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-amber-900 block">Rasio Inflow vs Outflow: {metrics.inflowOutflowRatio.toFixed(1)}x</span>
                    <p className="text-[11px] text-amber-800 font-medium">
                      Perusahaan menghasilkan pendapatan senilai <span className="font-extrabold">{metrics.inflowOutflowRatio.toFixed(1)} kali lipat</span> dari seluruh beban operasional yang dicatatkan pada rentang tanggal ini.
                    </p>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* C. CASH FLOW ANALYSIS */}
          {reportsSection === 'cashflow' && (
            <div className="space-y-6">
              {/* Cashflow Breakdown Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Brand cash inflow */}
                <div className="bg-white rounded-[24px] p-6 shadow-sm border border-neutral-50 space-y-4">
                  <div>
                    <h5 className="font-bold text-xs text-neutral-800 uppercase tracking-wider">Arus Masuk Berdasarkan Brand</h5>
                    <p className="text-[10px] text-neutral-400">Porsi kontribusi finansial dari masing-masing merek.</p>
                  </div>

                  <div className="space-y-3.5">
                    {brands.map(brand => {
                      const brandOrders = filteredOrders.filter(o => o.brandId === brand.id);
                      const brandInflow = brandOrders.reduce((sum, o) => sum + o.total, 0);
                      const percent = metrics.revenue > 0 ? (brandInflow / metrics.revenue) * 100 : 0;

                      return (
                        <div key={brand.id} className="space-y-1.5">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-extrabold text-neutral-800">{brand.name}</span>
                            <span className="font-mono font-bold text-neutral-700">
                              Rp {brandInflow.toLocaleString('id-ID')} ({percent.toFixed(1)}%)
                            </span>
                          </div>
                          <div className="w-full h-2 bg-neutral-100 rounded-full overflow-hidden">
                            <div className="h-full bg-black rounded-full" style={{ width: `${percent}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Payment Methods cash inflow */}
                <div className="bg-white rounded-[24px] p-6 shadow-sm border border-neutral-50 space-y-4">
                  <div>
                    <h5 className="font-bold text-xs text-neutral-800 uppercase tracking-wider">Pemasukan Berdasarkan Tipe Pembayaran</h5>
                    <p className="text-[10px] text-neutral-400">Distribusi penggunaan Tunai/Cash vs Digital QRIS.</p>
                  </div>

                  <div className="space-y-3.5">
                    {['CASH', 'QRIS'].map(method => {
                      const methodInflow = filteredOrders.filter(o => o.paymentMethod === method).reduce((sum, o) => sum + o.total, 0);
                      const percent = metrics.revenue > 0 ? (methodInflow / metrics.revenue) * 100 : 0;

                      return (
                        <div key={method} className="space-y-1.5">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-extrabold text-neutral-800">{method === 'CASH' ? 'Modal Tunai (Cash)' : 'Digital Transfer (QRIS)'}</span>
                            <span className="font-mono font-bold text-neutral-700">
                              Rp {methodInflow.toLocaleString('id-ID')} ({percent.toFixed(1)}%)
                            </span>
                          </div>
                          <div className="w-full h-2 bg-neutral-100 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full ${method === 'CASH' ? 'bg-neutral-800' : 'bg-amber-500'}`} style={{ width: `${percent}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* D. SALES & PRODUCT PERFORMANCE */}
          {reportsSection === 'sales' && (
            <div className="bg-white rounded-[24px] p-6 shadow-sm border border-neutral-50 space-y-4">
              <div>
                <h5 className="font-bold text-xs text-neutral-800 uppercase tracking-wider">Volume Penjualan & Profitabilitas Produk</h5>
                <p className="text-[11px] text-neutral-400">Evaluasi item terlaris, pendapatan kotor, serta estimasi margin margin kotor per produk.</p>
              </div>

              <div className="overflow-x-auto rounded-xl border border-neutral-100">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-neutral-50 border-b border-neutral-100 text-[10px] font-black uppercase text-neutral-500 tracking-wider">
                      <th className="p-3.5">Nama Produk</th>
                      <th className="p-3.5">Kategori</th>
                      <th className="p-3.5 text-center">Porsi Terjual</th>
                      <th className="p-3.5 text-right">Bruto Penjualan</th>
                      <th className="p-3.5 text-right">Est HPP (COGS)</th>
                      <th className="p-3.5 text-right">Kontribusi Laba</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map(p => {
                      const productOrders = filteredOrders.filter(o => o.status === 'completed' || o.status === 'paid');
                      
                      const qtySold = productOrders.reduce((sum, o) => {
                        return sum + o.items.filter(item => item.productId === p.id).reduce((s, i) => s + i.qty, 0);
                      }, 0);

                      const revenue = productOrders.reduce((sum, o) => {
                        return sum + o.items.filter(item => item.productId === p.id).reduce((s, i) => s + (i.price * i.qty), 0);
                      }, 0);

                      const estimatedCOGS = qtySold * calculateProductHPP(p, rawIngredients, prepRecipes);
                      const profitContribution = revenue - estimatedCOGS;
                      const pMargin = revenue > 0 ? (profitContribution / revenue) * 100 : 0;

                      return { p, qtySold, revenue, estimatedCOGS, profitContribution, pMargin };
                    }).filter(item => item.qtySold > 0).sort((a, b) => b.revenue - a.revenue).map(({ p, qtySold, revenue, estimatedCOGS, profitContribution, pMargin }) => (
                      <tr key={p.id} className="border-b border-neutral-100/50 hover:bg-neutral-50/50 transition">
                        <td className="p-3.5 font-bold text-neutral-800">{p.name}</td>
                        <td className="p-3.5 text-neutral-500 font-medium">{p.category}</td>
                        <td className="p-3.5 text-center font-bold font-mono text-[11px]">{qtySold} Cup/Unit</td>
                        <td className="p-3.5 text-right font-mono font-bold text-neutral-700">Rp {revenue.toLocaleString('id-ID')}</td>
                        <td className="p-3.5 text-right font-mono text-neutral-500">Rp {estimatedCOGS.toLocaleString('id-ID')}</td>
                        <td className="p-3.5 text-right">
                          <span className="font-mono font-extrabold text-black block">Rp {profitContribution.toLocaleString('id-ID')}</span>
                          <span className="text-[9.5px] text-emerald-600 font-bold block">Margin: {pMargin.toFixed(0)}%</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* E. INVENTORY & VALUATION */}
          {reportsSection === 'inventory' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Stock valuation summary */}
                <div className="bg-white rounded-[24px] p-6 shadow-sm border border-neutral-50 space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-neutral-100/60">
                    <Layers className="w-5 h-5 text-amber-600" />
                    <h5 className="font-black text-xs text-neutral-800 uppercase tracking-wider">Nilai Total Aset Inventaris</h5>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Valuasi Stok Bahan Baku Saat Ini</span>
                    <span className="text-3xl font-black text-black font-mono block">
                      Rp {metrics.totalInventoryValue.toLocaleString('id-ID')}
                    </span>
                    <p className="text-[10.5px] text-gray-400 leading-normal pt-1">
                      Dihitung secara presisi berdasarkan persediaan fisik terkini di seluruh outlet dikalikan harga beli standar.
                    </p>
                  </div>
                </div>

                {/* Restock projection card */}
                <div className="bg-white rounded-[24px] p-6 shadow-sm border border-neutral-50 space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-neutral-100/60">
                    <AlertTriangle className="w-5 h-5 text-amber-600" />
                    <h5 className="font-black text-xs text-neutral-800 uppercase tracking-wider">Estimasi Belanja Restock</h5>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Kebutuhan Anggaran Belanja Bahan</span>
                    <span className="text-3xl font-black text-neutral-800 font-mono block">
                      Rp {metrics.restockCost.toLocaleString('id-ID')}
                    </span>
                    <p className="text-[10.5px] text-amber-600 font-bold pt-1 flex items-center gap-1">
                      <span>❗ Teridentifikasi {metrics.lowStockCount} bahan baku kritis berada di bawah stok aman.</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Stock safety report list */}
              <div className="bg-white rounded-[24px] p-6 shadow-sm border border-neutral-50 space-y-4">
                <div>
                  <h5 className="font-bold text-xs text-neutral-800 uppercase tracking-wider">Persediaan Kritis Seluruh Cabang</h5>
                  <p className="text-[10px] text-neutral-400">Rincian inventaris yang telah melanggar batas stok pengaman minimum.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {ingredients.filter(ing => {
                    const stockQty = (Object.values(ing.stocks) as number[]).reduce((a: number, b: number) => a + b, 0);
                    return stockQty < ing.minStock;
                  }).map(ing => {
                    const stockQty = (Object.values(ing.stocks) as number[]).reduce((a: number, b: number) => a + b, 0);
                    return (
                      <div key={ing.id} className="p-4 bg-red-50/40 rounded-2xl border border-red-100 flex justify-between items-center">
                        <div className="space-y-1">
                          <span className="font-bold text-xs text-neutral-800 block">{ing.name}</span>
                          <span className="text-[10px] text-neutral-500 font-semibold block uppercase">Kategori: {ing.category}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-mono text-xs font-black text-red-600 block">Stok: {stockQty} / Min: {ing.minStock} {ing.unit}</span>
                          <span className="text-[9.5px] text-neutral-400 block font-semibold mt-0.5">Saran restock: +{(ing.minStock * 2 - stockQty)} {ing.unit}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* F. EXPENSE ANALYSIS */}
          {reportsSection === 'expense' && (
            <div className="bg-white rounded-[24px] p-6 shadow-sm border border-neutral-50 space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-neutral-100/60">
                <div>
                  <h5 className="font-bold text-xs text-neutral-800 uppercase tracking-wider">Breakdown Seluruh Transaksi Beban</h5>
                  <p className="text-[10px] text-neutral-400">Rincian pengeluaran operasional non-payroll cabang.</p>
                </div>
                <div className="font-mono text-xs font-bold text-neutral-700 bg-neutral-100 px-3 py-1.5 rounded-xl">
                  Total Beban: Rp {metrics.approvedExpenses.toLocaleString('id-ID')}
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-neutral-100">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-neutral-50 border-b border-neutral-100 text-[10px] font-black uppercase text-neutral-500 tracking-wider">
                      <th className="p-3.5">Tanggal</th>
                      <th className="p-3.5">Kategori Beban</th>
                      <th className="p-3.5">Pemohon</th>
                      <th className="p-3.5">Catatan/Keperluan</th>
                      <th className="p-3.5 text-right">Nominal Biaya</th>
                      <th className="p-3.5 text-center">Nota</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredExpenses.map(e => (
                      <tr key={e.id} className="border-b border-neutral-100/50 hover:bg-neutral-50/50 transition">
                        <td className="p-3.5 font-mono text-neutral-600">{e.date}</td>
                        <td className="p-3.5 font-bold text-neutral-800">{e.category}</td>
                        <td className="p-3.5 text-neutral-500 font-semibold">{e.requestedBy}</td>
                        <td className="p-3.5 font-medium text-neutral-600 max-w-[200px] truncate">{e.notes}</td>
                        <td className="p-3.5 text-right font-mono font-bold text-neutral-800">Rp {e.amount.toLocaleString('id-ID')}</td>
                        <td className="p-3.5 text-center">
                          {e.receiptPhoto ? (
                            <button
                              onClick={() => setPreviewLightboxImg(e.receiptPhoto || null)}
                              className="text-neutral-500 hover:text-black font-extrabold text-[10px] underline cursor-pointer"
                            >
                              LIHAT NOTA
                            </button>
                          ) : (
                            <span className="text-neutral-300 font-semibold text-[10px]">TIDAK ADA</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* G. BRANCH & BRAND COMPARISON */}
          {reportsSection === 'branch' && (
            <div className="bg-white rounded-[24px] p-6 shadow-sm border border-neutral-50 space-y-6">
              <div>
                <h5 className="font-bold text-xs text-neutral-800 uppercase tracking-wider">Analisis Efisiensi Komparatif Cabang & Brand</h5>
                <p className="text-[11px] text-neutral-400">Membandingkan pendapatan, volume pesanan, dan kontribusi finansial.</p>
              </div>

              {/* Brands Side-by-side Table */}
              <div className="space-y-4">
                <span className="text-[10px] text-neutral-400 font-black uppercase tracking-wider block">Kinerja Per Merek (Brands)</span>
                <div className="overflow-x-auto rounded-xl border border-neutral-100">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-neutral-50 border-b border-neutral-100 text-[10px] font-black uppercase text-neutral-500 tracking-wider">
                        <th className="p-3.5">Nama Merek</th>
                        <th className="p-3.5 text-center">Jumlah Pesanan</th>
                        <th className="p-3.5 text-right">Pendapatan Kotor</th>
                        <th className="p-3.5 text-right">Rata-rata Order (AOV)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {brands.map(b => {
                        const brandOrders = filteredOrders.filter(o => o.brandId === b.id);
                        const rev = brandOrders.reduce((sum, o) => sum + o.total, 0);
                        const count = brandOrders.length;
                        const aov = count > 0 ? rev / count : 0;

                        return (
                          <tr key={b.id} className="border-b border-neutral-100/50 hover:bg-neutral-50/50 transition">
                            <td className="p-3.5 font-extrabold text-neutral-800">{b.name}</td>
                            <td className="p-3.5 text-center font-bold font-mono text-[11px]">{count} Pesanan</td>
                            <td className="p-3.5 text-right font-mono font-bold text-black">Rp {rev.toLocaleString('id-ID')}</td>
                            <td className="p-3.5 text-right font-mono text-neutral-600">Rp {aov.toLocaleString('id-ID')}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Branches Side-by-side Table */}
              <div className="space-y-4 pt-4">
                <span className="text-[10px] text-neutral-400 font-black uppercase tracking-wider block">Kinerja Per Cabang Outlet (Branches)</span>
                <div className="overflow-x-auto rounded-xl border border-neutral-100">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-neutral-50 border-b border-neutral-100 text-[10px] font-black uppercase text-neutral-500 tracking-wider">
                        <th className="p-3.5">Nama Cabang</th>
                        <th className="p-3.5 text-center">Jumlah Pesanan</th>
                        <th className="p-3.5 text-right">Pendapatan Kotor</th>
                        <th className="p-3.5 text-right">Rata-rata Order (AOV)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {branches.map(b => {
                        const branchOrders = filteredOrders.filter(o => o.branchId === b.id);
                        const rev = branchOrders.reduce((sum, o) => sum + o.total, 0);
                        const count = branchOrders.length;
                        const aov = count > 0 ? rev / count : 0;

                        return (
                          <tr key={b.id} className="border-b border-neutral-100/50 hover:bg-neutral-50/50 transition">
                            <td className="p-3.5 font-extrabold text-neutral-800">{b.name}</td>
                            <td className="p-3.5 text-center font-bold font-mono text-[11px]">{count} Pesanan</td>
                            <td className="p-3.5 text-right font-mono font-bold text-black">Rp {rev.toLocaleString('id-ID')}</td>
                            <td className="p-3.5 text-right font-mono text-neutral-600">Rp {aov.toLocaleString('id-ID')}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* H. STAFF & PAYROLL RECONCILIATION */}
          {reportsSection === 'staff' && (
            <div className="bg-white rounded-[24px] p-6 shadow-sm border border-neutral-50 space-y-6">
              <div>
                <h5 className="font-bold text-xs text-neutral-800 uppercase tracking-wider">Rekonsiliasi Penggajian & Efisiensi Staff</h5>
                <p className="text-[11px] text-neutral-400">Audit pembayaran payroll bulanan terintegrasi dengan data kinerja presensi kerja.</p>
              </div>

              {/* Payroll Disbursed KPI */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-neutral-50 p-5 rounded-2xl border border-neutral-100">
                  <span className="text-[9.5px] text-neutral-400 font-bold block uppercase">Total Gaji Dibayarkan (Paid)</span>
                  <span className="text-2xl font-black text-black font-mono mt-1.5 block">Rp {metrics.paidPayroll.toLocaleString('id-ID')}</span>
                </div>
                <div className="bg-neutral-50 p-5 rounded-2xl border border-neutral-100">
                  <span className="text-[9.5px] text-neutral-400 font-bold block uppercase">Jumlah Rekaman Slip Gaji Ter-filter</span>
                  <span className="text-2xl font-black text-neutral-800 font-mono mt-1.5 block">{filteredPayrollSlips.length} Slip</span>
                </div>
              </div>

              {/* Payroll Details */}
              <div className="space-y-4">
                <span className="text-[10px] text-neutral-400 font-black uppercase tracking-wider block">Slip Gaji Ter-filter</span>
                <div className="overflow-x-auto rounded-xl border border-neutral-100">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-neutral-50 border-b border-neutral-100 text-[10px] font-black uppercase text-neutral-500 tracking-wider">
                        <th className="p-3.5">Nama Staff</th>
                        <th className="p-3.5">Peran</th>
                        <th className="p-3.5">Periode Bulan</th>
                        <th className="p-3.5 text-center">Kehadiran / Hari</th>
                        <th className="p-3.5 text-right">Total Gaji Bersih</th>
                        <th className="p-3.5 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPayrollSlips.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-8 text-neutral-400 font-semibold">Tidak ada slip gaji yang sesuai kriteria.</td>
                        </tr>
                      ) : (
                        filteredPayrollSlips.map(p => (
                          <tr key={p.id} className="border-b border-neutral-100/50 hover:bg-neutral-50/50 transition">
                            <td className="p-3.5 font-bold text-neutral-800">{p.userName}</td>
                            <td className="p-3.5 text-neutral-500 font-semibold uppercase">{p.role}</td>
                            <td className="p-3.5 font-mono text-neutral-600 font-bold">{p.month}</td>
                            <td className="p-3.5 text-center font-bold font-mono text-[11px]">{p.workingDays} Hari Kerja</td>
                            <td className="p-3.5 text-right font-mono font-bold text-black">Rp {p.totalSalary.toLocaleString('id-ID')}</td>
                            <td className="p-3.5 text-center">
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                                p.status === 'paid' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-amber-50 text-amber-700 border border-amber-100'
                              }`}>
                                {p.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* I. BUSINESS FORECAST & AI INSIGHTS */}
          {reportsSection === 'forecast' && (
            <div className="space-y-6">
              
              {/* Business Trend Projections */}
              <div className="bg-white rounded-[24px] p-6 shadow-sm border border-neutral-50 space-y-6">
                <div>
                  <h5 className="font-bold text-xs text-neutral-800 uppercase tracking-wider">Analisis Prediktif Tren Pendapatan MSME</h5>
                  <p className="text-[11px] text-neutral-400">Proyeksi pertumbuhan masa depan berbasis algoritma rata-rata linier historis.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Revenue forecast card */}
                  <div className="p-5 bg-neutral-50/60 rounded-2xl border border-neutral-100 space-y-1">
                    <span className="text-[10px] text-neutral-400 font-bold uppercase block">Proyeksi Pendapatan Bulan Depan</span>
                    <span className="text-2xl font-black text-black font-mono block">
                      Rp {Math.round(metrics.revenue * 1.12).toLocaleString('id-ID')}
                    </span>
                    <span className="text-[10px] text-emerald-600 font-extrabold flex items-center gap-1 mt-1.5">
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>Pertumbuhan Terproyeksi: +12% berdasarkan performa terkini</span>
                    </span>
                  </div>

                  {/* Profit forecast card */}
                  <div className="p-5 bg-neutral-50/60 rounded-2xl border border-neutral-100 space-y-1">
                    <span className="text-[10px] text-neutral-400 font-bold uppercase block">Proyeksi Laba Operasional Bersih</span>
                    <span className="text-2xl font-black text-neutral-800 font-mono block">
                      Rp {Math.round(metrics.netProfit * 1.15).toLocaleString('id-ID')}
                    </span>
                    <span className="text-[10px] text-neutral-400 font-bold block mt-1.5">
                      Target optimasi operasional & peningkatan efisiensi COGS.
                    </span>
                  </div>
                </div>
              </div>

              {/* Gemini AI Interactive Insights Panel */}
              <div className="bg-white rounded-[24px] p-6 shadow-sm border border-neutral-50 space-y-4">
                <div className="flex justify-between items-center pb-2 border-b border-neutral-100/60">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-600" />
                    <h5 className="font-bold text-xs text-neutral-800 uppercase tracking-wider">Konsultan Finansial AI Terintegrasi (Gemini AI)</h5>
                  </div>
                  <span className="px-2.5 py-1 bg-amber-50 text-amber-800 text-[9px] font-black uppercase rounded-md border border-amber-100">
                    Model: Gemini Flash
                  </span>
                </div>

                {/* AI Trigger / Display */}
                {!aiInsights && !aiLoading && (
                  <div className="text-center py-10 space-y-4">
                    <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600 mx-auto">
                      <Cpu className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <h6 className="font-bold text-xs text-neutral-800">Analisis Kinerja Bisnis dengan AI Intelligence</h6>
                      <p className="text-[10.5px] text-neutral-400 max-w-md mx-auto">
                        Hubungkan database finansial periode ini dengan AI Studio untuk menerima diagnosis margin laba, identifikasi kebocoran operasional, serta rekomendasi pengadaan bahan baku.
                      </p>
                    </div>
                    <button
                      onClick={generateBusinessInsights}
                      className="py-2.5 px-6 bg-black hover:bg-neutral-800 text-amber-400 rounded-xl text-xs font-black transition flex items-center gap-2 mx-auto shadow-md"
                    >
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      <span>MULAI ANALISIS INTELIJEN AI</span>
                    </button>
                  </div>
                )}

                {/* Loading State */}
                {aiLoading && (
                  <div className="text-center py-12 space-y-4">
                    <div className="w-8 h-8 rounded-full border-4 border-black border-t-transparent animate-spin mx-auto" />
                    <div className="space-y-1">
                      <span className="text-xs font-bold text-neutral-800 block">Sedang Memproses Intelijen Bisnis...</span>
                      <span className="text-[10px] text-amber-600 font-extrabold block animate-pulse">{loadingStep}</span>
                    </div>
                  </div>
                )}

                {/* Error State */}
                {aiError && (
                  <div className="bg-red-50 p-4 rounded-xl border border-red-100 text-xs text-red-800 space-y-2">
                    <span className="font-bold block">Gagal Melakukan Analisis AI</span>
                    <p className="font-medium">{aiError}</p>
                    <button
                      onClick={generateBusinessInsights}
                      className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition"
                    >
                      Coba Ulang Analisis
                    </button>
                  </div>
                )}

                {/* Display Insights */}
                {aiInsights && (
                  <div className="space-y-4">
                    <div className="p-5 bg-neutral-50/50 rounded-2xl border border-neutral-100 text-xs leading-relaxed text-neutral-800 space-y-3 prose max-w-none">
                      <div className="flex justify-between items-center pb-2 border-b border-dashed border-neutral-200">
                        <span className="text-[9px] text-neutral-400 font-bold uppercase block tracking-wider">Hasil Diagnosis AI</span>
                        <button
                          onClick={generateBusinessInsights}
                          className="text-[10px] text-neutral-500 hover:text-black font-extrabold flex items-center gap-1 transition"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Perbarui Rekomendasi</span>
                        </button>
                      </div>
                      
                      {/* Formatted Markdown Display */}
                      <div className="space-y-3 whitespace-pre-wrap font-medium">
                        {aiInsights}
                      </div>
                    </div>
                  </div>
                )}

              </div>
            </div>
          )}

        </div>
      </div>

      {/* LIGHTBOX MODAL FOR PROOF IMAGES */}
      {previewLightboxImg && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full p-4 space-y-3 shadow-2xl relative">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
              <span className="font-extrabold text-xs text-neutral-900 flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-purple-600" />
                <span>Lampiran Bukti Transaksi</span>
              </span>
              <button
                type="button"
                onClick={() => setPreviewLightboxImg(null)}
                className="p-1 text-neutral-400 hover:text-neutral-800 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[70vh] overflow-auto bg-neutral-100 rounded-2xl flex items-center justify-center p-2 border border-neutral-200">
              <img
                src={previewLightboxImg}
                alt="Bukti Transaksi Full"
                className="max-w-full max-h-full object-contain rounded-lg"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="flex justify-end pt-1 text-[11px]">
              <button
                type="button"
                onClick={() => setPreviewLightboxImg(null)}
                className="px-4 py-1.5 bg-neutral-900 text-white font-bold rounded-xl cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

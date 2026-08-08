import React, { useState, useMemo, useEffect } from 'react';
import { useStateContext } from '../context/StateContext';
import { 
  Target, TrendingUp, DollarSign, Coffee, Calendar, Calculator, 
  CheckCircle2, AlertTriangle, ArrowUpRight, ArrowDownRight,
  SlidersHorizontal, RefreshCw, Zap, ShieldCheck, Sparkles,
  PieChart, BarChart3, HelpCircle, ChevronDown, ChevronUp,
  CreditCard, Layers, Percent, Edit3, Save, RotateCcw, Check, Info,
  AlertCircle, ShoppingBag, PackageCheck, Flame, Layers2, ArrowRight,
  Play, Sliders, Award, AlertOctagon, Package, ArrowUp, ArrowDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Product, Ingredient, PrepRecipe } from '../types';
import { calculateProductHPP } from '../utils/costing';

interface BusinessGoalsPlannerProps {
  brandId?: string;
  branchId?: string;
  className?: string;
}

export default function BusinessGoalsPlanner({
  brandId = 'all',
  branchId = 'all',
  className = ''
}: BusinessGoalsPlannerProps) {
  const { 
    orders, 
    products, 
    expenses, 
    salaryRules, 
    payrollSlips,
    branches,
    ingredients,
    prepRecipes,
    users 
  } = useStateContext();

  // ---------------------------------------------------------------------------
  // 1. DATABASE & AUTOMATIC DYNAMIC BOM COGS DERIVATION
  // ---------------------------------------------------------------------------

  // Filter completed orders for selected brand / branch
  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      if (o.status === 'cancelled') return false;
      if (brandId !== 'all' && o.brandId !== brandId) return false;
      if (branchId !== 'all' && o.branchId !== branchId) return false;
      return true;
    });
  }, [orders, brandId, branchId]);

  // Date helpers
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0-indexed
  const currentDayOfMonth = now.getDate();
  const totalDaysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  // MTD (Month-To-Date) Orders
  const mtdOrders = useMemo(() => {
    return filteredOrders.filter(o => {
      const d = new Date(o.timestamp);
      return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
    });
  }, [filteredOrders, currentYear, currentMonth]);

  // Today's Orders
  const todayOrders = useMemo(() => {
    const todayStr = now.toISOString().split('T')[0];
    return filteredOrders.filter(o => {
      const dStr = new Date(o.timestamp).toISOString().split('T')[0];
      return dStr === todayStr;
    });
  }, [filteredOrders]);

  // Actual MTD Revenue & Cups Sold
  const mtdRevenue = useMemo(() => {
    return mtdOrders.reduce((sum, o) => sum + (o.total || 0), 0);
  }, [mtdOrders]);

  const mtdCupsSold = useMemo(() => {
    return mtdOrders.reduce((sum, o) => {
      const itemsQty = o.items.reduce((iSum, item) => iSum + item.qty, 0);
      return sum + itemsQty;
    }, 0);
  }, [mtdOrders]);

  // Actual Today's Revenue & Cups Sold
  const todayRevenue = useMemo(() => {
    return todayOrders.reduce((sum, o) => sum + (o.total || 0), 0);
  }, [todayOrders]);

  const todayCupsSold = useMemo(() => {
    return todayOrders.reduce((sum, o) => {
      const itemsQty = o.items.reduce((iSum, item) => iSum + item.qty, 0);
      return sum + itemsQty;
    }, 0);
  }, [todayOrders]);

  // Map of raw material cost per unit
  const ingredientCostMap = useMemo(() => {
    const map: Record<string, number> = {};
    ingredients.forEach(ing => {
      let cost = ing.costPerUnit || 0;
      if (cost <= 0 && ing.purchasePrice && ing.purchaseQuantity && ing.purchaseQuantity > 0) {
        cost = ing.purchasePrice / ing.purchaseQuantity;
      }
      map[ing.id] = cost;
    });
    return map;
  }, [ingredients]);

  // Map of prep recipe unit cost (calculated from raw material BOM)
  const prepRecipeCostMap = useMemo(() => {
    const map: Record<string, number> = {};
    prepRecipes.forEach(prep => {
      const batchCost = prep.ingredients.reduce((sum, item) => {
        const rawCost = ingredientCostMap[item.ingredientId] || 0;
        return sum + (item.qty * rawCost);
      }, 0);
      map[prep.id] = prep.outputQty > 0 ? (batchCost / prep.outputQty) : 0;
    });
    return map;
  }, [prepRecipes, ingredientCostMap]);

  // Map of Product BOM COGS
  const productBOMCostMap = useMemo(() => {
    const map: Record<string, number> = {};
    products.forEach(p => {
      map[p.id] = calculateProductHPP(p, ingredients, prepRecipes);
    });
    return map;
  }, [products, ingredients, prepRecipes]);

  // Store Weighted Average Selling Price per Cup from actual POS sales (or catalog fallback)
  const autoAvgPrice = useMemo(() => {
    if (mtdCupsSold > 0 && mtdRevenue > 0) {
      return Math.round(mtdRevenue / mtdCupsSold);
    }
    const activeProducts = products.filter(p => p.status !== 'inactive' && p.price > 0);
    if (activeProducts.length > 0) {
      const sumPrice = activeProducts.reduce((sum, p) => sum + p.price, 0);
      return Math.round(sumPrice / activeProducts.length);
    }
    return 20000; // Default IDR 20.000 / cup
  }, [mtdRevenue, mtdCupsSold, products]);

  // Store Weighted Average COGS per Cup calculated strictly from BOM
  const autoAvgCogs = useMemo(() => {
    if (mtdOrders.length > 0 && mtdCupsSold > 0) {
      let totalCogs = 0;
      mtdOrders.forEach(o => {
        o.items.forEach(item => {
          const itemCogs = productBOMCostMap[item.productId] || (item.price * 0.35);
          totalCogs += itemCogs * item.qty;
        });
      });
      return Math.round(totalCogs / mtdCupsSold);
    }
    const activeProducts = products.filter(p => p.status !== 'inactive');
    if (activeProducts.length > 0) {
      const sumCogs = activeProducts.reduce((sum, p) => sum + (productBOMCostMap[p.id] || p.price * 0.35), 0);
      return Math.round(sumCogs / activeProducts.length);
    }
    return 7000; // Default IDR 7.000 / cup
  }, [mtdOrders, mtdCupsSold, products, productBOMCostMap]);

  // Auto calculate system monthly fixed expenses (approved expenses + payroll rules)
  const autoSystemFixedExpenses = useMemo(() => {
    const monthlyExp = expenses
      .filter(e => {
        if (e.status === 'rejected') return false;
        if (brandId !== 'all' && e.brandId !== brandId) return false;
        if (branchId !== 'all' && e.branchId !== branchId) return false;
        const d = new Date(e.date);
        return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
      })
      .reduce((sum, e) => sum + e.amount, 0);

    const monthlyPayroll = salaryRules.reduce((sum, r) => sum + (r.baseRate || 0), 0);
    const totalSystemExp = monthlyExp + monthlyPayroll;
    return totalSystemExp > 0 ? totalSystemExp : 18000000; // Default IDR 18.000.000 / month
  }, [expenses, salaryRules, brandId, branchId, currentYear, currentMonth]);

  // ---------------------------------------------------------------------------
  // 2. CONFIGURABLE OWNER TARGETS & PERSISTENCE
  // ---------------------------------------------------------------------------
  const STORAGE_KEY = 'bos_business_goals_config_v3';

  const [monthlyRevenueTarget, setMonthlyRevenueTarget] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.monthlyRevenueTarget) return parsed.monthlyRevenueTarget;
      } catch (e) {}
    }
    return 60000000; // Default Rp 60 Juta
  });

  const [monthlyNetProfitTarget, setMonthlyNetProfitTarget] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.monthlyNetProfitTarget) return parsed.monthlyNetProfitTarget;
      } catch (e) {}
    }
    return 18000000; // Default Rp 18 Juta
  });

  const [monthlyFixedExpenses, setMonthlyFixedExpenses] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.monthlyFixedExpenses) return parsed.monthlyFixedExpenses;
      } catch (e) {}
    }
    return autoSystemFixedExpenses;
  });

  const [workingDaysPerMonth, setWorkingDaysPerMonth] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.workingDaysPerMonth) return parsed.workingDaysPerMonth;
      } catch (e) {}
    }
    return 26; // Default 26 Hari Kerja
  });

  const [customAvgPrice, setCustomAvgPrice] = useState<number | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.customAvgPrice) return parsed.customAvgPrice;
      } catch (e) {}
    }
    return null;
  });

  const [customAvgCogs, setCustomAvgCogs] = useState<number | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.customAvgCogs) return parsed.customAvgCogs;
      } catch (e) {}
    }
    return null;
  });

  useEffect(() => {
    const config = {
      monthlyRevenueTarget,
      monthlyNetProfitTarget,
      monthlyFixedExpenses,
      workingDaysPerMonth,
      customAvgPrice,
      customAvgCogs
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  }, [monthlyRevenueTarget, monthlyNetProfitTarget, monthlyFixedExpenses, workingDaysPerMonth, customAvgPrice, customAvgCogs]);

  const [showConfigModal, setShowConfigModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // ---------------------------------------------------------------------------
  // 3. DETERMINISTIC CORE MATHEMATICAL CALCULATIONS
  // ---------------------------------------------------------------------------
  const effectiveAvgPrice = customAvgPrice !== null && customAvgPrice > 0 ? customAvgPrice : autoAvgPrice;
  const effectiveAvgCogs = customAvgCogs !== null && customAvgCogs > 0 ? customAvgCogs : autoAvgCogs;
  const effectiveFixedExpenses = monthlyFixedExpenses > 0 ? monthlyFixedExpenses : autoSystemFixedExpenses;
  const effectiveWorkingDays = workingDaysPerMonth > 0 ? workingDaysPerMonth : 26;
  const effectiveRevenueTarget = monthlyRevenueTarget > 0 ? monthlyRevenueTarget : 60000000;

  // Margin per Unit (IDR)
  const marginPerCup = Math.max(100, effectiveAvgPrice - effectiveAvgCogs);
  // Contribution Margin Ratio (Gross Margin %)
  const contributionMarginRatio = marginPerCup / Math.max(1, effectiveAvgPrice);

  // Targets
  const monthlyCupSalesTarget = Math.ceil(effectiveRevenueTarget / Math.max(1, effectiveAvgPrice));
  const dailyRevenueTarget = Math.round(effectiveRevenueTarget / effectiveWorkingDays);
  const dailyCupSalesTarget = Math.ceil(dailyRevenueTarget / Math.max(1, effectiveAvgPrice));

  // Break-Even Point (BEP) Calculations
  // BEP Revenue = Fixed Expenses / Contribution Margin Ratio
  const breakEvenRevenue = Math.round(effectiveFixedExpenses / Math.max(0.01, contributionMarginRatio));
  // BEP Cups = Fixed Expenses / Margin per Cup
  const breakEvenCups = Math.ceil(effectiveFixedExpenses / Math.max(1, marginPerCup));

  // Profitability Projections
  const requiredGrossProfit = Math.round(effectiveRevenueTarget * contributionMarginRatio);
  const estimatedNetProfitAtTarget = requiredGrossProfit - effectiveFixedExpenses;
  const grossMarginPercent = Math.round(contributionMarginRatio * 100);
  const netMarginPercent = Math.round((estimatedNetProfitAtTarget / Math.max(1, effectiveRevenueTarget)) * 100);

  // Pacing & Days Elapsed
  const workingDaysElapsed = Math.min(
    effectiveWorkingDays,
    Math.max(1, Math.ceil((currentDayOfMonth / totalDaysInMonth) * effectiveWorkingDays))
  );
  const workingDaysRemaining = Math.max(1, effectiveWorkingDays - workingDaysElapsed);

  // Progress to Targets
  const revenueProgressPercent = Math.min(100, Math.round((mtdRevenue / Math.max(1, effectiveRevenueTarget)) * 100));
  const remainingRevenueToTarget = Math.max(0, effectiveRevenueTarget - mtdRevenue);
  const remainingCupsToSell = Math.max(0, monthlyCupSalesTarget - mtdCupsSold);
  const isTargetAchieved = mtdRevenue >= effectiveRevenueTarget;
  const surplusRevenue = Math.max(0, mtdRevenue - effectiveRevenueTarget);

  // Dynamic Adaptive Daily Pace Needed
  const adaptiveDailyRevenueNeeded = !isTargetAchieved && workingDaysRemaining > 0 
    ? Math.round(remainingRevenueToTarget / workingDaysRemaining)
    : 0;

  const adaptiveDailyCupsNeeded = !isTargetAchieved && workingDaysRemaining > 0
    ? Math.ceil(remainingCupsToSell / workingDaysRemaining)
    : 0;

  // Today's Missions remaining
  const todayRemainingRevenueMission = Math.max(0, adaptiveDailyRevenueNeeded - todayRevenue);
  const todayRemainingCupsMission = Math.max(0, adaptiveDailyCupsNeeded - todayCupsSold);

  // Run-Rate Forecast for Month-End
  const dailyVelocityRevenue = currentDayOfMonth > 0 ? (mtdRevenue / currentDayOfMonth) : todayRevenue;
  const projectedMonthEndRevenue = Math.round(dailyVelocityRevenue * totalDaysInMonth);
  const projectedMonthEndCups = Math.ceil((mtdCupsSold / Math.max(1, currentDayOfMonth)) * totalDaysInMonth);
  const projectedMonthEndGrossProfit = Math.round(projectedMonthEndRevenue * contributionMarginRatio);
  const projectedMonthEndNetProfit = projectedMonthEndGrossProfit - effectiveFixedExpenses;

  // BEP Status
  const isBreakEvenAchieved = mtdRevenue >= breakEvenRevenue;
  const bepProgressPercent = Math.min(100, Math.round((mtdRevenue / Math.max(1, breakEvenRevenue)) * 100));
  const remainingRevenueToBEP = Math.max(0, breakEvenRevenue - mtdRevenue);
  const remainingCupsToBEP = Math.max(0, breakEvenCups - mtdCupsSold);

  // Expected MTD Pace
  const expectedMtdRevenue = dailyRevenueTarget * workingDaysElapsed;
  const paceRatio = expectedMtdRevenue > 0 ? (mtdRevenue / expectedMtdRevenue) : 1;

  let statusBadge = {
    label: 'On Track (Sesuai Jadwal)',
    color: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotColor: 'bg-emerald-500',
  };

  if (isTargetAchieved) {
    statusBadge = {
      label: 'Target Bulanan Tercapai! 🎉',
      color: 'bg-emerald-100 text-emerald-950 border-emerald-300 font-extrabold',
      dotColor: 'bg-emerald-600',
    };
  } else if (paceRatio < 0.75) {
    statusBadge = {
      label: 'Needs Attention (Lambat)',
      color: 'bg-red-50 text-red-900 border-red-200',
      dotColor: 'bg-red-500',
    };
  } else if (paceRatio < 0.95) {
    statusBadge = {
      label: 'Behind Schedule (Perlu Akselerasi)',
      color: 'bg-amber-50 text-amber-900 border-amber-200',
      dotColor: 'bg-amber-500',
    };
  }

  // ---------------------------------------------------------------------------
  // 4. DETERMINISTIC RULE-BASED PRODUCT & INVENTORY RECOMMENDATIONS (NO AI)
  // ---------------------------------------------------------------------------
  const productPerformanceStats = useMemo(() => {
    const stats: Array<{
      product: Product;
      volume: number;
      revenue: number;
      bomCogs: number;
      sellingPrice: number;
      marginIdr: number;
      marginPercent: number;
      profitContribution: number;
      categoryTag: 'hero' | 'high_margin_potential' | 'volume_driver' | 'underperforming';
      recommendationRule: string;
    }> = [];

    // Calculate sales per product
    const salesMap: Record<string, { qty: number; rev: number }> = {};
    mtdOrders.forEach(o => {
      o.items.forEach(it => {
        if (!salesMap[it.productId]) {
          salesMap[it.productId] = { qty: 0, rev: 0 };
        }
        salesMap[it.productId].qty += it.qty;
        salesMap[it.productId].rev += (it.price * it.qty);
      });
    });

    const activeProds = products.filter(p => p.status !== 'inactive');
    const totalQtySoldAll = Object.values(salesMap).reduce((sum, s) => sum + s.qty, 0);
    const avgVolume = activeProds.length > 0 ? (totalQtySoldAll / activeProds.length) : 5;

    activeProds.forEach(p => {
      const vol = salesMap[p.id]?.qty || 0;
      const rev = salesMap[p.id]?.rev || 0;
      const bomCost = productBOMCostMap[p.id] || (p.price * 0.35);
      const price = p.price;
      const marginIdr = price - bomCost;
      const marginPct = price > 0 ? (marginIdr / price) : 0;
      const profitContrib = vol * marginIdr;

      let categoryTag: 'hero' | 'high_margin_potential' | 'volume_driver' | 'underperforming' = 'underperforming';
      let ruleText = '';

      if (marginPct >= 0.55 && vol >= avgVolume) {
        categoryTag = 'hero';
        ruleText = `Produk Unggulan (Hero Product). Margin tinggi Rp ${Math.round(marginIdr).toLocaleString('id-ID')} (${Math.round(marginPct*100)}%) & penjualan kuat (${vol} cup). Pertahankan sebagai menu unggulan utama POS.`;
      } else if (marginPct >= 0.55 && vol < avgVolume) {
        categoryTag = 'high_margin_potential';
        ruleText = `Margin Sangat Menguntungkan (${Math.round(marginPct*100)}%) namun volume rendah (${vol} cup). Rekomendasi: Jalankan promo bundel atau utamakan sebagai rekomendasi teratas kasir.`;
      } else if (marginPct < 0.55 && vol >= avgVolume) {
        categoryTag = 'volume_driver';
        ruleText = `Pendorong Volume Penjualan (${vol} cup) namun margin relatif tipis (${Math.round(marginPct*100)}%). Rekomendasi: Naikkan harga jual +Rp 1.000 atau optimalkan takaran resep BOM.`;
      } else {
        categoryTag = 'underperforming';
        ruleText = `Performa Lemah (Volume ${vol} cup, Margin ${Math.round(marginPct*100)}%). Rekomendasi: Pertimbangkan bundel paket hemat atau evaluasi ulang komposisi menu.`;
      }

      stats.push({
        product: p,
        volume: vol,
        revenue: rev,
        bomCogs: bomCost,
        sellingPrice: price,
        marginIdr,
        marginPercent: marginPct,
        profitContribution: profitContrib,
        categoryTag,
        recommendationRule: ruleText
      });
    });

    return stats.sort((a, b) => b.profitContribution - a.profitContribution);
  }, [products, mtdOrders, productBOMCostMap]);

  // Slow-moving raw materials detection
  const slowMovingMaterials = useMemo(() => {
    const list: Array<{
      ingredient: Ingredient;
      totalStock: number;
      mtdUsage: number;
      recommendationRule: string;
    }> = [];

    // Usage in MTD orders
    const usageMap: Record<string, number> = {};
    mtdOrders.forEach(o => {
      o.items.forEach(it => {
        const prod = products.find(p => p.id === it.productId);
        if (prod && prod.recipe) {
          prod.recipe.forEach(r => {
            if (r.type === 'prep') {
              const prep = prepRecipes.find(pr => pr.id === r.ingredientId);
              if (prep) {
                prep.ingredients.forEach(pi => {
                  usageMap[pi.ingredientId] = (usageMap[pi.ingredientId] || 0) + (pi.qty * r.qty * it.qty);
                });
              }
            } else {
              usageMap[r.ingredientId] = (usageMap[r.ingredientId] || 0) + (r.qty * it.qty);
            }
          });
        }
      });
    });

    ingredients.forEach(ing => {
      const totalStock: number = (Object.values(ing.stocks || {}) as number[]).reduce((sum: number, q: number) => sum + Number(q || 0), 0);
      const usage = usageMap[ing.id] || 0;
      if (totalStock >= (ing.minStock * 2) && usage < (ing.minStock * 0.5)) {
        list.push({
          ingredient: ing,
          totalStock,
          mtdUsage: usage,
          recommendationRule: `Stok tinggi (${totalStock} ${ing.unit}) namun penggunaan bulan ini sangat rendah (${usage} ${ing.unit}). Buat produk promo musiman dengan bahan ini untuk mempercepat rotasi stok.`
        });
      }
    });

    return list;
  }, [ingredients, mtdOrders, products, prepRecipes]);

  // ---------------------------------------------------------------------------
  // 5. INTERACTIVE "WHAT-IF" SIMULATION ENGINE
  // ---------------------------------------------------------------------------
  const [simPriceChangePercent, setSimPriceChangePercent] = useState<number>(0); // e.g., +10% or -5%
  const [simCogsChangePercent, setSimCogsChangePercent] = useState<number>(0); // e.g., +10% raw material inflation
  const [simFixedExpChangeIdr, setSimFixedExpChangeIdr] = useState<number>(0); // e.g., +2.000.000 rent
  const [simVolumeChangePercent, setSimVolumeChangePercent] = useState<number>(0); // e.g., +20% sales volume

  // Simulated Calculations
  const simAvgPrice = Math.round(effectiveAvgPrice * (1 + simPriceChangePercent / 100));
  const simAvgCogs = Math.round(effectiveAvgCogs * (1 + simCogsChangePercent / 100));
  const simFixedExpenses = Math.max(0, effectiveFixedExpenses + simFixedExpChangeIdr);
  const simMarginPerCup = Math.max(100, simAvgPrice - simAvgCogs);
  const simContributionMarginRatio = simMarginPerCup / Math.max(1, simAvgPrice);

  const simBEPRevenue = Math.round(simFixedExpenses / Math.max(0.01, simContributionMarginRatio));
  const simBEPCups = Math.ceil(simFixedExpenses / Math.max(1, simMarginPerCup));

  const simMonthlyCupsTarget = Math.ceil(monthlyCupSalesTarget * (1 + simVolumeChangePercent / 100));
  const simMonthlyRevenue = simMonthlyCupsTarget * simAvgPrice;
  const simProjectedGrossProfit = Math.round(simMonthlyRevenue * simContributionMarginRatio);
  const simProjectedNetProfit = simProjectedGrossProfit - simFixedExpenses;
  const simDailyCupsTarget = Math.ceil(simMonthlyCupsTarget / effectiveWorkingDays);
  const simNetMarginPercent = Math.round((simProjectedNetProfit / Math.max(1, simMonthlyRevenue)) * 100);

  const deltaNetProfit = simProjectedNetProfit - estimatedNetProfitAtTarget;
  const deltaBEPRevenue = simBEPRevenue - breakEvenRevenue;

  const handleResetSimulation = () => {
    setSimPriceChangePercent(0);
    setSimCogsChangePercent(0);
    setSimFixedExpChangeIdr(0);
    setSimVolumeChangePercent(0);
    showToast('Simulasi What-if berhasil di-reset ke baseline live!');
  };

  const handleResetToSystemDefaults = () => {
    setMonthlyRevenueTarget(60000000);
    setMonthlyNetProfitTarget(18000000);
    setMonthlyFixedExpenses(autoSystemFixedExpenses);
    setWorkingDaysPerMonth(26);
    setCustomAvgPrice(null);
    setCustomAvgCogs(null);
    showToast('Target & parameter berhasil di-sync ulang dari POS & Beban!');
  };

  return (
    <div className={`space-y-6 ${className}`}>
      
      {/* TOAST NOTIFICATION */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-6 right-6 z-50 px-4 py-3 bg-neutral-900 text-white text-xs font-bold rounded-2xl shadow-2xl border border-neutral-800 flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HEADER COMMAND CENTER */}
      <div className="bg-gradient-to-br from-neutral-900 via-neutral-900 to-purple-950 text-white rounded-3xl p-5 sm:p-6 border border-neutral-800 shadow-xl relative overflow-hidden">
        
        <div className="absolute top-0 right-0 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-60 h-60 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 bg-purple-500/20 text-purple-300 border border-purple-500/30 rounded-lg text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1">
                  <Target className="w-3 h-3 text-purple-400" />
                  Business Goals & Profit Planner
                </span>
                <span className="text-[10px] text-neutral-400 font-medium">
                  • {now.toLocaleString('id-ID', { month: 'long', year: 'numeric' })}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-1">
                Perencanaan Target & Estimasi Profit Usaha
              </h2>
              <p className="text-xs text-neutral-300 font-medium mt-0.5 max-w-2xl">
                Kalkulator bisnis berbasis rumus deterministik real-time. Menghitung BEP, unit ekonomi, target harian, dan simulasi tanpa AI.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className={`px-3 py-1.5 rounded-xl text-xs font-black border flex items-center gap-1.5 ${statusBadge.color}`}>
                <span className={`w-2 h-2 rounded-full ${statusBadge.dotColor} animate-pulse`} />
                <span>{statusBadge.label}</span>
              </span>

              <button
                onClick={() => setShowConfigModal(true)}
                className="px-3.5 py-2 bg-white text-neutral-900 hover:bg-neutral-100 rounded-xl text-xs font-extrabold transition shadow-2xs flex items-center gap-1.5 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-purple-700" />
                <span>Konfigurasi Target</span>
              </button>
            </div>
          </div>

          {/* TOP SUMMARY CARDS */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 backdrop-blur-md">
              <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block">Target Omset Bulanan</span>
              <span className="text-base sm:text-lg font-black text-white mt-0.5 block font-mono">
                Rp {effectiveRevenueTarget.toLocaleString('id-ID')}
              </span>
              <span className="text-[10px] text-purple-300 font-semibold block mt-0.5">
                Target Volume: {monthlyCupSalesTarget.toLocaleString('id-ID')} Cup
              </span>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 backdrop-blur-md">
              <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block">Estimasi Laba Bersih</span>
              <span className="text-base sm:text-lg font-black text-emerald-400 mt-0.5 block font-mono">
                Rp {estimatedNetProfitAtTarget.toLocaleString('id-ID')}
              </span>
              <span className="text-[10px] text-neutral-300 font-semibold block mt-0.5">
                Margin Bersih: {netMarginPercent}%
              </span>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 backdrop-blur-md">
              <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block">Titik Impas (BEP Omset)</span>
              <span className="text-base sm:text-lg font-black text-amber-300 mt-0.5 block font-mono">
                Rp {breakEvenRevenue.toLocaleString('id-ID')}
              </span>
              <span className="text-[10px] text-amber-200/80 font-semibold block mt-0.5">
                Minimal {breakEvenCups.toLocaleString('id-ID')} Cup untuk BEP
              </span>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 backdrop-blur-md">
              <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block">Target Harian Standar</span>
              <span className="text-base sm:text-lg font-black text-white mt-0.5 block font-mono">
                Rp {dailyRevenueTarget.toLocaleString('id-ID')} / hari
              </span>
              <span className="text-[10px] text-purple-300 font-semibold block mt-0.5">
                Minimal {dailyCupSalesTarget} Cup / hari ({effectiveWorkingDays} hari kerja)
              </span>
            </div>

          </div>

        </div>
      </div>

      {/* DAILY MISSION TRACKER */}
      <div className="bg-gradient-to-r from-purple-900 to-indigo-950 text-white rounded-3xl p-5 border border-purple-800 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-400 animate-bounce" />
              <h3 className="text-base font-black uppercase tracking-wider">Misi Operasional Penjualan Hari Ini</h3>
            </div>
            <p className="text-xs text-purple-200 font-medium">
              Sisa penjualan yang wajib dicapai hari ini untuk menjaga ritme pencapaian target bulanan.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="bg-white/10 border border-white/15 px-4 py-2.5 rounded-2xl backdrop-blur-md">
              <span className="text-[9px] font-bold text-purple-200 uppercase tracking-wider block">Sisa Omset Hari Ini</span>
              <span className="text-base font-black text-amber-300 font-mono">
                {todayRemainingRevenueMission > 0 ? `Rp ${todayRemainingRevenueMission.toLocaleString('id-ID')}` : '✔ MISSION CLEARED'}
              </span>
            </div>

            <div className="bg-white/10 border border-white/15 px-4 py-2.5 rounded-2xl backdrop-blur-md">
              <span className="text-[9px] font-bold text-purple-200 uppercase tracking-wider block">Sisa Cup Hari Ini</span>
              <span className="text-base font-black text-emerald-300 font-mono">
                {todayRemainingCupsMission > 0 ? `${todayRemainingCupsMission} Cup` : '✔ MISSION CLEARED'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 8 DETERMINISTIC KPI CARDS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        
        {/* CARD 1: TODAY'S REVENUE TARGET VS ACTUAL */}
        <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Target Omset Hari Ini</span>
            <DollarSign className="w-4 h-4 text-purple-600" />
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-lg font-black text-neutral-900 font-mono">
              Rp {todayRevenue.toLocaleString('id-ID')}
            </div>
            <div className="text-xs text-neutral-500 font-bold font-mono">
              / Rp {dailyRevenueTarget.toLocaleString('id-ID')}
            </div>
          </div>
          
          <div className="space-y-1">
            <div className="w-full bg-neutral-100 rounded-full h-2 overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-500 ${
                  todayRevenue >= dailyRevenueTarget ? 'bg-emerald-500' : 'bg-purple-600'
                }`}
                style={{ width: `${Math.min(100, (todayRevenue / Math.max(1, dailyRevenueTarget)) * 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-semibold text-neutral-500">
              <span>{Math.round((todayRevenue / Math.max(1, dailyRevenueTarget)) * 100)}% Pencapaian Hari Ini</span>
              {todayRevenue >= dailyRevenueTarget ? (
                <span className="text-emerald-600 font-extrabold">✔ Target Terlampaui</span>
              ) : (
                <span>Sisa: Rp {Math.max(0, dailyRevenueTarget - todayRevenue).toLocaleString('id-ID')}</span>
              )}
            </div>
          </div>
        </div>

        {/* CARD 2: TODAY'S CUP TARGET VS ACTUAL */}
        <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Target Cup Hari Ini</span>
            <Coffee className="w-4 h-4 text-blue-600" />
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-lg font-black text-neutral-900">
              {todayCupsSold} Cup
            </div>
            <div className="text-xs text-neutral-500 font-bold">
              / {dailyCupSalesTarget} Cup Target
            </div>
          </div>

          <div className="space-y-1">
            <div className="w-full bg-neutral-100 rounded-full h-2 overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-500 ${
                  todayCupsSold >= dailyCupSalesTarget ? 'bg-emerald-500' : 'bg-blue-600'
                }`}
                style={{ width: `${Math.min(100, (todayCupsSold / Math.max(1, dailyCupSalesTarget)) * 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-semibold text-neutral-500">
              <span>{Math.round((todayCupsSold / Math.max(1, dailyCupSalesTarget)) * 100)}% Volume Terjual</span>
              {todayCupsSold >= dailyCupSalesTarget ? (
                <span className="text-emerald-600 font-extrabold">✔ Sukses</span>
              ) : (
                <span>Sisa: {Math.max(0, dailyCupSalesTarget - todayCupsSold)} Cup</span>
              )}
            </div>
          </div>
        </div>

        {/* CARD 3: MONTHLY PROGRESS */}
        <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Progres Target Bulanan</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-lg font-black text-emerald-600 font-mono">
              {revenueProgressPercent}%
            </div>
            <div className="text-xs text-neutral-500 font-bold font-mono">
              Rp {mtdRevenue.toLocaleString('id-ID')}
            </div>
          </div>

          <div className="space-y-1">
            <div className="w-full bg-neutral-100 rounded-full h-2 overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-500 ${
                  revenueProgressPercent >= 100 ? 'bg-emerald-500' :
                  revenueProgressPercent >= 75 ? 'bg-purple-600' : 'bg-amber-500'
                }`}
                style={{ width: `${revenueProgressPercent}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-semibold text-neutral-500">
              <span>{currentDayOfMonth} / {totalDaysInMonth} Hari Berjalan</span>
              <span>Target: Rp {effectiveRevenueTarget.toLocaleString('id-ID')}</span>
            </div>
          </div>
        </div>

        {/* CARD 4: REMAINING REVENUE & CUPS TO TARGET */}
        <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Sisa Omset & Cup ke Target</span>
            <Target className="w-4 h-4 text-purple-600" />
          </div>
          {isTargetAchieved ? (
            <div>
              <div className="text-sm font-black text-emerald-600">Surplus Rp {surplusRevenue.toLocaleString('id-ID')}</div>
              <p className="text-[10px] text-emerald-700 font-medium">Target bulanan telah terpenuhi!</p>
            </div>
          ) : (
            <div className="flex items-baseline justify-between">
              <div className="text-base font-black text-neutral-900 font-mono">
                Rp {remainingRevenueToTarget.toLocaleString('id-ID')}
              </div>
              <div className="text-xs text-purple-900 font-extrabold">
                {remainingCupsToSell.toLocaleString('id-ID')} Cup
              </div>
            </div>
          )}

          <div className="pt-1 border-t border-dashed border-neutral-200 text-[10px] text-neutral-500 font-medium flex justify-between">
            <span>Dynamic Pace Needed:</span>
            <span className="font-bold text-neutral-800">
              {isTargetAchieved ? 'Target Reached' : `Rp ${adaptiveDailyRevenueNeeded.toLocaleString('id-ID')} / hr (${adaptiveDailyCupsNeeded} cup)`}
            </span>
          </div>
        </div>

        {/* CARD 5: ESTIMATED PROFIT THIS MONTH */}
        <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Estimasi Laba Bersih Bulan Ini</span>
            <Calculator className="w-4 h-4 text-emerald-600" />
          </div>
          
          <div className="flex items-baseline justify-between">
            <div className={`text-lg font-black font-mono ${projectedMonthEndNetProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
              Rp {projectedMonthEndNetProfit.toLocaleString('id-ID')}
            </div>
            <div className="text-[10px] text-neutral-400 font-semibold">
              Proyeksi Akhir Bulan
            </div>
          </div>

          <div className="text-[10px] text-neutral-500 font-medium pt-1 border-t border-neutral-100 flex justify-between">
            <span>Estimasi Margin Bersih:</span>
            <span className="font-bold text-neutral-800">
              {projectedMonthEndRevenue > 0 ? Math.round((projectedMonthEndNetProfit / projectedMonthEndRevenue) * 100) : 0}%
            </span>
          </div>
        </div>

        {/* CARD 6: BREAK-EVEN PROGRESS (BEP) */}
        <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Status BEP (Titik Impas)</span>
            <ShieldCheck className={`w-4 h-4 ${isBreakEvenAchieved ? 'text-emerald-600' : 'text-amber-500'}`} />
          </div>

          <div className="flex items-baseline justify-between">
            <div className="text-lg font-black text-neutral-900 font-mono">
              {bepProgressPercent}% BEP
            </div>
            <div className="text-xs text-neutral-500 font-bold">
              {isBreakEvenAchieved ? (
                <span className="text-emerald-600 font-extrabold">BEP LUNAS ✔</span>
              ) : (
                `Sisa ${remainingCupsToBEP} Cup`
              )}
            </div>
          </div>

          <div className="w-full bg-neutral-100 rounded-full h-2 overflow-hidden">
            <div 
              className={`h-full rounded-full transition-all duration-500 ${
                isBreakEvenAchieved ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
              style={{ width: `${bepProgressPercent}%` }}
            />
          </div>
        </div>

        {/* CARD 7: PROJECTED MONTH-END REVENUE (RUN-RATE) */}
        <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Proyeksi Omset Akhir Bulan</span>
            <Zap className="w-4 h-4 text-purple-600" />
          </div>

          <div className="flex items-baseline justify-between">
            <div className="text-lg font-black text-neutral-900 font-mono">
              Rp {projectedMonthEndRevenue.toLocaleString('id-ID')}
            </div>
            <div className="text-xs text-neutral-500 font-bold">
              ~{projectedMonthEndCups.toLocaleString('id-ID')} Cup
            </div>
          </div>

          <p className="text-[10px] text-neutral-400 font-medium pt-1 border-t border-neutral-100">
            Kecepatan omset rata-rata harian: Rp {Math.round(dailyVelocityRevenue).toLocaleString('id-ID')}/hari.
          </p>
        </div>

        {/* CARD 8: MARGIN COGS & BEBAN OPERASIONAL */}
        <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Unit Ekonomi BOM per Cup</span>
            <Percent className="w-4 h-4 text-indigo-600" />
          </div>

          <div className="flex items-baseline justify-between">
            <div className="text-base font-black text-neutral-900 font-mono">
              Rp {marginPerCup.toLocaleString('id-ID')} / Cup
            </div>
            <div className="text-xs text-emerald-600 font-extrabold">
              {grossMarginPercent}% Margin
            </div>
          </div>

          <div className="text-[10px] text-neutral-500 font-medium pt-1 border-t border-neutral-100 flex justify-between">
            <span>Harga: Rp {effectiveAvgPrice.toLocaleString('id-ID')}</span>
            <span>HPP BOM: Rp {effectiveAvgCogs.toLocaleString('id-ID')}</span>
          </div>
        </div>

      </div>

      {/* --------------------------------------------------------------------------- */}
      {/* INTERACTIVE "WHAT-IF" SIMULATION TOOL */}
      {/* --------------------------------------------------------------------------- */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-neutral-200 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Sliders className="w-5 h-5 text-purple-700" />
              <h3 className="text-sm font-black text-neutral-900 uppercase tracking-wide">
                Simulasi Interaktif "What-If" Parameter Bisnis (Tanpa Mengubah Data Live)
              </h3>
            </div>
            <p className="text-xs text-neutral-500 font-medium mt-0.5">
              Uji skenario kenaikan harga jual, lonjakan harga bahan baku (HPP), perubahan biaya sewa/gaji, atau peningkatan volume penjualan.
            </p>
          </div>

          <button
            onClick={handleResetSimulation}
            className="px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold rounded-xl transition flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Simulasi</span>
          </button>
        </div>

        {/* SIMULATION CONTROLS GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-neutral-50 rounded-2xl border border-neutral-200/80">
          
          {/* 1. Price Change */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-neutral-800">1. Penyesuaian Harga Jual</label>
              <span className={`text-xs font-black font-mono ${simPriceChangePercent > 0 ? 'text-emerald-600' : simPriceChangePercent < 0 ? 'text-red-600' : 'text-neutral-600'}`}>
                {simPriceChangePercent > 0 ? `+${simPriceChangePercent}%` : `${simPriceChangePercent}%`}
              </span>
            </div>
            <input 
              type="range"
              min="-30"
              max="50"
              step="5"
              value={simPriceChangePercent}
              onChange={(e) => setSimPriceChangePercent(Number(e.target.value))}
              className="w-full accent-purple-700 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-neutral-400 font-medium">
              <span>Simulasi: Rp {simAvgPrice.toLocaleString('id-ID')}</span>
              <span>Baseline: Rp {effectiveAvgPrice.toLocaleString('id-ID')}</span>
            </div>
          </div>

          {/* 2. Raw Material Cost Change */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-neutral-800">2. Fluktuasi HPP Bahan Baku</label>
              <span className={`text-xs font-black font-mono ${simCogsChangePercent > 0 ? 'text-red-600' : simCogsChangePercent < 0 ? 'text-emerald-600' : 'text-neutral-600'}`}>
                {simCogsChangePercent > 0 ? `+${simCogsChangePercent}%` : `${simCogsChangePercent}%`}
              </span>
            </div>
            <input 
              type="range"
              min="-20"
              max="50"
              step="5"
              value={simCogsChangePercent}
              onChange={(e) => setSimCogsChangePercent(Number(e.target.value))}
              className="w-full accent-purple-700 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-neutral-400 font-medium">
              <span>Simulasi: Rp {simAvgCogs.toLocaleString('id-ID')}</span>
              <span>Baseline: Rp {effectiveAvgCogs.toLocaleString('id-ID')}</span>
            </div>
          </div>

          {/* 3. Operational Expenses Adjustment */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-neutral-800">3. Perubahan Beban Tetap</label>
              <span className="text-xs font-black font-mono text-neutral-800">
                {simFixedExpChangeIdr >= 0 ? `+Rp ${(simFixedExpChangeIdr/1000000).toFixed(1)}M` : `-Rp ${(Math.abs(simFixedExpChangeIdr)/1000000).toFixed(1)}M`}
              </span>
            </div>
            <input 
              type="range"
              min="-5000000"
              max="15000000"
              step="1000000"
              value={simFixedExpChangeIdr}
              onChange={(e) => setSimFixedExpChangeIdr(Number(e.target.value))}
              className="w-full accent-purple-700 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-neutral-400 font-medium">
              <span>Simulasi: Rp {(simFixedExpenses/1000000).toFixed(1)} Juta</span>
              <span>Baseline: Rp {(effectiveFixedExpenses/1000000).toFixed(1)} Juta</span>
            </div>
          </div>

          {/* 4. Sales Volume Change */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-neutral-800">4. Proyeksi Volume Penjualan</label>
              <span className={`text-xs font-black font-mono ${simVolumeChangePercent > 0 ? 'text-emerald-600' : simVolumeChangePercent < 0 ? 'text-red-600' : 'text-neutral-600'}`}>
                {simVolumeChangePercent > 0 ? `+${simVolumeChangePercent}%` : `${simVolumeChangePercent}%`}
              </span>
            </div>
            <input 
              type="range"
              min="-40"
              max="100"
              step="10"
              value={simVolumeChangePercent}
              onChange={(e) => setSimVolumeChangePercent(Number(e.target.value))}
              className="w-full accent-purple-700 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-neutral-400 font-medium">
              <span>Simulasi: {simMonthlyCupsTarget.toLocaleString('id-ID')} Cup</span>
              <span>Baseline: {monthlyCupSalesTarget.toLocaleString('id-ID')} Cup</span>
            </div>
          </div>

        </div>

        {/* COMPARISON RESULTS TABLE */}
        <div className="overflow-x-auto no-scrollbar rounded-2xl border border-neutral-200">
          <table className="w-full text-xs text-left text-neutral-700 divide-y divide-neutral-200">
            <thead className="bg-neutral-900 text-white font-bold uppercase text-[9px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Metrik Finansial & Operasional</th>
                <th className="py-3 px-4 text-right">Kondisi Baseline Saat Ini</th>
                <th className="py-3 px-4 text-right">Hasil Skenario Simulasi</th>
                <th className="py-3 px-4 text-right">Selisih (Impact Delta)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-medium bg-white">
              <tr className="hover:bg-neutral-50/60">
                <td className="py-2.5 px-4 font-bold text-neutral-900">Rata-Rata Harga Jual / Cup</td>
                <td className="py-2.5 px-4 text-right font-mono">Rp {effectiveAvgPrice.toLocaleString('id-ID')}</td>
                <td className="py-2.5 px-4 text-right font-mono font-bold text-purple-900">Rp {simAvgPrice.toLocaleString('id-ID')}</td>
                <td className="py-2.5 px-4 text-right font-mono font-bold text-neutral-600">
                  {simAvgPrice - effectiveAvgPrice >= 0 ? `+Rp ${(simAvgPrice - effectiveAvgPrice).toLocaleString('id-ID')}` : `-Rp ${Math.abs(simAvgPrice - effectiveAvgPrice).toLocaleString('id-ID')}`}
                </td>
              </tr>
              <tr className="hover:bg-neutral-50/60">
                <td className="py-2.5 px-4 font-bold text-neutral-900">Rata-Rata HPP BOM / Cup</td>
                <td className="py-2.5 px-4 text-right font-mono">Rp {effectiveAvgCogs.toLocaleString('id-ID')}</td>
                <td className="py-2.5 px-4 text-right font-mono font-bold text-purple-900">Rp {simAvgCogs.toLocaleString('id-ID')}</td>
                <td className="py-2.5 px-4 text-right font-mono font-bold text-neutral-600">
                  {simAvgCogs - effectiveAvgCogs >= 0 ? `+Rp ${(simAvgCogs - effectiveAvgCogs).toLocaleString('id-ID')}` : `-Rp ${Math.abs(simAvgCogs - effectiveAvgCogs).toLocaleString('id-ID')}`}
                </td>
              </tr>
              <tr className="hover:bg-neutral-50/60">
                <td className="py-2.5 px-4 font-bold text-neutral-900">Margin Kontribusi per Cup (IDR & %)</td>
                <td className="py-2.5 px-4 text-right font-mono">Rp {marginPerCup.toLocaleString('id-ID')} ({grossMarginPercent}%)</td>
                <td className="py-2.5 px-4 text-right font-mono font-bold text-purple-900">Rp {simMarginPerCup.toLocaleString('id-ID')} ({Math.round(simContributionMarginRatio*100)}%)</td>
                <td className="py-2.5 px-4 text-right font-mono font-bold text-neutral-600">
                  {simMarginPerCup - marginPerCup >= 0 ? `+Rp ${(simMarginPerCup - marginPerCup).toLocaleString('id-ID')}` : `-Rp ${Math.abs(simMarginPerCup - marginPerCup).toLocaleString('id-ID')}`}
                </td>
              </tr>
              <tr className="hover:bg-neutral-50/60">
                <td className="py-2.5 px-4 font-bold text-neutral-900">Break-Even Point (BEP Omset)</td>
                <td className="py-2.5 px-4 text-right font-mono">Rp {breakEvenRevenue.toLocaleString('id-ID')} ({breakEvenCups} Cup)</td>
                <td className="py-2.5 px-4 text-right font-mono font-bold text-amber-700">Rp {simBEPRevenue.toLocaleString('id-ID')} ({simBEPCups} Cup)</td>
                <td className={`py-2.5 px-4 text-right font-mono font-bold ${deltaBEPRevenue <= 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {deltaBEPRevenue <= 0 ? `-Rp ${Math.abs(deltaBEPRevenue).toLocaleString('id-ID')} (BEP Lebih Ringan)` : `+Rp ${deltaBEPRevenue.toLocaleString('id-ID')} (BEP Lebih Berat)`}
                </td>
              </tr>
              <tr className="bg-purple-50/50 hover:bg-purple-50 font-bold">
                <td className="py-3 px-4 text-purple-950">Proyeksi Laba Bersih Bulanan</td>
                <td className="py-3 px-4 text-right font-mono text-neutral-900">Rp {estimatedNetProfitAtTarget.toLocaleString('id-ID')} ({netMarginPercent}%)</td>
                <td className="py-3 px-4 text-right font-mono text-purple-950 text-sm">Rp {simProjectedNetProfit.toLocaleString('id-ID')} ({simNetMarginPercent}%)</td>
                <td className={`py-3 px-4 text-right font-mono text-sm ${deltaNetProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {deltaNetProfit >= 0 ? `+Rp ${deltaNetProfit.toLocaleString('id-ID')}` : `-Rp ${Math.abs(deltaNetProfit).toLocaleString('id-ID')}`}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* --------------------------------------------------------------------------- */}
      {/* DETERMINISTIC RULE-BASED PRODUCT & INVENTORY RECOMMENDATIONS MODULE */}
      {/* --------------------------------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* PANEL 1: PRODUCT MATRIX RECOMMENDATIONS */}
        <div className="bg-white p-5 rounded-3xl border border-neutral-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-purple-700" />
              <h3 className="text-sm font-black text-neutral-900 uppercase tracking-wide">
                Rekomendasi Strategi Produk (Rule-Based Matrix)
              </h3>
            </div>
            <span className="text-[10px] text-neutral-400 font-bold">Berdasarkan POS & BOM</span>
          </div>

          <div className="space-y-3 max-h-[380px] overflow-y-auto no-scrollbar pr-1">
            {productPerformanceStats.map((item, idx) => {
              const tagStyles = {
                hero: { bg: 'bg-emerald-50 text-emerald-800 border-emerald-200', label: 'HERO PRODUCT' },
                high_margin_potential: { bg: 'bg-purple-50 text-purple-800 border-purple-200', label: 'HIGH MARGIN POTENTIAL' },
                volume_driver: { bg: 'bg-blue-50 text-blue-800 border-blue-200', label: 'VOLUME DRIVER' },
                underperforming: { bg: 'bg-amber-50 text-amber-800 border-amber-200', label: 'LOW PERFORMING' },
              }[item.categoryTag];

              return (
                <div key={idx} className="p-3.5 bg-neutral-50 rounded-2xl border border-neutral-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-neutral-900 text-xs">{item.product.name}</span>
                    <span className={`px-2 py-0.5 rounded-lg text-[8px] font-black border uppercase ${tagStyles.bg}`}>
                      {tagStyles.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[10px] font-medium text-neutral-600 bg-white p-2 rounded-xl border border-neutral-150">
                    <div>
                      <span className="text-neutral-400 block">Harga / HPP:</span>
                      <strong className="text-neutral-900">Rp {item.sellingPrice.toLocaleString('id-ID')} / Rp {Math.round(item.bomCogs).toLocaleString('id-ID')}</strong>
                    </div>
                    <div>
                      <span className="text-neutral-400 block">Margin per Cup:</span>
                      <strong className="text-emerald-700">Rp {Math.round(item.marginIdr).toLocaleString('id-ID')} ({Math.round(item.marginPercent*100)}%)</strong>
                    </div>
                    <div>
                      <span className="text-neutral-400 block">Terjual MTD:</span>
                      <strong className="text-neutral-900">{item.volume} Cup</strong>
                    </div>
                  </div>

                  <p className="text-[10.5px] text-neutral-700 font-medium leading-relaxed bg-neutral-100/60 p-2 rounded-xl">
                    💡 <strong>Rekomendasi:</strong> {item.recommendationRule}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* PANEL 2: SLOW-MOVING INVENTORY & BRANCH ALLOCATION */}
        <div className="space-y-6">
          
          {/* Slow moving raw materials */}
          <div className="bg-white p-5 rounded-3xl border border-neutral-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div className="flex items-center gap-2">
                <AlertOctagon className="w-5 h-5 text-amber-600" />
                <h3 className="text-sm font-black text-neutral-900 uppercase tracking-wide">
                  Deteksi Bahan Baku Lambat Berputar (Slow-Moving)
                </h3>
              </div>
              <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                {slowMovingMaterials.length} Bahan Terdeteksi
              </span>
            </div>

            {slowMovingMaterials.length === 0 ? (
              <div className="p-6 text-center text-xs text-neutral-400 font-medium">
                ✔ Seluruh persediaan bahan baku berputar secara optimal sesuai volume penjualan POS.
              </div>
            ) : (
              <div className="space-y-3 max-h-[160px] overflow-y-auto no-scrollbar">
                {slowMovingMaterials.map((sm, idx) => (
                  <div key={idx} className="p-3 bg-amber-50/60 rounded-2xl border border-amber-200/80 space-y-1.5 text-xs">
                    <div className="flex justify-between items-center">
                      <strong className="text-amber-950 font-black">{sm.ingredient.name}</strong>
                      <span className="text-[10px] font-bold text-amber-800">
                        Stok: {sm.totalStock} {sm.ingredient.unit} | Penggunaan: {sm.mtdUsage} {sm.ingredient.unit}
                      </span>
                    </div>
                    <p className="text-[10px] text-amber-900 font-medium leading-relaxed">
                      ⚠️ {sm.recommendationRule}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Branch Target Allocation */}
          <div className="bg-white p-5 rounded-3xl border border-neutral-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-purple-700" />
                <h3 className="text-sm font-black text-neutral-900 uppercase tracking-wide">
                  Alokasi Target & Perbandingan Cabang
                </h3>
              </div>
            </div>

            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-xs text-left text-neutral-700 divide-y divide-neutral-100">
                <thead className="text-neutral-400 font-bold uppercase text-[9px] tracking-wider pb-2">
                  <tr>
                    <th className="pb-2">Cabang</th>
                    <th className="pb-2 text-right">Omset MTD</th>
                    <th className="pb-2 text-right">Target Alokasi</th>
                    <th className="pb-2 text-center">Status BEP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-50 font-medium">
                  {branches.map(b => {
                    const brOrders = mtdOrders.filter(o => o.branchId === b.id);
                    const brRev = brOrders.reduce((sum, o) => sum + (o.total || 0), 0);
                    const targetAlloc = Math.round(effectiveRevenueTarget / Math.max(1, branches.length));
                    const isBrBEP = brRev >= Math.round(breakEvenRevenue / Math.max(1, branches.length));

                    return (
                      <tr key={b.id} className="hover:bg-neutral-50">
                        <td className="py-2.5 font-extrabold text-neutral-900">{b.name}</td>
                        <td className="py-2.5 text-right font-mono">Rp {brRev.toLocaleString('id-ID')}</td>
                        <td className="py-2.5 text-right font-mono text-neutral-500">Rp {targetAlloc.toLocaleString('id-ID')}</td>
                        <td className="py-2.5 text-center">
                          <span className={`px-2 py-0.5 rounded-md text-[8px] font-bold uppercase ${
                            isBrBEP ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {isBrBEP ? 'BEP AMAN' : 'BELUM BEP'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

        </div>

      </div>

      {/* CONFIGURATION MODAL */}
      <AnimatePresence>
        {showConfigModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-neutral-200 space-y-5 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-5 h-5 text-purple-950" />
                  <h3 className="text-base font-black text-neutral-900">
                    Konfigurasi Parameter Target & Beban Operasional
                  </h3>
                </div>
                <button 
                  onClick={() => setShowConfigModal(false)}
                  className="p-1 text-neutral-400 hover:text-neutral-700 transition rounded-lg cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4 text-xs font-medium">
                
                <div className="space-y-1.5">
                  <label className="block font-bold text-neutral-800">
                    1. Target Omset Pendapatan Bulanan (IDR)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 font-bold text-neutral-400">Rp</span>
                    <input
                      type="number"
                      value={monthlyRevenueTarget}
                      onChange={(e) => setMonthlyRevenueTarget(Number(e.target.value))}
                      className="w-full pl-10 pr-4 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600"
                    />
                  </div>
                  <div className="flex gap-2 pt-1">
                    {[30000000, 50000000, 60000000, 100000000].map(val => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setMonthlyRevenueTarget(val)}
                        className="px-2.5 py-1 bg-neutral-100 hover:bg-purple-100 text-neutral-700 rounded-lg text-[10px] font-bold transition cursor-pointer"
                      >
                        Rp {(val / 1000000).toFixed(0)} Juta
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block font-bold text-neutral-800">
                      2. Total Beban Operasional Tetap Bulanan (IDR)
                    </label>
                    <button
                      type="button"
                      onClick={() => setMonthlyFixedExpenses(autoSystemFixedExpenses)}
                      className="text-[10px] text-purple-900 font-extrabold underline hover:text-purple-700 cursor-pointer"
                    >
                      Auto-Sync ({autoSystemFixedExpenses.toLocaleString('id-ID')})
                    </button>
                  </div>
                  <p className="text-[10px] text-neutral-400">
                    Sewa tempat, gaji karyawan, listrik, air, internet, software POS, dan marketing.
                  </p>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 font-bold text-neutral-400">Rp</span>
                    <input
                      type="number"
                      value={monthlyFixedExpenses}
                      onChange={(e) => setMonthlyFixedExpenses(Number(e.target.value))}
                      className="w-full pl-10 pr-4 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-bold text-neutral-800">
                    3. Jumlah Hari Kerja per Bulan (Hari)
                  </label>
                  <select
                    value={workingDaysPerMonth}
                    onChange={(e) => setWorkingDaysPerMonth(Number(e.target.value))}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2 text-xs font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600"
                  >
                    <option value={20}>20 Hari Kerja (5 hari / minggu)</option>
                    <option value={24}>24 Hari Kerja (6 hari / minggu)</option>
                    <option value={26}>26 Hari Kerja (Libur 1 hari / minggu)</option>
                    <option value={30}>30 Hari Kerja (Buka setiap hari / full)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-neutral-100">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-neutral-800">
                      Rata-Rata Harga Jual / Cup
                    </label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-2 font-bold text-neutral-400 text-[10px]">Rp</span>
                      <input
                        type="number"
                        placeholder={`Auto: ${autoAvgPrice}`}
                        value={customAvgPrice || ''}
                        onChange={(e) => setCustomAvgPrice(e.target.value ? Number(e.target.value) : null)}
                        className="w-full pl-8 pr-2 py-1.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600"
                      />
                    </div>
                    <span className="text-[9px] text-neutral-400 block">System Auto: Rp {autoAvgPrice.toLocaleString('id-ID')}</span>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-neutral-800">
                      Rata-Rata HPP BOM / Cup
                    </label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-2 font-bold text-neutral-400 text-[10px]">Rp</span>
                      <input
                        type="number"
                        placeholder={`Auto: ${autoAvgCogs}`}
                        value={customAvgCogs || ''}
                        onChange={(e) => setCustomAvgCogs(e.target.value ? Number(e.target.value) : null)}
                        className="w-full pl-8 pr-2 py-1.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600"
                      />
                    </div>
                    <span className="text-[9px] text-neutral-400 block">System Auto: Rp {autoAvgCogs.toLocaleString('id-ID')}</span>
                  </div>
                </div>

              </div>

              <div className="flex items-center justify-between pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={handleResetToSystemDefaults}
                  className="px-3 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Sync Default</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowConfigModal(false);
                    showToast('Konfigurasi Perencanaan Berhasil Disimpan!');
                  }}
                  className="px-5 py-2 bg-purple-950 hover:bg-black text-white rounded-xl text-xs font-bold transition shadow-2xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Perencanaan</span>
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

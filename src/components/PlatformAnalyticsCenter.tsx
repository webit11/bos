import React, { useState, useMemo } from 'react';
import { useStateContext } from '../context/StateContext';
import { TenantCompany, SubscriptionPlan } from '../types';
import { 
  BarChart3, TrendingUp, TrendingDown, Users, Building2, CreditCard, Activity, 
  Server, HardDrive, Cpu, Zap, RefreshCw, Search, Filter, Download, Calendar, 
  ArrowUpRight, ArrowDownRight, CheckCircle2, AlertCircle, Clock, ShieldCheck, 
  Database, Layers, ChevronLeft, ChevronRight, Eye, Radio, Wifi, FileText, 
  PieChart, Sliders, ArrowRight, Check, X, Sparkles, HelpCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function PlatformAnalyticsCenter() {
  const { 
    tenants, 
    subscriptionPlans, 
    billingInvoices, 
    superAdminAuditLogs, 
    supportTickets,
    impersonateTenantOwner,
    addSuperAdminAuditLog,
    currentUser
  } = useStateContext();

  // Date Filter State
  const [dateRange, setDateRange] = useState<'today' | '7d' | '30d' | 'month' | 'custom'>('30d');
  const [customStartDate, setCustomStartDate] = useState<string>('2026-07-01');
  const [customEndDate, setCustomEndDate] = useState<string>('2026-07-28');
  
  // Refresh & Loading Simulation State
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<string>('Baru saja');

  // Table Search, Filter, Sorting, Pagination State
  const [tableSearch, setTableSearch] = useState('');
  const [tableStatusFilter, setTableStatusFilter] = useState<string>('all');
  const [tablePlanFilter, setTablePlanFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'revenue' | 'users' | 'storage' | 'name'>('revenue');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Selected Tenant Details Modal
  const [selectedTenant, setSelectedTenant] = useState<TenantCompany | null>(null);
  
  // Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      const timeStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setLastRefreshed(`Diperbarui pkl ${timeStr}`);
      showToast('Metrik performa operasional & sistem berhasil disinkronkan!');
    }, 600);
  };

  // Export Analytics Summary Report
  const handleExportData = () => {
    const summaryData = {
      generatedAt: new Date().toISOString(),
      period: dateRange,
      totalTenants: tenants.length,
      activeTenants: tenants.filter(t => t.status === 'active').length,
      mrr: totalMRR,
      arr: totalMRR * 12,
      totalStorageGb,
      activeUsersToday,
      tenants: tenants.map(t => ({
        id: t.id,
        name: t.name,
        subdomain: t.subdomain,
        plan: t.planName,
        status: t.status,
        users: t.activeUsersCount,
        storageGb: t.storageUsedGb,
        monthlyTx: t.monthlyTransactions
      }))
    };

    const blob = new Blob([JSON.stringify(summaryData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `platform_analytics_report_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);

    addSuperAdminAuditLog(
      'EXPORT_ANALYTICS_REPORT',
      'Platform Analytics',
      `Mengekspor laporan analisis platform SaaS (${dateRange})`,
      'info'
    );
    showToast('Laporan analisis platform berhasil diunduh (JSON).');
  };

  // ---------------------------------------------------------------------------
  // LIVE COMPUTED METRICS
  // ---------------------------------------------------------------------------
  const totalTenants = tenants.length;
  const activeTenants = tenants.filter(t => t.status === 'active').length;
  const trialTenants = tenants.filter(t => t.status === 'trial').length;
  const suspendedTenants = tenants.filter(t => t.status === 'suspended').length;
  const activeTenantPercent = totalTenants ? Math.round((activeTenants / totalTenants) * 100) : 0;

  // Monthly Recurring Revenue (MRR)
  const totalMRR = useMemo(() => {
    return tenants.reduce((acc, tenant) => {
      if (tenant.status !== 'active') return acc;
      const plan = subscriptionPlans.find(p => p.id === tenant.planId || p.name === tenant.planName);
      return acc + (plan ? plan.priceMonthly : 999000);
    }, 0);
  }, [tenants, subscriptionPlans]);

  const totalARR = totalMRR * 12;

  // Total Storage & Users
  const totalStorageGb = tenants.reduce((acc, t) => acc + (t.storageUsedGb || 0), 0);
  const activeUsersToday = tenants.reduce((acc, t) => acc + (t.activeUsersCount || 0), 0);
  const totalTransactionsMonth = tenants.reduce((acc, t) => acc + (t.monthlyTransactions || 0), 0);

  // Dynamic API Requests Calculation
  const apiRequestsToday = useMemo(() => {
    return Math.round(activeUsersToday * 145 + totalTransactionsMonth * 0.8 + 142000);
  }, [activeUsersToday, totalTransactionsMonth]);

  // Plan Distribution Breakdown
  const planDistribution = useMemo(() => {
    return subscriptionPlans.map(plan => {
      const tenantList = tenants.filter(t => t.planId === plan.id || t.planName === plan.name);
      const count = tenantList.length;
      const pct = totalTenants ? Math.round((count / totalTenants) * 100) : 0;
      const planRevenue = count * plan.priceMonthly;
      return {
        ...plan,
        count,
        pct,
        revenue: planRevenue
      };
    });
  }, [tenants, subscriptionPlans, totalTenants]);

  // Filtered & Sorted Tenants Table
  const filteredTenants = useMemo(() => {
    return tenants.filter(t => {
      const matchSearch = !tableSearch || 
        t.name.toLowerCase().includes(tableSearch.toLowerCase()) ||
        t.subdomain.toLowerCase().includes(tableSearch.toLowerCase()) ||
        t.ownerName.toLowerCase().includes(tableSearch.toLowerCase()) ||
        t.ownerEmail.toLowerCase().includes(tableSearch.toLowerCase());

      const matchStatus = tableStatusFilter === 'all' || t.status === tableStatusFilter;
      const matchPlan = tablePlanFilter === 'all' || t.planId === tablePlanFilter || t.planName === tablePlanFilter;

      return matchSearch && matchStatus && matchPlan;
    }).sort((a, b) => {
      const getRevenue = (t: TenantCompany) => {
        const p = subscriptionPlans.find(plan => plan.id === t.planId || plan.name === t.planName);
        return p ? p.priceMonthly : 0;
      };

      let valA: any = a.name;
      let valB: any = b.name;

      if (sortBy === 'revenue') {
        valA = getRevenue(a);
        valB = getRevenue(b);
      } else if (sortBy === 'users') {
        valA = a.activeUsersCount || 0;
        valB = b.activeUsersCount || 0;
      } else if (sortBy === 'storage') {
        valA = a.storageUsedGb || 0;
        valB = b.storageUsedGb || 0;
      }

      if (sortOrder === 'asc') {
        return valA > valB ? 1 : -1;
      } else {
        return valA < valB ? 1 : -1;
      }
    });
  }, [tenants, tableSearch, tableStatusFilter, tablePlanFilter, sortBy, sortOrder, subscriptionPlans]);

  // Pagination Slice
  const totalPages = Math.ceil(filteredTenants.length / rowsPerPage) || 1;
  const paginatedTenants = useMemo(() => {
    const startIdx = (currentPage - 1) * rowsPerPage;
    return filteredTenants.slice(startIdx, startIdx + rowsPerPage);
  }, [filteredTenants, currentPage, rowsPerPage]);

  return (
    <div className="space-y-6 w-full font-sans text-neutral-900 pb-16">
      
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-6 right-6 z-50 px-5 py-3 rounded-2xl bg-neutral-900 text-white shadow-2xl flex items-center gap-3 border border-neutral-800 text-xs font-semibold"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HEADER BAR & GLOBAL CONTROLS */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 sm:p-8 rounded-3xl border border-neutral-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 bg-purple-100 text-purple-900 rounded-lg text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1">
              <Activity className="w-3 h-3 text-purple-700" />
              Operational Intelligence
            </span>
            <span className="text-xs text-neutral-400 font-medium">• {lastRefreshed}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight mt-1">
            Platform Operational & Performance Analytics
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 font-medium mt-1">
            Pemantauan performa multi-tenant real-time, statistik MRR, kesehatan infrastruktur, dan telemetri API.
          </p>
        </div>

        {/* Global Toolbar Controls */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          
          {/* Time Filter Tabs */}
          <div className="bg-neutral-100 p-1 rounded-2xl flex items-center gap-1 border border-neutral-200/60 text-xs font-bold">
            <button
              onClick={() => setDateRange('today')}
              className={`px-3 py-1.5 rounded-xl transition ${dateRange === 'today' ? 'bg-white text-purple-950 shadow-xs' : 'text-neutral-600 hover:text-neutral-900'}`}
            >
              Today
            </button>
            <button
              onClick={() => setDateRange('7d')}
              className={`px-3 py-1.5 rounded-xl transition ${dateRange === '7d' ? 'bg-white text-purple-950 shadow-xs' : 'text-neutral-600 hover:text-neutral-900'}`}
            >
              7 Days
            </button>
            <button
              onClick={() => setDateRange('30d')}
              className={`px-3 py-1.5 rounded-xl transition ${dateRange === '30d' ? 'bg-white text-purple-950 shadow-xs' : 'text-neutral-600 hover:text-neutral-900'}`}
            >
              30 Days
            </button>
            <button
              onClick={() => setDateRange('month')}
              className={`px-3 py-1.5 rounded-xl transition ${dateRange === 'month' ? 'bg-white text-purple-950 shadow-xs' : 'text-neutral-600 hover:text-neutral-900'}`}
            >
              Bulan Ini
            </button>
          </div>

          {/* Manual Refresh Button */}
          <button
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            className="p-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-2xl transition border border-neutral-200 flex items-center gap-1.5 text-xs font-bold"
            title="Sinkronkan Data Telemetri"
          >
            <RefreshCw className={`w-4 h-4 text-purple-700 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          {/* Export Report */}
          <button
            onClick={handleExportData}
            className="px-4 py-2.5 bg-purple-950 hover:bg-black text-white rounded-2xl text-xs font-bold flex items-center gap-2 shadow-xs transition"
          >
            <Download className="w-4 h-4 text-purple-300" />
            <span>Ekspor Laporan (JSON)</span>
          </button>

        </div>
      </div>

      {/* SECTION 1: TOP EXECUTIVE OPERATIONAL KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 sm:gap-6 w-full">
        
        {/* KPI 1: Monthly Recurring Revenue (MRR) */}
        <div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs hover:border-purple-300 transition space-y-3">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-400">MRR (Monthly Revenue)</span>
            <div className="w-9 h-9 rounded-2xl bg-purple-100 text-purple-900 flex items-center justify-center shrink-0">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-neutral-900 tracking-tight">
              Rp {(totalMRR / 1000000).toFixed(1)}Jt
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-xs">
              <span className="flex items-center font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md text-[11px]">
                <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
                +18.4%
              </span>
              <span className="text-neutral-400 text-[11px]">vs bln lalu</span>
            </div>
          </div>
          <div className="text-[11px] text-neutral-500 font-medium pt-2 border-t border-neutral-100">
            ARR: <span className="font-bold text-neutral-900">Rp {((totalARR) / 1000000).toFixed(0)}Jt /thn</span>
          </div>
        </div>

        {/* KPI 2: Total & Active Tenants */}
        <div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs hover:border-purple-300 transition space-y-3">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-400">Total Tenant Perusahaan</span>
            <div className="w-9 h-9 rounded-2xl bg-blue-100 text-blue-900 flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-neutral-900 tracking-tight">
              {totalTenants} Perusahaan
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-xs">
              <span className="flex items-center font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md text-[11px]">
                <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
                +{trialTenants + 2} Baru
              </span>
              <span className="text-neutral-400 text-[11px]">({activeTenantPercent}% Aktif)</span>
            </div>
          </div>
          <div className="text-[11px] text-neutral-500 font-medium pt-2 border-t border-neutral-100 flex items-center justify-between">
            <span>Trial: <strong className="text-amber-600">{trialTenants}</strong></span>
            <span>Suspended: <strong className="text-red-600">{suspendedTenants}</strong></span>
          </div>
        </div>

        {/* KPI 3: Active Users Today */}
        <div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs hover:border-purple-300 transition space-y-3">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-400">Kasir & User Aktif Hari Ini</span>
            <div className="w-9 h-9 rounded-2xl bg-emerald-100 text-emerald-900 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-neutral-900 tracking-tight">
              {activeUsersToday.toLocaleString('id-ID')} Users
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-xs">
              <span className="flex items-center font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md text-[11px]">
                <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
                +12.1%
              </span>
              <span className="text-neutral-400 text-[11px]">Concurrency High</span>
            </div>
          </div>
          <div className="text-[11px] text-neutral-500 font-medium pt-2 border-t border-neutral-100">
            Avg per Tenant: <span className="font-bold text-neutral-900">{(activeUsersToday / (totalTenants || 1)).toFixed(1)} Kasir</span>
          </div>
        </div>

        {/* KPI 4: Daily API Requests */}
        <div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs hover:border-purple-300 transition space-y-3">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-400">API Requests (24 Jam)</span>
            <div className="w-9 h-9 rounded-2xl bg-amber-100 text-amber-900 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-neutral-900 tracking-tight">
              {(apiRequestsToday / 1000).toFixed(1)}K Req
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-xs">
              <span className="flex items-center font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md text-[11px]">
                <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
                +8.2%
              </span>
              <span className="text-neutral-400 text-[11px]">Peak: 420 req/s</span>
            </div>
          </div>
          <div className="text-[11px] text-neutral-500 font-medium pt-2 border-t border-neutral-100">
            Error Rate: <span className="font-bold text-emerald-600">0.02% (Normal)</span>
          </div>
        </div>

        {/* KPI 5: Storage & Cloud Infrastructure */}
        <div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs hover:border-purple-300 transition space-y-3">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-400">Datastore S3 Capacity</span>
            <div className="w-9 h-9 rounded-2xl bg-indigo-100 text-indigo-900 flex items-center justify-center shrink-0">
              <HardDrive className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-neutral-900 tracking-tight">
              {totalStorageGb.toFixed(1)} GB
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-xs">
              <span className="font-bold text-indigo-900 bg-indigo-50 px-2 py-0.5 rounded-md text-[11px]">
                Quotas: 1,000 GB
              </span>
            </div>
          </div>
          <div className="w-full bg-neutral-100 h-2 rounded-full overflow-hidden mt-2">
            <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${(totalStorageGb / 1000) * 100}%` }}></div>
          </div>
        </div>

      </div>

      {/* SECTION 2: CHARTS & OPERATIONAL ANALYTICS VISUALIZERS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">
        
        {/* CHART 1: TENANT & REVENUE GROWTH TREND (Span 8) */}
        <div className="lg:col-span-8 bg-white p-6 sm:p-8 rounded-3xl border border-neutral-200/80 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 pb-4">
            <div>
              <h3 className="text-base font-extrabold text-neutral-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-purple-700" />
                <span>Pertumbuhan Tenant & Trend Proyeksi MRR Platform</span>
              </h3>
              <p className="text-xs text-neutral-500 font-medium mt-0.5">
                Statistik akumulasi pendapatan berulang bulanan (MRR) dan jumlah tenant terdaftar.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-bold">
              <span className="flex items-center gap-1.5 text-purple-900">
                <span className="w-3 h-3 rounded-md bg-purple-950 inline-block"></span>
                <span>MRR (Rp Juta)</span>
              </span>
              <span className="flex items-center gap-1.5 text-blue-600">
                <span className="w-3 h-3 rounded-md bg-blue-500 inline-block"></span>
                <span>Tenants (Unit)</span>
              </span>
            </div>
          </div>

          {/* Visual Bar/Area Chart Simulation */}
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-6 gap-3 items-end h-56 pt-6 pb-2 px-2 bg-neutral-50/70 rounded-2xl border border-neutral-100">
              
              {[
                { month: 'Feb 26', mrr: 12.5, tenants: 4, height: 35 },
                { month: 'Mar 26', mrr: 16.8, tenants: 5, height: 48 },
                { month: 'Apr 26', mrr: 21.0, tenants: 6, height: 62 },
                { month: 'Mei 26', mrr: 26.5, tenants: 7, height: 74 },
                { month: 'Jun 26', mrr: 31.2, tenants: 8, height: 86 },
                { month: 'Jul 26 (Now)', mrr: (totalMRR / 1000000) || 38.5, tenants: totalTenants || 9, height: 100 }
              ].map((item, idx) => (
                <div key={idx} className="flex flex-col items-center gap-2 h-full justify-end group cursor-pointer relative">
                  
                  {/* Tooltip on Hover */}
                  <div className="opacity-0 group-hover:opacity-100 transition absolute -top-12 bg-neutral-900 text-white text-[10px] font-bold py-1 px-2.5 rounded-xl pointer-events-none whitespace-nowrap shadow-lg z-10">
                    MRR: Rp {item.mrr.toFixed(1)}M | {item.tenants} Tenants
                  </div>

                  {/* Dual Bars */}
                  <div className="w-full flex items-end justify-center gap-1.5 h-full">
                    <div 
                      className="w-1/2 bg-purple-950 rounded-t-xl transition-all duration-500 group-hover:bg-black shadow-xs"
                      style={{ height: `${item.height}%` }}
                    ></div>
                    <div 
                      className="w-1/3 bg-blue-500 rounded-t-xl transition-all duration-500 group-hover:bg-blue-600"
                      style={{ height: `${Math.min(100, item.height * 0.85)}%` }}
                    ></div>
                  </div>

                  <span className="text-[10px] font-bold text-neutral-500 mt-1">{item.month}</span>
                </div>
              ))}

            </div>

            {/* Summary Row */}
            <div className="grid grid-cols-3 gap-4 text-center pt-2">
              <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-100">
                <span className="text-[10px] text-neutral-400 font-bold uppercase block">Rata-rata ARPU</span>
                <span className="text-sm font-black text-neutral-900">
                  Rp {totalTenants ? (totalMRR / totalTenants).toLocaleString('id-ID', { maximumFractionDigits: 0 }) : 0} /Tenant
                </span>
              </div>
              <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-100">
                <span className="text-[10px] text-neutral-400 font-bold uppercase block">Monthly Churn Rate</span>
                <span className="text-sm font-black text-emerald-600">0.00% (Healthy)</span>
              </div>
              <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-100">
                <span className="text-[10px] text-neutral-400 font-bold uppercase block">Proyeksi LTV (Life Time Value)</span>
                <span className="text-sm font-black text-purple-900">Rp 28.500.000</span>
              </div>
            </div>
          </div>
        </div>

        {/* CHART 2: PLAN DISTRIBUTION & REVENUE BREAKDOWN (Span 4) */}
        <div className="lg:col-span-4 bg-white p-6 sm:p-8 rounded-3xl border border-neutral-200/80 shadow-xs space-y-6">
          <div className="border-b border-neutral-100 pb-4">
            <h3 className="text-base font-extrabold text-neutral-900 flex items-center gap-2">
              <PieChart className="w-4 h-4 text-purple-700" />
              <span>Distribusi Paket Tier & Kontribusi Revenue</span>
            </h3>
            <p className="text-xs text-neutral-500 font-medium mt-0.5">
              Proporsi tenant terdaftar berdasarkan tier langganan.
            </p>
          </div>

          <div className="space-y-4">
            {planDistribution.map((p, idx) => (
              <div key={p.id} className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200/60 space-y-2">
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <div className="flex items-center gap-2">
                    <span className={`w-3 h-3 rounded-full ${
                      idx === 0 ? 'bg-purple-600' : idx === 1 ? 'bg-indigo-600' : 'bg-emerald-600'
                    }`}></span>
                    <span className="text-neutral-900">{p.name}</span>
                  </div>
                  <span className="text-purple-900 font-mono">{p.count} Tenant ({p.pct}%)</span>
                </div>

                <div className="w-full bg-neutral-200 h-2 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-500 ${
                      idx === 0 ? 'bg-purple-600' : idx === 1 ? 'bg-indigo-600' : 'bg-emerald-600'
                    }`} 
                    style={{ width: `${p.pct}%` }}
                  ></div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-neutral-500 font-medium">
                  <span>Harga: Rp {p.priceMonthly.toLocaleString('id-ID')}/bln</span>
                  <span className="font-bold text-neutral-900">Total: Rp {p.revenue.toLocaleString('id-ID')}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 bg-purple-50 border border-purple-200 rounded-2xl text-xs space-y-1 text-purple-950">
            <p className="font-bold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-700" />
              <span>Analisis Tier Tertinggi:</span>
            </p>
            <p className="text-purple-800 text-[11px] font-medium leading-relaxed">
              Tier Enterprise mendominasi 75%+ total pendapatan MRR platform. Pertimbangkan promosi upgrade otomatis untuk tenant Starter.
            </p>
          </div>
        </div>

      </div>

      {/* SECTION 3: REAL-TIME SYSTEM TELEMETRY & SERVER HEALTH MONITORING */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-neutral-200/80 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 pb-4">
          <div>
            <h3 className="text-lg font-black text-neutral-900 flex items-center gap-2">
              <Server className="w-5 h-5 text-purple-700" />
              <span>Telemetri & Pemantauan Performa Server Real-Time</span>
            </h3>
            <p className="text-xs text-neutral-500 font-medium mt-0.5">
              Indikator latency API, beban CPU, pemakaian RAM, status job queue, dan log ketersediaan layanan Cloud.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-emerald-50 text-emerald-800 border border-emerald-200 px-3.5 py-1.5 rounded-2xl text-xs font-bold">
            <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping"></span>
            <span>Semua Subsystem Berjalan Normal (100% Operational)</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 text-xs font-medium">
          
          {/* Subsystem 1: Database Engine */}
          <div className="p-5 bg-neutral-50 rounded-2xl border border-neutral-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-neutral-900 text-sm flex items-center gap-2">
                <Database className="w-4 h-4 text-purple-600" />
                <span>PostgreSQL Cluster</span>
              </span>
              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md font-bold text-[10px]">HEALTHY</span>
            </div>
            <div className="space-y-1.5 text-neutral-600">
              <div className="flex justify-between">
                <span>Avg Query Latency:</span>
                <strong className="text-neutral-900 font-mono">4.1 ms</strong>
              </div>
              <div className="flex justify-between">
                <span>Active Pool Connections:</span>
                <strong className="text-neutral-900 font-mono">42 / 100</strong>
              </div>
              <div className="flex justify-between">
                <span>Transaction Throughput:</span>
                <strong className="text-purple-700 font-mono">1,240 tps</strong>
              </div>
            </div>
          </div>

          {/* Subsystem 2: Node.js API Gateway */}
          <div className="p-5 bg-neutral-50 rounded-2xl border border-neutral-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-neutral-900 text-sm flex items-center gap-2">
                <Cpu className="w-4 h-4 text-blue-600" />
                <span>API Gateway (Express)</span>
              </span>
              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md font-bold text-[10px]">HEALTHY</span>
            </div>
            <div className="space-y-1.5 text-neutral-600">
              <div className="flex justify-between">
                <span>Cluster CPU Load:</span>
                <strong className="text-neutral-900 font-mono">24.5%</strong>
              </div>
              <div className="flex justify-between">
                <span>Memory Allocation:</span>
                <strong className="text-neutral-900 font-mono">4.2 GB / 16 GB</strong>
              </div>
              <div className="flex justify-between">
                <span>Response Time (P95):</span>
                <strong className="text-purple-700 font-mono">18.2 ms</strong>
              </div>
            </div>
          </div>

          {/* Subsystem 3: Background Worker & Queues */}
          <div className="p-5 bg-neutral-50 rounded-2xl border border-neutral-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-neutral-900 text-sm flex items-center gap-2">
                <Radio className="w-4 h-4 text-amber-500" />
                <span>Redis Worker Queues</span>
              </span>
              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md font-bold text-[10px]">HEALTHY</span>
            </div>
            <div className="space-y-1.5 text-neutral-600">
              <div className="flex justify-between">
                <span>Completed Jobs Today:</span>
                <strong className="text-neutral-900 font-mono">18,420</strong>
              </div>
              <div className="flex justify-between">
                <span>Pending Jobs in Queue:</span>
                <strong className="text-neutral-900 font-mono">3</strong>
              </div>
              <div className="flex justify-between">
                <span>Failed Job Retries:</span>
                <strong className="text-emerald-600 font-mono">0</strong>
              </div>
            </div>
          </div>

          {/* Subsystem 4: AI & Gemini Engine */}
          <div className="p-5 bg-neutral-50 rounded-2xl border border-neutral-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-neutral-900 text-sm flex items-center gap-2">
                <Zap className="w-4 h-4 text-purple-700" />
                <span>Gemini Voice AI Engine</span>
              </span>
              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md font-bold text-[10px]">ACTIVE</span>
            </div>
            <div className="space-y-1.5 text-neutral-600">
              <div className="flex justify-between">
                <span>Model Active:</span>
                <strong className="text-purple-900 font-mono">Gemini 2.5 Flash</strong>
              </div>
              <div className="flex justify-between">
                <span>Voice STT Inference:</span>
                <strong className="text-neutral-900 font-mono">340 ms</strong>
              </div>
              <div className="flex justify-between">
                <span>Tokens Consumed Today:</span>
                <strong className="text-purple-700 font-mono">485,200</strong>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* SECTION 4: TOP TENANTS TABLE WITH SEARCH, FILTER, SORT, & PAGINATION */}
      <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-xs overflow-hidden space-y-4 p-6 sm:p-8">
        
        {/* Table Header & Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-neutral-100 pb-4">
          <div>
            <h3 className="text-lg font-black text-neutral-900 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-purple-700" />
              <span>Daftar Perusahaan Tenant & Metrik Konsumsi Platform</span>
            </h3>
            <p className="text-xs text-neutral-500 font-medium mt-0.5">
              Rincian performa tenant, penggunaan pengguna aktif, kuota penyimpanan, dan kontribusi pendapatan.
            </p>
          </div>

          {/* Table Filters */}
          <div className="flex flex-wrap items-center gap-3">
            
            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-neutral-400" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => {
                  setTableSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari perusahaan, subdomain, owner..."
                className="w-full pl-9 pr-3 py-1.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-purple-600 focus:bg-white"
              />
            </div>

            {/* Status Filter */}
            <select
              value={tableStatusFilter}
              onChange={(e) => {
                setTableStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-neutral-50 border border-neutral-200 text-xs font-semibold rounded-xl px-3 py-1.5 text-neutral-700 focus:ring-2 focus:ring-purple-600"
            >
              <option value="all">Semua Status</option>
              <option value="active">Active</option>
              <option value="trial">Trial</option>
              <option value="suspended">Suspended</option>
            </select>

            {/* Plan Filter */}
            <select
              value={tablePlanFilter}
              onChange={(e) => {
                setTablePlanFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-neutral-50 border border-neutral-200 text-xs font-semibold rounded-xl px-3 py-1.5 text-neutral-700 focus:ring-2 focus:ring-purple-600"
            >
              <option value="all">Semua Paket Tier</option>
              {subscriptionPlans.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>

            {/* Sort Order */}
            <select
              value={sortBy}
              onChange={(e: any) => setSortBy(e.target.value)}
              className="bg-neutral-50 border border-neutral-200 text-xs font-semibold rounded-xl px-3 py-1.5 text-neutral-700 focus:ring-2 focus:ring-purple-600"
            >
              <option value="revenue">Urutkan: Revenue Terbesar</option>
              <option value="users">Urutkan: User Aktif</option>
              <option value="storage">Urutkan: Storage Terbesar</option>
              <option value="name">Urutkan: Abjad Perusahaan</option>
            </select>

          </div>
        </div>

        {/* Responsive Table */}
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left text-xs border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 uppercase tracking-wider font-extrabold">
                <th className="py-3.5 px-4">Perusahaan & Subdomain</th>
                <th className="py-3.5 px-4">Paket Tier</th>
                <th className="py-3.5 px-4 text-center">User Aktif</th>
                <th className="py-3.5 px-4 text-center">Storage GB</th>
                <th className="py-3.5 px-4 text-center">Estimasi API Req/hr</th>
                <th className="py-3.5 px-4 text-right">Revenue MRR</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-right">Aksi Super Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-medium">
              {paginatedTenants.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-neutral-400 font-medium">
                    Tidak ditemukan data tenant yang sesuai dengan kriteria pencarian.
                  </td>
                </tr>
              ) : (
                paginatedTenants.map((t) => {
                  const plan = subscriptionPlans.find(p => p.id === t.planId || p.name === t.planName);
                  const price = plan ? plan.priceMonthly : 0;
                  const estimatedApiReq = (t.activeUsersCount || 1) * 125 + (t.monthlyTransactions || 0) * 0.5 + 1200;

                  return (
                    <tr key={t.id} className="hover:bg-purple-50/20 transition">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {t.logoUrl ? (
                            <img src={t.logoUrl} alt={t.name} className="w-9 h-9 rounded-xl object-cover border border-neutral-200 shrink-0" />
                          ) : (
                            <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-black shrink-0">
                              {t.name.charAt(0)}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-neutral-900 text-sm">{t.name}</p>
                            <p className="text-[11px] font-mono text-purple-700 font-bold">{t.subdomain}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 bg-purple-50 text-purple-900 border border-purple-200 rounded-lg text-[11px] font-bold">
                          {t.planName}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <span className="font-bold text-neutral-900">{t.activeUsersCount} User</span>
                      </td>

                      <td className="py-3.5 px-4 text-center font-mono">
                        {t.storageUsedGb} GB
                      </td>

                      <td className="py-3.5 px-4 text-center font-mono text-purple-900 font-bold">
                        {Math.round(estimatedApiReq).toLocaleString('id-ID')}
                      </td>

                      <td className="py-3.5 px-4 text-right font-black text-neutral-900">
                        Rp {price.toLocaleString('id-ID')}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          t.status === 'active' ? 'bg-emerald-100 text-emerald-800' :
                          t.status === 'suspended' ? 'bg-red-100 text-red-800' :
                          'bg-amber-100 text-amber-800'
                        }`}>
                          {t.status.toUpperCase()}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setSelectedTenant(t)}
                            className="px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-xl text-[11px] font-bold transition flex items-center gap-1"
                            title="Lihat Detail Telemetri Tenant"
                          >
                            <FileText className="w-3.5 h-3.5 text-purple-700" />
                            <span>Detail</span>
                          </button>

                          <button
                            onClick={() => {
                              impersonateTenantOwner(t.id);
                              showToast(`Sesi impersonasi aktif sebagai owner ${t.ownerName}`);
                            }}
                            className="px-3 py-1.5 bg-purple-950 hover:bg-black text-white rounded-xl text-[11px] font-bold transition flex items-center gap-1 shadow-xs"
                            title="Impersonate Owner"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Impersonate</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-neutral-100 text-xs font-medium">
          <div className="flex items-center gap-2">
            <span className="text-neutral-500">Tampilkan per halaman:</span>
            <select
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-neutral-50 border border-neutral-200 rounded-xl px-2.5 py-1 text-neutral-900 font-bold"
            >
              <option value={10}>10 Baris</option>
              <option value={25}>25 Baris</option>
              <option value={50}>50 Baris</option>
            </select>
            <span className="text-neutral-400">
              Showing {Math.min((currentPage - 1) * rowsPerPage + 1, filteredTenants.length)} - {Math.min(currentPage * rowsPerPage, filteredTenants.length)} of {filteredTenants.length} tenants
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              className="px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 disabled:opacity-40 text-neutral-800 rounded-xl text-xs font-bold transition flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <span className="px-3 py-1.5 bg-purple-50 text-purple-900 border border-purple-200 rounded-xl font-bold">
              Hal {currentPage} / {totalPages}
            </span>

            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              className="px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 disabled:opacity-40 text-neutral-800 rounded-xl text-xs font-bold transition flex items-center gap-1"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>

      {/* SECTION 5: RECENT PLATFORM ACTIVITY STREAM & AUDIT LOGS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">
        
        {/* Activity Stream Left */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-neutral-200/80 shadow-xs space-y-4">
          <div className="border-b border-neutral-100 pb-4">
            <h3 className="text-base font-extrabold text-neutral-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-purple-700" />
              <span>Aktivitas Platform Terbaru (Audit Stream)</span>
            </h3>
            <p className="text-xs text-neutral-500 font-medium">Log aktivitas pendaftaran tenant, perubahan hak akses, dan eksekusi tindakan admin.</p>
          </div>

          <div className="space-y-3">
            {superAdminAuditLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="p-3.5 bg-neutral-50 rounded-2xl border border-neutral-100 flex items-start gap-3 text-xs">
                <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-900 flex items-center justify-center font-bold shrink-0 mt-0.5">
                  <ShieldCheck className="w-4 h-4 text-purple-700" />
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-neutral-900">{log.action}</span>
                    <span className="text-[10px] text-neutral-400 font-mono">{new Date(log.timestamp).toLocaleTimeString('id-ID')}</span>
                  </div>
                  <p className="text-neutral-600 text-[11px]">{log.details}</p>
                  <p className="text-[10px] text-purple-700 font-bold">Oleh: {log.performedBy}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Support Tickets Overview Right */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-neutral-200/80 shadow-xs space-y-4">
          <div className="border-b border-neutral-100 pb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-neutral-900 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-purple-700" />
                <span>Status Tiket Support Tenant Platform</span>
              </h3>
              <p className="text-xs text-neutral-500 font-medium">Tiket bantuan teknis yang membutuhkan perhatian tim Super Admin.</p>
            </div>
            <span className="px-2.5 py-1 bg-amber-100 text-amber-900 rounded-lg text-[11px] font-bold">
              {supportTickets.filter(st => st.status === 'open' || st.status === 'in_progress').length} Tiket Open
            </span>
          </div>

          <div className="space-y-3">
            {supportTickets.slice(0, 4).map((t) => (
              <div key={t.id} className="p-3.5 bg-neutral-50 rounded-2xl border border-neutral-100 flex items-center justify-between text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-purple-800 font-mono">#{t.ticketNumber}</span>
                    <span className="font-bold text-neutral-900">{t.subject}</span>
                  </div>
                  <p className="text-[11px] text-neutral-500 mt-0.5">Tenant: {t.tenantName} • Priority: <strong className="uppercase">{t.priority}</strong></p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                  t.status === 'open' ? 'bg-amber-100 text-amber-800' :
                  t.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                  'bg-emerald-100 text-emerald-800'
                }`}>
                  {t.status.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* TENANT TELEMETRY DETAILS MODAL */}
      <AnimatePresence>
        {selectedTenant && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 sm:p-8 max-w-xl w-full border border-neutral-200 shadow-2xl space-y-6"
            >
              <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
                <div>
                  <h3 className="text-lg font-extrabold text-neutral-900">Rincian Telemetri Tenant</h3>
                  <p className="text-xs text-neutral-500 font-mono">{selectedTenant.subdomain}</p>
                </div>
                <button
                  onClick={() => setSelectedTenant(null)}
                  className="p-2 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 rounded-xl"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4 text-xs">
                <div className="p-4 bg-purple-50/50 rounded-2xl border border-purple-100 flex items-center gap-4">
                  {selectedTenant.logoUrl ? (
                    <img src={selectedTenant.logoUrl} alt="" className="w-12 h-12 rounded-xl object-cover border" />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-purple-950 text-white flex items-center justify-center font-bold text-lg">
                      {selectedTenant.name.charAt(0)}
                    </div>
                  )}
                  <div>
                    <h4 className="font-extrabold text-sm text-neutral-900">{selectedTenant.name}</h4>
                    <p className="text-neutral-600">Owner: {selectedTenant.ownerName} ({selectedTenant.ownerEmail})</p>
                    <p className="text-purple-800 font-bold mt-0.5">Paket Tier: {selectedTenant.planName}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200">
                    <span className="text-[10px] font-bold text-neutral-400 uppercase">Brand Terdaftar</span>
                    <p className="text-base font-black text-neutral-900 mt-0.5">{selectedTenant.brandCount} Brand</p>
                  </div>
                  <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200">
                    <span className="text-[10px] font-bold text-neutral-400 uppercase">Total Cabang</span>
                    <p className="text-base font-black text-neutral-900 mt-0.5">{selectedTenant.branchCount} Cabang</p>
                  </div>
                  <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200">
                    <span className="text-[10px] font-bold text-neutral-400 uppercase">Storage Terpakai</span>
                    <p className="text-base font-black text-neutral-900 mt-0.5">{selectedTenant.storageUsedGb} GB</p>
                  </div>
                  <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200">
                    <span className="text-[10px] font-bold text-neutral-400 uppercase">Transaksi Bulanan</span>
                    <p className="text-base font-black text-neutral-900 mt-0.5">{selectedTenant.monthlyTransactions.toLocaleString('id-ID')} Trx</p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-neutral-100 flex items-center justify-end gap-3">
                <button
                  onClick={() => setSelectedTenant(null)}
                  className="px-4 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-xl text-xs font-bold transition"
                >
                  Tutup Window
                </button>
                <button
                  onClick={() => {
                    const tid = selectedTenant.id;
                    setSelectedTenant(null);
                    impersonateTenantOwner(tid);
                    showToast(`Sesi impersonasi aktif ke ${selectedTenant.name}`);
                  }}
                  className="px-5 py-2.5 bg-purple-950 hover:bg-black text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
                >
                  <Eye className="w-4 h-4" />
                  <span>Impersonate Owner</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { useStateContext } from '../context/StateContext';
import { 
  ArrowLeft, Calendar, DollarSign, Package, Users, BarChart2, 
  Clock, TrendingUp, AlertTriangle, FileText, Download, UserCheck, 
  ShoppingBag, HelpCircle, Truck, RefreshCw, Eye, CheckCircle2,
  Receipt, ClipboardList
} from 'lucide-react';
import { Order, Expense, Attendance, Shift, PayrollSlip, Ingredient, Product } from '../types';
import { calculatePayroll } from '../lib/payrollCalculator';
import { calculateProductHPP } from '../utils/costing';

interface BranchDetailViewProps {
  branchId: string;
  onClose: () => void;
}

export default function BranchDetailView({ branchId, onClose }: BranchDetailViewProps) {
  const { 
    branches, orders, ingredients, prepRecipes, attendance, shifts, users, 
    payrollSlips, expenses, products, transfers, getReceiptSettingsForBranch, salaryRules,
    workingDate
  } = useStateContext();

  const [activeSubSection, setActiveSubSection] = useState<'financial' | 'inventory' | 'attendance' | 'transactions'>('financial');
  const [selectedOrderForReceipt, setSelectedOrderForReceipt] = useState<Order | null>(null);

  // Core Branch Entity
  const branch = branches.find(b => b.id === branchId);
  if (!branch) {
    return (
      <div className="bg-white p-8 rounded-3xl border border-gray-100 text-center">
        <p className="text-gray-500 font-semibold">Cabang tidak ditemukan.</p>
        <button onClick={onClose} className="mt-4 px-4 py-2 bg-black text-white rounded-xl text-xs font-bold">
          Kembali
        </button>
      </div>
    );
  }

  const activeReceipt = getReceiptSettingsForBranch(branchId);

  // Filtered lists for this branch
  const branchOrders = orders.filter(o => o.branchId === branchId);
  const branchExpenses = expenses.filter(e => e.branchId === branchId);
  
  // Find employees allocated to this branch
  const branchEmployees = users.filter(u => u.branchId === branchId);
  const employeeIds = branchEmployees.map(u => u.id);

  // Filter payroll slips and attendance for this branch's employees
  const branchPayrollSlips = payrollSlips.filter(s => employeeIds.includes(s.userId));
  const branchAttendance = attendance.filter(a => a.branchId === branchId);
  const branchShifts = shifts.filter(s => s.branchId === branchId);

  // Date filters
  const todayDateStr = workingDate;
  const startOfWeek = new Date(workingDate);
  startOfWeek.setDate(startOfWeek.getDate() - 7);
  const startOfWeekStr = startOfWeek.toISOString().slice(0, 10);
  const currentMonthStr = workingDate.slice(0, 7); // YYYY-MM

  // 1. Sales metrics (daily, weekly, monthly)
  const todayOrders = branchOrders.filter(o => o.timestamp.startsWith(todayDateStr));
  const dailySales = todayOrders.reduce((acc, o) => acc + o.total, 0);

  const weeklyOrders = branchOrders.filter(o => o.timestamp.slice(0, 10) >= startOfWeekStr);
  const weeklySales = weeklyOrders.reduce((acc, o) => acc + o.total, 0);

  const monthlyOrders = branchOrders.filter(o => o.timestamp.startsWith(currentMonthStr));
  const monthlySales = monthlyOrders.reduce((acc, o) => acc + o.total, 0);

  // 2. Expense summaries (including employee salaries)
  // Calculate total salary expenses marked as paid
  const branchSalaryExpenseAmount = branchPayrollSlips
    .filter(s => s.status === 'paid' && s.month === currentMonthStr)
    .reduce((acc, s) => acc + s.totalSalary, 0);

  const approvedBranchExpenses = branchExpenses
    .filter(e => e.status === 'approved' && e.date.startsWith(currentMonthStr))
    .reduce((acc, e) => acc + e.amount, 0);

  const totalMonthlyExpenses = approvedBranchExpenses + branchSalaryExpenseAmount;

  // 3. Gross & Net Profit
  const calculateOrderCOGS = (order: Order) => {
    return order.items.reduce((acc, item) => {
      const p = products.find(prod => prod.id === item.productId);
      const hpp = p ? calculateProductHPP(p, ingredients, prepRecipes) : 0;
      return acc + (hpp * item.qty);
    }, 0);
  };

  const monthlyCOGS = monthlyOrders.reduce((acc, o) => acc + calculateOrderCOGS(o), 0);
  const monthlyGrossProfit = monthlySales - monthlyCOGS;
  const monthlyNetProfit = monthlyGrossProfit - totalMonthlyExpenses;

  // 4. Best-selling products of this branch
  const productSalesMap: { [pId: string]: { name: string; category: string; qty: number; total: number } } = {};
  branchOrders.forEach(o => {
    o.items.forEach(item => {
      if (!productSalesMap[item.productId]) {
        const prod = products.find(p => p.id === item.productId);
        productSalesMap[item.productId] = { 
          name: item.productName, 
          category: prod?.category || 'Umum', 
          qty: 0, 
          total: 0 
        };
      }
      productSalesMap[item.productId].qty += item.qty;
      productSalesMap[item.productId].total += (item.price * item.qty);
    });
  });
  const bestSellers = Object.values(productSalesMap).sort((a, b) => b.qty - a.qty).slice(0, 5);

  // 5. Daily Stock distribution from warehouse
  const dailyWarehouseTransfers = transfers.filter(t => 
    t.toBranchId === branchId && 
    t.status === 'completed' && 
    t.timestamp.startsWith(todayDateStr)
  );

  // 6. Employee working hours and late count
  const employeeStats = branchEmployees.map(emp => {
    const empRule = salaryRules?.find(r => r.userId === emp.id) || {
      id: `rule-${emp.id}`,
      userId: emp.id,
      type: emp.salaryType || (emp.role === 'manager' ? 'monthly' : emp.role === 'warehouse' ? 'daily' : 'hourly'),
      baseRate: emp.baseSalary || (emp.role === 'manager' ? 4500000 : emp.role === 'warehouse' ? 150000 : 15000),
      overtimeRate: 15000,
      lateDeductionRate: 10000,
      bonus: 0,
      status: 'active'
    };
    const empSlips = branchPayrollSlips.find(s => s.userId === emp.id && s.month === currentMonthStr);
    const calc = calculatePayroll(empRule, branchShifts, currentMonthStr);

    return {
      id: emp.id,
      name: emp.name,
      role: emp.role,
      status: emp.status,
      workingDays: calc.workingDays,
      workingHours: calc.workingHours,
      overtimeHours: calc.overtimeHours,
      lateCount: calc.lateCount,
      salary: empSlips?.totalSalary || calc.estimatedFinalSalary,
      slipStatus: empSlips?.status || 'none'
    };
  });

  // Export handlers
  const handleExportCSV = (reportType: string) => {
    let headers: string[] = [];
    let rows: string[][] = [];
    let filename = `laporan_${reportType}_${branch.name.toLowerCase().replace(/\s+/g, '_')}.csv`;

    if (reportType === 'sales') {
      headers = ['Nota', 'Waktu', 'Kasir', 'Metode', 'Subtotal', 'Diskon', 'Total'];
      rows = branchOrders.map(o => [
        o.orderNo,
        o.timestamp,
        o.cashierName,
        o.paymentMethod,
        o.subtotal.toString(),
        o.discount.toString(),
        o.total.toString()
      ]);
    } else if (reportType === 'inventory') {
      headers = ['Bahan Baku', 'Kategori', 'Stok Cabang', 'Batas Minimum', 'Biaya/Unit'];
      rows = ingredients.map(ing => [
        ing.name,
        ing.category,
        (ing.stocks[branchId] || 0).toString(),
        ing.minStock.toString(),
        ing.costPerUnit.toString()
      ]);
    } else if (reportType === 'employee') {
      headers = ['Karyawan', 'Peran', 'Hari Kerja', 'Jam Kerja', 'Jam Lembur', 'Terlambat', 'Gaji Bulan Ini'];
      rows = employeeStats.map(e => [
        e.name,
        e.role,
        e.workingDays.toString(),
        e.workingHours.toString(),
        e.overtimeHours.toString(),
        e.lateCount.toString(),
        e.salary.toString()
      ]);
    }

    const csvContent = "\uFEFF" + [headers.join(','), ...rows.map(r => r.map(val => `"${val.replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      
      {/* Back Header */}
      <div className="flex justify-between items-center bg-white p-5 rounded-[24px] border border-gray-100 shadow-xs">
        <div className="flex items-center gap-4">
          <button 
            onClick={onClose}
            className="p-2.5 bg-neutral-50 hover:bg-neutral-100 text-gray-500 hover:text-black rounded-xl transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-black uppercase tracking-tight">{branch.name}</h2>
              <span className="px-2 py-0.5 bg-green-50 text-green-700 border border-green-100 rounded text-[9px] font-bold uppercase">
                {(branch.status || 'active').toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-gray-400 font-semibold mt-0.5">{branch.location} • {branch.phone}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400 font-bold">Manager Outlet: <span className="text-black font-extrabold">{branch.managerName || 'Belum diatur'}</span></span>
        </div>
      </div>

      {/* Top Level Sales & Profit Summary */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-xs">
          <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block">Pendapatan Hari Ini</span>
          <span className="text-xl font-bold text-black mt-1.5 block font-mono">Rp {dailySales.toLocaleString('id-ID')}</span>
          <span className="text-[10px] text-gray-400 block mt-1">{todayOrders.length} Pesanan Selesai</span>
        </div>

        <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-xs">
          <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block">Omset Mingguan</span>
          <span className="text-xl font-bold text-black mt-1.5 block font-mono">Rp {weeklySales.toLocaleString('id-ID')}</span>
          <span className="text-[10px] text-gray-400 block mt-1">7 hari terakhir</span>
        </div>

        <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-xs">
          <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block">Pendapatan Bulanan</span>
          <span className="text-xl font-bold text-black mt-1.5 block font-mono">Rp {monthlySales.toLocaleString('id-ID')}</span>
          <span className="text-[10px] text-gray-400 block mt-1">Periode {currentMonthStr}</span>
        </div>

        <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-xs">
          <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block">Margin Laba Bersih</span>
          <span className={`text-xl font-bold mt-1.5 block font-mono ${monthlyNetProfit >= 0 ? 'text-green-700' : 'text-red-600'}`}>
            Rp {monthlyNetProfit.toLocaleString('id-ID')}
          </span>
          <span className="text-[10px] text-gray-400 block mt-1">Net profit bulan ini</span>
        </div>
      </div>

      {/* Sub Section Menu Tabs */}
      <div className="flex bg-white p-1.5 rounded-2xl border border-gray-100 shadow-xs gap-1.5">
        <button
          onClick={() => setActiveSubSection('financial')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            activeSubSection === 'financial' ? 'bg-black text-white shadow-xs' : 'text-gray-500 hover:bg-neutral-50'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Analisis Profitabilitas & Menu</span>
        </button>
        <button
          onClick={() => setActiveSubSection('inventory')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            activeSubSection === 'inventory' ? 'bg-black text-white shadow-xs' : 'text-gray-500 hover:bg-neutral-50'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>Stok & Logistik Gudang</span>
        </button>
        <button
          onClick={() => setActiveSubSection('attendance')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            activeSubSection === 'attendance' ? 'bg-black text-white shadow-xs' : 'text-gray-500 hover:bg-neutral-50'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Kehadiran & Timesheet Gaji</span>
        </button>
        <button
          onClick={() => setActiveSubSection('transactions')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            activeSubSection === 'transactions' ? 'bg-black text-white shadow-xs' : 'text-gray-500 hover:bg-neutral-50'
          }`}
        >
          <Receipt className="w-3.5 h-3.5" />
          <span>Riwayat Nota & Transaksi</span>
        </button>
      </div>

      {/* ==================== SUB-SECTION: FINANCIALS & BEST SELLERS ==================== */}
      {activeSubSection === 'financial' && (
        <div className="grid grid-cols-3 gap-6">
          
          {/* Profit & Loss analysis statement */}
          <div className="col-span-2 bg-white rounded-[24px] p-6 border border-gray-100 shadow-xs space-y-5">
            <span className="text-xs font-bold text-black uppercase tracking-wider block">Laporan Laba Rugi Operasional ({currentMonthStr})</span>
            
            <div className="space-y-3 font-semibold text-xs text-neutral-600">
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span>Total Omset Penjualan (Revenue)</span>
                <span className="text-black font-bold font-mono">Rp {monthlySales.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-400">Harga Pokok Penjualan (COGS / Resep)</span>
                <span className="text-red-600 font-bold font-mono">-Rp {monthlyCOGS.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between items-center py-2.5 bg-neutral-50 px-3 rounded-lg border border-gray-100 font-bold text-black">
                <span>Laba Kotor (Gross Profit)</span>
                <span className="font-mono text-sm">Rp {monthlyGrossProfit.toLocaleString('id-ID')}</span>
              </div>
              
              <div className="pt-2">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-2">Beban Operasional (Expenses)</span>
                <div className="pl-3 space-y-2 text-[11px] text-gray-500 font-medium">
                  <div className="flex justify-between">
                    <span>Pengeluaran Toko Disetujui (Listrik, PDAM, dll)</span>
                    <span className="font-semibold text-neutral-700">-Rp {approvedBranchExpenses.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Beban Gaji & Honor Karyawan (Salary Expense)</span>
                    <span className="font-semibold text-neutral-700">-Rp {branchSalaryExpenseAmount.toLocaleString('id-ID')}</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center py-3 bg-neutral-900 px-3 rounded-lg text-white font-extrabold text-sm">
                <span>Estimasi Laba Bersih (Net Profit)</span>
                <span className="font-mono">Rp {monthlyNetProfit.toLocaleString('id-ID')}</span>
              </div>
            </div>
          </div>

          {/* Best selling products */}
          <div className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-xs space-y-4">
            <span className="text-xs font-bold text-black uppercase tracking-wider block">Menu Terlaris Outlet</span>
            
            {bestSellers.length === 0 ? (
              <div className="text-xs text-gray-400 py-12 text-center">Belum ada data penjualan menu di cabang ini.</div>
            ) : (
              <div className="space-y-4 pt-1">
                {bestSellers.map((item, index) => (
                  <div key={index} className="flex justify-between items-center text-xs">
                    <div>
                      <span className="font-bold text-black block">{item.name}</span>
                      <span className="text-[10px] text-gray-400 font-medium block mt-0.5">{item.qty} Cup terjual • {item.category}</span>
                    </div>
                    <span className="font-extrabold text-black font-mono">Rp {item.total.toLocaleString('id-ID')}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}

      {/* ==================== SUB-SECTION: INVENTORY & STOCK DISTRIBUTION ==================== */}
      {activeSubSection === 'inventory' && (
        <div className="space-y-6">
          
          <div className="flex justify-between items-center bg-white px-5 py-3 rounded-2xl border border-gray-100 shadow-xs">
            <span className="text-xs font-bold text-black uppercase tracking-wider">Matriks Operational Stock Cabang</span>
            <button
              onClick={() => handleExportCSV('inventory')}
              className="px-3 py-1.5 bg-black hover:bg-neutral-900 text-white rounded-xl text-[10px] font-bold flex items-center gap-1 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor CSV</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-6">
            
            {/* Stock Levels list */}
            <div className="col-span-2 bg-white rounded-[24px] p-6 border border-gray-100 shadow-xs space-y-4">
              <span className="text-xs font-bold text-black uppercase tracking-wider block">Sisa Stok Bahan Baku Saat Ini</span>
              
              <table className="w-full text-xs text-left text-neutral-600 divide-y divide-gray-100">
                <thead>
                  <tr className="text-gray-400 font-bold uppercase text-[9px] tracking-wider pb-2">
                    <th className="pb-3">Nama Bahan</th>
                    <th className="pb-3">Kategori</th>
                    <th className="pb-3 text-center">Batas Minimum</th>
                    <th className="pb-3 text-right">Stok Riil Tersedia</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {ingredients.map(ing => {
                    const currentStock = ing.stocks[branchId] || 0;
                    const isLow = currentStock <= ing.minStock;
                    return (
                      <tr key={ing.id} className="hover:bg-neutral-50/55 transition font-medium">
                        <td className="py-3 font-semibold text-black">{ing.name}</td>
                        <td className="py-3 text-neutral-500 font-semibold">{ing.category}</td>
                        <td className="py-3 text-center font-mono text-neutral-400">{ing.minStock} {ing.unit}</td>
                        <td className="py-3 text-right">
                          <span className={`font-bold font-mono text-sm ${isLow ? 'text-red-600' : 'text-neutral-900'}`}>
                            {currentStock.toLocaleString('id-ID')} {ing.unit}
                          </span>
                          {isLow && <span className="text-[9px] font-bold text-red-500 block">Restock Kritis</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Daily stock distribution list */}
            <div className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-xs space-y-4">
              <span className="text-xs font-bold text-black uppercase tracking-wider block">Log Distribusi Gudang Hari Ini</span>
              
              {dailyWarehouseTransfers.length === 0 ? (
                <div className="text-xs text-gray-400 py-12 text-center italic">Tidak ada pengiriman logistik dari gudang hari ini.</div>
              ) : (
                <div className="space-y-4">
                  {dailyWarehouseTransfers.map(tr => (
                    <div key={tr.id} className="p-3 bg-neutral-50 rounded-xl border border-gray-150 space-y-2">
                      <div className="flex justify-between text-[11px] font-bold">
                        <span className="text-black font-mono">{tr.transferNo}</span>
                        <span className="text-green-700 uppercase">Selesai</span>
                      </div>
                      <p className="text-[10px] text-gray-400">Dikirim oleh: <span className="text-black font-semibold">{tr.operatorName}</span></p>
                      
                      <div className="border-t border-gray-200/50 pt-2 space-y-1 text-[10px] font-medium text-neutral-700">
                        {tr.items.map((item, idx) => {
                          const name = ingredients.find(i => i.id === item.ingredientId)?.name || 'Bahan';
                          return (
                            <div key={idx} className="flex justify-between">
                              <span>• {name.split(' ')[0]}</span>
                              <span className="font-bold">{item.qty} pcs</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* ==================== SUB-SECTION: ATTENDANCE & PAYROLL TIMESHEET ==================== */}
      {activeSubSection === 'attendance' && (
        <div className="grid grid-cols-3 gap-6">
          
          {/* Employee Productivity List */}
          <div className="col-span-2 bg-white rounded-[24px] p-6 border border-gray-100 shadow-xs space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-gray-50">
              <span className="text-xs font-bold text-black uppercase tracking-wider">Performa Produktivitas Staff ({currentMonthStr})</span>
              <button
                onClick={() => handleExportCSV('employee')}
                className="px-2.5 py-1.5 bg-neutral-50 hover:bg-neutral-100 border border-gray-100 rounded-lg text-[10px] font-bold flex items-center gap-1 transition"
              >
                <Download className="w-3 h-3" />
                <span>Unduh Timesheet</span>
              </button>
            </div>

            <table className="w-full text-xs text-left text-neutral-600 divide-y divide-gray-100">
              <thead>
                <tr className="text-gray-400 font-bold uppercase text-[9px] tracking-wider pb-2">
                  <th className="pb-3">Karyawan</th>
                  <th className="pb-3 text-center">Hari Kerja</th>
                  <th className="pb-3 text-center">Total Jam</th>
                  <th className="pb-3 text-center">Lembur</th>
                  <th className="pb-3 text-center">Terlambat</th>
                  <th className="pb-3 text-right">Gaji Kotor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {employeeStats.map(emp => (
                  <tr key={emp.id} className="hover:bg-neutral-50/55 transition font-medium">
                    <td className="py-3 font-bold text-black">{emp.name}</td>
                    <td className="py-3 text-center font-bold text-neutral-700">{emp.workingDays} Hari</td>
                    <td className="py-3 text-center font-bold text-neutral-700 font-mono">{emp.workingHours} Jam</td>
                    <td className="py-3 text-center font-semibold text-green-700 font-mono">+{emp.overtimeHours} Jam</td>
                    <td className="py-3 text-center font-bold font-mono text-red-600">{emp.lateCount}x</td>
                    <td className="py-3 text-right font-extrabold text-black font-mono">
                      Rp {emp.salary.toLocaleString('id-ID')}
                      <span className={`block text-[8px] font-bold uppercase ${emp.slipStatus === 'paid' ? 'text-green-600' : 'text-amber-600'}`}>
                        {emp.slipStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Clock-in history logs */}
          <div className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-xs space-y-4">
            <span className="text-xs font-bold text-black uppercase tracking-wider block">Log Kehadiran GPS Terkini</span>
            
            {branchAttendance.length === 0 ? (
              <div className="text-xs text-gray-400 py-12 text-center">Belum ada catatan presensi hari ini.</div>
            ) : (
              <div className="space-y-4 max-h-[350px] overflow-y-auto">
                {branchAttendance.map(att => (
                  <div key={att.id} className="flex gap-3 text-xs border-b border-gray-50 pb-3">
                    <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-gray-100">
                      <img src={att.photo} alt="GPS" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <div>
                      <span className="font-bold text-black block leading-none">{att.userName}</span>
                      <span className="text-[9px] text-gray-400 font-semibold block mt-1">
                        {att.type === 'clock_in' ? 'CLOCK IN' : 'CLOCK OUT'} • {new Date(att.timestamp).toLocaleTimeString('id-ID')}
                      </span>
                      <p className="text-[9px] text-gray-500 mt-1 line-clamp-1">📍 {att.address}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}

      {/* ==================== SUB-SECTION: TRANSACTION RECORDS ==================== */}
      {activeSubSection === 'transactions' && (
        <div className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-xs space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-gray-50">
            <span className="text-xs font-bold text-black uppercase tracking-wider">Jurnal Transaksi Penjualan Outlet</span>
            <button
              onClick={() => handleExportCSV('sales')}
              className="px-3 py-1.5 bg-black hover:bg-neutral-900 text-white rounded-xl text-[10px] font-bold flex items-center gap-1 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor Penjualan CSV</span>
            </button>
          </div>

          <table className="w-full text-xs text-left text-neutral-600 divide-y divide-gray-100">
            <thead>
              <tr className="text-gray-400 font-bold uppercase text-[9px] tracking-wider pb-2">
                <th className="pb-3">No Nota</th>
                <th className="pb-3">Tanggal Waktu</th>
                <th className="pb-3">Kasir</th>
                <th className="pb-3 text-center">Metode</th>
                <th className="pb-3 text-right">Subtotal</th>
                <th className="pb-3 text-right">Potongan</th>
                <th className="pb-3 text-right">Total Bayar</th>
                <th className="pb-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {branchOrders.map(o => (
                <tr key={o.id} className="hover:bg-neutral-50/55 transition font-medium">
                  <td className="py-3 font-semibold text-black">{o.orderNo}</td>
                  <td className="py-3 text-gray-400">{new Date(o.timestamp).toLocaleString('id-ID')}</td>
                  <td className="py-3 text-neutral-500">{o.cashierName}</td>
                  <td className="py-3 text-center">
                    <span className="px-2 py-0.5 bg-neutral-100 text-neutral-700 rounded-[6px] font-bold uppercase text-[10px]">
                      {o.paymentMethod}
                    </span>
                  </td>
                  <td className="py-3 text-right font-mono text-neutral-600">Rp {o.subtotal.toLocaleString('id-ID')}</td>
                  <td className="py-3 text-right font-mono text-red-500">-Rp {o.discount.toLocaleString('id-ID')}</td>
                  <td className="py-3 text-right font-bold text-black font-mono">Rp {o.total.toLocaleString('id-ID')}</td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() => setSelectedOrderForReceipt(o)}
                      className="p-1.5 hover:bg-neutral-100 rounded-lg text-neutral-500 hover:text-black transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {branchOrders.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-gray-400 italic">
                    Belum ada riwayat transaksi penjualan untuk cabang ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ==================== POPUP: INVOICE / RECEIPT VIEWER ==================== */}
      {selectedOrderForReceipt && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] w-full max-w-[340px] p-6 space-y-4 shadow-xl border border-gray-100 relative print:p-0 print:border-none print:shadow-none print:fixed print:inset-0">
            
             {/* Header info */}
            <div className="text-center space-y-1">
              {activeReceipt.logo && (
                <img src={activeReceipt.logo} alt="Logo" className="w-12 h-12 mx-auto rounded-full object-cover mb-1.5" referrerPolicy="no-referrer" />
              )}
              <h3 className="text-sm font-extrabold uppercase text-black tracking-tight">{activeReceipt.businessName}</h3>
              {activeReceipt.header && (
                <p className="text-[9px] text-gray-500 font-medium italic">{activeReceipt.header}</p>
              )}
              <p className="text-[10px] text-gray-400 font-bold uppercase">{activeReceipt.branchName || branch.name}</p>
              <p className="text-[9px] text-gray-400 leading-tight">{activeReceipt.address} • Telp {activeReceipt.phone}</p>
              <div className="border-b border-dashed border-gray-200 my-3"></div>
            </div>

            {/* Meta transaction */}
            <div className="text-[10px] space-y-1 text-neutral-600">
              <div className="flex justify-between font-mono">
                <span>Nota: {selectedOrderForReceipt.orderNo}</span>
                <span>{selectedOrderForReceipt.paymentMethod}</span>
              </div>
              <div className="flex justify-between font-mono">
                <span>Kasir: {selectedOrderForReceipt.cashierName}</span>
                <span>{new Date(selectedOrderForReceipt.timestamp).toLocaleDateString('id-ID')}</span>
              </div>
              <div className="border-b border-dashed border-gray-200 my-2"></div>
            </div>

            {/* Product list */}
            <div className="space-y-2 text-[11px] text-neutral-850 font-medium">
              {selectedOrderForReceipt.items.map((item, idx) => (
                <div key={idx} className="space-y-0.5">
                  <div className="flex justify-between">
                    <span>{item.productName} (x{item.qty})</span>
                    <span className="font-mono">Rp {(item.price * item.qty).toLocaleString('id-ID')}</span>
                  </div>
                  {item.selectedVariant && (
                    <span className="text-[9px] text-gray-400 block pl-2">• Varian: {item.selectedVariant}</span>
                  )}
                  {item.selectedToppings.length > 0 && (
                    <span className="text-[9px] text-gray-400 block pl-2">
                      • Topping: {item.selectedToppings.map(t => t.name).join(', ')}
                    </span>
                  )}
                </div>
              ))}
              <div className="border-b border-dashed border-gray-200 my-2"></div>
            </div>

            {/* Financial Calculations */}
            <div className="space-y-1.5 text-xs text-black">
              <div className="flex justify-between">
                <span className="text-gray-400">Subtotal:</span>
                <span className="font-mono">Rp {selectedOrderForReceipt.subtotal.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between text-red-600">
                <span>Potongan Diskon:</span>
                <span className="font-mono">-Rp {selectedOrderForReceipt.discount.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between font-extrabold text-sm pt-1 border-t border-dashed border-gray-150">
                <span>TOTAL:</span>
                <span className="font-mono">Rp {selectedOrderForReceipt.total.toLocaleString('id-ID')}</span>
              </div>
              
              {selectedOrderForReceipt.paymentMethod === 'CASH' && (
                <>
                  <div className="flex justify-between text-[11px] text-gray-500 pt-1">
                    <span>Bayar Tunai:</span>
                    <span className="font-mono">Rp {(selectedOrderForReceipt.cashPaid || selectedOrderForReceipt.total).toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-gray-500">
                    <span>Kembalian:</span>
                    <span className="font-mono">Rp {(selectedOrderForReceipt.change || 0).toLocaleString('id-ID')}</span>
                  </div>
                </>
              )}
            </div>

             {/* Footer QRIS or tax info */}
            <div className="text-center pt-3 border-t border-dashed border-gray-200 text-[9px] text-gray-400 leading-tight space-y-1">
              {activeReceipt.qrisImage && (
                <div className="my-2 flex flex-col items-center">
                  <img src={activeReceipt.qrisImage} alt="QRIS" className="w-24 h-24 object-contain border border-neutral-200 rounded p-1 mx-auto" referrerPolicy="no-referrer" />
                  <span className="text-[7px] text-gray-400 mt-0.5 uppercase">Scan QRIS</span>
                </div>
              )}
              {activeReceipt.qrisInfo && (
                <p className="font-medium text-[8px] text-neutral-500">{activeReceipt.qrisInfo}</p>
              )}
              <p>{activeReceipt.taxInfo}</p>
              <p className="font-bold text-neutral-800 uppercase mt-2">{activeReceipt.footer}</p>
            </div>

            {/* Pop controls */}
            <div className="flex gap-2 pt-4 print:hidden">
              <button 
                onClick={handlePrintReceipt}
                className="flex-1 py-2 bg-neutral-900 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Cetak Nota</span>
              </button>
              <button 
                onClick={() => setSelectedOrderForReceipt(null)}
                className="flex-1 py-2 bg-neutral-100 text-neutral-700 hover:bg-neutral-200 rounded-xl text-xs font-bold transition"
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

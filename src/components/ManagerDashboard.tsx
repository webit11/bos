/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { useStateContext } from '../context/StateContext';
import { 
  Home, ClipboardList, Plus, Minus, HelpCircle, Check, Trash2, CameraOff, Edit2,
  CheckCircle, ChevronRight, BarChart2, DollarSign, Calendar, LogOut, User,
  ShoppingCart, Truck, Camera, AlertTriangle, Eye, ShieldCheck, CheckCircle2,
  FileText, Download, Users, Sliders, ArrowRightLeft, Coffee, TrendingUp, TrendingDown, Search, RefreshCw, Activity,
  MoreVertical, Trash, Clock, ArrowRight, MapPin, X, Package, Layers, PieChart, Sparkles, Filter, CheckCircle2 as CheckIcon
} from 'lucide-react';
import { ExpenseCategory, Expense, PurchaseEntry, SalaryRule, PayrollSlip, User as UserType, Role } from '../types';
import { motion } from 'motion/react';
import { downloadSalarySlip } from './OwnerDashboard';
import { SalarySettingModal } from './SalarySettingModal';
import { optimizeAndCompressImage } from '../lib/imageOptimizer';
import { TransactionProofUploader } from './TransactionProofUploader';

export default function ManagerDashboard() {
  const { 
    currentUser, brands, branches, warehouses, expenses, orders, ingredients, attendance, purchases, products, shifts,
    addExpense, updateExpense, addPurchaseEntry, logout, users, salaryRules, payrollSlips,
    updatePayrollSlipStatus, updatePayrollSlip, generatePayrollSlips, transfers, updateTransferStatus,
    addSalaryRule,
    deleteExpense, deletePurchase, deleteSalaryRule, deletePayrollSlip, deleteTransfer, deleteUser,
    adjustStock, stockIn, stockOut, inventoryTransactions,
    addUser, updateUser,
    materialCategories, unitsOfMeasurement,
    addMaterialCategory, updateMaterialCategory, deleteMaterialCategory,
    addUnitOfMeasurement, updateUnitOfMeasurement, deleteUnitOfMeasurement,
    selectedBrandId
  } = useStateContext();

  const myIngredients = ingredients.filter(i => 
    (currentUser.brandId === 'all' || i.brandId === currentUser.brandId) && i.status !== 'inactive'
  );

  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    itemName: string;
    itemType: string;
    itemDescription?: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    itemName: '',
    itemType: '',
    onConfirm: () => {}
  });

  // Task-oriented Manager Main Navigation Tabs
  const [activeTab, setActiveTab] = useState<'home' | 'purchasing' | 'expenses' | 'team' | 'stock' | 'reports' | 'account'>('home');

  // Interactive Form State for Expenses
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseCategory, setExpenseCategory] = useState<ExpenseCategory>('Listrik');
  const [expenseAmount, setExpenseAmount] = useState<number>(0);
  const [expenseNotes, setExpenseNotes] = useState<string>('');
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [expenseReceiptPhoto, setExpenseReceiptPhoto] = useState<string | null>(null);
  const [expenseScope, setExpenseScope] = useState<'branch' | 'warehouse' | 'owner'>('branch');
  const [selectedExpenseDetail, setSelectedExpenseDetail] = useState<Expense | null>(null);

  // Filter and Search States for Expenses
  const [expenseFilterPeriod, setExpenseFilterPeriod] = useState<'today' | 'week' | 'month' | 'all'>('all');
  const [expenseFilterStatus, setExpenseFilterStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [expenseFilterCategory, setExpenseFilterCategory] = useState<string>('all');
  const [expenseFilterSearch, setExpenseFilterSearch] = useState<string>('');

  // Team & Payroll Subtabs
  const [teamSubTab, setTeamSubTab] = useState<'attendance' | 'payroll'>('attendance');
  const [selectedEmployeeDetail, setSelectedEmployeeDetail] = useState<UserType | null>(null);

  // Interactive Form State for Purchasing (Refined Purchase Entry)
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [purchaseDate, setPurchaseDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [purchaseCategory, setPurchaseCategory] = useState<string>('');
  const [purchaseName, setPurchaseName] = useState<string>('');
  const [purchaseQty, setPurchaseQty] = useState<number>(0);
  const [purchaseUnit, setPurchaseUnit] = useState<string>('liter');
  const [purchaseCost, setPurchaseCost] = useState<number>(0);
  const [purchaseNotes, setPurchaseNotes] = useState<string>('');
  const [isNewIngredient, setIsNewIngredient] = useState<boolean>(false);
  const [isNewCategory, setIsNewCategory] = useState<boolean>(false);

  // Purchasing list search, filter, and detail modal states
  const [purchaseSearchQuery, setPurchaseSearchQuery] = useState('');
  const [purchaseCategoryFilter, setPurchaseCategoryFilter] = useState('all');
  const [purchaseDateFilter, setPurchaseDateFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [selectedPurchaseDetail, setSelectedPurchaseDetail] = useState<PurchaseEntry | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Local Stock Adjustments & Opname State
  const [selectedIngredientId, setSelectedIngredientId] = useState<string>('');
  const [adjustmentQty, setAdjustmentQty] = useState<number>(10);
  const [stockAdjNotes, setStockAdjNotes] = useState<string>('');
  const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);
  const [adjustmentType, setAdjustmentType] = useState<'IN' | 'OUT' | 'OPNAME'>('IN');

  // Camera handling for Receipt capture
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [useRealCamera, setUseRealCamera] = useState<boolean>(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [simulatedCameraOn, setSimulatedCameraOn] = useState<boolean>(false);
  const [activeCameraContext, setActiveCameraContext] = useState<'purchase' | 'expense' | null>(null);

  // Interactive Form State for Payroll Review
  const [selectedMonth, setSelectedMonth] = useState<string>('2026-07');
  const [selectedSlip, setSelectedSlip] = useState<PayrollSlip | null>(null);
  const [adjustmentAmount, setAdjustmentAmount] = useState<number>(0);
  const [adjustmentNotes, setAdjustmentNotes] = useState<string>('');
  const [editBonus, setEditBonus] = useState<number>(0);
  const [editAllowance, setEditAllowance] = useState<number>(0);
  const [editDeductions, setEditDeductions] = useState<number>(0);

  // Form State for Salary Setting modal
  const [showSalarySettingModal, setShowSalarySettingModal] = useState(false);
  const [selectedEmployeeForSalary, setSelectedEmployeeForSalary] = useState<UserType | null>(null);
  const [salaryType, setSalaryType] = useState<'monthly' | 'daily' | 'hourly'>('monthly');
  const [salaryBaseRate, setSalaryBaseRate] = useState<number>(0);
  const [salaryOvertimeRate, setSalaryOvertimeRate] = useState<number>(0);
  const [salaryLateDeductionRate, setSalaryLateDeductionRate] = useState<number>(0);
  const [salaryBonus, setSalaryBonus] = useState<number>(0);
  const [salaryStatus, setSalaryStatus] = useState<'active' | 'inactive'>('active');
  const [salaryShift, setSalaryShift] = useState<string>('08:00 - 16:00');
  const [salaryEmploymentStatus, setSalaryEmploymentStatus] = useState<'Full-time' | 'Part-time' | 'Contract' | 'Daily'>('Full-time');

  // Form State for Payment modal
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedSlipForPayment, setSelectedSlipForPayment] = useState<PayrollSlip | null>(null);
  const [payMethod, setPayMethod] = useState<'Cash' | 'Bank Transfer'>('Cash');
  const [payDate, setPayDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [payNotes, setPayNotes] = useState<string>('');
  const [payProof, setPayProof] = useState<string | null>(null);

  // Multi-branch state & action targets
  const [selectedBrandFilter, setSelectedBrandFilter] = useState<string>('all');
  const [selectedBranchFilter, setSelectedBranchFilter] = useState<string>('all');
  const [selectedActionBranchId, setSelectedActionBranchId] = useState<string>('');

  useEffect(() => {
    if (selectedBrandId) {
      setSelectedBrandFilter(selectedBrandId);
    } else {
      setSelectedBrandFilter('all');
    }
  }, [selectedBrandId]);

  // Performance Report Preset State
  const [reportPeriod, setReportPeriod] = useState<'today' | 'this_week' | 'this_month'>('today');

  // Form states for Employee Assignment
  const [showEmployeeAssignmentModal, setShowEmployeeAssignmentModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<UserType | null>(null);
  const [editEmpName, setEditEmpName] = useState('');
  const [editEmpUsername, setEditEmpUsername] = useState('');
  const [editEmpEmail, setEditEmpEmail] = useState('');
  const [editEmpPhone, setEditEmpPhone] = useState('');
  const [editEmpPassword, setEditEmpPassword] = useState('');
  const [editEmpRole, setEditEmpRole] = useState<Role>('cashier');
  const [editEmpBranchId, setEditEmpBranchId] = useState('');
  const [editEmpBranchIds, setEditEmpBranchIds] = useState<string[]>([]);
  const [editEmpAvatar, setEditEmpAvatar] = useState('');
  const [editEmpShift, setEditEmpShift] = useState('08:00 - 16:00');
  const [editEmpSalaryType, setEditEmpSalaryType] = useState<'monthly' | 'daily' | 'hourly'>('hourly');
  const [editEmpEmploymentStatus, setEditEmpEmploymentStatus] = useState<'Full-time' | 'Part-time' | 'Contract' | 'Daily'>('Full-time');
  const [editEmpBaseSalary, setEditEmpBaseSalary] = useState<number>(0);
  const [editEmpStatus, setEditEmpStatus] = useState<'active' | 'inactive'>('active');

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  if (!currentUser) return null;

  const myBrandId = currentUser.brandId;
  const managerBrandBranches = branches.filter(b => 
    (myBrandId === 'all' 
      ? (selectedBrandFilter === 'all' || b.brandId === selectedBrandFilter)
      : b.brandId === myBrandId) 
    && b.status !== 'inactive'
  );
  
  let myAssignedBranches: any[] = [];
  if (currentUser.branchId === 'all' || (currentUser.branchIds && currentUser.branchIds.includes('all'))) {
    myAssignedBranches = managerBrandBranches;
  } else if (currentUser.branchIds && currentUser.branchIds.length > 0) {
    myAssignedBranches = managerBrandBranches.filter(b => currentUser.branchIds!.includes(b.id));
  } else {
    myAssignedBranches = managerBrandBranches.filter(b => b.id === currentUser.branchId);
  }
  if (myAssignedBranches.length === 0) {
    myAssignedBranches = managerBrandBranches.length > 0 ? [managerBrandBranches[0]] : [];
  }

  const isGlobalManager = currentUser.branchId === 'all' || (currentUser.branchIds && currentUser.branchIds.includes('all'));
  const isMultiBranchManager = myAssignedBranches.length > 1;

  // Active branch IDs to filter data
  const activeBranchIds = selectedBranchFilter === 'all' 
    ? myAssignedBranches.map(b => b.id) 
    : [selectedBranchFilter];

  const myBranchId = selectedBranchFilter === 'all' ? (myAssignedBranches[0]?.id || '') : selectedBranchFilter;
  const myBranchName = selectedBranchFilter === 'all' 
    ? (myAssignedBranches.length === 1 ? myAssignedBranches[0].name : 'Semua Cabang') 
    : (branches.find(b => b.id === selectedBranchFilter)?.name || 'Cabang');

  // Filters for assigned branch
  const myBranchOrders = orders.filter(o => 
    (currentUser.brandId === 'all' || o.brandId === currentUser.brandId) &&
    activeBranchIds.includes(o.branchId)
  );

  const myBranchExpenses = expenses.filter(e => {
    const matchBrand = currentUser.brandId === 'all' || e.brandId === currentUser.brandId;
    if (!matchBrand) return false;

    if (activeBranchIds.includes(e.branchId)) return true;
    
    const targetWh = warehouses.find(wh => wh.id === e.branchId);
    if (targetWh && activeBranchIds.includes(targetWh.assignedBranchId)) return true;
    
    if (e.scope === 'warehouse' || e.scope === 'owner') {
      if (currentUser.branchId === 'all') return true;
      if (targetWh && myAssignedBranches.some(b => b.id === targetWh.assignedBranchId)) return true;
      if (myAssignedBranches.some(b => b.id === e.branchId)) return true;
    }
    
    return false;
  });

  const myBranchAttendance = attendance.filter(a => 
    (currentUser.brandId === 'all' || a.brandId === currentUser.brandId) &&
    activeBranchIds.includes(a.branchId)
  );

  const myBranchPurchases = purchases.filter(p => {
    const matchBrand = currentUser.brandId === 'all' || p.brandId === currentUser.brandId;
    if (!matchBrand) return false;

    if (activeBranchIds.includes(p.branchId)) return true;

    const targetWh = warehouses.find(w => w.id === p.warehouseId || w.id === p.branchId);
    if (targetWh && activeBranchIds.includes(targetWh.assignedBranchId)) return true;

    return false;
  });

  // Sync selectedActionBranchId whenever active branch updates
  useEffect(() => {
    if (activeBranchIds.length > 0) {
      if (selectedBranchFilter !== 'all') {
        setSelectedActionBranchId(selectedBranchFilter);
      } else {
        setSelectedActionBranchId(myAssignedBranches[0]?.id || '');
      }
    }
  }, [selectedBranchFilter, myAssignedBranches]);

  // Today's Date Filter
  const todayDateStr = new Date().toISOString().slice(0, 10);
  
  const todayOrders = myBranchOrders.filter(o => o.timestamp.startsWith(todayDateStr));
  const todaySales = todayOrders.reduce((acc, o) => acc + o.total, 0);

  const todayApprovedExpenses = myBranchExpenses
    .filter(e => e.date === todayDateStr && e.status === 'approved')
    .reduce((acc, e) => acc + e.amount, 0);

  // Filter materials for this branch
  const branchIngredients = myIngredients;

  const lowStockAlerts = branchIngredients.filter(i => {
    const stock = activeBranchIds.reduce((sum, bId) => sum + (i.stocks[bId] || 0), 0);
    return stock <= i.minStock;
  });

  // Handle local adjustments / stock opname
  const handleProcessAdjustment = () => {
    if (!selectedIngredientId) return;
    
    const targetId = selectedActionBranchId || myBranchId;
    
    if (adjustmentType === 'IN') {
      stockIn(selectedIngredientId, targetId, adjustmentQty, stockAdjNotes || 'Penyesuaian Masuk Stok manual (Manajer)');
    } else if (adjustmentType === 'OUT') {
      stockOut(selectedIngredientId, targetId, adjustmentQty, stockAdjNotes || 'Penyesuaian Keluar Stok manual (Manajer)');
    } else if (adjustmentType === 'OPNAME') {
      adjustStock(selectedIngredientId, targetId, adjustmentQty, stockAdjNotes || 'Stock Opname manual (Manajer)', true);
    }

    setShowAdjustmentModal(false);
    setSelectedIngredientId('');
    setAdjustmentQty(10);
    setStockAdjNotes('');
  };

  // Handle adding or editing an expense
  const handleRecordExpense = () => {
    if (expenseAmount <= 0) {
      alert('Nominal pengeluaran harus lebih besar dari Rp 0');
      return;
    }

    if (!expenseReceiptPhoto) {
      alert('Bukti transaksi (nota / faktur / bukti bayar) wajib diunggah!');
      return;
    }

    const finalBranchId = selectedActionBranchId || myBranchId;
    const targetBranch = branches.find(b => b.id === finalBranchId);
    const targetBrandId = targetBranch ? targetBranch.brandId : (currentUser.brandId === 'all' ? 'brand-1' : currentUser.brandId);

    if (editingExpenseId) {
      updateExpense(editingExpenseId, {
        category: expenseCategory,
        amount: expenseAmount,
        notes: expenseNotes || `Pengeluaran ${expenseCategory}`,
        branchId: finalBranchId,
        brandId: targetBrandId,
        receiptPhoto: expenseReceiptPhoto,
        scope: expenseScope
      });
      alert('Catatan pengeluaran berhasil diperbarui!');
    } else {
      addExpense(
        expenseCategory, 
        expenseAmount, 
        expenseNotes || `Pengeluaran ${expenseCategory}`,
        targetBrandId,
        finalBranchId,
        expenseReceiptPhoto || undefined,
        expenseScope
      );
      alert('Pengajuan pengeluaran berhasil dikirim!');
    }

    setShowExpenseModal(false);
    setEditingExpenseId(null);
    setExpenseAmount(0);
    setExpenseNotes('');
    setExpenseReceiptPhoto(null);
    setExpenseScope('branch');
  };

  // Save employee custom salary settings rule
  const handleSaveSalarySetting = () => {
    if (!selectedEmployeeForSalary) return;
    const rule: SalaryRule = {
      id: `rule-${Date.now()}-${selectedEmployeeForSalary.id}`,
      userId: selectedEmployeeForSalary.id,
      type: salaryType,
      baseRate: salaryBaseRate,
      overtimeRate: salaryOvertimeRate,
      lateDeductionRate: salaryLateDeductionRate,
      bonus: salaryBonus,
      status: salaryStatus
    };
    addSalaryRule(rule);

    updateUser(selectedEmployeeForSalary.id, {
      shift: salaryShift,
      employmentStatus: salaryEmploymentStatus,
      baseSalary: salaryBaseRate,
      salaryType: salaryType
    });

    alert(`Konfigurasi gaji & operasional karyawan "${selectedEmployeeForSalary.name}" berhasil diperbarui!`);
    setShowSalarySettingModal(false);
    setSelectedEmployeeForSalary(null);
  };

  // Submit and mark slip as Paid (Creates Expense automatically)
  const handleProcessSalaryPayment = () => {
    if (!selectedSlipForPayment) return;
    updatePayrollSlipStatus(selectedSlipForPayment.id, 'paid', {
      paymentMethod: payMethod,
      paymentDate: payDate,
      paymentNotes: payNotes || `Salary Paid - ${selectedSlipForPayment.userName} (${selectedSlipForPayment.month})`,
      proofPhoto: payProof || undefined
    });
    alert(`Gaji "${selectedSlipForPayment.userName}" berhasil dibayarkan & dicatat ke laporan keuangan!`);
    setShowPaymentModal(false);
    setSelectedSlipForPayment(null);
    setPayNotes('');
    setPayProof(null);
  };

  useEffect(() => {
    if (cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
      videoRef.current.play().catch(err => {
        console.warn("Camera play error:", err);
      });
    }
  }, [cameraStream]);

  const handleExpenseImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      optimizeAndCompressImage(file, 'receipt')
        .then((optimized) => {
          setExpenseReceiptPhoto(optimized);
          stopCamera();
        })
        .catch((err) => {
          console.error(err);
          const reader = new FileReader();
          reader.onloadend = () => {
            setExpenseReceiptPhoto(reader.result as string);
            stopCamera();
          };
          reader.readAsDataURL(file);
        });
    }
  };

  const startCamera = async () => {
    try {
      setSimulatedCameraOn(false);
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: 480, height: 480 }
        });
        setCameraStream(stream);
        setUseRealCamera(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } else {
        setUseRealCamera(false);
        setSimulatedCameraOn(true);
      }
    } catch (err) {
      setUseRealCamera(false);
      setSimulatedCameraOn(true);
    }
  };

  const capturePhoto = () => {
    let finalPhoto = 'https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=300&auto=format&fit=crop&q=80';
    if (useRealCamera && videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 480;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        finalPhoto = canvas.toDataURL('image/jpeg');
      }
    } else {
      const receiptSamples = [
        'https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=600&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1543269865-cbf427effbad?w=600&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1450133064473-71024230f91b?w=600&auto=format&fit=crop'
      ];
      finalPhoto = receiptSamples[Math.floor(Math.random() * receiptSamples.length)];
    }

    if (activeCameraContext === 'expense') {
      setExpenseReceiptPhoto(finalPhoto);
    } else {
      setCapturedPhoto(finalPhoto);
    }
    setSimulatedCameraOn(false);
    stopCamera();
    setActiveCameraContext(null);
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setSimulatedCameraOn(false);
  };

  // Handle adding a Purchase Entry
  const handleCreatePurchaseEntry = () => {
    if (!purchaseName.trim()) {
      alert('Nama bahan baku harus diisi!');
      return;
    }
    if (purchaseQty <= 0) {
      alert('Jumlah harus lebih besar dari 0!');
      return;
    }
    if (purchaseCost <= 0) {
      alert('Total Biaya harus lebih besar dari Rp 0!');
      return;
    }

    if (!capturedPhoto) {
      alert('Bukti transaksi (nota / faktur / bukti bayar) wajib diunggah!');
      return;
    }

    const targetBranchId = selectedActionBranchId || myBranchId;
    const assignedWarehouse = warehouses.find(wh => wh.assignedBranchId === targetBranchId) || warehouses[0];
    if (!assignedWarehouse) {
      alert('Tidak ada gudang yang terhubung dengan cabang ini. Hubungi Owner.');
      return;
    }

    const targetBranch = branches.find(b => b.id === targetBranchId);
    const targetBrandId = targetBranch ? targetBranch.brandId : (currentUser.brandId === 'all' ? 'brand-1' : currentUser.brandId);

    const defaultCat = materialCategories?.[0]?.name || 'Bahan Utama';

    addPurchaseEntry({
      brandId: targetBrandId,
      branchId: targetBranchId,
      warehouseId: assignedWarehouse.id,
      purchaseDate,
      category: purchaseCategory.trim() || defaultCat,
      name: purchaseName.trim(),
      qty: purchaseQty,
      unit: purchaseUnit,
      cost: purchaseCost,
      receiptPhoto: capturedPhoto || undefined,
      notes: purchaseNotes.trim(),
      operatorName: currentUser.name
    });

    addExpense(
      'Bahan Operasional',
      purchaseCost,
      `Pembelian Stok: ${purchaseName.trim()} (${purchaseQty} ${purchaseUnit})`,
      targetBrandId,
      targetBranchId,
      capturedPhoto || undefined,
      'branch'
    );

    alert(`Pembelian "${purchaseName.trim()}" berhasil dicatat! Stok otomatis diperbarui (+${purchaseQty} ${purchaseUnit}) & pengeluaran Rp ${purchaseCost.toLocaleString('id-ID')} langsung tercatat.`);

    stopCamera();
    setShowPurchaseModal(false);
    setPurchaseName('');
    setPurchaseQty(0);
    setPurchaseCost(0);
    setPurchaseNotes('');
    setCapturedPhoto(null);
    setPurchaseCategory(defaultCat);
    setIsNewCategory(false);
    setIsNewIngredient(false);
  };

  const handleSelectIngredient = (ingName: string) => {
    setPurchaseName(ingName);
    const ing = myIngredients.find(i => i.name === ingName);
    if (ing) {
      setPurchaseCategory(ing.category || materialCategories?.[0]?.name || '');
      setPurchaseUnit(ing.unit);
      setIsNewIngredient(false);
      setIsNewCategory(false);
    }
  };

  const myBranchEmployees = users.filter(u => 
    u.role !== 'owner' && 
    (currentUser.brandId === 'all' || u.brandId === currentUser.brandId) && 
    (activeBranchIds.includes(u.branchId) || (u.branchIds && u.branchIds.some(bid => activeBranchIds.includes(bid))))
  );

  const myBranchSlips = payrollSlips.filter(s => 
    s.month === selectedMonth && 
    (currentUser.brandId === 'all' || s.brandId === currentUser.brandId) &&
    activeBranchIds.includes(s.branchId)
  );

  const handleUpdateAdjustment = () => {
    if (!selectedSlip) return;
    
    if (adjustmentAmount !== 0 && !adjustmentNotes.trim()) {
      alert("Catatan (Notes) wajib diisi jika Anda melakukan penyesuaian manual (Adjustment)!");
      return;
    }

    const calculatedTotal = Math.max(0, selectedSlip.baseSalary + selectedSlip.overtimePay - editDeductions + editBonus + editAllowance + adjustmentAmount);
    
    updatePayrollSlip(selectedSlip.id, {
      bonus: editBonus,
      allowance: editAllowance,
      deductions: editDeductions,
      adjustments: adjustmentAmount,
      adjustmentNotes: adjustmentNotes,
      totalSalary: calculatedTotal
    });
    
    setSelectedSlip(null);
  };

  const handleOpenAddEmployee = () => {
    setEditingEmployee(null);
    setEditEmpName('');
    setEditEmpUsername('');
    setEditEmpEmail('');
    setEditEmpPhone('');
    setEditEmpPassword('');
    setEditEmpRole('cashier');
    setEditEmpBranchId(myAssignedBranches[0]?.id || '');
    setEditEmpBranchIds([myAssignedBranches[0]?.id || '']);
    setEditEmpAvatar('');
    setEditEmpShift('Pagi');
    setEditEmpSalaryType('hourly');
    setEditEmpEmploymentStatus('Full-time');
    setEditEmpBaseSalary(0);
    setEditEmpStatus('active');
    setShowEmployeeAssignmentModal(true);
  };

  const handleSaveEmployee = () => {
    if (!editEmpName.trim() || !editEmpUsername.trim()) {
      alert('Nama dan Username wajib diisi!');
      return;
    }

    const finalBranchId = editEmpBranchId || (myAssignedBranches[0]?.id || 'branch-1');
    const finalBranchIds = editEmpBranchIds.length > 0 ? editEmpBranchIds : [finalBranchId];
    const targetBranch = branches.find(b => b.id === finalBranchId);
    const targetBrandId = targetBranch ? targetBranch.brandId : (currentUser.brandId === 'all' ? 'brand-1' : currentUser.brandId);

    const payload = {
      name: editEmpName.trim(),
      username: editEmpUsername.trim().toLowerCase(),
      email: editEmpEmail || `${editEmpUsername.trim()}@restoria.com`,
      role: editEmpRole,
      brandId: targetBrandId,
      branchId: finalBranchId,
      branchIds: finalBranchIds,
      phone: editEmpPhone,
      status: editEmpStatus,
      avatar: editEmpAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
      shift: editEmpShift,
      salaryType: editEmpSalaryType,
      employmentStatus: editEmpEmploymentStatus,
      baseSalary: editEmpBaseSalary,
    };

    if (editingEmployee) {
      updateUser(editingEmployee.id, payload);
      alert(`Data staf "${editEmpName}" berhasil diperbarui!`);
    } else {
      addUser({
        ...payload,
        password: editEmpPassword || editEmpUsername,
      });
      alert(`Staf baru "${editEmpName}" berhasil ditambahkan!`);
    }

    setShowEmployeeAssignmentModal(false);
    setEditingEmployee(null);
  };

  return (
    <div id="manager_container" className="min-h-screen bg-[#F8F9FA] pb-28 max-w-md mx-auto relative font-sans flex flex-col justify-between select-none">
      
      {/* Top Header - Single Branch Selector & User Context */}
      <div className="bg-white px-4 pt-4 pb-3 sticky top-0 z-30 shadow-2xs border-b border-neutral-100/80">
        <div className="flex items-center justify-between gap-2">
          {/* Brand/Branch Selector */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-neutral-900 text-white flex items-center justify-center shrink-0 font-black text-xs shadow-2xs">
              M
            </div>
            <div className="min-w-0">
              <span className="text-[9px] font-black uppercase tracking-wider text-neutral-400 block">Cabang Aktif</span>
              <div className="relative flex items-center">
                <select
                  value={selectedBranchFilter}
                  onChange={(e) => setSelectedBranchFilter(e.target.value)}
                  className="bg-transparent font-extrabold text-xs text-neutral-900 focus:outline-none appearance-none cursor-pointer pr-4 truncate max-w-[170px]"
                >
                  <option value="all">Semua Cabang ({myAssignedBranches.length})</option>
                  {myAssignedBranches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
                <ChevronRight className="w-3 h-3 text-neutral-400 rotate-90 pointer-events-none absolute right-0" />
              </div>
            </div>
          </div>

          {/* Quick Date Badge */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="text-right">
              <span className="text-[10px] font-extrabold text-neutral-900 block">
                {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
              </span>
              <span className="text-[9px] text-emerald-600 font-bold bg-emerald-50 px-1.5 py-0.2 rounded-md">
                Operational
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Task-Oriented Tab Contents */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4">
        {/* ================= TAB 1: HOME ================= */}
        {activeTab === 'home' && (() => {
          // Attendance check
          const todayAttendance = myBranchAttendance.filter(a => a.timestamp?.startsWith(todayDateStr));
          
          const cashierAttendanceMap = new Map<string, typeof attendance[0]>();
          todayAttendance.filter(a => a.role?.toLowerCase() === 'cashier' || a.role?.toLowerCase() === 'kasir')
            .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
            .forEach(a => cashierAttendanceMap.set(a.userId, a));
          
          const activeCashiersCount = Array.from(cashierAttendanceMap.values()).filter(a => a.type === 'clock_in').length;

          const warehouseAttendanceMap = new Map<string, typeof attendance[0]>();
          todayAttendance.filter(a => a.role?.toLowerCase() === 'warehouse' || a.role?.toLowerCase() === 'staf gudang')
            .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
            .forEach(a => warehouseAttendanceMap.set(a.userId, a));

          const activeWarehouseStaffCount = Array.from(warehouseAttendanceMap.values()).filter(a => a.type === 'clock_in').length;

          // Pending Payroll Tasks
          const pendingPayrollTasksCount = payrollSlips.filter(s => 
            (currentUser.brandId === 'all' || s.brandId === currentUser.brandId) &&
            activeBranchIds.includes(s.branchId) && 
            (s.status === 'draft' || s.status === 'reviewed' || s.status === 'pending')
          ).length;

          // Pending Transfers
          const pendingTransfersCount = transfers.filter(t => 
            (t.status === 'sent' || t.status === 'draft') && 
            (activeBranchIds.includes(t.fromBranchId) || activeBranchIds.includes(t.toBranchId))
          ).length;

          const estimatedProfit = todaySales - todayApprovedExpenses;

          return (
            <div className="space-y-4 animate-fadeIn pb-6">
              
              {/* Greeting */}
              <div className="px-1 pt-1">
                <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  Operational Dashboard
                </span>
                <h1 className="text-xl font-black text-neutral-900 mt-1 tracking-tight">Halo, {currentUser.name}! 👋</h1>
                <p className="text-xs text-neutral-500 font-medium">Ringkasan operasional harian {myBranchName}</p>
              </div>

              {/* SECTION 1: TODAY'S BUSINESS SUMMARY */}
              <div className="bg-white rounded-[24px] p-4 shadow-2xs border border-neutral-100/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-black text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-neutral-900" />
                    Ringkasan Bisnis Hari Ini
                  </span>
                  <span className="text-[9px] font-mono text-neutral-400 bg-neutral-50 px-2 py-0.5 rounded-md font-bold">
                    {new Date().toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-neutral-50 p-2.5 rounded-2xl text-center">
                    <span className="text-[8.5px] font-black uppercase text-neutral-400 block tracking-wider">Sales (Omset)</span>
                    <span className="text-xs font-black font-mono text-neutral-900 block mt-1 truncate">
                      Rp {todaySales.toLocaleString('id-ID')}
                    </span>
                  </div>

                  <div className="bg-rose-50/60 p-2.5 rounded-2xl text-center">
                    <span className="text-[8.5px] font-black uppercase text-rose-500 block tracking-wider">Pengeluaran</span>
                    <span className="text-xs font-black font-mono text-rose-700 block mt-1 truncate">
                      Rp {todayApprovedExpenses.toLocaleString('id-ID')}
                    </span>
                  </div>

                  <div className={`p-2.5 rounded-2xl text-center ${estimatedProfit >= 0 ? 'bg-emerald-50/70' : 'bg-red-50/70'}`}>
                    <span className={`text-[8.5px] font-black uppercase block tracking-wider ${estimatedProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>Estimasi Profit</span>
                    <span className={`text-xs font-black font-mono block mt-1 truncate ${estimatedProfit >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                      Rp {estimatedProfit.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
              </div>

              {/* SECTION 2: STOCK OVERVIEW */}
              <div className="bg-white rounded-[24px] p-4 shadow-2xs border border-neutral-100/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-black text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-neutral-900" />
                    Ikhtisar Stok Bahan
                  </span>
                  <button 
                    onClick={() => setActiveTab('stock')}
                    className="text-[10px] font-black text-indigo-600 hover:underline flex items-center gap-0.5"
                  >
                    Detail Stok →
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-neutral-50 p-2.5 rounded-2xl">
                    <span className="text-[8.5px] font-extrabold uppercase text-neutral-400 block">Stok Gudang</span>
                    <span className="text-sm font-black font-mono text-neutral-900 mt-0.5 block">{myIngredients.length} SKU</span>
                    <span className="text-[8px] text-emerald-600 font-bold">Terdata</span>
                  </div>

                  <div className="bg-amber-50/70 p-2.5 rounded-2xl border border-amber-100">
                    <span className="text-[8.5px] font-extrabold uppercase text-amber-700 block">Low Stock</span>
                    <span className="text-sm font-black font-mono text-amber-800 mt-0.5 block">{lowStockAlerts.length} Item</span>
                    <span className="text-[8px] text-amber-600 font-bold">Restock Alert</span>
                  </div>

                  <div className="bg-sky-50/70 p-2.5 rounded-2xl border border-sky-100">
                    <span className="text-[8.5px] font-extrabold uppercase text-sky-700 block">Transfer Stok</span>
                    <span className="text-sm font-black font-mono text-sky-800 mt-0.5 block">{pendingTransfersCount} Transit</span>
                    <span className="text-[8px] text-sky-600 font-bold">Menunggu</span>
                  </div>
                </div>
              </div>

              {/* SECTION 3: TEAM STATUS */}
              <div className="bg-white rounded-[24px] p-4 shadow-2xs border border-neutral-100/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-black text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-neutral-900" />
                    Status Tim & Shift Aktif
                  </span>
                  <button 
                    onClick={() => setActiveTab('team')}
                    className="text-[10px] font-black text-indigo-600 hover:underline flex items-center gap-0.5"
                  >
                    Kelola Tim →
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-neutral-50 p-3 rounded-2xl flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 font-black text-xs">
                      ☕
                    </div>
                    <div>
                      <span className="text-[9px] font-bold text-neutral-400 uppercase block">Kasir Clock-In</span>
                      <span className="text-xs font-black text-neutral-900">{activeCashiersCount} Kasir On-Duty</span>
                    </div>
                  </div>

                  <div className="bg-neutral-50 p-3 rounded-2xl flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0 font-black text-xs">
                      📦
                    </div>
                    <div>
                      <span className="text-[9px] font-bold text-neutral-400 uppercase block">Staf Gudang</span>
                      <span className="text-xs font-black text-neutral-900">{activeWarehouseStaffCount} Staf On-Duty</span>
                    </div>
                  </div>
                </div>

                <div className="bg-indigo-50/60 p-2.5 rounded-2xl border border-indigo-100/70 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-indigo-600" />
                    <span className="font-bold text-neutral-800">Tugas Penggajian:</span>
                  </div>
                  <span className="font-extrabold text-indigo-700 bg-white px-2 py-0.5 rounded-lg text-[10px] shadow-2xs">
                    {pendingPayrollTasksCount} Slip Perlu Review
                  </span>
                </div>
              </div>

              {/* SECTION 4: QUICK ACTIONS */}
              <div className="space-y-2">
                <span className="text-[10.5px] font-black text-neutral-400 uppercase tracking-wider pl-1 block">
                  Aksi Cepat Operasional
                </span>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => setShowPurchaseModal(true)}
                    className="bg-neutral-900 hover:bg-black text-white p-3.5 rounded-2xl shadow-xs text-left transition flex flex-col justify-between h-24 group cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-emerald-400">
                      <Plus className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-extrabold block">Pembelian Baru</span>
                      <span className="text-[9.5px] text-neutral-400">Update stok otomatis</span>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      setEditingExpenseId(null);
                      setExpenseAmount(0);
                      setExpenseNotes('');
                      setShowExpenseModal(true);
                    }}
                    className="bg-white hover:bg-neutral-50 text-neutral-900 p-3.5 rounded-2xl shadow-2xs border border-neutral-100 text-left transition flex flex-col justify-between h-24 cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                      <Minus className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-extrabold block">Catat Pengeluaran</span>
                      <span className="text-[9.5px] text-neutral-400">Biaya operasional</span>
                    </div>
                  </button>

                  <button
                    onClick={() => setActiveTab('team')}
                    className="bg-white hover:bg-neutral-50 text-neutral-900 p-3.5 rounded-2xl shadow-2xs border border-neutral-100 text-left transition flex flex-col justify-between h-24 cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-extrabold block">Penggajian & Staf</span>
                      <span className="text-[9.5px] text-neutral-400">Kelola slip & shift</span>
                    </div>
                  </button>

                  <button
                    onClick={() => setActiveTab('reports')}
                    className="bg-white hover:bg-neutral-50 text-neutral-900 p-3.5 rounded-2xl shadow-2xs border border-neutral-100 text-left transition flex flex-col justify-between h-24 cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                      <BarChart2 className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-extrabold block">Laporan Ringkas</span>
                      <span className="text-[9.5px] text-neutral-400">Presensial & omset</span>
                    </div>
                  </button>
                </div>
              </div>

            </div>
          );
        })()}

        {/* ================= TAB 2: PURCHASING (PRIMARY OPERATIONAL MODULE) ================= */}
        {activeTab === 'purchasing' && (() => {
          const filteredPurchases = myBranchPurchases.filter(p => {
            const matchesSearch = !purchaseSearchQuery || 
              p.name.toLowerCase().includes(purchaseSearchQuery.toLowerCase()) ||
              p.operatorName?.toLowerCase().includes(purchaseSearchQuery.toLowerCase()) ||
              p.category?.toLowerCase().includes(purchaseSearchQuery.toLowerCase());
            
            const matchesCat = purchaseCategoryFilter === 'all' || p.category === purchaseCategoryFilter;
            
            let matchesDate = true;
            if (purchaseDateFilter === 'today') {
              matchesDate = p.purchaseDate === todayDateStr || p.timestamp?.startsWith(todayDateStr);
            } else if (purchaseDateFilter === 'week') {
              const pDate = new Date(p.purchaseDate || p.timestamp);
              const now = new Date();
              const diffDays = Math.floor((now.getTime() - pDate.getTime()) / (1000 * 3600 * 24));
              matchesDate = diffDays <= 7;
            } else if (purchaseDateFilter === 'month') {
              matchesDate = (p.purchaseDate || p.timestamp)?.startsWith(todayDateStr.slice(0, 7));
            }

            return matchesSearch && matchesCat && matchesDate;
          }).sort((a, b) => new Date(b.timestamp || b.purchaseDate).getTime() - new Date(a.timestamp || a.purchaseDate).getTime());

          const totalPurchaseCost = filteredPurchases.reduce((acc, p) => acc + p.cost, 0);

          return (
            <div className="space-y-4 animate-fadeIn pb-12">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-black text-neutral-900">Manajemen Pembelian Stok</h2>
                  <p className="text-[11px] text-neutral-500 font-medium">Restock otomatis menambah persediaan gudang</p>
                </div>
                <button
                  onClick={() => setShowPurchaseModal(true)}
                  className="px-3.5 py-2 bg-neutral-900 hover:bg-black text-white text-xs font-extrabold rounded-xl transition shadow-2xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Restock</span>
                </button>
              </div>

              {/* Search & Lightweight Presets */}
              <div className="space-y-2">
                <div className="bg-white rounded-2xl p-2.5 shadow-2xs border border-neutral-100 flex items-center gap-2">
                  <Search className="w-4 h-4 text-neutral-400 shrink-0" />
                  <input
                    type="text"
                    placeholder="Cari bahan baku, operator, atau kategori..."
                    value={purchaseSearchQuery}
                    onChange={e => setPurchaseSearchQuery(e.target.value)}
                    className="w-full bg-transparent text-xs font-semibold focus:outline-none placeholder-neutral-400"
                  />
                  {purchaseSearchQuery && (
                    <button onClick={() => setPurchaseSearchQuery('')} className="text-[10px] text-neutral-400 font-bold px-1">
                      Clear
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[10px] font-extrabold">
                  {(['all', 'today', 'week', 'month'] as const).map(p => (
                    <button
                      key={p}
                      onClick={() => setPurchaseDateFilter(p)}
                      className={`px-3 py-1.5 rounded-xl transition whitespace-nowrap cursor-pointer ${
                        purchaseDateFilter === p ? 'bg-neutral-900 text-white shadow-2xs' : 'bg-white text-neutral-600 border border-neutral-100'
                      }`}
                    >
                      {p === 'all' ? 'Semua Waktu' : p === 'today' ? 'Hari Ini' : p === 'week' ? 'Minggu Ini' : 'Bulan Ini'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Summary Card */}
              <div className="bg-emerald-900 text-white rounded-[22px] p-4 shadow-2xs flex items-center justify-between">
                <div>
                  <span className="text-[9.5px] font-black uppercase tracking-wider text-emerald-300 block">Total Biaya Pembelian</span>
                  <span className="text-lg font-black font-mono">Rp {totalPurchaseCost.toLocaleString('id-ID')}</span>
                </div>
                <div className="text-right">
                  <span className="text-xs font-extrabold bg-emerald-800/80 px-2.5 py-1 rounded-xl block">
                    {filteredPurchases.length} Transaksi Restock
                  </span>
                </div>
              </div>

              {/* Purchases List */}
              <div className="space-y-2.5">
                {filteredPurchases.length === 0 ? (
                  <div className="bg-white rounded-2xl p-8 text-center text-neutral-400 shadow-2xs border border-neutral-100 space-y-2">
                    <ShoppingCart className="w-8 h-8 text-neutral-300 mx-auto" />
                    <p className="text-xs font-extrabold text-neutral-600">Belum Ada Riwayat Pembelian</p>
                    <p className="text-[10px]">Klik tombol '+ Restock' untuk mencatat transaksi bahan baku baru.</p>
                  </div>
                ) : (
                  filteredPurchases.map(p => (
                    <div 
                      key={p.id}
                      onClick={() => setSelectedPurchaseDetail(p)}
                      className="bg-white rounded-2xl p-3.5 shadow-2xs border border-neutral-100 flex items-center justify-between hover:border-neutral-200 transition cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 font-black text-xs">
                          📦
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-xs text-neutral-900 truncate">{p.name}</span>
                            <span className="text-[9px] bg-neutral-100 text-neutral-600 px-1.5 py-0.2 rounded font-bold">{p.category}</span>
                          </div>
                          <p className="text-[10px] text-neutral-500 font-medium mt-0.5">
                            +{p.qty} {p.unit} • {p.purchaseDate || p.timestamp?.slice(0,10)} • 👤 {p.operatorName}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-mono font-black text-xs text-neutral-900 block">
                          Rp {p.cost.toLocaleString('id-ID')}
                        </span>
                        <span className="text-[9px] text-emerald-600 font-bold bg-emerald-50 px-1.5 py-0.2 rounded">
                          Stok Terupdate ✓
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Floating Action Button */}
              <button
                onClick={() => setShowPurchaseModal(true)}
                className="fixed bottom-20 right-4 z-30 bg-neutral-900 hover:bg-black text-white px-4 py-3 rounded-full shadow-lg font-extrabold text-xs flex items-center gap-2 border border-neutral-700 cursor-pointer animate-bounce"
              >
                <Plus className="w-4 h-4 text-emerald-400" />
                <span>+ Restock Stok</span>
              </button>

            </div>
          );
        })()}

        {/* ================= TAB 3: OPERATIONAL EXPENSES ================= */}
        {activeTab === 'expenses' && (() => {
          const filteredExpenses = myBranchExpenses.filter(e => {
            const matchesSearch = !expenseFilterSearch || 
              e.notes.toLowerCase().includes(expenseFilterSearch.toLowerCase()) ||
              e.category.toLowerCase().includes(expenseFilterSearch.toLowerCase());
            
            const matchesCat = expenseFilterCategory === 'all' || e.category === expenseFilterCategory;
            const matchesStatus = expenseFilterStatus === 'all' || e.status === expenseFilterStatus;

            let matchesPeriod = true;
            if (expenseFilterPeriod === 'today') {
              matchesPeriod = e.date === todayDateStr;
            } else if (expenseFilterPeriod === 'week') {
              const eDate = new Date(e.date);
              const now = new Date();
              const diffDays = Math.floor((now.getTime() - eDate.getTime()) / (1000 * 3600 * 24));
              matchesPeriod = diffDays <= 7;
            } else if (expenseFilterPeriod === 'month') {
              matchesPeriod = e.date?.startsWith(todayDateStr.slice(0, 7));
            }

            return matchesSearch && matchesCat && matchesStatus && matchesPeriod;
          }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

          const totalExpenseSum = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

          return (
            <div className="space-y-4 animate-fadeIn pb-12">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-black text-neutral-900">Pengeluaran Operasional</h2>
                  <p className="text-[11px] text-neutral-500 font-medium">Catat dan tinjau biaya operasional cabang</p>
                </div>
                <button
                  onClick={() => {
                    setEditingExpenseId(null);
                    setExpenseAmount(0);
                    setExpenseNotes('');
                    setShowExpenseModal(true);
                  }}
                  className="px-3.5 py-2 bg-neutral-900 hover:bg-black text-white text-xs font-extrabold rounded-xl transition shadow-2xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-rose-400" />
                  <span>Catat</span>
                </button>
              </div>

              {/* Search & Filter Controls */}
              <div className="space-y-2">
                <div className="bg-white rounded-2xl p-2.5 shadow-2xs border border-neutral-100 flex items-center gap-2">
                  <Search className="w-4 h-4 text-neutral-400 shrink-0" />
                  <input
                    type="text"
                    placeholder="Cari catatan pengeluaran..."
                    value={expenseFilterSearch}
                    onChange={e => setExpenseFilterSearch(e.target.value)}
                    className="w-full bg-transparent text-xs font-semibold focus:outline-none placeholder-neutral-400"
                  />
                  {expenseFilterSearch && (
                    <button onClick={() => setExpenseFilterSearch('')} className="text-[10px] text-neutral-400 font-bold px-1">
                      Clear
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[10px] font-extrabold">
                  {(['all', 'today', 'week', 'month'] as const).map(p => (
                    <button
                      key={p}
                      onClick={() => setExpenseFilterPeriod(p)}
                      className={`px-3 py-1.5 rounded-xl transition whitespace-nowrap cursor-pointer ${
                        expenseFilterPeriod === p ? 'bg-neutral-900 text-white shadow-2xs' : 'bg-white text-neutral-600 border border-neutral-100'
                      }`}
                    >
                      {p === 'all' ? 'Semua Waktu' : p === 'today' ? 'Hari Ini' : p === 'week' ? 'Minggu Ini' : 'Bulan Ini'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Summary Card */}
              <div className="bg-rose-900 text-white rounded-[22px] p-4 shadow-2xs flex items-center justify-between">
                <div>
                  <span className="text-[9.5px] font-black uppercase tracking-wider text-rose-300 block">Total Pengeluaran</span>
                  <span className="text-lg font-black font-mono">Rp {totalExpenseSum.toLocaleString('id-ID')}</span>
                </div>
                <span className="text-xs font-extrabold bg-rose-800/80 px-2.5 py-1 rounded-xl">
                  {filteredExpenses.length} Transaksi
                </span>
              </div>

              {/* Expenses Grouped List */}
              <div className="space-y-2">
                {filteredExpenses.length === 0 ? (
                  <div className="bg-white rounded-2xl p-8 text-center text-neutral-400 shadow-2xs border border-neutral-100 space-y-2">
                    <DollarSign className="w-8 h-8 text-neutral-300 mx-auto" />
                    <p className="text-xs font-extrabold text-neutral-600">Tidak Ada Catatan Pengeluaran</p>
                    <p className="text-[10px]">Klik '+ Catat' untuk merekam biaya operasional baru.</p>
                  </div>
                ) : (
                  filteredExpenses.map(e => (
                    <div
                      key={e.id}
                      onClick={() => setSelectedExpenseDetail(e)}
                      className="bg-white rounded-2xl p-3.5 shadow-2xs border border-neutral-100 flex items-center justify-between hover:border-neutral-200 transition cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0 font-black text-xs">
                          ⚡
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-xs text-neutral-900 truncate">{e.category}</span>
                            <span className={`text-[8.5px] px-1.5 py-0.2 rounded font-bold ${
                              e.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : e.status === 'rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                            }`}>
                              {e.status === 'approved' ? 'Approved' : e.status === 'rejected' ? 'Rejected' : 'Pending'}
                            </span>
                          </div>
                          <p className="text-[10px] text-neutral-500 font-medium truncate mt-0.5">
                            "{e.notes}" • {e.date}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-mono font-black text-xs text-rose-700 block">
                          Rp {e.amount.toLocaleString('id-ID')}
                        </span>
                        <span className="text-[9px] text-neutral-400 font-bold">
                          {e.scope === 'warehouse' ? 'Gudang' : 'Cabang'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

            </div>
          );
        })()}

        {/* ================= TAB 4: TEAM & PAYROLL ================= */}
        {activeTab === 'team' && (() => {
          return (
            <div className="space-y-4 animate-fadeIn pb-12">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-black text-neutral-900">Kelola Tim & Penggajian</h2>
                  <p className="text-[11px] text-neutral-500 font-medium">Monitoring staf, shift, dan review slip gaji</p>
                </div>
                <button
                  onClick={handleOpenAddEmployee}
                  className="px-3 py-1.5 bg-neutral-900 hover:bg-black text-white text-xs font-extrabold rounded-xl transition shadow-2xs flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Staf Baru</span>
                </button>
              </div>

              {/* Segmented Control */}
              <div className="bg-neutral-200/60 p-1 rounded-2xl grid grid-cols-2 text-xs font-extrabold">
                <button
                  onClick={() => setTeamSubTab('attendance')}
                  className={`py-2 rounded-xl transition cursor-pointer ${
                    teamSubTab === 'attendance' ? 'bg-white text-neutral-900 shadow-2xs' : 'text-neutral-600'
                  }`}
                >
                  Presensi & Shift
                </button>
                <button
                  onClick={() => setTeamSubTab('payroll')}
                  className={`py-2 rounded-xl transition cursor-pointer ${
                    teamSubTab === 'payroll' ? 'bg-white text-neutral-900 shadow-2xs' : 'text-neutral-600'
                  }`}
                >
                  Slip & Penggajian
                </button>
              </div>

              {/* Subtab 1: Attendance */}
              {teamSubTab === 'attendance' && (
                <div className="space-y-3">
                  <div className="bg-white rounded-2xl p-3.5 shadow-2xs border border-neutral-100 flex items-center justify-between">
                    <div>
                      <span className="text-[9px] font-black uppercase text-neutral-400 block">Total Staf Terdaftar</span>
                      <span className="text-sm font-black text-neutral-900">{myBranchEmployees.length} Karyawan</span>
                    </div>
                    <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-xl">
                      Shift Aktif Berjalan ✓
                    </span>
                  </div>

                  <div className="space-y-2">
                    {myBranchEmployees.map(emp => {
                      const empAttendance = myBranchAttendance.filter(a => a.userId === emp.id && a.timestamp?.startsWith(todayDateStr));
                      const lastEv = empAttendance.sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
                      const isClockedIn = lastEv?.type === 'clock_in';

                      return (
                        <div 
                          key={emp.id}
                          className="bg-white rounded-2xl p-3.5 shadow-2xs border border-neutral-100 flex items-center justify-between"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img src={emp.avatar} alt={emp.name} className="w-10 h-10 rounded-full object-cover shrink-0 border border-neutral-100" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-extrabold text-xs text-neutral-900 truncate">{emp.name}</span>
                                <span className="text-[9px] bg-neutral-100 text-neutral-600 px-1.5 py-0.2 rounded font-bold uppercase">{emp.role}</span>
                              </div>
                              <p className="text-[10px] text-neutral-400 font-medium mt-0.5">
                                Jadwal: {emp.shift || '08:00 - 16:00'} • {isClockedIn ? `In at ${lastEv.timestamp?.slice(11,16)}` : 'Belum Absen'}
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0 space-y-1">
                            <span className={`text-[9.5px] font-black px-2 py-0.5 rounded-full block ${
                              isClockedIn ? 'bg-emerald-50 text-emerald-700' : 'bg-neutral-100 text-neutral-500'
                            }`}>
                              {isClockedIn ? '● Clock In' : 'Off / Scheduled'}
                            </span>
                            <button
                              onClick={() => {
                                setSelectedEmployeeForSalary(emp);
                                setShowSalarySettingModal(true);
                              }}
                              className="px-2 py-0.5 bg-neutral-900 text-white hover:bg-black rounded-lg text-[9px] font-bold inline-flex items-center gap-1 transition"
                            >
                              <Sliders className="w-2.5 h-2.5" />
                              <span>Atur Gaji</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Subtab 2: Payroll */}
              {teamSubTab === 'payroll' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between bg-white rounded-2xl p-3 shadow-2xs border border-neutral-100">
                    <span className="text-xs font-bold text-neutral-700">Pilih Periode Gaji:</span>
                    <input
                      type="month"
                      value={selectedMonth}
                      onChange={e => setSelectedMonth(e.target.value)}
                      className="bg-neutral-50 px-2.5 py-1 rounded-xl text-xs font-bold text-neutral-900 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2">
                    {myBranchSlips.length === 0 ? (
                      <div className="bg-white rounded-2xl p-8 text-center text-neutral-400 shadow-2xs border border-neutral-100 space-y-2">
                        <FileText className="w-8 h-8 text-neutral-300 mx-auto" />
                        <p className="text-xs font-extrabold text-neutral-600">Belum Ada Slip Gaji Bulan Ini</p>
                        <button
                          onClick={() => generatePayrollSlips(selectedMonth, currentUser.brandId === 'all' ? 'brand-1' : currentUser.brandId, myBranchId)}
                          className="px-4 py-2 bg-neutral-900 text-white rounded-xl text-xs font-bold transition"
                        >
                          Generate Slip Gaji OTOMATIS
                        </button>
                      </div>
                    ) : (
                      myBranchSlips.map(slip => (
                        <div key={slip.id} className="bg-white rounded-2xl p-3.5 shadow-2xs border border-neutral-100 space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-black text-xs text-neutral-900">{slip.userName}</span>
                              <span className="text-[9px] bg-neutral-100 text-neutral-600 px-1.5 py-0.2 rounded font-bold">{slip.role}</span>
                            </div>
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                              slip.status === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                            }`}>
                              {slip.status === 'paid' ? 'Lunas / Paid' : 'Draft / Perlu Review'}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-xs pt-1 border-t border-neutral-50">
                            <span className="text-neutral-500 text-[10px]">Total Gaji Bersih:</span>
                            <span className="font-mono font-black text-xs text-neutral-900">
                              Rp {slip.totalSalary.toLocaleString('id-ID')}
                            </span>
                          </div>

                          <div className="flex gap-2 pt-1">
                            <button
                              onClick={() => {
                                setSelectedSlip(slip);
                                setEditBonus(slip.bonus || 0);
                                setEditAllowance(slip.allowance || 0);
                                setEditDeductions(slip.deductions || 0);
                                setAdjustmentAmount(slip.adjustments || 0);
                                setAdjustmentNotes(slip.adjustmentNotes || '');
                              }}
                              className="flex-1 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-[10px] font-extrabold rounded-xl transition"
                            >
                              Tinjau & Edit
                            </button>

                            {slip.status !== 'paid' ? (
                              <button
                                onClick={() => {
                                  setSelectedSlipForPayment(slip);
                                  setShowPaymentModal(true);
                                }}
                                className="flex-1 py-1.5 bg-neutral-900 hover:bg-black text-white text-[10px] font-extrabold rounded-xl transition"
                              >
                                Bayar Gaji
                              </button>
                            ) : (
                              <button
                                onClick={() => downloadSalarySlip(slip, salaryRules, users, branches, brands)}
                                className="flex-1 py-1.5 bg-emerald-50 text-emerald-700 text-[10px] font-extrabold rounded-xl transition flex items-center justify-center gap-1"
                              >
                                <Download className="w-3 h-3" /> Unduh PDF
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

            </div>
          );
        })()}

        {/* ================= TAB 5: STOCK MONITORING ================= */}
        {activeTab === 'stock' && (() => {
          return (
            <div className="space-y-4 animate-fadeIn pb-12">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-black text-neutral-900">Ringkasan Stok Bahan</h2>
                  <p className="text-[11px] text-neutral-500 font-medium">Gudang pusat, stok cabang, & alert restock</p>
                </div>
                <button
                  onClick={() => setShowAdjustmentModal(true)}
                  className="px-3 py-1.5 bg-neutral-900 text-white text-xs font-extrabold rounded-xl shadow-2xs cursor-pointer"
                >
                  Opname Stok
                </button>
              </div>

              {/* Low Stock Urgent Alerts */}
              {lowStockAlerts.length > 0 && (
                <div className="bg-amber-50 rounded-2xl p-3.5 border border-amber-200/80 space-y-2">
                  <div className="flex items-center gap-2 text-amber-800 text-xs font-black">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <span>Perhatian: {lowStockAlerts.length} Bahan Menipis / Kritis!</span>
                  </div>
                  <div className="space-y-1.5">
                    {lowStockAlerts.map(ing => {
                      const cur = activeBranchIds.reduce((sum, bId) => sum + (ing.stocks[bId] || 0), 0);
                      return (
                        <div key={ing.id} className="bg-white/80 p-2 rounded-xl flex items-center justify-between text-xs">
                          <span className="font-extrabold text-neutral-900">{ing.name}</span>
                          <span className="font-mono font-bold text-amber-700">
                            {cur} {ing.unit} (Min: {ing.minStock})
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Material Stock Summary List */}
              <div className="bg-white rounded-[24px] p-4 shadow-2xs border border-neutral-100/80 space-y-3">
                <span className="text-[10px] font-black uppercase text-neutral-400 block tracking-wider">Daftar Bahan Baku Cabang</span>
                <div className="space-y-2 divide-y divide-neutral-50">
                  {myIngredients.map(ing => {
                    const stock = activeBranchIds.reduce((sum, bId) => sum + (ing.stocks[bId] || 0), 0);
                    const isLow = stock <= ing.minStock;

                    return (
                      <div key={ing.id} className="pt-2 first:pt-0 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-extrabold text-neutral-900 block">{ing.name}</span>
                          <span className="text-[10px] text-neutral-400 font-medium">{ing.category}</span>
                        </div>
                        <div className="text-right">
                          <span className={`font-mono font-black text-xs block ${isLow ? 'text-amber-600' : 'text-neutral-900'}`}>
                            {stock.toLocaleString('id-ID')} {ing.unit}
                          </span>
                          <span className="text-[9px] text-neutral-400">Min: {ing.minStock}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          );
        })()}

        {/* ================= TAB 6: REPORTS ================= */}
        {activeTab === 'reports' && (() => {
          // Report Presets
          const filteredOrders = myBranchOrders.filter(o => {
            if (reportPeriod === 'today') return o.timestamp.startsWith(todayDateStr);
            if (reportPeriod === 'this_week') {
              const diffDays = Math.floor((new Date().getTime() - new Date(o.timestamp).getTime()) / (1000 * 3600 * 24));
              return diffDays <= 7;
            }
            return o.timestamp.startsWith(todayDateStr.slice(0, 7));
          });

          const totalSalesPeriod = filteredOrders.reduce((sum, o) => sum + o.total, 0);

          const filteredExpenses = myBranchExpenses.filter(e => {
            if (reportPeriod === 'today') return e.date === todayDateStr;
            if (reportPeriod === 'this_week') {
              const diffDays = Math.floor((new Date().getTime() - new Date(e.date).getTime()) / (1000 * 3600 * 24));
              return diffDays <= 7;
            }
            return e.date?.startsWith(todayDateStr.slice(0, 7));
          });

          const totalExpensesPeriod = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
          const netProfitPeriod = totalSalesPeriod - totalExpensesPeriod;

          return (
            <div className="space-y-4 animate-fadeIn pb-12">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-black text-neutral-900">Laporan Ringkas Kinerja</h2>
                  <p className="text-[11px] text-neutral-500 font-medium">Omset, pengeluaran, & estimasi laba bersih</p>
                </div>
              </div>

              {/* Presets Button Row */}
              <div className="bg-neutral-200/60 p-1 rounded-2xl grid grid-cols-3 text-xs font-extrabold text-center">
                {(['today', 'this_week', 'this_month'] as const).map(p => (
                  <button
                    key={p}
                    onClick={() => setReportPeriod(p)}
                    className={`py-2 rounded-xl transition cursor-pointer ${
                      reportPeriod === p ? 'bg-white text-neutral-900 shadow-2xs' : 'text-neutral-600'
                    }`}
                  >
                    {p === 'today' ? 'Hari Ini' : p === 'this_week' ? 'Minggu Ini' : 'Bulan Ini'}
                  </button>
                ))}
              </div>

              {/* Executive Metrics Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white p-3.5 rounded-2xl shadow-2xs border border-neutral-100">
                  <span className="text-[9px] font-black uppercase text-neutral-400 block">Omset Penjualan</span>
                  <span className="text-base font-black font-mono text-neutral-900 mt-1 block">
                    Rp {totalSalesPeriod.toLocaleString('id-ID')}
                  </span>
                  <span className="text-[9.5px] text-neutral-400 font-bold block mt-0.5">{filteredOrders.length} Transaksi</span>
                </div>

                <div className="bg-white p-3.5 rounded-2xl shadow-2xs border border-neutral-100">
                  <span className="text-[9px] font-black uppercase text-rose-500 block">Total Pengeluaran</span>
                  <span className="text-base font-black font-mono text-rose-700 mt-1 block">
                    Rp {totalExpensesPeriod.toLocaleString('id-ID')}
                  </span>
                  <span className="text-[9.5px] text-neutral-400 font-bold block mt-0.5">{filteredExpenses.length} Catatan Biaya</span>
                </div>
              </div>

              {/* Profit Card */}
              <div className={`p-4 rounded-[22px] shadow-2xs ${netProfitPeriod >= 0 ? 'bg-emerald-900 text-white' : 'bg-rose-900 text-white'}`}>
                <span className="text-[9.5px] font-black uppercase tracking-wider block opacity-80">Estimasi Keuntungan Bersih</span>
                <span className="text-xl font-black font-mono mt-1 block">
                  Rp {netProfitPeriod.toLocaleString('id-ID')}
                </span>
                <p className="text-[10px] opacity-80 mt-1 font-medium">
                  {netProfitPeriod >= 0 ? '✓ Kinerja finansial positif & aman' : '⚠️ Biaya operasional melebihi omset'}
                </p>
              </div>

            </div>
          );
        })()}

        {/* ================= TAB 7: ACCOUNT ================= */}
        {activeTab === 'account' && (
          <div className="space-y-4 animate-fadeIn pb-12">
            <div className="bg-white rounded-[24px] p-5 shadow-2xs border border-neutral-100 space-y-4 text-center">
              <img src={currentUser.avatar} alt={currentUser.name} className="w-16 h-16 rounded-full mx-auto object-cover border-2 border-neutral-100" />
              <div>
                <h3 className="text-base font-black text-neutral-900">{currentUser.name}</h3>
                <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full uppercase">
                  {currentUser.role}
                </span>
              </div>

              <div className="pt-3 border-t border-neutral-100 text-left text-xs space-y-2 font-medium text-neutral-600">
                <div className="flex justify-between">
                  <span>Username:</span>
                  <strong className="text-neutral-900">{currentUser.username}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Assigned Outlet:</span>
                  <strong className="text-neutral-900">{myBranchName}</strong>
                </div>
              </div>

              <button
                onClick={logout}
                className="w-full py-3 bg-rose-50 hover:bg-rose-100 text-rose-700 font-extrabold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> Keluar Akun
              </button>
            </div>
          </div>
        )}

      </div>

      {/* Mobile Bottom Tab Navigation Rail */}
      <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-neutral-100 p-2 grid grid-cols-6 z-40 max-w-md mx-auto shadow-lg">
        <button
          onClick={() => { stopCamera(); setActiveTab('home'); }}
          className={`flex flex-col items-center gap-1 py-1 transition cursor-pointer ${activeTab === 'home' ? 'text-black font-extrabold' : 'text-neutral-400 hover:text-neutral-600'}`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[9.5px]">Beranda</span>
        </button>

        <button
          onClick={() => { stopCamera(); setActiveTab('purchasing'); }}
          className={`flex flex-col items-center gap-1 py-1 transition cursor-pointer ${activeTab === 'purchasing' ? 'text-black font-extrabold' : 'text-neutral-400 hover:text-neutral-600'}`}
        >
          <ShoppingCart className="w-5 h-5" />
          <span className="text-[9.5px]">Pembelian</span>
        </button>

        <button
          onClick={() => { stopCamera(); setActiveTab('expenses'); }}
          className={`flex flex-col items-center gap-1 py-1 transition cursor-pointer ${activeTab === 'expenses' ? 'text-black font-extrabold' : 'text-neutral-400 hover:text-neutral-600'}`}
        >
          <DollarSign className="w-5 h-5" />
          <span className="text-[9.5px]">Pengeluaran</span>
        </button>

        <button
          onClick={() => { stopCamera(); setActiveTab('team'); }}
          className={`flex flex-col items-center gap-1 py-1 transition cursor-pointer ${activeTab === 'team' ? 'text-black font-extrabold' : 'text-neutral-400 hover:text-neutral-600'}`}
        >
          <Users className="w-5 h-5" />
          <span className="text-[9.5px]">Tim & Gaji</span>
        </button>

        <button
          onClick={() => { stopCamera(); setActiveTab('reports'); }}
          className={`flex flex-col items-center gap-1 py-1 transition cursor-pointer ${activeTab === 'reports' ? 'text-black font-extrabold' : 'text-neutral-400 hover:text-neutral-600'}`}
        >
          <BarChart2 className="w-5 h-5" />
          <span className="text-[9.5px]">Laporan</span>
        </button>

        <button
          onClick={() => { stopCamera(); setActiveTab('account'); }}
          className={`flex flex-col items-center gap-1 py-1 transition cursor-pointer ${activeTab === 'account' ? 'text-black font-extrabold' : 'text-neutral-400 hover:text-neutral-600'}`}
        >
          <User className="w-5 h-5" />
          <span className="text-[9.5px]">Profil</span>
        </button>
      </div>

      {/* MODAL: NEW / EDIT EXPENSE */}
      {showExpenseModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-[24px] w-full max-w-sm p-5 space-y-3 shadow-xl border border-neutral-100">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
              <h3 className="text-sm font-black text-neutral-900">Catat Pengeluaran Operasional</h3>
              <button onClick={() => setShowExpenseModal(false)} className="text-neutral-400 hover:text-neutral-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <label className="font-extrabold text-neutral-700 block mb-1">Kategori Biaya</label>
                <select
                  value={expenseCategory}
                  onChange={e => setExpenseCategory(e.target.value as ExpenseCategory)}
                  className="w-full p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 font-bold text-neutral-900 focus:outline-none"
                >
                  <option value="Listrik">⚡ Listrik & Air</option>
                  <option value="Sewa Tempat">🏢 Sewa Tempat</option>
                  <option value="Bahan Operasional">📦 Bahan Operasional</option>
                  <option value="Gaji Karyawan">👥 Gaji Karyawan</option>
                  <option value="Perbaikan & Pemeliharaan">🛠️ Perbaikan & Pemeliharaan</option>
                  <option value="Lainnya">📝 Lainnya</option>
                </select>
              </div>

              <div>
                <label className="font-extrabold text-neutral-700 block mb-1">Nominal Biaya (Rp)</label>
                <input
                  type="number"
                  placeholder="0"
                  value={expenseAmount || ''}
                  onChange={e => setExpenseAmount(Number(e.target.value))}
                  className="w-full p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 font-mono font-bold text-neutral-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-extrabold text-neutral-700 block mb-1">Catatan Keterangan</label>
                <input
                  type="text"
                  placeholder="Contoh: Pembayaran Token Listrik Pos 1"
                  value={expenseNotes}
                  onChange={e => setExpenseNotes(e.target.value)}
                  className="w-full p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 font-semibold text-neutral-900 focus:outline-none"
                />
              </div>

              {/* Transaction Proof Required Field */}
              <TransactionProofUploader
                value={expenseReceiptPhoto}
                onChange={setExpenseReceiptPhoto}
                required={true}
                label="Bukti Transaksi (Nota / Faktur / Transfer)"
                preset="receipt"
              />

              <div>
                <label className="font-extrabold text-neutral-700 block mb-1">Scope Pengeluaran</label>
                <div className="grid grid-cols-2 gap-2 text-center">
                  <button
                    type="button"
                    onClick={() => setExpenseScope('branch')}
                    className={`py-2 rounded-xl font-bold transition cursor-pointer ${
                      expenseScope === 'branch' ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-600'
                    }`}
                  >
                    Cabang
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpenseScope('warehouse')}
                    className={`py-2 rounded-xl font-bold transition cursor-pointer ${
                      expenseScope === 'warehouse' ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-600'
                    }`}
                  >
                    Gudang Pusat
                  </button>
                </div>
              </div>
            </div>

            <button
              onClick={handleRecordExpense}
              className="w-full py-3 bg-neutral-900 hover:bg-black text-white font-extrabold text-xs rounded-xl shadow-xs transition cursor-pointer mt-2"
            >
              Simpan Pengeluaran
            </button>
          </div>
        </div>
      )}

      {/* MODAL: NEW PURCHASE RESTOCK */}
      {showPurchaseModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-[24px] w-full max-w-sm p-5 space-y-3 shadow-xl border border-neutral-100">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
              <h3 className="text-sm font-black text-neutral-900">Restock Pembelian Stok Baru</h3>
              <button onClick={() => setShowPurchaseModal(false)} className="text-neutral-400 hover:text-neutral-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <label className="font-extrabold text-neutral-700 block mb-1">Pilih / Nama Bahan Baku</label>
                <select
                  onChange={e => handleSelectIngredient(e.target.value)}
                  className="w-full p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 font-bold text-neutral-900 focus:outline-none mb-1.5"
                >
                  <option value="">-- Pilih dari Bahan Terdaftar --</option>
                  {myIngredients.map(i => (
                    <option key={i.id} value={i.name}>{i.name} ({i.unit})</option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Atau ketik nama bahan baru..."
                  value={purchaseName}
                  onChange={e => setPurchaseName(e.target.value)}
                  className="w-full p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 font-bold text-neutral-900 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-extrabold text-neutral-700 block mb-1">Jumlah Restock</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={purchaseQty || ''}
                    onChange={e => setPurchaseQty(Number(e.target.value))}
                    className="w-full p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 font-mono font-bold text-neutral-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-extrabold text-neutral-700 block mb-1">Satuan Unit</label>
                  <input
                    type="text"
                    placeholder="kg / liter / pcs"
                    value={purchaseUnit}
                    onChange={e => setPurchaseUnit(e.target.value)}
                    className="w-full p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 font-bold text-neutral-900 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-extrabold text-neutral-700 block mb-1">Total Biaya Pembelian (Rp)</label>
                <input
                  type="number"
                  placeholder="0"
                  value={purchaseCost || ''}
                  onChange={e => setPurchaseCost(Number(e.target.value))}
                  className="w-full p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 font-mono font-bold text-neutral-900 focus:outline-none"
                />
              </div>

              {/* Transaction Proof Required Field */}
              <TransactionProofUploader
                value={capturedPhoto}
                onChange={setCapturedPhoto}
                required={true}
                label="Bukti Transaksi (Nota / Faktur / Transfer)"
                preset="receipt"
              />
            </div>

            <button
              onClick={handleCreatePurchaseEntry}
              className="w-full py-3 bg-neutral-900 hover:bg-black text-white font-extrabold text-xs rounded-xl shadow-xs transition cursor-pointer mt-2"
            >
              Simpan & Restock Gudang
            </button>
          </div>
        </div>
      )}

      {/* MODAL: STOCK ADJUSTMENT / OPNAME */}
      {showAdjustmentModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-[24px] w-full max-w-sm p-5 space-y-3 shadow-xl border border-neutral-100">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
              <h3 className="text-sm font-black text-neutral-900">Stock Opname & Penyesuaian</h3>
              <button onClick={() => setShowAdjustmentModal(false)} className="text-neutral-400 hover:text-neutral-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <label className="font-extrabold text-neutral-700 block mb-1">Tipe Penyesuaian</label>
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  {(['IN', 'OUT', 'OPNAME'] as const).map(t => (
                    <button
                      key={t}
                      onClick={() => setAdjustmentType(t)}
                      className={`py-2 rounded-xl font-bold text-[10px] transition cursor-pointer ${
                        adjustmentType === t ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-600'
                      }`}
                    >
                      {t === 'IN' ? 'Stok Masuk' : t === 'OUT' ? 'Stok Keluar' : 'Opname Fisik'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-extrabold text-neutral-700 block mb-1">Bahan Baku</label>
                <select
                  value={selectedIngredientId}
                  onChange={e => setSelectedIngredientId(e.target.value)}
                  className="w-full p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 font-bold text-neutral-900 focus:outline-none"
                >
                  <option value="">-- Pilih Bahan Baku --</option>
                  {myIngredients.map(i => (
                    <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-extrabold text-neutral-700 block mb-1">Kuantitas</label>
                <input
                  type="number"
                  value={adjustmentQty || ''}
                  onChange={e => setAdjustmentQty(Number(e.target.value))}
                  className="w-full p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 font-mono font-bold text-neutral-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-extrabold text-neutral-700 block mb-1">Catatan Alasan</label>
                <input
                  type="text"
                  placeholder="Contoh: Hasil perhitungan opname mingguan"
                  value={stockAdjNotes}
                  onChange={e => setStockAdjNotes(e.target.value)}
                  className="w-full p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 font-semibold text-neutral-900 focus:outline-none"
                />
              </div>
            </div>

            <button
              onClick={handleProcessAdjustment}
              className="w-full py-3 bg-neutral-900 hover:bg-black text-white font-extrabold text-xs rounded-xl shadow-xs transition cursor-pointer mt-2"
            >
              Proses Penyesuaian
            </button>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT EMPLOYEE */}
      {showEmployeeAssignmentModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-[24px] w-full max-w-sm p-5 space-y-3 shadow-xl border border-neutral-100 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
              <h3 className="text-sm font-black text-neutral-900">{editingEmployee ? 'Edit Data Staf' : 'Daftarkan Staf Baru'}</h3>
              <button onClick={() => setShowEmployeeAssignmentModal(false)} className="text-neutral-400 hover:text-neutral-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <label className="font-extrabold text-neutral-700 block mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  value={editEmpName}
                  onChange={e => setEditEmpName(e.target.value)}
                  className="w-full p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 font-bold text-neutral-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-extrabold text-neutral-700 block mb-1">Username Login</label>
                <input
                  type="text"
                  value={editEmpUsername}
                  onChange={e => setEditEmpUsername(e.target.value)}
                  className="w-full p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 font-bold text-neutral-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-extrabold text-neutral-700 block mb-1">Peran / Role</label>
                <select
                  value={editEmpRole}
                  onChange={e => setEditEmpRole(e.target.value as Role)}
                  className="w-full p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 font-bold text-neutral-900 focus:outline-none"
                >
                  <option value="cashier">Kasir (Cashier)</option>
                  <option value="warehouse">Staf Gudang (Warehouse)</option>
                  <option value="barista">Barista / Kitchen</option>
                </select>
              </div>

              <div>
                <label className="font-extrabold text-neutral-700 block mb-1">Jadwal Jam Kerja Shift</label>
                <select
                  value={editEmpShift}
                  onChange={e => setEditEmpShift(e.target.value)}
                  className="w-full p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 font-bold text-neutral-900 focus:outline-none"
                >
                  <option value="08:00 - 16:00">08:00 - 16:00 (Shift 1)</option>
                  <option value="12:00 - 20:00">12:00 - 20:00 (Shift 2)</option>
                  <option value="16:00 - 00:00">16:00 - 00:00 (Shift 3)</option>
                </select>
              </div>
            </div>

            <button
              onClick={handleSaveEmployee}
              className="w-full py-3 bg-neutral-900 hover:bg-black text-white font-extrabold text-xs rounded-xl shadow-xs transition cursor-pointer mt-2"
            >
              Simpan Data Staf
            </button>
          </div>
        </div>
      )}

      {/* MODAL: PAYROLL REVIEW / ADJUSTMENT */}
      {selectedSlip && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-[24px] w-full max-w-sm p-5 space-y-3 shadow-xl border border-neutral-100">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
              <h3 className="text-sm font-black text-neutral-900">Review Slip Gaji - {selectedSlip.userName}</h3>
              <button onClick={() => setSelectedSlip(null)} className="text-neutral-400 hover:text-neutral-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-neutral-50">
                <span className="text-neutral-500">Gaji Pokok:</span>
                <span className="font-mono font-bold">Rp {selectedSlip.baseSalary.toLocaleString('id-ID')}</span>
              </div>

              <div>
                <label className="font-bold text-neutral-700 block mb-1">Bonus (Rp)</label>
                <input
                  type="number"
                  value={editBonus}
                  onChange={e => setEditBonus(Number(e.target.value))}
                  className="w-full p-2 bg-neutral-50 rounded-xl border border-neutral-200 font-mono font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-neutral-700 block mb-1">Potongan (Rp)</label>
                <input
                  type="number"
                  value={editDeductions}
                  onChange={e => setEditDeductions(Number(e.target.value))}
                  className="w-full p-2 bg-neutral-50 rounded-xl border border-neutral-200 font-mono font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-neutral-700 block mb-1">Penyesuaian Manual (Rp)</label>
                <input
                  type="number"
                  value={adjustmentAmount}
                  onChange={e => setAdjustmentAmount(Number(e.target.value))}
                  className="w-full p-2 bg-neutral-50 rounded-xl border border-neutral-200 font-mono font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-neutral-700 block mb-1">Catatan Penyesuaian</label>
                <input
                  type="text"
                  placeholder="Alasan penyesuaian..."
                  value={adjustmentNotes}
                  onChange={e => setAdjustmentNotes(e.target.value)}
                  className="w-full p-2 bg-neutral-50 rounded-xl border border-neutral-200 font-semibold"
                />
              </div>
            </div>

            <button
              onClick={handleUpdateAdjustment}
              className="w-full py-3 bg-neutral-900 hover:bg-black text-white font-extrabold text-xs rounded-xl shadow-xs transition cursor-pointer mt-2"
            >
              Simpan Perubahan Slip
            </button>
          </div>
        </div>
      )}

      {/* MODAL: PAYROLL PAYMENT */}
      {showPaymentModal && selectedSlipForPayment && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-[24px] w-full max-w-sm p-5 space-y-3 shadow-xl border border-neutral-100">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
              <h3 className="text-sm font-black text-neutral-900">Proses Pembayaran Gaji</h3>
              <button onClick={() => setShowPaymentModal(false)} className="text-neutral-400 hover:text-neutral-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="bg-neutral-50 p-3 rounded-2xl">
                <span className="text-[10px] text-neutral-400 font-bold block">Penerima & Total Gaji:</span>
                <span className="font-extrabold text-sm text-neutral-900 block">{selectedSlipForPayment.userName}</span>
                <span className="font-mono font-black text-emerald-700 text-sm block mt-0.5">
                  Rp {selectedSlipForPayment.totalSalary.toLocaleString('id-ID')}
                </span>
              </div>

              <div>
                <label className="font-extrabold text-neutral-700 block mb-1">Metode Pembayaran</label>
                <select
                  value={payMethod}
                  onChange={e => setPayMethod(e.target.value as any)}
                  className="w-full p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 font-bold text-neutral-900 focus:outline-none"
                >
                  <option value="Cash">💵 Tunai / Cash</option>
                  <option value="Bank Transfer">🏦 Transfer Bank</option>
                </select>
              </div>

              <div>
                <label className="font-extrabold text-neutral-700 block mb-1">Tanggal Bayar</label>
                <input
                  type="date"
                  value={payDate}
                  onChange={e => setPayDate(e.target.value)}
                  className="w-full p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 font-bold text-neutral-900 focus:outline-none"
                />
              </div>
            </div>

            <button
              onClick={handleProcessSalaryPayment}
              className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs rounded-xl shadow-xs transition cursor-pointer mt-2"
            >
              Konfirmasi & Bayar Gaji
            </button>
          </div>
        </div>
      )}

      {/* DETAIL MODAL: PURCHASE */}
      {selectedPurchaseDetail && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-[24px] w-full max-w-sm p-5 space-y-3 shadow-xl border border-neutral-100 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
              <h3 className="text-sm font-black text-neutral-900">Rincian Pembelian Stok</h3>
              <button onClick={() => setSelectedPurchaseDetail(null)} className="text-neutral-400 hover:text-neutral-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-neutral-500">Nama Bahan:</span>
                <span className="font-bold text-neutral-900">{selectedPurchaseDetail.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Jumlah:</span>
                <span className="font-bold text-neutral-900">{selectedPurchaseDetail.qty} {selectedPurchaseDetail.unit}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Total Biaya:</span>
                <span className="font-mono font-black text-emerald-700">Rp {selectedPurchaseDetail.cost.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Operator:</span>
                <span className="font-bold text-neutral-900">{selectedPurchaseDetail.operatorName}</span>
              </div>

              {/* Transaction Proof Attachment */}
              {selectedPurchaseDetail.receiptPhoto ? (
                <div className="space-y-1 pt-2 border-t border-neutral-100">
                  <span className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider block">Bukti Transaksi / Nota:</span>
                  <div className="relative rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-100 aspect-video max-h-48 flex items-center justify-center">
                    <img
                      src={selectedPurchaseDetail.receiptPhoto}
                      alt="Bukti Transaksi"
                      className="w-full h-full object-contain cursor-zoom-in"
                      referrerPolicy="no-referrer"
                      onClick={() => setLightboxImage(selectedPurchaseDetail.receiptPhoto || null)}
                    />
                  </div>
                </div>
              ) : (
                <div className="pt-2 border-t border-neutral-100 text-[10px] text-neutral-400 italic">
                  Tidak ada lampiran foto bukti.
                </div>
              )}
            </div>

            <button
              onClick={() => setSelectedPurchaseDetail(null)}
              className="w-full py-2.5 bg-neutral-900 text-white font-extrabold text-xs rounded-xl transition mt-2 cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* DETAIL MODAL: EXPENSE */}
      {selectedExpenseDetail && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-[24px] w-full max-w-sm p-5 space-y-3 shadow-xl border border-neutral-100 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
              <h3 className="text-sm font-black text-neutral-900">Rincian Pengeluaran</h3>
              <button onClick={() => setSelectedExpenseDetail(null)} className="text-neutral-400 hover:text-neutral-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-neutral-500">Kategori:</span>
                <span className="font-bold text-neutral-900">{selectedExpenseDetail.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Nominal:</span>
                <span className="font-mono font-black text-rose-700">Rp {selectedExpenseDetail.amount.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Catatan:</span>
                <span className="font-bold text-neutral-900">{selectedExpenseDetail.notes}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Status:</span>
                <span className="font-bold text-emerald-700 uppercase">{selectedExpenseDetail.status}</span>
              </div>

              {/* Transaction Proof Attachment */}
              {selectedExpenseDetail.receiptPhoto ? (
                <div className="space-y-1 pt-2 border-t border-neutral-100">
                  <span className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider block">Bukti Transaksi / Nota:</span>
                  <div className="relative rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-100 aspect-video max-h-48 flex items-center justify-center">
                    <img
                      src={selectedExpenseDetail.receiptPhoto}
                      alt="Bukti Transaksi"
                      className="w-full h-full object-contain cursor-zoom-in"
                      referrerPolicy="no-referrer"
                      onClick={() => setLightboxImage(selectedExpenseDetail.receiptPhoto || null)}
                    />
                  </div>
                </div>
              ) : (
                <div className="pt-2 border-t border-neutral-100 text-[10px] text-neutral-400 italic">
                  Tidak ada lampiran foto bukti.
                </div>
              )}
            </div>

            <button
              onClick={() => setSelectedExpenseDetail(null)}
              className="w-full py-2.5 bg-neutral-900 text-white font-extrabold text-xs rounded-xl transition mt-2 cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* GLOBAL LIGHTBOX MODAL FOR PROOF IMAGES */}
      {lightboxImage && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full p-4 space-y-3 shadow-2xl relative">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
              <span className="font-extrabold text-xs text-neutral-900 flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-purple-600" />
                <span>Pratinjau Bukti Transaksi</span>
              </span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="p-1 text-neutral-400 hover:text-neutral-800 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[70vh] overflow-auto bg-neutral-100 rounded-2xl flex items-center justify-center p-2 border border-neutral-200">
              <img
                src={lightboxImage}
                alt="Bukti Transaksi Full"
                className="max-w-full max-h-full object-contain rounded-lg"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="flex justify-end pt-1 text-[11px]">
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="px-4 py-1.5 bg-neutral-900 text-white font-bold rounded-xl cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SALARY SETTING MODAL */}
      {showSalarySettingModal && selectedEmployeeForSalary && (
        <SalarySettingModal
          isOpen={showSalarySettingModal}
          onClose={() => {
            setShowSalarySettingModal(false);
            setSelectedEmployeeForSalary(null);
          }}
          employee={selectedEmployeeForSalary}
          currentRule={salaryRules.find(r => r.userId === selectedEmployeeForSalary.id)}
          onSave={(rule, userUpdates) => {
            addSalaryRule(rule);
            updateUser(rule.userId, userUpdates);
            alert(`Konfigurasi gaji & operasional karyawan "${selectedEmployeeForSalary.name}" berhasil diperbarui!`);
            setShowSalarySettingModal(false);
            setSelectedEmployeeForSalary(null);
          }}
          shifts={shifts}
        />
      )}

    </div>
  );
}

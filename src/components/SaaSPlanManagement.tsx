/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useStateContext } from '../context/StateContext';
import { SubscriptionPlan, PlanFeatureLimits, TenantCompany } from '../types';
import { 
  Plus, Edit2, Copy, Trash2, ArrowUp, ArrowDown, Check, X, 
  ShieldAlert, Users, Layers, Zap, HardDrive, RefreshCw, 
  AlertTriangle, Eye, CheckCircle2, ChevronRight, Sliders, 
  DollarSign, Clock, HelpCircle, FileText, Sparkles, Building2, 
  Store, Package, UserCheck, Lock, Globe, Radio, AlertCircle,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SaaSPlanManagementProps {
  onShowToast: (msg: string) => void;
}

const DEFAULT_LIMITS: PlanFeatureLimits = {
  maxBrands: 1,
  maxBranches: 2,
  maxWarehouses: 1,
  maxEmployees: 5,
  storageLimitGb: 2,
  maxMonthlyTransactions: 5000,
  maxMonthlyApiRequests: 10000,
  qrOrdering: true,
  biAnalytics: false,
  advancedPayroll: false,
  customReceipt: true,
  multiWarehouse: false,
  apiAccess: false,
  whiteLabeling: false,
  posAdvanced: true,
  inventoryManagement: true,
  aiFeatures: false
};

export default function SaaSPlanManagement({ onShowToast }: SaaSPlanManagementProps) {
  const { 
    subscriptionPlans, 
    tenants, 
    addSubscriptionPlan, 
    updateSubscriptionPlan, 
    deleteSubscriptionPlan,
    reorderSubscriptionPlans,
    duplicateSubscriptionPlan,
    bulkMigrateTenantsPlan,
    updateTenantPlan
  } = useStateContext();

  // Filters & State
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'archived'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  
  // Migration Drawer/Modal state
  const [managingTenantsPlan, setManagingTenantsPlan] = useState<SubscriptionPlan | null>(null);
  const [targetMigrationPlanId, setTargetMigrationPlanId] = useState<string>('');

  // Deletion Safety Modal state
  const [deletingPlanTarget, setDeletingPlanTarget] = useState<SubscriptionPlan | null>(null);
  const [deletionWarningError, setDeletionWarningError] = useState<string | null>(null);

  // Form State for Create/Edit Modal
  const [formData, setFormData] = useState<Omit<SubscriptionPlan, 'id'>>({
    name: '',
    description: '',
    priceMonthly: 0,
    priceYearly: 0,
    trialDays: 14,
    badge: '',
    isPopular: false,
    status: 'active',
    limits: { ...DEFAULT_LIMITS }
  });

  // Save Confirmation Dialog state
  const [showSaveConfirmModal, setShowSaveConfirmModal] = useState(false);

  // Filtered plans
  const filteredPlans = useMemo(() => {
    return subscriptionPlans.filter(plan => {
      const matchStatus = statusFilter === 'all' || plan.status === statusFilter;
      const matchSearch = plan.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          plan.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchStatus && matchSearch;
    });
  }, [subscriptionPlans, statusFilter, searchQuery]);

  // Open Edit Modal
  const handleOpenEditModal = (plan: SubscriptionPlan) => {
    setEditingPlan(plan);
    setFormData({
      name: plan.name,
      description: plan.description,
      priceMonthly: plan.priceMonthly,
      priceYearly: plan.priceYearly,
      trialDays: plan.trialDays ?? 14,
      badge: plan.badge || '',
      isPopular: !!plan.isPopular,
      status: plan.status || 'active',
      limits: { ...DEFAULT_LIMITS, ...plan.limits }
    });
    setIsCreateModalOpen(true);
  };

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setEditingPlan(null);
    setFormData({
      name: '',
      description: '',
      priceMonthly: 199000,
      priceYearly: 1990000,
      trialDays: 14,
      badge: '',
      isPopular: false,
      status: 'active',
      limits: { ...DEFAULT_LIMITS }
    });
    setIsCreateModalOpen(true);
  };

  // Duplicate Plan
  const handleDuplicatePlan = (planId: string) => {
    const dup = duplicateSubscriptionPlan(planId);
    if (dup) {
      onShowToast(`Paket "${dup.name}" berhasil diduplikasi!`);
    }
  };

  // Reorder Plan (Move up/down)
  const handleMovePlan = (index: number, direction: 'up' | 'down') => {
    const newPlans = [...subscriptionPlans];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newPlans.length) return;
    
    const temp = newPlans[index];
    newPlans[index] = newPlans[targetIndex];
    newPlans[targetIndex] = temp;
    reorderSubscriptionPlans(newPlans);
    onShowToast(`Urutan paket langganan berhasil diperbarui.`);
  };

  // Toggle Plan Status (Active <-> Archived)
  const handleToggleStatus = (plan: SubscriptionPlan) => {
    const nextStatus = plan.status === 'archived' ? 'active' : 'archived';
    updateSubscriptionPlan(plan.id, { status: nextStatus });
    onShowToast(`Status paket "${plan.name}" diubah menjadi ${nextStatus.toUpperCase()}`);
  };

  // Attempt Delete Plan
  const handleInitiateDeletePlan = (plan: SubscriptionPlan) => {
    const assigned = tenants.filter(t => t.planId === plan.id);
    if (assigned.length > 0) {
      setDeletingPlanTarget(plan);
      setDeletionWarningError(
        `Paket "${plan.name}" saat ini sedang digunakan oleh ${assigned.length} perusahaan tenant active. Anda harus memindahkan semua tenant ke paket lain terlebih dahulu sebelum menghapus paket ini.`
      );
    } else {
      setDeletingPlanTarget(plan);
      setDeletionWarningError(null);
    }
  };

  // Confirm Delete Plan
  const handleConfirmDeletePlan = () => {
    if (!deletingPlanTarget) return;
    const res = deleteSubscriptionPlan(deletingPlanTarget.id);
    if (res.success) {
      onShowToast(`Paket "${deletingPlanTarget.name}" berhasil dihapus.`);
      setDeletingPlanTarget(null);
      setDeletionWarningError(null);
    } else {
      setDeletionWarningError(res.error || 'Gagal menghapus paket.');
    }
  };

  // Execute Form Save
  const handleExecuteSavePlan = () => {
    if (!formData.name.trim()) {
      alert('Nama Paket tidak boleh kosong');
      return;
    }

    if (editingPlan) {
      updateSubscriptionPlan(editingPlan.id, formData);
      onShowToast(`Konfigurasi paket "${formData.name}" berhasil diperbarui!`);
    } else {
      addSubscriptionPlan(formData);
      onShowToast(`Paket langganan baru "${formData.name}" berhasil dibuat!`);
    }

    setShowSaveConfirmModal(false);
    setIsCreateModalOpen(false);
  };

  // Execute Bulk Migration
  const handleExecuteBulkMigration = () => {
    if (!managingTenantsPlan || !targetMigrationPlanId) {
      alert('Pilih paket tujuan migrasi!');
      return;
    }
    const targetPlan = subscriptionPlans.find(p => p.id === targetMigrationPlanId);
    if (!targetPlan) return;

    const res = bulkMigrateTenantsPlan(managingTenantsPlan.id, targetMigrationPlanId);
    if (res.success) {
      onShowToast(`Berhasil memindahkan ${res.count} tenant dari "${managingTenantsPlan.name}" ke "${targetPlan.name}".`);
      setManagingTenantsPlan(null);
      setTargetMigrationPlanId('');
    } else {
      alert(res.error || 'Gagal memindahkan tenant.');
    }
  };

  return (
    <div className="space-y-6 w-full">
      
      {/* Header & Main Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-purple-50 text-purple-700 rounded-xl font-bold">
              <Layers className="w-5 h-5" />
            </span>
            <h2 className="text-xl font-extrabold text-neutral-900">Manajemen Paket Langganan & Limit Fitur</h2>
          </div>
          <p className="text-xs text-neutral-500 font-medium mt-1">
            Konfigurasi tier paket SaaS, batasan kuota operasional (brand, cabang, gudang, karyawan, API), sakelar fitur, dan migrasi perusahaan tenant.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {/* Status Filter */}
          <div className="flex bg-neutral-100 p-1 rounded-2xl border border-neutral-200/80 text-xs font-bold">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-xl transition ${statusFilter === 'all' ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-500 hover:text-neutral-900'}`}
            >
              Semua ({subscriptionPlans.length})
            </button>
            <button
              onClick={() => setStatusFilter('active')}
              className={`px-3 py-1.5 rounded-xl transition ${statusFilter === 'active' ? 'bg-white text-emerald-800 shadow-xs' : 'text-neutral-500 hover:text-neutral-900'}`}
            >
              Aktif ({subscriptionPlans.filter(p => p.status !== 'archived').length})
            </button>
            <button
              onClick={() => setStatusFilter('archived')}
              className={`px-3 py-1.5 rounded-xl transition ${statusFilter === 'archived' ? 'bg-white text-amber-800 shadow-xs' : 'text-neutral-500 hover:text-neutral-900'}`}
            >
              Diarsip ({subscriptionPlans.filter(p => p.status === 'archived').length})
            </button>
          </div>

          <button
            onClick={handleOpenCreateModal}
            className="px-4 py-2.5 bg-purple-950 hover:bg-black text-white rounded-2xl text-xs font-bold flex items-center gap-2 transition shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Paket Langganan Baru</span>
          </button>
        </div>
      </div>

      {/* Subscription Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6 w-full">
        {filteredPlans.map((plan, index) => {
          const assignedTenants = tenants.filter(t => t.planId === plan.id);
          const isArchived = plan.status === 'archived';

          return (
            <div
              key={plan.id}
              className={`bg-white rounded-3xl p-6 border ${
                plan.isPopular 
                  ? 'border-purple-600 shadow-lg ring-2 ring-purple-600/20' 
                  : isArchived 
                  ? 'border-neutral-200 bg-neutral-50/50 opacity-80' 
                  : 'border-neutral-200/80 shadow-xs'
              } space-y-4 flex flex-col justify-between relative hover:border-purple-400 transition group`}
            >
              {/* Badges */}
              <div className="flex items-center gap-2 absolute -top-3 left-6">
                {plan.badge && (
                  <span className="bg-purple-900 text-white text-[10px] px-3 py-0.5 rounded-full font-bold uppercase tracking-wider shadow-xs">
                    {plan.badge}
                  </span>
                )}
                {isArchived && (
                  <span className="bg-amber-800 text-white text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider shadow-xs">
                    Arsip
                  </span>
                )}
              </div>

              <div>
                {/* Header Action Controls */}
                <div className="flex items-start justify-between gap-2 pt-1">
                  <div>
                    <h3 className="text-lg font-black text-neutral-900 group-hover:text-purple-900 transition flex items-center gap-1.5">
                      <span>{plan.name}</span>
                    </h3>
                    <p className="text-xs text-neutral-500 font-medium mt-1 line-clamp-2 min-h-[32px]">
                      {plan.description}
                    </p>
                  </div>

                  {/* Ordering arrows */}
                  <div className="flex items-center gap-0.5 bg-neutral-100 p-1 rounded-xl shrink-0 opacity-80 hover:opacity-100">
                    <button
                      disabled={index === 0}
                      onClick={() => handleMovePlan(index, 'up')}
                      className="p-1 text-neutral-500 hover:text-neutral-900 disabled:opacity-30"
                      title="Geser Urutan Ke Kiri/Atas"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      disabled={index === subscriptionPlans.length - 1}
                      onClick={() => handleMovePlan(index, 'down')}
                      className="p-1 text-neutral-500 hover:text-neutral-900 disabled:opacity-30"
                      title="Geser Urutan Ke Kanan/Bawah"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Price Display */}
                <div className="my-4 bg-neutral-50 p-3.5 rounded-2xl border border-neutral-100">
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-black text-neutral-900">
                      Rp {plan.priceMonthly.toLocaleString('id-ID')}
                    </span>
                    <span className="text-xs text-neutral-400 font-medium">/ bulan</span>
                  </div>
                  {plan.priceYearly > 0 && (
                    <p className="text-[11px] text-purple-700 font-semibold mt-1">
                      Rp {plan.priceYearly.toLocaleString('id-ID')} / tahun (Hemat ~{Math.round(100 - (plan.priceYearly / (plan.priceMonthly * 12)) * 100)}%)
                    </p>
                  )}
                  {plan.trialDays && plan.trialDays > 0 ? (
                    <span className="inline-block mt-1.5 text-[10px] font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-md">
                      Free Trial {plan.trialDays} Hari
                    </span>
                  ) : null}
                </div>

                {/* Quota Limits List */}
                <div className="space-y-2 border-t border-b border-neutral-100 py-3.5 text-xs font-medium">
                  <div className="flex justify-between items-center">
                    <span className="text-neutral-500 flex items-center gap-1"><Store className="w-3.5 h-3.5" /> Max Brand:</span>
                    <span className="font-bold text-neutral-900">{plan.limits.maxBrands === -1 ? 'Unlimited' : `${plan.limits.maxBrands} Brand`}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-neutral-500 flex items-center gap-1"><Building2 className="w-3.5 h-3.5" /> Max Cabang:</span>
                    <span className="font-bold text-neutral-900">{plan.limits.maxBranches === -1 ? 'Unlimited' : `${plan.limits.maxBranches} Cabang`}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-neutral-500 flex items-center gap-1"><Package className="w-3.5 h-3.5" /> Max Gudang:</span>
                    <span className="font-bold text-neutral-900">{plan.limits.maxWarehouses === -1 ? 'Unlimited' : `${plan.limits.maxWarehouses} Gudang`}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-neutral-500 flex items-center gap-1"><Users className="w-3.5 h-3.5" /> Max Karyawan:</span>
                    <span className="font-bold text-neutral-900">{plan.limits.maxEmployees === -1 ? 'Unlimited' : `${plan.limits.maxEmployees} Orang`}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-neutral-500 flex items-center gap-1"><HardDrive className="w-3.5 h-3.5" /> Quota Cloud Storage:</span>
                    <span className="font-bold text-neutral-900">{plan.limits.storageLimitGb} GB</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-neutral-500 flex items-center gap-1"><Sliders className="w-3.5 h-3.5" /> Max Transaksi/Bln:</span>
                    <span className="font-bold text-neutral-900">{plan.limits.maxMonthlyTransactions === -1 ? 'Unlimited' : `${plan.limits.maxMonthlyTransactions.toLocaleString('id-ID')} TRX`}</span>
                  </div>
                </div>

                {/* Features Checklist Grid */}
                <div className="pt-3 space-y-2 text-xs">
                  <p className="font-bold text-neutral-900">Sakelar Fitur Tier:</p>
                  <div className="grid grid-cols-2 gap-1 text-[11px]">
                    <span className={plan.limits.posAdvanced !== false ? 'text-emerald-700 font-bold' : 'text-neutral-300 line-through'}>
                      {plan.limits.posAdvanced !== false ? '✓' : '✕'} POS Kasir
                    </span>
                    <span className={plan.limits.inventoryManagement !== false ? 'text-emerald-700 font-bold' : 'text-neutral-300 line-through'}>
                      {plan.limits.inventoryManagement !== false ? '✓' : '✕'} Inventory BOM
                    </span>
                    <span className={plan.limits.qrOrdering ? 'text-emerald-700 font-bold' : 'text-neutral-300 line-through'}>
                      {plan.limits.qrOrdering ? '✓' : '✕'} QR Self Order
                    </span>
                    <span className={plan.limits.biAnalytics ? 'text-emerald-700 font-bold' : 'text-neutral-300 line-through'}>
                      {plan.limits.biAnalytics ? '✓' : '✕'} BI Analytics
                    </span>
                    <span className={plan.limits.advancedPayroll ? 'text-emerald-700 font-bold' : 'text-neutral-300 line-through'}>
                      {plan.limits.advancedPayroll ? '✓' : '✕'} Multi Payroll
                    </span>
                    <span className={plan.limits.multiWarehouse ? 'text-emerald-700 font-bold' : 'text-neutral-300 line-through'}>
                      {plan.limits.multiWarehouse ? '✓' : '✕'} Transfer Stock
                    </span>
                    <span className={plan.limits.apiAccess ? 'text-emerald-700 font-bold' : 'text-neutral-300 line-through'}>
                      {plan.limits.apiAccess ? '✓' : '✕'} REST API
                    </span>
                    <span className={plan.limits.whiteLabeling ? 'text-emerald-700 font-bold' : 'text-neutral-300 line-through'}>
                      {plan.limits.whiteLabeling ? '✓' : '✕'} White Label
                    </span>
                    <span className={plan.limits.aiFeatures ? 'text-emerald-700 font-bold' : 'text-neutral-300 line-through'}>
                      {plan.limits.aiFeatures ? '✓' : '✕'} Smart AI Engine
                    </span>
                  </div>
                </div>
              </div>

              {/* Subscribed Tenants Badge & Action Button Footer */}
              <div className="pt-4 space-y-3 border-t border-neutral-100">
                <button
                  onClick={() => {
                    setManagingTenantsPlan(plan);
                    setTargetMigrationPlanId('');
                  }}
                  className="w-full p-2.5 bg-neutral-50 hover:bg-purple-50 hover:border-purple-200 rounded-2xl border border-neutral-200/80 text-xs font-bold text-neutral-800 hover:text-purple-900 flex items-center justify-between transition"
                >
                  <span className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-purple-600" />
                    <span>Terdaftar: <strong className="text-purple-900">{assignedTenants.length} Tenant</strong></span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleOpenEditModal(plan)}
                    className="py-2.5 bg-purple-950 hover:bg-black text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit Config</span>
                  </button>

                  <div className="flex gap-1">
                    <button
                      onClick={() => handleDuplicatePlan(plan.id)}
                      className="flex-1 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-xl text-xs font-bold transition flex items-center justify-center"
                      title="Duplikat Konfigurasi Paket"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleToggleStatus(plan)}
                      className="flex-1 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-xl text-xs font-bold transition flex items-center justify-center"
                      title={isArchived ? "Aktifkan Paket" : "Arsipkan Paket"}
                    >
                      <FileText className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleInitiateDeletePlan(plan)}
                      className="flex-1 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-bold transition flex items-center justify-center"
                      title="Hapus Paket Safe"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* CREATE & EDIT CONFIGURATION MODAL (WITH LIVE PREVIEW) */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl max-w-5xl w-full p-6 sm:p-8 shadow-2xl my-8 space-y-6 max-h-[90vh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
                <div>
                  <h3 className="text-xl font-extrabold text-neutral-900">
                    {editingPlan ? `Edit Konfigurasi Paket: ${editingPlan.name}` : 'Buat Paket Langganan Baru'}
                  </h3>
                  <p className="text-xs text-neutral-500 font-medium">
                    Sesuaikan nama, harga, limit kuota, dan sakelar fitur tier SaaS secara real-time.
                  </p>
                </div>
                <button
                  onClick={() => setIsCreateModalOpen(false)}
                  className="w-9 h-9 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-600 font-bold transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Two Column Layout: Editor Form vs Real-Time Card Preview */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Left Form Editor (7 cols) */}
                <div className="lg:col-span-7 space-y-6">
                  
                  {/* Section 1: Informasi Dasar & Harga */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-bold text-neutral-900 flex items-center gap-2 border-b border-neutral-100 pb-2">
                      <DollarSign className="w-4 h-4 text-purple-600" />
                      <span>1. Informasi Dasar & Harga Langganan</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2 space-y-1">
                        <label className="text-xs font-bold text-neutral-700">Nama Paket *</label>
                        <input
                          type="text"
                          value={formData.name}
                          onChange={e => setFormData({ ...formData, name: e.target.value })}
                          placeholder="misal: Pro Ultra / Enterprise Franchise"
                          className="w-full px-4 py-2.5 rounded-2xl border border-neutral-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-600"
                        />
                      </div>

                      <div className="sm:col-span-2 space-y-1">
                        <label className="text-xs font-bold text-neutral-700">Deskripsi Singkat</label>
                        <textarea
                          rows={2}
                          value={formData.description}
                          onChange={e => setFormData({ ...formData, description: e.target.value })}
                          placeholder="Deskripsi peruntukan paket..."
                          className="w-full px-4 py-2.5 rounded-2xl border border-neutral-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-600"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-neutral-700">Harga Bulanan (Rp) *</label>
                        <input
                          type="number"
                          min={0}
                          value={formData.priceMonthly}
                          onChange={e => setFormData({ ...formData, priceMonthly: Math.max(0, Number(e.target.value)) })}
                          className="w-full px-4 py-2.5 rounded-2xl border border-neutral-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-600"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-neutral-700">Harga Tahunan (Rp) *</label>
                        <input
                          type="number"
                          min={0}
                          value={formData.priceYearly}
                          onChange={e => setFormData({ ...formData, priceYearly: Math.max(0, Number(e.target.value)) })}
                          className="w-full px-4 py-2.5 rounded-2xl border border-neutral-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-600"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-neutral-700">Durasi Trial (Hari)</label>
                        <input
                          type="number"
                          min={0}
                          value={formData.trialDays ?? 0}
                          onChange={e => setFormData({ ...formData, trialDays: Math.max(0, Number(e.target.value)) })}
                          className="w-full px-4 py-2.5 rounded-2xl border border-neutral-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-600"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-neutral-700">Badge Text (Opsional)</label>
                        <input
                          type="text"
                          value={formData.badge || ''}
                          onChange={e => setFormData({ ...formData, badge: e.target.value })}
                          placeholder="misal: POPULAR / REKOMENDASI"
                          className="w-full px-4 py-2.5 rounded-2xl border border-neutral-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-600"
                        />
                      </div>

                      <div className="sm:col-span-2 flex items-center justify-between p-3 bg-neutral-50 rounded-2xl border border-neutral-200/80">
                        <div>
                          <p className="text-xs font-bold text-neutral-900">Tandai Sebagai Paket Populer (Highlight)</p>
                          <p className="text-[11px] text-neutral-500">Menambahkan garis tepi bercahaya dan warna menonjol pada card preview</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={!!formData.isPopular}
                          onChange={e => setFormData({ ...formData, isPopular: e.target.checked })}
                          className="w-5 h-5 text-purple-600 rounded-md focus:ring-purple-600"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Limit Quota Operasional */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-bold text-neutral-900 flex items-center gap-2 border-b border-neutral-100 pb-2">
                      <Sliders className="w-4 h-4 text-purple-600" />
                      <span>2. Batas Quota Operasional (Isi -1 untuk Unlimited)</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-neutral-700">Max Multi-Brand</label>
                        <input
                          type="number"
                          value={formData.limits.maxBrands}
                          onChange={e => setFormData({
                            ...formData,
                            limits: { ...formData.limits, maxBrands: Number(e.target.value) }
                          })}
                          className="w-full px-4 py-2.5 rounded-2xl border border-neutral-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-600"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-neutral-700">Max Multi-Cabang Outlet</label>
                        <input
                          type="number"
                          value={formData.limits.maxBranches}
                          onChange={e => setFormData({
                            ...formData,
                            limits: { ...formData.limits, maxBranches: Number(e.target.value) }
                          })}
                          className="w-full px-4 py-2.5 rounded-2xl border border-neutral-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-600"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-neutral-700">Max Gudang Warehouse</label>
                        <input
                          type="number"
                          value={formData.limits.maxWarehouses}
                          onChange={e => setFormData({
                            ...formData,
                            limits: { ...formData.limits, maxWarehouses: Number(e.target.value) }
                          })}
                          className="w-full px-4 py-2.5 rounded-2xl border border-neutral-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-600"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-neutral-700">Max Akun Karyawan</label>
                        <input
                          type="number"
                          value={formData.limits.maxEmployees}
                          onChange={e => setFormData({
                            ...formData,
                            limits: { ...formData.limits, maxEmployees: Number(e.target.value) }
                          })}
                          className="w-full px-4 py-2.5 rounded-2xl border border-neutral-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-600"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-neutral-700">Cloud Storage Quota (GB)</label>
                        <input
                          type="number"
                          min={1}
                          value={formData.limits.storageLimitGb}
                          onChange={e => setFormData({
                            ...formData,
                            limits: { ...formData.limits, storageLimitGb: Math.max(1, Number(e.target.value)) }
                          })}
                          className="w-full px-4 py-2.5 rounded-2xl border border-neutral-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-600"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-neutral-700">Max Transaksi per Bulan</label>
                        <input
                          type="number"
                          value={formData.limits.maxMonthlyTransactions}
                          onChange={e => setFormData({
                            ...formData,
                            limits: { ...formData.limits, maxMonthlyTransactions: Number(e.target.value) }
                          })}
                          className="w-full px-4 py-2.5 rounded-2xl border border-neutral-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-600"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Sakelar Fitur (Feature Checklist Switches) */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-bold text-neutral-900 flex items-center gap-2 border-b border-neutral-100 pb-2">
                      <Zap className="w-4 h-4 text-purple-600" />
                      <span>3. Sakelar Fitur Modul (Enable / Disable)</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-medium">
                      
                      <label className="flex items-center justify-between p-3 bg-neutral-50 rounded-2xl border border-neutral-100 cursor-pointer hover:bg-purple-50/50 transition">
                        <span>POS Kasir & Multi Terminal</span>
                        <input
                          type="checkbox"
                          checked={formData.limits.posAdvanced !== false}
                          onChange={e => setFormData({
                            ...formData,
                            limits: { ...formData.limits, posAdvanced: e.target.checked }
                          })}
                          className="w-4 h-4 text-purple-600 rounded-md focus:ring-purple-600"
                        />
                      </label>

                      <label className="flex items-center justify-between p-3 bg-neutral-50 rounded-2xl border border-neutral-100 cursor-pointer hover:bg-purple-50/50 transition">
                        <span>Inventaris & Repertoar BOM</span>
                        <input
                          type="checkbox"
                          checked={formData.limits.inventoryManagement !== false}
                          onChange={e => setFormData({
                            ...formData,
                            limits: { ...formData.limits, inventoryManagement: e.target.checked }
                          })}
                          className="w-4 h-4 text-purple-600 rounded-md focus:ring-purple-600"
                        />
                      </label>

                      <label className="flex items-center justify-between p-3 bg-neutral-50 rounded-2xl border border-neutral-100 cursor-pointer hover:bg-purple-50/50 transition">
                        <span>Gudang & Transfer Stok</span>
                        <input
                          type="checkbox"
                          checked={!!formData.limits.multiWarehouse}
                          onChange={e => setFormData({
                            ...formData,
                            limits: { ...formData.limits, multiWarehouse: e.target.checked }
                          })}
                          className="w-4 h-4 text-purple-600 rounded-md focus:ring-purple-600"
                        />
                      </label>

                      <label className="flex items-center justify-between p-3 bg-neutral-50 rounded-2xl border border-neutral-100 cursor-pointer hover:bg-purple-50/50 transition">
                        <span>Multi Payroll & Presensi</span>
                        <input
                          type="checkbox"
                          checked={!!formData.limits.advancedPayroll}
                          onChange={e => setFormData({
                            ...formData,
                            limits: { ...formData.limits, advancedPayroll: e.target.checked }
                          })}
                          className="w-4 h-4 text-purple-600 rounded-md focus:ring-purple-600"
                        />
                      </label>

                      <label className="flex items-center justify-between p-3 bg-neutral-50 rounded-2xl border border-neutral-100 cursor-pointer hover:bg-purple-50/50 transition">
                        <span>QR Ordering Pelanggan</span>
                        <input
                          type="checkbox"
                          checked={!!formData.limits.qrOrdering}
                          onChange={e => setFormData({
                            ...formData,
                            limits: { ...formData.limits, qrOrdering: e.target.checked }
                          })}
                          className="w-4 h-4 text-purple-600 rounded-md focus:ring-purple-600"
                        />
                      </label>

                      <label className="flex items-center justify-between p-3 bg-neutral-50 rounded-2xl border border-neutral-100 cursor-pointer hover:bg-purple-50/50 transition">
                        <span>BI Analytics & Laporan Laba</span>
                        <input
                          type="checkbox"
                          checked={!!formData.limits.biAnalytics}
                          onChange={e => setFormData({
                            ...formData,
                            limits: { ...formData.limits, biAnalytics: e.target.checked }
                          })}
                          className="w-4 h-4 text-purple-600 rounded-md focus:ring-purple-600"
                        />
                      </label>

                      <label className="flex items-center justify-between p-3 bg-neutral-50 rounded-2xl border border-neutral-100 cursor-pointer hover:bg-purple-50/50 transition">
                        <span>REST API & Integration</span>
                        <input
                          type="checkbox"
                          checked={!!formData.limits.apiAccess}
                          onChange={e => setFormData({
                            ...formData,
                            limits: { ...formData.limits, apiAccess: e.target.checked }
                          })}
                          className="w-4 h-4 text-purple-600 rounded-md focus:ring-purple-600"
                        />
                      </label>

                      <label className="flex items-center justify-between p-3 bg-neutral-50 rounded-2xl border border-neutral-100 cursor-pointer hover:bg-purple-50/50 transition">
                        <span>White Label Portal</span>
                        <input
                          type="checkbox"
                          checked={!!formData.limits.whiteLabeling}
                          onChange={e => setFormData({
                            ...formData,
                            limits: { ...formData.limits, whiteLabeling: e.target.checked }
                          })}
                          className="w-4 h-4 text-purple-600 rounded-md focus:ring-purple-600"
                        />
                      </label>

                      <label className="flex items-center justify-between p-3 bg-neutral-50 rounded-2xl border border-neutral-100 cursor-pointer hover:bg-purple-50/50 transition">
                        <span>Smart AI Features</span>
                        <input
                          type="checkbox"
                          checked={!!formData.limits.aiFeatures}
                          onChange={e => setFormData({
                            ...formData,
                            limits: { ...formData.limits, aiFeatures: e.target.checked }
                          })}
                          className="w-4 h-4 text-purple-600 rounded-md focus:ring-purple-600"
                        />
                      </label>

                    </div>
                  </div>

                </div>

                {/* Right Column: Interactive Card Live Preview (5 cols) */}
                <div className="lg:col-span-5 space-y-4 bg-neutral-50 p-6 rounded-3xl border border-neutral-200/80 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-bold uppercase tracking-wider text-purple-900 flex items-center gap-1.5">
                        <Eye className="w-4 h-4 text-purple-600" /> Live Interactive Preview Card
                      </span>
                      <span className="text-[10px] bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full font-mono">
                        Realtime Sync
                      </span>
                    </div>

                    {/* Preview Card Shell */}
                    <div className={`bg-white rounded-3xl p-6 border ${formData.isPopular ? 'border-purple-600 shadow-xl ring-2 ring-purple-600/30' : 'border-neutral-200 shadow-md'} space-y-4 relative`}>
                      {formData.badge && (
                        <span className="absolute -top-3 left-6 bg-purple-900 text-white text-[10px] px-3 py-0.5 rounded-full font-bold uppercase tracking-wider shadow-xs">
                          {formData.badge}
                        </span>
                      )}

                      <div>
                        <h4 className="text-xl font-black text-neutral-900">{formData.name || 'Nama Paket'}</h4>
                        <p className="text-xs text-neutral-500 font-medium mt-1 min-h-[32px]">
                          {formData.description || 'Deskripsi paket langganan...'}
                        </p>

                        <div className="my-4 bg-neutral-50 p-3 rounded-2xl border border-neutral-100">
                          <span className="text-2xl font-black text-neutral-900">
                            Rp {formData.priceMonthly.toLocaleString('id-ID')}
                          </span>
                          <span className="text-xs text-neutral-400 font-medium"> / bulan</span>
                          {formData.priceYearly > 0 && (
                            <p className="text-[11px] text-purple-700 font-semibold mt-1">
                              Rp {formData.priceYearly.toLocaleString('id-ID')} / tahun
                            </p>
                          )}
                        </div>

                        {/* Quotas */}
                        <div className="space-y-1.5 border-t border-b border-neutral-100 py-3 text-xs font-medium">
                          <div className="flex justify-between">
                            <span className="text-neutral-500">Maksimal Brand:</span>
                            <span className="font-bold text-neutral-900">{formData.limits.maxBrands === -1 ? 'Unlimited' : `${formData.limits.maxBrands} Brand`}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-neutral-500">Maksimal Cabang:</span>
                            <span className="font-bold text-neutral-900">{formData.limits.maxBranches === -1 ? 'Unlimited' : `${formData.limits.maxBranches} Cabang`}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-neutral-500">Maksimal Gudang:</span>
                            <span className="font-bold text-neutral-900">{formData.limits.maxWarehouses === -1 ? 'Unlimited' : `${formData.limits.maxWarehouses} Gudang`}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-neutral-500">Maksimal Karyawan:</span>
                            <span className="font-bold text-neutral-900">{formData.limits.maxEmployees === -1 ? 'Unlimited' : `${formData.limits.maxEmployees} Karyawan`}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-neutral-500">Cloud Storage:</span>
                            <span className="font-bold text-neutral-900">{formData.limits.storageLimitGb} GB</span>
                          </div>
                        </div>

                        {/* Feature Badges */}
                        <div className="pt-3 space-y-1.5 text-xs">
                          <p className="font-bold text-neutral-900">Fitur Terbuka:</p>
                          <div className="grid grid-cols-2 gap-1 text-[11px]">
                            <span className={formData.limits.posAdvanced !== false ? 'text-emerald-700 font-bold' : 'text-neutral-300'}>✓ Kasir POS</span>
                            <span className={formData.limits.inventoryManagement !== false ? 'text-emerald-700 font-bold' : 'text-neutral-300'}>✓ Inventory BOM</span>
                            <span className={formData.limits.qrOrdering ? 'text-emerald-700 font-bold' : 'text-neutral-300'}>✓ QR Order</span>
                            <span className={formData.limits.biAnalytics ? 'text-emerald-700 font-bold' : 'text-neutral-300'}>✓ BI Analytics</span>
                            <span className={formData.limits.advancedPayroll ? 'text-emerald-700 font-bold' : 'text-neutral-300'}>✓ Payroll</span>
                            <span className={formData.limits.multiWarehouse ? 'text-emerald-700 font-bold' : 'text-neutral-300'}>✓ Transfer Stok</span>
                            <span className={formData.limits.apiAccess ? 'text-emerald-700 font-bold' : 'text-neutral-300'}>✓ REST API</span>
                            <span className={formData.limits.whiteLabeling ? 'text-emerald-700 font-bold' : 'text-neutral-300'}>✓ White Label</span>
                          </div>
                        </div>
                      </div>

                      <button className="w-full py-2.5 bg-purple-950 text-white rounded-xl text-xs font-bold pointer-events-none">
                        Pilih Paket Langganan Ini
                      </button>
                    </div>
                  </div>

                  <p className="text-[11px] text-neutral-400 text-center font-medium mt-4">
                    Tampilan preview ini identik dengan tampilan yang akan dilihat oleh Tenant Owner saat mendaftar atau memutakhirkan langganan.
                  </p>
                </div>

              </div>

              {/* Modal Footer Controls */}
              <div className="flex items-center justify-end gap-3 border-t border-neutral-100 pt-4">
                <button
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-5 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-2xl text-xs font-bold transition"
                >
                  Batal
                </button>
                <button
                  onClick={() => setShowSaveConfirmModal(true)}
                  className="px-6 py-2.5 bg-purple-950 hover:bg-black text-white rounded-2xl text-xs font-bold flex items-center gap-2 transition shadow-md"
                >
                  <Check className="w-4 h-4" />
                  <span>Simpan Konfigurasi Paket</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* SAVE CONFIRMATION DIALOG */}
      <AnimatePresence>
        {showSaveConfirmModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-neutral-900">Konfirmasi Simpan Konfigurasi</h3>
                  <p className="text-xs text-neutral-500 font-medium">
                    Apakah Anda yakin ingin menyimpan paket langganan <strong>"{formData.name}"</strong>?
                  </p>
                </div>
              </div>

              <div className="bg-neutral-50 p-3.5 rounded-2xl border border-neutral-100 text-xs font-medium space-y-1 text-neutral-700">
                <p>• Harga Bulanan: <strong>Rp {formData.priceMonthly.toLocaleString('id-ID')}</strong></p>
                <p>• Limit Brand/Cabang: <strong>{formData.limits.maxBrands} / {formData.limits.maxBranches}</strong></p>
                <p>• Perubahan ini akan langsung menjadi default bagi tenant terdaftar.</p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => setShowSaveConfirmModal(false)}
                  className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-xl text-xs font-bold transition"
                >
                  Batal
                </button>
                <button
                  onClick={handleExecuteSavePlan}
                  className="px-5 py-2 bg-purple-950 hover:bg-black text-white rounded-xl text-xs font-bold transition"
                >
                  Ya, Simpan Paket
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* SUBSCRIBED TENANTS & MIGRATION MODAL */}
      <AnimatePresence>
        {managingTenantsPlan && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
                <div>
                  <h3 className="text-lg font-extrabold text-neutral-900">
                    Daftar Tenant Terdaftar Pada Paket: <span className="text-purple-700">{managingTenantsPlan.name}</span>
                  </h3>
                  <p className="text-xs text-neutral-500 font-medium">
                    Total: {tenants.filter(t => t.planId === managingTenantsPlan.id).length} perusahaan tenant terdaftar.
                  </p>
                </div>
                <button
                  onClick={() => setManagingTenantsPlan(null)}
                  className="w-9 h-9 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-600 font-bold transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Bulk Migration Action Bar */}
              <div className="bg-purple-50 p-4 rounded-2xl border border-purple-200 space-y-3">
                <h4 className="text-xs font-bold text-purple-950 uppercase tracking-wider flex items-center gap-1.5">
                  <RefreshCw className="w-4 h-4 text-purple-700" />
                  <span>Migrasi Masal Semua Tenant Pada Paket Ini</span>
                </h4>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <select
                    value={targetMigrationPlanId}
                    onChange={e => setTargetMigrationPlanId(e.target.value)}
                    className="flex-1 px-4 py-2.5 bg-white rounded-xl border border-purple-300 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-600"
                  >
                    <option value="">-- Pilih Paket Tujuan Migrasi --</option>
                    {subscriptionPlans
                      .filter(p => p.id !== managingTenantsPlan.id)
                      .map(p => (
                        <option key={p.id} value={p.id}>{p.name} (Rp {p.priceMonthly.toLocaleString('id-ID')}/bln)</option>
                      ))}
                  </select>
                  <button
                    disabled={!targetMigrationPlanId}
                    onClick={handleExecuteBulkMigration}
                    className="px-5 py-2.5 bg-purple-950 hover:bg-black disabled:opacity-50 text-white rounded-xl text-xs font-bold transition shrink-0"
                  >
                    Migrasi Masal Sekarang
                  </button>
                </div>
              </div>

              {/* Tenant Table List */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-neutral-800 uppercase">Daftar Perusahaan Tenant Individual</h4>
                
                {tenants.filter(t => t.planId === managingTenantsPlan.id).length === 0 ? (
                  <div className="p-8 text-center bg-neutral-50 rounded-2xl border border-neutral-100 text-neutral-400 text-xs font-medium">
                    Tidak ada perusahaan tenant yang terdaftar pada paket ini saat ini.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-neutral-200">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 font-bold uppercase">
                          <th className="py-3 px-4">Nama Perusahaan</th>
                          <th className="py-3 px-4">Owner & Email</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Pindahkan Paket</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100 font-medium">
                        {tenants.filter(t => t.planId === managingTenantsPlan.id).map(tenant => (
                          <tr key={tenant.id} className="hover:bg-neutral-50">
                            <td className="py-3 px-4 font-bold text-neutral-900">{tenant.name}</td>
                            <td className="py-3 px-4 text-neutral-600">{tenant.ownerName} ({tenant.ownerEmail})</td>
                            <td className="py-3 px-4">
                              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md font-bold text-[10px]">
                                {tenant.status.toUpperCase()}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <select
                                value={tenant.planId}
                                onChange={e => {
                                  updateTenantPlan(tenant.id, e.target.value);
                                  onShowToast(`Paket tenant ${tenant.name} berhasil dipindahkan!`);
                                }}
                                className="px-2.5 py-1 bg-white border border-neutral-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-1 focus:ring-purple-600"
                              >
                                {subscriptionPlans.map(p => (
                                  <option key={p.id} value={p.id}>{p.name}</option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DELETION SAFETY & VALIDATION MODAL */}
      <AnimatePresence>
        {deletingPlanTarget && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-2xl ${deletionWarningError ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-600'} flex items-center justify-center shrink-0`}>
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-neutral-900">
                    {deletionWarningError ? 'Tidak Dapat Menghapus Paket' : 'Konfirmasi Hapus Paket'}
                  </h3>
                  <p className="text-xs text-neutral-500 font-medium">
                    Paket: <strong>{deletingPlanTarget.name}</strong>
                  </p>
                </div>
              </div>

              {deletionWarningError ? (
                <div className="space-y-3">
                  <div className="p-3.5 bg-amber-50 rounded-2xl border border-amber-200 text-amber-900 text-xs font-medium">
                    {deletionWarningError}
                  </div>

                  <button
                    onClick={() => {
                      const planToMigrate = deletingPlanTarget;
                      setDeletingPlanTarget(null);
                      setManagingTenantsPlan(planToMigrate);
                    }}
                    className="w-full py-2.5 bg-purple-950 hover:bg-black text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
                  >
                    <Users className="w-4 h-4" />
                    <span>Buka Panel Migrasi Tenant Sekarang</span>
                  </button>
                </div>
              ) : (
                <p className="text-xs text-neutral-600 font-medium">
                  Apakah Anda yakin ingin menghapus paket langganan ini? Paket tidak memiliki perusahaan tenant terdaftar dan aman untuk dihapus.
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => {
                    setDeletingPlanTarget(null);
                    setDeletionWarningError(null);
                  }}
                  className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-xl text-xs font-bold transition"
                >
                  Batal
                </button>

                {!deletionWarningError && (
                  <button
                    onClick={handleConfirmDeletePlan}
                    className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition"
                  >
                    Hapus Paket Sekarang
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

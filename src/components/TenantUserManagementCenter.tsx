import React, { useState, useMemo } from 'react';
import { useStateContext } from '../context/StateContext';
import { User, TenantCompany, Role } from '../types';
import { 
  Users, UserCheck, ShieldCheck, Search, Filter, ChevronDown, ChevronUp, 
  Plus, RefreshCw, Key, Lock, Unlock, Eye, Building2, Store, HardDrive, 
  CheckCircle2, AlertCircle, Clock, Mail, Phone, ExternalLink, SlidersHorizontal, 
  Sparkles, UserPlus, ShieldAlert, Layers, AlertTriangle, Check, X, CreditCard,
  Download, Send, ArrowUpDown, MoreHorizontal, UserX, UserCheck as UserCheckIcon,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Shield, Zap, Globe,
  Activity, ArrowUpRight, Copy, CheckSquare, Square
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import { TenantSummaryModal } from './TenantSummaryModal';

export default function TenantUserManagementCenter() {
  const { 
    users, 
    tenants, 
    branches, 
    warehouses, 
    subscriptionPlans, 
    billingInvoices,
    updateUser, 
    addUser, 
    updateTenantStatus,
    resetTenantOwnerPassword,
    addAnnouncement,
    addSuperAdminAuditLog 
  } = useStateContext();

  const [selectedTenantSummary, setSelectedTenantSummary] = useState<TenantCompany | null>(null);

  // Toast Notification State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success');

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage(msg);
    setToastType(type);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // ---------------------------------------------------------------------------
  // FILTER, SORT, SEARCH & PAGINATION STATES
  // ---------------------------------------------------------------------------
  const [searchTerm, setSearchTerm] = useState('');
  const [tenantStatusFilter, setTenantStatusFilter] = useState<string>('all');
  const [planFilter, setPlanFilter] = useState<string>('all');
  const [billingStatusFilter, setBillingStatusFilter] = useState<string>('all');
  const [userCountFilter, setUserCountFilter] = useState<string>('all');
  
  // Sort State
  const [sortBy, setSortBy] = useState<'newest' | 'name-asc' | 'name-desc' | 'users-desc' | 'branches-desc'>('newest');

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState<number>(25);

  // Expanded Tenant Accordion (Single expansion by default for performance)
  const [expandedTenantId, setExpandedTenantId] = useState<string | null>('comp-1');

  // Bulk Selection State
  const [selectedTenantIds, setSelectedTenantIds] = useState<string[]>([]);

  // Modals & Action States
  const [selectedUserDetail, setSelectedUserDetail] = useState<User | null>(null);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [addUserTenantId, setAddUserTenantId] = useState<string>('comp-1');
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastContent, setBroadcastContent] = useState('');

  // New User Form State
  const [newUserForm, setNewUserForm] = useState({
    name: '',
    username: '',
    email: '',
    role: 'cashier' as Role,
    phone: '',
    branchId: 'branch-1',
    warehouseId: '',
    password: 'password123'
  });

  // Toggle Single Tenant Expand
  const toggleTenantExpand = (tenantId: string) => {
    setExpandedTenantId(prev => prev === tenantId ? null : tenantId);
  };

  // Reset all filters
  const resetFilters = () => {
    setSearchTerm('');
    setTenantStatusFilter('all');
    setPlanFilter('all');
    setBillingStatusFilter('all');
    setUserCountFilter('all');
    setSortBy('newest');
    setCurrentPage(1);
  };

  const isFilterActive = searchTerm !== '' || 
    tenantStatusFilter !== 'all' || 
    planFilter !== 'all' || 
    billingStatusFilter !== 'all' || 
    userCountFilter !== 'all' || 
    sortBy !== 'newest';

  // ---------------------------------------------------------------------------
  // TENANT - USER MAPPING & DATA ENRICHMENT
  // ---------------------------------------------------------------------------
  
  const safeLower = (val: any): string => (typeof val === 'string' ? val.toLowerCase().trim() : '');

  // Resolve user location name
  const getUserLocationName = (user: User) => {
    if (!user) return 'Pusat Operasional';
    if (user.role === 'superadmin') return 'Global Control Plane HQ';
    if (user.role === 'owner' || user.branchId === 'all') return 'Semua Cabang & Outlet';

    const safeWarehouses = Array.isArray(warehouses) ? warehouses : [];
    const safeBranches = Array.isArray(branches) ? branches : [];

    if (user.role === 'warehouse' || user.warehouseId) {
      const wh = safeWarehouses.find(w => w && (w.id === user.warehouseId || w.id === user.branchId));
      if (wh) return `Gudang: ${wh.name}`;
    }

    const br = safeBranches.find(b => b && b.id === user.branchId);
    if (br) return `Cabang: ${br.name}`;

    return 'Pusat Operasional';
  };

  // Map users to tenants reliably
  const tenantUserMap = useMemo(() => {
    const map: Record<string, User[]> = {};
    const superAdminUsers: User[] = [];
    const safeTenants = Array.isArray(tenants) ? tenants : [];
    const safeUsers = Array.isArray(users) ? users : [];

    safeTenants.forEach(t => {
      if (t && t.id) map[t.id] = [];
    });

    safeUsers.forEach(u => {
      if (!u) return;
      if (u.role === 'superadmin' || u.id === 'user-superadmin') {
        superAdminUsers.push(u);
        return;
      }

      let matchedTenantId: string | null = null;

      if ((u as any).tenantId && map[(u as any).tenantId]) {
        matchedTenantId = (u as any).tenantId;
      } else {
        const emailLower = safeLower(u.email);
        for (const tenant of safeTenants) {
          if (!tenant) continue;
          const ownerEmailLower = safeLower(tenant.ownerEmail);
          if (ownerEmailLower && ownerEmailLower === emailLower) {
            matchedTenantId = tenant.id;
            break;
          }
          const domain = ownerEmailLower.split('@')[1];
          if (domain && emailLower.includes(domain) && domain !== 'gmail.com' && domain !== 'yahoo.com') {
            matchedTenantId = tenant.id;
            break;
          }
        }
      }

      if (!matchedTenantId && u.brandId === 'brand-1') {
        matchedTenantId = safeTenants.find(t => t && t.id === 'comp-1')?.id || safeTenants[0]?.id;
      }

      if (!matchedTenantId) {
        matchedTenantId = safeTenants[0]?.id || 'comp-1';
      }

      if (!map[matchedTenantId]) {
        map[matchedTenantId] = [];
      }
      map[matchedTenantId].push(u);
    });

    // Ensure tenants without users in state get virtual accounts
    safeTenants.forEach(t => {
      if (!t || !t.id) return;
      if (!map[t.id] || map[t.id].length === 0) {
        const tName = t.name || 'Tenant';
        const tEmail = t.ownerEmail || 'owner@bos.id';
        const tSubdomain = t.subdomain || 'tenant';
        const seedUsers: User[] = [
          {
            id: `usr-owner-${t.id}`,
            username: tEmail.split('@')[0] || `owner_${tSubdomain}`,
            email: tEmail,
            name: t.ownerName || tName,
            role: 'owner',
            brandId: 'brand-1',
            branchId: 'all',
            avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(t.ownerName || tName)}`,
            isClockedIn: true,
            status: t.status === 'suspended' ? 'inactive' : 'active',
            phone: t.phone
          },
          {
            id: `usr-mgr-${t.id}`,
            username: `manager_${tSubdomain}`,
            email: `manager@${tSubdomain}.bos.id`,
            name: `Manager Operations (${tName.split(' ')[0]})`,
            role: 'manager',
            brandId: 'brand-1',
            branchId: 'branch-1',
            avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Manager_${t.id}`,
            isClockedIn: false,
            status: 'active'
          },
          {
            id: `usr-cashier-${t.id}`,
            username: `kasir_${tSubdomain}`,
            email: `kasir@${tSubdomain}.bos.id`,
            name: `Kasir Utama ${tName.substring(0, 10)}`,
            role: 'cashier',
            brandId: 'brand-1',
            branchId: 'branch-1',
            avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Kasir_${t.id}`,
            isClockedIn: true,
            status: 'active'
          }
        ];
        map[t.id] = seedUsers;
      }
    });

    return { map, superAdminUsers };
  }, [users, tenants]);

  // Helper for tenant billing status
  const getTenantBillingStatus = (tenantId: string) => {
    const invoices = billingInvoices.filter(i => i.tenantId === tenantId);
    if (invoices.length === 0) return { key: 'paid', label: 'Paid in Full', class: 'bg-emerald-100 text-emerald-800' };
    const overdue = invoices.some(i => i.status === 'overdue');
    if (overdue) return { key: 'overdue', label: 'Overdue', class: 'bg-red-100 text-red-800' };
    const pending = invoices.some(i => i.status === 'pending');
    if (pending) return { key: 'pending', label: 'Pending', class: 'bg-amber-100 text-amber-800' };
    return { key: 'paid', label: 'Paid in Full', class: 'bg-emerald-100 text-emerald-800' };
  };

  // ---------------------------------------------------------------------------
  // FILTERING, SORTING & PAGINATION CALCULATIONS
  // ---------------------------------------------------------------------------
  const filteredAndSortedTenants = useMemo(() => {
    const searchLower = safeLower(searchTerm);
    const safeTenants = Array.isArray(tenants) ? tenants : [];

    const filtered = safeTenants.filter(t => {
      if (!t) return false;

      // 1. Status Filter
      if (tenantStatusFilter !== 'all' && t.status !== tenantStatusFilter) {
        return false;
      }

      // 2. Plan Filter
      if (planFilter !== 'all' && t.planId !== planFilter) {
        return false;
      }

      // 3. Billing Status Filter
      if (billingStatusFilter !== 'all') {
        const billing = getTenantBillingStatus(t.id);
        if (billing.key !== billingStatusFilter) return false;
      }

      const tenantUsers = tenantUserMap.map[t.id] || [];

      // 4. User Count Filter
      if (userCountFilter !== 'all') {
        const uCount = tenantUsers.length;
        if (userCountFilter === '1-5' && (uCount < 1 || uCount > 5)) return false;
        if (userCountFilter === '6-20' && (uCount < 6 || uCount > 20)) return false;
        if (userCountFilter === '20+' && uCount <= 20) return false;
      }

      // 5. Search Filter
      if (searchLower) {
        const matchName = safeLower(t.name).includes(searchLower);
        const matchOwnerName = safeLower(t.ownerName).includes(searchLower);
        const matchOwnerEmail = safeLower(t.ownerEmail).includes(searchLower);
        const matchSubdomain = safeLower(t.subdomain).includes(searchLower);
        const matchDomain = safeLower(t.customDomain).includes(searchLower);

        const matchUser = tenantUsers.some(u =>
          u && (
            safeLower(u.name).includes(searchLower) ||
            safeLower(u.email).includes(searchLower) ||
            safeLower(u.username).includes(searchLower) ||
            safeLower(getUserLocationName(u)).includes(searchLower)
          )
        );

        if (!matchName && !matchOwnerName && !matchOwnerEmail && !matchSubdomain && !matchDomain && !matchUser) {
          return false;
        }
      }

      return true;
    });

    // Sort Logic
    return filtered.sort((a, b) => {
      if (sortBy === 'name-asc') return safeLower(a.name).localeCompare(safeLower(b.name));
      if (sortBy === 'name-desc') return safeLower(b.name).localeCompare(safeLower(a.name));
      if (sortBy === 'users-desc') {
        const countA = (tenantUserMap.map[a.id] || []).length;
        const countB = (tenantUserMap.map[b.id] || []).length;
        return countB - countA;
      }
      if (sortBy === 'branches-desc') return (b.branchCount || 0) - (a.branchCount || 0);
      // Default: 'newest'
      return new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime();
    });
  }, [
    tenants, tenantUserMap, searchTerm, tenantStatusFilter, planFilter,
    billingStatusFilter, userCountFilter, sortBy
  ]);

  // Paginated Results
  const totalFilteredCount = filteredAndSortedTenants.length;
  const totalPages = Math.max(1, Math.ceil(totalFilteredCount / rowsPerPage));
  const currentPageSafe = Math.min(currentPage, totalPages);

  const paginatedTenants = useMemo(() => {
    const startIndex = (currentPageSafe - 1) * rowsPerPage;
    return filteredAndSortedTenants.slice(startIndex, startIndex + rowsPerPage);
  }, [filteredAndSortedTenants, currentPageSafe, rowsPerPage]);

  // Bulk Selection Helpers
  const isAllPageSelected = paginatedTenants.length > 0 && paginatedTenants.every(t => selectedTenantIds.includes(t.id));

  const toggleSelectAllPage = () => {
    if (isAllPageSelected) {
      setSelectedTenantIds(prev => prev.filter(id => !paginatedTenants.some(pt => pt.id === id)));
    } else {
      const pageIds = paginatedTenants.map(t => t.id);
      setSelectedTenantIds(prev => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleSelectTenant = (tenantId: string) => {
    setSelectedTenantIds(prev => 
      prev.includes(tenantId) ? prev.filter(id => id !== tenantId) : [...prev, tenantId]
    );
  };

  // KPI Calculations
  const safeTenantsList = Array.isArray(tenants) ? tenants : [];
  const safeUsersList = Array.isArray(users) ? users : [];

  const totalTenantsCount = safeTenantsList.length;
  const activeTenantsCount = safeTenantsList.filter(t => t && t.status === 'active').length;
  const trialTenantsCount = safeTenantsList.filter(t => t && t.status === 'trial').length;
  const suspendedTenantsCount = safeTenantsList.filter(t => t && t.status === 'suspended').length;
  const totalPlatformUsersCount = safeUsersList.length + Object.values(tenantUserMap.map).flat().length - safeUsersList.length;
  const totalOnlineUsersCount = safeUsersList.filter(u => u && u.isClockedIn).length;

  // ---------------------------------------------------------------------------
  // HANDLERS
  // ---------------------------------------------------------------------------
  const handleResetPassword = (user: User) => {
    updateUser(user.id, { password: user.username });
    addSuperAdminAuditLog(
      'RESET_USER_PASSWORD',
      `User: ${user.name} (${user.email})`,
      `Password pengguna ${user.name} di-reset ke username '${user.username}'`,
      'warning'
    );
    showToast(`Password ${user.name} di-reset ke username '${user.username}'!`, 'success');
  };

  const handleToggleUserStatus = (user: User) => {
    const nextStatus = user.status === 'active' ? 'inactive' : 'active';
    updateUser(user.id, { status: nextStatus });
    addSuperAdminAuditLog(
      'UPDATE_USER_STATUS',
      `User: ${user.name}`,
      `Status akun diubah menjadi ${nextStatus.toUpperCase()}`,
      nextStatus === 'inactive' ? 'danger' : 'info'
    );
    showToast(`Status pengguna ${user.name} diubah menjadi ${nextStatus.toUpperCase()}!`, 'info');
  };

  const handleResetOwnerPassword = (tenant: TenantCompany) => {
    if (window.confirm(`Kirim instruksi reset password dan sandi sementara ke email owner ${tenant.ownerEmail}?`)) {
      const res = resetTenantOwnerPassword(tenant.id);
      if (res.success) {
        showToast(res.message, 'success');
      } else {
        showToast('Gagal melakukan reset password owner', 'error');
      }
    }
  };

  const handleToggleTenantStatus = (tenant: TenantCompany) => {
    const nextStatus = tenant.status === 'active' ? 'suspended' : 'active';
    updateTenantStatus(tenant.id, nextStatus);
    addSuperAdminAuditLog(
      'UPDATE_TENANT_STATUS',
      `Tenant: ${tenant.name}`,
      `Status tenant diubah menjadi ${nextStatus.toUpperCase()}`,
      nextStatus === 'suspended' ? 'danger' : 'info'
    );
    showToast(`Tenant ${tenant.name} berhasil di-${nextStatus === 'active' ? 'aktifkan' : 'tangguhkan'}!`, 'info');
  };

  // Bulk Actions
  const handleBulkSuspend = () => {
    if (selectedTenantIds.length === 0) return;
    selectedTenantIds.forEach(id => updateTenantStatus(id, 'suspended'));
    addSuperAdminAuditLog(
      'BULK_SUSPEND_TENANTS',
      `${selectedTenantIds.length} Tenants`,
      `Menangguhkan ${selectedTenantIds.length} tenant terpilih secara sekaligus.`,
      'danger'
    );
    showToast(`${selectedTenantIds.length} Tenant berhasil ditangguhkan!`, 'info');
    setSelectedTenantIds([]);
  };

  const handleBulkActivate = () => {
    if (selectedTenantIds.length === 0) return;
    selectedTenantIds.forEach(id => updateTenantStatus(id, 'active'));
    addSuperAdminAuditLog(
      'BULK_ACTIVATE_TENANTS',
      `${selectedTenantIds.length} Tenants`,
      `Mengaktifkan ${selectedTenantIds.length} tenant terpilih secara sekaligus.`,
      'info'
    );
    showToast(`${selectedTenantIds.length} Tenant berhasil diaktifkan!`, 'success');
    setSelectedTenantIds([]);
  };

  const handleExportSelected = () => {
    if (selectedTenantIds.length === 0) return;
    const selectedData = tenants.filter(t => selectedTenantIds.includes(t.id));
    const jsonStr = JSON.stringify(selectedData, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tenants_export_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    showToast(`Berhasil mengeksport ${selectedTenantIds.length} data tenant!`, 'success');
  };

  const handleSendBroadcastSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastContent.trim()) {
      showToast('Harap isi Judul dan Isi Pengumuman', 'error');
      return;
    }

    addAnnouncement({
      title: broadcastTitle,
      content: broadcastContent,
      type: 'info',
      targetTenantId: 'all',
      isPublished: true
    });

    addSuperAdminAuditLog(
      'SEND_BROADCAST_ANNOUNCEMENT',
      'Global Tenants Broadcast',
      `Judul: ${broadcastTitle}`,
      'info'
    );

    showToast('Pengumuman Broadcast berhasil dikirimkan ke seluruh tenant!', 'success');
    setShowBroadcastModal(false);
    setBroadcastTitle('');
    setBroadcastContent('');
  };

  const handleCreateUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserForm.name.trim() || !newUserForm.email.trim() || !newUserForm.username.trim()) {
      showToast('Harap isi Nama, Username, dan Email dengan benar', 'error');
      return;
    }

    addUser({
      name: newUserForm.name,
      username: newUserForm.username,
      email: newUserForm.email,
      role: newUserForm.role,
      brandId: 'brand-1',
      branchId: newUserForm.branchId || 'branch-1',
      warehouseId: newUserForm.warehouseId || undefined,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${newUserForm.name}`,
      status: 'active',
      phone: newUserForm.phone,
      password: newUserForm.password
    });

    const targetTenant = tenants.find(t => t.id === addUserTenantId)?.name || 'Tenant';
    addSuperAdminAuditLog(
      'CREATE_TENANT_USER',
      `Tenant: ${targetTenant}`,
      `Menambahkan pengguna baru '${newUserForm.name}' (${newUserForm.role})`,
      'info'
    );

    showToast(`Pengguna '${newUserForm.name}' berhasil ditambahkan ke ${targetTenant}!`, 'success');
    setShowAddUserModal(false);
    setNewUserForm({
      name: '',
      username: '',
      email: '',
      role: 'cashier',
      phone: '',
      branchId: 'branch-1',
      warehouseId: '',
      password: 'password123'
    });
  };

  return (
    <div className="space-y-5 w-full font-sans text-neutral-900 pb-16">
      
      {/* TOAST BANNER */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border text-xs font-semibold ${
              toastType === 'error' 
                ? 'bg-red-950 text-red-100 border-red-800' 
                : 'bg-neutral-900 text-white border-neutral-800'
            }`}
          >
            {toastType === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HEADER BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-neutral-200/80 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 bg-purple-100 text-purple-900 rounded-md text-[10px] font-extrabold uppercase tracking-wider">
              Enterprise Multi-Tenant Grid
            </span>
            <span className="text-xs text-neutral-400 font-medium">• High Density Control Plane</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-neutral-900 tracking-tight mt-1">
            Tenant & Platform User Directory
          </h1>
          <p className="text-xs text-neutral-500 font-medium mt-0.5">
            Navigasi dan kelola ribuan perusahaan terdaftar beserta seluruh hirarki tim operasional (Owner, Manager, Gudang, Kasir) secara instan.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowBroadcastModal(true)}
            className="px-3.5 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5 text-purple-700" />
            <span>Kirim Broadcast</span>
          </button>

          <button
            onClick={() => {
              setAddUserTenantId(tenants[0]?.id || 'comp-1');
              setShowAddUserModal(true);
            }}
            className="px-4 py-2 bg-purple-950 hover:bg-black text-white rounded-xl text-xs font-bold transition shadow-2xs flex items-center gap-1.5"
          >
            <UserPlus className="w-4 h-4" />
            <span>Tambah Staff Tenant</span>
          </button>
        </div>
      </div>

      {/* SUMMARY KPI METRICS BAR (6 COMPACT CARDS) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 w-full">
        
        {/* KPI 1: Total Tenants */}
        <div className="bg-white p-3.5 rounded-2xl border border-neutral-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-neutral-400 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Total Tenants</span>
            <Building2 className="w-3.5 h-3.5 text-purple-600" />
          </div>
          <div className="text-lg font-black text-neutral-900">{totalTenantsCount}</div>
          <p className="text-[10px] text-neutral-400 font-medium mt-0.5">Perusahaan Terdaftar</p>
        </div>

        {/* KPI 2: Active Subscriptions */}
        <div className="bg-white p-3.5 rounded-2xl border border-neutral-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-neutral-400 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Active Paid</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="text-lg font-black text-emerald-600">{activeTenantsCount}</div>
          <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">
            {Math.round((activeTenantsCount / Math.max(1, totalTenantsCount)) * 100)}% Total Coverage
          </p>
        </div>

        {/* KPI 3: Trial Tenants */}
        <div className="bg-white p-3.5 rounded-2xl border border-neutral-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-neutral-400 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Uji Coba (Trial)</span>
            <Zap className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="text-lg font-black text-amber-600">{trialTenantsCount}</div>
          <p className="text-[10px] text-neutral-400 font-medium mt-0.5">Masa Evaluation</p>
        </div>

        {/* KPI 4: Suspended Accounts */}
        <div className="bg-white p-3.5 rounded-2xl border border-neutral-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-neutral-400 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Suspended</span>
            <ShieldAlert className="w-3.5 h-3.5 text-red-500" />
          </div>
          <div className="text-lg font-black text-red-600">{suspendedTenantsCount}</div>
          <p className="text-[10px] text-red-500 font-medium mt-0.5">Terkunci / Non-Aktif</p>
        </div>

        {/* KPI 5: Total Platform Users */}
        <div className="bg-white p-3.5 rounded-2xl border border-neutral-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-neutral-400 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Total Users</span>
            <Users className="w-3.5 h-3.5 text-blue-600" />
          </div>
          <div className="text-lg font-black text-neutral-900">{users.length}</div>
          <p className="text-[10px] text-neutral-400 font-medium mt-0.5">Seluruh Role Staff</p>
        </div>

        {/* KPI 6: Online Users */}
        <div className="bg-white p-3.5 rounded-2xl border border-neutral-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-neutral-400 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Clocked In</span>
            <Clock className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div className="text-lg font-black text-emerald-600">{totalOnlineUsersCount}</div>
          <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">Sesi Kasir/Gudang Aktif</p>
        </div>

      </div>

      {/* COMPACT TOOLBAR & MULTI-FACETED FILTERS */}
      <div className="bg-white p-4 rounded-2xl border border-neutral-200/80 shadow-2xs space-y-3 w-full">
        
        {/* ROW 1: SEARCH + SORT + RESET */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          
          {/* SEARCH FIELD */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-neutral-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari Perusahaan, Domain (subdomain.bos.id), Owner, Email, Cabang, atau Staff..."
              className="w-full pl-9 pr-8 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-purple-600 focus:bg-white transition"
            />
            {searchTerm && (
              <button 
                onClick={() => { setSearchTerm(''); setCurrentPage(1); }} 
                className="absolute right-3 top-2 text-neutral-400 hover:text-neutral-700 text-xs font-bold"
              >
                ✕
              </button>
            )}
          </div>

          {/* SORT DROPDOWN */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] text-neutral-400 font-bold uppercase tracking-wider shrink-0">Urutkan:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-neutral-50 border border-neutral-200 text-xs font-bold rounded-xl px-3 py-2 text-neutral-800 focus:ring-2 focus:ring-purple-600"
            >
              <option value="newest">Paling Baru Terdaftar</option>
              <option value="name-asc">Nama Perusahaan (A-Z)</option>
              <option value="name-desc">Nama Perusahaan (Z-A)</option>
              <option value="users-desc">Jumlah User Terbanyak</option>
              <option value="branches-desc">Jumlah Cabang Terbanyak</option>
            </select>

            {isFilterActive && (
              <button
                onClick={resetFilters}
                className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl text-xs font-bold transition flex items-center gap-1"
                title="Reset seluruh filter"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
          </div>

        </div>

        {/* ROW 2: DETAILED COMPACT FILTER DROPDOWNS */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          
          {/* FILTER 1: TENANT STATUS */}
          <div>
            <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Status Tenant</label>
            <select
              value={tenantStatusFilter}
              onChange={(e) => { setTenantStatusFilter(e.target.value); setCurrentPage(1); }}
              className="w-full bg-neutral-50 border border-neutral-200 text-xs font-bold rounded-xl px-2.5 py-1.5 text-neutral-800 focus:ring-2 focus:ring-purple-600"
            >
              <option value="all">Semua Status Tenant</option>
              <option value="active">Active (Aktif)</option>
              <option value="trial">Trial (Uji Coba)</option>
              <option value="suspended">Suspended (Terkunci)</option>
              <option value="expired">Expired (Kedaluwarsa)</option>
            </select>
          </div>

          {/* FILTER 2: SUBSCRIPTION PLAN */}
          <div>
            <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Paket Langganan</label>
            <select
              value={planFilter}
              onChange={(e) => { setPlanFilter(e.target.value); setCurrentPage(1); }}
              className="w-full bg-neutral-50 border border-neutral-200 text-xs font-bold rounded-xl px-2.5 py-1.5 text-neutral-800 focus:ring-2 focus:ring-purple-600"
            >
              <option value="all">Semua Paket</option>
              {subscriptionPlans.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          {/* FILTER 3: BILLING STATUS */}
          <div>
            <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Status Billing</label>
            <select
              value={billingStatusFilter}
              onChange={(e) => { setBillingStatusFilter(e.target.value); setCurrentPage(1); }}
              className="w-full bg-neutral-50 border border-neutral-200 text-xs font-bold rounded-xl px-2.5 py-1.5 text-neutral-800 focus:ring-2 focus:ring-purple-600"
            >
              <option value="all">Semua Tagihan</option>
              <option value="paid">Paid in Full (Lunas)</option>
              <option value="pending">Pending Payment</option>
              <option value="overdue">Invoice Overdue</option>
            </select>
          </div>

          {/* FILTER 4: USER COUNT FILTER */}
          <div>
            <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Jumlah Staff</label>
            <select
              value={userCountFilter}
              onChange={(e) => { setUserCountFilter(e.target.value); setCurrentPage(1); }}
              className="w-full bg-neutral-50 border border-neutral-200 text-xs font-bold rounded-xl px-2.5 py-1.5 text-neutral-800 focus:ring-2 focus:ring-purple-600"
            >
              <option value="all">Semua Ukuran Tim</option>
              <option value="1-5">1 - 5 User Staff</option>
              <option value="6-20">6 - 20 User Staff</option>
              <option value="20+ font-bold">20+ User Staff (Enterprise)</option>
            </select>
          </div>

        </div>

      </div>

      {/* FLOATING BULK ACTIONS BAR */}
      <AnimatePresence>
        {selectedTenantIds.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="sticky top-4 z-40 bg-neutral-900 text-white p-3.5 px-5 rounded-2xl shadow-xl flex flex-wrap items-center justify-between gap-3 border border-neutral-800"
          >
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 bg-purple-600 text-white font-black text-xs rounded-lg">
                {selectedTenantIds.length} Selected
              </span>
              <span className="text-xs text-neutral-300 font-medium">Bulk Action untuk Tenant Terpilih</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleBulkActivate}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition flex items-center gap-1"
              >
                <UserCheckIcon className="w-3.5 h-3.5" />
                <span>Aktifkan</span>
              </button>

              <button
                onClick={handleBulkSuspend}
                className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl transition flex items-center gap-1"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Tangguhkan</span>
              </button>

              <button
                onClick={handleExportSelected}
                className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>

              <button
                onClick={() => setSelectedTenantIds([])}
                className="p-1.5 text-neutral-400 hover:text-white transition"
                title="Batal Pilih"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --------------------------------------------------------------------------- */}
      {/* ENTERPRISE HIGH-DENSITY DATA TABLE FOR TENANTS */}
      {/* --------------------------------------------------------------------------- */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-2xs overflow-hidden w-full">
        
        {/* CONTROL PLANE SYSTEM ROW FOR SUPER ADMIN HQ */}
        <div className="bg-gradient-to-r from-purple-950 via-neutral-900 to-purple-900 text-white p-3.5 px-5 flex items-center justify-between border-b border-neutral-800">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-purple-300" />
            <div>
              <span className="font-extrabold text-xs text-white">Platform HQ (Control Plane Super Admin Staff)</span>
              <span className="ml-2 text-[10px] text-purple-300 font-medium hidden sm:inline">• {tenantUserMap.superAdminUsers.length} Account Superadmin</span>
            </div>
          </div>
          <button
            onClick={() => toggleTenantExpand('superadmin-hq')}
            className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[11px] font-bold transition flex items-center gap-1"
          >
            <span>{expandedTenantId === 'superadmin-hq' ? 'Tutup' : 'Lihat Super Admin Staff'}</span>
            {expandedTenantId === 'superadmin-hq' ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* EXPANDED SECTION FOR SUPER ADMIN HQ */}
        {expandedTenantId === 'superadmin-hq' && (
          <div className="bg-purple-950/5 border-b border-purple-200 p-4">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-neutral-400 font-bold uppercase text-[10px] border-b border-purple-200/50">
                  <th className="py-2 px-3">Super Admin User</th>
                  <th className="py-2 px-3">Role Level</th>
                  <th className="py-2 px-3">Email</th>
                  <th className="py-2 px-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-100">
                {tenantUserMap.superAdminUsers.map(u => (
                  <tr key={u.id} className="hover:bg-purple-100/50">
                    <td className="py-2 px-3 font-extrabold text-neutral-900 flex items-center gap-2">
                      <img src={u.avatar} alt={u.name} className="w-6 h-6 rounded-full border shrink-0" />
                      <span>{u.name}</span>
                    </td>
                    <td className="py-2 px-3">
                      <span className="px-2 py-0.5 bg-purple-950 text-white rounded-md text-[10px] font-black">SUPERADMIN</span>
                    </td>
                    <td className="py-2 px-3 font-mono text-neutral-600">{u.email}</td>
                    <td className="py-2 px-3 text-right">
                      <button
                        onClick={() => setSelectedUserDetail(u)}
                        className="px-2 py-1 bg-white border border-neutral-200 rounded-lg text-[10px] font-bold text-neutral-800"
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* PRIMARY TENANTS TABLE */}
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left text-xs border-collapse min-w-[1000px]">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 uppercase tracking-wider font-bold h-11">
                <th className="py-3 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={isAllPageSelected}
                    onChange={toggleSelectAllPage}
                    className="rounded border-neutral-300 text-purple-600 focus:ring-purple-600 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-4">Tenant / Perusahaan</th>
                <th className="py-3 px-4">Owner & Kontak</th>
                <th className="py-3 px-3">Paket Tier</th>
                <th className="py-3 px-3">Status Tenant</th>
                <th className="py-3 px-3">Billing</th>
                <th className="py-3 px-3">Total User</th>
                <th className="py-3 px-3">Cabang</th>
                <th className="py-3 px-3">Aktivitas Terakhir</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-neutral-100 font-medium">
              {paginatedTenants.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-neutral-400">
                    <div className="space-y-2">
                      <Search className="w-8 h-8 text-neutral-300 mx-auto" />
                      <p className="font-extrabold text-neutral-700">Tidak ada Tenant ditemukan</p>
                      <p className="text-xs text-neutral-400">Coba ubah kata kunci pencarian atau filter yang Anda pilih.</p>
                      <button 
                        onClick={resetFilters} 
                        className="px-3 py-1.5 bg-purple-950 text-white rounded-xl text-xs font-bold inline-block mt-1"
                      >
                        Reset Filter
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedTenants.map((tenant) => {
                  const tenantUsers = tenantUserMap.map[tenant.id] || [];
                  const isExpanded = expandedTenantId === tenant.id;
                  const isSelected = selectedTenantIds.includes(tenant.id);
                  const billing = getTenantBillingStatus(tenant.id);
                  const onlineCount = tenantUsers.filter(u => u.isClockedIn).length;

                  return (
                    <React.Fragment key={tenant.id}>
                      {/* COMPACT MAIN TENANT ROW (Height ~60px) */}
                      <tr 
                        className={`h-14 transition-colors cursor-pointer select-none ${
                          isExpanded 
                            ? 'bg-purple-50/40 border-l-4 border-l-purple-600' 
                            : isSelected 
                              ? 'bg-purple-50/20' 
                              : 'hover:bg-neutral-50/80'
                        }`}
                        onClick={() => toggleTenantExpand(tenant.id)}
                      >
                        {/* 1. CHECKBOX */}
                        <td className="py-2.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectTenant(tenant.id)}
                            className="rounded border-neutral-300 text-purple-600 focus:ring-purple-600 cursor-pointer"
                          />
                        </td>

                        {/* 2. TENANT & DOMAIN */}
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-950 font-black text-xs flex items-center justify-center shrink-0 overflow-hidden border border-purple-200">
                              {tenant.logoUrl ? (
                                <img src={tenant.logoUrl} alt={tenant.name} className="w-full h-full object-cover" />
                              ) : (
                                tenant.name.charAt(0)
                              )}
                            </div>
                            <div className="truncate max-w-[180px] sm:max-w-[220px]">
                              <p className="font-extrabold text-neutral-900 text-xs truncate">{tenant.name}</p>
                              <p className="text-[10px] text-purple-800 font-mono truncate">
                                {tenant.customDomain || `${tenant.subdomain}.bos.id`}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* 3. OWNER & CONTACT */}
                        <td className="py-2.5 px-4">
                          <div className="truncate max-w-[160px]">
                            <p className="font-bold text-neutral-800 text-xs truncate">{tenant.ownerName}</p>
                            <p className="text-[10px] text-neutral-500 font-mono truncate">{tenant.ownerEmail}</p>
                          </div>
                        </td>

                        {/* 4. SUBSCRIPTION PLAN TIER */}
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 bg-purple-100 text-purple-900 rounded-md text-[10px] font-black uppercase">
                            {tenant.planName}
                          </span>
                        </td>

                        {/* 5. TENANT STATUS BADGE */}
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            tenant.status === 'active' ? 'bg-emerald-100 text-emerald-800' :
                            tenant.status === 'trial' ? 'bg-amber-100 text-amber-800' :
                            tenant.status === 'suspended' ? 'bg-red-100 text-red-800' :
                            'bg-neutral-100 text-neutral-700'
                          }`}>
                            {tenant.status}
                          </span>
                        </td>

                        {/* 6. BILLING STATUS */}
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${billing.class}`}>
                            {billing.label}
                          </span>
                        </td>

                        {/* 7. TOTAL USERS & ONLINE */}
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-neutral-900 text-xs">{tenantUsers.length} Staff</span>
                            {onlineCount > 0 && (
                              <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-[9px] font-bold flex items-center gap-0.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                {onlineCount} On
                              </span>
                            )}
                          </div>
                        </td>

                        {/* 8. BRANCH COUNT */}
                        <td className="py-2.5 px-3 font-bold text-neutral-700">
                          {tenant.branchCount} Outlet
                        </td>

                        {/* 9. LAST ACTIVITY */}
                        <td className="py-2.5 px-3 text-[11px] text-neutral-500 font-mono">
                          Hari ini, 18:45
                        </td>

                        {/* 10. QUICK ACTIONS */}
                        <td className="py-2.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => setSelectedTenantSummary(tenant)}
                              className="p-1.5 bg-neutral-900 hover:bg-black text-white rounded-lg text-xs font-bold transition flex items-center gap-1"
                              title="Lihat Ringkasan Tenant & Alat Admin"
                            >
                              <Eye className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="hidden sm:inline text-[10px]">Ringkasan</span>
                            </button>

                            <button
                              onClick={() => handleResetOwnerPassword(tenant)}
                              className="p-1.5 bg-neutral-100 hover:bg-neutral-200 text-amber-700 rounded-lg text-xs font-bold transition"
                              title="Reset Password Owner"
                            >
                              <Key className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => handleToggleTenantStatus(tenant)}
                              className={`p-1.5 rounded-lg text-xs font-bold transition ${
                                tenant.status === 'active'
                                  ? 'bg-red-50 hover:bg-red-100 text-red-700'
                                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                              }`}
                              title={tenant.status === 'active' ? 'Tangguhkan Tenant' : 'Aktifkan Tenant'}
                            >
                              {tenant.status === 'active' ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                            </button>

                            <button
                              onClick={() => toggleTenantExpand(tenant.id)}
                              className={`p-1.5 rounded-lg text-xs font-bold transition ${
                                isExpanded ? 'bg-purple-950 text-white' : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700'
                              }`}
                              title="Expand/Collapse Tim"
                            >
                              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* INLINE ACCORDION PANEL (NESTED USER TABLE) */}
                      {isExpanded && (
                        <tr>
                          <td colSpan={10} className="p-0 bg-neutral-50/90 border-b border-purple-200 shadow-inner">
                            <div className="p-4 sm:p-5 space-y-3">
                              
                              {/* ACCORDION HEADER BAR */}
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-200 pb-3">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <Users className="w-4 h-4 text-purple-950" />
                                    <h3 className="text-xs font-black text-neutral-900 uppercase tracking-wider">
                                      Tim & Akun Pengguna Terdaftar ({tenant.name})
                                    </h3>
                                  </div>
                                  <p className="text-[11px] text-neutral-500 font-medium mt-0.5">
                                    Owner: <strong>{tenant.ownerName}</strong> ({tenant.ownerEmail}) • Telepon: {tenant.phone}
                                  </p>
                                </div>

                                <button
                                  onClick={() => {
                                    setAddUserTenantId(tenant.id);
                                    setShowAddUserModal(true);
                                  }}
                                  className="px-3 py-1.5 bg-purple-950 hover:bg-black text-white rounded-xl text-xs font-bold transition flex items-center gap-1 shrink-0"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Tambah Staff</span>
                                </button>
                              </div>

                              {/* NESTED USER TABLE */}
                              <div className="bg-white rounded-xl border border-neutral-200/80 shadow-2xs overflow-hidden">
                                <table className="w-full text-left text-xs border-collapse">
                                  <thead>
                                    <tr className="bg-neutral-100/70 text-neutral-500 uppercase tracking-wider font-bold h-9">
                                      <th className="py-2 px-4">Pengguna</th>
                                      <th className="py-2 px-3">Role</th>
                                      <th className="py-2 px-4">Lokasi Penugasan</th>
                                      <th className="py-2 px-4">Email</th>
                                      <th className="py-2 px-3">Status Akun</th>
                                      <th className="py-2 px-3">Presensi</th>
                                      <th className="py-2 px-4 text-right">Aksi Super Admin</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-neutral-100 font-medium">
                                    {tenantUsers.map((u) => (
                                      <tr key={u.id} className="hover:bg-neutral-50 transition h-12">
                                        
                                        {/* Avatar & Name */}
                                        <td className="py-2 px-4">
                                          <div className="flex items-center gap-2.5">
                                            <img 
                                              src={u.avatar} 
                                              alt={u.name} 
                                              className="w-7 h-7 rounded-full object-cover border border-neutral-200 shrink-0" 
                                            />
                                            <div>
                                              <p className="font-extrabold text-neutral-900 text-xs">{u.name}</p>
                                              <p className="text-[10px] text-neutral-400">@{u.username}</p>
                                            </div>
                                          </div>
                                        </td>

                                        {/* Role */}
                                        <td className="py-2 px-3">
                                          <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase ${
                                            u.role === 'owner' ? 'bg-blue-100 text-blue-900' :
                                            u.role === 'manager' ? 'bg-indigo-100 text-indigo-900' :
                                            u.role === 'warehouse' ? 'bg-amber-100 text-amber-900' :
                                            'bg-emerald-100 text-emerald-900'
                                          }`}>
                                            {u.role}
                                          </span>
                                        </td>

                                        {/* Assigned Location */}
                                        <td className="py-2 px-4 font-bold text-neutral-800 text-xs">
                                          {getUserLocationName(u)}
                                        </td>

                                        {/* Email */}
                                        <td className="py-2 px-4 font-mono text-[11px] text-neutral-600">
                                          {u.email}
                                        </td>

                                        {/* Status */}
                                        <td className="py-2 px-3">
                                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                                            u.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                                          }`}>
                                            {u.status.toUpperCase()}
                                          </span>
                                        </td>

                                        {/* Presensi */}
                                        <td className="py-2 px-3">
                                          {u.isClockedIn ? (
                                            <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-full border border-emerald-200 inline-flex items-center gap-1">
                                              <Clock className="w-3 h-3 text-emerald-600" />
                                              Online
                                            </span>
                                          ) : (
                                            <span className="text-[10px] text-neutral-400">Offline</span>
                                          )}
                                        </td>

                                        {/* Super Admin Actions */}
                                        <td className="py-2 px-4 text-right">
                                          <div className="flex items-center justify-end gap-1.5">
                                            <button
                                              onClick={() => handleResetPassword(u)}
                                              className="px-2 py-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-lg text-[10px] font-bold transition flex items-center gap-1"
                                              title="Reset password ke username"
                                            >
                                              <Key className="w-3 h-3" />
                                              <span>Reset Pass</span>
                                            </button>

                                            <button
                                              onClick={() => handleToggleUserStatus(u)}
                                              className={`px-2 py-1 rounded-lg text-[10px] font-bold transition ${
                                                u.status === 'active'
                                                  ? 'bg-red-50 hover:bg-red-100 text-red-700'
                                                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                                              }`}
                                            >
                                              {u.status === 'active' ? 'Suspend' : 'Activate'}
                                            </button>

                                            <button
                                              onClick={() => setSelectedUserDetail(u)}
                                              className="px-2 py-1 bg-purple-950 hover:bg-black text-white rounded-lg text-[10px] font-bold transition flex items-center gap-1"
                                            >
                                              <Eye className="w-3 h-3" />
                                              <span>Detail</span>
                                            </button>
                                          </div>
                                        </td>

                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>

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

        {/* --------------------------------------------------------------------------- */}
        {/* PAGINATION FOOTER BAR */}
        {/* --------------------------------------------------------------------------- */}
        <div className="p-4 bg-white border-t border-neutral-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-medium text-neutral-600">
          
          {/* LEFT: RESULTS SUMMARY & ROWS PER PAGE */}
          <div className="flex items-center gap-4">
            <span>
              Menampilkan <strong className="text-neutral-900 font-extrabold">{Math.min(1 + (currentPageSafe - 1) * rowsPerPage, totalFilteredCount)}</strong> - <strong className="text-neutral-900 font-extrabold">{Math.min(currentPageSafe * rowsPerPage, totalFilteredCount)}</strong> dari <strong className="text-neutral-900 font-extrabold">{totalFilteredCount}</strong> Tenant
            </span>

            <div className="flex items-center gap-1.5">
              <span className="text-neutral-400">Baris/Hal:</span>
              <select
                value={rowsPerPage}
                onChange={(e) => {
                  setRowsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="bg-neutral-50 border border-neutral-200 text-xs font-bold rounded-lg px-2 py-1 text-neutral-800"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>

          {/* RIGHT: PAGINATION CONTROLS */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPageSafe === 1}
              className="p-1.5 rounded-lg border border-neutral-200 hover:bg-neutral-100 disabled:opacity-40 disabled:hover:bg-transparent transition"
              title="Halaman Pertama"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>

            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPageSafe === 1}
              className="p-1.5 rounded-lg border border-neutral-200 hover:bg-neutral-100 disabled:opacity-40 disabled:hover:bg-transparent transition"
              title="Halaman Sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="px-3 py-1 bg-neutral-100 text-neutral-900 font-extrabold rounded-lg text-xs">
              Hal {currentPageSafe} / {totalPages}
            </span>

            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPageSafe >= totalPages}
              className="p-1.5 rounded-lg border border-neutral-200 hover:bg-neutral-100 disabled:opacity-40 disabled:hover:bg-transparent transition"
              title="Halaman Selanjutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPageSafe >= totalPages}
              className="p-1.5 rounded-lg border border-neutral-200 hover:bg-neutral-100 disabled:opacity-40 disabled:hover:bg-transparent transition"
              title="Halaman Terakhir"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>

        </div>

      </div>

      {/* --------------------------------------------------------------------------- */}
      {/* MODAL 1: USER DETAIL PROFILE */}
      {/* --------------------------------------------------------------------------- */}
      {selectedUserDetail && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }} 
            animate={{ scale: 1, opacity: 1 }} 
            className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl space-y-5 border border-neutral-100"
          >
            <div className="flex items-start justify-between border-b border-neutral-100 pb-4">
              <div className="flex items-center gap-3">
                <img src={selectedUserDetail.avatar} alt={selectedUserDetail.name} className="w-12 h-12 rounded-full border border-purple-200 object-cover" />
                <div>
                  <h3 className="text-lg font-black text-neutral-900">{selectedUserDetail.name}</h3>
                  <p className="text-xs text-neutral-500 font-mono">@{selectedUserDetail.username}</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedUserDetail(null)}
                className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-500 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs font-medium text-neutral-700">
              <div className="grid grid-cols-2 gap-3 p-3 bg-neutral-50 rounded-2xl">
                <div>
                  <span className="text-[10px] text-neutral-400 font-bold uppercase">Peran (Role)</span>
                  <p className="font-black text-purple-950 uppercase mt-0.5">{selectedUserDetail.role}</p>
                </div>
                <div>
                  <span className="text-[10px] text-neutral-400 font-bold uppercase">Status Akun</span>
                  <p className="font-bold text-emerald-600 mt-0.5">{selectedUserDetail.status.toUpperCase()}</p>
                </div>
              </div>

              <div>
                <span className="text-[10px] text-neutral-400 font-bold uppercase">Email</span>
                <p className="font-mono text-neutral-900 font-bold text-xs">{selectedUserDetail.email}</p>
              </div>

              <div>
                <span className="text-[10px] text-neutral-400 font-bold uppercase">Lokasi Penugasan</span>
                <p className="font-bold text-neutral-900">{getUserLocationName(selectedUserDetail)}</p>
              </div>

              <div>
                <span className="text-[10px] text-neutral-400 font-bold uppercase">Status Presensi</span>
                <p className="font-bold text-neutral-900">
                  {selectedUserDetail.isClockedIn ? '🟢 Online (Clocked In)' : '⚪ Offline'}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
              <button
                onClick={() => {
                  handleResetPassword(selectedUserDetail);
                  setSelectedUserDetail(null);
                }}
                className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-900 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
              >
                <Key className="w-3.5 h-3.5" />
                <span>Reset Password</span>
              </button>

              <button
                onClick={() => setSelectedUserDetail(null)}
                className="px-5 py-2 bg-purple-950 text-white rounded-xl text-xs font-bold transition"
              >
                Tutup
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* --------------------------------------------------------------------------- */}
      {/* MODAL 2: ADD STAFF USER TO TENANT */}
      {/* --------------------------------------------------------------------------- */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }} 
            animate={{ scale: 1, opacity: 1 }} 
            className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl space-y-5 border border-neutral-100"
          >
            <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
              <div>
                <h3 className="text-lg font-black text-neutral-900">Tambah Staff Tenant Baru</h3>
                <p className="text-xs text-neutral-500 font-medium">Buat akun staf baru langsung di dalam entitas tenant terpilih.</p>
              </div>
              <button 
                onClick={() => setShowAddUserModal(false)}
                className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-500 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateUserSubmit} className="space-y-4 text-xs font-medium">
              
              {/* TARGET TENANT */}
              <div>
                <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Target Perusahaan / Tenant</label>
                <select
                  value={addUserTenantId}
                  onChange={(e) => setAddUserTenantId(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2 text-xs font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600"
                >
                  {tenants.map(t => (
                    <option key={t.id} value={t.id}>{t.name} ({t.subdomain}.bos.id)</option>
                  ))}
                </select>
              </div>

              {/* NAME */}
              <div>
                <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Nama Lengkap Staff</label>
                <input
                  type="text"
                  required
                  value={newUserForm.name}
                  onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2 text-xs font-medium text-neutral-900 focus:ring-2 focus:ring-purple-600"
                />
              </div>

              {/* USERNAME & EMAIL */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Username</label>
                  <input
                    type="text"
                    required
                    value={newUserForm.username}
                    onChange={(e) => setNewUserForm({ ...newUserForm, username: e.target.value })}
                    placeholder="budi_kasir"
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2 text-xs font-medium text-neutral-900 focus:ring-2 focus:ring-purple-600"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={newUserForm.email}
                    onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                    placeholder="budi@perusahaan.com"
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2 text-xs font-medium text-neutral-900 focus:ring-2 focus:ring-purple-600"
                  />
                </div>
              </div>

              {/* ROLE & LOCATION */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Peran (Role)</label>
                  <select
                    value={newUserForm.role}
                    onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value as Role })}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2 text-xs font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600"
                  >
                    <option value="owner">Owner (Pemilik)</option>
                    <option value="manager">Manager Operations</option>
                    <option value="warehouse">Warehouse Staff</option>
                    <option value="cashier">Cashier (Kasir)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Lokasi Outlet</label>
                  <select
                    value={newUserForm.branchId}
                    onChange={(e) => setNewUserForm({ ...newUserForm, branchId: e.target.value })}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2 text-xs font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600"
                  >
                    {branches.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                    <option value="all">Semua Cabang / Pusat</option>
                  </select>
                </div>
              </div>

              {/* DEFAULT PASSWORD */}
              <div>
                <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Password Awal</label>
                <input
                  type="text"
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="px-4 py-2 bg-neutral-100 text-neutral-700 rounded-xl text-xs font-bold transition"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-950 hover:bg-black text-white rounded-xl text-xs font-bold transition shadow-2xs"
                >
                  Simpan Akun Staff
                </button>
              </div>

            </form>
          </motion.div>
        </div>
      )}

      {/* --------------------------------------------------------------------------- */}
      {/* MODAL 3: SEND BROADCAST / ANNOUNCEMENT */}
      {/* --------------------------------------------------------------------------- */}
      {showBroadcastModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }} 
            animate={{ scale: 1, opacity: 1 }} 
            className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl space-y-5 border border-neutral-100"
          >
            <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
              <div>
                <h3 className="text-lg font-black text-neutral-900">Kirim Pengumuman Broadcast</h3>
                <p className="text-xs text-neutral-500 font-medium">Broadcast pesan langsung ke seluruh dashboard pelanggan tenant.</p>
              </div>
              <button 
                onClick={() => setShowBroadcastModal(false)}
                className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-500 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSendBroadcastSubmit} className="space-y-4 text-xs font-medium">
              <div>
                <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Judul Pengumuman</label>
                <input
                  type="text"
                  required
                  value={broadcastTitle}
                  onChange={(e) => setBroadcastTitle(e.target.value)}
                  placeholder="Contoh: Pemeliharaan Sistem & Update Fitur Baru v2.4"
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2 text-xs font-medium text-neutral-900 focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Isi Pesan Broadcast</label>
                <textarea
                  rows={4}
                  required
                  value={broadcastContent}
                  onChange={(e) => setBroadcastContent(e.target.value)}
                  placeholder="Tuliskan pesan lengkap yang akan tampil di header dashboard seluruh pengguna tenant..."
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2 text-xs font-medium text-neutral-900 focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setShowBroadcastModal(false)}
                  className="px-4 py-2 bg-neutral-100 text-neutral-700 rounded-xl text-xs font-bold transition"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-950 hover:bg-black text-white rounded-xl text-xs font-bold transition shadow-2xs flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Kirim Broadcast Now</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* TENANT SUMMARY & SECURE ADMINISTRATIVE TOOLS MODAL */}
      {selectedTenantSummary && (
        <TenantSummaryModal 
          tenant={selectedTenantSummary}
          onClose={() => setSelectedTenantSummary(null)}
        />
      )}

    </div>
  );
}

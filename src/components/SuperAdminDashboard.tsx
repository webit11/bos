/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useStateContext } from '../context/StateContext';
import { TenantCompany, SubscriptionPlan, SupportTicket } from '../types';
import SaaSPlanManagement from './SaaSPlanManagement';
import SuperAdminSupportCenter from './SuperAdminSupportCenter';
import GlobalPlatformConfigurationCenter from './GlobalPlatformConfigurationCenter';
import { BackupDatastoreCenter } from './BackupDatastoreCenter';
import WhiteLabelBrandingCenter from './WhiteLabelBrandingCenter';
import ApiIntegrationsCenter from './ApiIntegrationsCenter';
import SecurityAccessCenter from './SecurityAccessCenter';
import TenantUserManagementCenter from './TenantUserManagementCenter';
import PlatformAnalyticsCenter from './PlatformAnalyticsCenter';
import { BroadcastAnnouncementCenter } from './BroadcastAnnouncementCenter';
import { AuditCenter } from './AuditCenter';
import { SuperAdminRBACCenter } from './SuperAdminRBACCenter';
import { TenantSummaryModal } from './TenantSummaryModal';
import { 
  LayoutDashboard, Building2, Users, CreditCard, Layers, BarChart3, 
  HelpCircle, Megaphone, ShieldAlert, Settings, HardDrive, Palette, 
  ShieldCheck, LogOut, Search, Plus, Filter, AlertTriangle, CheckCircle2, 
  Clock, ArrowUpRight, ArrowDownRight, RefreshCw, Eye, UserCheck, 
  Lock, Server, Check, X, FileText, Send, Sparkles, Menu, ChevronRight,
  Database, Zap, Key, ExternalLink, Activity, Mail, Phone, Globe,
  Trash2, Sliders, TrendingUp, Code2, Shield
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type SuperAdminTab = 
  | 'overview' 
  | 'tenants' 
  | 'users' 
  | 'rbac'
  | 'billing' 
  | 'plans' 
  | 'analytics' 
  | 'tickets' 
  | 'announcements' 
  | 'audit_logs' 
  | 'settings' 
  | 'backup' 
  | 'whitelabel' 
  | 'api'
  | 'security';

export default function SuperAdminDashboard() {
  const { 
    currentUser, logout, tenants, subscriptionPlans, billingInvoices, 
    supportTickets, announcements, superAdminAuditLogs, systemSettings, 
    whiteLabelConfig, securityConfig, superAdminAccounts, addTenant, 
    updateTenantStatus, updateTenantPlan, deleteTenant, addSubscriptionPlan, 
    updateSubscriptionPlan, deleteSubscriptionPlan, addAnnouncement, 
    deleteAnnouncement, replySupportTicket, updateTicketStatus, 
    updateSystemSettings, updateWhiteLabelConfig, updateSecurityConfig, 
    triggerSystemBackup, users, updateUser, deleteUser
  } = useStateContext();

  const [activeTab, setActiveTab] = useState<SuperAdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [tenantStatusFilter, setTenantStatusFilter] = useState<string>('all');
  const [ticketStatusFilter, setTicketStatusFilter] = useState<string>('all');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('all');

  // Modals state
  const [showCreateTenantModal, setShowCreateTenantModal] = useState(false);
  const [showCreatePlanModal, setShowCreatePlanModal] = useState(false);
  const [showCreateAnnouncementModal, setShowCreateAnnouncementModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [ticketReplyText, setTicketReplyText] = useState('');
  const [selectedTenantForDetails, setSelectedTenantForDetails] = useState<TenantCompany | null>(null);

  // Form States
  const [newTenantForm, setNewTenantForm] = useState({
    name: '',
    ownerName: '',
    ownerEmail: '',
    phone: '',
    subdomain: '',
    customDomain: '',
    planId: 'plan-starter',
    notes: ''
  });

  const [newPlanForm, setNewPlanForm] = useState<Omit<SubscriptionPlan, 'id'>>({
    name: '',
    description: '',
    priceMonthly: 299000,
    priceYearly: 2990000,
    badge: '',
    isPopular: false,
    status: 'active',
    limits: {
      maxBrands: 1,
      maxBranches: 2,
      maxWarehouses: 1,
      maxEmployees: 10,
      storageLimitGb: 5,
      maxMonthlyTransactions: 10000,
      qrOrdering: true,
      biAnalytics: true,
      advancedPayroll: true,
      customReceipt: true,
      multiWarehouse: false,
      apiAccess: false,
      whiteLabeling: false
    }
  });

  const [newAnnouncementForm, setNewAnnouncementForm] = useState({
    title: '',
    content: '',
    targetAudience: 'all' as any,
    bannerType: 'info' as any,
    status: 'published' as any
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Metrics Calculations
  const totalTenants = tenants.length;
  const activeTenants = tenants.filter(t => t.status === 'active').length;
  const suspendedTenants = tenants.filter(t => t.status === 'suspended').length;
  const trialTenants = tenants.filter(t => t.status === 'trial').length;
  
  const mrr = tenants.reduce((acc, t) => {
    if (t.status !== 'active') return acc;
    const plan = subscriptionPlans.find(p => p.id === t.planId);
    return acc + (plan?.priceMonthly || 0);
  }, 0);
  const arr = mrr * 12;

  const totalStorageGb = tenants.reduce((acc, t) => acc + (t.storageUsedGb || 0), 0);
  const totalActiveUsers = tenants.reduce((acc, t) => acc + (t.activeUsersCount || 0), 0);

  const openTicketsCount = supportTickets.filter(t => t.status === 'open' || t.status === 'in_progress').length;
  const overdueInvoicesCount = billingInvoices.filter(i => i.status === 'overdue').length;

  const handleCreateTenant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTenantForm.name || !newTenantForm.ownerName || !newTenantForm.ownerEmail || !newTenantForm.subdomain) {
      showToast('Harap isi semua bidang wajib tenant');
      return;
    }
    const cleanSubdomain = newTenantForm.subdomain.toLowerCase().replace(/[^a-z0-9-]/g, '') + '.bos.id';
    addTenant({
      name: newTenantForm.name,
      ownerName: newTenantForm.ownerName,
      ownerEmail: newTenantForm.ownerEmail,
      phone: newTenantForm.phone || '0812-0000-0000',
      subdomain: cleanSubdomain,
      customDomain: newTenantForm.customDomain || undefined,
      planId: newTenantForm.planId,
      planName: subscriptionPlans.find(p => p.id === newTenantForm.planId)?.name || 'Starter Tier',
      status: 'active',
      notes: newTenantForm.notes
    });
    setShowCreateTenantModal(false);
    setNewTenantForm({ name: '', ownerName: '', ownerEmail: '', phone: '', subdomain: '', customDomain: '', planId: 'plan-starter', notes: '' });
    showToast('Perusahaan Tenant Baru Berhasil Didaftarkan!');
  };

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlanForm.name) {
      showToast('Harap isi nama paket langganan');
      return;
    }
    addSubscriptionPlan(newPlanForm);
    setShowCreatePlanModal(false);
    showToast('Paket Langganan Baru Berhasil Dibuat!');
  };

  const handleCreateAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnouncementForm.title || !newAnnouncementForm.content) {
      showToast('Harap isi judul dan isi pengumuman');
      return;
    }
    addAnnouncement(newAnnouncementForm);
    setShowCreateAnnouncementModal(false);
    setNewAnnouncementForm({ title: '', content: '', targetAudience: 'all', bannerType: 'info', status: 'published' });
    showToast('Pengumuman Platform Berhasil Dipublikasikan!');
  };

  const handleReplyTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !ticketReplyText.trim()) return;
    replySupportTicket(selectedTicket.id, ticketReplyText.trim());
    setTicketReplyText('');
    setSelectedTicket(prev => prev ? {
      ...prev,
      messages: [...prev.messages, {
        id: `msg-${Date.now()}`,
        sender: 'superadmin',
        senderName: currentUser?.name || 'Super Admin Tech Support',
        text: ticketReplyText.trim(),
        timestamp: new Date().toISOString()
      }]
    } : null);
    showToast('Respon tiket berhasil dikirim');
  };

  const navigationItems = [
    { id: 'overview' as SuperAdminTab, label: 'Dashboard Overview', icon: LayoutDashboard },
    { id: 'tenants' as SuperAdminTab, label: 'Perusahaan (Tenants)', icon: Building2, badge: totalTenants },
    { id: 'users' as SuperAdminTab, label: 'Platform Users', icon: Users, badge: users.length },
    { id: 'rbac' as SuperAdminTab, label: 'Super Admin & RBAC', icon: Shield, badge: superAdminAccounts.length, badgeColor: 'bg-emerald-600' },
    { id: 'billing' as SuperAdminTab, label: 'Langganan & Tagihan', icon: CreditCard, badge: overdueInvoicesCount > 0 ? overdueInvoicesCount : undefined, badgeColor: 'bg-red-500' },
    { id: 'plans' as SuperAdminTab, label: 'Paket & Fitur SaaS', icon: Layers },
    { id: 'analytics' as SuperAdminTab, label: 'Platform Analytics', icon: BarChart3 },
    { id: 'tickets' as SuperAdminTab, label: 'Support Tickets', icon: HelpCircle, badge: openTicketsCount > 0 ? openTicketsCount : undefined, badgeColor: 'bg-amber-500' },
    { id: 'announcements' as SuperAdminTab, label: 'Pengumuman System', icon: Megaphone },
    { id: 'audit_logs' as SuperAdminTab, label: 'Audit Logs', icon: ShieldAlert },
    { id: 'settings' as SuperAdminTab, label: 'Pengaturan System', icon: Settings },
    { id: 'whitelabel' as SuperAdminTab, label: 'White-Label Branding', icon: Palette },
    { id: 'backup' as SuperAdminTab, label: 'Storage & Backup', icon: HardDrive },
    { id: 'api' as SuperAdminTab, label: 'API & Gateways', icon: Code2 },
    { id: 'security' as SuperAdminTab, label: 'Keamanan & Akses', icon: ShieldCheck }
  ];

  return (
    <div id="superadmin_dashboard_root" className="min-h-screen bg-[#F8F9FC] flex flex-col font-sans text-neutral-900 select-none w-full">
      
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-5 right-6 z-50 bg-neutral-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border border-neutral-800 text-xs font-semibold"
          >
            <Sparkles className="w-4 h-4 text-purple-400 animate-spin" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Top Header - Full Width */}
      <header className="sticky top-0 z-40 bg-white border-b border-neutral-200/80 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between shadow-xs w-full">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden p-2 text-neutral-600 hover:bg-neutral-100 rounded-xl transition"
          >
            <Menu className="w-5 h-5" />
          </button>
          
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-700 to-indigo-600 flex items-center justify-center text-white shadow-xs font-bold shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-extrabold text-neutral-900 tracking-tight">Super Admin Platform</h1>
                <span className="bg-purple-100 text-purple-800 text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">Multi-Tenant SaaS</span>
              </div>
              <p className="text-[11px] text-neutral-500 font-medium hidden sm:block">Business Operating System (BOS) Global Command Center</p>
            </div>
          </div>
        </div>

        {/* Top Header Right Controls */}
        <div className="flex items-center gap-4">
          {systemSettings.maintenanceMode && (
            <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-800 text-xs px-3 py-1.5 rounded-xl font-bold animate-pulse">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>Mode Pemeliharaan Aktif</span>
            </div>
          )}

          <div className="hidden md:flex items-center gap-2 bg-neutral-100 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-700 border border-neutral-200/60">
            <Activity className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
            <span>Sistem Normal (100% Uptime)</span>
          </div>

          <div className="h-6 w-px bg-neutral-200 hidden sm:block"></div>

          {/* Super Admin User Profile */}
          <div className="flex items-center gap-3">
            <img 
              src={currentUser?.avatar || "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100"} 
              alt={currentUser?.name} 
              className="w-8 h-8 rounded-full border border-purple-200 object-cover"
            />
            <div className="hidden lg:block text-left">
              <p className="text-xs font-bold text-neutral-900 leading-tight">{currentUser?.name || 'Super Admin'}</p>
              <p className="text-[10px] text-neutral-500 font-medium">{currentUser?.email || 'admin@bosplatform.com'}</p>
            </div>

            <button
              onClick={logout}
              className="p-2 text-neutral-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition"
              title="Keluar Super Admin"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Content Viewport - Fluid Full Width */}
      <div className="flex-1 flex w-full min-h-screen">

        {/* Responsive Sidebar Navigation */}
        <aside className={`
          fixed lg:sticky top-[57px] inset-y-0 left-0 z-30 w-64 h-[calc(100vh-57px)] bg-white border-r border-neutral-200/90 flex flex-col justify-between transition-transform duration-200 ease-in-out shrink-0
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}>
          <div className="p-4 space-y-1 overflow-y-auto flex-1">
            <div className="px-3 py-2 text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Modul SaaS Command Center</div>

            {navigationItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`
                    w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition group
                    ${isActive 
                      ? 'bg-purple-950 text-white shadow-xs' 
                      : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'}
                  `}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-purple-300' : 'text-neutral-400 group-hover:text-neutral-700'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold text-white ${item.badgeColor || 'bg-purple-600'}`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Sidebar Footer Info */}
          <div className="p-4 border-t border-neutral-100 bg-neutral-50/50">
            <div className="bg-purple-50/80 rounded-2xl p-3 border border-purple-100 text-left">
              <div className="flex items-center gap-1.5 text-xs font-bold text-purple-900 mb-1">
                <Zap className="w-3.5 h-3.5 text-purple-600" />
                <span>MRR Engine Active</span>
              </div>
              <p className="text-[11px] font-medium text-purple-700">Total Tenants: {totalTenants} Perusahaan</p>
              <p className="text-[10px] text-purple-600/80 mt-0.5">Multi-Tenant Database Isolation</p>
            </div>
          </div>
        </aside>

        {/* Overlay backdrop for mobile sidebar */}
        {sidebarOpen && (
          <div 
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/40 z-20 lg:hidden"
          />
        )}

        {/* Main Operational Container - Stretches responsively across entire remaining screen width */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 overflow-x-hidden min-w-0 w-full">
          
          {/* TAB 1: OVERVIEW DASHBOARD */}
          {activeTab === 'overview' && (
            <div className="space-y-6 w-full">
              
              {/* Header Title */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs">
                <div>
                  <h2 className="text-xl font-extrabold text-neutral-900 tracking-tight">Ringkasan Performa Platform SaaS</h2>
                  <p className="text-xs text-neutral-500 font-medium mt-1">Pantau seluruh tenant perusahaan, pendapatan MRR, kesehatan server, dan aktivitas platform secara real-time.</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button 
                    onClick={() => setShowCreateTenantModal(true)}
                    className="px-4 py-2.5 bg-purple-950 hover:bg-black text-white rounded-2xl text-xs font-bold flex items-center gap-2 shadow-xs transition"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Registrasi Tenant Baru</span>
                  </button>
                </div>
              </div>

              {/* Top Key Metrics Responsive Fluid Grid (4-6 columns on large desktops) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4 sm:gap-6 w-full">
                <div className="bg-white p-5 rounded-3xl border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition">
                  <div className="flex items-center justify-between text-neutral-500 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">MRR (Monthly)</span>
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <CreditCard className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-neutral-900">Rp {mrr.toLocaleString('id-ID')}</div>
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 font-bold mt-2">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    <span>ARR: Rp {arr.toLocaleString('id-ID')}</span>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition">
                  <div className="flex items-center justify-between text-neutral-500 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Total Tenant</span>
                    <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-neutral-900">{totalTenants} Perusahaan</div>
                  <div className="flex items-center gap-2 text-[11px] font-semibold text-neutral-500 mt-2 truncate">
                    <span className="text-emerald-600 font-bold">{activeTenants} Aktif</span>
                    <span>•</span>
                    <span className="text-amber-600 font-bold">{trialTenants} Trial</span>
                    <span>•</span>
                    <span className="text-red-500 font-bold">{suspendedTenants} Suspend</span>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition">
                  <div className="flex items-center justify-between text-neutral-500 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Datastore Storage</span>
                    <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <HardDrive className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-neutral-900">{totalStorageGb.toFixed(1)} GB</div>
                  <p className="text-[11px] text-neutral-500 font-medium mt-2">Tersebar di {totalTenants} tenant</p>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition">
                  <div className="flex items-center justify-between text-neutral-500 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Pengguna Tenant</span>
                    <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-neutral-900">{totalActiveUsers} Pengguna</div>
                  <p className="text-[11px] text-neutral-500 font-medium mt-2">Owner, Manager, Gudang & Kasir</p>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition">
                  <div className="flex items-center justify-between text-neutral-500 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Support Tickets</span>
                    <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                      <HelpCircle className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-neutral-900">{openTicketsCount} Tiket Open</div>
                  <p className="text-[11px] text-neutral-500 font-medium mt-2">Dukungan teknis active</p>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition">
                  <div className="flex items-center justify-between text-neutral-500 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">System Uptime</span>
                    <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                      <Activity className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-emerald-600">99.99%</div>
                  <p className="text-[11px] text-neutral-500 font-medium mt-2">Avg Latency: 12ms</p>
                </div>
              </div>

              {/* Split view: Recent Tenant Table & System Health Panel */}
              <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 w-full">
                
                {/* Recent Tenants (Spans 3 cols on xl screens to give table maximum width) */}
                <div className="xl:col-span-3 bg-white rounded-3xl border border-neutral-200/80 p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-bold text-neutral-900">Perusahaan Tenant Terdaftar</h3>
                      <p className="text-xs text-neutral-500 font-medium">Daftar tenant multi-perusahaan dan status langganannya.</p>
                    </div>
                    <button 
                      onClick={() => setActiveTab('tenants')}
                      className="text-xs font-bold text-purple-700 hover:text-purple-900 flex items-center gap-1"
                    >
                      <span>Lihat Semua</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="overflow-x-auto w-full">
                    <table className="w-full text-left text-xs border-collapse min-w-[650px]">
                      <thead>
                        <tr className="border-b border-neutral-200 text-neutral-400 uppercase tracking-wider font-bold bg-neutral-50/50">
                          <th className="py-3.5 px-4">Perusahaan & Subdomain</th>
                          <th className="py-3.5 px-4">Owner & Email</th>
                          <th className="py-3.5 px-4">Paket Tier</th>
                          <th className="py-3.5 px-4">Status</th>
                          <th className="py-3.5 px-4 text-right">Aksi Super Admin</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100 font-medium">
                        {tenants.map(t => (
                          <tr key={t.id} className="hover:bg-neutral-50/80 transition">
                            <td className="py-3.5 px-4">
                              <div className="font-bold text-neutral-900 text-sm">{t.name}</div>
                              <div className="text-[11px] text-purple-700 font-mono font-bold">{t.subdomain}</div>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="font-bold text-neutral-900">{t.ownerName}</div>
                              <div className="text-[11px] text-neutral-500">{t.ownerEmail}</div>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="px-2.5 py-1 bg-purple-50 text-purple-900 border border-purple-200 rounded-lg text-[11px] font-bold">
                                {t.planName}
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                t.status === 'active' ? 'bg-emerald-100 text-emerald-800' :
                                t.status === 'suspended' ? 'bg-red-100 text-red-800' :
                                'bg-amber-100 text-amber-800'
                              }`}>
                                {t.status.toUpperCase()}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <button
                                onClick={() => setSelectedTenantForDetails(t)}
                                className="px-3 py-1.5 bg-neutral-900 hover:bg-black text-white rounded-xl text-[11px] font-bold transition flex items-center gap-1.5 ml-auto shadow-xs"
                                title="Lihat ringkasan bisnis, riwayat audit, reset password, & kirim notifikasi"
                              >
                                <Eye className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Ringkasan Tenant</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* System Health & Quick Controls (1 Col) */}
                <div className="xl:col-span-1 bg-white rounded-3xl border border-neutral-200/80 p-6 shadow-xs space-y-4 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-bold text-neutral-900 mb-4">Status Infrastruktur System</h3>
                    
                    <div className="space-y-3">
                      <div className="bg-neutral-50 p-3.5 rounded-2xl border border-neutral-100 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Server className="w-4 h-4 text-purple-600" />
                          <div>
                            <p className="text-xs font-bold text-neutral-900">Database Engine</p>
                            <p className="text-[10px] text-neutral-500 font-medium">Latency: 12ms • PostgreSQL</p>
                          </div>
                        </div>
                        <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping"></span>
                      </div>

                      <div className="bg-neutral-50 p-3.5 rounded-2xl border border-neutral-100 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <HardDrive className="w-4 h-4 text-blue-600" />
                          <div>
                            <p className="text-xs font-bold text-neutral-900">Cloud Storage Bucket</p>
                            <p className="text-[10px] text-neutral-500 font-medium">{totalStorageGb.toFixed(1)} GB Used • Active</p>
                          </div>
                        </div>
                        <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full"></span>
                      </div>

                      <div className="bg-neutral-50 p-3.5 rounded-2xl border border-neutral-100 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Zap className="w-4 h-4 text-amber-500" />
                          <div>
                            <p className="text-xs font-bold text-neutral-900">Voice & AI Engine</p>
                            <p className="text-[10px] text-neutral-500 font-medium">Gemini 2.5 Flash • Active</p>
                          </div>
                        </div>
                        <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full"></span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-neutral-100">
                    <button
                      onClick={() => {
                        const res = triggerSystemBackup();
                        showToast(`Backup snapshot ${res.backupId} berhasil dibuat!`);
                      }}
                      className="w-full py-3 bg-neutral-100 hover:bg-neutral-200 text-neutral-900 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition"
                    >
                      <Database className="w-4 h-4 text-purple-700" />
                      <span>Eksekusi Instant Snapshot Backup</span>
                    </button>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 2: COMPANIES (TENANTS) MANAGEMENT */}
          {activeTab === 'tenants' && (
            <div className="space-y-6 w-full">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs">
                <div>
                  <h2 className="text-xl font-extrabold text-neutral-900">Manajemen Perusahaan Tenant</h2>
                  <p className="text-xs text-neutral-500 font-medium mt-1">Kelola pendaftaran, aktivasi, penangguhan, upgrade paket, dan impersonasi akun owner tenant.</p>
                </div>
                <button 
                  onClick={() => setShowCreateTenantModal(true)}
                  className="px-4 py-2.5 bg-purple-950 hover:bg-black text-white rounded-2xl text-xs font-bold flex items-center gap-2 transition shadow-xs shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Tenant Perusahaan</span>
                </button>
              </div>

              {/* Filter & Search Bar */}
              <div className="bg-white p-4 rounded-2xl border border-neutral-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 w-full">
                <div className="relative w-full sm:w-96">
                  <Search className="w-4 h-4 absolute left-3.5 top-3 text-neutral-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Cari perusahaan, owner, email, subdomain..."
                    className="w-full pl-10 pr-4 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-purple-600 focus:bg-white transition"
                  />
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <Filter className="w-4 h-4 text-neutral-400 shrink-0" />
                  <select
                    value={tenantStatusFilter}
                    onChange={(e) => setTenantStatusFilter(e.target.value)}
                    className="bg-neutral-50 border border-neutral-200 text-xs font-semibold rounded-xl px-3.5 py-2 text-neutral-700 focus:ring-2 focus:ring-purple-600"
                  >
                    <option value="all">Semua Status Tenant</option>
                    <option value="active">Aktif</option>
                    <option value="trial">Trial</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>

              {/* Tenants Full-Width Table */}
              <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-xs overflow-hidden w-full">
                <div className="overflow-x-auto w-full">
                  <table className="w-full text-left text-xs border-collapse min-w-[900px]">
                    <thead>
                      <tr className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 uppercase tracking-wider font-bold">
                        <th className="py-4 px-6">Nama Perusahaan</th>
                        <th className="py-4 px-6">Owner & Kontak</th>
                        <th className="py-4 px-6">Paket & Transaksi</th>
                        <th className="py-4 px-6">Statistik Infrastruktur</th>
                        <th className="py-4 px-6">Status</th>
                        <th className="py-4 px-6 text-center">Aksi Super Admin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 font-medium">
                      {tenants
                        .filter(t => tenantStatusFilter === 'all' || t.status === tenantStatusFilter)
                        .filter(t => !searchTerm || t.name.toLowerCase().includes(searchTerm.toLowerCase()) || t.ownerName.toLowerCase().includes(searchTerm.toLowerCase()) || t.ownerEmail.toLowerCase().includes(searchTerm.toLowerCase()) || t.subdomain.toLowerCase().includes(searchTerm.toLowerCase()))
                        .map(t => (
                          <tr key={t.id} className="hover:bg-purple-50/30 transition">
                            <td className="py-4 px-6">
                              <div className="flex items-center gap-3">
                                {t.logoUrl ? (
                                  <img src={t.logoUrl} alt={t.name} className="w-10 h-10 rounded-xl object-cover border border-neutral-200" />
                                ) : (
                                  <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-black">
                                    {t.name.charAt(0)}
                                  </div>
                                )}
                                <div>
                                  <p className="font-bold text-neutral-900 text-sm">{t.name}</p>
                                  <p className="text-[11px] font-mono text-purple-700 font-bold">{t.subdomain}</p>
                                  {t.customDomain && (
                                    <p className="text-[10px] text-neutral-400 font-mono">Custom: {t.customDomain}</p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-6">
                              <p className="font-bold text-neutral-900">{t.ownerName}</p>
                              <p className="text-neutral-500 text-[11px]">{t.ownerEmail}</p>
                              <p className="text-neutral-400 text-[10px]">{t.phone}</p>
                            </td>
                            <td className="py-4 px-6">
                              <span className="px-2.5 py-1 bg-purple-50 text-purple-900 border border-purple-200 rounded-lg text-[11px] font-bold">
                                {t.planName}
                              </span>
                              <p className="text-[11px] text-neutral-500 mt-1">{t.monthlyTransactions.toLocaleString('id-ID')} Tx / Bulan</p>
                            </td>
                            <td className="py-4 px-6">
                              <p className="text-neutral-800 font-bold">{t.brandCount} Brand • {t.branchCount} Cabang • {t.warehouseCount} Gudang</p>
                              <p className="text-neutral-500 text-[11px]">{t.activeUsersCount} User • Storage: {t.storageUsedGb} GB</p>
                            </td>
                            <td className="py-4 px-6">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                t.status === 'active' ? 'bg-emerald-100 text-emerald-800' :
                                t.status === 'suspended' ? 'bg-red-100 text-red-800' :
                                'bg-amber-100 text-amber-800'
                              }`}>
                                {t.status.toUpperCase()}
                              </span>
                            </td>
                            <td className="py-4 px-6">
                              <div className="flex items-center justify-center gap-2">
                                {/* Ringkasan Tenant & Tools */}
                                <button
                                  onClick={() => setSelectedTenantForDetails(t)}
                                  className="px-3 py-1.5 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
                                  title="Lihat ringkasan bisnis, riwayat audit, reset password owner, & kirim notifikasi"
                                >
                                  <Eye className="w-3.5 h-3.5 text-emerald-400" />
                                  <span>Ringkasan Tenant</span>
                                </button>

                                {/* Change Status Toggle */}
                                <button
                                  onClick={() => {
                                    const nextStatus = t.status === 'active' ? 'suspended' : 'active';
                                    updateTenantStatus(t.id, nextStatus);
                                    showToast(`Status tenant ${t.name} diubah menjadi ${nextStatus.toUpperCase()}`);
                                  }}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition border ${
                                    t.status === 'active' 
                                      ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100' 
                                      : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                  }`}
                                >
                                  {t.status === 'active' ? 'Suspend' : 'Aktivasi'}
                                </button>

                                {/* Inspect Plan Details */}
                                <button
                                  onClick={() => setSelectedTenantForDetails(t)}
                                  className="p-1.5 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 rounded-lg"
                                  title="Lihat Detail Rincian"
                                >
                                  <FileText className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* TAB 3: PLATFORM USERS */}
          {activeTab === 'users' && (
            <TenantUserManagementCenter />
          )}

          {/* TAB 3B: SUPER ADMIN MANAGEMENT & RBAC */}
          {activeTab === 'rbac' && (
            <SuperAdminRBACCenter />
          )}

          {/* TAB 4: SUBSCRIPTION & BILLING */}
          {activeTab === 'billing' && (
            <div className="space-y-6 w-full">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs">
                <div>
                  <h2 className="text-xl font-extrabold text-neutral-900">Tagihan & Billing SaaS</h2>
                  <p className="text-xs text-neutral-500 font-medium mt-1">Riwayat faktur langganan tenant, pemrosesan pembayaran, dan penanganan keterlambatan tagihan.</p>
                </div>
              </div>

              {/* Billing Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 w-full">
                <div className="bg-white p-5 rounded-3xl border border-neutral-200/80 shadow-xs">
                  <p className="text-[11px] font-bold text-neutral-400 uppercase">Total Faktur Diterbitkan</p>
                  <p className="text-2xl font-black text-neutral-900 mt-1">{billingInvoices.length} Faktur</p>
                </div>
                <div className="bg-white p-5 rounded-3xl border border-neutral-200/80 shadow-xs">
                  <p className="text-[11px] font-bold text-emerald-600 uppercase">Total Pembayaran Lunas</p>
                  <p className="text-2xl font-black text-emerald-700 mt-1">
                    Rp {billingInvoices.filter(i => i.status === 'paid').reduce((a, b) => a + b.amount, 0).toLocaleString('id-ID')}
                  </p>
                </div>
                <div className="bg-white p-5 rounded-3xl border border-neutral-200/80 shadow-xs">
                  <p className="text-[11px] font-bold text-red-500 uppercase">Faktur Overdue</p>
                  <p className="text-2xl font-black text-red-600 mt-1">{overdueInvoicesCount} Faktur</p>
                </div>
                <div className="bg-white p-5 rounded-3xl border border-neutral-200/80 shadow-xs">
                  <p className="text-[11px] font-bold text-purple-600 uppercase">Proyeksi Tagihan Bulan Ini</p>
                  <p className="text-2xl font-black text-purple-900 mt-1">Rp {mrr.toLocaleString('id-ID')}</p>
                </div>
              </div>

              {/* Billing Invoices List */}
              <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-xs overflow-hidden w-full">
                <div className="p-4 bg-neutral-50 border-b border-neutral-200 font-bold text-xs text-neutral-700">
                  Daftar Faktur Billing Platform Multi-Tenant
                </div>
                <div className="overflow-x-auto w-full">
                  <table className="w-full text-left text-xs border-collapse min-w-[700px]">
                    <thead>
                      <tr className="border-b border-neutral-200 text-neutral-400 uppercase tracking-wider font-bold">
                        <th className="py-3.5 px-6">No. Faktur</th>
                        <th className="py-3.5 px-6">Perusahaan Tenant</th>
                        <th className="py-3.5 px-6">Paket & Siklus</th>
                        <th className="py-3.5 px-6">Nominal</th>
                        <th className="py-3.5 px-6">Status</th>
                        <th className="py-3.5 px-6 text-right">Tgl Jatuh Tempo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 font-medium">
                      {billingInvoices.map(inv => (
                        <tr key={inv.id} className="hover:bg-neutral-50 transition">
                          <td className="py-3.5 px-6 font-mono font-bold text-purple-800">{inv.invoiceNumber}</td>
                          <td className="py-3.5 px-6 font-bold text-neutral-900">{inv.tenantName}</td>
                          <td className="py-3.5 px-6 text-neutral-600">{inv.planName}</td>
                          <td className="py-3.5 px-6 font-black text-neutral-900">Rp {inv.amount.toLocaleString('id-ID')}</td>
                          <td className="py-3.5 px-6">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              inv.status === 'paid' ? 'bg-emerald-100 text-emerald-800' :
                              inv.status === 'overdue' ? 'bg-red-100 text-red-800' :
                              'bg-amber-100 text-amber-800'
                            }`}>
                              {inv.status.toUpperCase()}
                            </span>
                          </td>
                          <td className="py-3.5 px-6 text-right text-neutral-500">
                            {new Date(inv.dueDate).toLocaleDateString('id-ID')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* TAB 5: PLANS & FEATURE MANAGEMENT */}
          {activeTab === 'plans' && (
            <SaaSPlanManagement onShowToast={showToast} />
          )}

          {/* TAB 6: PLATFORM ANALYTICS */}
          {activeTab === 'analytics' && (
            <PlatformAnalyticsCenter />
          )}

          {/* TAB 7: SUPPORT TICKETS & CHANNELS */}
          {activeTab === 'tickets' && (
            <SuperAdminSupportCenter />
          )}

          {/* TAB 8: ANNOUNCEMENTS */}
          {activeTab === 'announcements' && (
            <BroadcastAnnouncementCenter />
          )}

          {/* TAB 9: AUDIT LOGS */}
          {activeTab === 'audit_logs' && (
            <AuditCenter logs={superAdminAuditLogs} />
          )}

          {/* GLOBAL PLATFORM CONFIGURATION CENTER */}
          {activeTab === 'settings' && (
            <GlobalPlatformConfigurationCenter />
          )}

          {/* STANDALONE WHITE-LABEL BRANDING MANAGEMENT CENTER */}
          {activeTab === 'whitelabel' && (
            <WhiteLabelBrandingCenter />
          )}

          {/* DEDICATED BACKUP & DATASTORE CENTER */}
          {activeTab === 'backup' && (
            <BackupDatastoreCenter />
          )}

          {/* API & GATEWAYS INTEGRATION CENTER */}
          {activeTab === 'api' && (
            <ApiIntegrationsCenter />
          )}

          {/* SECURITY & ACCESS CONTROL CENTER */}
          {activeTab === 'security' && (
            <SecurityAccessCenter />
          )}

        </main>
      </div>

      {/* MODAL: CREATE TENANT */}
      {showCreateTenantModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl space-y-4 border border-neutral-200">
            <div className="flex justify-between items-center border-b border-neutral-100 pb-3">
              <h3 className="text-base font-bold text-neutral-900">Registrasi Tenant Perusahaan Baru</h3>
              <button onClick={() => setShowCreateTenantModal(false)} className="text-neutral-400 hover:text-neutral-700"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleCreateTenant} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-neutral-700 mb-1">Nama Perusahaan Tenant *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Kopi Janji Jiwa Group"
                  value={newTenantForm.name}
                  onChange={(e) => setNewTenantForm({ ...newTenantForm, name: e.target.value })}
                  className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-medium focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">Nama Owner *</label>
                  <input
                    type="text"
                    required
                    placeholder="Wibawa Nugraha"
                    value={newTenantForm.ownerName}
                    onChange={(e) => setNewTenantForm({ ...newTenantForm, ownerName: e.target.value })}
                    className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-medium focus:ring-2 focus:ring-purple-600"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">Email Owner *</label>
                  <input
                    type="email"
                    required
                    placeholder="owner@kopi.com"
                    value={newTenantForm.ownerEmail}
                    onChange={(e) => setNewTenantForm({ ...newTenantForm, ownerEmail: e.target.value })}
                    className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-medium focus:ring-2 focus:ring-purple-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">Subdomain (*.bos.id) *</label>
                  <input
                    type="text"
                    required
                    placeholder="kopijanjijiwa"
                    value={newTenantForm.subdomain}
                    onChange={(e) => setNewTenantForm({ ...newTenantForm, subdomain: e.target.value })}
                    className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-mono text-purple-700 font-bold focus:ring-2 focus:ring-purple-600"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">Pilih Paket Langganan *</label>
                  <select
                    value={newTenantForm.planId}
                    onChange={(e) => setNewTenantForm({ ...newTenantForm, planId: e.target.value })}
                    className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-bold focus:ring-2 focus:ring-purple-600"
                  >
                    {subscriptionPlans.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-3 flex gap-2">
                <button type="button" onClick={() => setShowCreateTenantModal(false)} className="w-full py-3 bg-neutral-100 text-neutral-700 rounded-xl font-bold hover:bg-neutral-200 transition">Batal</button>
                <button type="submit" className="w-full py-3 bg-purple-950 text-white rounded-xl font-bold hover:bg-black transition shadow-xs">Daftarkan Perusahaan</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* MODAL: CREATE PLAN */}
      {showCreatePlanModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl space-y-4 border border-neutral-200">
            <div className="flex justify-between items-center border-b border-neutral-100 pb-3">
              <h3 className="text-base font-bold text-neutral-900">Buat Paket Langganan SaaS</h3>
              <button onClick={() => setShowCreatePlanModal(false)} className="text-neutral-400 hover:text-neutral-700"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleCreatePlan} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-neutral-700 mb-1">Nama Paket *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Growth Tier"
                  value={newPlanForm.name}
                  onChange={(e) => setNewPlanForm({ ...newPlanForm, name: e.target.value })}
                  className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-bold focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">Harga Bulanan (Rp) *</label>
                  <input
                    type="number"
                    required
                    value={newPlanForm.priceMonthly}
                    onChange={(e) => setNewPlanForm({ ...newPlanForm, priceMonthly: parseInt(e.target.value) || 0 })}
                    className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-bold focus:ring-2 focus:ring-purple-600"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">Max Cabang *</label>
                  <input
                    type="number"
                    required
                    value={newPlanForm.limits.maxBranches}
                    onChange={(e) => setNewPlanForm({ ...newPlanForm, limits: { ...newPlanForm.limits, maxBranches: parseInt(e.target.value) || 1 } })}
                    className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-bold focus:ring-2 focus:ring-purple-600"
                  />
                </div>
              </div>

              <div className="pt-3 flex gap-2">
                <button type="button" onClick={() => setShowCreatePlanModal(false)} className="w-full py-3 bg-neutral-100 text-neutral-700 rounded-xl font-bold hover:bg-neutral-200 transition">Batal</button>
                <button type="submit" className="w-full py-3 bg-purple-950 text-white rounded-xl font-bold hover:bg-black transition shadow-xs">Simpan Paket</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* MODAL: CREATE ANNOUNCEMENT */}
      {showCreateAnnouncementModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl space-y-4 border border-neutral-200">
            <div className="flex justify-between items-center border-b border-neutral-100 pb-3">
              <h3 className="text-base font-bold text-neutral-900">Buat Pengumuman System</h3>
              <button onClick={() => setShowCreateAnnouncementModal(false)} className="text-neutral-400 hover:text-neutral-700"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleCreateAnnouncement} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-neutral-700 mb-1">Judul Pengumuman *</label>
                <input
                  type="text"
                  required
                  placeholder="Pembaruan Server POS V2.5"
                  value={newAnnouncementForm.title}
                  onChange={(e) => setNewAnnouncementForm({ ...newAnnouncementForm, title: e.target.value })}
                  className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-bold focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">Isi Pesan Broadcast *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Isikan rincian pesan pengumuman..."
                  value={newAnnouncementForm.content}
                  onChange={(e) => setNewAnnouncementForm({ ...newAnnouncementForm, content: e.target.value })}
                  className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-medium focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div className="pt-3 flex gap-2">
                <button type="button" onClick={() => setShowCreateAnnouncementModal(false)} className="w-full py-3 bg-neutral-100 text-neutral-700 rounded-xl font-bold hover:bg-neutral-200 transition">Batal</button>
                <button type="submit" className="w-full py-3 bg-purple-950 text-white rounded-xl font-bold hover:bg-black transition shadow-xs">Publikasikan Broadcast</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* MODAL: TENANT SUMMARY & SECURE ADMIN TOOLS */}
      {selectedTenantForDetails && (
        <TenantSummaryModal 
          tenant={selectedTenantForDetails}
          onClose={() => setSelectedTenantForDetails(null)}
        />
      )}

    </div>
  );
}

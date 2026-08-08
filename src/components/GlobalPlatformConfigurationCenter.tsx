import React, { useState } from 'react';
import { useStateContext } from '../context/StateContext';
import { 
  Settings, Server, Info, Save, CheckCircle2, AlertTriangle, 
  Globe, Mail, Clock, Sliders, Zap, Wifi, HardDrive, Code2, Layers, AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function GlobalPlatformConfigurationCenter() {
  const { 
    systemSettings, 
    updateSystemSettings, 
    addSuperAdminAuditLog,
    tenants,
    subscriptionPlans
  } = useStateContext();

  // Selected Active Tab in Global Platform Config
  const [activeSection, setActiveSection] = useState<
    'general' | 'defaults' | 'maintenance' | 'health'
  >('general');

  // Confirmation Modal State
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingSaveSection, setPendingSaveSection] = useState<string | null>(null);
  const [pendingSaveAction, setPendingSaveAction] = useState<(() => void) | null>(null);
  const [pendingChangesSummary, setPendingChangesSummary] = useState<string[]>([]);

  // Toast Notification State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success');

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage(msg);
    setToastType(type);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // ---------------------------------------------------------------------------
  // 1. GENERAL SETTINGS LOCAL FORM STATE
  // ---------------------------------------------------------------------------
  const [generalForm, setGeneralForm] = useState({
    platformName: systemSettings.platformName || 'BOS POS Cloud SaaS',
    companyLegalName: systemSettings.companyLegalName || 'PT BOS Teknologi Indonesia',
    supportEmail: systemSettings.supportEmail || 'support@bos.id',
    timezone: 'Asia/Jakarta (UTC+7)',
    language: 'id-ID',
    currency: 'IDR',
    dateTimeFormat: 'DD/MM/YYYY HH:mm'
  });

  const handleSaveGeneral = () => {
    if (!generalForm.platformName.trim()) {
      showToast('Nama platform tidak boleh kosong', 'error');
      return;
    }
    if (!generalForm.supportEmail.includes('@')) {
      showToast('Format email dukungan tidak valid', 'error');
      return;
    }

    setPendingSaveSection('General Settings & Global Locale');
    setPendingChangesSummary([
      `Platform Name: ${generalForm.platformName}`,
      `Support Email: ${generalForm.supportEmail}`,
      `Timezone: ${generalForm.timezone}`,
      `Currency: ${generalForm.currency}`
    ]);
    setPendingSaveAction(() => () => {
      updateSystemSettings({
        platformName: generalForm.platformName,
        companyLegalName: generalForm.companyLegalName,
        supportEmail: generalForm.supportEmail
      });
      addSuperAdminAuditLog(
        'UPDATE_SETTINGS',
        'Global Platform Configuration',
        `Perbarui nama platform: ${generalForm.platformName}, email: ${generalForm.supportEmail}`,
        'info'
      );
      showToast('Pengaturan Umum Platform Berhasil Disimpan!');
    });
    setShowConfirmModal(true);
  };

  // ---------------------------------------------------------------------------
  // 2. PLATFORM DEFAULTS & SIGNUP FORM STATE
  // ---------------------------------------------------------------------------
  const [defaultsForm, setDefaultsForm] = useState({
    allowNewSignups: systemSettings.allowNewSignups ?? true,
    autoApproveSignups: true,
    defaultTrialDays: systemSettings.defaultTrialDays || 14,
    defaultCountry: 'Indonesia (ID)',
    defaultStorageRegion: 'asia-southeast1 (Jakarta)',
    defaultSubscriptionPlan: 'plan-starter',
    maxDefaultBranches: 2
  });

  const handleSaveDefaults = () => {
    if (defaultsForm.defaultTrialDays < 0) {
      showToast('Masa trial tidak boleh negatif', 'error');
      return;
    }

    setPendingSaveSection('Konfigurasi Registrasi & Tenant Defaults');
    setPendingChangesSummary([
      `Registrasi Mandiri: ${defaultsForm.allowNewSignups ? 'Diizinkan' : 'Ditolak'}`,
      `Masa Trial: ${defaultsForm.defaultTrialDays} Hari`,
      `Wilayah Penyimpanan Default: ${defaultsForm.defaultStorageRegion}`,
      `Paket Default: ${defaultsForm.defaultSubscriptionPlan}`
    ]);
    setPendingSaveAction(() => () => {
      updateSystemSettings({
        allowNewSignups: defaultsForm.allowNewSignups,
        defaultTrialDays: defaultsForm.defaultTrialDays
      });
      addSuperAdminAuditLog(
        'UPDATE_PLATFORM_CONFIG',
        'Global Platform Configuration',
        `Konfigurasi pendaftaran tenant diperbarui (Trial ${defaultsForm.defaultTrialDays} hari)`,
        'info'
      );
      showToast('Konfigurasi Registrasi Platform Berhasil Disimpan!');
    });
    setShowConfirmModal(true);
  };

  // ---------------------------------------------------------------------------
  // 3. MAINTENANCE MODE FORM STATE
  // ---------------------------------------------------------------------------
  const [maintForm, setMaintForm] = useState({
    maintenanceMode: systemSettings.maintenanceMode ?? false,
    maintenanceMessage: 'Sistem sedang dalam pemeliharaan rutin berkala untuk peningkatan performa server database. Harap tunggu beberapa saat.',
    scheduledStart: '2026-08-01T02:00',
    scheduledEnd: '2026-08-01T04:00',
    bypassRoles: ['superadmin', 'owner'],
    bypassEmails: 'superadmin@bos.id, devteam@bos.id'
  });

  const handleSaveMaintenance = () => {
    setPendingSaveSection('Status Mode Pemeliharaan Server');
    setPendingChangesSummary([
      `Maintenance Mode: ${maintForm.maintenanceMode ? 'AKTIF (Sistem Terkunci)' : 'NON-AKTIF (Sistem Normal)'}`,
      `Pesan Notifikasi Banner: "${maintForm.maintenanceMessage.substring(0, 40)}..."`,
      `Jadwal Pemeliharaan: ${maintForm.scheduledStart} s/d ${maintForm.scheduledEnd}`
    ]);
    setPendingSaveAction(() => () => {
      updateSystemSettings({
        maintenanceMode: maintForm.maintenanceMode
      });
      addSuperAdminAuditLog(
        'TOGGLE_MAINTENANCE_MODE',
        'Global Platform Configuration',
        `Maintenance mode diubah menjadi ${maintForm.maintenanceMode ? 'AKTIF' : 'NON-AKTIF'}`,
        maintForm.maintenanceMode ? 'danger' : 'info'
      );
      showToast(`Mode Pemeliharaan Server ${maintForm.maintenanceMode ? 'Diaktifkan' : 'Dimatikan'}!`);
    });
    setShowConfirmModal(true);
  };

  // ---------------------------------------------------------------------------
  // 4. CONFIRMATION DIALOG EXECUTION
  // ---------------------------------------------------------------------------
  const executePendingSave = () => {
    if (pendingSaveAction) {
      pendingSaveAction();
    }
    setShowConfirmModal(false);
    setPendingSaveAction(null);
    setPendingSaveSection(null);
  };

  // Calculated Stats for KPI Cards
  const activeTenantsCount = tenants.filter(t => t.status === 'active').length;
  const totalTenantsCount = tenants.length;
  const totalStorageUsed = tenants.reduce((acc, t) => acc + (t.storageUsedGb || 0), 0);
  const totalActiveUsers = tenants.reduce((acc, t) => acc + (t.activeUsersCount || 0), 0);

  return (
    <div className="space-y-6 w-full font-sans text-neutral-900 pb-12">
      
      {/* Toast Banner */}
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
              <AlertCircle className="w-4 h-4 text-red-400" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            )}
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HEADER BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 sm:p-8 rounded-3xl border border-neutral-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 bg-purple-100 text-purple-900 rounded-lg text-[10px] font-extrabold uppercase tracking-wider">
              Global Platform Control
            </span>
            <span className="text-xs text-neutral-400 font-medium">• Single Responsibility Settings</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight mt-1">
            Global Platform Configuration
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 font-medium mt-1">
            Pengaturan dasar platform SaaS seluruh instalasi: identitas perusahaan, pendaftaran default, zona waktu, dan maintenance mode.
          </p>
        </div>
      </div>

      {/* TOP SYSTEM KPI CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full">
        
        {/* KPI 1: Active Tenants */}
        <div className="bg-white p-4 sm:p-5 rounded-3xl border border-neutral-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-neutral-400 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Active Tenants</span>
            <div className="w-7 h-7 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
              <Layers className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <div className="text-lg sm:text-xl font-black text-neutral-900">
              {activeTenantsCount} <span className="text-xs text-neutral-400 font-bold">/ {totalTenantsCount}</span>
            </div>
            <p className="text-[10px] text-emerald-600 font-bold mt-1">
              {Math.round((activeTenantsCount / (totalTenantsCount || 1)) * 100)}% Rasio Aktif
            </p>
          </div>
        </div>

        {/* KPI 2: Platform Uptime */}
        <div className="bg-white p-4 sm:p-5 rounded-3xl border border-neutral-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-neutral-400 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Platform Uptime</span>
            <div className="w-7 h-7 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Wifi className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <div className="text-lg sm:text-xl font-black text-emerald-600">99.98%</div>
            <p className="text-[10px] text-neutral-400 font-bold mt-1">30 Days SLA Guarantee</p>
          </div>
        </div>

        {/* KPI 3: Current Build Version */}
        <div className="bg-white p-4 sm:p-5 rounded-3xl border border-neutral-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-neutral-400 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Platform Build</span>
            <div className="w-7 h-7 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Code2 className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <div className="text-lg sm:text-xl font-black text-neutral-900">v2.5.0</div>
            <p className="text-[10px] text-indigo-600 font-bold mt-1">Enterprise Production</p>
          </div>
        </div>

        {/* KPI 4: System Maintenance Status */}
        <div className="bg-white p-4 sm:p-5 rounded-3xl border border-neutral-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-neutral-400 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">System Mode</span>
            <div className={`w-7 h-7 rounded-xl flex items-center justify-center ${
              systemSettings.maintenanceMode ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'
            }`}>
              <Server className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <div className={`text-sm sm:text-base font-black ${
              systemSettings.maintenanceMode ? 'text-red-600' : 'text-emerald-600'
            }`}>
              {systemSettings.maintenanceMode ? 'MAINTENANCE' : 'NORMAL (LIVE)'}
            </div>
            <p className="text-[10px] text-neutral-400 font-bold mt-1">
              {systemSettings.maintenanceMode ? 'Akses Tenant Dibatasi' : 'Seluruh Service Aktif'}
            </p>
          </div>
        </div>

      </div>

      {/* SECTION TABS NAVIGATION BAR */}
      <div className="bg-white rounded-3xl p-2 border border-neutral-200/80 shadow-xs flex items-center gap-1.5 overflow-x-auto scrollbar-none">
        
        <button
          onClick={() => setActiveSection('general')}
          className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeSection === 'general' ? 'bg-purple-950 text-white shadow-xs' : 'text-neutral-600 hover:bg-neutral-100'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>1. General & Locale</span>
        </button>

        <button
          onClick={() => setActiveSection('defaults')}
          className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeSection === 'defaults' ? 'bg-purple-950 text-white shadow-xs' : 'text-neutral-600 hover:bg-neutral-100'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>2. Registration & Defaults</span>
        </button>

        <button
          onClick={() => setActiveSection('maintenance')}
          className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeSection === 'maintenance' ? 'bg-purple-950 text-white shadow-xs' : 'text-neutral-600 hover:bg-neutral-100'
          }`}
        >
          <Server className="w-4 h-4" />
          <span>3. Maintenance Mode</span>
        </button>

        <button
          onClick={() => setActiveSection('health')}
          className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeSection === 'health' ? 'bg-purple-950 text-white shadow-xs' : 'text-neutral-600 hover:bg-neutral-100'
          }`}
        >
          <Info className="w-4 h-4" />
          <span>4. System Info & Health</span>
        </button>

      </div>

      {/* MAIN CONTENT PANELS */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-xs">
        
        {/* ------------------------------------------------------------------ */}
        {/* 1. GENERAL SETTINGS */}
        {/* ------------------------------------------------------------------ */}
        {activeSection === 'general' && (
          <div className="space-y-6 max-w-4xl">
            <div className="border-b border-neutral-100 pb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-neutral-900">General Settings & Global Locale</h3>
                <p className="text-xs text-neutral-500 font-medium">Konfigurasi identitas resmi platform, email dukungan, zona waktu, dan format mata uang default.</p>
              </div>
              <button
                onClick={handleSaveGeneral}
                className="px-5 py-2.5 bg-purple-950 hover:bg-black text-white rounded-2xl text-xs font-bold flex items-center gap-2 shadow-xs transition"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Perubahan</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs font-medium">
              <div>
                <label className="block text-neutral-700 font-bold mb-1">Nama Platform SaaS *</label>
                <input
                  type="text"
                  value={generalForm.platformName}
                  onChange={(e) => setGeneralForm({ ...generalForm, platformName: e.target.value })}
                  placeholder="BOS POS Cloud SaaS"
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div>
                <label className="block text-neutral-700 font-bold mb-1">Nama Legal Perusahaan SaaS *</label>
                <input
                  type="text"
                  value={generalForm.companyLegalName}
                  onChange={(e) => setGeneralForm({ ...generalForm, companyLegalName: e.target.value })}
                  placeholder="PT BOS Teknologi Indonesia"
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div>
                <label className="block text-neutral-700 font-bold mb-1">Email Dukungan Utama (Support) *</label>
                <input
                  type="email"
                  value={generalForm.supportEmail}
                  onChange={(e) => setGeneralForm({ ...generalForm, supportEmail: e.target.value })}
                  placeholder="support@bos.id"
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div>
                <label className="block text-neutral-700 font-bold mb-1">Zona Waktu Platform (Timezone Default)</label>
                <select
                  value={generalForm.timezone}
                  onChange={(e) => setGeneralForm({ ...generalForm, timezone: e.target.value })}
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600"
                >
                  <option value="Asia/Jakarta (UTC+7)">Asia/Jakarta (WIB • UTC+7)</option>
                  <option value="Asia/Makassar (UTC+8)">Asia/Makassar (WITA • UTC+8)</option>
                  <option value="Asia/Jayapura (UTC+9)">Asia/Jayapura (WIT • UTC+9)</option>
                  <option value="Asia/Singapore (UTC+8)">Asia/Singapore (SGT • UTC+8)</option>
                </select>
              </div>

              <div>
                <label className="block text-neutral-700 font-bold mb-1">Bahasa Default Sistem</label>
                <select
                  value={generalForm.language}
                  onChange={(e) => setGeneralForm({ ...generalForm, language: e.target.value })}
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600"
                >
                  <option value="id-ID">Bahasa Indonesia (ID)</option>
                  <option value="en-US">English (United States)</option>
                </select>
              </div>

              <div>
                <label className="block text-neutral-700 font-bold mb-1">Mata Uang Default (Currency)</label>
                <select
                  value={generalForm.currency}
                  onChange={(e) => setGeneralForm({ ...generalForm, currency: e.target.value })}
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600"
                >
                  <option value="IDR">Rupiah Indonesia (IDR - Rp)</option>
                  <option value="USD">US Dollar (USD - $)</option>
                  <option value="SGD">Singapore Dollar (SGD - S$)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* 2. REGISTRATION & DEFAULTS */}
        {/* ------------------------------------------------------------------ */}
        {activeSection === 'defaults' && (
          <div className="space-y-6 max-w-4xl">
            <div className="border-b border-neutral-100 pb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-neutral-900">Registration & Tenant Defaults</h3>
                <p className="text-xs text-neutral-500 font-medium">Aturan pendaftaran mandiri calon tenant baru, durasi trial, dan wilayah penyimpanan.</p>
              </div>
              <button
                onClick={handleSaveDefaults}
                className="px-5 py-2.5 bg-purple-950 hover:bg-black text-white rounded-2xl text-xs font-bold flex items-center gap-2 shadow-xs transition"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Konfigurasi</span>
              </button>
            </div>

            <div className="space-y-4 text-xs font-medium">
              <div className="p-4 bg-purple-50/50 border border-purple-100 rounded-2xl flex items-center justify-between">
                <div>
                  <p className="font-extrabold text-purple-950">Izinkan Pendaftaran Tenant Baru Mandiri (Self Signup)</p>
                  <p className="text-[11px] text-purple-700 font-medium mt-0.5">Membuka portal registrasi online bagi calon tenant publik di website resmi.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={defaultsForm.allowNewSignups} 
                    onChange={(e) => setDefaultsForm({ ...defaultsForm, allowNewSignups: e.target.checked })} 
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-950"></div>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <div>
                  <label className="block text-neutral-700 font-bold mb-1">Durasi Masa Trial Gratis (Hari)</label>
                  <input
                    type="number"
                    value={defaultsForm.defaultTrialDays}
                    onChange={(e) => setDefaultsForm({ ...defaultsForm, defaultTrialDays: parseInt(e.target.value) || 0 })}
                    className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600"
                  />
                </div>

                <div>
                  <label className="block text-neutral-700 font-bold mb-1">Paket Default Registrasi Baru</label>
                  <select
                    value={defaultsForm.defaultSubscriptionPlan}
                    onChange={(e) => setDefaultsForm({ ...defaultsForm, defaultSubscriptionPlan: e.target.value })}
                    className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600"
                  >
                    {subscriptionPlans.map(p => (
                      <option key={p.id} value={p.id}>{p.name} (Rp {p.priceMonthly.toLocaleString('id-ID')}/bln)</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-neutral-700 font-bold mb-1">Wilayah Penyimpanan Cloud Default</label>
                  <select
                    value={defaultsForm.defaultStorageRegion}
                    onChange={(e) => setDefaultsForm({ ...defaultsForm, defaultStorageRegion: e.target.value })}
                    className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600"
                  >
                    <option value="asia-southeast1 (Jakarta)">asia-southeast1 (Jakarta, Indonesia)</option>
                    <option value="asia-southeast2 (Singapore)">asia-southeast2 (Singapore)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-neutral-700 font-bold mb-1">Negara Operasional Default</label>
                  <input
                    type="text"
                    readOnly
                    value={defaultsForm.defaultCountry}
                    className="w-full p-3 bg-neutral-100 border border-neutral-200 rounded-2xl font-bold text-neutral-700"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* 3. MAINTENANCE MODE */}
        {/* ------------------------------------------------------------------ */}
        {activeSection === 'maintenance' && (
          <div className="space-y-6 max-w-4xl">
            <div className="border-b border-neutral-100 pb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-neutral-900">Maintenance Mode & System Banner</h3>
                <p className="text-xs text-neutral-500 font-medium">Penguncian sistem sementara untuk migrasi database atau pemeliharaan server.</p>
              </div>
              <button
                onClick={handleSaveMaintenance}
                className="px-5 py-2.5 bg-purple-950 hover:bg-black text-white rounded-2xl text-xs font-bold flex items-center gap-2 shadow-xs transition"
              >
                <Save className="w-4 h-4" />
                <span>Update Status Server</span>
              </button>
            </div>

            <div className="space-y-4 text-xs font-medium">
              <div className={`p-5 rounded-3xl border flex items-center justify-between transition ${
                maintForm.maintenanceMode ? 'bg-red-50 border-red-200 text-red-950' : 'bg-neutral-50 border-neutral-200 text-neutral-900'
              }`}>
                <div>
                  <p className="font-black text-base">
                    {maintForm.maintenanceMode ? '🔴 Maintenance Mode AKTIF (Sistem Terkunci)' : '🟢 Maintenance Mode NON-AKTIF (Sistem Live Normal)'}
                  </p>
                  <p className="text-xs opacity-80 mt-1">
                    {maintForm.maintenanceMode 
                      ? 'Seluruh kasir & tenant tidak dapat memproses transaksi, kecuali akun yang ada di daftar Bypass Whitelist.'
                      : 'Seluruh tenant, kasir, dan layanan API berjalan dengan normal.'
                    }
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input 
                    type="checkbox" 
                    checked={maintForm.maintenanceMode} 
                    onChange={(e) => setMaintForm({ ...maintForm, maintenanceMode: e.target.checked })} 
                    className="sr-only peer"
                  />
                  <div className="w-12 h-6 bg-neutral-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
                </label>
              </div>

              <div>
                <label className="block text-neutral-700 font-bold mb-1">Pesan Banner Notifikasi Pemeliharaan</label>
                <textarea
                  rows={3}
                  value={maintForm.maintenanceMessage}
                  onChange={(e) => setMaintForm({ ...maintForm, maintenanceMessage: e.target.value })}
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-medium focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-neutral-700 font-bold mb-1">Estimasi Waktu Mulai</label>
                  <input
                    type="datetime-local"
                    value={maintForm.scheduledStart}
                    onChange={(e) => setMaintForm({ ...maintForm, scheduledStart: e.target.value })}
                    className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold"
                  />
                </div>
                <div>
                  <label className="block text-neutral-700 font-bold mb-1">Estimasi Waktu Selesai</label>
                  <input
                    type="datetime-local"
                    value={maintForm.scheduledEnd}
                    onChange={(e) => setMaintForm({ ...maintForm, scheduledEnd: e.target.value })}
                    className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* 4. SYSTEM INFO & HEALTH */}
        {/* ------------------------------------------------------------------ */}
        {activeSection === 'health' && (
          <div className="space-y-6 max-w-4xl">
            <div className="border-b border-neutral-100 pb-4">
              <h3 className="text-lg font-extrabold text-neutral-900">System Information & Infrastructure Health</h3>
              <p className="text-xs text-neutral-500 font-medium">Metrik performa runtime cluster Cloud Run, versi rilis, dan ketersediaan service.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-medium">
              <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200/80">
                <span className="text-neutral-400 font-bold block mb-1 uppercase tracking-wider text-[10px]">VERSI RUNTIME PLATFORM</span>
                <p className="font-extrabold text-neutral-900 text-sm">BOS POS Enterprise v2.5.0</p>
                <p className="text-neutral-500 mt-1">Built with React 18, Vite, TypeScript & Tailwind CSS</p>
              </div>

              <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200/80">
                <span className="text-neutral-400 font-bold block mb-1 uppercase tracking-wider text-[10px]">DATABASE CLUSTER STATUS</span>
                <p className="font-extrabold text-emerald-600 text-sm flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Healthy (PostgreSQL + Redis Cache)
                </p>
                <p className="text-neutral-500 mt-1">Latensi rata-rata kueri: 4.2ms</p>
              </div>

              <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200/80">
                <span className="text-neutral-400 font-bold block mb-1 uppercase tracking-wider text-[10px]">NODE ENVIRONMENT</span>
                <p className="font-extrabold text-neutral-900 text-sm">production (Cloud Run Container)</p>
                <p className="text-neutral-500 mt-1">Ingress Port: 3000 (Reverse Proxy Active)</p>
              </div>

              <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200/80">
                <span className="text-neutral-400 font-bold block mb-1 uppercase tracking-wider text-[10px]">SERVER UPTIME</span>
                <p className="font-extrabold text-emerald-600 text-sm">99.98% (30-Day SLA)</p>
                <p className="text-neutral-500 mt-1">Total Waktu Aktif: 720 Jam tanpa gangguan</p>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* CONFIRMATION SAVE MODAL */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl space-y-4 border border-neutral-200">
            <div className="flex justify-between items-center border-b border-neutral-100 pb-3">
              <h3 className="text-base font-extrabold text-neutral-900">Konfirmasi Simpan Pengaturan</h3>
              <button onClick={() => setShowConfirmModal(false)} className="text-neutral-400 hover:text-neutral-700">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-neutral-600 font-medium">
                Apakah Anda yakin ingin menyimpan perubahan pada <strong className="text-neutral-900">{pendingSaveSection}</strong>?
              </p>

              <div className="bg-purple-50 p-3 rounded-2xl border border-purple-100 space-y-1">
                <span className="font-bold text-purple-900 block text-[11px]">Ringkasan Perubahan:</span>
                {pendingChangesSummary.map((item, idx) => (
                  <p key={idx} className="text-purple-800 text-[11px] font-mono">• {item}</p>
                ))}
              </div>
            </div>

            <div className="pt-3 flex gap-2">
              <button onClick={() => setShowConfirmModal(false)} className="w-full py-3 bg-neutral-100 text-neutral-700 rounded-xl font-bold hover:bg-neutral-200 transition">Batal</button>
              <button onClick={executePendingSave} className="w-full py-3 bg-purple-950 text-white rounded-xl font-bold hover:bg-black transition shadow-xs">Ya, Simpan Perubahan</button>
            </div>
          </motion.div>
        </div>
      )}

    </div>
  );
}

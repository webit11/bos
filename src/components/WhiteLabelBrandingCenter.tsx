import React, { useState, useRef, useMemo, useEffect } from 'react';
import { useStateContext } from '../context/StateContext';
import { WhiteLabelConfig } from '../types';
import { 
  Palette, Globe, Shield, Lock, Eye, CheckCircle2, RefreshCw, Save, Upload, Copy, Check, 
  Info, FileText, Smartphone, Mail, Receipt, LayoutDashboard, Monitor, Moon, Sun, RotateCcw, 
  Image as ImageIcon, AlertCircle, ArrowRight, Layers, Trash2, Sparkles, Sliders, ExternalLink, 
  History, Download, Send, ChevronRight, X, AlertTriangle, Building2, Terminal,
  ShieldCheck, Zap, HelpCircle, CheckCircle, Tablet, ZoomIn, ZoomOut, CheckCircle as CheckIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Preset Brand Assets Library for Instant Selection
const PRESET_ASSETS = {
  logos: [
    { name: 'Purple Hexagon (Default)', url: 'https://images.unsplash.com/photo-1556742049-0a67568d0d9f?w=200' },
    { name: 'Minimalist Vector Shield', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200' },
    { name: 'Geometric Sapphire', url: 'https://images.unsplash.com/photo-1618005198919-d3d4b5a92ead?w=200' },
    { name: 'Enterprise Golden Crown', url: 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?w=200' }
  ],
  darkLogos: [
    { name: 'White Neon Hexagon', url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=200' },
    { name: 'Light Platinum Vector', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200' },
    { name: 'Cyber Blue Minimal', url: 'https://images.unsplash.com/photo-1618005198919-d3d4b5a92ead?w=200' }
  ],
  favicons: [
    { name: 'Favicon Purple (32x32)', url: 'https://images.unsplash.com/photo-1556742049-0a67568d0d9f?w=32' },
    { name: 'Favicon Blue (32x32)', url: 'https://images.unsplash.com/photo-1618005198919-d3d4b5a92ead?w=32' },
    { name: 'Favicon Emerald (32x32)', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=32' }
  ],
  loginBgs: [
    { name: 'Modern Retail Cashier (Default)', url: 'https://images.unsplash.com/photo-1556740749-887f6717d7e4?w=1200' },
    { name: 'Luxury Café Atmosphere', url: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=1200' },
    { name: 'Minimalist Dark Studio', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200' },
    { name: 'Abstract Gradient Wave', url: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=1200' }
  ]
};

// Preset Color Palettes
const PRESET_PALETTES = [
  { name: 'Royal Purple', primary: '#4C1D95', secondary: '#6D28D9', bg: '#F9FAFB' },
  { name: 'Emerald Enterprise', primary: '#047857', secondary: '#10B981', bg: '#F4FBF7' },
  { name: 'Ocean Sapphire', primary: '#1D4ED8', secondary: '#3B82F6', bg: '#F0F5FF' },
  { name: 'Onyx Dark Luxury', primary: '#111827', secondary: '#374151', bg: '#1F2937' },
  { name: 'Crimson Power', primary: '#B91C1C', secondary: '#EF4444', bg: '#FFF5F5' },
  { name: 'Amber Gold', primary: '#D97706', secondary: '#F59E0B', bg: '#FFFBEB' }
];

// Dynamic Variables List
const DYNAMIC_VARIABLES = [
  { tag: '{tenant_name}', label: 'Nama Tenant' },
  { tag: '{owner_name}', label: 'Nama Pemilik' },
  { tag: '{invoice_id}', label: 'Nomor Faktur' },
  { tag: '{total_amount}', label: 'Total Nominal' },
  { tag: '{date}', label: 'Tanggal & Waktu' },
  { tag: '{support_email}', label: 'Email Helpdesk' },
  { tag: '{login_url}', label: 'Tautan Login' },
  { tag: '{branch_name}', label: 'Nama Cabang' }
];

export default function WhiteLabelBrandingCenter() {
  const { 
    whiteLabelConfig, 
    updateWhiteLabelConfig, 
    addSuperAdminAuditLog,
    currentUser
  } = useStateContext();

  // Active Navigation Tab
  const [activeTab, setActiveTab] = useState<
    'identity' | 'assets' | 'theme' | 'domain' | 'login' | 'email' | 'document' | 'mobile' | 'history'
  >('identity');

  // Preview View Mode in Right Simulator Panel
  const [previewMode, setPreviewMode] = useState<
    'dashboard' | 'tablet' | 'mobile' | 'login' | 'receipt' | 'email' | 'pdf'
  >('dashboard');

  // Live Preview Dark / Light toggle for simulator
  const [previewDarkTheme, setPreviewDarkTheme] = useState(false);

  // Side-by-Side Live Preview Panel Toggle
  const [showLivePreview, setShowLivePreview] = useState(true);

  // Form State
  const [form, setForm] = useState<WhiteLabelConfig>({
    appName: whiteLabelConfig.appName || 'BOS POS Cloud Engine',
    companyTitle: whiteLabelConfig.companyTitle || 'BOS POS Omnichannel Retail & F&B Management System',
    logoUrl: whiteLabelConfig.logoUrl || PRESET_ASSETS.logos[0].url,
    faviconUrl: whiteLabelConfig.faviconUrl || PRESET_ASSETS.favicons[0].url,
    primaryColor: whiteLabelConfig.primaryColor || '#4C1D95',
    secondaryColor: whiteLabelConfig.secondaryColor || '#6D28D9',
    accentColor: whiteLabelConfig.accentColor || '#8B5CF6',
    customCss: whiteLabelConfig.customCss || '/* Custom White-Label Stylesheet Overrides */\n.btn-primary { border-radius: 12px; font-weight: 700; }',
    supportPortalUrl: whiteLabelConfig.supportPortalUrl || 'https://support.bos.id',
    loginBgUrl: whiteLabelConfig.loginBgUrl || PRESET_ASSETS.loginBgs[0].url,
    emailHeaderBanner: whiteLabelConfig.emailHeaderBanner || 'https://images.unsplash.com/photo-1557683316-973673baf926?w=600',

    // Platform Identity
    shortName: whiteLabelConfig.shortName || 'BOS POS',
    tagline: whiteLabelConfig.tagline || 'System Operasi Kasir & Multi-Branch Enterprise',
    companyLegalName: whiteLabelConfig.companyLegalName || 'PT BOS Teknologi Indonesia',

    // Brand Assets
    darkLogoUrl: whiteLabelConfig.darkLogoUrl || PRESET_ASSETS.darkLogos[0].url,
    loginLogoUrl: whiteLabelConfig.loginLogoUrl || whiteLabelConfig.logoUrl || PRESET_ASSETS.logos[0].url,
    emailLogoUrl: whiteLabelConfig.emailLogoUrl || whiteLabelConfig.logoUrl || PRESET_ASSETS.logos[0].url,
    appIconUrl: whiteLabelConfig.appIconUrl || PRESET_ASSETS.logos[0].url,
    splashScreenUrl: whiteLabelConfig.splashScreenUrl || PRESET_ASSETS.loginBgs[0].url,

    // Colors & Theme
    successColor: whiteLabelConfig.successColor || '#10B981',
    warningColor: whiteLabelConfig.warningColor || '#F59E0B',
    dangerColor: whiteLabelConfig.dangerColor || '#EF4444',
    backgroundColor: whiteLabelConfig.backgroundColor || '#F9FAFB',
    sidebarTheme: whiteLabelConfig.sidebarTheme || 'dark',
    buttonStyle: whiteLabelConfig.buttonStyle || 'rounded',
    fontFamily: whiteLabelConfig.fontFamily || 'Inter',

    // Domain & White-Label
    customDomain: whiteLabelConfig.customDomain || 'pos.myenterprisebrand.com',
    defaultSubdomain: whiteLabelConfig.defaultSubdomain || 'cloudpos.bos.id',
    sslStatus: whiteLabelConfig.sslStatus || 'active',
    defaultTenantUrlPattern: whiteLabelConfig.defaultTenantUrlPattern || 'https://{tenant}.bos.id',
    allowTenantCustomCname: whiteLabelConfig.allowTenantCustomCname ?? true,

    // Login Experience
    welcomeTitle: whiteLabelConfig.welcomeTitle || 'Selamat Datang di Portal Bisnis Enterprise',
    welcomeMessage: whiteLabelConfig.welcomeMessage || 'Kelola seluruh transaksi outlet, inventaris, dan laporan keuangan dalam satu platform terpadu.',
    footerText: whiteLabelConfig.footerText || 'BOS POS Omnichannel Retail & F&B Management System',
    copyrightText: whiteLabelConfig.copyrightText || '© 2026 PT BOS Teknologi Indonesia. All Rights Reserved.',
    termsUrl: whiteLabelConfig.termsUrl || 'https://bos.id/terms',
    privacyUrl: whiteLabelConfig.privacyUrl || 'https://bos.id/privacy',

    // Email Branding
    emailSenderName: whiteLabelConfig.emailSenderName || 'BOS POS Cloud Notification Engine',
    emailSenderEmail: whiteLabelConfig.emailSenderEmail || 'noreply@bos.id',
    emailLogoUrlHeader: whiteLabelConfig.emailLogoUrlHeader || whiteLabelConfig.logoUrl || PRESET_ASSETS.logos[0].url,
    emailFooterText: whiteLabelConfig.emailFooterText || 'PT BOS Teknologi Indonesia • Gedung Cyber 2 Lt. 18, Jakarta Selatan',
    emailSignature: whiteLabelConfig.emailSignature || 'Salam Hangat,\nTim Customer Success BOS POS Platform',

    // Document Branding
    invoiceLogoUrl: whiteLabelConfig.invoiceLogoUrl || whiteLabelConfig.logoUrl || PRESET_ASSETS.logos[0].url,
    pdfHeaderTitle: whiteLabelConfig.pdfHeaderTitle || 'LAPORAN TRANSAKSI & OPERASIONAL BISNIS',
    pdfFooterText: whiteLabelConfig.pdfFooterText || 'Dokumen resmi ini di-generate secara otomatis oleh BOS POS Engine.',
    reportWatermark: whiteLabelConfig.reportWatermark || 'CONFIDENTIAL - INTERNAL ONLY',
    receiptLogoUrl: whiteLabelConfig.receiptLogoUrl || whiteLabelConfig.logoUrl || PRESET_ASSETS.logos[0].url,
    receiptHeaderText: whiteLabelConfig.receiptHeaderText || 'TERIMA KASIH ATAS KUNJUNGAN ANDA',

    // Mobile App Branding
    mobileAppName: whiteLabelConfig.mobileAppName || 'BOS POS Mobile',
    mobilePackageId: whiteLabelConfig.mobilePackageId || 'com.bospos.omnichannel',
    mobileSplashUrl: whiteLabelConfig.mobileSplashUrl || PRESET_ASSETS.loginBgs[0].url,
    mobileAppIconUrl: whiteLabelConfig.mobileAppIconUrl || PRESET_ASSETS.logos[0].url,
    mobileThemeColor: whiteLabelConfig.mobileThemeColor || '#4C1D95'
  });

  // Track draft save status
  const [lastDraftSavedTime, setLastDraftSavedTime] = useState<string | null>(null);

  // Check if form is dirty (unsaved changes)
  const isDirty = useMemo(() => {
    return JSON.stringify(form) !== JSON.stringify(whiteLabelConfig);
  }, [form, whiteLabelConfig]);

  // Check required fields validity
  const validationErrors = useMemo(() => {
    const errors: string[] = [];
    if (!form.appName?.trim()) errors.push('Nama Platform (App Name) wajib diisi');
    if (!form.companyTitle?.trim()) errors.push('Judul Perusahaan wajib diisi');
    if (!form.logoUrl?.trim()) errors.push('Logo Utama wajib diisi');
    if (!form.faviconUrl?.trim()) errors.push('Favicon wajib diisi');
    if (!form.primaryColor?.trim()) errors.push('Warna Utama wajib diisi');
    return errors;
  }, [form]);

  const isFormValid = validationErrors.length === 0;

  // Domain DNS Verification Tool state
  const [enforceHttps, setEnforceHttps] = useState(true);
  const [dnsTesting, setDnsTesting] = useState(false);
  const [dnsTestResult, setDnsTestResult] = useState<{ success: boolean; message: string; details: string[] } | null>(null);

  // Asset Upload Validation & Compression simulator state
  const [uploadStats, setUploadStats] = useState<Record<string, { sizeOriginal: string; sizeCompressed: string; dimensions: string; status: string }>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeUploadField, setActiveUploadField] = useState<keyof WhiteLabelConfig | null>(null);

  // Modals State
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showAssetPickerModal, setShowAssetPickerModal] = useState(false);
  const [pickerTargetField, setPickerTargetField] = useState<keyof WhiteLabelConfig | null>(null);

  // Target input field for variable insertion chip
  const [focusedInput, setFocusedInput] = useState<keyof WhiteLabelConfig>('emailFooterText');

  // Version History Log
  const [versionHistory, setVersionHistory] = useState([
    {
      version: 'v2.5.0 (Current Live)',
      timestamp: '2026-07-28 21:45:00',
      publishedBy: currentUser?.name || 'Super Admin',
      summary: 'Main branding update: Royal Purple accent (#4C1D95), updated invoice header, & custom domain pos.myenterprisebrand.com',
      snapshot: { ...whiteLabelConfig }
    },
    {
      version: 'v2.4.2',
      timestamp: '2026-07-20 14:10:00',
      publishedBy: 'Dev Lead Admin',
      summary: 'Updated dark mode logo asset & email notification signature footer',
      snapshot: { ...whiteLabelConfig, primaryColor: '#1D4ED8' }
    },
    {
      version: 'v2.4.0',
      timestamp: '2026-07-01 09:00:00',
      publishedBy: 'System Auto Setup',
      summary: 'Initial Multi-Tenant White-Label Setup',
      snapshot: { ...whiteLabelConfig }
    }
  ]);

  // Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info' | 'warning'>('success');

  const showToast = (msg: string, type: 'success' | 'error' | 'info' | 'warning' = 'success') => {
    setToastMessage(msg);
    setToastType(type);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Field Update Handler
  const handleChange = (field: keyof WhiteLabelConfig, val: any) => {
    setForm(prev => ({ ...prev, [field]: val }));
  };

  // Asset Picker Helpers
  const openAssetPicker = (field: keyof WhiteLabelConfig) => {
    setPickerTargetField(field);
    setShowAssetPickerModal(true);
  };

  const selectAssetFromPicker = (url: string) => {
    if (pickerTargetField) {
      handleChange(pickerTargetField, url);
      showToast('Aset visual berhasil diperbarui!');
    }
    setShowAssetPickerModal(false);
    setPickerTargetField(null);
  };

  // Asset Upload & Compression Simulator
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, field: keyof WhiteLabelConfig) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validation
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml', 'image/webp', 'image/x-icon'];
    if (!validTypes.includes(file.type)) {
      showToast('Format file harus berupa PNG, JPG, WebP, SVG, atau ICO!', 'error');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast('Ukuran file maksimal 5 MB!', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      handleChange(field, dataUrl);

      // Simulate asset validation & high-quality WebP compression
      const origKb = (file.size / 1024).toFixed(0);
      const compKb = Math.max(12, Math.round(parseFloat(origKb) * 0.15));
      
      setUploadStats(prev => ({
        ...prev,
        [field]: {
          sizeOriginal: `${origKb} KB`,
          sizeCompressed: `${compKb} KB (Auto-Optimized WebP)`,
          dimensions: field === 'faviconUrl' ? '32x32 px' : field === 'appIconUrl' ? '512x512 px' : '1024x768 px',
          status: 'Valid & Terkompresi'
        }
      }));

      showToast(`File ${file.name} berhasil diunggah & di-kompresi secara otomatis (${origKb}KB → ${compKb}KB)!`);
    };
    reader.readAsDataURL(file);
  };

  // Trigger File Input Click
  const triggerFileUpload = (field: keyof WhiteLabelConfig) => {
    setActiveUploadField(field);
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Save Draft Action
  const handleSaveDraft = () => {
    try {
      localStorage.setItem('whitelabel_draft_config', JSON.stringify(form));
      const nowTime = new Date().toLocaleTimeString('id-ID');
      setLastDraftSavedTime(nowTime);
      showToast(`Draf konfigurasi branding tersimpan pukul ${nowTime}!`, 'info');
    } catch {
      showToast('Draf disimpan di memori sesi aktif.', 'info');
    }
  };

  // Check saved draft on mount
  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem('whitelabel_draft_config');
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (parsed && typeof parsed === 'object') {
          setForm(prev => ({ ...prev, ...parsed }));
        }
      }
    } catch {
      // fallback
    }
  }, []);

  // Publish Action
  const handlePublishChanges = () => {
    if (!isFormValid) {
      showToast('Harap lengkapi seluruh field wajib sebelum menerbitkan!', 'error');
      return;
    }

    updateWhiteLabelConfig(form);
    
    // Synchronize browser title and favicon in real time
    if (form.appName) {
      document.title = `${form.appName} | Platform White-Label`;
    }
    if (form.faviconUrl) {
      const link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']") || document.createElement('link');
      link.type = 'image/x-icon';
      link.rel = 'shortcut icon';
      link.href = form.faviconUrl;
      document.getElementsByTagName('head')[0].appendChild(link);
    }

    // Add Audit Log
    addSuperAdminAuditLog(
      'UPDATE_BRANDING_SETTINGS',
      'White-Label Management Center',
      `Menerbitkan versi branding baru platform (${form.appName} - Color: ${form.primaryColor})`,
      'info'
    );

    // Add to version history
    const nextVer = `v2.5.${versionHistory.length}`;
    const newHistoryEntry = {
      version: `${nextVer} (Live)`,
      timestamp: new Date().toLocaleString('id-ID'),
      publishedBy: currentUser?.name || 'Super Admin',
      summary: `Perubahan branding: Name "${form.appName}", Color "${form.primaryColor}", Custom Domain "${form.customDomain || 'Default'}"`,
      snapshot: { ...form }
    };

    setVersionHistory(prev => [newHistoryEntry, ...prev.map(h => ({ ...h, version: h.version.replace(' (Current Live)', '').replace(' (Live)', '') }))]);
    setShowPublishModal(false);
    
    // Clear local draft flag
    try {
      localStorage.removeItem('whitelabel_draft_config');
    } catch {}

    showToast('Berhasil! Konfigurasi White-Label Branding resmi diterbitkan secara global!');
  };

  // Reset to Factory Default Action
  const handleResetDefault = () => {
    const defaultVal: WhiteLabelConfig = {
      appName: 'BOS POS Cloud Engine',
      companyTitle: 'BOS POS Omnichannel Retail & F&B Management System',
      logoUrl: PRESET_ASSETS.logos[0].url,
      faviconUrl: PRESET_ASSETS.favicons[0].url,
      primaryColor: '#4C1D95',
      secondaryColor: '#6D28D9',
      accentColor: '#8B5CF6',
      customCss: '/* Custom White-Label Stylesheet Overrides */\n.btn-primary { border-radius: 12px; font-weight: 700; }',
      supportPortalUrl: 'https://support.bos.id',
      loginBgUrl: PRESET_ASSETS.loginBgs[0].url,
      emailHeaderBanner: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=600',
      shortName: 'BOS POS',
      tagline: 'System Operasi Kasir & Multi-Branch Enterprise',
      companyLegalName: 'PT BOS Teknologi Indonesia',
      fontFamily: 'Inter',
      sidebarTheme: 'dark',
      buttonStyle: 'rounded'
    };
    setForm(defaultVal);
    setShowResetModal(false);
    try {
      localStorage.removeItem('whitelabel_draft_config');
    } catch {}
    showToast('Formulir branding dikembalikan ke konfigurasi standar pabrik.');
  };

  // Restore snapshot version
  const handleRestoreSnapshot = (snapshot: WhiteLabelConfig, ver: string) => {
    setForm(snapshot);
    addSuperAdminAuditLog(
      'UPDATE_BRANDING_SETTINGS',
      'White-Label Management Center',
      `Melakukan Rollback konfigurasi branding ke versi ${ver}`,
      'warning'
    );
    showToast(`Snapshot ${ver} dimuat ke editor draf. Klik "Terbitkan Branding" untuk mengaktifkan!`, 'info');
  };

  // Live DNS Lookup Test Tool
  const runDnsVerificationTest = () => {
    setDnsTesting(true);
    setDnsTestResult(null);

    setTimeout(() => {
      setDnsTesting(false);
      setDnsTestResult({
        success: true,
        message: 'DNS & CNAME Record Terverifikasi Sempurna!',
        details: [
          `CNAME ${form.customDomain || 'pos.myenterprisebrand.com'} -> ${form.defaultSubdomain || 'cloudpos.bos.id'} (OK)`,
          'A Record IP 34.120.89.41 (OK)',
          'SSL Certificate: Let\'s Encrypt Wildcard RSA 2048-bit (ACTIVE)',
          'HTTPS Strict Transport Security (HSTS): Enabled'
        ]
      });
      showToast('Uji verifikasi DNS CNAME berhasil! Domain dapat digunakan.');
    }, 1500);
  };

  // Insert Dynamic Variable into Form Handler
  const insertVariableTo = (field: keyof WhiteLabelConfig, tag: string) => {
    const current = (form[field] as string) || '';
    handleChange(field, `${current} ${tag}`);
    showToast(`Variabel ${tag} ditambahkan ke ${field}!`);
  };

  // Navigation Items Definitions
  const NAV_ITEMS = [
    { 
      id: 'identity' as const, 
      label: 'Brand Identity', 
      icon: Building2, 
      desc: 'Nama platform, slogan, & legal',
      isValid: !!form.appName && !!form.companyTitle
    },
    { 
      id: 'assets' as const, 
      label: 'Brand Assets', 
      icon: ImageIcon, 
      desc: 'Logo, favicon, splash screen',
      isValid: !!form.logoUrl && !!form.faviconUrl
    },
    { 
      id: 'theme' as const, 
      label: 'Theme & Colors', 
      icon: Palette, 
      desc: 'Palet warna & custom CSS',
      isValid: !!form.primaryColor
    },
    { 
      id: 'domain' as const, 
      label: 'Domain & SSL', 
      icon: Globe, 
      desc: 'Custom CNAME & sertifikat SSL',
      isValid: true
    },
    { 
      id: 'login' as const, 
      label: 'Authentication / Login', 
      icon: Lock, 
      desc: 'Halaman login & latar belakang',
      isValid: true
    },
    { 
      id: 'email' as const, 
      label: 'Email Templates', 
      icon: Mail, 
      desc: 'Pengirim, header, & tanda tangan',
      isValid: true
    },
    { 
      id: 'document' as const, 
      label: 'Documents & Receipts', 
      icon: Receipt, 
      desc: 'Faktur PDF & struk kasir',
      isValid: true
    },
    { 
      id: 'mobile' as const, 
      label: 'Mobile Application', 
      icon: Smartphone, 
      desc: 'Aplikasi Android & iOS',
      isValid: true
    },
    { 
      id: 'history' as const, 
      label: 'Version History & Audit', 
      icon: History, 
      desc: 'Riwayat terbitan & rollback',
      isValid: true
    },
  ];

  return (
    <div className="space-y-6 w-full font-sans text-neutral-900 pb-20">
      
      {/* Hidden File Input for Image Uploads */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={(e) => activeUploadField && handleFileUpload(e, activeUploadField)} 
        accept="image/png, image/jpeg, image/jpg, image/svg+xml, image/webp, image/x-icon" 
        className="hidden" 
      />

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-6 right-6 z-50 px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 border text-xs font-bold ${
              toastType === 'error' 
                ? 'bg-red-950 text-red-100 border-red-800' 
                : toastType === 'warning'
                ? 'bg-amber-950 text-amber-100 border-amber-800'
                : toastType === 'info'
                ? 'bg-purple-950 text-purple-100 border-purple-800'
                : 'bg-neutral-900 text-white border-neutral-800'
            }`}
          >
            {toastType === 'error' ? (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            ) : toastType === 'warning' ? (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            ) : toastType === 'info' ? (
              <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HEADER CONTROL BAR */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5 bg-white p-6 sm:p-7 rounded-3xl border border-neutral-200/90 shadow-xs">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="px-2.5 py-1 bg-purple-100 text-purple-950 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-purple-700" />
              White-Label Engine
            </span>

            <span className="px-2.5 py-1 bg-emerald-100 text-emerald-950 rounded-lg text-[10px] font-extrabold flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              Super Admin Authorized
            </span>

            {/* Unsaved Changes Status Badge */}
            {isDirty ? (
              <span className="px-2.5 py-1 bg-amber-100 text-amber-900 border border-amber-200 rounded-lg text-[10px] font-black flex items-center gap-1 animate-pulse">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                Ada Perubahan Draf Belum Terbit
              </span>
            ) : (
              <span className="px-2.5 py-1 bg-neutral-100 text-neutral-600 rounded-lg text-[10px] font-bold flex items-center gap-1">
                <Check className="w-3 h-3 text-emerald-600" />
                Draf Tersinkron
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
            White-Label & Custom Branding Center
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 font-medium mt-1">
            Kelola identitas merek, domain CNAME, skema warna, template dokumen, dan simulator tampilan secara real-time.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => setShowResetModal(true)}
            className="px-3.5 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-2xl text-xs font-bold flex items-center gap-1.5 transition"
            title="Kembalikan ke Standar Pabrik"
          >
            <RotateCcw className="w-4 h-4 text-neutral-500" />
            <span className="hidden sm:inline">Reset Default</span>
          </button>

          <button
            onClick={handleSaveDraft}
            className="px-4 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-900 rounded-2xl text-xs font-bold flex items-center gap-2 transition"
          >
            <Save className="w-4 h-4 text-purple-700" />
            <span>Simpan Draf</span>
          </button>

          <button
            onClick={() => setShowLivePreview(!showLivePreview)}
            className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 transition ${
              showLivePreview 
                ? 'bg-purple-100 text-purple-950 border border-purple-200' 
                : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            <Eye className="w-4 h-4 text-purple-700" />
            <span>{showLivePreview ? 'Sembunyikan Preview' : 'Live Simulator'}</span>
          </button>

          <button
            onClick={() => setShowPublishModal(true)}
            disabled={!isFormValid}
            className={`px-5 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 shadow-xs transition ${
              isFormValid 
                ? 'bg-purple-950 hover:bg-black text-white cursor-pointer' 
                : 'bg-neutral-300 text-neutral-500 cursor-not-allowed'
            }`}
          >
            <Send className="w-4 h-4 text-purple-300" />
            <span>Terbitkan Branding</span>
          </button>
        </div>
      </div>

      {/* MAIN CONTAINER: LEFT NAVIGATION SIDEBAR + CENTER FORM EDITOR + RIGHT STICKY LIVE PREVIEW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full items-start">
        
        {/* 1. LEFT SIDE NAVIGATION PANEL (3 COLS) */}
        <div className="lg:col-span-3 space-y-3 bg-white p-3.5 rounded-3xl border border-neutral-200/90 shadow-xs sticky top-6">
          <div className="px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-neutral-400 flex items-center justify-between">
            <span>Navigasi Settings</span>
            <span className="text-[10px] text-purple-700 font-bold bg-purple-50 px-2 py-0.5 rounded-md">9 Modul</span>
          </div>
          
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const IconComp = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full text-left px-3.5 py-3 rounded-2xl transition flex items-center justify-between group ${
                    isActive 
                      ? 'bg-purple-950 text-white font-bold shadow-xs' 
                      : 'text-neutral-700 hover:bg-neutral-100 font-medium'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <IconComp className={`w-4 h-4 shrink-0 ${isActive ? 'text-purple-300' : 'text-neutral-500 group-hover:text-neutral-900'}`} />
                    <div className="truncate">
                      <div className="text-xs leading-none truncate">{item.label}</div>
                      <div className={`text-[10px] mt-1 leading-tight truncate ${isActive ? 'text-purple-200 font-normal' : 'text-neutral-400'}`}>
                        {item.desc}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 ml-1">
                    {item.isValid && !isActive && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 opacity-80" />
                    )}
                    <ChevronRight className={`w-3.5 h-3.5 ${isActive ? 'text-purple-300' : 'text-neutral-300 group-hover:text-neutral-500'}`} />
                  </div>
                </button>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-neutral-100 px-3 pb-1 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-neutral-600">
              <span>Status Draf:</span>
              <span className={`flex items-center gap-1 ${isDirty ? 'text-amber-600' : 'text-emerald-600'}`}>
                <span className={`w-2 h-2 rounded-full ${isDirty ? 'bg-amber-500' : 'bg-emerald-500'} animate-pulse`}></span>
                {isDirty ? 'Perubahan Belum Terbit' : 'Tersinkron'}
              </span>
            </div>

            {lastDraftSavedTime && (
              <div className="text-[10px] text-neutral-400 font-medium">
                Draf tersimpan: {lastDraftSavedTime}
              </div>
            )}
          </div>
        </div>

        {/* 2. CENTER FORM CONFIGURATION CARDS */}
        <div className={`space-y-6 ${showLivePreview ? 'lg:col-span-5' : 'lg:col-span-9'}`}>
          
          {/* TAB 1: BRAND IDENTITY */}
          {activeTab === 'identity' && (
            <div className="space-y-6">
              <div className="bg-white p-6 sm:p-7 rounded-3xl border border-neutral-200/90 shadow-xs space-y-5">
                <div className="border-b border-neutral-100 pb-3.5 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-black text-neutral-900 flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-purple-700" />
                      <span>1. Identitas Merek & Platform SaaS</span>
                    </h3>
                    <p className="text-xs text-neutral-500 font-medium mt-0.5">Pengaturan nama platform, judul browser, slogan, dan informasi legalitas perusahaan.</p>
                  </div>
                </div>

                <div className="space-y-4 text-xs font-medium">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-neutral-900 font-bold">Nama Utama Platform (App Name) *</label>
                      {!form.appName && <span className="text-[10px] text-red-500 font-bold">Wajib diisi</span>}
                    </div>
                    <input
                      type="text"
                      value={form.appName}
                      onChange={(e) => handleChange('appName', e.target.value)}
                      placeholder="BOS POS Cloud Engine"
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600 focus:bg-white transition"
                    />
                    <p className="text-[10px] text-neutral-400 mt-1">Ditampilkan pada tab browser, judul header email, dan sidebar konsol.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-neutral-900 font-bold mb-1">Nama Singkatan / Acronym</label>
                      <input
                        type="text"
                        value={form.shortName || ''}
                        onChange={(e) => handleChange('shortName', e.target.value)}
                        placeholder="BOS POS"
                        className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600 focus:bg-white transition"
                      />
                    </div>

                    <div>
                      <label className="block text-neutral-900 font-bold mb-1">Entitas Badan Hukum (Legal)</label>
                      <input
                        type="text"
                        value={form.companyLegalName || ''}
                        onChange={(e) => handleChange('companyLegalName', e.target.value)}
                        placeholder="PT BOS Teknologi Indonesia"
                        className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600 focus:bg-white transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Judul Resmi Perusahaan (Company Title) *</label>
                    <input
                      type="text"
                      value={form.companyTitle}
                      onChange={(e) => handleChange('companyTitle', e.target.value)}
                      placeholder="BOS POS Omnichannel Retail & F&B Management System"
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600 focus:bg-white transition"
                    />
                  </div>

                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Tagline / Slogan Platform</label>
                    <input
                      type="text"
                      value={form.tagline || ''}
                      onChange={(e) => handleChange('tagline', e.target.value)}
                      placeholder="System Operasi Kasir & Multi-Branch Enterprise"
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600 focus:bg-white transition"
                    />
                  </div>

                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">URL Portal Bantuan Support Helpdesk</label>
                    <input
                      type="text"
                      value={form.supportPortalUrl}
                      onChange={(e) => handleChange('supportPortalUrl', e.target.value)}
                      placeholder="https://support.bos.id"
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-mono text-xs font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600 focus:bg-white transition"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: BRAND ASSETS */}
          {activeTab === 'assets' && (
            <div className="space-y-6">
              <div className="bg-white p-6 sm:p-7 rounded-3xl border border-neutral-200/90 shadow-xs space-y-5">
                <div className="border-b border-neutral-100 pb-3.5 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-black text-neutral-900 flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-purple-700" />
                      <span>2. Brand Assets & Gambar Visual</span>
                    </h3>
                    <p className="text-xs text-neutral-500 font-medium mt-0.5">Unggah aset logo, favicon, logo email, dan splash screen dengan kompresi otomatis.</p>
                  </div>
                </div>

                <div className="space-y-4 text-xs font-medium">
                  
                  {/* Asset 1: Main Light Logo */}
                  <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-2xl space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-neutral-900">1. Logo Utama (Light Mode) *</span>
                      <span className="text-[10px] bg-purple-100 text-purple-950 px-2 py-0.5 rounded-md font-extrabold">PNG / SVG</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <img src={form.logoUrl} alt="Logo Light" className="w-14 h-14 rounded-xl border object-cover bg-white p-1 shrink-0 shadow-2xs" />
                      <div className="flex-1 space-y-1.5">
                        <input
                          type="text"
                          value={form.logoUrl}
                          onChange={(e) => handleChange('logoUrl', e.target.value)}
                          className="w-full p-2 bg-white border border-neutral-200 rounded-xl font-mono text-[10px] font-bold"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => triggerFileUpload('logoUrl')}
                            className="px-3 py-1.5 bg-neutral-900 hover:bg-black text-white rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition"
                          >
                            <Upload className="w-3.5 h-3.5 text-purple-300" />
                            <span>Unggah File</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openAssetPicker('logoUrl')}
                            className="px-3 py-1.5 bg-neutral-200 hover:bg-neutral-300 rounded-xl text-[11px] font-bold text-neutral-800 transition"
                          >
                            Pilih Presets
                          </button>
                        </div>
                      </div>
                    </div>
                    {uploadStats['logoUrl'] && (
                      <div className="text-[10px] text-emerald-700 bg-emerald-50 p-2 rounded-xl border border-emerald-200 flex items-center gap-1.5 font-semibold">
                        <CheckIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{uploadStats['logoUrl'].status}: {uploadStats['logoUrl'].sizeOriginal} → {uploadStats['logoUrl'].sizeCompressed}</span>
                      </div>
                    )}
                  </div>

                  {/* Asset 2: Dark Mode Logo */}
                  <div className="p-4 bg-neutral-950 text-white border border-neutral-800 rounded-2xl space-y-2.5 shadow-md">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">2. Logo Dark Mode</span>
                      <span className="text-[10px] bg-neutral-800 text-neutral-300 px-2 py-0.5 rounded-md font-bold">White / Neon</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <img src={form.darkLogoUrl || form.logoUrl} alt="Dark Logo" className="w-14 h-14 rounded-xl border border-neutral-700 object-cover bg-neutral-900 p-1 shrink-0" />
                      <div className="flex-1 space-y-1.5">
                        <input
                          type="text"
                          value={form.darkLogoUrl || ''}
                          onChange={(e) => handleChange('darkLogoUrl', e.target.value)}
                          className="w-full p-2 bg-neutral-900 border border-neutral-700 text-white rounded-xl font-mono text-[10px]"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => triggerFileUpload('darkLogoUrl')}
                            className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition"
                          >
                            <Upload className="w-3.5 h-3.5 text-purple-300" />
                            <span>Unggah File</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openAssetPicker('darkLogoUrl')}
                            className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 rounded-xl text-[11px] font-bold text-neutral-200 transition"
                          >
                            Pilih Presets
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Asset 3: Favicon */}
                  <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-2xl space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-neutral-900">3. Favicon Browser Icon (32x32) *</span>
                      <span className="text-[10px] bg-neutral-200 text-neutral-800 px-2 py-0.5 rounded-md font-bold">ICO / PNG</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <img src={form.faviconUrl} alt="Favicon" className="w-10 h-10 rounded-lg border object-cover bg-white p-1 shrink-0 shadow-2xs" />
                      <div className="flex-1 space-y-1.5">
                        <input
                          type="text"
                          value={form.faviconUrl}
                          onChange={(e) => handleChange('faviconUrl', e.target.value)}
                          className="w-full p-2 bg-white border border-neutral-200 rounded-xl font-mono text-[10px] font-bold"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => triggerFileUpload('faviconUrl')}
                            className="px-3 py-1.5 bg-neutral-900 hover:bg-black text-white rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition"
                          >
                            <Upload className="w-3.5 h-3.5 text-purple-300" />
                            <span>Unggah File</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openAssetPicker('faviconUrl')}
                            className="px-3 py-1.5 bg-neutral-200 hover:bg-neutral-300 rounded-xl text-[11px] font-bold text-neutral-800 transition"
                          >
                            Pilih Presets
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Asset 4: Mobile Icon */}
                  <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-2xl space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-neutral-900">4. Mobile App Icon (512x512)</span>
                      <span className="text-[10px] bg-blue-100 text-blue-900 px-2 py-0.5 rounded-md font-bold">App Icon</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <img src={form.appIconUrl || form.logoUrl} alt="App Icon" className="w-12 h-12 rounded-xl border object-cover bg-white p-1 shrink-0 shadow-2xs" />
                      <div className="flex-1 space-y-1.5">
                        <input
                          type="text"
                          value={form.appIconUrl || ''}
                          onChange={(e) => handleChange('appIconUrl', e.target.value)}
                          className="w-full p-2 bg-white border border-neutral-200 rounded-xl font-mono text-[10px]"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => triggerFileUpload('appIconUrl')}
                            className="px-3 py-1.5 bg-neutral-900 hover:bg-black text-white rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition"
                          >
                            <Upload className="w-3.5 h-3.5 text-purple-300" />
                            <span>Unggah Icon</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          )}

          {/* TAB 3: THEME & COLORS */}
          {activeTab === 'theme' && (
            <div className="space-y-6">
              <div className="bg-white p-6 sm:p-7 rounded-3xl border border-neutral-200/90 shadow-xs space-y-5">
                <div className="border-b border-neutral-100 pb-3.5 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-black text-neutral-900 flex items-center gap-2">
                      <Palette className="w-4 h-4 text-purple-700" />
                      <span>3. Skema Warna, CSS & Tipografi</span>
                    </h3>
                    <p className="text-xs text-neutral-500 font-medium mt-0.5">Pilih warna aksen utama, status indicator, gaya tombol, dan stylesheet kustom.</p>
                  </div>
                </div>

                {/* Preset Palettes */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-neutral-900 block">Palet Warna Presets Siap Pakai:</span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {PRESET_PALETTES.map((pal, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          handleChange('primaryColor', pal.primary);
                          handleChange('secondaryColor', pal.secondary);
                          handleChange('backgroundColor', pal.bg);
                          showToast(`Palet ${pal.name} diterapkan!`);
                        }}
                        className={`p-3 rounded-2xl border text-left flex flex-col justify-between transition hover:border-purple-600 ${
                          form.primaryColor === pal.primary ? 'border-purple-600 bg-purple-50/50 ring-2 ring-purple-600/20' : 'border-neutral-200 bg-white'
                        }`}
                      >
                        <span className="text-[11px] font-bold text-neutral-900">{pal.name}</span>
                        <div className="flex items-center gap-1.5 mt-2">
                          <span className="w-4 h-4 rounded-full border shadow-2xs" style={{ backgroundColor: pal.primary }}></span>
                          <span className="w-4 h-4 rounded-full border shadow-2xs" style={{ backgroundColor: pal.secondary }}></span>
                          <span className="w-4 h-4 rounded-full border shadow-2xs" style={{ backgroundColor: pal.bg }}></span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Color Pickers */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-medium pt-2">
                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Warna Utama (Primary Accent) *</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={form.primaryColor}
                        onChange={(e) => handleChange('primaryColor', e.target.value)}
                        className="w-10 h-10 rounded-xl border border-neutral-200 cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        value={form.primaryColor}
                        onChange={(e) => handleChange('primaryColor', e.target.value)}
                        className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-mono text-xs uppercase font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Warna Sekunder (Secondary Accent)</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={form.secondaryColor}
                        onChange={(e) => handleChange('secondaryColor', e.target.value)}
                        className="w-10 h-10 rounded-xl border border-neutral-200 cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        value={form.secondaryColor}
                        onChange={(e) => handleChange('secondaryColor', e.target.value)}
                        className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-mono text-xs uppercase font-bold"
                      />
                    </div>
                  </div>
                </div>

                {/* Sidebar Theme, Button Style, Font Family */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-medium pt-2">
                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Tema Warna Sidebar</label>
                    <select
                      value={form.sidebarTheme || 'dark'}
                      onChange={(e) => handleChange('sidebarTheme', e.target.value)}
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900"
                    >
                      <option value="dark">Onyx Dark Modern (Default)</option>
                      <option value="light">Clean Light Minimalist</option>
                      <option value="brand">Matching Primary Brand Color</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Gaya Sudut Tombol</label>
                    <select
                      value={form.buttonStyle || 'rounded'}
                      onChange={(e) => handleChange('buttonStyle', e.target.value)}
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900"
                    >
                      <option value="rounded">Rounded (12px Radius)</option>
                      <option value="pill">Pill Full Curve (999px)</option>
                      <option value="square">Sharp Square (2px)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Tipografi Font Family</label>
                    <select
                      value={form.fontFamily || 'Inter'}
                      onChange={(e) => handleChange('fontFamily', e.target.value)}
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900"
                    >
                      <option value="Inter">Inter (SaaS Standard)</option>
                      <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                      <option value="Outfit">Outfit Modern UI</option>
                      <option value="Roboto">Roboto</option>
                      <option value="Poppins">Poppins Enterprise</option>
                    </select>
                  </div>
                </div>

                {/* Custom CSS Editor */}
                <div className="pt-2">
                  <label className="block text-neutral-900 font-bold mb-1 flex items-center justify-between">
                    <span>Custom CSS Stylesheet Overrides</span>
                    <span className="text-[10px] text-neutral-400 font-mono">.css editor</span>
                  </label>
                  <textarea
                    rows={4}
                    value={form.customCss}
                    onChange={(e) => handleChange('customCss', e.target.value)}
                    className="w-full p-3 bg-neutral-950 text-emerald-400 font-mono text-xs rounded-2xl border border-neutral-800 focus:ring-2 focus:ring-purple-600"
                  />
                </div>

              </div>
            </div>
          )}

          {/* TAB 4: DOMAIN & SSL */}
          {activeTab === 'domain' && (
            <div className="space-y-6">
              <div className="bg-white p-6 sm:p-7 rounded-3xl border border-neutral-200/90 shadow-xs space-y-5">
                <div className="border-b border-neutral-100 pb-3.5 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-black text-neutral-900 flex items-center gap-2">
                      <Globe className="w-4 h-4 text-purple-700" />
                      <span>4. Domain Custom & Pengaturan SSL</span>
                    </h3>
                    <p className="text-xs text-neutral-500 font-medium mt-0.5">Atur domain kustom CNAME, sertifikat SSL HTTPS, dan pengalihan otomatis.</p>
                  </div>
                </div>

                <div className="space-y-4 text-xs font-medium">
                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Custom Domain CNAME Platform</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={form.customDomain || ''}
                        onChange={(e) => handleChange('customDomain', e.target.value)}
                        placeholder="pos.myenterprisebrand.com"
                        className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-mono text-xs font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600 focus:bg-white transition"
                      />
                      <button
                        type="button"
                        onClick={runDnsVerificationTest}
                        disabled={dnsTesting}
                        className="px-4 py-3 bg-purple-950 hover:bg-black text-white rounded-2xl text-xs font-bold shrink-0 transition flex items-center gap-1.5"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 text-purple-300 ${dnsTesting ? 'animate-spin' : ''}`} />
                        <span>{dnsTesting ? 'Verifikasi...' : 'Uji CNAME'}</span>
                      </button>
                    </div>
                  </div>

                  {/* DNS Test Output */}
                  {dnsTestResult && (
                    <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs space-y-2">
                      <div className="font-extrabold text-emerald-950 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>{dnsTestResult.message}</span>
                      </div>
                      <div className="space-y-1 font-mono text-[11px] text-emerald-800">
                        {dnsTestResult.details.map((d, i) => (
                          <div key={i}>• {d}</div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* SSL Status Badge & Enforce HTTPS */}
                  <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-neutral-500 font-bold block mb-0.5">Status Sertifikat SSL:</span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-100 text-emerald-900 rounded-xl text-xs font-extrabold">
                        <Shield className="w-3.5 h-3.5 text-emerald-600" />
                        SSL Aktif (Let's Encrypt Wildcard)
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-neutral-700">Paksa HTTPS (Strict):</span>
                      <button
                        type="button"
                        onClick={() => setEnforceHttps(!enforceHttps)}
                        className={`w-11 h-6 rounded-full transition p-1 flex items-center ${enforceHttps ? 'bg-purple-950 justify-end' : 'bg-neutral-300 justify-start'}`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-xs"></span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-neutral-900 font-bold mb-1">Subdomain Standar Fallback</label>
                      <input
                        type="text"
                        value={form.defaultSubdomain || ''}
                        onChange={(e) => handleChange('defaultSubdomain', e.target.value)}
                        placeholder="cloudpos.bos.id"
                        className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-mono text-xs font-bold text-neutral-900"
                      />
                    </div>

                    <div>
                      <label className="block text-neutral-900 font-bold mb-1">Pola URL Tenant Default</label>
                      <input
                        type="text"
                        value={form.defaultTenantUrlPattern || ''}
                        onChange={(e) => handleChange('defaultTenantUrlPattern', e.target.value)}
                        placeholder="https://{tenant}.bos.id"
                        className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-mono text-xs font-bold text-neutral-900"
                      />
                    </div>
                  </div>

                </div>
              </div>
            </div>
          )}

          {/* TAB 5: AUTHENTICATION / LOGIN */}
          {activeTab === 'login' && (
            <div className="space-y-6">
              <div className="bg-white p-6 sm:p-7 rounded-3xl border border-neutral-200/90 shadow-xs space-y-5">
                <div className="border-b border-neutral-100 pb-3.5 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-black text-neutral-900 flex items-center gap-2">
                      <Lock className="w-4 h-4 text-purple-700" />
                      <span>5. Authentication & Halaman Login</span>
                    </h3>
                    <p className="text-xs text-neutral-500 font-medium mt-0.5">Atur tampilan portal login, gambar latar belakang, ucapan selamat datang, dan tautan legal.</p>
                  </div>
                </div>

                <div className="space-y-4 text-xs font-medium">
                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Judul Utama Login (Welcome Headline)</label>
                    <input
                      type="text"
                      value={form.welcomeTitle || ''}
                      onChange={(e) => handleChange('welcomeTitle', e.target.value)}
                      placeholder="Selamat Datang di Portal Bisnis Enterprise"
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900 focus:ring-2 focus:ring-purple-600 focus:bg-white transition"
                    />
                  </div>

                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Pesan Deskripsi Subtitle</label>
                    <textarea
                      rows={2}
                      value={form.welcomeMessage || ''}
                      onChange={(e) => handleChange('welcomeMessage', e.target.value)}
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-medium text-neutral-900 focus:ring-2 focus:ring-purple-600 focus:bg-white transition"
                    />
                  </div>

                  {/* Login Background Selector */}
                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Gambar Latar Belakang Login (Login Banner)</label>
                    <div className="flex items-center gap-3">
                      <img src={form.loginBgUrl} alt="Login Bg" className="w-20 h-12 rounded-xl border object-cover shrink-0 shadow-2xs" />
                      <input
                        type="text"
                        value={form.loginBgUrl}
                        onChange={(e) => handleChange('loginBgUrl', e.target.value)}
                        className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-mono text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => openAssetPicker('loginBgUrl')}
                        className="px-3.5 py-2.5 bg-neutral-200 hover:bg-neutral-300 rounded-xl text-xs font-bold shrink-0 transition"
                      >
                        Pilih Presets
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-neutral-900 font-bold mb-1">URL Syarat & Ketentuan (Terms)</label>
                      <input
                        type="text"
                        value={form.termsUrl || ''}
                        onChange={(e) => handleChange('termsUrl', e.target.value)}
                        placeholder="https://bos.id/terms"
                        className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900"
                      />
                    </div>

                    <div>
                      <label className="block text-neutral-900 font-bold mb-1">URL Kebijakan Privasi (Privacy)</label>
                      <input
                        type="text"
                        value={form.privacyUrl || ''}
                        onChange={(e) => handleChange('privacyUrl', e.target.value)}
                        placeholder="https://bos.id/privacy"
                        className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Teks Hak Cipta (Copyright Notice)</label>
                    <input
                      type="text"
                      value={form.copyrightText || ''}
                      onChange={(e) => handleChange('copyrightText', e.target.value)}
                      placeholder="© 2026 PT BOS Teknologi Indonesia. All Rights Reserved."
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900"
                    />
                  </div>

                </div>
              </div>
            </div>
          )}

          {/* TAB 6: EMAIL TEMPLATES */}
          {activeTab === 'email' && (
            <div className="space-y-6">
              <div className="bg-white p-6 sm:p-7 rounded-3xl border border-neutral-200/90 shadow-xs space-y-5">
                <div className="border-b border-neutral-100 pb-3.5 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-black text-neutral-900 flex items-center gap-2">
                      <Mail className="w-4 h-4 text-purple-700" />
                      <span>6. Email Notification Templates</span>
                    </h3>
                    <p className="text-xs text-neutral-500 font-medium mt-0.5">Pengaturan profil pengirim email, header banner, footer, dan tanda tangan resmi.</p>
                  </div>
                </div>

                {/* Dynamic Variables Quick Bar */}
                <div className="p-3.5 bg-purple-50 rounded-2xl border border-purple-100 space-y-2">
                  <span className="text-[11px] font-extrabold text-purple-950 block">Sisipkan Variabel Dinamis Email (Klik untuk Menambahkan):</span>
                  <div className="flex flex-wrap gap-1.5">
                    {DYNAMIC_VARIABLES.map((v, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => insertVariableTo('emailFooterText', v.tag)}
                        className="px-2.5 py-1 bg-white hover:bg-purple-100 text-purple-950 rounded-lg text-[10px] font-bold border border-purple-200 shadow-2xs transition"
                      >
                        {v.tag}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4 text-xs font-medium">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-neutral-900 font-bold mb-1">Nama Pengirim Email (Sender Name)</label>
                      <input
                        type="text"
                        value={form.emailSenderName || ''}
                        onChange={(e) => handleChange('emailSenderName', e.target.value)}
                        placeholder="BOS POS Cloud Notification Engine"
                        className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900"
                      />
                    </div>

                    <div>
                      <label className="block text-neutral-900 font-bold mb-1">Email Pengirim (Sender Email)</label>
                      <input
                        type="email"
                        value={form.emailSenderEmail || ''}
                        onChange={(e) => handleChange('emailSenderEmail', e.target.value)}
                        placeholder="noreply@bos.id"
                        className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Tanda Tangan Email (Email Signature)</label>
                    <textarea
                      rows={2}
                      value={form.emailSignature || ''}
                      onChange={(e) => handleChange('emailSignature', e.target.value)}
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-medium text-neutral-900"
                    />
                  </div>

                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Catatan Footer Email</label>
                    <input
                      type="text"
                      value={form.emailFooterText || ''}
                      onChange={(e) => handleChange('emailFooterText', e.target.value)}
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900"
                    />
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 7: DOCUMENTS & RECEIPTS */}
          {activeTab === 'document' && (
            <div className="space-y-6">
              <div className="bg-white p-6 sm:p-7 rounded-3xl border border-neutral-200/90 shadow-xs space-y-5">
                <div className="border-b border-neutral-100 pb-3.5 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-black text-neutral-900 flex items-center gap-2">
                      <Receipt className="w-4 h-4 text-purple-700" />
                      <span>7. Document & Receipt Layouts</span>
                    </h3>
                    <p className="text-xs text-neutral-500 font-medium mt-0.5">Konfigurasi header faktur PDF, watermark laporan, dan struk kasir thermal.</p>
                  </div>
                </div>

                <div className="space-y-4 text-xs font-medium">
                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Judul Header PDF Faktur Laporan</label>
                    <input
                      type="text"
                      value={form.pdfHeaderTitle || ''}
                      onChange={(e) => handleChange('pdfHeaderTitle', e.target.value)}
                      placeholder="LAPORAN TRANSAKSI & OPERASIONAL BISNIS"
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900"
                    />
                  </div>

                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Watermark Cetak Laporan (Confidentiality)</label>
                    <input
                      type="text"
                      value={form.reportWatermark || ''}
                      onChange={(e) => handleChange('reportWatermark', e.target.value)}
                      placeholder="CONFIDENTIAL - INTERNAL ONLY"
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900"
                    />
                  </div>

                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Teks Header Struk Kasir Thermal</label>
                    <input
                      type="text"
                      value={form.receiptHeaderText || ''}
                      onChange={(e) => handleChange('receiptHeaderText', e.target.value)}
                      placeholder="TERIMA KASIH ATAS KUNJUNGAN ANDA"
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900"
                    />
                  </div>

                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Catatan Footer PDF</label>
                    <input
                      type="text"
                      value={form.pdfFooterText || ''}
                      onChange={(e) => handleChange('pdfFooterText', e.target.value)}
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900"
                    />
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 8: MOBILE APP */}
          {activeTab === 'mobile' && (
            <div className="space-y-6">
              <div className="bg-white p-6 sm:p-7 rounded-3xl border border-neutral-200/90 shadow-xs space-y-5">
                <div className="border-b border-neutral-100 pb-3.5 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-black text-neutral-900 flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-purple-700" />
                      <span>8. Mobile Application Branding</span>
                    </h3>
                    <p className="text-xs text-neutral-500 font-medium mt-0.5">Atur nama aplikasi seluler Android & iOS, package ID, dan warna tema mobile.</p>
                  </div>
                </div>

                <div className="space-y-4 text-xs font-medium">
                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Nama Aplikasi Seluler (Mobile App Name)</label>
                    <input
                      type="text"
                      value={form.mobileAppName || ''}
                      onChange={(e) => handleChange('mobileAppName', e.target.value)}
                      placeholder="BOS POS Mobile"
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold text-neutral-900"
                    />
                  </div>

                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Package ID Identifier (Android/iOS)</label>
                    <input
                      type="text"
                      value={form.mobilePackageId || ''}
                      onChange={(e) => handleChange('mobilePackageId', e.target.value)}
                      placeholder="com.bospos.omnichannel"
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-mono text-xs font-bold text-neutral-900"
                    />
                  </div>

                  <div>
                    <label className="block text-neutral-900 font-bold mb-1">Warna Tema Aksen Mobile</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={form.mobileThemeColor || form.primaryColor}
                        onChange={(e) => handleChange('mobileThemeColor', e.target.value)}
                        className="w-10 h-10 rounded-xl border border-neutral-200 cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        value={form.mobileThemeColor || form.primaryColor}
                        onChange={(e) => handleChange('mobileThemeColor', e.target.value)}
                        className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-mono text-xs uppercase font-bold"
                      />
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 9: VERSION HISTORY & ROLLBACK */}
          {activeTab === 'history' && (
            <div className="space-y-6">
              <div className="bg-white p-6 sm:p-7 rounded-3xl border border-neutral-200/90 shadow-xs space-y-5">
                <div className="border-b border-neutral-100 pb-3.5 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-black text-neutral-900 flex items-center gap-2">
                      <History className="w-4 h-4 text-purple-700" />
                      <span>9. Version History & Audit Rollback</span>
                    </h3>
                    <p className="text-xs text-neutral-500 font-medium mt-0.5">Riwayat publikasi branding global dengan dukungan pemulihan versi terdahulu (Rollback).</p>
                  </div>
                </div>

                <div className="space-y-3">
                  {versionHistory.map((h, i) => (
                    <div key={i} className="p-4 bg-neutral-50 border border-neutral-200 rounded-2xl space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black ${h.version.includes('Live') ? 'bg-purple-950 text-white' : 'bg-neutral-200 text-neutral-800'}`}>
                            {h.version}
                          </span>
                          <span className="text-[11px] font-bold text-neutral-500">{h.timestamp}</span>
                        </div>

                        {!h.version.includes('Live') && (
                          <button
                            type="button"
                            onClick={() => handleRestoreSnapshot(h.snapshot, h.version)}
                            className="px-3 py-1.5 bg-purple-100 hover:bg-purple-200 text-purple-950 rounded-xl text-xs font-bold transition flex items-center gap-1"
                          >
                            <RotateCcw className="w-3.5 h-3.5 text-purple-700" />
                            <span>Rollback Versi Ini</span>
                          </button>
                        )}
                      </div>

                      <p className="text-neutral-700 font-medium">{h.summary}</p>
                      <div className="text-[10px] text-neutral-400 font-bold">Diterbitkan oleh: {h.publishedBy}</div>
                    </div>
                  ))}
                </div>

              </div>
            </div>
          )}

        </div>

        {/* 3. RIGHT STICKY LIVE PREVIEW SIMULATOR (4 COLS) */}
        {showLivePreview && (
          <div className="lg:col-span-4 space-y-4 sticky top-6">
            <div className="bg-neutral-950 text-white p-5 rounded-3xl border border-neutral-800 shadow-2xl space-y-4">
              
              {/* Live Preview Header */}
              <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="text-xs font-black uppercase tracking-wider text-purple-300">Real-Time Simulator</span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPreviewDarkTheme(!previewDarkTheme)}
                    className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition"
                    title="Toggle Preview Dark Mode"
                  >
                    {previewDarkTheme ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-purple-300" />}
                  </button>
                  <span className="text-[10px] text-neutral-400 font-mono px-1">Live Synced</span>
                </div>
              </div>

              {/* View Mode Selector Tabs */}
              <div className="grid grid-cols-4 sm:grid-cols-4 gap-1 p-1 bg-neutral-900 rounded-2xl border border-neutral-800">
                <button
                  type="button"
                  onClick={() => setPreviewMode('dashboard')}
                  className={`p-1.5 rounded-xl text-[10px] font-bold transition flex flex-col items-center justify-center gap-1 ${
                    previewMode === 'dashboard' ? 'bg-purple-600 text-white shadow-xs' : 'text-neutral-400 hover:text-white'
                  }`}
                  title="Desktop Dashboard Preview"
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Desktop</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewMode('tablet')}
                  className={`p-1.5 rounded-xl text-[10px] font-bold transition flex flex-col items-center justify-center gap-1 ${
                    previewMode === 'tablet' ? 'bg-purple-600 text-white shadow-xs' : 'text-neutral-400 hover:text-white'
                  }`}
                  title="Tablet POS Preview"
                >
                  <Tablet className="w-3.5 h-3.5" />
                  <span>Tablet</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewMode('mobile')}
                  className={`p-1.5 rounded-xl text-[10px] font-bold transition flex flex-col items-center justify-center gap-1 ${
                    previewMode === 'mobile' ? 'bg-purple-600 text-white shadow-xs' : 'text-neutral-400 hover:text-white'
                  }`}
                  title="Mobile App Preview"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Mobile</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewMode('login')}
                  className={`p-1.5 rounded-xl text-[10px] font-bold transition flex flex-col items-center justify-center gap-1 ${
                    previewMode === 'login' ? 'bg-purple-600 text-white shadow-xs' : 'text-neutral-400 hover:text-white'
                  }`}
                  title="Login Screen Preview"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Login</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewMode('receipt')}
                  className={`p-1.5 rounded-xl text-[10px] font-bold transition flex flex-col items-center justify-center gap-1 ${
                    previewMode === 'receipt' ? 'bg-purple-600 text-white shadow-xs' : 'text-neutral-400 hover:text-white'
                  }`}
                  title="Thermal Receipt Preview"
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span>Struk</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewMode('email')}
                  className={`p-1.5 rounded-xl text-[10px] font-bold transition flex flex-col items-center justify-center gap-1 ${
                    previewMode === 'email' ? 'bg-purple-600 text-white shadow-xs' : 'text-neutral-400 hover:text-white'
                  }`}
                  title="Email Template Preview"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewMode('pdf')}
                  className={`p-1.5 rounded-xl text-[10px] font-bold transition flex flex-col items-center justify-center gap-1 ${
                    previewMode === 'pdf' ? 'bg-purple-600 text-white shadow-xs' : 'text-neutral-400 hover:text-white'
                  }`}
                  title="PDF Report Preview"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>

                <div className="flex items-center justify-center p-1.5 text-[9px] text-neutral-500 font-mono">
                  7 Modes
                </div>
              </div>

              {/* DYNAMIC REAL-TIME PREVIEW CANVAS */}
              <div className="bg-neutral-900 rounded-2xl p-3 border border-neutral-800 min-h-[400px] flex flex-col justify-center overflow-hidden">
                
                {/* 1. DESKTOP / DASHBOARD PREVIEW */}
                {previewMode === 'dashboard' && (
                  <div className={`rounded-xl overflow-hidden shadow-2xl text-[10px] font-sans ${previewDarkTheme ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-900'}`}>
                    {/* Header Topbar */}
                    <div className="p-2.5 border-b border-neutral-200 flex items-center justify-between" style={{ backgroundColor: previewDarkTheme ? '#171717' : form.backgroundColor }}>
                      <div className="flex items-center gap-2">
                        <img src={previewDarkTheme ? (form.darkLogoUrl || form.logoUrl) : form.logoUrl} alt="Logo" className="w-6 h-6 rounded-md object-cover bg-white border p-0.5" />
                        <span className="font-black text-xs">{form.shortName || form.appName}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button 
                          className={`px-2 py-1 text-white text-[9px] font-bold transition ${
                            form.buttonStyle === 'pill' ? 'rounded-full' : form.buttonStyle === 'square' ? 'rounded-none' : 'rounded-lg'
                          }`} 
                          style={{ backgroundColor: form.primaryColor }}
                        >
                          + Transaksi Baru
                        </button>
                        <span className="w-5 h-5 rounded-full bg-purple-200 border border-purple-300 flex items-center justify-center text-[8px] font-bold text-purple-900">SA</span>
                      </div>
                    </div>

                    {/* Dashboard Layout */}
                    <div className="flex min-h-[240px]">
                      {/* Sidebar */}
                      <div className={`w-28 p-2 border-r text-[9px] space-y-2 ${
                        form.sidebarTheme === 'dark' || previewDarkTheme
                          ? 'bg-neutral-950 text-white border-neutral-800' 
                          : form.sidebarTheme === 'brand'
                          ? 'text-white border-purple-900'
                          : 'bg-neutral-100 text-neutral-800 border-neutral-200'
                      }`} style={form.sidebarTheme === 'brand' ? { backgroundColor: form.primaryColor } : {}}>
                        <div className="p-1.5 rounded-lg bg-white/10 font-bold">● Ringkasan</div>
                        <div className="p-1.5 rounded-lg opacity-70 font-medium">○ Penjualan</div>
                        <div className="p-1.5 rounded-lg opacity-70 font-medium">○ Inventaris</div>
                        <div className="p-1.5 rounded-lg opacity-70 font-medium">○ Laporan BI</div>
                      </div>

                      {/* Main Workspace */}
                      <div className={`flex-1 p-3 space-y-2.5 ${previewDarkTheme ? 'bg-neutral-900' : 'bg-neutral-50'}`}>
                        <div className={`p-2.5 rounded-lg border shadow-2xs space-y-1 ${previewDarkTheme ? 'bg-neutral-800 border-neutral-700 text-white' : 'bg-white border-neutral-200 text-neutral-900'}`}>
                          <div className="text-[9px] text-neutral-400 font-bold uppercase">Omset Real-Time</div>
                          <div className="text-sm font-black">Rp 24.850.000</div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className={`p-2 rounded-lg border text-[9px] ${previewDarkTheme ? 'bg-neutral-800 border-neutral-700' : 'bg-white border-neutral-200'}`}>
                            <span className="text-neutral-400 font-bold block">Cabang:</span>
                            <span className="font-bold">12 Outlet</span>
                          </div>
                          <div className={`p-2 rounded-lg border text-[9px] ${previewDarkTheme ? 'bg-neutral-800 border-neutral-700' : 'bg-white border-neutral-200'}`}>
                            <span className="text-neutral-400 font-bold block">Primary Color:</span>
                            <span className="font-mono font-bold" style={{ color: form.primaryColor }}>{form.primaryColor}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. TABLET POS PREVIEW */}
                {previewMode === 'tablet' && (
                  <div className={`rounded-2xl p-2.5 border-4 border-neutral-800 shadow-2xl text-[9px] font-sans ${previewDarkTheme ? 'bg-neutral-950 text-white' : 'bg-white text-neutral-900'}`}>
                    <div className="flex items-center justify-between border-b pb-2 mb-2" style={{ borderColor: previewDarkTheme ? '#262626' : '#e5e5e5' }}>
                      <div className="flex items-center gap-1.5">
                        <img src={form.logoUrl} alt="Logo" className="w-5 h-5 rounded-md object-cover bg-white border p-0.5" />
                        <span className="font-bold text-xs">{form.shortName || form.appName} POS Tablet</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[8px] font-bold text-white" style={{ backgroundColor: form.primaryColor }}>
                        Kasir #01
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 min-h-[210px]">
                      {/* Touch Grid */}
                      <div className="col-span-2 grid grid-cols-2 gap-1.5">
                        {['Es Jeruk Ori', 'Lemon Tea', 'Kopi Milk', 'Croissant Butter'].map((item, i) => (
                          <div key={i} className={`p-2 rounded-xl border text-center flex flex-col justify-between ${previewDarkTheme ? 'bg-neutral-900 border-neutral-800' : 'bg-neutral-50 border-neutral-200'}`}>
                            <span className="font-bold truncate">{item}</span>
                            <span className="font-mono text-purple-600 font-bold">Rp 15.000</span>
                          </div>
                        ))}
                      </div>

                      {/* Order Panel */}
                      <div className={`p-2 rounded-xl border flex flex-col justify-between ${previewDarkTheme ? 'bg-neutral-900 border-neutral-800' : 'bg-neutral-100 border-neutral-200'}`}>
                        <div className="space-y-1">
                          <span className="font-bold block text-[8px] uppercase">Pesanan Aktif</span>
                          <div className="text-[8px] text-neutral-500">2x Es Jeruk Ori</div>
                        </div>
                        <button 
                          className={`w-full py-1 text-white text-[8px] font-bold ${
                            form.buttonStyle === 'pill' ? 'rounded-full' : form.buttonStyle === 'square' ? 'rounded-none' : 'rounded-lg'
                          }`}
                          style={{ backgroundColor: form.primaryColor }}
                        >
                          Bayar QRIS
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. MOBILE APP PREVIEW */}
                {previewMode === 'mobile' && (
                  <div className="w-52 mx-auto bg-neutral-950 text-white rounded-[28px] border-4 border-neutral-800 p-2 shadow-2xl space-y-2 font-sans">
                    {/* Notch */}
                    <div className="w-16 h-2 bg-neutral-800 mx-auto rounded-full"></div>

                    {/* Mobile App Header */}
                    <div className="p-2.5 rounded-xl text-center space-y-1.5" style={{ backgroundColor: form.mobileThemeColor || form.primaryColor }}>
                      <img src={form.appIconUrl || form.logoUrl} alt="App Icon" className="w-8 h-8 rounded-lg mx-auto border bg-white p-0.5 object-cover" />
                      <div className="text-xs font-black text-white">{form.mobileAppName || 'BOS POS Mobile'}</div>
                      <div className="text-[8px] text-purple-200 font-mono">{form.mobilePackageId || 'com.bospos.app'}</div>
                    </div>

                    {/* Mobile Content Screen */}
                    <div className="bg-white text-neutral-900 rounded-xl p-2.5 space-y-2 min-h-[160px] text-[9px]">
                      <div className="font-black text-neutral-900 text-center">Outlet Kasir Seluler</div>
                      <div className="p-2 bg-neutral-100 rounded-lg text-center font-bold text-neutral-700">
                        Siap Memproses Transaksi QRIS & Tunai
                      </div>
                      <div 
                        className={`w-full py-1.5 text-white text-center font-bold text-[8px] ${
                          form.buttonStyle === 'pill' ? 'rounded-full' : form.buttonStyle === 'square' ? 'rounded-none' : 'rounded-lg'
                        }`} 
                        style={{ backgroundColor: form.mobileThemeColor || form.primaryColor }}
                      >
                        Buka Mesin Kasir
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. LOGIN PAGE PREVIEW */}
                {previewMode === 'login' && (
                  <div className="bg-neutral-900 text-white rounded-xl p-3 border border-neutral-800 space-y-3 relative overflow-hidden text-[9px]">
                    <div className="absolute inset-0 opacity-20 bg-cover bg-center" style={{ backgroundImage: `url(${form.loginBgUrl})` }}></div>
                    <div className="relative z-10 space-y-2 max-w-[200px] mx-auto bg-white/95 text-neutral-900 p-3.5 rounded-2xl shadow-2xl backdrop-blur-xs">
                      <img src={form.logoUrl} alt="Logo" className="w-8 h-8 rounded-lg mx-auto object-cover bg-white p-0.5 border" />
                      <div className="font-black text-center text-xs">{form.welcomeTitle || 'Portal Login'}</div>
                      <div className="text-[8px] text-neutral-500 text-center leading-tight">{form.welcomeMessage}</div>
                      
                      <div className="space-y-1.5 pt-1">
                        <div className="p-1.5 bg-neutral-100 rounded-lg border text-neutral-400 text-[8px]">email@company.com</div>
                        <div className="p-1.5 bg-neutral-100 rounded-lg border text-neutral-400 text-[8px]">••••••••</div>
                        <button 
                          className={`w-full py-1.5 text-white font-bold text-[8px] ${
                            form.buttonStyle === 'pill' ? 'rounded-full' : form.buttonStyle === 'square' ? 'rounded-none' : 'rounded-lg'
                          }`} 
                          style={{ backgroundColor: form.primaryColor }}
                        >
                          Masuk Ke System
                        </button>
                      </div>

                      <div className="text-[7px] text-neutral-400 text-center pt-1">{form.copyrightText}</div>
                    </div>
                  </div>
                )}

                {/* 5. THERMAL RECEIPT PREVIEW */}
                {previewMode === 'receipt' && (
                  <div className="bg-white text-neutral-900 p-3 rounded-lg border border-neutral-300 shadow-md max-w-[200px] mx-auto font-mono text-[8px] space-y-1.5">
                    <img src={form.receiptLogoUrl || form.logoUrl} alt="Receipt Logo" className="w-6 h-6 mx-auto object-cover" />
                    <div className="text-center font-bold uppercase">{form.shortName || form.appName}</div>
                    <div className="text-center text-[7px] text-neutral-500">{form.receiptHeaderText}</div>
                    <div className="border-b border-dashed border-neutral-300 my-1"></div>
                    
                    <div className="flex justify-between">
                      <span>1x Espresso Double</span>
                      <span>35.000</span>
                    </div>
                    <div className="flex justify-between">
                      <span>1x Croissant Butter</span>
                      <span>28.000</span>
                    </div>

                    <div className="border-b border-dashed border-neutral-300 my-1"></div>
                    <div className="flex justify-between font-bold">
                      <span>TOTAL:</span>
                      <span>Rp 63.000</span>
                    </div>
                    <div className="text-[7px] text-center text-neutral-400 pt-1">{form.companyLegalName}</div>
                  </div>
                )}

                {/* 6. EMAIL TEMPLATE PREVIEW */}
                {previewMode === 'email' && (
                  <div className="bg-white text-neutral-900 rounded-xl overflow-hidden border shadow-md text-[9px] max-w-[220px] mx-auto space-y-2">
                    <img src={form.emailHeaderBanner} alt="Header" className="w-full h-12 object-cover" />
                    <div className="p-2.5 space-y-1.5">
                      <div className="font-bold text-neutral-900 text-xs">Pemberitahuan Akun Baru</div>
                      <p className="text-neutral-600 text-[8px] leading-relaxed">
                        Halo Owner, selamat datang di platform {form.appName}. Akun Anda telah aktif dan siap digunakan.
                      </p>
                      <div className="p-2 bg-purple-50 text-purple-900 rounded-lg text-[8px] font-mono">
                        {form.emailSignature}
                      </div>
                      <div className="text-[7px] text-neutral-400 border-t pt-1">{form.emailFooterText}</div>
                    </div>
                  </div>
                )}

                {/* 7. PDF INVOICE PREVIEW */}
                {previewMode === 'pdf' && (
                  <div className="bg-white text-neutral-900 p-3 rounded-lg border shadow-md max-w-[220px] mx-auto text-[8px] space-y-2 relative">
                    <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none rotate-45 font-black text-xs text-neutral-900">
                      {form.reportWatermark}
                    </div>

                    <div className="flex items-center justify-between border-b pb-1">
                      <img src={form.invoiceLogoUrl || form.logoUrl} alt="Logo" className="w-5 h-5 object-cover" />
                      <span className="font-extrabold text-[8px] text-purple-900">{form.pdfHeaderTitle}</span>
                    </div>

                    <div className="space-y-1">
                      <div className="font-bold text-neutral-800">Faktur #INV-2026-8801</div>
                      <div className="text-[7px] text-neutral-500">Tanggal: 28 Juli 2026</div>
                      <div className="p-1.5 bg-neutral-100 rounded border flex justify-between font-bold">
                        <span>Paket Langganan Pro</span>
                        <span>Rp 1.500.000</span>
                      </div>
                    </div>

                    <div className="text-[7px] text-neutral-400 border-t pt-1">{form.pdfFooterText}</div>
                  </div>
                )}

              </div>

              {/* Dynamic Synchronization Info Footer */}
              <div className="p-3 bg-neutral-900 rounded-2xl border border-neutral-800 text-[10px] text-neutral-400 space-y-1">
                <div className="font-bold text-neutral-200 flex items-center gap-1">
                  <Zap className="w-3 h-3 text-purple-400" />
                  <span>Sinkronisasi Otomatis Global</span>
                </div>
                <p className="text-[9px] leading-tight">
                  Seluruh perubahan warna, logo, domain, dan template akan langsung aktif secara global di seluruh cabang tenant setelah tombol Terbitkan ditekan.
                </p>
              </div>

            </div>
          </div>
        )}

      </div>

      {/* MODAL: PUBLISH CONFIRMATION */}
      {showPublishModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl space-y-5 border border-neutral-200">
            <div className="flex justify-between items-center border-b border-neutral-100 pb-3">
              <div className="flex items-center gap-2 text-purple-950 font-black">
                <Send className="w-5 h-5 text-purple-700" />
                <span>Konfirmasi Terbitkan Branding (Publish)</span>
              </div>
              <button onClick={() => setShowPublishModal(false)} className="text-neutral-400 hover:text-neutral-700"><X className="w-5 h-5" /></button>
            </div>

            <div className="space-y-3 text-xs text-neutral-600">
              <p className="font-medium leading-relaxed">
                Anda akan menerbitkan versi kustomisasi branding baru ke seluruh instance platform enterprise. Tindakan ini akan secara langsung memperbarui:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-neutral-800 font-bold">
                <li>Nama Platform: {form.appName} ({form.shortName})</li>
                <li>Custom Domain CNAME: {form.customDomain || 'Default Subdomain'}</li>
                <li>Warna Utama Aksen: <span style={{ color: form.primaryColor }}>{form.primaryColor}</span></li>
                <li>Pembaruan Otomatis Logo Email, PDF, & Struk Kasir</li>
              </ul>
              <div className="p-3 bg-purple-50 text-purple-900 rounded-2xl text-[11px] font-bold border border-purple-100 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-purple-700 shrink-0" />
                <span>Semua tindakan penerbitan akan dicatat ke dalam Immutable Audit Log.</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-neutral-100">
              <button onClick={() => setShowPublishModal(false)} className="px-5 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-xl text-xs font-bold transition">
                Batal
              </button>
              <button
                onClick={handlePublishChanges}
                className="px-5 py-2.5 bg-purple-950 hover:bg-black text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-2"
              >
                <Send className="w-4 h-4 text-purple-300" />
                <span>Terbitkan Sekarang</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* MODAL: RESET DEFAULT CONFIRMATION */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl space-y-4 border border-neutral-200">
            <div className="flex items-center gap-2 text-rose-600 font-black text-base">
              <AlertTriangle className="w-5 h-5 text-rose-600" />
              <span>Reset Konfigurasi ke Standar Pabrik?</span>
            </div>

            <p className="text-xs text-neutral-600 font-medium">
              Apakah Anda yakin ingin mengembalikan seluruh formulir draf kustomisasi branding ke pengaturan standar BOS POS Engine? Draf yang belum diterbitkan akan hilang.
            </p>

            <div className="flex justify-end gap-3 pt-3 border-t border-neutral-100">
              <button onClick={() => setShowResetModal(false)} className="px-5 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-xl text-xs font-bold transition">
                Batal
              </button>
              <button
                onClick={handleResetDefault}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs transition"
              >
                Ya, Reset Draf
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* MODAL: PRESET ASSET PICKER */}
      {showAssetPickerModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-xl shadow-2xl space-y-5 border border-neutral-200">
            <div className="flex justify-between items-center border-b border-neutral-100 pb-3">
              <div className="flex items-center gap-2 text-neutral-900 font-black text-base">
                <ImageIcon className="w-5 h-5 text-purple-700" />
                <span>Pilih Aset Visual Dari Pustaka Preset</span>
              </div>
              <button onClick={() => setShowAssetPickerModal(false)} className="text-neutral-400 hover:text-neutral-700"><X className="w-5 h-5" /></button>
            </div>

            <div className="space-y-4 text-xs">
              <span className="font-bold text-neutral-800 block">Pilihan Aset Siap Pakai Resolusi Tinggi:</span>
              
              <div className="grid grid-cols-2 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
                {(pickerTargetField === 'loginBgUrl' || pickerTargetField === 'splashScreenUrl' 
                  ? PRESET_ASSETS.loginBgs 
                  : pickerTargetField === 'darkLogoUrl' 
                  ? PRESET_ASSETS.darkLogos 
                  : pickerTargetField === 'faviconUrl' 
                  ? PRESET_ASSETS.favicons 
                  : PRESET_ASSETS.logos
                ).map((asset, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => selectAssetFromPicker(asset.url)}
                    className="p-3 bg-neutral-50 hover:bg-purple-50 border border-neutral-200 hover:border-purple-600 rounded-2xl text-left space-y-2 transition group"
                  >
                    <img src={asset.url} alt={asset.name} className="w-full h-20 object-cover rounded-xl border bg-white" />
                    <span className="font-bold text-neutral-900 text-[11px] group-hover:text-purple-950 block truncate">{asset.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-neutral-100">
              <button onClick={() => setShowAssetPickerModal(false)} className="px-5 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-xl text-xs font-bold transition">
                Tutup
              </button>
            </div>
          </motion.div>
        </div>
      )}

    </div>
  );
}

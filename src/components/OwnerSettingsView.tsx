import React, { useState } from 'react';
import { 
  Sliders, Receipt, Coffee, RotateCcw, ShoppingBag, CreditCard, 
  DollarSign, QrCode, LayoutGrid, Monitor, AlertTriangle, Package, 
  ShieldAlert, Check, ToggleLeft, ToggleRight, Upload, X, Save, 
  CheckCircle2, Crown, Store, Building2, HelpCircle, Eye, RefreshCw, 
  Printer, ArrowRight, Lock, FileText, CheckCircle, Info, Globe, Settings2, Sparkles, ShieldCheck, Clock
} from 'lucide-react';
import { useStateContext } from '../context/StateContext';
import QrSettingsPanel from './QrSettingsPanel';
import { optimizeAndCompressImage } from '../lib/imageOptimizer';
import { ReceiptSettings, CustomQRCodeConfig } from '../types';
import { ReceiptQRCodesSection, getQRCodeImageUrl } from './ReceiptQRCodesSection';

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholderText?: string;
  accept?: string;
  disabled?: boolean;
}

const ImageUploadField: React.FC<ImageUploadFieldProps> = ({ 
  label, 
  value, 
  onChange, 
  placeholderText = "Klik atau Seret Gambar ke Sini", 
  accept = "image/*",
  disabled = false
}) => {
  const [dragActive, setDragActive] = useState(false);

  const handleFile = (file: File) => {
    if (!file || disabled) return;
    optimizeAndCompressImage(file, 'branding')
      .then(onChange)
      .catch((err) => {
        console.error("Gagal mengompresi gambar, menggunakan default reader:", err);
        const reader = new FileReader();
        reader.onloadend = () => {
          onChange(reader.result as string);
        };
        reader.readAsDataURL(file);
      });
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-[10px] text-gray-500 font-extrabold uppercase tracking-wider">{label}</label>
      <div 
        onDragEnter={() => !disabled && setDragActive(true)}
        onDragOver={() => !disabled && setDragActive(true)}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (!disabled && e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFile(e.dataTransfer.files[0]);
          }
        }}
        className={`relative rounded-2xl border-2 border-dashed p-3 transition text-center flex flex-col items-center justify-center min-h-[100px] ${
          disabled
            ? 'border-gray-200 bg-neutral-100 opacity-60 cursor-not-allowed'
            : dragActive 
              ? 'border-black bg-neutral-100' 
              : value 
                ? 'border-gray-200 bg-neutral-50/50' 
                : 'border-gray-200 bg-neutral-50 hover:border-gray-300'
        }`}
      >
        {value ? (
          <div className="relative w-full flex flex-col items-center group">
            <img 
              src={value} 
              alt={label} 
              className="max-h-20 object-contain rounded-lg shadow-2xs mb-2 bg-white p-1"
              referrerPolicy="no-referrer"
            />
            {!disabled && (
              <div className="flex items-center gap-2">
                <label className="px-2.5 py-1 bg-black text-white text-[10px] font-bold rounded-lg cursor-pointer hover:bg-neutral-800 transition">
                  Ganti Gambar
                  <input 
                    type="file" 
                    accept={accept} 
                    className="hidden" 
                    disabled={disabled}
                    onChange={(e) => e.target.files && e.target.files[0] && handleFile(e.target.files[0])}
                  />
                </label>
                <button 
                  type="button" 
                  onClick={() => onChange('')} 
                  disabled={disabled}
                  className="px-2.5 py-1 bg-rose-50 text-rose-600 hover:bg-rose-100 text-[10px] font-bold rounded-lg transition"
                >
                  Hapus
                </button>
              </div>
            )}
          </div>
        ) : (
          <label className={`${disabled ? 'cursor-not-allowed' : 'cursor-pointer'} flex flex-col items-center gap-1.5 w-full py-2`}>
            <div className="w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-500 shadow-2xs">
              <Upload className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-neutral-800">{placeholderText}</span>
            <span className="text-[10px] text-gray-400 font-medium">PNG, JPG, WEBP maks 5MB</span>
            <input 
              type="file" 
              accept={accept} 
              className="hidden" 
              disabled={disabled}
              onChange={(e) => e.target.files && e.target.files[0] && handleFile(e.target.files[0])}
            />
          </label>
        )}
      </div>
    </div>
  );
};

export const OwnerSettingsView: React.FC = () => {
  const {
    posSettings,
    updatePOSSettings,
    warehouseSettings,
    updateWarehouseSettings,
    receiptSettings,
    updateReceiptSettings,
    brands,
    branches,
    categories,
    products,
    selectedBrandId,
    workingDate,
    workingDateParts,
    workingTimezoneAbbrev,
    qrOrderingSettingsList,
    qrViewSettingsList,
    updateQrOrderingSettings,
    updateQrViewSettings,
    getQrOrderingSettingsForBranch,
    getQrViewSettingsForBranch,
    resetOperationalData
  } = useStateContext();

  const [receiptTargetType, setReceiptTargetType] = useState<'global' | 'brand' | 'branch'>('global');
  const [receiptTargetId, setReceiptTargetId] = useState<string>('');

  const [activeSubTab, setActiveSubTab] = useState<'pos' | 'receipt' | 'qr_ordering' | 'reset'>('pos');
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [showResetConfirmModal, setShowResetConfirmModal] = useState(false);

  const showToast = (message: string) => {
    setSaveToast(message);
    setTimeout(() => setSaveToast(null), 3500);
  };

  // Filter available branches by selected brand workspace if set
  const availableBranches = selectedBrandId 
    ? branches.filter(b => b.brandId === selectedBrandId)
    : branches;

  const currentBranchId = (receiptTargetType === 'branch' && receiptTargetId) 
    ? receiptTargetId 
    : (availableBranches[0]?.id || branches[0]?.id || '');

  const currentBranch = branches.find(b => b.id === currentBranchId);
  const currentBrand = brands.find(b => b.id === (selectedBrandId || currentBranch?.brandId));

  // Determine active receipt configuration (2 Scopes: Global vs Branch)
  const isBranchScope = receiptTargetType === 'branch';

  const activeReceipt: ReceiptSettings = (() => {
    if (isBranchScope && currentBranchId) {
      const br = branches.find(b => b.id === currentBranchId);
      const brSettings = br?.receiptSettings || {};
      const isUseGlobal = brSettings.useGlobalSettings !== false; // defaults to true (inherits)

      if (isUseGlobal) {
        return {
          logo: receiptSettings.logo || '',
          businessName: receiptSettings.businessName || (brands.find(b => b.id === br?.brandId)?.name) || 'Kopi Bos Group',
          branchName: br?.name || receiptSettings.branchName || 'Cabang Utama',
          address: br?.location || receiptSettings.address || '',
          phone: br?.phone || receiptSettings.phone || '',
          footer: receiptSettings.footer || '',
          taxInfo: receiptSettings.taxInfo || '',
          qrisInfo: receiptSettings.qrisInfo || '',
          header: receiptSettings.header || '',
          qrisImage: receiptSettings.qrisImage || '',
          paperWidth: receiptSettings.paperWidth || '58mm',
          showLogo: receiptSettings.showLogo !== false,
          showTaxInfo: receiptSettings.showTaxInfo !== false,
          showQRIS: receiptSettings.showQRIS !== false,
          showCashierName: receiptSettings.showCashierName !== false,
          showCustomerCopy: receiptSettings.showCustomerCopy !== false,
          qrCodes: receiptSettings.qrCodes,
          useGlobalSettings: true,
        };
      }

      // Branch custom overrides
      return {
        logo: brSettings.logo !== undefined ? brSettings.logo : receiptSettings.logo || '',
        businessName: brSettings.businessName || receiptSettings.businessName || (brands.find(b => b.id === br?.brandId)?.name) || 'Kopi Bos Group',
        branchName: brSettings.branchName || br?.name || 'Cabang Utama',
        address: brSettings.address || br?.location || receiptSettings.address || '',
        phone: brSettings.phone || br?.phone || receiptSettings.phone || '',
        footer: brSettings.footer !== undefined ? brSettings.footer : receiptSettings.footer || '',
        taxInfo: brSettings.taxInfo !== undefined ? brSettings.taxInfo : receiptSettings.taxInfo || '',
        qrisInfo: brSettings.qrisInfo !== undefined ? brSettings.qrisInfo : receiptSettings.qrisInfo || '',
        header: brSettings.header !== undefined ? brSettings.header : receiptSettings.header || '',
        qrisImage: brSettings.qrisImage !== undefined ? brSettings.qrisImage : receiptSettings.qrisImage || '',
        paperWidth: brSettings.paperWidth || receiptSettings.paperWidth || '58mm',
        showLogo: brSettings.showLogo !== undefined ? brSettings.showLogo : receiptSettings.showLogo !== false,
        showTaxInfo: brSettings.showTaxInfo !== undefined ? brSettings.showTaxInfo : receiptSettings.showTaxInfo !== false,
        showQRIS: brSettings.showQRIS !== undefined ? brSettings.showQRIS : receiptSettings.showQRIS !== false,
        showCashierName: brSettings.showCashierName !== undefined ? brSettings.showCashierName : receiptSettings.showCashierName !== false,
        showCustomerCopy: brSettings.showCustomerCopy !== undefined ? brSettings.showCustomerCopy : receiptSettings.showCustomerCopy !== false,
        qrCodes: brSettings.qrCodes !== undefined ? brSettings.qrCodes : receiptSettings.qrCodes,
        useGlobalSettings: false,
      };
    }

    // Global Scope
    return {
      logo: receiptSettings.logo || '',
      businessName: receiptSettings.businessName || '',
      branchName: receiptSettings.branchName || '',
      address: receiptSettings.address || '',
      phone: receiptSettings.phone || '',
      footer: receiptSettings.footer || '',
      taxInfo: receiptSettings.taxInfo || '',
      qrisInfo: receiptSettings.qrisInfo || '',
      header: receiptSettings.header || '',
      qrisImage: receiptSettings.qrisImage || '',
      paperWidth: receiptSettings.paperWidth || '58mm',
      showLogo: receiptSettings.showLogo !== false,
      showTaxInfo: receiptSettings.showTaxInfo !== false,
      showQRIS: receiptSettings.showQRIS !== false,
      showCashierName: receiptSettings.showCashierName !== false,
      showCustomerCopy: receiptSettings.showCustomerCopy !== false,
      qrCodes: receiptSettings.qrCodes,
      useGlobalSettings: true,
    };
  })();

  const isFormDisabled = isBranchScope && activeReceipt.useGlobalSettings;

  const handleUpdateReceiptField = (updates: Partial<ReceiptSettings>) => {
    if (isBranchScope && currentBranchId) {
      updateReceiptSettings(updates, 'branch', currentBranchId);
    } else {
      updateReceiptSettings(updates, 'global');
    }
  };

  const handleUpdateQRCodes = (newCodes: CustomQRCodeConfig[]) => {
    const qrisItem = newCodes.find(q => q.type === 'qris_image');
    const updates: Partial<ReceiptSettings> = {
      qrCodes: newCodes
    };
    if (qrisItem) {
      updates.qrisImage = qrisItem.urlOrImage;
      updates.showQRIS = qrisItem.enabled;
    }
    handleUpdateReceiptField(updates);
  };

  const effectiveQRCodes: CustomQRCodeConfig[] = (() => {
    if (activeReceipt.qrCodes && activeReceipt.qrCodes.length > 0) {
      return activeReceipt.qrCodes;
    }
    const defaults: CustomQRCodeConfig[] = [];
    if (activeReceipt.qrisImage || activeReceipt.showQRIS !== false) {
      defaults.push({
        id: 'qr-qris-default',
        type: 'qris_image',
        label: 'Scan QRIS Pembayaran',
        urlOrImage: activeReceipt.qrisImage || '',
        enabled: activeReceipt.showQRIS !== false && Boolean(activeReceipt.qrisImage),
        position: 'bottom',
        size: 'medium'
      });
    }
    return defaults;
  })();

  const handleToggleBranchUseGlobal = (useGlobal: boolean) => {
    if (!currentBranchId) return;
    if (useGlobal) {
      updateReceiptSettings({ useGlobalSettings: true }, 'branch', currentBranchId);
    } else {
      updateReceiptSettings({
        useGlobalSettings: false,
        businessName: activeReceipt.businessName,
        branchName: activeReceipt.branchName,
        phone: activeReceipt.phone,
        address: activeReceipt.address,
        header: activeReceipt.header,
        taxInfo: activeReceipt.taxInfo,
        footer: activeReceipt.footer,
        logo: activeReceipt.logo,
        qrisImage: activeReceipt.qrisImage,
        paperWidth: activeReceipt.paperWidth,
        showLogo: activeReceipt.showLogo,
        showTaxInfo: activeReceipt.showTaxInfo,
        showQRIS: activeReceipt.showQRIS,
        showCashierName: activeReceipt.showCashierName,
        showCustomerCopy: activeReceipt.showCustomerCopy,
        qrCodes: activeReceipt.qrCodes
      }, 'branch', currentBranchId);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Toast Notification */}
      {saveToast && (
        <div className="fixed top-6 right-6 z-50 bg-neutral-900 text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 animate-slideDown border border-neutral-700 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{saveToast}</span>
        </div>
      )}

      {/* TOP SUB-TAB NAVIGATION */}
      <div className="bg-white p-1.5 rounded-2xl border border-gray-100 shadow-xs flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1.5 min-w-max">
          <button
            onClick={() => setActiveSubTab('pos')}
            className={`px-4 py-2.5 text-xs font-bold rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeSubTab === 'pos' 
                ? 'bg-black text-white shadow-xs' 
                : 'text-gray-500 hover:text-black hover:bg-neutral-100'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>POS Settings</span>
          </button>

          <button
            onClick={() => setActiveSubTab('receipt')}
            className={`px-4 py-2.5 text-xs font-bold rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeSubTab === 'receipt' 
                ? 'bg-black text-white shadow-xs' 
                : 'text-gray-500 hover:text-black hover:bg-neutral-100'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>Receipt Customization</span>
          </button>

          <button
            onClick={() => setActiveSubTab('qr_ordering')}
            className={`px-4 py-2.5 text-xs font-bold rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeSubTab === 'qr_ordering' 
                ? 'bg-black text-white shadow-xs' 
                : 'text-gray-500 hover:text-black hover:bg-neutral-100'
            }`}
          >
            <Coffee className="w-4 h-4" />
            <span>QR Ordering</span>
          </button>

          <button
            onClick={() => setActiveSubTab('reset')}
            className={`px-4 py-2.5 text-xs font-bold rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeSubTab === 'reset' 
                ? 'bg-rose-600 text-white shadow-xs' 
                : 'text-gray-500 hover:text-rose-600 hover:bg-rose-50'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            <span>Operational Data Reset</span>
          </button>
        </div>
      </div>

      {/* ================= 1. POS SETTINGS TAB ================= */}
      {activeSubTab === 'pos' && posSettings && (
        <div className="space-y-6 animate-fadeIn relative">
          {/* Header Banner */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-2 bg-neutral-100 text-black rounded-xl">
                  <Sliders className="w-4 h-4" />
                </span>
                <h2 className="text-base font-extrabold text-black uppercase tracking-wider">POS Interface & Transaction Settings</h2>
              </div>
              <p className="text-xs text-gray-400 font-semibold mt-1">
                Kendalikan hak akses fitur transaksi kasir, gaya antarmuka terminal, dan ambang batas perencanaan inventaris.
              </p>
            </div>
            <div className="text-right shrink-0 hidden sm:block">
              <span className="px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-[10px] font-bold inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                Terminal Terminal Sync Active
              </span>
            </div>
          </div>

          {/* Grouped Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* GROUP 1: SALES & DISCOUNTS */}
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                    <ShoppingBag className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-extrabold text-black uppercase tracking-wider">Sales & Transaction Rules</h3>
                    <p className="text-[10px] text-gray-400 font-medium">Pengaturan diskon, penyesuaian harga, dan catatan item</p>
                  </div>
                </div>

                <div className="space-y-3.5 pt-4">
                  {/* Allow Cashier Discounts */}
                  <div className="flex items-center justify-between p-3.5 bg-neutral-50/80 rounded-2xl border border-gray-100/80 hover:border-gray-200 transition">
                    <div>
                      <span className="font-bold text-black text-xs block">Izinkan Diskon Kasir</span>
                      <span className="text-[10px] text-gray-400 font-medium block mt-0.5">Perbolehkan kasir memasukkan diskon kustom (persen/nominal).</span>
                    </div>
                    <button 
                      type="button"
                      onClick={() => updatePOSSettings({ enableDiscounts: !posSettings.enableDiscounts })}
                      className="text-neutral-800 transition transform active:scale-95 shrink-0"
                    >
                      {posSettings.enableDiscounts 
                        ? <ToggleRight className="w-8 h-8 text-emerald-600" /> 
                        : <ToggleLeft className="w-8 h-8 text-gray-300" />}
                    </button>
                  </div>

                  {/* Allow Manual Price */}
                  <div className="flex items-center justify-between p-3.5 bg-neutral-50/80 rounded-2xl border border-gray-100/80 hover:border-gray-200 transition">
                    <div>
                      <span className="font-bold text-black text-xs block">Izinkan Ubah Harga Manual</span>
                      <span className="text-[10px] text-gray-400 font-medium block mt-0.5">Izinkan kasir memasukkan harga kustom di luar harga menu standar.</span>
                    </div>
                    <button 
                      type="button"
                      onClick={() => updatePOSSettings({ enableManualPrice: !posSettings.enableManualPrice })}
                      className="text-neutral-800 transition transform active:scale-95 shrink-0"
                    >
                      {posSettings.enableManualPrice 
                        ? <ToggleRight className="w-8 h-8 text-emerald-600" /> 
                        : <ToggleLeft className="w-8 h-8 text-gray-300" />}
                    </button>
                  </div>

                  {/* Enable Order Notes */}
                  <div className="flex items-center justify-between p-3.5 bg-neutral-50/80 rounded-2xl border border-gray-100/80 hover:border-gray-200 transition">
                    <div>
                      <span className="font-bold text-black text-xs block">Aktifkan Catatan Pesanan</span>
                      <span className="text-[10px] text-gray-400 font-medium block mt-0.5">Perbolehkan input catatan kustom (misal: "less sugar", "no ice").</span>
                    </div>
                    <button 
                      type="button"
                      onClick={() => updatePOSSettings({ enableOrderNotes: !posSettings.enableOrderNotes })}
                      className="text-neutral-800 transition transform active:scale-95 shrink-0"
                    >
                      {posSettings.enableOrderNotes 
                        ? <ToggleRight className="w-8 h-8 text-emerald-600" /> 
                        : <ToggleLeft className="w-8 h-8 text-gray-300" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* GROUP 2: PAYMENTS */}
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
                  <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-extrabold text-black uppercase tracking-wider">Payment Configuration</h3>
                    <p className="text-[10px] text-gray-400 font-medium">Metode pembayaran default dan integrasi QRIS dinamis</p>
                  </div>
                </div>

                <div className="space-y-3.5 pt-4">
                  {/* Enable Dynamic QRIS */}
                  <div className="flex items-center justify-between p-3.5 bg-neutral-50/80 rounded-2xl border border-gray-100/80 hover:border-gray-200 transition">
                    <div>
                      <span className="font-bold text-black text-xs block">Aktifkan QRIS Dinamis</span>
                      <span className="text-[10px] text-gray-400 font-medium block mt-0.5">Tampilkan kode QRIS dinamis otomatis saat metode pembayaran dipilih.</span>
                    </div>
                    <button 
                      type="button"
                      onClick={() => updatePOSSettings({ enableQRIS: !posSettings.enableQRIS })}
                      className="text-neutral-800 transition transform active:scale-95 shrink-0"
                    >
                      {posSettings.enableQRIS 
                        ? <ToggleRight className="w-8 h-8 text-emerald-600" /> 
                        : <ToggleLeft className="w-8 h-8 text-gray-300" />}
                    </button>
                  </div>

                  {/* Default Payment Method */}
                  <div className="p-3.5 bg-neutral-50/80 rounded-2xl border border-gray-100/80 hover:border-gray-200 transition space-y-2">
                    <div>
                      <span className="font-bold text-black text-xs block">Metode Pembayaran Default</span>
                      <span className="text-[10px] text-gray-400 font-medium block mt-0.5">Pilihan pembayaran otomatis pertama yang terpilih saat checkout.</span>
                    </div>
                    <select
                      value={posSettings.defaultPaymentMethod}
                      onChange={(e) => updatePOSSettings({ defaultPaymentMethod: e.target.value })}
                      className="w-full p-2.5 bg-white rounded-xl border border-gray-200 text-xs font-bold text-neutral-800 focus:outline-none focus:ring-2 focus:ring-black cursor-pointer"
                    >
                      <option value="CASH">Cash / Tunai</option>
                      <option value="QRIS">QRIS Dinamis</option>
                      <option value="DEBIT">Debit Card</option>
                      <option value="CREDIT">Kredit Card</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* GROUP 3: DISPLAY & INTERFACE */}
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
                <div className="p-2 bg-purple-50 text-purple-600 rounded-xl">
                  <LayoutGrid className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-extrabold text-black uppercase tracking-wider">Display & Cashier Interface</h3>
                  <p className="text-[10px] text-gray-400 font-medium">Gaya visual katalog, informasi HPP, dan retensi riwayat</p>
                </div>
              </div>

              <div className="space-y-3.5 pt-1">
                {/* Show Product Cost */}
                <div className="flex items-center justify-between p-3.5 bg-neutral-50/80 rounded-2xl border border-gray-100/80 hover:border-gray-200 transition">
                  <div>
                    <span className="font-bold text-black text-xs block">Tampilkan HPP Produk</span>
                    <span className="text-[10px] text-gray-400 font-medium block mt-0.5">Tampilkan harga modal bahan (HPP) di panel kasir.</span>
                  </div>
                  <button 
                    type="button"
                    onClick={() => updatePOSSettings({ showProductCost: !posSettings.showProductCost })}
                    className="text-neutral-800 transition transform active:scale-95 shrink-0"
                  >
                    {posSettings.showProductCost 
                      ? <ToggleRight className="w-8 h-8 text-emerald-600" /> 
                      : <ToggleLeft className="w-8 h-8 text-gray-300" />}
                  </button>
                </div>

                {/* Cashier Interface Mode */}
                <div className="p-3.5 bg-neutral-50/80 rounded-2xl border border-gray-100/80 hover:border-gray-200 transition space-y-2">
                  <div>
                    <span className="font-bold text-black text-xs block">Gaya Tampilan Menu Kasir</span>
                    <span className="text-[10px] text-gray-400 font-medium block mt-0.5">Pilih tampilan bento dengan gambar atau daftar list ringkas.</span>
                  </div>
                  <select
                    value={posSettings.cashierInterfaceMode}
                    onChange={(e) => updatePOSSettings({ cashierInterfaceMode: e.target.value as 'grid' | 'list' })}
                    className="w-full p-2.5 bg-white rounded-xl border border-gray-200 text-xs font-bold text-neutral-800 focus:outline-none focus:ring-2 focus:ring-black cursor-pointer"
                  >
                    <option value="grid">Grid Bento (Dengan Gambar Menu)</option>
                    <option value="list">Daftar List Ringkas (Teks Saja)</option>
                  </select>
                </div>

                {/* POS History Retention */}
                <div className="p-3.5 bg-neutral-50/80 rounded-2xl border border-gray-100/80 hover:border-gray-200 transition space-y-2">
                  <div>
                    <span className="font-bold text-black text-xs block">Retensi Riwayat Transaksi POS</span>
                    <span className="text-[10px] text-gray-400 font-medium block mt-0.5">Batas waktu riwayat transaksi selesai yang ditampilkan di terminal.</span>
                  </div>
                  <select
                    value={posSettings.posHistoryRetention || '30'}
                    onChange={(e) => updatePOSSettings({ posHistoryRetention: e.target.value as any })}
                    className="w-full p-2.5 bg-white rounded-xl border border-gray-200 text-xs font-bold text-neutral-800 focus:outline-none focus:ring-2 focus:ring-black cursor-pointer"
                  >
                    <option value="7">7 Hari (7 Days)</option>
                    <option value="30">30 Hari (30 Days)</option>
                    <option value="90">90 Hari / 3 Bulan (90 Days / 3 Months)</option>
                    <option value="180">6 Bulan (6 Months)</option>
                    <option value="365">1 Tahun (1 Year)</option>
                    <option value="all">Tanpa Batas (Unlimited)</option>
                  </select>
                </div>

                {/* Operational Business Timezone */}
                <div className="p-3.5 bg-neutral-50/80 rounded-2xl border border-gray-100/80 hover:border-gray-200 transition space-y-2">
                  <div>
                    <span className="font-bold text-black text-xs flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-blue-600 inline shrink-0" />
                      Zona Waktu Operasional (Business Timezone)
                    </span>
                    <span className="text-[10px] text-gray-400 font-medium block mt-0.5">
                      Menentukan perhitungan Tanggal Kerja, laporan, presensi, dan histori transaksi seluruh konsol.
                    </span>
                  </div>
                  <select
                    value={posSettings.businessTimezone || 'Asia/Makassar'}
                    onChange={(e) => updatePOSSettings({ businessTimezone: e.target.value })}
                    className="w-full p-2.5 bg-white rounded-xl border border-gray-200 text-xs font-bold text-neutral-800 focus:outline-none focus:ring-2 focus:ring-black cursor-pointer"
                  >
                    <option value="Asia/Makassar">Asia/Makassar (WITA - UTC+8)</option>
                    <option value="Asia/Jakarta">Asia/Jakarta (WIB - UTC+7)</option>
                    <option value="Asia/Jayapura">Asia/Jayapura (WIT - UTC+9)</option>
                    <option value="Asia/Singapore">Asia/Singapore (SGT - UTC+8)</option>
                    <option value="Asia/Taipei">Asia/Taipei (CST - UTC+8)</option>
                    <option value="Asia/Bangkok">Asia/Bangkok (ICT - UTC+7)</option>
                    <option value="Asia/Tokyo">Asia/Tokyo (JST - UTC+9)</option>
                    <option value="UTC">Coordinated Universal Time (UTC)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* GROUP 4: INVENTORY ALERTS */}
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
                <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-extrabold text-black uppercase tracking-wider">Inventory Alerts & Warnings</h3>
                  <p className="text-[10px] text-gray-400 font-medium">Peringatan visual ketersediaan bahan baku di kasir</p>
                </div>
              </div>

              <div className="space-y-3.5 pt-1">
                {/* Inventory Alert Toggle */}
                <div className="flex items-center justify-between p-3.5 bg-neutral-50/80 rounded-2xl border border-gray-100/80 hover:border-gray-200 transition">
                  <div>
                    <span className="font-bold text-black text-xs block">Peringatan Stok Kritis</span>
                    <span className="text-[10px] text-gray-400 font-medium block mt-0.5">Tampilkan indikator kuning/merah jika bahan baku berada di bawah batas minimum.</span>
                  </div>
                  <button 
                    type="button"
                    onClick={() => updatePOSSettings({ showInventoryAlerts: !posSettings.showInventoryAlerts })}
                    className="text-neutral-800 transition transform active:scale-95 shrink-0"
                  >
                    {posSettings.showInventoryAlerts 
                      ? <ToggleRight className="w-8 h-8 text-emerald-600" /> 
                      : <ToggleLeft className="w-8 h-8 text-gray-300" />}
                  </button>
                </div>

                <div className="p-4 bg-amber-50/60 border border-amber-200/60 rounded-2xl space-y-1 text-amber-900">
                  <div className="flex items-center gap-1.5 font-bold text-xs">
                    <Info className="w-3.5 h-3.5 text-amber-600" />
                    <span>Rekomendasi Operasional</span>
                  </div>
                  <p className="text-[10px] font-medium leading-relaxed text-amber-800">
                    Peringatan stok otomatis membantu kasir menghindari penerimaan pesanan menu yang bahan bakunya telah habis di dapur cabang.
                  </p>
                </div>
              </div>
            </div>

          </div>

          {/* GROUP 5: INVENTORY PLANNING & RESTOCK (EXCLUSIVE OWNER CARD) */}
          <div className="bg-gradient-to-br from-neutral-900 to-black text-white rounded-3xl p-6 shadow-md border border-neutral-800 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-purple-500/20 text-purple-400 rounded-2xl border border-purple-500/30">
                  <Crown className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">Inventory Planning & Restock Parameters</h3>
                    <span className="px-2.5 py-0.5 bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[9px] font-black uppercase rounded-full tracking-wider flex items-center gap-1">
                      <Lock className="w-2.5 h-2.5" />
                      Owner Only
                    </span>
                  </div>
                  <p className="text-xs text-neutral-400 font-medium mt-0.5">
                    Konfigurasi ambang batas operasional, target penjualan, dan proyeksi ketahanan stok secara terpusat.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Daily Target Sales */}
              <div className="p-4 bg-neutral-800/60 rounded-2xl border border-neutral-700/60 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-neutral-200 block">
                    Daily Target Sales (Cups/Day)
                  </label>
                  <span className="text-[10px] font-mono font-bold text-purple-300 bg-purple-900/60 border border-purple-700/50 px-2 py-0.5 rounded-md">
                    {warehouseSettings.dailyTargetSalesCups || 200} Cup
                  </span>
                </div>
                <p className="text-[10px] text-neutral-400 font-medium leading-relaxed">
                  Target penjualan harian rata-rata per cabang untuk mengkalkulasi tingkat konsumsi bahan baku & resep prep.
                </p>
                <input
                  type="number"
                  min={10}
                  max={10000}
                  value={warehouseSettings.dailyTargetSalesCups || 200}
                  onChange={(e) => updateWarehouseSettings({ dailyTargetSalesCups: Number(e.target.value) || 200 })}
                  className="w-full p-2.5 bg-neutral-900 border border-neutral-700 rounded-xl text-xs font-mono font-bold text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Minimum Stock Coverage */}
              <div className="p-4 bg-neutral-800/60 rounded-2xl border border-neutral-700/60 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-neutral-200 block">
                    Minimum Stock Coverage (Days)
                  </label>
                  <span className="text-[10px] font-mono font-bold text-amber-300 bg-amber-900/60 border border-amber-700/50 px-2 py-0.5 rounded-md">
                    {warehouseSettings.minStockCoverageDays || 3} Hari
                  </span>
                </div>
                <p className="text-[10px] text-neutral-400 font-medium leading-relaxed">
                  Target ketahanan stok ideal di cabang. Bahan dengan stok di bawah target ini akan masuk rekomendasi restock.
                </p>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={warehouseSettings.minStockCoverageDays || 3}
                  onChange={(e) => updateWarehouseSettings({ minStockCoverageDays: Number(e.target.value) || 3 })}
                  className="w-full p-2.5 bg-neutral-900 border border-neutral-700 rounded-xl text-xs font-mono font-bold text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Critical Alert Level */}
              <div className="p-4 bg-neutral-800/60 rounded-2xl border border-neutral-700/60 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-neutral-200 block">
                    Critical Alert Level (Days)
                  </label>
                  <span className="text-[10px] font-mono font-bold text-rose-300 bg-rose-900/60 border border-rose-700/50 px-2 py-0.5 rounded-md">
                    {warehouseSettings.criticalStockAlertLevelDays || 1} Hari
                  </span>
                </div>
                <p className="text-[10px] text-neutral-400 font-medium leading-relaxed">
                  Batas stok kritis darurat yang secara otomatis memicu status rekomendasi "Send Today" (🚨).
                </p>
                <input
                  type="number"
                  step="0.5"
                  min={0.5}
                  max={10}
                  value={warehouseSettings.criticalStockAlertLevelDays || 1}
                  onChange={(e) => updateWarehouseSettings({ criticalStockAlertLevelDays: Number(e.target.value) || 1 })}
                  className="w-full p-2.5 bg-neutral-900 border border-neutral-700 rounded-xl text-xs font-mono font-bold text-white focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>
          </div>

          {/* STICKY SAVE BAR FOR POS SETTINGS */}
          <div className="sticky bottom-6 z-20 flex justify-end">
            <button
              type="button"
              onClick={() => showToast('Konfigurasi POS & Perencanaan Inventaris berhasil disimpan secara global!')}
              className="px-6 py-3.5 bg-black hover:bg-neutral-900 text-white rounded-2xl shadow-xl font-bold text-xs transition flex items-center gap-2 border border-neutral-700 active:scale-95"
            >
              <Save className="w-4 h-4 text-emerald-400" />
              <span>Simpan &amp; Terapkan Global</span>
            </button>
          </div>
        </div>
      )}

      {/* ================= 2. RECEIPT CUSTOMIZATION TAB ================= */}
      {activeSubTab === 'receipt' && receiptSettings && (
        <div className="space-y-6 animate-fadeIn relative pb-20">
          
          {/* Header Banner & Simplified Scope Selector */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-gray-100">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="p-2.5 bg-black text-white rounded-2xl shadow-xs">
                    <Receipt className="w-5 h-5" />
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold text-black uppercase tracking-wider">
                      Receipt Branding &amp; Thermal Layout Customizer
                    </h2>
                    <p className="text-xs text-gray-400 font-semibold mt-0.5">
                      Atur informasi bisnis, upload logo usaha, QRIS statis, dan pratinjau langsung nota termal secara real-time.
                    </p>
                  </div>
                </div>
              </div>

              {selectedBrandId && (
                <div className="flex items-center gap-2 px-3.5 py-1.5 bg-neutral-100 border border-neutral-200 rounded-2xl text-xs font-bold text-neutral-800 self-start md:self-auto">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>Brand Workspace: {brands.find(b => b.id === selectedBrandId)?.name || 'Aktif'}</span>
                </div>
              )}
            </div>

            {/* Scope Selection Cards - ONLY 2 SCOPES: Global (Default) & Branch Override */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch gap-3">
                
                {/* 1. Global (Default) Option */}
                <button
                  type="button"
                  onClick={() => {
                    setReceiptTargetType('global');
                    setReceiptTargetId('');
                  }}
                  className={`flex-1 p-4 rounded-2xl border text-left transition relative flex items-start gap-3.5 ${
                    !isBranchScope 
                      ? 'border-black bg-neutral-900 text-white shadow-md ring-2 ring-black/10' 
                      : 'border-gray-200 bg-neutral-50/70 hover:bg-neutral-100 text-neutral-800'
                  }`}
                >
                  <div className={`p-2.5 rounded-xl shrink-0 ${!isBranchScope ? 'bg-neutral-800 text-white' : 'bg-white text-neutral-700 border border-gray-200'}`}>
                    <Globe className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider block">Global (Default)</span>
                      {!isBranchScope && (
                        <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                      )}
                    </div>
                    <p className={`text-[11px] mt-0.5 font-medium leading-relaxed ${!isBranchScope ? 'text-neutral-300' : 'text-gray-500'}`}>
                      Berlaku secara umum untuk semua cabang dalam Brand {currentBrand ? `(${currentBrand.name})` : ''}.
                    </p>
                  </div>
                </button>

                {/* 2. Branch Override Option */}
                <button
                  type="button"
                  onClick={() => {
                    setReceiptTargetType('branch');
                    if (!receiptTargetId) {
                      setReceiptTargetId(availableBranches[0]?.id || branches[0]?.id || '');
                    }
                  }}
                  className={`flex-1 p-4 rounded-2xl border text-left transition relative flex items-start gap-3.5 ${
                    isBranchScope 
                      ? 'border-black bg-neutral-900 text-white shadow-md ring-2 ring-black/10' 
                      : 'border-gray-200 bg-neutral-50/70 hover:bg-neutral-100 text-neutral-800'
                  }`}
                >
                  <div className={`p-2.5 rounded-xl shrink-0 ${isBranchScope ? 'bg-neutral-800 text-white' : 'bg-white text-neutral-700 border border-gray-200'}`}>
                    <Store className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider block">Branch Override</span>
                      {isBranchScope && (
                        <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                      )}
                    </div>
                    <p className={`text-[11px] mt-0.5 font-medium leading-relaxed ${isBranchScope ? 'text-neutral-300' : 'text-gray-500'}`}>
                      Kustomisasi khusus untuk outlet cabang tertentu secara spesifik.
                    </p>
                  </div>
                </button>

              </div>

              {/* Sub-bar depending on scope selection */}
              {!isBranchScope ? (
                <div className="bg-emerald-50/80 border border-emerald-200/80 rounded-2xl p-3.5 flex items-center gap-3 text-xs text-emerald-950 font-medium">
                  <Info className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    <strong>Applied to all branches in the current Brand.</strong> Semua cabang yang tidak mengaktifkan 'Branch Override' akan mewarisi pengaturan nota global ini.
                  </span>
                </div>
              ) : (
                <div className="bg-neutral-900/5 border border-neutral-200/80 rounded-2xl p-4 space-y-3.5 animate-fadeIn">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    {/* Branch Select Dropdown */}
                    <div className="flex items-center gap-3 flex-1">
                      <label className="text-xs font-extrabold text-neutral-900 whitespace-nowrap">
                        Pilih Cabang / Outlet:
                      </label>
                      <select
                        value={currentBranchId}
                        onChange={(e) => setReceiptTargetId(e.target.value)}
                        className="flex-1 max-w-xs p-2.5 bg-white border border-gray-300 rounded-xl font-bold text-xs text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black shadow-2xs"
                      >
                        {availableBranches.map(br => {
                          const brandName = brands.find(b => b.id === br.brandId)?.name || '';
                          return (
                            <option key={br.id} value={br.id}>
                              {br.name} {brandName ? `(${brandName})` : ''}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    {/* Use Global Settings Toggle */}
                    <div className="flex items-center gap-3 bg-white px-3.5 py-2 rounded-xl border border-gray-200 shadow-2xs">
                      <span className="text-xs font-bold text-neutral-800">Use Global Settings:</span>
                      <button
                        type="button"
                        onClick={() => handleToggleBranchUseGlobal(!activeReceipt.useGlobalSettings)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                          activeReceipt.useGlobalSettings ? 'bg-black' : 'bg-gray-300'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            activeReceipt.useGlobalSettings ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                      <span className={`text-[10px] font-extrabold uppercase tracking-wide px-2 py-0.5 rounded-md ${
                        activeReceipt.useGlobalSettings 
                          ? 'bg-emerald-100 text-emerald-800' 
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {activeReceipt.useGlobalSettings ? 'Mewarisi Global' : 'Custom Override'}
                      </span>
                    </div>
                  </div>

                  {activeReceipt.useGlobalSettings && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center gap-2.5 text-xs text-amber-900 font-medium">
                      <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>
                        Outlet cabang <strong>{currentBranch?.name}</strong> saat ini menggunakan Pengaturan Global (Read-only). Matikan sakelar <strong>"Use Global Settings"</strong> di atas jika ingin mengubah teks &amp; logo kustom khusus cabang ini.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* TWO-COLUMN PAGE LAYOUT: 5 Form Sections on Left, Live Thermal Preview on Right */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* LEFT COLUMN: RECEIPT CONFIGURATION FORM (Span 7) */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* SECTION 1: Business Information */}
              <div className={`bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4 transition ${
                isFormDisabled ? 'opacity-80' : ''
              }`}>
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-neutral-100 text-black rounded-xl">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-black uppercase tracking-wider">1. Business Information</h3>
                      <p className="text-[10px] text-gray-400 font-medium">Informasi utama identitas dan kontak outlet yang dicetak di struk</p>
                    </div>
                  </div>
                  {isFormDisabled && (
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-1 rounded-lg border border-amber-200 flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Read-Only
                    </span>
                  )}
                </div>

                <div className="space-y-4 pt-1 text-xs">
                  <div>
                    <label className="block text-[10px] text-gray-500 font-extrabold uppercase tracking-wider mb-1">
                      Nama Bisnis / Perusahaan
                    </label>
                    <input 
                      type="text"
                      disabled={isFormDisabled}
                      value={activeReceipt.businessName || ''}
                      onChange={(e) => handleUpdateReceiptField({ businessName: e.target.value })}
                      className="w-full p-3 bg-neutral-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black font-bold text-neutral-900 disabled:bg-neutral-100 disabled:text-neutral-500 disabled:cursor-not-allowed text-xs"
                      placeholder="e.g. KOPI BOS GROUP"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] text-gray-500 font-extrabold uppercase tracking-wider mb-1">
                        Nama Cabang / Subtitle
                      </label>
                      <input 
                        type="text"
                        disabled={isFormDisabled}
                        value={activeReceipt.branchName || ''}
                        onChange={(e) => handleUpdateReceiptField({ branchName: e.target.value })}
                        className="w-full p-3 bg-neutral-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black font-medium text-neutral-900 disabled:bg-neutral-100 disabled:text-neutral-500 disabled:cursor-not-allowed text-xs"
                        placeholder="e.g. Cabang Teuku Umar"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] text-gray-500 font-extrabold uppercase tracking-wider mb-1">
                        Nomor Telepon Bisnis
                      </label>
                      <input 
                        type="text"
                        disabled={isFormDisabled}
                        value={activeReceipt.phone || ''}
                        onChange={(e) => handleUpdateReceiptField({ phone: e.target.value })}
                        className="w-full p-3 bg-neutral-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black font-medium text-neutral-900 disabled:bg-neutral-100 disabled:text-neutral-500 disabled:cursor-not-allowed text-xs"
                        placeholder="e.g. 081123456789"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] text-gray-500 font-extrabold uppercase tracking-wider mb-1">
                      Alamat Operasional Outlet
                    </label>
                    <input 
                      type="text"
                      disabled={isFormDisabled}
                      value={activeReceipt.address || ''}
                      onChange={(e) => handleUpdateReceiptField({ address: e.target.value })}
                      className="w-full p-3 bg-neutral-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black font-medium text-neutral-900 disabled:bg-neutral-100 disabled:text-neutral-500 disabled:cursor-not-allowed text-xs"
                      placeholder="e.g. Jl. Teuku Umar No. 100, Denpasar"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 2: Receipt Header */}
              <div className={`bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4 transition ${
                isFormDisabled ? 'opacity-80' : ''
              }`}>
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-neutral-100 text-black rounded-xl">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-black uppercase tracking-wider">2. Receipt Header</h3>
                      <p className="text-[10px] text-gray-400 font-medium">Slogan, logo usaha, dan pesan salam pembuka nota</p>
                    </div>
                  </div>
                  {isFormDisabled && (
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-1 rounded-lg border border-amber-200 flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Read-Only
                    </span>
                  )}
                </div>

                <div className="space-y-4 pt-1 text-xs">
                  <div>
                    <label className="block text-[10px] text-gray-500 font-extrabold uppercase tracking-wider mb-1">
                      Header Subtitle (Slogan / Message)
                    </label>
                    <input 
                      type="text"
                      disabled={isFormDisabled}
                      value={activeReceipt.header || ''}
                      onChange={(e) => handleUpdateReceiptField({ header: e.target.value })}
                      className="w-full p-3 bg-neutral-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black font-medium text-neutral-900 disabled:bg-neutral-100 disabled:text-neutral-500 disabled:cursor-not-allowed text-xs"
                      placeholder="e.g. Nikmati Kopi Terbaik Setiap Hari!"
                    />
                  </div>

                  <ImageUploadField
                    label="Logo Usaha / Merek"
                    disabled={isFormDisabled}
                    value={activeReceipt.logo || ''}
                    onChange={(val) => handleUpdateReceiptField({ logo: val })}
                    placeholderText="Upload Logo Usaha"
                  />

                  <label className={`flex items-center gap-2.5 p-3 rounded-2xl border border-gray-200 bg-neutral-50/50 transition ${
                    isFormDisabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-neutral-100/60'
                  }`}>
                    <input
                      type="checkbox"
                      disabled={isFormDisabled}
                      checked={activeReceipt.showLogo !== false}
                      onChange={(e) => handleUpdateReceiptField({ showLogo: e.target.checked })}
                      className="w-4 h-4 rounded text-black focus:ring-black accent-black"
                    />
                    <div>
                      <span className="text-xs font-bold text-neutral-900 block">Cetak Logo Usaha Pada Header Struk</span>
                      <span className="text-[10px] text-gray-400">Menampilkan logo di bagian paling atas nota</span>
                    </div>
                  </label>
                </div>
              </div>

              {/* SECTION 3: Receipt Footer */}
              <div className={`bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4 transition ${
                isFormDisabled ? 'opacity-80' : ''
              }`}>
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-neutral-100 text-black rounded-xl">
                      <Receipt className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-black uppercase tracking-wider">3. Receipt Footer</h3>
                      <p className="text-[10px] text-gray-400 font-medium">Pesan ucapan terima kasih, informasi pajak PB1, dan bukti pelanggan</p>
                    </div>
                  </div>
                  {isFormDisabled && (
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-1 rounded-lg border border-amber-200 flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Read-Only
                    </span>
                  )}
                </div>

                <div className="space-y-4 pt-1 text-xs">
                  <div>
                    <label className="block text-[10px] text-gray-500 font-extrabold uppercase tracking-wider mb-1">
                      Pesan Footer Penutup Nota
                    </label>
                    <textarea 
                      rows={3}
                      disabled={isFormDisabled}
                      value={activeReceipt.footer || ''}
                      onChange={(e) => handleUpdateReceiptField({ footer: e.target.value })}
                      className="w-full p-3 bg-neutral-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black resize-none font-medium text-neutral-900 text-xs disabled:bg-neutral-100 disabled:text-neutral-500 disabled:cursor-not-allowed"
                      placeholder="e.g. Terima kasih atas kunjungan Anda! Semoga hari Anda menyenangkan."
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-gray-500 font-extrabold uppercase tracking-wider mb-1">
                      Informasi Perpajakan / PB1
                    </label>
                    <input 
                      type="text"
                      disabled={isFormDisabled}
                      value={activeReceipt.taxInfo || ''}
                      onChange={(e) => handleUpdateReceiptField({ taxInfo: e.target.value })}
                      className="w-full p-3 bg-neutral-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black font-medium text-neutral-900 disabled:bg-neutral-100 disabled:text-neutral-500 disabled:cursor-not-allowed text-xs"
                      placeholder="e.g. Pajak PB1 10% Terhitung"
                    />
                  </div>

                  <label className={`flex items-center gap-2.5 p-3 rounded-2xl border border-gray-200 bg-neutral-50/50 transition ${
                    isFormDisabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-neutral-100/60'
                  }`}>
                    <input
                      type="checkbox"
                      disabled={isFormDisabled}
                      checked={activeReceipt.showCustomerCopy !== false}
                      onChange={(e) => handleUpdateReceiptField({ showCustomerCopy: e.target.checked })}
                      className="w-4 h-4 rounded text-black focus:ring-black accent-black"
                    />
                    <div>
                      <span className="text-xs font-bold text-neutral-900 block">Cetak Catatan "Lembar Bukti Pembayaran Pelanggan"</span>
                      <span className="text-[10px] text-gray-400">Menampilkan teks catatan penanda lembar bukti di footer nota</span>
                    </div>
                  </label>
                </div>
              </div>

              {/* SECTION 4: Print Options & Paper Width */}
              <div className={`bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-5 transition ${
                isFormDisabled ? 'opacity-80' : ''
              }`}>
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-neutral-100 text-black rounded-xl">
                      <Printer className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-black uppercase tracking-wider">4. Print Options &amp; Format</h3>
                      <p className="text-[10px] text-gray-400 font-medium">Pilih lebar kertas printer termal dan elemen detail transaksi</p>
                    </div>
                  </div>
                  {isFormDisabled && (
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-1 rounded-lg border border-amber-200 flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Read-Only
                    </span>
                  )}
                </div>

                {/* Printer Paper Width Selectable Cards */}
                <div className="space-y-2">
                  <label className="block text-[10px] text-gray-500 font-extrabold uppercase tracking-wider">
                    Ukuran Lebar Kertas Printer Termal
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={isFormDisabled}
                      onClick={() => handleUpdateReceiptField({ paperWidth: '58mm' })}
                      className={`p-4 rounded-2xl border text-left transition flex items-center gap-3.5 ${
                        activeReceipt.paperWidth === '58mm' || !activeReceipt.paperWidth
                          ? 'border-black bg-neutral-900 text-white shadow-md ring-2 ring-black/10'
                          : 'border-gray-200 bg-neutral-50 hover:bg-neutral-100 text-neutral-800'
                      } ${isFormDisabled ? 'opacity-60 cursor-not-allowed' : ''}`}
                    >
                      <div className={`p-2.5 rounded-xl text-xs font-mono font-bold shrink-0 ${
                        activeReceipt.paperWidth === '58mm' || !activeReceipt.paperWidth ? 'bg-neutral-800 text-white border border-neutral-700' : 'bg-white text-black border border-gray-200'
                      }`}>
                        58mm
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold">58mm Standard</div>
                        <p className={`text-[10px] mt-0.5 leading-tight ${activeReceipt.paperWidth === '58mm' || !activeReceipt.paperWidth ? 'text-neutral-300' : 'text-gray-500'}`}>
                          Printer Bluetooth kasir portable &amp; printer mini.
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={isFormDisabled}
                      onClick={() => handleUpdateReceiptField({ paperWidth: '80mm' })}
                      className={`p-4 rounded-2xl border text-left transition flex items-center gap-3.5 ${
                        activeReceipt.paperWidth === '80mm'
                          ? 'border-black bg-neutral-900 text-white shadow-md ring-2 ring-black/10'
                          : 'border-gray-200 bg-neutral-50 hover:bg-neutral-100 text-neutral-800'
                      } ${isFormDisabled ? 'opacity-60 cursor-not-allowed' : ''}`}
                    >
                      <div className={`p-2.5 rounded-xl text-xs font-mono font-bold shrink-0 ${
                        activeReceipt.paperWidth === '80mm' ? 'bg-neutral-800 text-white border border-neutral-700' : 'bg-white text-black border border-gray-200'
                      }`}>
                        80mm
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold">80mm Wide Format</div>
                        <p className={`text-[10px] mt-0.5 leading-tight ${activeReceipt.paperWidth === '80mm' ? 'text-neutral-300' : 'text-gray-400'}`}>
                          Printer LAN / USB dapur &amp; kasir utama.
                        </p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Reorganized Printable Elements into Logical Categories */}
                <div className="space-y-3 pt-3 border-t border-gray-100">
                  <label className="block text-[10px] text-gray-500 font-extrabold uppercase tracking-wider">
                    Elemen Yang Dicetak Pada Nota
                  </label>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    
                    {/* Category 1: Header */}
                    <label className={`flex items-center gap-2.5 p-3 rounded-xl border border-gray-200 transition ${
                      isFormDisabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-neutral-50'
                    }`}>
                      <input
                        type="checkbox"
                        disabled={isFormDisabled}
                        checked={activeReceipt.showLogo !== false}
                        onChange={(e) => handleUpdateReceiptField({ showLogo: e.target.checked })}
                        className="w-4 h-4 rounded text-black focus:ring-black accent-black"
                      />
                      <span className="font-bold text-neutral-800">Cetak Logo Usaha</span>
                    </label>

                    {/* Category 2: Cashier Name */}
                    <label className={`flex items-center gap-2.5 p-3 rounded-xl border border-gray-200 transition ${
                      isFormDisabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-neutral-50'
                    }`}>
                      <input
                        type="checkbox"
                        disabled={isFormDisabled}
                        checked={activeReceipt.showCashierName !== false}
                        onChange={(e) => handleUpdateReceiptField({ showCashierName: e.target.checked })}
                        className="w-4 h-4 rounded text-black focus:ring-black accent-black"
                      />
                      <span className="font-bold text-neutral-800">Cetak Nama Kasir</span>
                    </label>

                    {/* Category 3: Tax Info */}
                    <label className={`flex items-center gap-2.5 p-3 rounded-xl border border-gray-200 transition ${
                      isFormDisabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-neutral-50'
                    }`}>
                      <input
                        type="checkbox"
                        disabled={isFormDisabled}
                        checked={activeReceipt.showTaxInfo !== false}
                        onChange={(e) => handleUpdateReceiptField({ showTaxInfo: e.target.checked })}
                        className="w-4 h-4 rounded text-black focus:ring-black accent-black"
                      />
                      <span className="font-bold text-neutral-800">Cetak Informasi Pajak (PB1)</span>
                    </label>

                    {/* Category 4: Customer Copy */}
                    <label className={`flex items-center gap-2.5 p-3 rounded-xl border border-gray-200 transition ${
                      isFormDisabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-neutral-50'
                    }`}>
                      <input
                        type="checkbox"
                        disabled={isFormDisabled}
                        checked={activeReceipt.showCustomerCopy !== false}
                        onChange={(e) => handleUpdateReceiptField({ showCustomerCopy: e.target.checked })}
                        className="w-4 h-4 rounded text-black focus:ring-black accent-black"
                      />
                      <span className="font-bold text-neutral-800">Catatan Copy Lembar Pelanggan</span>
                    </label>

                  </div>
                </div>
              </div>

              {/* SECTION 5: Dynamic Multi-QR Code Manager */}
              <ReceiptQRCodesSection
                qrCodes={effectiveQRCodes}
                onUpdateQRCodes={handleUpdateQRCodes}
                disabled={isFormDisabled}
              />

            </div>

            {/* RIGHT COLUMN: STICKY REAL-TIME THERMAL RECEIPT PREVIEW (Span 5) */}
            <div className="lg:col-span-5 space-y-6">
              
              <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4 sticky top-6">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 bg-black text-white rounded-lg shadow-2xs">
                      <Eye className="w-3.5 h-3.5" />
                    </span>
                    <div>
                      <h3 className="text-xs font-extrabold text-black uppercase tracking-wider">Live Receipt Thermal Preview</h3>
                      <p className="text-[10px] text-gray-400 font-semibold">Pratinjau langsung nota termal secara real-time</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 bg-neutral-100 border border-neutral-200 text-neutral-800 rounded-md text-[9px] font-mono font-bold uppercase">
                      {activeReceipt.paperWidth || '58mm'}
                    </span>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md text-[9px] font-bold uppercase font-mono flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      Live
                    </span>
                  </div>
                </div>

                {/* THERMAL PAPER CONTAINER */}
                <div className="flex justify-center bg-neutral-100/80 p-4 sm:p-6 rounded-2xl border border-neutral-200/80">
                  <div 
                    className={`bg-[#FAF8F5] p-5 rounded-lg border border-neutral-300 shadow-md font-mono text-[11px] text-neutral-900 space-y-3 relative overflow-hidden select-none transition-all duration-300 ${
                      activeReceipt.paperWidth === '80mm' ? 'w-full max-w-[340px]' : 'w-full max-w-[270px]'
                    }`}
                  >
                    {/* Top Paper Cut Teeth Pattern */}
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-[radial-gradient(circle,_#d4d4d4_2px,_transparent_0)] bg-[length:6px_6px]"></div>

                    {/* Receipt Header */}
                    <div className="text-center space-y-1 pt-1">
                      {activeReceipt.showLogo !== false && activeReceipt.logo && (
                        <img 
                          src={activeReceipt.logo} 
                          alt="Receipt Logo" 
                          className="h-10 mx-auto object-contain mb-1 rounded bg-white p-0.5 border border-neutral-200" 
                          referrerPolicy="no-referrer"
                        />
                      )}
                      <div className="font-extrabold text-sm uppercase tracking-wide leading-snug text-black">
                        {activeReceipt.businessName || 'NAMA BISNIS UTAMA'}
                      </div>
                      {activeReceipt.branchName && (
                        <div className="text-[10px] font-bold text-neutral-800">
                          {activeReceipt.branchName}
                        </div>
                      )}
                      {activeReceipt.address && (
                        <div className="text-[9.5px] text-neutral-700 leading-tight">
                          {activeReceipt.address}
                        </div>
                      )}
                      {activeReceipt.phone && (
                        <div className="text-[9.5px] text-neutral-700">
                          Telp: {activeReceipt.phone}
                        </div>
                      )}
                      {activeReceipt.header && (
                        <div className="text-[9.5px] italic text-neutral-800 mt-1.5 font-medium">
                          "{activeReceipt.header}"
                        </div>
                      )}
                    </div>

                    {/* TOP POSITIONED ACTIVE QR CODES */}
                    {effectiveQRCodes
                      .filter(q => q.enabled && q.position === 'top' && q.urlOrImage)
                      .map((qr) => {
                        const qrUrl = getQRCodeImageUrl(qr);
                        if (!qrUrl) return null;
                        const sizeClass = qr.size === 'small' ? 'w-16 h-16' : qr.size === 'large' ? 'w-32 h-32' : 'w-24 h-24';
                        return (
                          <div key={qr.id} className="text-center pt-2 space-y-1 border-t border-dashed border-neutral-400">
                            <span className="text-[9px] font-bold text-neutral-800 block">{qr.label || 'Kode QR'}</span>
                            <img 
                              src={qrUrl} 
                              alt={qr.label || "QR Code"} 
                              className={`${sizeClass} mx-auto object-contain border border-neutral-300 rounded-lg p-1 bg-white shadow-2xs`}
                              referrerPolicy="no-referrer"
                            />
                          </div>
                        );
                      })
                    }

                    {/* Dotted Divider */}
                    <div className="border-b border-dashed border-neutral-400 my-2"></div>

                    {/* Transaction Metadata */}
                    <div className="text-[9.5px] space-y-0.5 text-neutral-800">
                      <div className="flex justify-between">
                        <span>No. Transaksi:</span>
                        <span className="font-bold">#POS-{workingDate.replace(/-/g, '')}-001</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Tanggal:</span>
                        <span>{workingDate} {workingDateParts.timeShortStr} {workingTimezoneAbbrev}</span>
                      </div>
                      {activeReceipt.showCashierName !== false && (
                        <div className="flex justify-between">
                          <span>Kasir:</span>
                          <span className="font-semibold">Kasir Utama</span>
                        </div>
                      )}
                    </div>

                    {/* Dotted Divider */}
                    <div className="border-b border-dashed border-neutral-400 my-2"></div>

                    {/* Item Rows */}
                    <div className="space-y-1.5 text-[10px]">
                      <div className="flex justify-between font-bold">
                        <span>1x Es Kopi Susu Aren</span>
                        <span>Rp 22.000</span>
                      </div>
                      <div className="text-[9px] text-neutral-500 pl-2 font-medium">- Less Sugar, Normal Ice</div>

                      <div className="flex justify-between font-bold">
                        <span>1x Croissant Butter</span>
                        <span>Rp 28.000</span>
                      </div>
                    </div>

                    {/* Dotted Divider */}
                    <div className="border-b border-dashed border-neutral-400 my-2"></div>

                    {/* Total Calculations */}
                    <div className="space-y-1 text-[10px]">
                      <div className="flex justify-between text-neutral-700">
                        <span>Subtotal:</span>
                        <span>Rp 50.000</span>
                      </div>
                      {activeReceipt.showTaxInfo !== false && activeReceipt.taxInfo && (
                        <div className="flex justify-between text-neutral-700 text-[9px]">
                          <span>{activeReceipt.taxInfo}:</span>
                          <span>Rp 5.000</span>
                        </div>
                      )}
                      <div className="flex justify-between font-extrabold text-xs text-black pt-1 border-t border-neutral-400">
                        <span>TOTAL:</span>
                        <span>Rp {(activeReceipt.showTaxInfo !== false && activeReceipt.taxInfo) ? '55.000' : '50.000'}</span>
                      </div>
                      <div className="flex justify-between text-[9px] text-neutral-700 pt-0.5">
                        <span>Metode Bayar:</span>
                        <span>CASH (Tunai)</span>
                      </div>
                    </div>

                    {/* BOTTOM POSITIONED ACTIVE QR CODES */}
                    {effectiveQRCodes
                      .filter(q => q.enabled && (q.position === 'bottom' || !q.position) && q.urlOrImage)
                      .map((qr) => {
                        const qrUrl = getQRCodeImageUrl(qr);
                        if (!qrUrl) return null;
                        const sizeClass = qr.size === 'small' ? 'w-16 h-16' : qr.size === 'large' ? 'w-32 h-32' : 'w-24 h-24';
                        return (
                          <div key={qr.id} className="text-center pt-2 space-y-1 border-t border-dashed border-neutral-400">
                            <span className="text-[9px] font-bold text-neutral-800 block">{qr.label || 'Kode QR'}</span>
                            <img 
                              src={qrUrl} 
                              alt={qr.label || "QR Code"} 
                              className={`${sizeClass} mx-auto object-contain border border-neutral-300 rounded-lg p-1 bg-white shadow-2xs`}
                              referrerPolicy="no-referrer"
                            />
                          </div>
                        );
                      })
                    }

                    {/* Dotted Divider */}
                    <div className="border-b border-dashed border-neutral-400 my-2"></div>

                    {/* Footer Message */}
                    <div className="text-center space-y-1 text-[9.5px]">
                      <div className="text-neutral-800 font-medium whitespace-pre-line leading-relaxed">
                        {activeReceipt.footer || 'Terima kasih atas kunjungan Anda!\nSemoga hari Anda menyenangkan.'}
                      </div>
                      
                      {activeReceipt.showCustomerCopy !== false && (
                        <div className="text-[8.5px] italic text-neutral-500 pt-1">
                          --- Lembar Bukti Pembayaran Pelanggan ---
                        </div>
                      )}

                      <div className="text-[8px] text-neutral-400 uppercase tracking-widest pt-2">
                        *** POS CLOUD SYSTEM ***
                      </div>
                    </div>
                  </div>
                </div>

                <div className="text-[10px] text-gray-400 font-semibold text-center">
                  * Pratinjau menggambarkan hasil cetak pada printer termal {activeReceipt.paperWidth || '58mm'}.
                </div>
              </div>

            </div>

          </div>

          {/* STICKY SAVE BUTTON FOR RECEIPT SETTINGS */}
          <div className="sticky bottom-6 z-30 flex justify-end">
            <button
              type="button"
              onClick={() => showToast(`Pengaturan struk ${isBranchScope ? `khusus Cabang (${currentBranch?.name || 'Cabang'})` : 'Global'} berhasil disimpan!`)}
              className="px-6 py-3.5 bg-black hover:bg-neutral-900 text-white rounded-2xl shadow-xl font-bold text-xs transition flex items-center gap-2 border border-neutral-700 active:scale-95"
            >
              <Save className="w-4 h-4 text-emerald-400" />
              <span>Simpan Pengaturan Struk</span>
            </button>
          </div>

        </div>
      )}

      {/* ================= 3. QR ORDERING TAB ================= */}
      {activeSubTab === 'qr_ordering' && (
        <div className="space-y-6 animate-fadeIn relative">
          <QrSettingsPanel
            brands={brands}
            branches={branches}
            categories={categories}
            products={products}
            qrOrderingSettingsList={qrOrderingSettingsList}
            qrViewSettingsList={qrViewSettingsList}
            updateQrOrderingSettings={updateQrOrderingSettings}
            updateQrViewSettings={updateQrViewSettings}
            getQrOrderingSettingsForBranch={getQrOrderingSettingsForBranch}
            getQrViewSettingsForBranch={getQrViewSettingsForBranch}
          />

          <div className="sticky bottom-6 z-20 flex justify-end">
            <button
              type="button"
              onClick={() => showToast('Pengaturan QR Ordering & Menu Pelanggan berhasil disinkronkan!')}
              className="px-6 py-3.5 bg-black hover:bg-neutral-900 text-white rounded-2xl shadow-xl font-bold text-xs transition flex items-center gap-2 border border-neutral-700 active:scale-95"
            >
              <Save className="w-4 h-4 text-emerald-400" />
              <span>Simpan Konfigurasi QR</span>
            </button>
          </div>
        </div>
      )}

      {/* ================= 4. OPERATIONAL DATA RESET TAB ================= */}
      {activeSubTab === 'reset' && (
        <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
          
          <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-xs space-y-6">
            <div className="flex items-center gap-4 pb-6 border-b border-gray-100">
              <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center shrink-0 border border-rose-100 shadow-2xs">
                <RotateCcw className="w-7 h-7" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-extrabold text-black uppercase tracking-wider">Operational Data Reset Center</h2>
                  {selectedBrandId ? (
                    <span className="px-2.5 py-0.5 bg-amber-100 text-amber-900 text-[9px] font-bold uppercase rounded-md tracking-wider">
                      Merek: {brands.find(b => b.id === selectedBrandId)?.name || selectedBrandId}
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 bg-neutral-900 text-white text-[9px] font-bold uppercase rounded-md tracking-wider">
                      Konsol Global (Semua Brand)
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-400 font-semibold mt-1">
                  Pembersihan total riwayat operasional & transaksi tanpa mengubah konfigurasi master data bisnis.
                </p>
              </div>
            </div>

            {/* Alert Box */}
            <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4.5 space-y-2">
              <div className="flex items-center gap-2 text-amber-900 font-extrabold text-xs uppercase tracking-wider">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Peringatan Penting Sebelum Menyetel Ulang</span>
              </div>
              <p className="text-xs text-amber-900/90 font-medium leading-relaxed">
                Fitur ini dirancang khusus untuk mengosongkan seluruh catatan operasional agar bisnis Anda siap memasuki periode operasional atau pembukuan baru. Seluruh saldo persediaan stok bahan baku akan otomatis di-reset ke angka 0 (nol).
              </p>
            </div>

            {/* Comparison Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left Box: Deleted Data */}
              <div className="bg-rose-50/50 border border-rose-100 rounded-2xl p-5 space-y-3">
                <span className="text-xs font-extrabold text-rose-700 uppercase tracking-wider block flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping"></span>
                  Data Operasional Dihapus
                </span>
                <ul className="text-xs text-neutral-700 font-medium space-y-2 pl-0.5">
                  <li className="flex items-start gap-2">
                    <span className="text-rose-500 font-bold">•</span>
                    <span>Seluruh Transaksi POS & QR Order</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-rose-500 font-bold">•</span>
                    <span>Riwayat Pembelian & Transfer Stok</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-rose-500 font-bold">•</span>
                    <span>Log Pergerakan Stok & Produksi Prep</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-rose-500 font-bold">•</span>
                    <span>Saldo Stok Persediaan (Di-reset ke 0)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-rose-500 font-bold">•</span>
                    <span>Pencatatan Kas & Pengeluaran/Beban</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-rose-500 font-bold">•</span>
                    <span>Riwayat Absensi, Shift & Slip Gaji</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-rose-500 font-bold">•</span>
                    <span>Laporan Finansial & Analytics</span>
                  </li>
                </ul>
              </div>

              {/* Right Box: Master Data Saved */}
              <div className="bg-emerald-50/50 border border-emerald-100 rounded-2xl p-5 space-y-3">
                <span className="text-xs font-extrabold text-emerald-700 uppercase tracking-wider block flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  Master Data Tetap Utuh
                </span>
                <ul className="text-xs text-neutral-700 font-medium space-y-2 pl-0.5">
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Brand, Cabang Ritel & Gudang</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Akun User, Peran & Password Login</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Daftar Menu Produk & Kategori</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Formula Resep BOM & Recipe Prep</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Master Bahan Baku, Varian & Topping</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Pengaturan Struk, POS & QR Order</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Aturan Penggajian & Konfigurasi</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Action Button */}
            <div className="pt-4 border-t border-gray-100 flex justify-end">
              <button
                type="button"
                onClick={() => setShowResetConfirmModal(true)}
                className="px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl font-bold text-xs shadow-md transition flex items-center gap-2 active:scale-95"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Data Operasional Sekarang</span>
              </button>
            </div>
          </div>

        </div>
      )}

      {/* CONFIRMATION MODAL FOR RESET */}
      {showResetConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full border border-gray-100 shadow-2xl space-y-5 animate-scaleUp">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-rose-100 text-rose-600 rounded-2xl shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-black uppercase tracking-wider">Konfirmasi Reset Operational</h3>
                <p className="text-[10px] text-gray-400 font-semibold mt-0.5">Tindakan ini tidak dapat dibatalkan</p>
              </div>
            </div>

            <p className="text-xs text-neutral-600 leading-relaxed font-medium">
              Apakah Anda yakin ingin melakukan <strong>Operational Data Reset</strong>? Seluruh transaksi, pergerakan stok, slip gaji, dan laporan akan dikosongkan. Master data produk & akun user Anda tetap aman.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirmModal(false)}
                className="px-4 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl font-bold text-xs transition"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowResetConfirmModal(false);
                  resetOperationalData();
                  showToast('Operational Data Reset Berhasil! Semua riwayat transaksi dan operasional telah dikosongkan.');
                }}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs transition shadow-sm"
              >
                Ya, Reset Sekarang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OwnerSettingsView;

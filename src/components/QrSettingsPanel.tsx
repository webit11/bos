/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Brand, Branch, Category, CustomerOrderingSettings, CustomerViewSettings, Product } from '../types';
import { useStateContext } from '../context/StateContext';
import { 
  Check, Coffee, ToggleLeft, ToggleRight, Sparkles, Plus, Trash2, 
  Eye, Laptop, Palette, Clock, MessageSquare, Tag, Image, Link, HelpCircle,
  Volume2, VolumeX, Play, Music, Info, Upload
} from 'lucide-react';
import { playSingleSound } from '../lib/audio';
import { optimizeAndCompressImage } from '../lib/imageOptimizer';

interface QrSettingsPanelProps {
  brands: Brand[];
  branches: Branch[];
  categories: Category[];
  products: Product[];
  qrOrderingSettingsList: CustomerOrderingSettings[];
  qrViewSettingsList: CustomerViewSettings[];
  updateQrOrderingSettings: (brandId: string, branchId: string, settings: Partial<CustomerOrderingSettings>) => void;
  updateQrViewSettings: (brandId: string, branchId: string, settings: Partial<CustomerViewSettings>) => void;
  getQrOrderingSettingsForBranch: (brandId: string, branchId: string) => CustomerOrderingSettings;
  getQrViewSettingsForBranch: (brandId: string, branchId: string) => CustomerViewSettings;
}

const THEME_PRESETS = [
  { name: 'Smaragd', hex: '#10b981', hover: 'hover:bg-[#10b981]/10' },
  { name: 'Kopi Classic', hex: '#78350f', hover: 'hover:bg-[#78350f]/10' },
  { name: 'Boba Berry', hex: '#db2777', hover: 'hover:bg-[#db2777]/10' },
  { name: 'Ocean Sky', hex: '#0ea5e9', hover: 'hover:bg-[#0ea5e9]/10' },
  { name: 'Lava Charcoal', hex: '#1f2937', hover: 'hover:bg-[#1f2937]/10' }
];

interface ImageUploaderProps {
  label: string;
  icon: React.ReactNode;
  value: string;
  onChange: (base64OrUrl: string) => void;
  placeholder?: string;
}

function ImageUploader({ label, icon, value, onChange, placeholder }: ImageUploaderProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleFile = (file: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Hanya file gambar yang diperbolehkan.');
      return;
    }
    optimizeAndCompressImage(file, 'branding')
      .then(onChange)
      .catch((err) => {
        console.error("Gagal mengompresi gambar:", err);
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            onChange(reader.result);
          }
        };
        reader.readAsDataURL(file);
      });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="space-y-2">
      <label className="text-[10px] text-neutral-500 font-extrabold uppercase tracking-wider flex items-center gap-1.5">
        {icon}
        <span>{label}</span>
      </label>

      {value ? (
        <div className="relative rounded-xl border border-neutral-200 overflow-hidden bg-neutral-50 h-28 group transition">
          <img src={value} alt={label} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2 z-10">
            <label className="px-3 py-1.5 bg-white text-black text-[10px] font-bold rounded-lg cursor-pointer hover:bg-neutral-100 transition">
              Ganti Gambar
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e => e.target.files && e.target.files[0] && handleFile(e.target.files[0])}
              />
            </label>
            <button
              type="button"
              onClick={() => onChange('')}
              className="px-3 py-1.5 bg-red-600 text-white text-[10px] font-bold rounded-lg hover:bg-red-700 transition"
            >
              Hapus
            </button>
          </div>
        </div>
      ) : (
        <div
          onDragOver={e => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          className={`h-28 rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-4 text-center cursor-pointer transition ${
            isDragOver 
              ? 'border-neutral-800 bg-neutral-50' 
              : 'border-neutral-200 hover:border-neutral-400 hover:bg-neutral-50/50'
          }`}
        >
          <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer">
            <Plus className="w-5 h-5 text-neutral-400 mb-1" />
            <span className="text-[11px] font-bold text-neutral-700">Pilih / Seret Gambar</span>
            <span className="text-[9px] text-gray-400 mt-0.5">PNG, JPG s.d. 5MB</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={e => e.target.files && e.target.files[0] && handleFile(e.target.files[0])}
            />
          </label>
        </div>
      )}
      
      <div className="flex gap-1.5">
        <input
          type="text"
          value={value && !value.startsWith('data:') ? value : ''}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder || "Atau masukkan URL gambar..."}
          className="w-full px-3 py-1.5 bg-neutral-50 border border-neutral-200 rounded-lg text-[10px] font-semibold focus:outline-none focus:bg-white"
        />
      </div>
    </div>
  );
}

export default function QrSettingsPanel({
  brands,
  branches,
  categories,
  products,
  updateQrOrderingSettings,
  updateQrViewSettings,
  getQrOrderingSettingsForBranch,
  getQrViewSettingsForBranch
}: QrSettingsPanelProps) {
  const { selectedBrandId: workspaceBrandId } = useStateContext();
  // Target Selection States
  const [selectedBrandId, setSelectedBrandId] = useState<string>(workspaceBrandId || brands[0]?.id || '');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('all');

  // Synchronize with parent active workspace brand
  useEffect(() => {
    if (workspaceBrandId) {
      setSelectedBrandId(workspaceBrandId);
    }
  }, [workspaceBrandId]);

  // Filter branches for selected brand
  const filteredBranches = useMemo(() => {
    return branches.filter(b => b.brandId === selectedBrandId);
  }, [branches, selectedBrandId]);

  // Reset branch to 'all' if selected brand changes
  useEffect(() => {
    setSelectedBranchId('all');
  }, [selectedBrandId]);

  // Load settings for the target
  const activeOrderingSettings = useMemo(() => {
    return getQrOrderingSettingsForBranch(selectedBrandId, selectedBranchId);
  }, [getQrOrderingSettingsForBranch, selectedBrandId, selectedBranchId]);

  const activeViewSettings = useMemo(() => {
    return getQrViewSettingsForBranch(selectedBrandId, selectedBranchId);
  }, [getQrViewSettingsForBranch, selectedBrandId, selectedBranchId]);

  // Local Form States
  const [enableTableNumbers, setEnableTableNumbers] = useState(true);
  const [coverImage, setCoverImage] = useState('');
  const [logo, setLogo] = useState('');
  const [welcomeMessage, setWelcomeMessage] = useState('');
  const [themeColor, setThemeColor] = useState('#10b981');
  const [estimatedPrepTime, setEstimatedPrepTime] = useState('');
  const [featuredCategories, setFeaturedCategories] = useState<string[]>([]);
  const [promotionalBanners, setPromotionalBanners] = useState<string[]>([]);
  
  // Customer Menu Display settings
  const [recommendationMode, setRecommendationMode] = useState<'auto' | 'manual'>('auto');
  const [recommendedProductIds, setRecommendedProductIds] = useState<string[]>([]);
  
  // Sound Notification settings
  const [enableSound, setEnableSound] = useState(true);
  const [selectedSound, setSelectedSound] = useState<'bell' | 'chime' | 'ding' | 'digital'>('bell');
  const [customSoundAudio, setCustomSoundAudio] = useState('');
  const [repeatCount, setRepeatCount] = useState<'1x' | '2x' | '3x' | 'until_opened'>('1x');
  
  // Interactive banner input
  const [newPromoInput, setNewPromoInput] = useState('');
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  // Sync form states when selection or underlying settings change
  useEffect(() => {
    if (activeOrderingSettings) {
      setEnableTableNumbers(activeOrderingSettings.enableTableNumbers);
      setEnableSound(activeOrderingSettings.enableSound !== false);
      setSelectedSound(activeOrderingSettings.selectedSound || 'bell');
      setCustomSoundAudio(activeOrderingSettings.customSoundAudio || '');
      setRepeatCount(activeOrderingSettings.repeatCount || '1x');
    }
    if (activeViewSettings) {
      setCoverImage(activeViewSettings.coverImage || '');
      setLogo(activeViewSettings.logo || '');
      setWelcomeMessage(activeViewSettings.welcomeMessage || '');
      setThemeColor(activeViewSettings.themeColor || '#10b981');
      setEstimatedPrepTime(activeViewSettings.estimatedPrepTime || '5-10 menit');
      setFeaturedCategories(activeViewSettings.featuredCategories || []);
      setPromotionalBanners(activeViewSettings.promotionalBanners || []);
      setRecommendationMode(activeViewSettings.recommendationMode || 'auto');
      setRecommendedProductIds(activeViewSettings.recommendedProductIds || []);
    }
  }, [activeOrderingSettings, activeViewSettings, selectedBrandId, selectedBranchId]);

  // Save changes
  const handleSave = () => {
    updateQrOrderingSettings(selectedBrandId, selectedBranchId, {
      enableTableNumbers,
      enableSound,
      selectedSound,
      customSoundAudio,
      repeatCount
    });

    updateQrViewSettings(selectedBrandId, selectedBranchId, {
      coverImage,
      logo,
      banner: coverImage, // align banner url
      welcomeMessage,
      themeColor,
      estimatedPrepTime,
      featuredCategories,
      promotionalBanners,
      recommendationMode,
      recommendedProductIds
    });

    setSaveStatus('Konfigurasi QR & View berhasil disimpan!');
    setTimeout(() => setSaveStatus(null), 3000);
  };

  // Toggle Category as Featured
  const toggleFeaturedCategory = (catName: string) => {
    setFeaturedCategories(prev => {
      if (prev.includes(catName)) {
        return prev.filter(c => c !== catName);
      } else {
        return [...prev, catName];
      }
    });
  };

  // Add Promo Banner
  const handleAddPromo = () => {
    if (!newPromoInput.trim()) return;
    setPromotionalBanners(prev => [...prev, newPromoInput.trim()]);
    setNewPromoInput('');
  };

  // Remove Promo Banner
  const handleRemovePromo = (index: number) => {
    setPromotionalBanners(prev => prev.filter((_, idx) => idx !== index));
  };

  // Filter categories for the current brand
  const brandCategories = useMemo(() => {
    return categories.filter(c => c.brandId === selectedBrandId);
  }, [categories, selectedBrandId]);

  return (
    <div id="qr_settings_panel" className="space-y-6">
      
      {/* Target Brand & Branch Selection Header */}
      <div className="bg-neutral-50 rounded-[20px] p-5 border border-neutral-100 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-black uppercase tracking-wider">Pilih Area Target Kustomisasi QR</h3>
          <p className="text-[11px] text-gray-400">Pilih Brand dan Cabang spesifik untuk disesuaikan. Pengaturan cabang 'Semua Cabang' berfungsi sebagai fallback.</p>
        </div>

        <div className="flex items-center gap-3">
          {/* Brand Selector */}
          {!workspaceBrandId && (
            <div className="space-y-1">
              <label className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block">Brand</label>
              <select
                value={selectedBrandId}
                onChange={e => setSelectedBrandId(e.target.value)}
                className="px-3.5 py-2 bg-white border border-neutral-200 rounded-xl text-xs font-semibold focus:outline-none"
              >
                {brands.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Branch Selector */}
          <div className="space-y-1">
            <label className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block">Cabang</label>
            <select
              value={selectedBranchId}
              onChange={e => setSelectedBranchId(e.target.value)}
              className="px-3.5 py-2 bg-white border border-neutral-200 rounded-xl text-xs font-semibold focus:outline-none"
            >
              <option value="all">Semua Cabang (Standar Brand)</option>
              {filteredBranches.map(br => (
                <option key={br.id} value={br.id}>{br.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Form Fields Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Side: Customizer Inputs (8 Columns) */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Section 1: Customer Ordering Settings */}
          <div className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-3xs space-y-5">
            <div className="flex items-center gap-2">
              <Laptop className="w-4 h-4 text-neutral-800" />
              <h4 className="text-xs font-extrabold text-neutral-800 uppercase tracking-widest">Sistem Alur QR Ordering</h4>
            </div>

            <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100 flex items-center justify-between">
              <div className="space-y-0.5 max-w-md">
                <span className="text-xs font-extrabold text-black block">Wajibkan Input Nomor Meja</span>
                <span className="text-[10px] text-gray-400 font-semibold block">
                  Jika aktif, pelanggan wajib mengisi atau memindai nomor meja sebelum check-out. Jika dinonaktifkan, pesanan diproses langsung sebagai layanan ambil sendiri (pickup/counter service).
                </span>
              </div>
              <button
                type="button"
                onClick={() => setEnableTableNumbers(!enableTableNumbers)}
                className="text-neutral-700 hover:text-black transition"
              >
                {enableTableNumbers ? (
                  <ToggleRight className="w-12 h-12 text-black" />
                ) : (
                  <ToggleLeft className="w-12 h-12 text-neutral-300" />
                )}
              </button>
            </div>

            {/* Divider */}
            <div className="border-t border-neutral-100 my-4" />

            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-neutral-800" />
                <h5 className="text-xs font-bold text-neutral-800 uppercase tracking-wider">Suara Notifikasi QR Order</h5>
              </div>

              {/* Sound Enabled Switch */}
              <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100 flex items-center justify-between">
                <div className="space-y-0.5 max-w-md">
                  <span className="text-xs font-extrabold text-black block">Aktifkan Suara Notifikasi</span>
                  <span className="text-[10px] text-gray-400 font-semibold block">
                    Mainkan suara peringatan saat ada pesanan QR baru masuk di Cashier, serta perubahan status pesanan di layar pelacakan pelanggan.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setEnableSound(!enableSound)}
                  className="text-neutral-700 hover:text-black transition"
                >
                  {enableSound ? (
                    <ToggleRight className="w-12 h-12 text-black" />
                  ) : (
                    <ToggleLeft className="w-12 h-12 text-neutral-300" />
                  )}
                </button>
              </div>

              {enableSound && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fadeIn">
                  {/* Built-in Sound Selection */}
                  <div className="space-y-2">
                    <label className="text-[10px] text-neutral-500 font-extrabold uppercase tracking-wider block">Pilih Suara Notifikasi</label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['bell', 'chime', 'ding', 'digital'] as const).map(soundKey => (
                        <div 
                          key={soundKey}
                          className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                            selectedSound === soundKey && !customSoundAudio
                              ? 'border-black bg-black text-white' 
                              : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400'
                          }`}
                          onClick={() => {
                            setSelectedSound(soundKey);
                            setCustomSoundAudio(''); // Clear custom sound to use built-in
                            playSingleSound(soundKey);
                          }}
                        >
                          <span className="capitalize">{soundKey}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              playSingleSound(soundKey);
                            }}
                            className={`p-1 rounded-md transition ${selectedSound === soundKey && !customSoundAudio ? 'text-white hover:bg-neutral-800' : 'text-neutral-400 hover:bg-neutral-100'}`}
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Sound Repetition Option */}
                  <div className="space-y-2">
                    <label className="text-[10px] text-neutral-500 font-extrabold uppercase tracking-wider block">Pengulangan Suara (Repeat)</label>
                    <select
                      value={repeatCount}
                      onChange={(e) => setRepeatCount(e.target.value as any)}
                      className="w-full text-xs font-bold text-black border border-neutral-200 rounded-xl px-3 py-2.5 bg-white focus:outline-none focus:border-black"
                    >
                      <option value="1x">Mainkan 1x (Sekali)</option>
                      <option value="2x">Mainkan 2x (Dua Kali)</option>
                      <option value="3x">Mainkan 3x (Tiga Kali)</option>
                      <option value="until_opened">Sampai Dibuka (Terus Menerus)</option>
                    </select>
                    <span className="text-[9px] text-gray-400 font-semibold block leading-normal">
                      Mengatur frekuensi bunyi notifikasi agar tidak terlewatkan oleh kasir atau pelanggan.
                    </span>
                  </div>

                  {/* Custom Sound File Upload */}
                  <div className="col-span-1 md:col-span-2 space-y-2">
                    <label className="text-[10px] text-neutral-500 font-extrabold uppercase tracking-wider block">Unggah Suara Notifikasi Kustom (.mp3/.wav)</label>
                    <div className="flex items-center gap-3">
                      <div className="relative flex-1">
                        <input
                          type="file"
                          accept="audio/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                const base64 = event.target?.result as string;
                                setCustomSoundAudio(base64);
                                playSingleSound(selectedSound, base64);
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                          className="hidden"
                          id="owner_custom_sound_file"
                        />
                        <label
                          htmlFor="owner_custom_sound_file"
                          className="flex items-center justify-center gap-2 p-3 bg-white border border-dashed border-neutral-300 hover:border-black rounded-2xl cursor-pointer text-xs font-bold text-neutral-700 transition"
                        >
                          <Upload className="w-4 h-4 text-neutral-500" />
                          {customSoundAudio ? 'Ganti File Suara Kustom' : 'Pilih File Audio Kustom...'}
                        </label>
                      </div>

                      {customSoundAudio && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => playSingleSound(selectedSound, customSoundAudio)}
                            className="p-3 bg-neutral-100 hover:bg-neutral-200 rounded-2xl text-black transition"
                            title="Putar Suara Kustom"
                          >
                            <Play className="w-4 h-4 fill-current" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setCustomSoundAudio('')}
                            className="p-3 bg-red-50 hover:bg-red-100 text-red-600 rounded-2xl transition"
                            title="Hapus Suara Kustom"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                    {customSoundAudio && (
                      <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                        <Check className="w-3 h-3" /> Suara kustom berhasil dimuat & siap digunakan.
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Customer View Settings */}
          <div className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-3xs space-y-6">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-neutral-800" />
              <h4 className="text-xs font-extrabold text-neutral-800 uppercase tracking-widest">Desain & Konten Menu QR Pelanggan</h4>
            </div>

            <div className="grid grid-cols-2 gap-4">
              
              {/* Cover Image */}
              <ImageUploader
                label="Gambar Cover Banner"
                icon={<Image className="w-3.5 h-3.5" />}
                value={coverImage}
                onChange={setCoverImage}
                placeholder="Pilih file atau masukkan URL gambar cover..."
              />

              {/* Brand Logo URL */}
              <ImageUploader
                label="Logo Brand"
                icon={<Link className="w-3.5 h-3.5" />}
                value={logo}
                onChange={setLogo}
                placeholder="Pilih file atau masukkan URL gambar logo..."
              />

              {/* Theme Color Customizer */}
              <div className="space-y-2 col-span-2">
                <label className="text-[10px] text-neutral-500 font-extrabold uppercase tracking-wider block">Warna Tema Utama Aplikasi</label>
                <span className="text-[10px] text-gray-400 block -mt-1">Pilih warna khusus melalui color picker atau gunakan saran preset kami di bawah.</span>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <div className="flex items-center gap-2 bg-neutral-50 p-1.5 rounded-xl border border-neutral-200">
                    <input
                      type="color"
                      value={themeColor}
                      onChange={e => setThemeColor(e.target.value)}
                      className="w-8 h-8 rounded-lg border border-neutral-200 p-0 cursor-pointer overflow-hidden"
                    />
                    <input
                      type="text"
                      value={themeColor}
                      onChange={e => {
                        const val = e.target.value;
                        if (val.startsWith('#') && val.length <= 7) {
                          setThemeColor(val);
                        }
                      }}
                      className="w-20 px-2 py-1 bg-white border border-neutral-200 rounded-md text-xs font-mono font-bold focus:outline-none"
                    />
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-2">
                    {THEME_PRESETS.map((p, idx) => {
                      const isActive = themeColor.toLowerCase() === p.hex.toLowerCase();
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setThemeColor(p.hex)}
                          className={`px-3 py-1.5 text-[10px] font-bold rounded-full border transition flex items-center gap-1.5 ${p.hover} ${
                            isActive ? 'ring-2 ring-neutral-800 ring-offset-2' : ''
                          }`}
                          style={{ color: p.hex, borderColor: p.hex }}
                        >
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.hex }} />
                          <span>{p.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Welcome Message */}
              <div className="space-y-1.5 col-span-2">
                <label className="text-[10px] text-neutral-500 font-extrabold uppercase tracking-wider flex items-center gap-1">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Pesan Selamat Datang Pelanggan</span>
                </label>
                <textarea
                  value={welcomeMessage}
                  onChange={e => setWelcomeMessage(e.target.value)}
                  placeholder="Selamat Datang di Toko Kami! Seduhan kopi susu terbaik untuk harimu yang ceria..."
                  rows={3}
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-semibold focus:outline-none focus:bg-white resize-none"
                />
              </div>

              {/* Estimated Prep Time */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-neutral-500 font-extrabold uppercase tracking-wider flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Estimasi Waktu Tunggu Pesanan</span>
                </label>
                <input
                  type="text"
                  value={estimatedPrepTime}
                  onChange={e => setEstimatedPrepTime(e.target.value)}
                  placeholder="Contoh: 5-10 menit, atau 10-15 mnt"
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-semibold focus:outline-none focus:bg-white"
                />
              </div>

              {/* Featured Categories Checklist */}
              <div className="space-y-2 col-span-2">
                <label className="text-[10px] text-neutral-500 font-extrabold uppercase tracking-wider flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5" />
                  <span>Featured Categories (Kategori Unggulan)</span>
                </label>
                <p className="text-[10px] text-gray-400 mb-2">Tandai kategori menu yang ingin ditonjolkan dengan ikon lencana bintang di portal pemesanan.</p>
                
                <div className="flex flex-wrap gap-2">
                  {brandCategories.map(cat => {
                    const isFeatured = featuredCategories.includes(cat.name);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => toggleFeaturedCategory(cat.name)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border ${
                          isFeatured
                            ? 'bg-amber-50 text-amber-700 border-amber-300 shadow-3xs'
                            : 'bg-white text-neutral-500 border-neutral-200 hover:bg-neutral-50'
                        }`}
                      >
                        {isFeatured ? (
                          <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        ) : (
                          <Tag className="w-3.5 h-3.5 text-neutral-400" />
                        )}
                        <span>{cat.name}</span>
                      </button>
                    );
                  })}
                  {brandCategories.length === 0 && (
                    <span className="text-xs text-neutral-400 italic">Belum ada kategori menu yang didaftarkan untuk brand ini.</span>
                  )}
                </div>
              </div>

              {/* Interactive Promotional Banners list */}
              <div className="space-y-2 col-span-2 pt-2 border-t border-neutral-100">
                <label className="text-[10px] text-neutral-500 font-extrabold uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Promotional Banners (Slogan Promo Berjalan)</span>
                </label>
                
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newPromoInput}
                    onChange={e => setNewPromoInput(e.target.value)}
                    placeholder="Contoh: Diskon 15% khusus hari Senin!"
                    className="flex-1 px-3.5 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-semibold focus:outline-none focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddPromo}
                    className="px-4 py-2 bg-black text-white text-xs font-bold rounded-xl hover:bg-neutral-900 transition flex items-center gap-1"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah</span>
                  </button>
                </div>

                {/* Promo list */}
                <div className="space-y-1.5 mt-3">
                  {promotionalBanners.map((promo, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-neutral-50 p-3 rounded-xl border border-neutral-100/80">
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-amber-500 rounded-full shrink-0" />
                        <span className="text-xs font-bold text-neutral-700">{promo}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemovePromo(idx)}
                        className="text-red-500 hover:text-red-700 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  {promotionalBanners.length === 0 && (
                    <span className="text-[10px] text-neutral-400 italic block pt-1">Belum ada banner promosi aktif berjalan.</span>
                  )}
                </div>
              </div>

              {/* Customer Menu Display Settings */}
              <div className="space-y-3 col-span-2 pt-4 border-t border-neutral-100">
                <label className="text-[10px] text-neutral-500 font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                  <Coffee className="w-3.5 h-3.5" />
                  <span>Pengaturan Tampilan Menu Rekomendasi (Best Sellers)</span>
                </label>
                <p className="text-[10px] text-gray-400 -mt-1">
                  Pilih bagaimana menu yang muncul di bagian "Paling Populer (Best Sellers)" diurutkan atau ditentukan pada halaman pelanggan.
                </p>

                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer bg-neutral-50 p-3 rounded-xl border border-neutral-200 hover:bg-neutral-100 transition flex-1">
                    <input
                      type="radio"
                      name="recommendationMode"
                      value="auto"
                      checked={recommendationMode === 'auto'}
                      onChange={() => setRecommendationMode('auto')}
                      className="accent-black"
                    />
                    <div>
                      <span className="text-xs font-bold text-neutral-800 block">Otomatis Terlaris (Best Sellers)</span>
                      <span className="text-[10px] text-neutral-500 block">Mengurutkan secara cerdas berdasarkan total kuantitas penjualan real-time.</span>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer bg-neutral-50 p-3 rounded-xl border border-neutral-200 hover:bg-neutral-100 transition flex-1">
                    <input
                      type="radio"
                      name="recommendationMode"
                      value="manual"
                      checked={recommendationMode === 'manual'}
                      onChange={() => setRecommendationMode('manual')}
                      className="accent-black"
                    />
                    <div>
                      <span className="text-xs font-bold text-neutral-800 block">Manual Pilihan Owner</span>
                      <span className="text-[10px] text-neutral-500 block">Pilih produk secara bebas yang ingin ditonjolkan sebagai menu unggulan.</span>
                    </div>
                  </label>
                </div>

                {recommendationMode === 'manual' && (
                  <div className="bg-neutral-50 p-4 rounded-xl border border-neutral-200 space-y-2 mt-3">
                    <span className="text-[10px] font-extrabold text-neutral-500 uppercase tracking-wider block">Pilih Produk Unggulan Anda (Maksimal 3 disarankan)</span>
                    <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1 no-scrollbar">
                      {products.filter(p => p.brandId === selectedBrandId).map(p => {
                        const isSelected = recommendedProductIds.includes(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setRecommendedProductIds(prev => {
                                if (prev.includes(p.id)) {
                                  return prev.filter(id => id !== p.id);
                                } else {
                                  return [...prev, p.id];
                                }
                              });
                            }}
                            className={`p-2.5 rounded-xl text-left text-xs font-bold transition flex items-center justify-between border ${
                              isSelected
                                ? 'bg-black text-white border-black'
                                : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
                            }`}
                          >
                            <span className="truncate">{p.name}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-white shrink-0 ml-1.5" />}
                          </button>
                        );
                      })}
                      {products.filter(p => p.brandId === selectedBrandId).length === 0 && (
                        <span className="text-xs text-neutral-400 col-span-2 italic text-center py-2">Belum ada produk yang terdaftar untuk brand ini.</span>
                      )}
                    </div>
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* Action Save Bar */}
          <div className="flex items-center justify-between bg-neutral-50 rounded-[20px] p-4.5 border border-neutral-100">
            <span className="text-[11px] text-gray-400 font-semibold italic">
              {saveStatus ? (
                <span className="text-green-600 font-extrabold flex items-center gap-1">
                  <Check className="w-4 h-4 shrink-0" />
                  {saveStatus}
                </span>
              ) : (
                '*Simpan konfigurasi untuk mengaktifkan perubahan ke menu QR pelanggan secara real-time.'
              )}
            </span>
            <button
              type="button"
              onClick={handleSave}
              className="px-6 py-3 bg-black text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-md hover:bg-neutral-900 transition"
            >
              Simpan Konfigurasi QR
            </button>
          </div>

        </div>

        {/* Right Side: Smartphone Mockup Live Preview (4 Columns) */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-neutral-400 uppercase tracking-wider px-1">
              <span>Live Mockup Preview</span>
              <Laptop className="w-4 h-4 text-neutral-400" />
            </div>

            {/* Smartphone frame container */}
            <div className="relative mx-auto w-full max-w-[290px] h-[580px] bg-neutral-950 rounded-[40px] shadow-2xl border-[10px] border-neutral-900 overflow-hidden flex flex-col">
              
              {/* Speaker / Camera Notch Mock */}
              <div className="absolute top-2 left-1/2 -translate-x-1/2 w-32 h-4.5 bg-neutral-900 rounded-b-2xl z-50 flex justify-center items-center">
                <span className="w-12 h-1 bg-neutral-800 rounded-full" />
                <span className="w-2.5 h-2.5 bg-neutral-800 rounded-full ml-3" />
              </div>

              {/* Screen Content Scrollable Wrapper */}
              <div className="flex-1 bg-neutral-50 overflow-y-auto no-scrollbar pt-6 text-neutral-800 relative select-none">
                
                {/* Simulated URL Bar */}
                <div className="bg-white/90 backdrop-blur-md px-3 py-1.5 border-b border-neutral-100/60 sticky top-0 z-40 text-center flex items-center justify-center">
                  <span className="text-[8px] font-black tracking-wide text-neutral-400 font-mono select-all truncate max-w-[180px]">
                    https://bos-qr.com/{selectedBrandId}/{selectedBranchId}
                  </span>
                </div>

                {/* Cover Banner Mock */}
                <div className="relative h-28 bg-neutral-900 text-white overflow-hidden flex flex-col justify-end p-3">
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent z-10" />
                  <img
                    src={coverImage || "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=300"}
                    alt="Mock Cover"
                    className="absolute inset-0 w-full h-full object-cover opacity-60"
                  />
                  
                  {/* Overlaid Info */}
                  <div className="relative z-20 space-y-0.5">
                    <span 
                      style={{ backgroundColor: themeColor }}
                      className="text-[6px] font-black uppercase text-white px-1.5 py-0.5 rounded-full inline-block"
                    >
                      Mobile QR Order
                    </span>
                    <div className="flex items-center gap-1.5 pt-0.5">
                      {logo && (
                        <img src={logo} className="w-6 h-6 rounded-md object-cover bg-white" alt="logo" />
                      )}
                      <h5 className="text-xs font-black truncate">{brands.find(b => b.id === selectedBrandId)?.name || 'Brand Name'}</h5>
                    </div>
                  </div>
                </div>

                {/* Queue time bar */}
                <div className="bg-white px-3 py-2 border-b border-neutral-100 flex justify-between items-center text-[8px] font-bold text-neutral-500">
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full animate-ping" style={{ backgroundColor: themeColor }} />
                    Pemesanan Aktif
                  </span>
                  <span>Antrean: {estimatedPrepTime || '~10 mnt'}</span>
                </div>

                {/* Welcome Message Mock */}
                {welcomeMessage && (
                  <div className="bg-white p-3 border-b border-neutral-100 text-[9px] text-neutral-400 font-medium italic leading-normal text-center">
                    "{welcomeMessage}"
                  </div>
                )}

                {/* Promotional banner slider */}
                {promotionalBanners.length > 0 && (
                  <div className="bg-amber-50 border-b border-amber-100 p-2 flex gap-2 overflow-x-auto no-scrollbar">
                    {promotionalBanners.map((p, idx) => (
                      <div key={idx} className="shrink-0 bg-white border border-amber-200 px-2 py-0.5 rounded-md text-[7px] font-bold text-amber-900 flex items-center gap-1">
                        <Sparkles className="w-2 h-2 text-amber-500 fill-amber-500 shrink-0" />
                        <span>{p}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Category Carousel Mock */}
                <div className="p-2.5 space-y-2 bg-white border-b border-neutral-50">
                  <div className="flex gap-1 overflow-x-auto no-scrollbar">
                    <span 
                      style={{ backgroundColor: themeColor }}
                      className="px-2.5 py-1 text-[7px] font-black rounded-full text-white shrink-0"
                    >
                      Semua Menu
                    </span>
                    {brandCategories.slice(0, 3).map(cat => {
                      const isFeatured = featuredCategories.includes(cat.name);
                      return (
                        <span key={cat.id} className="px-2.5 py-1 text-[7px] font-bold bg-neutral-50 border border-neutral-100 text-neutral-500 rounded-full shrink-0 flex items-center gap-0.5">
                          {isFeatured && <Sparkles className="w-2 h-2 text-amber-500 fill-amber-500 shrink-0" />}
                          <span>{cat.name}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Mock product grid */}
                <div className="p-2.5 space-y-2">
                  <span className="text-[7px] font-black text-neutral-400 uppercase tracking-widest block">Daftar Menu</span>
                  <div className="grid grid-cols-2 gap-2">
                    {[1, 2].map(idx => (
                      <div key={idx} className="bg-white rounded-xl p-2 border border-neutral-100 shadow-3xs text-[8px] space-y-1">
                        <div className="h-14 rounded-lg bg-neutral-100" />
                        <span className="font-bold text-black block truncate">Contoh Minuman #{idx}</span>
                        <div className="flex justify-between items-center pt-1">
                          <span className="font-extrabold">Rp 15.000</span>
                          <span 
                            style={{ backgroundColor: themeColor }}
                            className="w-4 h-4 rounded-full text-white flex items-center justify-center font-bold text-[8px] cursor-pointer"
                          >
                            +
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom cart preview block */}
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[90%] bg-white rounded-xl border border-neutral-100 shadow-lg p-2.5 flex justify-between items-center text-[8px] z-50">
                  <span className="font-bold text-neutral-500">1 Item dalam Keranjang</span>
                  <span 
                    style={{ backgroundColor: themeColor }}
                    className="px-2.5 py-1 text-[7px] font-black text-white rounded-lg flex items-center gap-1"
                  >
                    <span>Lanjut</span>
                    <span>→</span>
                  </span>
                </div>

              </div>
            </div>
            
            <p className="text-[9px] text-gray-400 text-center font-medium leading-relaxed px-4">
              Tampilan smartphone di atas mensimulasikan persis visual aslinya berdasarkan tema, logo, banner, dan menu yang dikonfigurasi.
            </p>
          </div>
        </div>

      </div>

    </div>
  );
}

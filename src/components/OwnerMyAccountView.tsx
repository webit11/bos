import React, { useState } from 'react';
import { 
  User as UserIcon, Shield, CreditCard, FileText, Info, Camera, KeyRound, 
  LogOut, CheckCircle2, ArrowUpRight, Download, Sparkles, Phone, Mail, 
  AlertTriangle, Lock, Eye, EyeOff, ExternalLink, ShieldCheck, HelpCircle, 
  Clock, Building2, Check, RefreshCw, X, ChevronRight, Laptop, Smartphone
} from 'lucide-react';
import { useStateContext } from '../context/StateContext';
import { generateA4PdfReport } from '../lib/a4PdfReportGenerator';
import CustomerSupportCenterModal from './CustomerSupportCenterModal';

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80'
];

interface BillingRecord {
  id: string;
  invoiceNo: string;
  date: string;
  period: string;
  amount: number;
  status: 'paid' | 'pending' | 'failed';
  paymentMethod: string;
}

export default function OwnerMyAccountView() {
  const { currentUser, updateUser, logout, workingDate, brands, selectedBrandId } = useStateContext();

  // Profile Form State
  const [name, setName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [avatar, setAvatar] = useState(currentUser?.avatar || PRESET_AVATARS[0]);
  const [isCustomAvatarModalOpen, setIsCustomAvatarModalOpen] = useState(false);
  const [customAvatarUrl, setCustomAvatarUrl] = useState('');
  const [profileSaveSuccess, setProfileSaveSuccess] = useState(false);

  // Security Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [isLogoutAllModalOpen, setIsLogoutAllModalOpen] = useState(false);

  // Subscription State
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<'starter' | 'pro' | 'enterprise'>('pro');

  // Billing History Data
  const [billingHistory] = useState<BillingRecord[]>([
    {
      id: 'inv-2026-088',
      invoiceNo: 'INV/BOS/2026/07/088',
      date: '2026-07-01',
      period: '01 Jul 2026 - 30 Jun 2027',
      amount: 3588000,
      status: 'paid',
      paymentMethod: 'QRIS BCA (Auto-Renew)'
    },
    {
      id: 'inv-2025-042',
      invoiceNo: 'INV/BOS/2025/07/042',
      date: '2025-07-01',
      period: '01 Jul 2025 - 30 Jun 2026',
      amount: 3588000,
      status: 'paid',
      paymentMethod: 'Transfer Mandiri VA'
    },
    {
      id: 'inv-2024-011',
      invoiceNo: 'INV/BOS/2024/07/011',
      date: '2024-07-01',
      period: '01 Jul 2024 - 30 Jun 2025',
      amount: 1188000,
      status: 'paid',
      paymentMethod: 'Transfer Bank BCA'
    }
  ]);

  // Modal Policy & Support States
  const [activeLegalModal, setActiveLegalModal] = useState<'privacy' | 'terms' | null>(null);
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  if (!currentUser) return null;

  const currentBrandName = brands.find(b => b.id === selectedBrandId)?.name || 'BOS Enterprise UMKM';

  // Profile Save Handler
  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    updateUser(currentUser.id, {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      avatar
    });

    setProfileSaveSuccess(true);
    setTimeout(() => setProfileSaveSuccess(false), 3000);
  };

  // Profile Photo Upload Simulation Handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setAvatar(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Security Password Change Handler
  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess(false);

    if (currentUser.password && currentPassword !== currentUser.password) {
      setPasswordError('Password saat ini salah.');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('Password baru minimal 6 karakter.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('Konfirmasi password tidak cocok.');
      return;
    }

    updateUser(currentUser.id, { password: newPassword });
    setPasswordSuccess(true);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setTimeout(() => setPasswordSuccess(false), 4000);
  };

  // Download Latest Invoice PDF Handler
  const handleDownloadInvoice = async (record?: BillingRecord) => {
    const inv = record || billingHistory[0];
    setIsGeneratingPdf(true);

    try {
      const bodyHtml = `
        <div style="font-family: sans-serif; color: #1e293b;">
          <!-- Invoice Metadata Header -->
          <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #0f172a; padding-bottom: 16px; margin-bottom: 24px;">
            <div>
              <span style="font-size: 10px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; display: block;">Ditagihkan Kepada (Billed To):</span>
              <strong style="font-size: 14px; color: #0f172a; display: block; margin-top: 4px;">${name || 'Owner BOS'}</strong>
              <span style="font-size: 11px; color: #475569; display: block;">Perusahaan / Brand: ${currentBrandName}</span>
              <span style="font-size: 11px; color: #475569; display: block;">Email: ${email} • Telp: ${phone || '-'}</span>
            </div>
            <div style="text-align: right;">
              <span style="font-size: 10px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; display: block;">Nomor Faktur:</span>
              <strong style="font-size: 13px; color: #0f172a; font-family: monospace; display: block; margin-top: 4px;">${inv.invoiceNo}</strong>
              <span style="font-size: 11px; color: #475569; display: block;">Tanggal Transaksi: ${inv.date}</span>
              <span style="display: inline-block; background: #ecfdf5; color: #047857; font-size: 9px; font-weight: 800; padding: 2px 8px; border-radius: 4px; border: 1px solid #a7f3d0; margin-top: 4px; text-transform: uppercase;">
                Lunas (PAID)
              </span>
            </div>
          </div>

          <!-- Items Table -->
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 11px;">
            <thead>
              <tr style="background: #f8fafc; border-bottom: 1px solid #cbd5e1; text-align: left; text-transform: uppercase; font-size: 9px; color: #475569;">
                <th style="padding: 10px 12px;">Deskripsi Layanan Langganan</th>
                <th style="padding: 10px 12px;">Periode Cakupan</th>
                <th style="padding: 10px 12px; text-align: right;">Metode</th>
                <th style="padding: 10px 12px; text-align: right;">Total Harga</th>
              </tr>
            </thead>
            <tbody>
              <tr style="border-bottom: 1px solid #e2e8f0;">
                <td style="padding: 12px;">
                  <strong style="color: #0f172a; display: block;">BOS Business Operating System — Enterprise Pro Plan</strong>
                  <span style="color: #64748b; font-size: 10px;">Lisensi Akses Tahunan Konsol Owner & Terminal Kasir POS Multi-Cabang</span>
                </td>
                <td style="padding: 12px; color: #334155;">${inv.period}</td>
                <td style="padding: 12px; text-align: right; color: #334155;">${inv.paymentMethod}</td>
                <td style="padding: 12px; text-align: right; font-weight: bold; font-family: monospace; color: #0f172a;">
                  Rp ${inv.amount.toLocaleString('id-ID')}
                </td>
              </tr>
            </tbody>
          </table>

          <!-- Breakdown Calculation -->
          <div style="display: flex; justify-content: flex-end; margin-bottom: 30px;">
            <div style="width: 280px; font-size: 11px; line-height: 1.8;">
              <div style="display: flex; justify-content: space-between; color: #475569;">
                <span>Subtotal Layanan:</span>
                <span style="font-family: monospace;">Rp ${(inv.amount / 1.11).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}</span>
              </div>
              <div style="display: flex; justify-content: space-between; color: #475569;">
                <span>PPN (11%):</span>
                <span style="font-family: monospace;">Rp ${(inv.amount - (inv.amount / 1.11)).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-weight: 800; font-size: 13px; color: #0f172a; border-top: 2px border-neutral-800; border-bottom: 2px border-neutral-800; padding: 6px 0; margin-top: 6px;">
                <span>Total Dibayar:</span>
                <span style="font-family: monospace; color: #059669;">Rp ${inv.amount.toLocaleString('id-ID')}</span>
              </div>
            </div>
          </div>

          <!-- Notes & Seal -->
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; font-size: 10px; color: #475569; line-height: 1.5;">
            <strong style="color: #0f172a; display: block; margin-bottom: 2px;">Catatan Pembayaran & Verifikasi Sistem:</strong>
            Faktur ini diterbitkan secara otomatis oleh platform BOS (Business Operating System). Pembayaran telah terverifikasi lunas melalui gateway resmi. Dokumen ini sah sebagai bukti transaksi pembukuan sah bisnis Anda.
          </div>
        </div>
      `;

      await generateA4PdfReport({
        companyName: 'PT BOS SISTEM INDONESIA',
        reportTitle: 'FAKTUR RESMI LANGGANAN (TAX INVOICE)',
        reportSubtitle: `Invoice ID: ${inv.invoiceNo} • Status: LUNAS`,
        filterPeriodText: `Tanggal Terbit: ${inv.date}`,
        bodyHtml,
        fileName: `Faktur_BOS_${inv.id}_${inv.date}.pdf`
      });
    } catch (err) {
      console.error('Invoice PDF error:', err);
      alert('Gagal mengunduh faktur PDF. Silakan coba lagi.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="space-y-6 w-full max-w-7xl mx-auto pb-12 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-100 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="relative group shrink-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-neutral-900 shadow-md bg-neutral-100">
              <img src={avatar} alt={name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
            <button
              onClick={() => setIsCustomAvatarModalOpen(true)}
              className="absolute -bottom-1 -right-1 p-1.5 bg-black text-white rounded-xl hover:scale-105 transition shadow-xs cursor-pointer"
              title="Ubah Foto Profil"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-black text-black tracking-tight">{name || 'Owner User'}</h1>
              <span className="px-2.5 py-0.5 bg-black text-white text-[9px] font-extrabold uppercase rounded-full tracking-wider">
                OWNER
              </span>
            </div>
            <p className="text-xs text-gray-500 font-semibold mt-0.5">{email || 'owner@bos.id'}</p>
            <p className="text-[10px] text-gray-400 font-bold mt-1.5 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-neutral-600 inline shrink-0" />
              <span>{currentBrandName}</span>
              <span className="text-gray-300">•</span>
              <span>ID Pengguna: <span className="font-mono text-neutral-800">{currentUser.id}</span></span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start md:self-center">
          <div className="bg-emerald-50 border border-emerald-200/80 rounded-2xl px-4 py-2.5 text-right">
            <span className="text-[9px] font-black uppercase tracking-wider text-emerald-700 block">Status Akun Owner</span>
            <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5 justify-end mt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> Aktif & Terverifikasi
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid Sections - Responsive 2 Column SaaS Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">

        {/* SECTION 1: PROFILE */}
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-5 flex flex-col justify-between h-full">
          <div>
            <div className="flex items-center gap-2.5 pb-4 border-b border-gray-100">
              <div className="w-8 h-8 rounded-xl bg-neutral-900 text-white flex items-center justify-center shrink-0">
                <UserIcon className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-black text-black uppercase tracking-wider">1. Profil Saya</h2>
                <p className="text-[10px] text-gray-400 font-medium">Informasi identitas dan kontak pemilik akun.</p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 mt-4">
              {/* Profile Photo Quick Picker */}
              <div>
                <label className="block text-[11px] font-extrabold text-neutral-700 mb-2">Foto Profil (Avatar)</label>
                <div className="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar">
                  {PRESET_AVATARS.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAvatar(imgUrl)}
                      className={`w-10 h-10 rounded-xl overflow-hidden border-2 transition shrink-0 ${
                        avatar === imgUrl ? 'border-black scale-105 shadow-xs' : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={imgUrl} alt="Preset" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setIsCustomAvatarModalOpen(true)}
                    className="w-10 h-10 rounded-xl bg-neutral-100 text-neutral-600 border border-dashed border-gray-300 flex items-center justify-center text-[10px] font-bold hover:bg-neutral-200 transition shrink-0"
                    title="Gunakan URL Custom atau Upload File"
                  >
                    +Lainnya
                  </button>
                </div>
              </div>

              {/* Input: Full Name */}
              <div>
                <label className="block text-[11px] font-extrabold text-neutral-700 mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Masukkan nama lengkap Anda"
                  className="w-full px-3.5 py-2.5 text-xs font-bold bg-neutral-50/80 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black transition"
                  required
                />
              </div>

              {/* Input: Email */}
              <div>
                <label className="block text-[11px] font-extrabold text-neutral-700 mb-1 flex items-center gap-1">
                  <Mail className="w-3 h-3 text-gray-400" /> Alamat Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@bisnis.com"
                  className="w-full px-3.5 py-2.5 text-xs font-bold bg-neutral-50/80 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black transition"
                  required
                />
              </div>

              {/* Input: Phone */}
              <div>
                <label className="block text-[11px] font-extrabold text-neutral-700 mb-1 flex items-center gap-1">
                  <Phone className="w-3 h-3 text-gray-400" /> Nomor Telepon / WhatsApp
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="081234567890"
                  className="w-full px-3.5 py-2.5 text-xs font-bold bg-neutral-50/80 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black transition"
                />
              </div>

              {profileSaveSuccess && (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-[11px] font-bold flex items-center gap-2 animate-fadeIn">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Perubahan profil berhasil disimpan!
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-2.5 bg-black hover:bg-neutral-800 text-white font-extrabold text-xs rounded-xl transition shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" /> Simpan Perubahan Profil
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* SECTION 2: SECURITY */}
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-5 flex flex-col justify-between h-full">
          <div>
            <div className="flex items-center gap-2.5 pb-4 border-b border-gray-100">
              <div className="w-8 h-8 rounded-xl bg-neutral-900 text-white flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-black text-black uppercase tracking-wider">2. Keamanan (Security)</h2>
                <p className="text-[10px] text-gray-400 font-medium">Ubah kata sandi dan kelola sesi akses akun.</p>
              </div>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3.5 mt-4">
              {/* Current Password */}
              <div>
                <label className="block text-[11px] font-extrabold text-neutral-700 mb-1">Password Saat Ini</label>
                <div className="relative">
                  <input
                    type={showCurrentPassword ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 text-xs font-bold bg-neutral-50/80 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black pr-10 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black"
                  >
                    {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div>
                <label className="block text-[11px] font-extrabold text-neutral-700 mb-1">Password Baru</label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full px-3.5 py-2.5 text-xs font-bold bg-neutral-50/80 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black pr-10 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm New Password */}
              <div>
                <label className="block text-[11px] font-extrabold text-neutral-700 mb-1">Konfirmasi Password Baru</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password baru"
                  className="w-full px-3.5 py-2.5 text-xs font-bold bg-neutral-50/80 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black transition"
                />
              </div>

              {passwordError && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-[11px] font-bold flex items-center gap-2 animate-fadeIn">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  {passwordError}
                </div>
              )}

              {passwordSuccess && (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-[11px] font-bold flex items-center gap-2 animate-fadeIn">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Password berhasil diperbarui!
                </div>
              )}

              <button
                type="submit"
                disabled={!newPassword || !confirmPassword}
                className="w-full py-2.5 bg-neutral-900 hover:bg-black text-white font-extrabold text-xs rounded-xl transition shadow-xs flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <KeyRound className="w-4 h-4" /> Ganti Password
              </button>
            </form>
          </div>

          <div className="pt-4 border-t border-gray-100">
            <button
              onClick={() => setIsLogoutAllModalOpen(true)}
              className="w-full py-2.5 bg-red-50 hover:bg-red-100 text-red-700 font-extrabold text-xs rounded-xl transition border border-red-200 flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-red-600" /> Logout dari Semua Perangkat
            </button>
          </div>
        </div>

        {/* SECTION 3: SUBSCRIPTION */}
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-5 flex flex-col justify-between h-full">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-black uppercase tracking-wider">3. Paket Langganan</h2>
                  <p className="text-[10px] text-gray-400 font-medium">Status lisensi dan kapasitas platform BOS Anda.</p>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase rounded-full border border-emerald-200 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Aktif
              </span>
            </div>

            <div className="mt-4 bg-neutral-900 text-white rounded-2xl p-5 space-y-4 relative overflow-hidden shadow-md">
              <div className="absolute right-0 top-0 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
              
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[9px] font-extrabold text-amber-400 uppercase tracking-widest block">Paket Saat Ini</span>
                  <h3 className="text-base font-black text-white tracking-wide mt-0.5">BOS Enterprise Pro Plan</h3>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-neutral-400 block font-semibold">Tipe Tagihan</span>
                  <span className="text-xs font-bold text-white">Tahunan (Annual)</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-neutral-800 text-xs">
                <div>
                  <span className="text-[9px] text-neutral-400 font-bold block uppercase">Tanggal Pembaharuan</span>
                  <span className="font-bold text-white font-mono flex items-center gap-1 mt-0.5">
                    <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" /> 31 Juli 2027
                  </span>
                </div>
                <div>
                  <span className="text-[9px] text-neutral-400 font-bold block uppercase">Kapasitas Sesi</span>
                  <span className="font-bold text-emerald-400 font-mono mt-0.5 block">Unlimited Kasir POS</span>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                <span className="text-[10px] text-neutral-400 font-medium">
                  Lisensi aktif hingga 12 bulan mendatang.
                </span>
                <button
                  onClick={() => setIsUpgradeModalOpen(true)}
                  className="px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-black font-black text-xs rounded-xl transition shadow-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  Tingkatkan / Perpanjang <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 4: BILLING */}
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-5 flex flex-col justify-between h-full">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-neutral-900 text-white flex items-center justify-center shrink-0">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-black uppercase tracking-wider">4. Tagihan & Faktur (Billing)</h2>
                  <p className="text-[10px] text-gray-400 font-medium">Riwayat transaksi dan faktur resmi pajak UMKM.</p>
                </div>
              </div>

              <button
                onClick={() => handleDownloadInvoice()}
                disabled={isGeneratingPdf}
                className="px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-black font-extrabold text-xs rounded-xl transition border border-gray-200 flex items-center gap-1.5 shrink-0 cursor-pointer"
                title="Unduh Faktur Terakhir"
              >
                <Download className="w-3.5 h-3.5 text-blue-600" />
                {isGeneratingPdf ? 'Memproses...' : 'Faktur Terakhir'}
              </button>
            </div>

            <div className="mt-4 overflow-x-auto no-scrollbar">
              <table className="w-full text-left border-collapse min-w-[380px]">
                <thead>
                  <tr className="border-b border-gray-100 text-[9px] font-black uppercase text-gray-400">
                    <th className="py-2.5 px-2">Faktur #</th>
                    <th className="py-2.5 px-2">Tanggal</th>
                    <th className="py-2.5 px-2 text-right">Nominal</th>
                    <th className="py-2.5 px-2 text-center">Status</th>
                    <th className="py-2.5 px-2 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-xs font-semibold">
                  {billingHistory.map((rec) => (
                    <tr key={rec.id} className="hover:bg-neutral-50/60 transition">
                      <td className="py-3 px-2 font-mono text-[11px] font-extrabold text-black">{rec.id.toUpperCase()}</td>
                      <td className="py-3 px-2 text-gray-600 text-[11px]">{rec.date}</td>
                      <td className="py-3 px-2 text-right font-mono text-black font-bold">
                        Rp {rec.amount.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 px-2 text-center">
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-black uppercase rounded-md">
                          LUNAS
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right">
                        <button
                          onClick={() => handleDownloadInvoice(rec)}
                          className="p-1.5 hover:bg-neutral-200 text-neutral-700 rounded-lg transition cursor-pointer"
                          title="Unduh PDF Faktur"
                        >
                          <FileText className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>

      {/* SECTION 5: ABOUT & INFORMATION */}
      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 pb-4 border-b border-gray-100">
          <div className="w-8 h-8 rounded-xl bg-neutral-900 text-white flex items-center justify-center shrink-0">
            <Info className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-black text-black uppercase tracking-wider">5. Tentang Aplikasi & Legal (About)</h2>
            <p className="text-[10px] text-gray-400 font-medium">Informasi rilis versi, ketentuan privasi, dan dukungan.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
          <div className="p-4 bg-neutral-50 rounded-2xl border border-gray-100 space-y-1">
            <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-widest block">Versi Platform</span>
            <span className="text-xs font-black text-black font-mono block">v2.8.4 Enterprise</span>
            <span className="text-[9.5px] text-gray-500 font-medium block">Build 2026.07.31 • Cloud Run</span>
          </div>

          <button
            onClick={() => setActiveLegalModal('privacy')}
            className="p-4 bg-neutral-50 hover:bg-neutral-100/80 rounded-2xl border border-gray-100 text-left transition space-y-1 group cursor-pointer"
          >
            <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-widest block flex items-center justify-between">
              Privasi <ExternalLink className="w-3 h-3 text-gray-400 group-hover:text-black" />
            </span>
            <span className="text-xs font-black text-black block">Kebijakan Privasi Data</span>
            <span className="text-[9.5px] text-gray-500 font-medium block">Keamanan & Enkripsi Tenant</span>
          </button>

          <button
            onClick={() => setActiveLegalModal('terms')}
            className="p-4 bg-neutral-50 hover:bg-neutral-100/80 rounded-2xl border border-gray-100 text-left transition space-y-1 group cursor-pointer"
          >
            <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-widest block flex items-center justify-between">
              Ketentuan <ExternalLink className="w-3 h-3 text-gray-400 group-hover:text-black" />
            </span>
            <span className="text-xs font-black text-black block">Syarat & Ketentuan Servis</span>
            <span className="text-[9.5px] text-gray-500 font-medium block">SLA 99.9% Uptime SLA</span>
          </button>

          <button
            onClick={() => setIsSupportModalOpen(true)}
            className="p-4 bg-black hover:bg-neutral-800 text-white rounded-2xl text-left transition space-y-1 shadow-xs group cursor-pointer"
          >
            <span className="text-[9px] font-extrabold text-neutral-400 uppercase tracking-widest block flex items-center justify-between">
              Bantuan CS <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
            </span>
            <span className="text-xs font-black text-white block">Hubungi Tim Dukungan</span>
            <span className="text-[9.5px] text-neutral-300 font-medium block">Live CS & WhatsApp Hotline</span>
          </button>
        </div>
      </div>

      {/* ================= MODALS ================= */}

      {/* 1. Custom Avatar Modal */}
      {isCustomAvatarModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-sm font-black text-black uppercase tracking-wider">Ubah Foto Profil</h3>
              <button onClick={() => setIsCustomAvatarModalOpen(false)} className="p-1 text-gray-400 hover:text-black">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">1. Upload File Gambar</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="w-full text-xs text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-extrabold file:bg-neutral-900 file:text-white hover:file:bg-black cursor-pointer"
                />
              </div>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-gray-200"></div>
                <span className="flex-shrink mx-2 text-[10px] font-extrabold text-gray-400 uppercase">atau URL Custom</span>
                <div className="flex-grow border-t border-gray-200"></div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">2. URL Gambar Langsung</label>
                <input
                  type="url"
                  value={customAvatarUrl}
                  onChange={(e) => setCustomAvatarUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3.5 py-2.5 text-xs font-bold bg-neutral-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCustomAvatarModalOpen(false)}
                className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-black font-bold text-xs rounded-xl"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  if (customAvatarUrl.trim()) setAvatar(customAvatarUrl.trim());
                  setIsCustomAvatarModalOpen(false);
                }}
                className="px-4 py-2 bg-black hover:bg-neutral-800 text-white font-extrabold text-xs rounded-xl"
              >
                Gunakan Foto Ini
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Logout All Devices Modal */}
      {isLogoutAllModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl animate-fadeIn">
            <div className="flex items-center gap-3 text-red-600">
              <div className="w-10 h-10 rounded-2xl bg-red-100 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h3 className="text-sm font-black text-black uppercase tracking-wider">Keluar dari Semua Perangkat?</h3>
                <p className="text-[10px] text-gray-500 font-medium">Konfirmasi penghentian sesi login aktif.</p>
              </div>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed bg-neutral-50 p-3.5 rounded-2xl border border-gray-100">
              Tindakan ini akan menghentikan seluruh sesi akun Owner ini di perangkat tablet POS, HP kasir, dan browser web lain secara instan demi menjaga keamanan akun.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setIsLogoutAllModalOpen(false)}
                className="px-4 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-black font-bold text-xs rounded-xl"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  setIsLogoutAllModalOpen(false);
                  logout();
                }}
                className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs rounded-xl shadow-xs"
              >
                Ya, Keluar Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Upgrade Plan Modal */}
      {isUpgradeModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-2xl w-full space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-base font-black text-black uppercase tracking-wider">Tingkatkan / Perpanjang Paket BOS</h3>
                <p className="text-xs text-gray-500">Pilih opsi paket yang paling sesuai dengan pertumbuhan rantai cabang bisnis Anda.</p>
              </div>
              <button onClick={() => setIsUpgradeModalOpen(false)} className="p-1 text-gray-400 hover:text-black">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Plan 1 */}
              <div 
                onClick={() => setSelectedPlan('starter')}
                className={`p-4 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between ${
                  selectedPlan === 'starter' ? 'border-black bg-neutral-50' : 'border-gray-200'
                }`}
              >
                <div className="space-y-2">
                  <span className="text-[9px] font-black uppercase text-gray-400">Starter UMKM</span>
                  <div className="text-base font-black text-black">Rp 99.000 <span className="text-[10px] font-normal text-gray-500">/bln</span></div>
                  <ul className="text-[10.5px] text-gray-600 space-y-1 pt-1 border-t border-gray-200">
                    <li>✓ 1 Brand & 1 Cabang</li>
                    <li>✓ Max 2 Terminal Kasir</li>
                    <li>✓ Laporan POS Dasar</li>
                  </ul>
                </div>
              </div>

              {/* Plan 2 */}
              <div 
                onClick={() => setSelectedPlan('pro')}
                className={`p-4 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between relative ${
                  selectedPlan === 'pro' ? 'border-amber-500 bg-amber-50/40' : 'border-gray-200'
                }`}
              >
                <span className="absolute -top-2.5 right-3 bg-amber-500 text-white text-[8px] font-black px-2 py-0.5 rounded-full uppercase">
                  Paling Populer
                </span>
                <div className="space-y-2">
                  <span className="text-[9px] font-black uppercase text-amber-700">Enterprise Pro</span>
                  <div className="text-base font-black text-black">Rp 299.000 <span className="text-[10px] font-normal text-gray-500">/bln</span></div>
                  <ul className="text-[10.5px] text-gray-700 space-y-1 pt-1 border-t border-amber-200 font-medium">
                    <li>✓ Multi Brand & Multi Cabang</li>
                    <li>✓ Unlimited Terminal Kasir</li>
                    <li>✓ Matrix Inventaris & BOM Prep</li>
                    <li>✓ Business Intelligence (BI)</li>
                  </ul>
                </div>
              </div>

              {/* Plan 3 */}
              <div 
                onClick={() => setSelectedPlan('enterprise')}
                className={`p-4 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between ${
                  selectedPlan === 'enterprise' ? 'border-black bg-neutral-50' : 'border-gray-200'
                }`}
              >
                <div className="space-y-2">
                  <span className="text-[9px] font-black uppercase text-neutral-800">Custom Enterprise</span>
                  <div className="text-base font-black text-black">Rp 699.000 <span className="text-[10px] font-normal text-gray-500">/bln</span></div>
                  <ul className="text-[10.5px] text-gray-600 space-y-1 pt-1 border-t border-gray-200">
                    <li>✓ Semua Fitur Pro</li>
                    <li>✓ Dedicated Account Manager</li>
                    <li>✓ Custom API & ERP Sync</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 flex justify-end gap-2">
              <button
                onClick={() => setIsUpgradeModalOpen(false)}
                className="px-4 py-2 bg-neutral-100 text-black font-bold text-xs rounded-xl"
              >
                Tutup
              </button>
              <button
                onClick={() => {
                  alert('Permintaan perpanjangan paket berhasil diajukan. Tim Billing BOS akan menghubungi WhatsApp Anda.');
                  setIsUpgradeModalOpen(false);
                }}
                className="px-5 py-2 bg-black hover:bg-neutral-800 text-white font-extrabold text-xs rounded-xl shadow-xs"
              >
                Ajukan Perpanjangan Paket
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Privacy Policy & Terms Modal */}
      {activeLegalModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-xl w-full space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-sm font-black text-black uppercase tracking-wider">
                {activeLegalModal === 'privacy' ? 'Kebijakan Privasi (Privacy Policy)' : 'Syarat & Ketentuan (Terms of Service)'}
              </h3>
              <button onClick={() => setActiveLegalModal(null)} className="p-1 text-gray-400 hover:text-black">
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeLegalModal === 'privacy' ? (
              <div className="text-xs text-gray-600 space-y-3 leading-relaxed">
                <p><strong>1. Isolasi Data Multi-Tenant:</strong> Setiap data transaksi, resep produk, inventaris, dan finansial usaha Anda dienkripsi secara terpisah dalam datastore terisolasi khusus tenant Anda.</p>
                <p><strong>2. Perlindungan Data Pribadi (PDP):</strong> Platform BOS mematuhi Undang-Undang Perlindungan Data Pribadi Republik Indonesia. Kami tidak pernah menjual atau membagikan data operasional bisnis Anda kepada pihak ketiga.</p>
                <p><strong>3. Enkripsi Transaksi:</strong> Seluruh lalu lintas data antara terminal kasir POS, HP owner, dan cloud terenkripsi menggunakan TLS 1.3 standar perbankan.</p>
              </div>
            ) : (
              <div className="text-xs text-gray-600 space-y-3 leading-relaxed">
                <p><strong>1. Ketentuan Lisensi Usage:</strong> Lisensi platform BOS diberikan secara non-eksklusif untuk pengelolaan operasional ritel & F&B UMKM sesuai paket berlangganan aktif.</p>
                <p><strong>2. Garansi Uptime SLA:</strong> Platform BOS berkomitmen menjaga ketersediaan layanan cloud minimal 99.9% uptime per bulan.</p>
                <p><strong>3. Tanggung Jawab Pengguna:</strong> Pemilik akun Owner bertanggung jawab penuh menjaga kerahasiaan kredensial password dan PIN hak akses staf kasir.</p>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setActiveLegalModal(null)}
                className="px-4 py-2 bg-black text-white font-extrabold text-xs rounded-xl"
              >
                Saya Mengerti
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Support Center Modal */}
      <CustomerSupportCenterModal
        isOpen={isSupportModalOpen}
        onClose={() => setIsSupportModalOpen(false)}
      />
    </div>
  );
}

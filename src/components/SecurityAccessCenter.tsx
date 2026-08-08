import React, { useState } from 'react';
import { useStateContext } from '../context/StateContext';
import { 
  ShieldCheck, Lock, Key, ShieldAlert, Users, Clock, AlertTriangle, 
  Plus, Trash2, CheckCircle2, Save, Eye, RefreshCw, Shield, Zap, Info,
  CheckCircle, FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function SecurityAccessCenter() {
  const { securityConfig, updateSecurityConfig, addSuperAdminAuditLog, superAdminAuditLogs } = useStateContext();

  // Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success');

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage(msg);
    setToastType(type);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Form States
  const [mfaRequire, setMfaRequire] = useState(securityConfig.requireMfaForAdmins ?? true);
  const [sessionTimeout, setSessionTimeout] = useState(securityConfig.sessionTimeoutMinutes || 60);
  const [maxFailedLogins, setMaxFailedLogins] = useState(securityConfig.maxFailedLoginAttempts || 5);
  const [minPasswordLength, setMinPasswordLength] = useState(10);
  const [requireSpecialChar, setRequireSpecialChar] = useState(true);
  const [requireNumbers, setRequireNumbers] = useState(true);
  const [passwordExpiryDays, setPasswordExpiryDays] = useState(90);
  const [lockoutDuration, setLockoutDuration] = useState(15);

  // IP Whitelist State
  const [ipList, setIpList] = useState<string[]>([...(securityConfig.ipWhitelist || ['103.144.17.5', '180.252.88.10'])]);
  const [newIpInput, setNewIpInput] = useState('');

  const handleAddIp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIpInput.trim()) return;
    if (ipList.includes(newIpInput.trim())) {
      showToast('Alamat IP ini sudah ada dalam Whitelist', 'error');
      return;
    }
    setIpList(prev => [...prev, newIpInput.trim()]);
    setNewIpInput('');
    showToast('Alamat IP berhasil ditambahkan ke daftar draft whitelist!');
  };

  const handleRemoveIp = (ip: string) => {
    setIpList(prev => prev.filter(i => i !== ip));
    showToast(`IP ${ip} telah dihapus dari daftar draft.`);
  };

  const handleSaveSecurity = (e: React.FormEvent) => {
    e.preventDefault();
    updateSecurityConfig({
      requireMfaForAdmins: mfaRequire,
      sessionTimeoutMinutes: sessionTimeout,
      maxFailedLoginAttempts: maxFailedLogins,
      ipWhitelist: ipList
    });
    addSuperAdminAuditLog(
      'UPDATE_SECURITY_CONFIG',
      'Security & Access',
      `Perbarui Kebijakan Keamanan, Session Timeout (${sessionTimeout}m), & IP Whitelist (${ipList.length} IP)`,
      'warning'
    );
    showToast('Kebijakan Keamanan & Hak Akses Berhasil Diperbarui!');
  };

  // Role Overview Data
  const rolesSummary = [
    { name: 'Super Admin', code: 'superadmin', level: 'Platform Control Plane', count: 3, permissions: ['Full System Control', 'Tenant Impersonation', 'Global Config', 'Billing Oversight'] },
    { name: 'Tenant Owner', code: 'owner', level: 'Tenant Executive', count: 18, permissions: ['Manage Outlets', 'Manage Users & Salaries', 'Financial Reports', 'BOM & Costing'] },
    { name: 'Manager / Supervisor', code: 'manager', level: 'Branch Operational', count: 42, permissions: ['Approve Stock Transfers', 'Void Transactions', 'Shift Reports', 'POS Access'] },
    { name: 'Warehouse Staff', code: 'warehouse', level: 'Inventory Control', count: 28, permissions: ['Stock In/Out', 'Prep Recipe Batching', 'Inventory Audit', 'Purchase Orders'] },
    { name: 'Cashier / POS Staff', code: 'cashier', level: 'Point of Sale Front-Office', count: 115, permissions: ['Process Orders', 'Print Receipts', 'Cash Drawer Balance', 'Close Shift'] }
  ];

  return (
    <div className="space-y-6 w-full font-sans text-neutral-900 pb-12">
      {/* Toast Notification */}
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
              <AlertTriangle className="w-4 h-4 text-red-400" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            )}
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HEADER BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 sm:p-8 rounded-3xl border border-neutral-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 bg-purple-100 text-purple-900 rounded-lg text-[10px] font-extrabold uppercase tracking-wider">
              Security Operations
            </span>
            <span className="text-xs text-neutral-400 font-medium">• Dedicated Policy Center</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight mt-1">
            Security Policies & Access Control
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 font-medium mt-1">
            Konfigurasi otentikasi 2FA, kebijakan kata sandi, timeout sesi, pembatasan IP whitelist, dan hirarki peran pengakses.
          </p>
        </div>
      </div>

      {/* MAIN FORM SECTION: 2 COLUMNS */}
      <form onSubmit={handleSaveSecurity} className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">
        
        {/* CARD 1: AUTHENTICATION & PASSWORD POLICIES */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-xs space-y-5">
          <div className="flex items-center gap-3 border-b border-neutral-100 pb-4">
            <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-neutral-900">Otentikasi & Kebijakan Sandi</h2>
              <p className="text-xs text-neutral-500 font-medium">Standar enkripsi login dan perlindungan akun pengguna.</p>
            </div>
          </div>

          <div className="space-y-4 text-xs">
            {/* MFA TOGGLE */}
            <div className="p-4 bg-purple-50/50 border border-purple-100 rounded-2xl flex items-center justify-between">
              <div>
                <p className="font-extrabold text-purple-950">Wajibkan 2FA / MFA untuk Admin & Owner</p>
                <p className="text-[11px] text-purple-700 font-medium mt-0.5">Memerlukan verifikasi OTP / Authenticator App saat login ke portal.</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={mfaRequire} 
                  onChange={(e) => setMfaRequire(e.target.checked)} 
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-950"></div>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-neutral-700 mb-1">Panjang Minimal Password</label>
                <select
                  value={minPasswordLength}
                  onChange={(e) => setMinPasswordLength(parseInt(e.target.value))}
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold"
                >
                  <option value={8}>8 Karakter</option>
                  <option value={10}>10 Karakter (Rekomendasi)</option>
                  <option value={12}>12 Karakter</option>
                  <option value={16}>16 Karakter (Strict)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">Masa Kadaluarsa Password</label>
                <select
                  value={passwordExpiryDays}
                  onChange={(e) => setPasswordExpiryDays(parseInt(e.target.value))}
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold"
                >
                  <option value={30}>Setiap 30 Hari</option>
                  <option value={60}>Setiap 60 Hari</option>
                  <option value={90}>Setiap 90 Hari (Standard)</option>
                  <option value={0}>Tidak Pernah Kadaluarsa</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <label className="p-3 bg-neutral-50 border border-neutral-200 rounded-2xl flex items-center gap-2.5 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={requireSpecialChar} 
                  onChange={(e) => setRequireSpecialChar(e.target.checked)}
                  className="w-4 h-4 text-purple-700 rounded-md focus:ring-purple-600"
                />
                <span className="font-bold text-neutral-800">Wajib Simbol & Karakter Khusus</span>
              </label>

              <label className="p-3 bg-neutral-50 border border-neutral-200 rounded-2xl flex items-center gap-2.5 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={requireNumbers} 
                  onChange={(e) => setRequireNumbers(e.target.checked)}
                  className="w-4 h-4 text-purple-700 rounded-md focus:ring-purple-600"
                />
                <span className="font-bold text-neutral-800">Wajib Angka & Huruf Kapital</span>
              </label>
            </div>
          </div>
        </div>

        {/* CARD 2: SESSION & LOCKOUT PROTECTION */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-xs space-y-5">
          <div className="flex items-center gap-3 border-b border-neutral-100 pb-4">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-neutral-900">Session & Protection Lockout</h2>
              <p className="text-xs text-neutral-500 font-medium">Batas timeout sesi inaktif dan pencegahan Brute-Force Login.</p>
            </div>
          </div>

          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-neutral-700 mb-1">Session Timeout</label>
                <select
                  value={sessionTimeout}
                  onChange={(e) => setSessionTimeout(parseInt(e.target.value))}
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold"
                >
                  <option value={15}>15 Menit</option>
                  <option value={30}>30 Menit</option>
                  <option value={60}>60 Menit (Standard)</option>
                  <option value={120}>120 Menit</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">Max Gagal Login</label>
                <select
                  value={maxFailedLogins}
                  onChange={(e) => setMaxFailedLogins(parseInt(e.target.value))}
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold"
                >
                  <option value={3}>3 Kali Percobaan</option>
                  <option value={5}>5 Kali Percobaan</option>
                  <option value={10}>10 Kali Percobaan</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">Durasi Terkunci</label>
                <select
                  value={lockoutDuration}
                  onChange={(e) => setLockoutDuration(parseInt(e.target.value))}
                  className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold"
                >
                  <option value={15}>15 Menit</option>
                  <option value={30}>30 Menit</option>
                  <option value={60}>60 Menit</option>
                </select>
              </div>
            </div>

            {/* SAVE BUTTON FOR BOTH POLICIES */}
            <div className="pt-4 border-t border-neutral-100 flex justify-end">
              <button
                type="submit"
                className="px-6 py-3 bg-purple-950 hover:bg-black text-white rounded-2xl font-bold flex items-center gap-2 transition shadow-xs"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Kebijakan Keamanan</span>
              </button>
            </div>
          </div>
        </div>

        {/* CARD 3: IP WHITELIST FIREWALL RULES */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-xs space-y-5 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-red-50 text-red-700 flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-neutral-900">IP Address Whitelist & Network Access</h2>
                <p className="text-xs text-neutral-500 font-medium">Restriksi alamat IP static yang diizinkan mengakses konsol Super Admin.</p>
              </div>
            </div>
            <span className="text-xs bg-red-100 text-red-800 font-bold px-3 py-1 rounded-full">
              {ipList.length} IP Terdaftar
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="space-y-3">
              <label className="block font-bold text-neutral-700">Tambah Alamat IP Static Baru</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Contoh: 103.144.17.5"
                  value={newIpInput}
                  onChange={(e) => setNewIpInput(e.target.value)}
                  className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-mono font-bold focus:ring-2 focus:ring-purple-600"
                />
                <button
                  type="button"
                  onClick={handleAddIp}
                  className="px-4 py-2.5 bg-neutral-900 hover:bg-black text-white rounded-xl font-bold shrink-0 transition"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[11px] text-neutral-400 font-medium">
                Masukkan alamat IPv4 publik kantor pusat atau jaringan VPN perusahaan.
              </p>
            </div>

            <div className="md:col-span-2 space-y-2">
              <label className="block font-bold text-neutral-700">Daftar IP Allowed Currently</label>
              <div className="flex flex-wrap gap-2.5 max-h-40 overflow-y-auto p-3 bg-neutral-50 border border-neutral-200 rounded-2xl">
                {ipList.map(ip => (
                  <div key={ip} className="px-3 py-1.5 bg-white border border-neutral-200 rounded-xl font-mono font-bold text-neutral-800 flex items-center gap-2 shadow-2xs">
                    <span>{ip}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveIp(ip)}
                      className="text-neutral-400 hover:text-red-600 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* CARD 4: ROLES & PERMISSIONS OVERVIEW */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-xs space-y-5 lg:col-span-2">
          <div className="flex items-center gap-3 border-b border-neutral-100 pb-4">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-neutral-900">Hirarki Role & Matriks Hak Akses Platform</h2>
              <p className="text-xs text-neutral-500 font-medium">Ringkasan peran pengguna dan batasan wewenang fungsional.</p>
            </div>
          </div>

          <div className="overflow-x-auto w-full">
            <table className="w-full text-left text-xs border-collapse min-w-[650px]">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 uppercase tracking-wider font-bold">
                  <th className="py-3 px-4">Nama Peran (Role)</th>
                  <th className="py-3 px-4">Tingkat Akses</th>
                  <th className="py-3 px-4">Pengguna Aktif</th>
                  <th className="py-3 px-4">Wewenang Kunci (Key Permissions)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-medium">
                {rolesSummary.map(r => (
                  <tr key={r.code} className="hover:bg-neutral-50 transition">
                    <td className="py-3 px-4 font-bold text-neutral-900">{r.name}</td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 bg-neutral-100 text-neutral-700 rounded-md font-mono text-[10px] font-bold">
                        {r.level}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-purple-900">{r.count} Pengguna</td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1.5">
                        {r.permissions.map(p => (
                          <span key={p} className="px-2 py-0.5 bg-purple-50 text-purple-800 rounded text-[10px] font-bold">
                            {p}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </form>
    </div>
  );
}

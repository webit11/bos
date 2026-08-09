import React, { useState } from 'react';
import { 
  ShieldCheck, Shield, Plus, Search, CheckCircle2, XCircle, KeyRound, 
  UserPlus, Edit3, Trash2, Lock, Sparkles, Check, X, AlertTriangle, Users, Info,
  Mail, Phone, ShieldAlert, BadgeCheck
} from 'lucide-react';
import { useStateContext } from '../context/StateContext';
import { SuperAdminAccount, SuperAdminPermission } from '../types';

const PERMISSION_METADATA: Record<SuperAdminPermission, { label: string; desc: string; badgeColor: string }> = {
  billing_management: {
    label: 'Manajemen Billing & Invoice',
    desc: 'Akses laporan pendapatan SaaS, faktur, tagihan tenant, & pengaturan paket harga.',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200'
  },
  customer_support: {
    label: 'Customer Helpdesk & Tiket',
    desc: 'Akses tiket dukungan pelanggan, balasan live chat, FAQ, & panduan bantuan.',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-200'
  },
  subscription_management: {
    label: 'Manajemen Tenant & Langganan',
    desc: 'Akses daftar tenant, aktivasi/suspend, reset password owner, & ringkasan bisnis.',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-200'
  },
  broadcast_management: {
    label: 'Manajemen Broadcast & Email Blast',
    desc: 'Akses pengiriman pengumuman real-time, email campaign, & pengulangan pengiriman.',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-200'
  },
  platform_analytics: {
    label: 'Platform Analytics & MRR',
    desc: 'Akses metrik pertumbuhan SaaS, churn rate, MRR, & laporan performa platform.',
    badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200'
  },
  system_configuration: {
    label: 'Konfigurasi Sistem & Keamanan',
    desc: 'Akses ke pengaturan platform global, IP Whitelist, White Label, & manajemen Admin RBAC.',
    badgeColor: 'bg-rose-100 text-rose-800 border-rose-200'
  }
};

export const SuperAdminRBACCenter: React.FC = () => {
  const {
    currentUser,
    users,
    superAdminAccounts,
    addSuperAdminAccount,
    updateSuperAdminAccount,
    deleteSuperAdminAccount
  } = useStateContext();

  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<SuperAdminAccount | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    username: '',
    phone: '',
    roleTitle: '',
    status: 'active' as 'active' | 'suspended',
    isPrimarySuperAdmin: false,
    password: '',
    confirmPassword: '',
    permissions: [
      'customer_support',
      'subscription_management'
    ] as SuperAdminPermission[]
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const isPrimaryUser = currentUser?.email === 'admin@bosplatform.com' || superAdminAccounts.find(a => a.email === currentUser?.email)?.isPrimarySuperAdmin;

  const handleOpenAddModal = () => {
    setEditingAccount(null);
    setFormData({
      name: '',
      email: '',
      username: '',
      phone: '',
      roleTitle: 'Platform Support Administrator',
      status: 'active',
      isPrimarySuperAdmin: false,
      password: '',
      confirmPassword: '',
      permissions: ['customer_support', 'subscription_management']
    });
    setModalOpen(true);
  };

  const handleOpenEditModal = (acc: SuperAdminAccount) => {
    setEditingAccount(acc);
    setFormData({
      name: acc.name,
      email: acc.email,
      username: acc.username || '',
      phone: acc.phone || '',
      roleTitle: acc.roleTitle,
      status: acc.status,
      isPrimarySuperAdmin: acc.isPrimarySuperAdmin,
      password: '',
      confirmPassword: '',
      permissions: acc.permissions || []
    });
    setModalOpen(true);
  };

  const handlePermissionToggle = (perm: SuperAdminPermission) => {
    if (formData.permissions.includes(perm)) {
      setFormData(prev => ({
        ...prev,
        permissions: prev.permissions.filter(p => p !== perm)
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        permissions: [...prev.permissions, perm]
      }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.roleTitle.trim()) {
      showToast('Harap isi Nama, Email, dan Jabatan Admin');
      return;
    }

    const emailLower = formData.email.trim().toLowerCase();
    const duplicateEmail =
      superAdminAccounts.some(a => a.email.toLowerCase() === emailLower && a.id !== editingAccount?.id) ||
      users.some(u => (u.email || '').toLowerCase() === emailLower);

    if (duplicateEmail) {
      showToast('Email sudah terdaftar di sistem (admin lain atau user tenant)');
      return;
    }

    if (!editingAccount && formData.password.length < 8) {
      showToast('Kata sandi minimal 8 karakter');
      return;
    }
    if (editingAccount && formData.password && formData.password.length < 8) {
      showToast('Kata sandi baru minimal 8 karakter');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      showToast('Konfirmasi kata sandi tidak cocok');
      return;
    }

    if (formData.username.trim()) {
      const usernameLower = formData.username.trim().toLowerCase();
      if (
        superAdminAccounts.some(a => (a.username || '').toLowerCase() === usernameLower && a.id !== editingAccount?.id) ||
        users.some(u => (u.username || '').toLowerCase() === usernameLower)
      ) {
        showToast('Username sudah digunakan');
        return;
      }
    }

    if (editingAccount) {
      const updates: Partial<SuperAdminAccount> = {
        name: formData.name,
        email: formData.email,
        username: formData.username.trim() || undefined,
        phone: formData.phone,
        roleTitle: formData.roleTitle,
        status: formData.status,
        isPrimarySuperAdmin: formData.isPrimarySuperAdmin,
        permissions: formData.permissions
      };
      if (formData.password) updates.password = formData.password;
      updateSuperAdminAccount(editingAccount.id, updates);
      showToast(`Berhasil memperbarui hak akses untuk ${formData.name}!`);
    } else {
      addSuperAdminAccount({
        name: formData.name,
        email: formData.email,
        username: formData.username.trim() || undefined,
        phone: formData.phone,
        password: formData.password,
        roleTitle: formData.roleTitle,
        status: formData.status,
        isPrimarySuperAdmin: formData.isPrimarySuperAdmin,
        permissions: formData.permissions
      });
      showToast(`Akun Super Admin baru '${formData.name}' berhasil ditambahkan!`);
    }

    setModalOpen(false);
  };

  const handleDelete = (acc: SuperAdminAccount) => {
    if (acc.isPrimarySuperAdmin) {
      showToast('Primary Super Admin tidak dapat dihapus!');
      return;
    }
    if (window.confirm(`Apakah Anda yakin ingin menghapus akun Super Admin ${acc.name}?`)) {
      deleteSuperAdminAccount(acc.id);
      showToast(`Akun ${acc.name} berhasil dihapus.`);
    }
  };

  const filteredAccounts = superAdminAccounts.filter(acc => 
    acc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    acc.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    acc.roleTitle.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-black text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 text-sm font-semibold border border-neutral-800 animate-bounce">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-neutral-900 via-neutral-800 to-black text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 opacity-10 pointer-events-none flex items-center pr-10">
          <ShieldCheck className="w-64 h-64 text-white" />
        </div>
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/20 text-emerald-300 rounded-full border border-emerald-500/30 text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Role-Based Access Control (RBAC) Platform</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Manajemen Super Admin & Hak Akses Delegasi</h2>
          <p className="text-sm text-neutral-300 leading-relaxed">
            Kelola tim operasional internal platform SaaS BOS Minuman. Tetapkan wewenang khusus (Billing, Support, Subscriptions, Broadcast, Analytics) agar setiap admin bekerja sesuai porsi tanpa mengekspos kontrol utama platform.
          </p>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-neutral-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-neutral-500 font-medium">Total Admin Platform</p>
            <p className="text-2xl font-bold text-neutral-900 mt-1">{superAdminAccounts.length}</p>
          </div>
          <div className="w-11 h-11 bg-neutral-100 rounded-xl flex items-center justify-center text-neutral-700">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-neutral-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-neutral-500 font-medium">Primary Admin (Full Control)</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{superAdminAccounts.filter(a => a.isPrimarySuperAdmin).length}</p>
          </div>
          <div className="w-11 h-11 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
            <BadgeCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-neutral-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-neutral-500 font-medium">Admin Aktif</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{superAdminAccounts.filter(a => a.status === 'active').length}</p>
          </div>
          <div className="w-11 h-11 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-neutral-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-neutral-500 font-medium">Modul RBAC Terproteksi</p>
            <p className="text-2xl font-bold text-purple-600 mt-1">6 Modul</p>
          </div>
          <div className="w-11 h-11 bg-purple-50 rounded-xl flex items-center justify-center text-purple-600">
            <Lock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="bg-white rounded-2xl p-4 border border-neutral-100 shadow-xs flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input 
            type="text"
            placeholder="Cari nama admin, email, atau jabatan..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-black"
          />
        </div>

        {isPrimaryUser ? (
          <button 
            onClick={handleOpenAddModal}
            className="w-full sm:w-auto px-4 py-2 bg-black hover:bg-neutral-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-xs"
          >
            <UserPlus className="w-4 h-4" />
            <span>Tambah Super Admin Baru</span>
          </button>
        ) : (
          <div className="text-xs text-neutral-500 font-medium flex items-center gap-1.5 bg-neutral-50 px-3 py-1.5 rounded-xl border border-neutral-200">
            <Lock className="w-3.5 h-3.5 text-amber-500" />
            <span>Hanya Primary Super Admin yang dapat menambahkan admin baru.</span>
          </div>
        )}
      </div>

      {/* Accounts List Table */}
      <div className="bg-white rounded-3xl border border-neutral-100 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-neutral-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-600" />
            <span>Daftar Pengguna Administrator SaaS Platform ({filteredAccounts.length})</span>
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-neutral-600">
            <thead className="bg-neutral-50 border-b border-neutral-100 text-neutral-500 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-5">Profil Administrator</th>
                <th className="py-3.5 px-5">Jabatan / Role Title</th>
                <th className="py-3.5 px-5">Hak Akses Modul (Permissions)</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filteredAccounts.map(acc => (
                <tr key={acc.id} className="hover:bg-neutral-50/80 transition">
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-3">
                      <img 
                        src={acc.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'} 
                        alt={acc.name}
                        className="w-10 h-10 rounded-full object-cover border border-neutral-200 shadow-xs"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-neutral-900">{acc.name}</span>
                          {acc.isPrimarySuperAdmin && (
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full border border-emerald-200 flex items-center gap-1">
                              <BadgeCheck className="w-3 h-3 text-emerald-600" />
                              Primary Admin
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-neutral-500 flex items-center gap-1 mt-0.5">
                          <Mail className="w-3 h-3 text-neutral-400" />
                          <span>{acc.email}</span>
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="py-4 px-5">
                    <span className="font-semibold text-neutral-800">{acc.roleTitle}</span>
                  </td>

                  <td className="py-4 px-5">
                    {acc.isPrimarySuperAdmin ? (
                      <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold rounded-lg text-[11px] inline-flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Akses Penuh Seluruh Modul (Unrestricted)
                      </span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5 max-w-md">
                        {acc.permissions.map(perm => (
                          <span 
                            key={perm}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${PERMISSION_METADATA[perm]?.badgeColor || 'bg-neutral-100 text-neutral-700'}`}
                          >
                            {PERMISSION_METADATA[perm]?.label.split(' ')[0]} {PERMISSION_METADATA[perm]?.label.split(' ')[1]}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>

                  <td className="py-4 px-5">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border inline-flex items-center gap-1 ${
                      acc.status === 'active' 
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}>
                      {acc.status === 'active' ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Aktif</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3 h-3 text-rose-600" />
                          <span>Ditangguhkan</span>
                        </>
                      )}
                    </span>
                  </td>

                  <td className="py-4 px-5 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {isPrimaryUser && (
                        <>
                          <button 
                            onClick={() => handleOpenEditModal(acc)}
                            className="p-1.5 text-neutral-600 hover:text-black hover:bg-neutral-100 rounded-lg transition"
                            title="Edit Hak Akses / Data Admin"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {!acc.isPrimarySuperAdmin && (
                            <button 
                              onClick={() => handleDelete(acc)}
                              className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition"
                              title="Hapus Akun Administrator"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Admin Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-neutral-100 space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center border-b border-neutral-100 pb-4">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 bg-black text-white rounded-xl flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-neutral-900">
                    {editingAccount ? 'Edit Hak Akses Admin' : 'Tambah Super Admin Baru'}
                  </h3>
                  <p className="text-xs text-neutral-500">Konfigurasi akun dan pendelegasian wewenang RBAC platform</p>
                </div>
              </div>
              <button onClick={() => setModalOpen(false)} className="text-neutral-400 hover:text-neutral-600 p-1 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Nama Lengkap *</label>
                  <input 
                    type="text"
                    required
                    placeholder="E.g. Budi Support"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:ring-2 focus:ring-black focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Email Administrator *</label>
                  <input 
                    type="email"
                    required
                    placeholder="budi@bosplatform.com"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:ring-2 focus:ring-black focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Jabatan / Role Title *</label>
                  <input 
                    type="text"
                    required
                    placeholder="E.g. Support Specialist & Billing"
                    value={formData.roleTitle}
                    onChange={e => setFormData({ ...formData, roleTitle: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:ring-2 focus:ring-black focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">No. Telepon / WhatsApp</label>
                  <input 
                    type="text"
                    placeholder="0812-3456-7890"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:ring-2 focus:ring-black focus:outline-none"
                  />
                </div>
              </div>

              {/* Username & Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Username / Login ID <span className="text-neutral-400 font-normal">(opsional)</span></label>
                  <input
                    type="text"
                    placeholder="misal: budi.support"
                    value={formData.username}
                    onChange={e => setFormData({ ...formData, username: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:ring-2 focus:ring-black focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    {editingAccount ? 'Kata Sandi (opsional saat edit)' : 'Kata Sandi *'}
                  </label>
                  <input
                    type="password"
                    required={!editingAccount}
                    placeholder={editingAccount ? 'Kosongkan jika tidak ingin mengubah' : 'Minimal 8 karakter'}
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:ring-2 focus:ring-black focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    {editingAccount ? 'Konfirmasi Kata Sandi Baru' : 'Konfirmasi Kata Sandi *'}
                  </label>
                  <input
                    type="password"
                    required={!editingAccount}
                    placeholder="Ulangi kata sandi"
                    value={formData.confirmPassword}
                    onChange={e => setFormData({ ...formData, confirmPassword: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:ring-2 focus:ring-black focus:outline-none"
                  />
                </div>
                <div className="hidden sm:block" aria-hidden="true"></div>
              </div>

              {/* Status & Primary Flag */}
              <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox"
                    id="isPrimary"
                    checked={formData.isPrimarySuperAdmin}
                    onChange={e => setFormData({ ...formData, isPrimarySuperAdmin: e.target.checked })}
                    className="w-4 h-4 accent-black rounded-md"
                  />
                  <label htmlFor="isPrimary" className="text-xs font-semibold text-neutral-800">
                    Jadikan Primary Super Admin (Akses Tanpa Batas)
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-neutral-600">Status Akun:</span>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                    className="px-2.5 py-1 bg-white border border-neutral-300 rounded-lg text-xs font-semibold text-neutral-800"
                  >
                    <option value="active">Aktif</option>
                    <option value="suspended">Ditangguhkan</option>
                  </select>
                </div>
              </div>

              {/* Granular Permissions Section */}
              {!formData.isPrimarySuperAdmin && (
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider">
                    Pilih Hak Akses Modul Platform (RBAC):
                  </label>
                  <div className="grid grid-cols-1 gap-2 max-h-56 overflow-y-auto pr-1">
                    {(Object.keys(PERMISSION_METADATA) as SuperAdminPermission[]).map(perm => {
                      const meta = PERMISSION_METADATA[perm];
                      const isSelected = formData.permissions.includes(perm);
                      return (
                        <div 
                          key={perm}
                          onClick={() => handlePermissionToggle(perm)}
                          className={`p-3 rounded-xl border cursor-pointer transition flex items-start gap-3 ${
                            isSelected 
                              ? 'bg-neutral-900 text-white border-black' 
                              : 'bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400'
                          }`}
                        >
                          <div className={`mt-0.5 w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                            isSelected ? 'bg-emerald-400 border-emerald-400 text-black' : 'border-neutral-300'
                          }`}>
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <div>
                            <p className="text-xs font-bold">{meta.label}</p>
                            <p className={`text-[11px] mt-0.5 ${isSelected ? 'text-neutral-300' : 'text-neutral-500'}`}>
                              {meta.desc}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-neutral-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl text-xs font-semibold transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-black hover:bg-neutral-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
                >
                  <Check className="w-4 h-4" />
                  <span>Simpan Perubahan Admin</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

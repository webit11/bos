import React, { useState } from 'react';
import { 
  X, Building2, UserCheck, ShieldCheck, Mail, Phone, Calendar, Globe, 
  KeyRound, Send, AlertTriangle, FileText, Activity, CreditCard, Ticket, Check, RefreshCw
} from 'lucide-react';
import { useStateContext } from '../context/StateContext';
import { TenantCompany } from '../types';

interface TenantSummaryModalProps {
  tenant: TenantCompany;
  onClose: () => void;
}

export const TenantSummaryModal: React.FC<TenantSummaryModalProps> = ({ tenant, onClose }) => {
  const { 
    getTenantSummaryData, 
    resetTenantOwnerPassword, 
    sendTenantNotification,
    updateTenantStatus 
  } = useStateContext();

  const [activeTab, setActiveTab] = useState<'overview' | 'audit' | 'invoices' | 'tickets'>('overview');
  const [showNotificationForm, setShowNotificationForm] = useState(false);
  const [notifTitle, setNotifTitle] = useState('');
  const [notifContent, setNotifContent] = useState('');
  const [notifType, setNotifType] = useState<'info' | 'warning' | 'billing' | 'promotion'>('info');
  const [actionAlert, setActionAlert] = useState<{ type: 'success' | 'warning'; message: string } | null>(null);

  const summaryData = getTenantSummaryData(tenant.id);

  const showAlert = (type: 'success' | 'warning', message: string) => {
    setActionAlert({ type, message });
    setTimeout(() => setActionAlert(null), 4000);
  };

  const handleResetPassword = () => {
    if (window.confirm(`Kirimkan kata sandi sementara dan instruksi pemulihan ke owner personal email ${tenant.ownerEmail}?`)) {
      const res = resetTenantOwnerPassword(tenant.id);
      if (res.success) {
        showAlert('success', res.message);
      }
    }
  };

  const handleToggleStatus = () => {
    const newStatus = tenant.status === 'active' ? 'suspended' : 'active';
    const confirmMsg = newStatus === 'suspended' 
      ? `Apakah Anda yakin ingin MENANGGUHKAN (Suspend) tenant ${tenant.name}? Pengguna di tenant ini tidak akan bisa login sementara.` 
      : `Aktifkan kembali tenant ${tenant.name}?`;

    if (window.confirm(confirmMsg)) {
      updateTenantStatus(tenant.id, newStatus);
      showAlert('warning', `Status tenant berhasil diubah menjadi ${newStatus.toUpperCase()}`);
    }
  };

  const handleSendDirectNotification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitle.trim() || !notifContent.trim()) return;

    sendTenantNotification(tenant.id, notifTitle, notifContent, notifType);
    showAlert('success', `Pesan administratif berhasil terkirim ke owner ${tenant.ownerEmail}!`);
    setShowNotificationForm(false);
    setNotifTitle('');
    setNotifContent('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-neutral-100 overflow-hidden animate-in fade-in zoom-in duration-200">
        
        {/* Modal Header */}
        <div className="bg-neutral-900 text-white p-6 flex justify-between items-start border-b border-neutral-800">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center border border-white/10">
              <Building2 className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-extrabold">{tenant.name}</h2>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border ${
                  tenant.status === 'active' 
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' 
                    : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                }`}>
                  {tenant.status}
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5 flex items-center gap-2">
                <span>{tenant.subdomain}</span>
                <span>•</span>
                <span>Paket: <strong className="text-white">{tenant.planName}</strong></span>
              </p>
            </div>
          </div>

          <button onClick={onClose} className="p-1.5 text-neutral-400 hover:text-white hover:bg-white/10 rounded-xl transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Alert Banner */}
        {actionAlert && (
          <div className={`px-6 py-3 text-xs font-semibold flex items-center gap-2 border-b ${
            actionAlert.type === 'success' 
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
              : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}>
            <Check className="w-4 h-4 text-emerald-600" />
            <span>{actionAlert.message}</span>
          </div>
        )}

        {/* Quick Administrative Action Bar */}
        <div className="bg-neutral-50 px-6 py-3 border-b border-neutral-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button 
              onClick={handleResetPassword}
              className="px-3 py-1.5 bg-white border border-neutral-200 hover:border-black text-neutral-800 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-2xs"
            >
              <KeyRound className="w-3.5 h-3.5 text-amber-600" />
              <span>Reset Password Owner</span>
            </button>

            <button 
              onClick={() => setShowNotificationForm(!showNotificationForm)}
              className="px-3 py-1.5 bg-white border border-neutral-200 hover:border-black text-neutral-800 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-2xs"
            >
              <Send className="w-3.5 h-3.5 text-blue-600" />
              <span>Kirim Pesan Langsung</span>
            </button>
          </div>

          <button 
            onClick={handleToggleStatus}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-2xs border ${
              tenant.status === 'active' 
                ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100' 
                : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>{tenant.status === 'active' ? 'Tangguhkan (Suspend)' : 'Aktifkan Tenant'}</span>
          </button>
        </div>

        {/* Send Notification Sub-Form */}
        {showNotificationForm && (
          <div className="bg-blue-50/70 border-b border-blue-100 p-4 space-y-3">
            <div className="flex justify-between items-center">
              <h4 className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                <Send className="w-3.5 h-3.5 text-blue-600" />
                <span>Kirim Pesan Langsung ke Owner ({tenant.ownerEmail})</span>
              </h4>
              <button onClick={() => setShowNotificationForm(false)} className="text-xs font-semibold text-blue-700 hover:underline">Batal</button>
            </div>
            <form onSubmit={handleSendDirectNotification} className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input 
                  type="text" 
                  placeholder="Judul Pengumuman / Pesan"
                  required
                  value={notifTitle}
                  onChange={e => setNotifTitle(e.target.value)}
                  className="sm:col-span-2 px-3 py-1.5 bg-white border border-blue-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
                <select
                  value={notifType}
                  onChange={e => setNotifType(e.target.value as any)}
                  className="px-2 py-1.5 bg-white border border-blue-200 rounded-xl text-xs font-semibold text-neutral-800"
                >
                  <option value="info">Informasi Umum</option>
                  <option value="warning">Peringatan Akun</option>
                  <option value="billing">Tagihan & Billing</option>
                  <option value="promotion">Penawaran Upgrade</option>
                </select>
              </div>
              <textarea 
                rows={2}
                placeholder="Tulis instruksi atau pesan administratif untuk tenant..."
                required
                value={notifContent}
                onChange={e => setNotifContent(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-blue-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
              <div className="flex justify-end">
                <button type="submit" className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition shadow-xs">
                  Kirim Pesan Sekarang
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Modal Navigation Tabs */}
        <div className="bg-white border-b border-neutral-100 px-6 flex gap-6 text-xs font-bold text-neutral-500">
          <button 
            onClick={() => setActiveTab('overview')} 
            className={`py-3 border-b-2 transition ${activeTab === 'overview' ? 'border-black text-black' : 'border-transparent hover:text-neutral-800'}`}
          >
            Ringkasan Bisnis & Owner
          </button>
          <button 
            onClick={() => setActiveTab('audit')} 
            className={`py-3 border-b-2 transition ${activeTab === 'audit' ? 'border-black text-black' : 'border-transparent hover:text-neutral-800'}`}
          >
            Audit Logs Tenant ({summaryData?.recentAuditLogs.length || 0})
          </button>
          <button 
            onClick={() => setActiveTab('invoices')} 
            className={`py-3 border-b-2 transition ${activeTab === 'invoices' ? 'border-black text-black' : 'border-transparent hover:text-neutral-800'}`}
          >
            Riwayat Billing ({summaryData?.recentInvoices.length || 0})
          </button>
          <button 
            onClick={() => setActiveTab('tickets')} 
            className={`py-3 border-b-2 transition ${activeTab === 'tickets' ? 'border-black text-black' : 'border-transparent hover:text-neutral-800'}`}
          >
            Tiket Bantuan ({summaryData?.recentTickets.length || 0})
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Tenant vs Owner Card Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Tenant Company Info */}
                <div className="p-5 bg-neutral-50 rounded-2xl border border-neutral-200 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 border-b border-neutral-200 pb-2">
                    <Building2 className="w-4 h-4 text-emerald-600" />
                    <span>Informasi Perusahaan (Tenant)</span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-neutral-100">
                      <span className="text-neutral-500">Nama Bisnis:</span>
                      <strong className="text-neutral-900">{tenant.name}</strong>
                    </div>
                    <div className="flex justify-between py-1 border-b border-neutral-100">
                      <span className="text-neutral-500">Subdomain Sistem:</span>
                      <strong className="text-neutral-900 font-mono">{tenant.subdomain}</strong>
                    </div>
                    <div className="flex justify-between py-1 border-b border-neutral-100">
                      <span className="text-neutral-500">Paket Langganan:</span>
                      <strong className="text-emerald-700">{tenant.planName}</strong>
                    </div>
                    <div className="flex justify-between py-1 border-b border-neutral-100">
                      <span className="text-neutral-500">Tanggal Terdaftar:</span>
                      <span className="font-semibold text-neutral-800">{new Date(tenant.createdAt).toLocaleDateString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-neutral-500">Kadaluarsa Sistem:</span>
                      <span className="font-semibold text-neutral-800">{new Date(tenant.expiredAt).toLocaleDateString('id-ID')}</span>
                    </div>
                  </div>
                </div>

                {/* Tenant Owner User Account Info */}
                <div className="p-5 bg-neutral-50 rounded-2xl border border-neutral-200 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 border-b border-neutral-200 pb-2">
                    <UserCheck className="w-4 h-4 text-blue-600" />
                    <span>Informasi Akun Tenant Owner</span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-neutral-100">
                      <span className="text-neutral-500">Nama Lengkap Owner:</span>
                      <strong className="text-neutral-900">{tenant.ownerName}</strong>
                    </div>
                    <div className="flex justify-between py-1 border-b border-neutral-100">
                      <span className="text-neutral-500">Personal Email Owner:</span>
                      <strong className="text-blue-600 font-mono">{tenant.ownerEmail}</strong>
                    </div>
                    <div className="flex justify-between py-1 border-b border-neutral-100">
                      <span className="text-neutral-500">No. Telepon / WhatsApp:</span>
                      <span className="font-semibold text-neutral-800">{tenant.phone || '0812-3456-7890'}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-neutral-100">
                      <span className="text-neutral-500">Role Sistem:</span>
                      <strong className="text-purple-700">Tenant Owner (Super Admin Toko)</strong>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-neutral-500">Keamanan Privasi:</span>
                      <span className="text-emerald-700 font-bold">Terproteksi Sesuai Standard SaaS</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Aggregated Usage Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 bg-white rounded-2xl border border-neutral-200 text-center">
                  <p className="text-xs text-neutral-500 font-medium">Cabang Aktif</p>
                  <p className="text-xl font-extrabold text-neutral-900 mt-1">{summaryData?.totalBranches || 1}</p>
                </div>
                <div className="p-4 bg-white rounded-2xl border border-neutral-200 text-center">
                  <p className="text-xs text-neutral-500 font-medium">Staf Karyawan</p>
                  <p className="text-xl font-extrabold text-neutral-900 mt-1">{summaryData?.totalUsers || 1}</p>
                </div>
                <div className="p-4 bg-white rounded-2xl border border-neutral-200 text-center">
                  <p className="text-xs text-neutral-500 font-medium">Transaksi Bulan Ini</p>
                  <p className="text-xl font-extrabold text-neutral-900 mt-1">{summaryData?.totalOrders.toLocaleString('id-ID') || 0}</p>
                </div>
                <div className="p-4 bg-white rounded-2xl border border-neutral-200 text-center">
                  <p className="text-xs text-neutral-500 font-medium">Kapasitas Storage</p>
                  <p className="text-xl font-extrabold text-emerald-600 mt-1">{tenant.storageUsedGb} GB</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'audit' && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-neutral-800">Riwayat Audit Aktivitas Administratif Terkait Tenant Ini</h4>
              {summaryData?.recentAuditLogs.length === 0 ? (
                <div className="p-8 text-center bg-neutral-50 rounded-2xl border border-neutral-200 text-xs text-neutral-500">
                  Belum ada catatan audit khusus untuk tenant ini.
                </div>
              ) : (
                <div className="divide-y divide-neutral-100 border border-neutral-200 rounded-2xl overflow-hidden bg-white text-xs">
                  {summaryData?.recentAuditLogs.map(log => (
                    <div key={log.id} className="p-3.5 hover:bg-neutral-50 transition flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-neutral-900">{log.action}</span>
                          <span className="text-[10px] text-neutral-400">• {new Date(log.timestamp).toLocaleString('id-ID')}</span>
                        </div>
                        <p className="text-neutral-600 mt-0.5">{log.details}</p>
                      </div>
                      <span className="px-2 py-0.5 bg-neutral-100 text-neutral-700 text-[10px] font-bold rounded-md shrink-0">
                        {log.adminName}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'invoices' && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-neutral-800">Riwayat Faktur & Billing Tenant</h4>
              {summaryData?.recentInvoices.length === 0 ? (
                <div className="p-8 text-center bg-neutral-50 rounded-2xl border border-neutral-200 text-xs text-neutral-500">
                  Belum ada invoice billing tercatat.
                </div>
              ) : (
                <div className="divide-y divide-neutral-100 border border-neutral-200 rounded-2xl overflow-hidden bg-white text-xs">
                  {summaryData?.recentInvoices.map(inv => (
                    <div key={inv.id} className="p-3.5 hover:bg-neutral-50 transition flex items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-neutral-900">{inv.invoiceNumber} - {inv.planName}</p>
                        <p className="text-neutral-500 text-[11px] mt-0.5">Jatuh Tempo: {inv.dueDate}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-extrabold text-neutral-900">Rp {inv.amount.toLocaleString('id-ID')}</p>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold inline-block mt-0.5 ${
                          inv.status === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {inv.status.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'tickets' && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-neutral-800">Tiket Bantuan & Pelayanan Pelanggan</h4>
              {summaryData?.recentTickets.length === 0 ? (
                <div className="p-8 text-center bg-neutral-50 rounded-2xl border border-neutral-200 text-xs text-neutral-500">
                  Tenant ini belum mengajukan tiket dukungan.
                </div>
              ) : (
                <div className="divide-y divide-neutral-100 border border-neutral-200 rounded-2xl overflow-hidden bg-white text-xs">
                  {summaryData?.recentTickets.map(ticket => (
                    <div key={ticket.id} className="p-3.5 hover:bg-neutral-50 transition flex items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-neutral-900">#{ticket.ticketNumber} - {ticket.subject}</p>
                        <p className="text-neutral-500 text-[11px] mt-0.5">Oleh: {ticket.submittedByName}</p>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        ticket.status === 'open' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {ticket.status.toUpperCase()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-neutral-50 border-t border-neutral-100 flex justify-end">
          <button 
            onClick={onClose}
            className="px-5 py-2 bg-black hover:bg-neutral-800 text-white font-bold text-xs rounded-xl transition shadow-xs"
          >
            Tutup Ringkasan
          </button>
        </div>

      </div>
    </div>
  );
};

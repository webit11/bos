import React from 'react';
import {
  X,
  Megaphone,
  Sparkles,
  Wrench,
  Rocket,
  CreditCard,
  ShieldAlert,
  Tag,
  Info,
  Calendar,
  Clock,
  Pin,
  CheckSquare,
  Users,
  Eye,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Edit,
  Copy,
  Archive,
  Trash2,
  Building2,
  BarChart3,
  UserCheck,
  Send
} from 'lucide-react';
import { useStateContext } from '../context/StateContext';
import { Announcement } from '../types';
import { RefreshCw, AlertTriangle } from 'lucide-react';

interface AnnouncementDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  announcement: Announcement | null;
  onEdit: (announcement: Announcement) => void;
  onDuplicate: (announcement: Announcement) => void;
  onArchive: (id: string) => void;
  onDelete: (id: string) => void;
  onPublish: (id: string) => void;
}

const TYPE_CONFIGS: Record<string, { label: string; icon: any; color: string; bgTone: string }> = {
  feature_update: { label: 'Feature Update', icon: Sparkles, color: 'bg-purple-100 text-purple-800 border-purple-200', bgTone: 'from-purple-500/10 to-indigo-500/10' },
  new_release: { label: 'New Release', icon: Rocket, color: 'bg-emerald-100 text-emerald-800 border-emerald-200', bgTone: 'from-emerald-500/10 to-teal-500/10' },
  maintenance: { label: 'Maintenance', icon: Wrench, color: 'bg-amber-100 text-amber-800 border-amber-200', bgTone: 'from-amber-500/10 to-orange-500/10' },
  billing: { label: 'Billing & Plan', icon: CreditCard, color: 'bg-blue-100 text-blue-800 border-blue-200', bgTone: 'from-blue-500/10 to-cyan-500/10' },
  security_alert: { label: 'Security Alert', icon: ShieldAlert, color: 'bg-rose-100 text-rose-800 border-rose-200', bgTone: 'from-rose-500/10 to-red-500/10' },
  promotion: { label: 'Promotion', icon: Tag, color: 'bg-pink-100 text-pink-800 border-pink-200', bgTone: 'from-pink-500/10 to-rose-500/10' },
  info: { label: 'General Info', icon: Info, color: 'bg-slate-100 text-slate-800 border-slate-200', bgTone: 'from-slate-500/10 to-gray-500/10' }
};

export const AnnouncementDetailDrawer: React.FC<AnnouncementDetailDrawerProps> = ({
  isOpen,
  onClose,
  announcement,
  onEdit,
  onDuplicate,
  onArchive,
  onDelete,
  onPublish
}) => {
  const { tenants, users, retryFailedBroadcastDeliveries } = useStateContext();
  const [retryStatusMessage, setRetryStatusMessage] = React.useState<string | null>(null);

  const handleRetryFailed = () => {
    if (!announcement) return;
    const res = retryFailedBroadcastDeliveries(announcement.id);
    setRetryStatusMessage(res.message);
    setTimeout(() => setRetryStatusMessage(null), 4000);
  };

  if (!isOpen || !announcement) return null;

  const typeConfig = TYPE_CONFIGS[announcement.bannerType] || TYPE_CONFIGS.info;
  const TypeIcon = typeConfig.icon;

  // Calculate estimated total recipients
  let targetTenants = tenants;
  if (announcement.targetAudience === 'selected_plans' && announcement.targetPlans) {
    targetTenants = tenants.filter(t => announcement.targetPlans?.includes(t.planId));
  } else if ((announcement.targetAudience === 'individual_tenant' || announcement.targetAudience === 'specific_tenant') && announcement.targetTenantIds) {
    targetTenants = tenants.filter(t => announcement.targetTenantIds?.includes(t.id));
  } else if (announcement.targetTenantId) {
    targetTenants = tenants.filter(t => t.id === announcement.targetTenantId);
  }

  // Estimate total recipient users (each tenant has active users)
  const totalRecipientTenants = targetTenants.length;
  const totalRecipientUsers = targetTenants.reduce((acc, t) => acc + (t.activeUsersCount || 3), 0);

  const readCount = announcement.readCount || announcement.readLogs?.length || 0;
  const ackCount = announcement.acknowledgmentCount || announcement.readLogs?.filter(l => l.acknowledged).length || 0;
  
  const readRatePct = totalRecipientUsers > 0 ? Math.min(100, Math.round((readCount / totalRecipientUsers) * 100)) : 0;
  const ackRatePct = totalRecipientUsers > 0 ? Math.min(100, Math.round((ackCount / totalRecipientUsers) * 100)) : 0;
  const pendingReaders = Math.max(0, totalRecipientUsers - readCount);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-2xl h-full shadow-2xl border-l border-neutral-200 flex flex-col overflow-hidden">
        
        {/* Drawer Header */}
        <div className="p-6 border-b border-neutral-200 bg-neutral-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-600/30 text-purple-300 rounded-2xl border border-purple-500/30">
              <TypeIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${typeConfig.color}`}>
                  {typeConfig.label}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                  announcement.status === 'published' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                  announcement.status === 'scheduled' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                  announcement.status === 'archived' ? 'bg-neutral-500/20 text-neutral-300 border border-neutral-500/30' :
                  'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}>
                  {announcement.status}
                </span>
              </div>
              <h3 className="text-base font-extrabold tracking-tight mt-1 truncate max-w-md">
                {announcement.title}
              </h3>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close Drawer"
            className="p-2 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-xl transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 grow bg-neutral-50/50">
          
          {/* Quick Actions Toolbar */}
          <div className="flex items-center justify-between gap-2 p-3 bg-white rounded-2xl border border-neutral-200 shadow-xs">
            <div className="flex items-center gap-2">
              <button
                onClick={() => onEdit(announcement)}
                className="px-3 py-1.5 bg-purple-950 hover:bg-black text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-xs"
              >
                <Edit className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>

              <button
                onClick={() => onDuplicate(announcement)}
                className="px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold rounded-xl transition flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Duplikasi</span>
              </button>

              {announcement.status === 'draft' || announcement.status === 'scheduled' ? (
                <button
                  onClick={() => onPublish(announcement.id)}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Publikasikan</span>
                </button>
              ) : null}

              {announcement.status !== 'archived' && (
                <button
                  onClick={() => onArchive(announcement.id)}
                  className="px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-bold rounded-xl transition flex items-center gap-1.5"
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>Arsip</span>
                </button>
              )}
            </div>

            <button
              onClick={() => onDelete(announcement.id)}
              className="p-2 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          {/* 1. Analytics KPI Grid */}
          <div className="space-y-3">
            <h4 className="text-xs font-extrabold text-neutral-900 uppercase tracking-wider flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-purple-600" />
              <span>Statistik Pengiriman & Tingkat Keterbacaan</span>
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white p-3.5 rounded-2xl border border-neutral-200/80 shadow-xs space-y-1">
                <span className="text-[10px] text-neutral-500 font-semibold block">Total Penerima</span>
                <span className="text-xl font-black text-neutral-900">{totalRecipientUsers}</span>
                <span className="text-[10px] text-neutral-400 block font-medium">({totalRecipientTenants} Tenant)</span>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-neutral-200/80 shadow-xs space-y-1">
                <span className="text-[10px] text-neutral-500 font-semibold block">Telah Membaca</span>
                <span className="text-xl font-black text-purple-950">{readCount}</span>
                <span className="text-[10px] text-purple-700 font-bold block">{readRatePct}% Read Rate</span>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-neutral-200/80 shadow-xs space-y-1">
                <span className="text-[10px] text-neutral-500 font-semibold block">Konfirmasi Baca</span>
                <span className="text-xl font-black text-emerald-600">{ackCount}</span>
                <span className="text-[10px] text-emerald-600 font-bold block">{ackRatePct}% Ack Rate</span>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-neutral-200/80 shadow-xs space-y-1">
                <span className="text-[10px] text-neutral-500 font-semibold block">Pending / Unread</span>
                <span className="text-xl font-black text-amber-600">{pendingReaders}</span>
                <span className="text-[10px] text-neutral-400 block font-medium">Belum membuka</span>
              </div>
            </div>

            {/* Read Rate Progress Bar */}
            <div className="bg-white p-4 rounded-2xl border border-neutral-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-extrabold text-neutral-800">
                <span>Progress Keterbacaan Platform</span>
                <span>{readRatePct}% ({readCount} / {totalRecipientUsers} Pengguna)</span>
              </div>
              <div className="w-full bg-neutral-100 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-purple-950 h-full rounded-full transition-all duration-500"
                  style={{ width: `${readRatePct}%` }}
                ></div>
              </div>
            </div>
          </div>

          {/* 2. Full Content Preview Card */}
          <div className="bg-white p-6 rounded-3xl border border-neutral-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-purple-600" />
                <h4 className="text-xs font-extrabold text-neutral-900 uppercase">Konten Pengumuman Broadcast</h4>
              </div>

              {announcement.isSticky && (
                <span className="px-2.5 py-0.5 bg-amber-100 text-amber-800 border border-amber-200 rounded-full text-[10px] font-bold flex items-center gap-1">
                  <Pin className="w-3 h-3" />
                  <span>Pinned Sticky</span>
                </span>
              )}
            </div>

            {announcement.imageUrl && (
              <div className="w-full h-48 bg-neutral-100 rounded-2xl overflow-hidden border border-neutral-200">
                <img src={announcement.imageUrl} alt="Announcement Banner" className="w-full h-full object-cover" />
              </div>
            )}

            <div>
              <h3 className="text-base font-extrabold text-neutral-900">{announcement.title}</h3>
              {announcement.subtitle && (
                <p className="text-xs font-semibold text-purple-700 mt-1">{announcement.subtitle}</p>
              )}
            </div>

            <p className="text-xs text-neutral-600 font-medium leading-relaxed whitespace-pre-line">
              {announcement.content}
            </p>

            {/* Release Notes */}
            {announcement.releaseNotes && announcement.releaseNotes.length > 0 && (
              <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200 space-y-2">
                <h5 className="text-xs font-extrabold text-neutral-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                  <span>Highlight Rilis & Catatan Perubahan:</span>
                </h5>
                <ul className="space-y-1 text-xs text-neutral-700 font-medium pl-4 list-disc">
                  {announcement.releaseNotes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Video or Action Link */}
            {announcement.actionUrl && (
              <div className="pt-2">
                <a
                  href={announcement.actionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-purple-950 hover:bg-black text-white text-xs font-bold rounded-xl transition shadow-xs"
                >
                  <span>{announcement.actionText || 'Buka Tautan Terkait'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>

          {/* 3. Target Audience & System Meta */}
          <div className="bg-white p-5 rounded-3xl border border-neutral-200 shadow-xs space-y-3">
            <h4 className="text-xs font-extrabold text-neutral-900 uppercase flex items-center gap-1.5 border-b border-neutral-100 pb-2">
              <Building2 className="w-4 h-4 text-purple-600" />
              <span>Detail Target Audiens & Metadata</span>
            </h4>

            <div className="grid grid-cols-2 gap-4 text-xs font-medium text-neutral-600">
              <div>
                <span className="text-[10px] text-neutral-400 block font-semibold">Tipe Target Audiens</span>
                <span className="font-bold text-neutral-900 uppercase">{announcement.targetAudience}</span>
              </div>

              <div>
                <span className="text-[10px] text-neutral-400 block font-semibold">Target Peran Pengguna</span>
                <span className="font-bold text-purple-900 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200 inline-block text-[11px] mt-0.5">
                  {(announcement.targetRoles && announcement.targetRoles.length > 0
                    ? announcement.targetRoles
                    : ['superadmin', 'owner', 'manager']
                  ).map(r => r === 'superadmin' ? 'Super Admin' : r === 'owner' ? 'Owner' : r === 'manager' ? 'Manager' : r === 'cashier' ? 'Kasir' : 'Gudang').join(', ')}
                </span>
              </div>

              <div>
                <span className="text-[10px] text-neutral-400 block font-semibold">Pembuat</span>
                <span className="font-bold text-neutral-900">{announcement.createdByName}</span>
              </div>

              <div>
                <span className="text-[10px] text-neutral-400 block font-semibold">Tanggal Dipublikasikan</span>
                <span className="font-bold text-neutral-900">
                  {new Date(announcement.publishedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              <div>
                <span className="text-[10px] text-neutral-400 block font-semibold">Tanggal Expired</span>
                <span className="font-bold text-neutral-900">
                  {announcement.expiresAt ? new Date(announcement.expiresAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Tidak Ada (Permanen)'}
                </span>
              </div>
            </div>
          </div>

          {/* 3B. Multi-Channel Delivery Status & Retry Handling */}
          <div className="bg-white p-5 rounded-3xl border border-neutral-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
              <h4 className="text-xs font-extrabold text-neutral-900 uppercase flex items-center gap-1.5">
                <Send className="w-4 h-4 text-purple-600" />
                <span>Status Pengiriman Multi-Channel (Email & Push)</span>
              </h4>

              <button
                onClick={handleRetryFailed}
                className="px-3 py-1.5 bg-purple-950 hover:bg-black text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
              >
                <RefreshCw className="w-3.5 h-3.5 text-purple-300" />
                <span>Retry Pengiriman Gagal</span>
              </button>
            </div>

            {retryStatusMessage && (
              <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{retryStatusMessage}</span>
              </div>
            )}

            {announcement.deliveries && announcement.deliveries.length > 0 ? (
              <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                {announcement.deliveries.map((del) => (
                  <div key={del.id} className="flex items-center justify-between p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 text-xs">
                    <div>
                      <div className="font-bold text-neutral-900">{del.recipientName} ({del.recipientEmail})</div>
                      <div className="text-[10px] text-neutral-500 font-medium">{del.tenantName} • Channel: {del.channel.toUpperCase()}</div>
                    </div>

                    <div className="text-right">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                        del.status === 'delivered' || del.status === 'opened' ? 'bg-emerald-100 text-emerald-800' :
                        del.status === 'failed' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {del.status === 'failed' ? <AlertTriangle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                        {del.status.toUpperCase()}
                      </span>
                      {del.errorMessage && (
                        <span className="text-[10px] text-red-500 block font-medium mt-0.5">{del.errorMessage}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-neutral-400 font-medium italic text-center py-3">
                Pengiriman pesan diproses secara real-time melalui event dispatcher platform.
              </p>
            )}
          </div>

          {/* 4. Reader Logs / Audit Log List */}
          <div className="bg-white p-5 rounded-3xl border border-neutral-200 shadow-xs space-y-3">
            <h4 className="text-xs font-extrabold text-neutral-900 uppercase flex items-center gap-1.5 border-b border-neutral-100 pb-2">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              <span>Riwayat Pembaca & Konfirmasi Acknowledgment</span>
            </h4>

            {!announcement.readLogs || announcement.readLogs.length === 0 ? (
              <p className="text-xs text-neutral-400 font-medium italic text-center py-4">
                Belum ada aktivitas konfirmasi baca tercatat untuk pengumuman ini.
              </p>
            ) : (
              <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                {announcement.readLogs.map((log, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2.5 bg-neutral-50 rounded-xl border border-neutral-200 text-xs">
                    <div>
                      <div className="font-bold text-neutral-900">{log.userName}</div>
                      <div className="text-[10px] text-neutral-500 font-medium">{log.tenantName || 'Tenant Platform'} • {log.role || 'Staf'}</div>
                    </div>

                    <div className="text-right">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                        log.acknowledged ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {log.acknowledged ? <CheckCircle2 className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        {log.acknowledged ? 'Konfirmasi Read' : 'Terbaca'}
                      </span>
                      <span className="text-[10px] text-neutral-400 block mt-0.5">
                        {new Date(log.readAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-neutral-200 bg-white flex items-center justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold rounded-2xl transition"
          >
            Tutup Panel
          </button>
        </div>

      </div>
    </div>
  );
};

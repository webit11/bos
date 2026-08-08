import React, { useState } from 'react';
import {
  Megaphone,
  Sparkles,
  Wrench,
  Rocket,
  CreditCard,
  ShieldAlert,
  Tag,
  Info,
  X,
  Pin,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  Eye,
  Maximize2
} from 'lucide-react';
import { useStateContext } from '../context/StateContext';
import { Announcement } from '../types';

const TYPE_CONFIGS: Record<string, { label: string; icon: any; badgeClass: string; borderAccent: string }> = {
  feature_update: { label: 'Update', icon: Sparkles, badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/30', borderAccent: 'border-l-purple-500' },
  new_release: { label: 'Release', icon: Rocket, badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30', borderAccent: 'border-l-emerald-500' },
  maintenance: { label: 'Maintenance', icon: Wrench, badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/30', borderAccent: 'border-l-amber-500' },
  billing: { label: 'Billing', icon: CreditCard, badgeClass: 'bg-blue-500/20 text-blue-300 border-blue-500/30', borderAccent: 'border-l-blue-500' },
  security_alert: { label: 'Security', icon: ShieldAlert, badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/30', borderAccent: 'border-l-rose-500' },
  promotion: { label: 'Promo', icon: Tag, badgeClass: 'bg-pink-500/20 text-pink-300 border-pink-500/30', borderAccent: 'border-l-pink-500' },
  info: { label: 'Info', icon: Info, badgeClass: 'bg-slate-500/20 text-slate-300 border-slate-500/30', borderAccent: 'border-l-slate-500' }
};

export const TenantAnnouncementBanner: React.FC = () => {
  const { announcements, currentUser, acknowledgeAnnouncement } = useStateContext();
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);

  if (!currentUser || currentUser.role === 'superadmin') return null;

  const userTenantId = currentUser.tenantId || 'comp-1';
  const userPlanId = currentUser.planId || 'plan-pro';
  const userRole = currentUser.role;
  const isOperational = userRole === 'cashier' || userRole === 'warehouse';
  const now = new Date();

  // Filter active published announcements targeting this tenant & role
  const activeAnnouncements = announcements.filter(ann => {
    if (dismissedIds.includes(ann.id)) return false;
    if (ann.status !== 'published') return false;

    // Expiration check
    if (ann.expiresAt && new Date(ann.expiresAt) < now) return false;

    // Role targeting check
    const allowedRoles = ann.targetRoles && ann.targetRoles.length > 0
      ? ann.targetRoles
      : ['superadmin', 'owner', 'manager']; // Default allowed roles

    if (!allowedRoles.includes(userRole as any)) {
      return false;
    }

    // Operational users restriction: ONLY critical / maintenance / security_alert announcements
    if (isOperational) {
      const isCritical = ann.priority === 'critical' || ann.bannerType === 'maintenance' || ann.bannerType === 'security_alert';
      if (!isCritical) return false;
    }

    // Audience targeting check (Tenant / Plan)
    if (ann.targetAudience === 'all') return true;
    if (ann.targetAudience === 'selected_plans' && ann.targetPlans?.includes(userPlanId)) return true;
    if ((ann.targetAudience === 'individual_tenant' || ann.targetAudience === 'specific_tenant') && ann.targetTenantIds?.includes(userTenantId)) return true;
    if (ann.targetTenantId === userTenantId) return true;

    return false;
  }).sort((a, b) => {
    if (a.isSticky && !b.isSticky) return -1;
    if (!a.isSticky && b.isSticky) return 1;
    return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
  });

  if (activeAnnouncements.length === 0) return null;

  const currentAnn = activeAnnouncements[Math.min(currentIndex, activeAnnouncements.length - 1)] || activeAnnouncements[0];
  const typeObj = TYPE_CONFIGS[currentAnn.bannerType] || TYPE_CONFIGS.info;
  const IconComp = typeObj.icon;

  const isAcked = currentAnn.readLogs?.some(l => l.userId === currentUser.id && l.acknowledged);

  const handleAcknowledge = () => {
    acknowledgeAnnouncement(
      currentAnn.id,
      {
        id: currentUser.id,
        name: currentUser.name,
        tenantId: userTenantId,
        tenantName: currentUser.companyLegalName || 'Tenant Company',
        role: currentUser.role
      },
      true
    );
  };

  const handleDismiss = () => {
    setDismissedIds(prev => [...prev, currentAnn.id]);
    if (currentIndex >= activeAnnouncements.length - 1) {
      setCurrentIndex(0);
    }
  };

  // Operational users modal dialog (Cashier & Warehouse)
  if (isOperational) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
        <div className="bg-white rounded-3xl p-5 max-w-md w-full shadow-2xl border border-neutral-200 space-y-4 relative">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 bg-amber-100 text-amber-900 rounded-2xl shrink-0">
                <IconComp className="w-5 h-5 text-amber-800" />
              </div>
              <div>
                <span className="px-2.5 py-0.5 bg-amber-100 text-amber-900 rounded-full text-[10px] font-extrabold uppercase tracking-wide">
                  Pemberitahuan Operasional
                </span>
                <h3 className="text-sm font-extrabold text-neutral-900 mt-0.5 leading-snug">
                  {currentAnn.title}
                </h3>
              </div>
            </div>
            <button
              onClick={handleDismiss}
              aria-label="Tutup Notifikasi"
              className="p-1.5 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 rounded-xl transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-neutral-700 font-medium leading-relaxed bg-neutral-50 p-3 rounded-2xl border border-neutral-100">
            {currentAnn.content}
          </p>

          {currentAnn.releaseNotes && currentAnn.releaseNotes.length > 0 && (
            <ul className="space-y-1 text-xs text-neutral-600 font-medium pl-4 list-disc pt-1">
              {currentAnn.releaseNotes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          )}

          <div className="pt-1 flex items-center justify-end gap-2">
            <button
              onClick={() => {
                if (currentAnn.requireAcknowledgment && !isAcked) {
                  handleAcknowledge();
                }
                handleDismiss();
              }}
              className="w-full py-2.5 bg-neutral-900 hover:bg-black text-white text-xs font-bold rounded-xl transition shadow-xs flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Saya Paham & Lanjutkan Bekerja</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Collapsed Minimalist Bar
  if (isCollapsed) {
    return (
      <div className="w-full mb-3">
        <div className="bg-neutral-900 text-white rounded-2xl px-3.5 py-2 border border-neutral-800 shadow-xs flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Megaphone className="w-3.5 h-3.5 text-purple-400 shrink-0" />
            <span className="font-bold truncate text-neutral-200">
              {activeAnnouncements.length} Pengumuman Terkini Available
            </span>
            <span className="text-[10px] text-neutral-400 font-medium truncate hidden sm:inline">
              – {currentAnn.title}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setIsCollapsed(false)}
              className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold rounded-lg transition flex items-center gap-1"
            >
              <Maximize2 className="w-3 h-3" />
              <span>Tampilkan</span>
            </button>
            <button
              onClick={handleDismiss}
              aria-label="Tutup Banner"
              className="p-1 text-neutral-400 hover:text-white rounded-md transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Compact Slim SaaS Banner (~64-72px High) */}
      <div className="w-full mb-4">
        <div className={`bg-neutral-950 text-white rounded-2xl p-3 sm:px-4 sm:py-2.5 border border-neutral-800 shadow-xs relative overflow-hidden border-l-4 ${typeObj.borderAccent} transition-all duration-200`}>
          
          {/* Subtle Background Glow Accent (non-intrusive) */}
          <div className="absolute -right-6 -bottom-6 opacity-5 pointer-events-none">
            <IconComp className="w-32 h-32 text-white" />
          </div>

          <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
            
            {/* Left Content Group */}
            <div className="flex items-center gap-2.5 min-w-0 w-full sm:w-auto">
              {/* Type Badge */}
              <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider border shrink-0 flex items-center gap-1.5 ${typeObj.badgeClass}`}>
                <IconComp className="w-3.5 h-3.5" />
                <span>{typeObj.label}</span>
              </span>

              {/* Pinned Tag */}
              {currentAnn.isSticky && (
                <span className="px-2 py-0.5 bg-amber-400/20 text-amber-300 border border-amber-400/30 rounded-lg text-[9px] font-bold flex items-center gap-1 shrink-0">
                  <Pin className="w-2.5 h-2.5" />
                  <span>Pinned</span>
                </span>
              )}

              {/* Title & One-line Summary */}
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <h3 className="text-xs sm:text-sm font-extrabold text-white truncate max-w-xs sm:max-w-md lg:max-w-lg">
                  {currentAnn.title}
                </h3>
                {currentAnn.content && (
                  <span className="hidden lg:inline text-xs text-neutral-400 truncate max-w-xs font-normal border-l border-neutral-800 pl-2">
                    {currentAnn.content}
                  </span>
                )}
              </div>
            </div>

            {/* Right Action & Control Group */}
            <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto shrink-0 border-t sm:border-t-0 border-neutral-800/80 pt-2 sm:pt-0">
              
              {/* View Details Action Button */}
              <button
                onClick={() => setShowDetailModal(true)}
                className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-xs border border-white/10"
              >
                <Eye className="w-3.5 h-3.5 text-purple-300" />
                <span>Lihat Detail</span>
              </button>

              {/* Pagination & Dismiss Control Group */}
              <div className="flex items-center gap-1 bg-neutral-900 border border-neutral-800 p-1 rounded-xl">
                {activeAnnouncements.length > 1 && (
                  <>
                    <span className="text-[10px] font-mono font-extrabold text-neutral-400 px-1.5">
                      {currentIndex + 1}/{activeAnnouncements.length}
                    </span>
                    <button
                      onClick={() => setCurrentIndex(prev => (prev === 0 ? activeAnnouncements.length - 1 : prev - 1))}
                      aria-label="Previous Announcement"
                      className="p-1 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-lg transition"
                      title="Pengumuman Sebelumnya"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setCurrentIndex(prev => (prev === activeAnnouncements.length - 1 ? 0 : prev + 1))}
                      aria-label="Next Announcement"
                      className="p-1 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-lg transition"
                      title="Pengumuman Selanjutnya"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}

                <button
                  onClick={() => setIsCollapsed(true)}
                  aria-label="Collapse Banner"
                  className="p-1 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-lg transition ml-0.5"
                  title="Sembunyikan Sementara"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

            </div>

          </div>
        </div>
      </div>

      {/* Full Detail Modal Popup */}
      {showDetailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[85vh] overflow-hidden shadow-2xl border border-neutral-200 flex flex-col">
            
            {/* Modal Header */}
            <div className="p-5 bg-neutral-900 text-white flex items-center justify-between border-b border-neutral-800 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0 pr-2">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${typeObj.badgeClass}`}>
                  {typeObj.label}
                </span>
                {currentAnn.isSticky && (
                  <span className="px-2 py-0.5 bg-amber-400/20 text-amber-300 border border-amber-400/30 rounded-full text-[9px] font-extrabold flex items-center gap-1">
                    <Pin className="w-2.5 h-2.5" />
                    <span>Pinned</span>
                  </span>
                )}
                <h3 className="text-sm sm:text-base font-extrabold truncate text-white">
                  {currentAnn.title}
                </h3>
              </div>

              <button
                onClick={() => setShowDetailModal(false)}
                aria-label="Tutup Modal"
                className="p-1.5 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-xl transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content Body */}
            <div className="p-6 overflow-y-auto space-y-4 text-xs font-medium text-neutral-700">
              
              {currentAnn.subtitle && (
                <p className="text-xs font-bold text-purple-900 bg-purple-50 p-2.5 rounded-xl border border-purple-100">
                  {currentAnn.subtitle}
                </p>
              )}

              {currentAnn.imageUrl && (
                <div className="w-full h-48 bg-neutral-100 rounded-2xl overflow-hidden border border-neutral-200">
                  <img src={currentAnn.imageUrl} alt={currentAnn.title} className="w-full h-full object-cover" />
                </div>
              )}

              <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-100 space-y-2">
                <h4 className="text-[11px] font-extrabold text-neutral-900 uppercase tracking-wider">
                  Isi Pengumuman
                </h4>
                <p className="text-neutral-700 leading-relaxed whitespace-pre-line text-xs font-medium">
                  {currentAnn.content}
                </p>
              </div>

              {currentAnn.releaseNotes && currentAnn.releaseNotes.length > 0 && (
                <div className="p-4 bg-purple-50/50 rounded-2xl border border-purple-100/80 space-y-2">
                  <h4 className="text-[11px] font-extrabold text-purple-950 uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                    <span>Rilis & Perubahan Terkait</span>
                  </h4>
                  <ul className="space-y-1.5 text-xs text-neutral-800 font-medium pl-4 list-disc">
                    {currentAnn.releaseNotes.map((note, idx) => (
                      <li key={idx}>{note}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Action URL */}
              {currentAnn.actionUrl && (
                <div className="pt-2">
                  <a
                    href={currentAnn.actionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-neutral-900 hover:bg-black text-white text-xs font-bold rounded-xl transition shadow-xs"
                  >
                    <span>{currentAnn.actionText || 'Pelajari Lebih Lanjut'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              {/* Acknowledgment Section */}
              {currentAnn.requireAcknowledgment && (
                <div className="pt-3 border-t border-neutral-100 flex items-center justify-between">
                  {isAcked ? (
                    <span className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Anda Telah Mengonfirmasi Pengumuman Ini</span>
                    </span>
                  ) : (
                    <button
                      onClick={() => {
                        handleAcknowledge();
                        setShowDetailModal(false);
                      }}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition shadow-xs flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Saya Telah Membaca & Paham</span>
                    </button>
                  )}
                </div>
              )}

            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-neutral-50 border-t border-neutral-200 flex items-center justify-between shrink-0">
              <span className="text-[10px] text-neutral-400 font-mono">
                Dipublikasikan: {new Date(currentAnn.publishedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>

              <button
                onClick={() => setShowDetailModal(false)}
                className="px-4 py-2 bg-neutral-900 hover:bg-black text-white text-xs font-bold rounded-xl transition"
              >
                Tutup Detail
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
};

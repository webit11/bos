import React, { useState, useMemo } from 'react';
import {
  Megaphone,
  Plus,
  Search,
  Filter,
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
  Edit,
  Copy,
  Archive,
  Trash2,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  CheckCircle2,
  AlertTriangle,
  Send,
  Layers,
  BarChart3,
  SlidersHorizontal,
  Building2,
  UserCheck
} from 'lucide-react';
import { useStateContext } from '../context/StateContext';
import { Announcement } from '../types';
import { AnnouncementEditorModal } from './AnnouncementEditorModal';
import { AnnouncementDetailDrawer } from './AnnouncementDetailDrawer';

const TYPE_CONFIGS: Record<string, { label: string; icon: any; color: string; bgTone: string }> = {
  feature_update: { label: 'Feature Update', icon: Sparkles, color: 'bg-purple-100 text-purple-800 border-purple-200', bgTone: 'from-purple-500/10 to-indigo-500/10' },
  new_release: { label: 'New Release', icon: Rocket, color: 'bg-emerald-100 text-emerald-800 border-emerald-200', bgTone: 'from-emerald-500/10 to-teal-500/10' },
  maintenance: { label: 'Maintenance', icon: Wrench, color: 'bg-amber-100 text-amber-800 border-amber-200', bgTone: 'from-amber-500/10 to-orange-500/10' },
  billing: { label: 'Billing & Plan', icon: CreditCard, color: 'bg-blue-100 text-blue-800 border-blue-200', bgTone: 'from-blue-500/10 to-cyan-500/10' },
  security_alert: { label: 'Security Alert', icon: ShieldAlert, color: 'bg-rose-100 text-rose-800 border-rose-200', bgTone: 'from-rose-500/10 to-red-500/10' },
  promotion: { label: 'Promotion', icon: Tag, color: 'bg-pink-100 text-pink-800 border-pink-200', bgTone: 'from-pink-500/10 to-rose-500/10' },
  info: { label: 'General Info', icon: Info, color: 'bg-slate-100 text-slate-800 border-slate-200', bgTone: 'from-slate-500/10 to-gray-500/10' }
};

export const BroadcastAnnouncementCenter: React.FC = () => {
  const {
    announcements,
    tenants,
    subscriptionPlans,
    deleteAnnouncement,
    duplicateAnnouncement,
    publishAnnouncement,
    archiveAnnouncement
  } = useStateContext();

  // Search & Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedAudience, setSelectedAudience] = useState<string>('all');
  const [selectedPriority, setSelectedPriority] = useState<string>('all');

  // Pagination State
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Modal / Drawer States
  const [editorModalOpen, setEditorModalOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<'create' | 'edit' | 'duplicate'>('create');
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);

  const [detailDrawerOpen, setDetailDrawerOpen] = useState(false);
  const [selectedAnnouncementForDetail, setSelectedAnnouncementForDetail] = useState<Announcement | null>(null);

  // Computed KPI Metrics
  const totalCount = announcements.length;
  const publishedCount = announcements.filter(a => a.status === 'published').length;
  const scheduledCount = announcements.filter(a => a.status === 'scheduled').length;
  const draftCount = announcements.filter(a => a.status === 'draft').length;
  const archivedCount = announcements.filter(a => a.status === 'archived').length;

  const totalReads = announcements.reduce((sum, a) => sum + (a.readCount || a.readLogs?.length || 0), 0);
  const totalAcks = announcements.reduce((sum, a) => sum + (a.acknowledgmentCount || a.readLogs?.filter(l => l.acknowledged).length || 0), 0);
  
  // Total target users count estimation across all tenants
  const totalPlatformUsers = tenants.reduce((sum, t) => sum + (t.activeUsersCount || 3), 0);
  const avgReadRatePct = totalPlatformUsers > 0 ? Math.min(100, Math.round((totalReads / (totalPlatformUsers * Math.max(1, publishedCount))) * 100)) : 0;

  // Filtered Announcements
  const filteredAnnouncements = useMemo(() => {
    return announcements.filter(ann => {
      // Check keyword
      const matchesSearch =
        searchTerm === '' ||
        ann.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ann.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (ann.subtitle && ann.subtitle.toLowerCase().includes(searchTerm.toLowerCase()));

      // Check Type
      const matchesType = selectedType === 'all' || ann.bannerType === selectedType;

      // Check Status
      const isExpired = ann.expiresAt && new Date(ann.expiresAt) < new Date();
      let matchesStatus = true;
      if (selectedStatus === 'expired') {
        matchesStatus = !!isExpired;
      } else if (selectedStatus !== 'all') {
        matchesStatus = ann.status === selectedStatus && !isExpired;
      }

      // Check Audience
      const matchesAudience = selectedAudience === 'all' || ann.targetAudience === selectedAudience;

      // Check Priority
      const matchesPriority = selectedPriority === 'all' || (ann.priority || 'medium') === selectedPriority;

      return matchesSearch && matchesType && matchesStatus && matchesAudience && matchesPriority;
    });
  }, [announcements, searchTerm, selectedType, selectedStatus, selectedAudience, selectedPriority]);

  // Sort: Sticky first, then newest publishedAt
  const sortedAnnouncements = useMemo(() => {
    return [...filteredAnnouncements].sort((a, b) => {
      if (a.isSticky && !b.isSticky) return -1;
      if (!a.isSticky && b.isSticky) return 1;
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });
  }, [filteredAnnouncements]);

  // Pagination Math
  const totalPages = Math.ceil(sortedAnnouncements.length / pageSize) || 1;
  const paginatedAnnouncements = useMemo(() => {
    const startIdx = (currentPage - 1) * pageSize;
    return sortedAnnouncements.slice(startIdx, startIdx + pageSize);
  }, [sortedAnnouncements, currentPage, pageSize]);

  // Handlers
  const handleOpenCreateModal = () => {
    setEditingAnnouncement(null);
    setEditorMode('create');
    setEditorModalOpen(true);
  };

  const handleOpenEditModal = (ann: Announcement, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingAnnouncement(ann);
    setEditorMode('edit');
    setEditorModalOpen(true);
  };

  const handleOpenDuplicateModal = (ann: Announcement, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingAnnouncement(ann);
    setEditorMode('duplicate');
    setEditorModalOpen(true);
  };

  const handleOpenDetailDrawer = (ann: Announcement) => {
    setSelectedAnnouncementForDetail(ann);
    setDetailDrawerOpen(true);
  };

  const handleDelete = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (confirm('Apakah Anda yakin ingin menghapus pengumuman ini secara permanen?')) {
      deleteAnnouncement(id);
      if (selectedAnnouncementForDetail?.id === id) {
        setDetailDrawerOpen(false);
      }
    }
  };

  const handleArchive = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    archiveAnnouncement(id);
  };

  const handlePublish = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    publishAnnouncement(id);
  };

  // Helper for Audience label format
  const renderAudienceLabel = (ann: Announcement) => {
    const roles = ann.targetRoles && ann.targetRoles.length > 0 ? ann.targetRoles : ['superadmin', 'owner', 'manager'];
    const hasOps = roles.includes('cashier') || roles.includes('warehouse');

    let audienceBadge = null;
    if (ann.targetAudience === 'all') {
      audienceBadge = (
        <span className="px-2 py-0.5 bg-purple-50 text-purple-800 border border-purple-200 rounded-full text-[10px] font-bold inline-flex items-center gap-1">
          <Building2 className="w-3 h-3" />
          <span>Semua Tenant</span>
        </span>
      );
    } else if (ann.targetAudience === 'selected_plans' && ann.targetPlans) {
      const planNames = subscriptionPlans.filter(p => ann.targetPlans?.includes(p.id)).map(p => p.name).join(', ');
      audienceBadge = (
        <span className="px-2 py-0.5 bg-blue-50 text-blue-800 border border-blue-200 rounded-full text-[10px] font-bold inline-flex items-center gap-1">
          <Layers className="w-3 h-3" />
          <span>Paket: {planNames || 'Spesifik'}</span>
        </span>
      );
    } else if ((ann.targetAudience === 'individual_tenant' || ann.targetAudience === 'specific_tenant') && ann.targetTenantIds) {
      const tenantNames = tenants.filter(t => ann.targetTenantIds?.includes(t.id)).map(t => t.name).slice(0, 2).join(', ');
      const extraCount = (ann.targetTenantIds?.length || 0) - 2;
      audienceBadge = (
        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-[10px] font-bold inline-flex items-center gap-1">
          <Building2 className="w-3 h-3" />
          <span>{tenantNames} {extraCount > 0 ? `+${extraCount}` : ''}</span>
        </span>
      );
    } else {
      audienceBadge = (
        <span className="px-2 py-0.5 bg-neutral-100 text-neutral-700 rounded-full text-[10px] font-bold">
          {ann.targetAudience}
        </span>
      );
    }

    const roleText = roles.length === 5 
      ? 'Semua Peran' 
      : roles.map(r => r === 'superadmin' ? 'Admin' : r === 'owner' ? 'Owner' : r === 'manager' ? 'Manager' : r === 'cashier' ? 'Kasir' : 'Gudang').join(', ');

    return (
      <div className="flex flex-col gap-1 items-start">
        {audienceBadge}
        <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
          hasOps 
            ? 'bg-amber-50 text-amber-800 border-amber-200' 
            : 'bg-neutral-100 text-neutral-700 border-neutral-200'
        }`}>
          Peran: {roleText}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-6 w-full">
      
      {/* 1. Header & KPI Statistics Deck */}
      <div className="bg-white p-6 rounded-3xl border border-neutral-200/90 shadow-xs space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-purple-950 text-white rounded-xl">
                <Megaphone className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-extrabold text-neutral-900 tracking-tight">
                Pusat Manajemen Broadcast Pengumuman System
              </h2>
            </div>
            <p className="text-xs text-neutral-500 font-medium mt-1">
              Kelola rilis fitur baru, jadwal pemeliharaan server, pengumuman tagihan, serta konfirmasi baca secara terpusat untuk seluruh tenant platform.
            </p>
          </div>

          <button
            onClick={handleOpenCreateModal}
            className="px-5 py-3 bg-purple-950 hover:bg-black text-white rounded-2xl text-xs font-extrabold flex items-center justify-center gap-2 transition shadow-md shrink-0 hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Pengumuman Baru</span>
          </button>
        </div>

        {/* KPI Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 border-t border-neutral-100">
          <div className="bg-neutral-50 p-3.5 rounded-2xl border border-neutral-200/80 space-y-1">
            <span className="text-[10px] font-bold text-neutral-500 uppercase block">Total Pengumuman</span>
            <span className="text-2xl font-black text-neutral-900">{totalCount}</span>
            <span className="text-[10px] text-neutral-400 font-medium block">Tercatat di sistem</span>
          </div>

          <div className="bg-emerald-50/60 p-3.5 rounded-2xl border border-emerald-200/80 space-y-1">
            <span className="text-[10px] font-bold text-emerald-800 uppercase block">Aktif Dipublikasi</span>
            <span className="text-2xl font-black text-emerald-950">{publishedCount}</span>
            <span className="text-[10px] text-emerald-700 font-bold block">Tampil di dashboard</span>
          </div>

          <div className="bg-blue-50/60 p-3.5 rounded-2xl border border-blue-200/80 space-y-1">
            <span className="text-[10px] font-bold text-blue-800 uppercase block">Terjadwal (Scheduled)</span>
            <span className="text-2xl font-black text-blue-950">{scheduledCount}</span>
            <span className="text-[10px] text-blue-700 font-bold block">Menunggu waktu tayang</span>
          </div>

          <div className="bg-amber-50/60 p-3.5 rounded-2xl border border-amber-200/80 space-y-1">
            <span className="text-[10px] font-bold text-amber-800 uppercase block">Draft & Arsip</span>
            <span className="text-2xl font-black text-amber-950">{draftCount + archivedCount}</span>
            <span className="text-[10px] text-amber-700 font-medium block">{draftCount} Draft • {archivedCount} Arsip</span>
          </div>

          <div className="bg-purple-50/60 p-3.5 rounded-2xl border border-purple-200/80 space-y-1">
            <span className="text-[10px] font-bold text-purple-800 uppercase block">Total Pembaca</span>
            <span className="text-2xl font-black text-purple-950">{totalReads}</span>
            <span className="text-[10px] text-purple-700 font-bold block">{avgReadRatePct}% Avg Read Rate</span>
          </div>

          <div className="bg-rose-50/60 p-3.5 rounded-2xl border border-rose-200/80 space-y-1">
            <span className="text-[10px] font-bold text-rose-800 uppercase block">Konfirmasi (Ack)</span>
            <span className="text-2xl font-black text-rose-950">{totalAcks}</span>
            <span className="text-[10px] text-rose-700 font-bold block">Telah konfirmasi baca</span>
          </div>
        </div>
      </div>

      {/* 2. Control Toolbar (Search, Filters, Rows selector) */}
      <div className="bg-white p-4 rounded-3xl border border-neutral-200/90 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-3">
          
          {/* Search Bar */}
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              placeholder="Cari judul atau isi pengumuman..."
              className="w-full pl-10 pr-4 py-2 bg-neutral-50 border border-neutral-200 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
            />
          </div>

          {/* Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            {/* Filter Type */}
            <select
              value={selectedType}
              onChange={e => { setSelectedType(e.target.value); setCurrentPage(1); }}
              className="px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-2xl text-xs font-bold text-neutral-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="all">Semua Tipe</option>
              <option value="feature_update">Feature Update</option>
              <option value="new_release">New Release</option>
              <option value="maintenance">Maintenance</option>
              <option value="billing">Billing & Plan</option>
              <option value="security_alert">Security Alert</option>
              <option value="promotion">Promotion</option>
              <option value="info">General Info</option>
            </select>

            {/* Filter Status */}
            <select
              value={selectedStatus}
              onChange={e => { setSelectedStatus(e.target.value); setCurrentPage(1); }}
              className="px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-2xl text-xs font-bold text-neutral-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="all">Semua Status</option>
              <option value="published">Published</option>
              <option value="scheduled">Scheduled</option>
              <option value="draft">Draft</option>
              <option value="expired">Expired</option>
              <option value="archived">Archived</option>
            </select>

            {/* Filter Priority */}
            <select
              value={selectedPriority}
              onChange={e => { setSelectedPriority(e.target.value); setCurrentPage(1); }}
              className="px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-2xl text-xs font-bold text-neutral-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="all">Semua Prioritas</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            {/* Page Size Selector */}
            <div className="flex items-center gap-1.5 ml-auto lg:ml-0 text-xs font-semibold text-neutral-500">
              <span>Tampilkan:</span>
              <select
                value={pageSize}
                onChange={e => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
                className="px-2.5 py-1.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-bold text-neutral-800"
              >
                <option value={10}>10 Baris</option>
                <option value={25}>25 Baris</option>
                <option value={50}>50 Baris</option>
              </select>
            </div>
          </div>

        </div>
      </div>

      {/* 3. Announcements Data Table */}
      <div className="bg-white rounded-3xl border border-neutral-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-neutral-900 text-white text-[11px] font-extrabold uppercase tracking-wider">
                <th className="py-4 px-5">Pengumuman & Judul</th>
                <th className="py-4 px-4">Tipe & Kategori</th>
                <th className="py-4 px-4">Target Audiens</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 px-4">Tanggal Publikasi / Expired</th>
                <th className="py-4 px-4 text-center">Statistik</th>
                <th className="py-4 px-5 text-right">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-neutral-100 text-xs font-medium text-neutral-800">
              {paginatedAnnouncements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-neutral-400 font-medium">
                    <Megaphone className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
                    <p>Tidak ada pengumuman broadcast yang cocok dengan filter pencarian.</p>
                  </td>
                </tr>
              ) : (
                paginatedAnnouncements.map(ann => {
                  const typeObj = TYPE_CONFIGS[ann.bannerType] || TYPE_CONFIGS.info;
                  const IconComp = typeObj.icon;
                  const isExpired = ann.expiresAt && new Date(ann.expiresAt) < new Date();

                  return (
                    <tr
                      key={ann.id}
                      onClick={() => handleOpenDetailDrawer(ann)}
                      className="hover:bg-purple-50/30 transition cursor-pointer group"
                    >
                      {/* Title & Sticky */}
                      <td className="py-4 px-5">
                        <div className="flex items-start gap-2.5 max-w-sm">
                          {ann.isSticky && (
                            <span title="Pinned Sticky Announcement" className="p-1 bg-amber-100 text-amber-800 rounded-md shrink-0 mt-0.5">
                              <Pin className="w-3.5 h-3.5" />
                            </span>
                          )}

                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-neutral-900 group-hover:text-purple-950 transition line-clamp-1">
                                {ann.title}
                              </span>

                              {ann.priority === 'critical' && (
                                <span className="px-1.5 py-0.5 bg-rose-100 text-rose-800 rounded text-[9px] font-black uppercase shrink-0">
                                  CRITICAL
                                </span>
                              )}
                            </div>

                            <p className="text-[11px] text-neutral-500 line-clamp-1 mt-0.5">
                              {ann.subtitle || ann.content}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Type Badge */}
                      <td className="py-4 px-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase border inline-flex items-center gap-1.5 ${typeObj.color}`}>
                          <IconComp className="w-3 h-3" />
                          <span>{typeObj.label}</span>
                        </span>
                      </td>

                      {/* Target Audience */}
                      <td className="py-4 px-4">
                        {renderAudienceLabel(ann)}
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase inline-flex items-center gap-1 ${
                          isExpired ? 'bg-neutral-100 text-neutral-500 border border-neutral-200' :
                          ann.status === 'published' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                          ann.status === 'scheduled' ? 'bg-blue-100 text-blue-800 border border-blue-200' :
                          ann.status === 'archived' ? 'bg-neutral-200 text-neutral-700' :
                          'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            isExpired ? 'bg-neutral-400' :
                            ann.status === 'published' ? 'bg-emerald-600' :
                            ann.status === 'scheduled' ? 'bg-blue-600' : 'bg-amber-600'
                          }`}></span>
                          <span>{isExpired ? 'Expired' : ann.status}</span>
                        </span>
                      </td>

                      {/* Dates */}
                      <td className="py-4 px-4 text-neutral-600 text-[11px]">
                        <div>
                          <span className="font-bold text-neutral-800 block">
                            {new Date(ann.publishedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </span>
                          <span className="text-[10px] text-neutral-400 block">
                            {ann.expiresAt ? `Exp: ${new Date(ann.expiresAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}` : 'Tanpa Expired'}
                          </span>
                        </div>
                      </td>

                      {/* Read Statistics */}
                      <td className="py-4 px-4 text-center">
                        <div className="inline-flex items-center gap-2">
                          <span className="px-2 py-0.5 bg-purple-100 text-purple-900 font-bold rounded-md text-[10px]">
                            {ann.readCount || ann.readLogs?.length || 0} Reads
                          </span>

                          {ann.requireAcknowledgment && (
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-900 font-bold rounded-md text-[10px]">
                              {ann.acknowledgmentCount || 0} Ack
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-5 text-right" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenDetailDrawer(ann)}
                            title="Lihat Detail & Analitik"
                            className="p-1.5 text-neutral-500 hover:text-purple-950 hover:bg-purple-100 rounded-lg transition"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <button
                            onClick={e => handleOpenEditModal(ann, e)}
                            title="Edit Pengumuman"
                            className="p-1.5 text-neutral-500 hover:text-purple-950 hover:bg-purple-100 rounded-lg transition"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          <button
                            onClick={e => handleOpenDuplicateModal(ann, e)}
                            title="Duplikasi"
                            className="p-1.5 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg transition"
                          >
                            <Copy className="w-4 h-4" />
                          </button>

                          <button
                            onClick={e => handleDelete(ann.id, e)}
                            title="Hapus"
                            className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 4. Pagination Footer */}
        <div className="p-4 bg-neutral-50 border-t border-neutral-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-semibold text-neutral-600">
          <div>
            Menampilkan <strong className="text-neutral-900">{sortedAnnouncements.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}</strong> sampai{' '}
            <strong className="text-neutral-900">{Math.min(currentPage * pageSize, sortedAnnouncements.length)}</strong> dari{' '}
            <strong className="text-neutral-900">{sortedAnnouncements.length}</strong> pengumuman
          </div>

          <div className="flex items-center gap-1.5">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              className="p-2 bg-white border border-neutral-200 rounded-xl text-neutral-700 hover:bg-neutral-100 disabled:opacity-40 disabled:hover:bg-white transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="px-3 py-1 bg-white border border-neutral-200 rounded-xl font-bold text-neutral-900">
              Halaman {currentPage} dari {totalPages}
            </span>

            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              className="p-2 bg-white border border-neutral-200 rounded-xl text-neutral-700 hover:bg-neutral-100 disabled:opacity-40 disabled:hover:bg-white transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Editor Modal */}
      <AnnouncementEditorModal
        isOpen={editorModalOpen}
        onClose={() => setEditorModalOpen(false)}
        announcementToEdit={editingAnnouncement}
        initialMode={editorMode}
      />

      {/* Detail Drawer */}
      <AnnouncementDetailDrawer
        isOpen={detailDrawerOpen}
        onClose={() => setDetailDrawerOpen(false)}
        announcement={selectedAnnouncementForDetail}
        onEdit={ann => handleOpenEditModal(ann)}
        onDuplicate={ann => handleOpenDuplicateModal(ann)}
        onArchive={id => handleArchive(id)}
        onDelete={id => handleDelete(id)}
        onPublish={id => handlePublish(id)}
      />

    </div>
  );
};

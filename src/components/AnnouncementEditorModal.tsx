import React, { useState, useEffect } from 'react';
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
  Image as ImageIcon,
  Video,
  ExternalLink,
  Plus,
  Trash2,
  Eye,
  Check,
  Send,
  Save,
  AlertTriangle,
  Building2,
  Layers,
  FileText
} from 'lucide-react';
import { useStateContext } from '../context/StateContext';
import { Announcement } from '../types';

interface AnnouncementEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  announcementToEdit?: Announcement | null;
  initialMode?: 'create' | 'edit' | 'duplicate';
}

const ANNOUNCEMENT_TYPES = [
  { id: 'feature_update', label: 'Feature Update', icon: Sparkles, color: 'bg-purple-100 text-purple-800 border-purple-200', bgTone: 'from-purple-500/10 to-indigo-500/10' },
  { id: 'new_release', label: 'New Release', icon: Rocket, color: 'bg-emerald-100 text-emerald-800 border-emerald-200', bgTone: 'from-emerald-500/10 to-teal-500/10' },
  { id: 'maintenance', label: 'Maintenance', icon: Wrench, color: 'bg-amber-100 text-amber-800 border-amber-200', bgTone: 'from-amber-500/10 to-orange-500/10' },
  { id: 'billing', label: 'Billing & Plan', icon: CreditCard, color: 'bg-blue-100 text-blue-800 border-blue-200', bgTone: 'from-blue-500/10 to-cyan-500/10' },
  { id: 'security_alert', label: 'Security Alert', icon: ShieldAlert, color: 'bg-rose-100 text-rose-800 border-rose-200', bgTone: 'from-rose-500/10 to-red-500/10' },
  { id: 'promotion', label: 'Promotion', icon: Tag, color: 'bg-pink-100 text-pink-800 border-pink-200', bgTone: 'from-pink-500/10 to-rose-500/10' },
  { id: 'info', label: 'General Info', icon: Info, color: 'bg-slate-100 text-slate-800 border-slate-200', bgTone: 'from-slate-500/10 to-gray-500/10' }
];

const PRIORITIES = [
  { id: 'low', label: 'Low', color: 'bg-slate-100 text-slate-700 border-slate-200' },
  { id: 'medium', label: 'Medium', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  { id: 'high', label: 'High', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  { id: 'critical', label: 'Critical', color: 'bg-rose-100 text-rose-800 border-rose-200' }
];

export const AnnouncementEditorModal: React.FC<AnnouncementEditorModalProps> = ({
  isOpen,
  onClose,
  announcementToEdit,
  initialMode = 'create'
}) => {
  const { tenants, subscriptionPlans, addAnnouncement, updateAnnouncement } = useStateContext();

  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor');

  // Form State
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [content, setContent] = useState('');
  const [bannerType, setBannerType] = useState<Announcement['bannerType']>('feature_update');
  const [targetAudience, setTargetAudience] = useState<Announcement['targetAudience']>('all');
  const [selectedRoles, setSelectedRoles] = useState<string[]>(['superadmin', 'owner', 'manager']);
  const [selectedTenantIds, setSelectedTenantIds] = useState<string[]>([]);
  const [selectedPlans, setSelectedPlans] = useState<string[]>([]);
  const [priority, setPriority] = useState<Announcement['priority']>('medium');
  const [status, setStatus] = useState<Announcement['status']>('published');
  
  const [publishedAt, setPublishedAt] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  
  const [isSticky, setIsSticky] = useState(false);
  const [requireAcknowledgment, setRequireAcknowledgment] = useState(false);
  
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [actionUrl, setActionUrl] = useState('');
  const [actionText, setActionText] = useState('');
  const [releaseNotes, setReleaseNotes] = useState<string[]>([]);
  const [newReleaseNote, setNewReleaseNote] = useState('');

  useEffect(() => {
    if (announcementToEdit) {
      setTitle(initialMode === 'duplicate' ? `${announcementToEdit.title} (Salinan)` : announcementToEdit.title || '');
      setSubtitle(announcementToEdit.subtitle || '');
      setContent(announcementToEdit.content || '');
      setBannerType(announcementToEdit.bannerType || 'feature_update');
      setTargetAudience(announcementToEdit.targetAudience || 'all');
      setSelectedRoles(announcementToEdit.targetRoles && announcementToEdit.targetRoles.length > 0 ? announcementToEdit.targetRoles : ['superadmin', 'owner', 'manager']);
      setSelectedTenantIds(announcementToEdit.targetTenantIds || (announcementToEdit.targetTenantId ? [announcementToEdit.targetTenantId] : []));
      setSelectedPlans(announcementToEdit.targetPlans || []);
      setPriority(announcementToEdit.priority || 'medium');
      setStatus(initialMode === 'duplicate' ? 'draft' : announcementToEdit.status || 'published');
      
      const now = new Date().toISOString().slice(0, 16);
      setPublishedAt(announcementToEdit.publishedAt ? new Date(announcementToEdit.publishedAt).toISOString().slice(0, 16) : now);
      setScheduledAt(announcementToEdit.scheduledAt ? new Date(announcementToEdit.scheduledAt).toISOString().slice(0, 16) : '');
      setExpiresAt(announcementToEdit.expiresAt ? new Date(announcementToEdit.expiresAt).toISOString().slice(0, 16) : '');
      
      setIsSticky(!!announcementToEdit.isSticky);
      setRequireAcknowledgment(!!announcementToEdit.requireAcknowledgment);
      setImageUrl(announcementToEdit.imageUrl || '');
      setVideoUrl(announcementToEdit.videoUrl || '');
      setActionUrl(announcementToEdit.actionUrl || '');
      setActionText(announcementToEdit.actionText || '');
      setReleaseNotes(announcementToEdit.releaseNotes || []);
    } else {
      // Reset form
      const now = new Date().toISOString().slice(0, 16);
      setTitle('');
      setSubtitle('');
      setContent('');
      setBannerType('feature_update');
      setTargetAudience('all');
      setSelectedRoles(['superadmin', 'owner', 'manager']);
      setSelectedTenantIds([]);
      setSelectedPlans([]);
      setPriority('medium');
      setStatus('published');
      setPublishedAt(now);
      setScheduledAt('');
      setExpiresAt('');
      setIsSticky(false);
      setRequireAcknowledgment(false);
      setImageUrl('');
      setVideoUrl('');
      setActionUrl('');
      setActionText('');
      setReleaseNotes([]);
    }
  }, [announcementToEdit, initialMode, isOpen]);

  if (!isOpen) return null;

  const handleAddReleaseNote = () => {
    if (!newReleaseNote.trim()) return;
    setReleaseNotes([...releaseNotes, newReleaseNote.trim()]);
    setNewReleaseNote('');
  };

  const handleRemoveReleaseNote = (index: number) => {
    setReleaseNotes(releaseNotes.filter((_, i) => i !== index));
  };

  const handleSubmit = (finalStatus?: Announcement['status']) => {
    if (!title.trim() || !content.trim()) {
      alert('Judul dan isi pengumuman wajib diisi.');
      return;
    }

    const payloadStatus = finalStatus || status;

    const payload: Partial<Announcement> & { title: string; content: string } = {
      title,
      subtitle,
      content,
      bannerType,
      targetAudience,
      targetRoles: selectedRoles.length > 0 ? (selectedRoles as any) : ['superadmin', 'owner', 'manager'],
      targetTenantIds: selectedTenantIds,
      targetTenantId: selectedTenantIds.length > 0 ? selectedTenantIds[0] : undefined,
      targetPlans: selectedPlans,
      priority,
      status: payloadStatus,
      publishedAt: publishedAt ? new Date(publishedAt).toISOString() : new Date().toISOString(),
      scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
      expiresAt: expiresAt ? new Date(expiresAt).toISOString() : undefined,
      isSticky,
      requireAcknowledgment,
      imageUrl: imageUrl.trim() || undefined,
      videoUrl: videoUrl.trim() || undefined,
      actionUrl: actionUrl.trim() || undefined,
      actionText: actionText.trim() || undefined,
      releaseNotes
    };

    if (initialMode === 'edit' && announcementToEdit) {
      updateAnnouncement(announcementToEdit.id, payload);
    } else {
      addAnnouncement(payload);
    }

    onClose();
  };

  const selectedTypeObj = ANNOUNCEMENT_TYPES.find(t => t.id === bannerType) || ANNOUNCEMENT_TYPES[0];
  const IconComp = selectedTypeObj.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl border border-neutral-200 overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-neutral-200 bg-neutral-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-600/30 text-purple-300 rounded-2xl border border-purple-500/30">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold tracking-tight">
                {initialMode === 'edit' ? 'Edit Broadcast Pengumuman' : initialMode === 'duplicate' ? 'Duplikasi Pengumuman' : 'Buat Broadcast Pengumuman Baru'}
              </h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                Konfigurasi tipe, target audiens, jadwal tayang, dan media komunikasi SaaS.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Tab switch */}
            <div className="bg-neutral-800 p-1 rounded-xl flex items-center text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab('editor')}
                aria-label="Editor Form"
                className={`px-3 py-1.5 rounded-lg transition ${activeTab === 'editor' ? 'bg-purple-600 text-white shadow-xs' : 'text-neutral-400 hover:text-white'}`}
              >
                Editor Form
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                aria-label="Live Preview"
                className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${activeTab === 'preview' ? 'bg-purple-600 text-white shadow-xs' : 'text-neutral-400 hover:text-white'}`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Live Preview</span>
              </button>
            </div>

            <button
              onClick={onClose}
              aria-label="Close Modal"
              className="p-2 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-xl transition ml-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 grow bg-neutral-50/50">
          {activeTab === 'editor' ? (
            <div className="space-y-6">
              
              {/* 1. Basic Info */}
              <div className="bg-white p-5 rounded-2xl border border-neutral-200/80 shadow-xs space-y-4">
                <div className="flex items-center gap-2 text-sm font-extrabold text-neutral-900 border-b border-neutral-100 pb-2">
                  <FileText className="w-4 h-4 text-purple-600" />
                  <span>Informasi Utama Pengumuman</span>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">
                      Judul Pengumuman <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={e => setTitle(e.target.value)}
                      placeholder="Contoh: Pembaruan Fitur Multi-Gudang V3.0"
                      className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">
                      Sub-Judul / Ringkasan Singkat (Opsional)
                    </label>
                    <input
                      type="text"
                      value={subtitle}
                      onChange={e => setSubtitle(e.target.value)}
                      placeholder="Ringkasan 1 kalimat yang tampil sebagai highlight di header dashboard"
                      className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">
                      Isi Lengkap Pengumuman <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      rows={5}
                      value={content}
                      onChange={e => setContent(e.target.value)}
                      placeholder="Tuliskan pesan detail pengumuman, petunjuk penggunaan, atau pengumuman pemeliharaan..."
                      className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition leading-relaxed"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Announcement Type & Priority */}
              <div className="bg-white p-5 rounded-2xl border border-neutral-200/80 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-neutral-900">
                    <Tag className="w-4 h-4 text-purple-600" />
                    <span>Tipe Pengumuman & Tingkat Prioritas</span>
                  </div>
                </div>

                <div className="space-y-4">
                  {/* Announcement Type Selector */}
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-2">
                      Pilih Tipe Kategori Pengumuman
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {ANNOUNCEMENT_TYPES.map(typeItem => {
                        const ItemIcon = typeItem.icon;
                        const isSelected = bannerType === typeItem.id;
                        return (
                          <button
                            key={typeItem.id}
                            type="button"
                            onClick={() => setBannerType(typeItem.id as Announcement['bannerType'])}
                            className={`p-3 rounded-2xl border text-left transition flex items-center gap-2.5 ${
                              isSelected
                                ? 'border-purple-600 bg-purple-50/70 text-purple-950 font-bold shadow-xs'
                                : 'border-neutral-200 bg-neutral-50/50 hover:bg-neutral-100 text-neutral-700 font-medium'
                            }`}
                          >
                            <span className={`p-1.5 rounded-xl border ${typeItem.color}`}>
                              <ItemIcon className="w-3.5 h-3.5" />
                            </span>
                            <span className="text-xs truncate">{typeItem.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Priority Selector */}
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-2">
                      Tingkat Prioritas Pengumuman
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {PRIORITIES.map(p => {
                        const isSelected = priority === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setPriority(p.id as Announcement['priority'])}
                            className={`px-3 py-2 rounded-xl border text-center text-xs transition font-bold ${
                              isSelected
                                ? 'border-purple-600 bg-purple-950 text-white shadow-xs'
                                : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100'
                            }`}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Audience Targeting */}
              <div className="bg-white p-5 rounded-2xl border border-neutral-200/80 shadow-xs space-y-5">
                <div className="flex items-center gap-2 text-sm font-extrabold text-neutral-900 border-b border-neutral-100 pb-2">
                  <Layers className="w-4 h-4 text-purple-600" />
                  <span>Target Audiens & Peran Penerima</span>
                </div>

                {/* Role Controls */}
                <div className="p-4 bg-purple-50/60 rounded-2xl border border-purple-100 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label className="block text-xs font-extrabold text-purple-950">
                        1. Target Peran Pengguna (Role-Based Recipients)
                      </label>
                      <p className="text-[11px] text-purple-800/80 font-medium">
                        Pilih peran pengguna yang diizinkan menerima pengumuman ini.
                      </p>
                    </div>

                    {/* Quick Role Presets */}
                    <div className="flex items-center gap-1.5 bg-white/80 p-1 rounded-xl border border-purple-200/60 text-[10px] font-bold">
                      <span className="text-neutral-400 px-1">Preset:</span>
                      <button
                        type="button"
                        onClick={() => setSelectedRoles(['superadmin', 'owner', 'manager'])}
                        className="px-2 py-1 bg-purple-100 hover:bg-purple-200 text-purple-900 rounded-lg transition"
                      >
                        Manajemen Only
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedRoles(['superadmin', 'owner', 'manager', 'cashier', 'warehouse'])}
                        className="px-2 py-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-lg transition"
                      >
                        Semua Peran
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedRoles(['cashier', 'warehouse'])}
                        className="px-2 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-lg transition"
                      >
                        Khusus Operasional
                      </button>
                    </div>
                  </div>

                  {/* Role Checkboxes */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
                    {[
                      { id: 'superadmin', label: 'Super Admin', desc: 'Platform Admin', icon: '👑' },
                      { id: 'owner', label: 'Owner', desc: 'Pemilik Bisnis', icon: '🏢' },
                      { id: 'manager', label: 'Manager', desc: 'Manager Cabang', icon: '📋' },
                      { id: 'cashier', label: 'Kasir / POS', desc: 'Staf Kasir', icon: '🛒' },
                      { id: 'warehouse', label: 'Staf Gudang', desc: 'Staf Logistik', icon: '📦' }
                    ].map(r => {
                      const isChecked = selectedRoles.includes(r.id);
                      return (
                        <label
                          key={r.id}
                          className={`flex flex-col p-2.5 rounded-xl border cursor-pointer transition select-none ${
                            isChecked
                              ? 'bg-purple-950 text-white border-purple-950 shadow-xs'
                              : 'bg-white text-neutral-700 border-neutral-200 hover:border-purple-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold flex items-center gap-1.5">
                              <span>{r.icon}</span>
                              <span>{r.label}</span>
                            </span>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={e => {
                                if (e.target.checked) {
                                  setSelectedRoles([...selectedRoles, r.id]);
                                } else {
                                  setSelectedRoles(selectedRoles.filter(role => role !== r.id));
                                }
                              }}
                              className="w-3.5 h-3.5 rounded text-purple-600 focus:ring-purple-500"
                            />
                          </div>
                          <span className={`text-[10px] mt-1 ${isChecked ? 'text-purple-200' : 'text-neutral-400'}`}>
                            {r.desc}
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200/80 text-[11px] text-amber-900 flex items-start gap-2">
                    <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block">Aturan Pengiriman Operasional (Kasir & Gudang):</span>
                      <p className="text-amber-800 leading-tight mt-0.5">
                        Pengguna operasional tidak melihat banner permanen pada dashboard. Jika dicentang, mereka hanya menerima pengumuman sebagai <strong>notifikasi modal sebelum bekerja</strong> bila bersifat <strong>kritis atau pemeliharaan</strong>. Fitur baru dan promosi umum tetap khusus Manajemen.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Company / Tenant Audience Dimension */}
                <div className="space-y-2">
                  <label className="block text-xs font-extrabold text-neutral-800">
                    2. Filter Perusahaan Tenant & Paket Langganan
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setTargetAudience('all')}
                      className={`p-3 rounded-2xl border text-left transition ${
                        targetAudience === 'all'
                          ? 'border-purple-600 bg-purple-50 text-purple-950 font-bold shadow-xs'
                          : 'border-neutral-200 bg-neutral-50 text-neutral-700 font-medium hover:bg-neutral-100'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold">
                        <Building2 className="w-4 h-4 text-purple-600" />
                        <span>Semua Tenant</span>
                      </div>
                      <p className="text-[10px] text-neutral-500 font-medium mt-1">
                        Seluruh pemilik & staf platform.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTargetAudience('selected_plans')}
                      className={`p-3 rounded-2xl border text-left transition ${
                        targetAudience === 'selected_plans'
                          ? 'border-purple-600 bg-purple-50 text-purple-950 font-bold shadow-xs'
                          : 'border-neutral-200 bg-neutral-50 text-neutral-700 font-medium hover:bg-neutral-100'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold">
                        <Layers className="w-4 h-4 text-blue-600" />
                        <span>Paket Langganan</span>
                      </div>
                      <p className="text-[10px] text-neutral-500 font-medium mt-1">
                        Filter berdasarkan paket tier.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTargetAudience('individual_tenant')}
                      className={`p-3 rounded-2xl border text-left transition ${
                        targetAudience === 'individual_tenant' || targetAudience === 'specific_tenant'
                          ? 'border-purple-600 bg-purple-50 text-purple-950 font-bold shadow-xs'
                          : 'border-neutral-200 bg-neutral-50 text-neutral-700 font-medium hover:bg-neutral-100'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold">
                        <Building2 className="w-4 h-4 text-emerald-600" />
                        <span>Perusahaan Spesifik</span>
                      </div>
                      <p className="text-[10px] text-neutral-500 font-medium mt-1">
                        Pilih 1 atau beberapa perusahaan.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTargetAudience('trial_tenants')}
                      className={`p-3 rounded-2xl border text-left transition ${
                        targetAudience === 'trial_tenants'
                          ? 'border-amber-600 bg-amber-50 text-amber-950 font-bold shadow-xs'
                          : 'border-neutral-200 bg-neutral-50 text-neutral-700 font-medium hover:bg-neutral-100'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold">
                        <Tag className="w-4 h-4 text-amber-600" />
                        <span>Tenant Status Trial</span>
                      </div>
                      <p className="text-[10px] text-neutral-500 font-medium mt-1">
                        Khusus akun dalam masa percakapan trial.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTargetAudience('paid_tenants')}
                      className={`p-3 rounded-2xl border text-left transition ${
                        targetAudience === 'paid_tenants'
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-bold shadow-xs'
                          : 'border-neutral-200 bg-neutral-50 text-neutral-700 font-medium hover:bg-neutral-100'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold">
                        <CreditCard className="w-4 h-4 text-emerald-600" />
                        <span>Tenant Berbayar (Paid)</span>
                      </div>
                      <p className="text-[10px] text-neutral-500 font-medium mt-1">
                        Khusus pelanggan berbayar aktif.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTargetAudience('expired_tenants')}
                      className={`p-3 rounded-2xl border text-left transition ${
                        targetAudience === 'expired_tenants'
                          ? 'border-rose-600 bg-rose-50 text-rose-950 font-bold shadow-xs'
                          : 'border-neutral-200 bg-neutral-50 text-neutral-700 font-medium hover:bg-neutral-100'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold">
                        <ShieldAlert className="w-4 h-4 text-rose-600" />
                        <span>Tenant Expired / Suspend</span>
                      </div>
                      <p className="text-[10px] text-neutral-500 font-medium mt-1">
                        Target re-engagement akun non-aktif.
                      </p>
                    </button>
                  </div>

                  {/* Selected Plans Selector */}
                  {targetAudience === 'selected_plans' && (
                    <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200 space-y-2">
                      <label className="block text-xs font-bold text-neutral-700">
                        Pilih Paket Langganan Target:
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {subscriptionPlans.map(plan => {
                          const isChecked = selectedPlans.includes(plan.id);
                          return (
                            <button
                              key={plan.id}
                              type="button"
                              onClick={() => {
                                if (isChecked) {
                                  setSelectedPlans(selectedPlans.filter(p => p !== plan.id));
                                } else {
                                  setSelectedPlans([...selectedPlans, plan.id]);
                                }
                              }}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                                isChecked
                                  ? 'bg-purple-950 text-white border-purple-950'
                                  : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                              }`}
                            >
                              {plan.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Specific Tenant Selector */}
                  {(targetAudience === 'individual_tenant' || targetAudience === 'specific_tenant') && (
                    <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200 space-y-2">
                      <label className="block text-xs font-bold text-neutral-700">
                        Pilih Perusahaan Tenant Target:
                      </label>
                      <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                        {tenants.map(t => {
                          const isChecked = selectedTenantIds.includes(t.id);
                          return (
                            <label
                              key={t.id}
                              className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-neutral-200 hover:border-purple-300 cursor-pointer text-xs font-medium"
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={e => {
                                    if (e.target.checked) {
                                      setSelectedTenantIds([...selectedTenantIds, t.id]);
                                    } else {
                                      setSelectedTenantIds(selectedTenantIds.filter(id => id !== t.id));
                                    }
                                  }}
                                  className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                                />
                                <span className="font-bold text-neutral-900">{t.name}</span>
                                <span className="text-[10px] text-neutral-500">({t.brandCount} Brand, {t.branchCount} Cabang)</span>
                              </div>
                              <span className="px-2 py-0.5 bg-neutral-100 text-neutral-600 rounded-md text-[10px] font-semibold uppercase">
                                {t.planName}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 4. Scheduling & Display Preferences */}
              <div className="bg-white p-5 rounded-2xl border border-neutral-200/80 shadow-xs space-y-4">
                <div className="flex items-center gap-2 text-sm font-extrabold text-neutral-900 border-b border-neutral-100 pb-2">
                  <Calendar className="w-4 h-4 text-purple-600" />
                  <span>Jadwal Tayang & Opsi Penayangan</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">
                      Tanggal & Jam Publikasi
                    </label>
                    <input
                      type="datetime-local"
                      value={publishedAt}
                      onChange={e => setPublishedAt(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">
                      Tanggal Kedaluwarsa / Expired (Opsional)
                    </label>
                    <input
                      type="datetime-local"
                      value={expiresAt}
                      onChange={e => setExpiresAt(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                    />
                    <p className="text-[10px] text-neutral-400 mt-1">
                      Setelah tanggal ini, pengumuman otomatis hilang dari dashboard tenant.
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-neutral-100 space-y-2.5">
                  <label className="flex items-center gap-2.5 p-3 bg-neutral-50 rounded-xl border border-neutral-200 cursor-pointer hover:bg-purple-50/40 transition">
                    <input
                      type="checkbox"
                      checked={isSticky}
                      onChange={e => setIsSticky(e.target.checked)}
                      className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
                    />
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-900">
                        <Pin className="w-3.5 h-3.5 text-amber-600" />
                        <span>Sematkan sebagai Sticky Announcement</span>
                      </div>
                      <p className="text-[10px] text-neutral-500">
                        Pengumuman selalu tampil teratas di banner utama tenant sampai ditutup atau kedaluwarsa.
                      </p>
                    </div>
                  </label>

                  <label className="flex items-center gap-2.5 p-3 bg-neutral-50 rounded-xl border border-neutral-200 cursor-pointer hover:bg-purple-50/40 transition">
                    <input
                      type="checkbox"
                      checked={requireAcknowledgment}
                      onChange={e => setRequireAcknowledgment(e.target.checked)}
                      className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
                    />
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-900">
                        <CheckSquare className="w-3.5 h-3.5 text-purple-600" />
                        <span>Wajibkan Konfirmasi / Acknowledgment</span>
                      </div>
                      <p className="text-[10px] text-neutral-500">
                        Pengguna tenant harus mengeklik tombol "Saya Telah Membaca" untuk mencatat persetujuan.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* 5. Media Attachments & Action Links */}
              <div className="bg-white p-5 rounded-2xl border border-neutral-200/80 shadow-xs space-y-4">
                <div className="flex items-center gap-2 text-sm font-extrabold text-neutral-900 border-b border-neutral-100 pb-2">
                  <ImageIcon className="w-4 h-4 text-purple-600" />
                  <span>Lampiran Media & Tombol Aksi</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">
                      URL Gambar Banner / Infografis (Opsional)
                    </label>
                    <input
                      type="url"
                      value={imageUrl}
                      onChange={e => setImageUrl(e.target.value)}
                      placeholder="https://images.unsplash.com/photo-..."
                      className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">
                      URL Video Demo / Tutorial (YouTube / Loom)
                    </label>
                    <input
                      type="url"
                      value={videoUrl}
                      onChange={e => setVideoUrl(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=..."
                      className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">
                      Teks Tombol Aksi (CTA)
                    </label>
                    <input
                      type="text"
                      value={actionText}
                      onChange={e => setActionText(e.target.value)}
                      placeholder="Contoh: Buka Dokumentasi / Upgrade Paket"
                      className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">
                      URL Tautan Aksi (Action Link)
                    </label>
                    <input
                      type="url"
                      value={actionUrl}
                      onChange={e => setActionUrl(e.target.value)}
                      placeholder="https://docs.bosplatform.com/feature-update"
                      className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition"
                    />
                  </div>
                </div>

                {/* Release Notes Bullet Points */}
                <div className="pt-2 border-t border-neutral-100 space-y-2">
                  <label className="block text-xs font-bold text-neutral-700">
                    Poin Release Notes / Daftar Perubahan (Changelog Bullet Points)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newReleaseNote}
                      onChange={e => setNewReleaseNote(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddReleaseNote();
                        }
                      }}
                      placeholder="Contoh: Menambahkan integrasi printer Bluetooth POS"
                      className="flex-1 px-3.5 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleAddReleaseNote}
                      className="px-4 py-2 bg-purple-950 hover:bg-black text-white text-xs font-bold rounded-xl transition flex items-center gap-1 shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Poin</span>
                    </button>
                  </div>

                  {releaseNotes.length > 0 && (
                    <ul className="space-y-1.5 mt-2">
                      {releaseNotes.map((note, idx) => (
                        <li key={idx} className="flex items-center justify-between p-2 bg-neutral-50 rounded-xl border border-neutral-200 text-xs text-neutral-800 font-medium">
                          <span className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-purple-600 rounded-full"></span>
                            {note}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveReleaseNote(idx)}
                            aria-label="Remove release note"
                            className="text-neutral-400 hover:text-red-600 p-1 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

            </div>
          ) : (
            /* Live Preview Tab */
            <div className="space-y-6 max-w-2xl mx-auto">
              <div className="text-center space-y-1">
                <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-[10px] font-extrabold uppercase tracking-wider">
                  Live Preview Tampilan Tenant Dashboard
                </span>
                <p className="text-xs text-neutral-500 font-medium">
                  Begini tampilan pengumuman yang akan dilihat oleh seluruh pengguna tenant yang ditargetkan.
                </p>
              </div>

              {/* Preview Card */}
              <div className="bg-white rounded-3xl border border-neutral-200/90 shadow-lg overflow-hidden relative space-y-0">
                {/* Banner Top Accent */}
                <div className={`p-4 bg-gradient-to-r ${selectedTypeObj.bgTone} border-b border-neutral-100 flex items-center justify-between`}>
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase border flex items-center gap-1 ${selectedTypeObj.color}`}>
                      <IconComp className="w-3 h-3" />
                      <span>{selectedTypeObj.label}</span>
                    </span>

                    {isSticky && (
                      <span className="px-2.5 py-0.5 bg-amber-100 text-amber-800 border border-amber-200 rounded-full text-[10px] font-bold flex items-center gap-1">
                        <Pin className="w-3 h-3" />
                        <span>Sticky</span>
                      </span>
                    )}

                    <span className="px-2 py-0.5 bg-neutral-100 text-neutral-700 rounded-full text-[10px] font-bold uppercase">
                      Priority: {priority}
                    </span>
                  </div>

                  <span className="text-[10px] text-neutral-400 font-medium">
                    {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>

                {/* Banner Image Preview */}
                {imageUrl && (
                  <div className="w-full h-48 bg-neutral-100 overflow-hidden relative">
                    <img src={imageUrl} alt="Banner Preview" className="w-full h-full object-cover" />
                  </div>
                )}

                {/* Content Body */}
                <div className="p-6 space-y-4">
                  <div>
                    <h4 className="text-lg font-extrabold text-neutral-900 leading-snug">{title || 'Judul Pengumuman Demo'}</h4>
                    {subtitle && <p className="text-xs font-semibold text-purple-700 mt-1">{subtitle}</p>}
                  </div>

                  <p className="text-xs text-neutral-600 font-medium leading-relaxed whitespace-pre-line">
                    {content || 'Isi pengumuman lengkap akan ditampilkan secara jelas dan mudah dibaca di bagian ini.'}
                  </p>

                  {/* Release Notes Bullet Points */}
                  {releaseNotes.length > 0 && (
                    <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200 space-y-2">
                      <h5 className="text-xs font-extrabold text-neutral-900 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                        <span>Catatan Rilis / Highlight Perubahan:</span>
                      </h5>
                      <ul className="space-y-1 text-xs text-neutral-700 font-medium pl-4 list-disc">
                        {releaseNotes.map((note, idx) => (
                          <li key={idx}>{note}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Action Link Button */}
                  {actionUrl && (
                    <div className="pt-2">
                      <a
                        href={actionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-purple-950 hover:bg-black text-white text-xs font-bold rounded-xl transition shadow-xs"
                      >
                        <span>{actionText || 'Buka Tautan Terkait'}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}

                  {/* Acknowledgment Box */}
                  {requireAcknowledgment && (
                    <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2 text-amber-900 font-medium">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>Pengumuman ini memerlukan konfirmasi baca dari Anda.</span>
                      </div>
                      <button
                        type="button"
                        className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold shrink-0 shadow-xs flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Saya Telah Membaca</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer / Actions */}
        <div className="px-6 py-4 border-t border-neutral-200 bg-white flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs font-medium text-neutral-500">
            <span>Target: <strong className="text-neutral-800 uppercase">{targetAudience}</strong></span>
            <span>•</span>
            <span>Prioritas: <strong className="text-neutral-800 uppercase">{priority}</strong></span>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-bold rounded-2xl transition w-full sm:w-auto"
            >
              Batal
            </button>

            <button
              type="button"
              onClick={() => handleSubmit('draft')}
              className="px-4 py-2.5 bg-neutral-800 hover:bg-black text-white text-xs font-bold rounded-2xl transition flex items-center justify-center gap-2 w-full sm:w-auto shadow-xs"
            >
              <Save className="w-4 h-4" />
              <span>Simpan sebagai Draft</span>
            </button>

            <button
              type="button"
              onClick={() => handleSubmit('published')}
              className="px-5 py-2.5 bg-purple-950 hover:bg-black text-white text-xs font-extrabold rounded-2xl transition flex items-center justify-center gap-2 w-full sm:w-auto shadow-md"
            >
              <Send className="w-4 h-4" />
              <span>{initialMode === 'edit' ? 'Simpan & Publikasikan' : 'Publikasikan Sekarang'}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

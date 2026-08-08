import React, { useState } from 'react';
import { useStateContext } from '../context/StateContext';
import { SupportTicket, SupportChannel, SupportTicketMessage, SupportTicketAttachment } from '../types';
import { 
  HelpCircle, MessageSquare, Send, Paperclip, Image as ImageIcon, FileText, 
  CheckCircle2, Clock, AlertCircle, ShieldAlert, Search, Filter, User, 
  Building2, CreditCard, Monitor, Plus, Edit3, Trash2, ArrowUp, ArrowDown, 
  Lock, Globe, Phone, Mail, MessageCircle, X, ExternalLink, Sparkles, 
  ChevronRight, RefreshCw, AlertTriangle, Layers, Tag, UserCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const AGENT_OPTIONS = [
  'Unassigned',
  'Rian (Senior L2 Tech Support)',
  'Budi (Billing Specialist)',
  'Dewi (POS Hardware Lead)',
  'DevOps Automated Systems',
  'Super Admin Lead'
];

export default function SuperAdminSupportCenter() {
  const { 
    supportTickets, 
    supportChannels, 
    tenants, 
    subscriptionPlans,
    currentUser,
    replySupportTicket, 
    updateTicketStatus, 
    updateTicketPriority,
    assignTicketAgent,
    addSupportChannel,
    updateSupportChannel,
    deleteSupportChannel,
    reorderSupportChannels
  } = useStateContext();

  const [activeSubTab, setActiveSubTab] = useState<'tickets' | 'channels'>('tickets');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(supportTickets[0]?.id || null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Reply state
  const [replyText, setReplyText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [attachmentFormUrl, setAttachmentFormUrl] = useState('');
  const [attachmentFormName, setAttachmentFormName] = useState('');
  const [attachmentFormType, setAttachmentFormType] = useState<'image' | 'pdf' | 'log' | 'file'>('image');
  const [pendingAttachments, setPendingAttachments] = useState<SupportTicketAttachment[]>([]);
  const [showAttachmentModal, setShowAttachmentModal] = useState(false);

  // Channel Form state
  const [showChannelModal, setShowChannelModal] = useState(false);
  const [editingChannel, setEditingChannel] = useState<SupportChannel | null>(null);
  const [channelForm, setChannelForm] = useState<Omit<SupportChannel, 'id'>>({
    channelName: '',
    type: 'whatsapp',
    contactUrl: '',
    icon: 'MessageCircle',
    displayOrder: supportChannels.length + 1,
    isActive: true,
    description: '',
    businessHours: 'Senin - Minggu: 24 Jam',
    responseTimeEstimate: '< 15 Menit'
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const selectedTicket = supportTickets.find(t => t.id === selectedTicketId) || null;
  const selectedTenant = tenants.find(t => t.id === selectedTicket?.tenantId) || null;
  const selectedPlan = subscriptionPlans.find(p => p.id === selectedTenant?.planId) || null;

  // Filtered Tickets
  const filteredTickets = supportTickets.filter(t => {
    const matchesSearch = 
      t.ticketNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.tenantName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.requesterName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || t.priority === priorityFilter;
    const matchesCategory = categoryFilter === 'all' || t.category === categoryFilter;

    return matchesSearch && matchesStatus && matchesPriority && matchesCategory;
  });

  // Metrics
  const totalTickets = supportTickets.length;
  const openCount = supportTickets.filter(t => t.status === 'open').length;
  const inProgressCount = supportTickets.filter(t => t.status === 'in_progress').length;
  const pendingCount = supportTickets.filter(t => t.status === 'pending').length;
  const resolvedCount = supportTickets.filter(t => t.status === 'resolved' || t.status === 'closed').length;
  const criticalCount = supportTickets.filter(t => t.priority === 'urgent' || t.priority === 'critical').length;

  // Handle reply submit
  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || (!replyText.trim() && pendingAttachments.length === 0)) return;

    replySupportTicket(selectedTicket.id, replyText.trim(), isInternalNote, pendingAttachments);
    setReplyText('');
    setPendingAttachments([]);
    showToast(isInternalNote ? 'Catatan internal berhasil disimpan' : 'Balasan tiket dikirim ke tenant');
  };

  // Add attachment handler
  const handleAddAttachment = () => {
    if (!attachmentFormUrl.trim()) return;
    const newAtt: SupportTicketAttachment = {
      id: `att-${Date.now()}`,
      name: attachmentFormName.trim() || 'lampiran_file',
      url: attachmentFormUrl.trim(),
      type: attachmentFormType,
      size: '1.5 MB'
    };
    setPendingAttachments(prev => [...prev, newAtt]);
    setAttachmentFormUrl('');
    setAttachmentFormName('');
    setShowAttachmentModal(false);
  };

  // Channel handlers
  const handleOpenCreateChannel = () => {
    setEditingChannel(null);
    setChannelForm({
      channelName: '',
      type: 'whatsapp',
      contactUrl: 'https://wa.me/628',
      icon: 'MessageCircle',
      displayOrder: supportChannels.length + 1,
      isActive: true,
      description: '',
      businessHours: 'Senin - Minggu: 24 Jam',
      responseTimeEstimate: '< 15 Menit'
    });
    setShowChannelModal(true);
  };

  const handleOpenEditChannel = (chan: SupportChannel) => {
    setEditingChannel(chan);
    setChannelForm({
      channelName: chan.channelName,
      type: chan.type,
      contactUrl: chan.contactUrl,
      icon: chan.icon || 'MessageCircle',
      displayOrder: chan.displayOrder,
      isActive: chan.isActive,
      description: chan.description || '',
      businessHours: chan.businessHours || '',
      responseTimeEstimate: chan.responseTimeEstimate || ''
    });
    setShowChannelModal(true);
  };

  const handleSaveChannel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!channelForm.channelName || !channelForm.contactUrl) {
      showToast('Harap isi nama saluran dan URL kontak.');
      return;
    }

    if (editingChannel) {
      updateSupportChannel(editingChannel.id, channelForm);
      showToast('Saluran dukungan berhasil diperbarui');
    } else {
      addSupportChannel(channelForm);
      showToast('Saluran dukungan baru berhasil ditambahkan');
    }
    setShowChannelModal(false);
  };

  const handleMoveChannelOrder = (index: number, direction: 'up' | 'down') => {
    const newChannels = [...supportChannels];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newChannels.length) return;

    const temp = newChannels[index];
    newChannels[index] = newChannels[targetIndex];
    newChannels[targetIndex] = temp;

    // re-assign display orders
    const reordered = newChannels.map((c, i) => ({ ...c, displayOrder: i + 1 }));
    reorderSupportChannels(reordered);
    showToast('Urutan saluran bantuan diperbarui');
  };

  // Helper formatting badges
  const getPriorityBadge = (p: string) => {
    switch (p) {
      case 'critical':
      case 'urgent':
        return 'bg-red-500 text-white font-extrabold animate-pulse';
      case 'high':
        return 'bg-amber-500 text-white font-bold';
      case 'medium':
        return 'bg-blue-500 text-white font-medium';
      default:
        return 'bg-neutral-500 text-white font-medium';
    }
  };

  const getStatusBadge = (s: string) => {
    switch (s) {
      case 'open':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'in_progress':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'pending':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'resolved':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'closed':
        return 'bg-neutral-100 text-neutral-600 border-neutral-200';
      default:
        return 'bg-neutral-100 text-neutral-800 border-neutral-200';
    }
  };

  return (
    <div id="superadmin_support_center_root" className="space-y-6 w-full font-sans select-none">
      
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-5 right-6 z-50 bg-neutral-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border border-neutral-800 text-xs font-semibold"
          >
            <Sparkles className="w-4 h-4 text-purple-400 animate-spin" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header & Sub-Tabs Switcher */}
      <div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4 w-full">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-extrabold text-neutral-900 tracking-tight">Pusat Layanan & Tiket Dukungan (Support Center)</h2>
            <span className="bg-purple-100 text-purple-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">L2 & L3 Helpdesk</span>
          </div>
          <p className="text-xs text-neutral-500 font-medium mt-1">
            Kelola tiket kendala teknis tenant, penugasan agen support, catatan internal, dan saluran komunikasi bantuan.
          </p>
        </div>

        {/* Sub Navigation Switcher */}
        <div className="flex items-center bg-neutral-100 p-1 rounded-2xl border border-neutral-200/60 self-start lg:self-auto">
          <button
            onClick={() => setActiveSubTab('tickets')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeSubTab === 'tickets' ? 'bg-white text-purple-950 shadow-xs' : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-purple-600" />
            <span>Manajemen Tiket ({totalTickets})</span>
          </button>
          <button
            onClick={() => setActiveSubTab('channels')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeSubTab === 'channels' ? 'bg-white text-purple-950 shadow-xs' : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <Globe className="w-4 h-4 text-indigo-600" />
            <span>Saluran Dukungan ({supportChannels.length})</span>
          </button>
        </div>
      </div>

      {activeSubTab === 'tickets' && (
        <>
          {/* Top Key Performance Indicators (Responsive Grid 4-6 cards) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 w-full">
            <div className="bg-white p-4 rounded-2xl border border-neutral-200/80 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] text-neutral-500 font-semibold uppercase">Total Tiket</p>
                <p className="text-lg font-black text-neutral-900">{totalTickets}</p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-neutral-200/80 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] text-neutral-500 font-semibold uppercase">Belum Ditangani</p>
                <p className="text-lg font-black text-red-600">{openCount}</p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-neutral-200/80 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] text-neutral-500 font-semibold uppercase">Sedang Diproses</p>
                <p className="text-lg font-black text-purple-700">{inProgressCount}</p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-neutral-200/80 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] text-neutral-500 font-semibold uppercase">Pending Response</p>
                <p className="text-lg font-black text-amber-600">{pendingCount}</p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-neutral-200/80 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] text-neutral-500 font-semibold uppercase">Selesai (Resolved)</p>
                <p className="text-lg font-black text-emerald-600">{resolvedCount}</p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-neutral-200/80 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-700 flex items-center justify-center shrink-0 animate-pulse">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] text-neutral-500 font-semibold uppercase">Prioritas Darurat</p>
                <p className="text-lg font-black text-red-700">{criticalCount}</p>
              </div>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="bg-white p-4 rounded-3xl border border-neutral-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3 w-full">
            <div className="flex-1 min-w-[240px] relative">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nomor tiket, nama tenant, subjek, pemohon..."
                className="w-full pl-10 pr-4 py-2.5 bg-neutral-50 border border-neutral-200 rounded-2xl text-xs font-medium focus:ring-2 focus:ring-purple-600 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-neutral-50 px-3 py-1.5 rounded-2xl border border-neutral-200 text-xs text-neutral-600 font-medium">
                <Filter className="w-3.5 h-3.5 text-neutral-400" />
                <span>Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-transparent font-bold text-neutral-800 focus:outline-none cursor-pointer"
                >
                  <option value="all">Semua Status</option>
                  <option value="open">Open (Terbuka)</option>
                  <option value="in_progress">In Progress</option>
                  <option value="pending">Pending</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 bg-neutral-50 px-3 py-1.5 rounded-2xl border border-neutral-200 text-xs text-neutral-600 font-medium">
                <span>Prioritas:</span>
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="bg-transparent font-bold text-neutral-800 focus:outline-none cursor-pointer"
                >
                  <option value="all">Semua Prioritas</option>
                  <option value="critical">Critical / Urgent</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 bg-neutral-50 px-3 py-1.5 rounded-2xl border border-neutral-200 text-xs text-neutral-600 font-medium">
                <span>Kategori:</span>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="bg-transparent font-bold text-neutral-800 focus:outline-none cursor-pointer"
                >
                  <option value="all">Semua Kategori</option>
                  <option value="technical">Teknis System</option>
                  <option value="billing">Tagihan & Billing</option>
                  <option value="hardware">Hardware & Printer</option>
                  <option value="account">Akun & Permisi</option>
                  <option value="feature_request">Request Fitur</option>
                  <option value="other">Lainnya</option>
                </select>
              </div>
            </div>
          </div>

          {/* Main 3-Column Layout: Tickets List (Left), Conversation & Reply (Center), Tenant & Device Specs (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">
            
            {/* Left Column: Tickets Master List (4 Cols on LG) */}
            <div className="lg:col-span-4 bg-white rounded-3xl border border-neutral-200/80 p-4 shadow-xs flex flex-col justify-between max-h-[780px]">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-100 px-2">
                <span className="text-xs font-extrabold text-neutral-900 uppercase tracking-wider">Daftar Tiket ({filteredTickets.length})</span>
                <span className="text-[11px] text-neutral-400 font-medium">Klik untuk memilih</span>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2.5 my-3 pr-1">
                {filteredTickets.length === 0 ? (
                  <div className="text-center py-12 text-neutral-400 text-xs font-medium">
                    <HelpCircle className="w-8 h-8 mx-auto mb-2 text-neutral-300" />
                    <p>Tidak ada tiket dukungan yang sesuai dengan filter filter.</p>
                  </div>
                ) : (
                  filteredTickets.map(ticket => {
                    const isSelected = selectedTicketId === ticket.id;
                    const lastMsg = ticket.messages[ticket.messages.length - 1];

                    return (
                      <button
                        key={ticket.id}
                        onClick={() => setSelectedTicketId(ticket.id)}
                        className={`w-full text-left p-3.5 rounded-2xl border transition relative flex flex-col gap-2 ${
                          isSelected
                            ? 'bg-purple-950 text-white border-purple-900 shadow-md ring-2 ring-purple-600/30'
                            : 'bg-neutral-50/70 hover:bg-neutral-100 border-neutral-200/80 text-neutral-900'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full ${
                              ticket.priority === 'urgent' || ticket.priority === 'critical' ? 'bg-red-500 animate-pulse' :
                              ticket.priority === 'high' ? 'bg-amber-500' : 'bg-blue-500'
                            }`} />
                            <span className={`text-[10px] font-mono font-bold ${isSelected ? 'text-purple-300' : 'text-purple-700'}`}>
                              {ticket.ticketNumber}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${getStatusBadge(ticket.status)}`}>
                              {ticket.status.replace('_', ' ')}
                            </span>
                            <span className={`px-2 py-0.5 rounded text-[9px] ${getPriorityBadge(ticket.priority)}`}>
                              {ticket.priority}
                            </span>
                          </div>
                        </div>

                        <div>
                          <h4 className="text-xs font-bold line-clamp-1 leading-snug">{ticket.subject}</h4>
                          <p className={`text-[11px] font-medium mt-0.5 ${isSelected ? 'text-purple-200' : 'text-neutral-500'}`}>
                            {ticket.tenantName} • {ticket.requesterName}
                          </p>
                        </div>

                        {lastMsg && (
                          <div className={`text-[11px] p-2 rounded-xl border line-clamp-1 ${
                            isSelected ? 'bg-purple-900/60 border-purple-800 text-purple-100' : 'bg-white border-neutral-200/60 text-neutral-600'
                          }`}>
                            <span className="font-bold mr-1">{lastMsg.senderName}:</span>
                            <span>{lastMsg.text}</span>
                          </div>
                        )}

                        <div className={`flex items-center justify-between text-[10px] ${isSelected ? 'text-purple-300' : 'text-neutral-400'}`}>
                          <span>Agen: <strong>{ticket.assignedAgent || 'Unassigned'}</strong></span>
                          <span>{new Date(ticket.updatedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Middle Column: Threaded Conversation & Reply Panel (5 Cols on LG) */}
            <div className="lg:col-span-5 bg-white rounded-3xl border border-neutral-200/80 p-6 shadow-xs flex flex-col justify-between min-h-[680px]">
              {selectedTicket ? (
                <div className="flex-1 flex flex-col justify-between space-y-4">
                  
                  {/* Selected Ticket Header */}
                  <div className="space-y-3 pb-4 border-b border-neutral-100">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-purple-700">{selectedTicket.ticketNumber}</span>
                          <span className="text-[10px] bg-neutral-100 text-neutral-600 font-bold px-2 py-0.5 rounded-full uppercase">
                            {selectedTicket.category}
                          </span>
                        </div>
                        <h3 className="text-base font-extrabold text-neutral-900 mt-1">{selectedTicket.subject}</h3>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Status Select */}
                        <select
                          value={selectedTicket.status}
                          onChange={(e) => {
                            updateTicketStatus(selectedTicket.id, e.target.value as any);
                            showToast(`Status diubah ke ${e.target.value.toUpperCase()}`);
                          }}
                          className={`text-xs font-extrabold rounded-xl px-3 py-1.5 border ${getStatusBadge(selectedTicket.status)} focus:outline-none cursor-pointer`}
                        >
                          <option value="open">OPEN</option>
                          <option value="in_progress">IN PROGRESS</option>
                          <option value="pending">PENDING</option>
                          <option value="resolved">RESOLVED</option>
                          <option value="closed">CLOSED</option>
                        </select>

                        {/* Priority Select */}
                        <select
                          value={selectedTicket.priority}
                          onChange={(e) => {
                            updateTicketPriority(selectedTicket.id, e.target.value as any);
                            showToast(`Prioritas diubah ke ${e.target.value.toUpperCase()}`);
                          }}
                          className="text-xs font-bold rounded-xl px-2.5 py-1.5 bg-neutral-100 border border-neutral-200 text-neutral-800 focus:outline-none cursor-pointer"
                        >
                          <option value="low">LOW</option>
                          <option value="medium">MEDIUM</option>
                          <option value="high">HIGH</option>
                          <option value="urgent">URGENT</option>
                          <option value="critical">CRITICAL</option>
                        </select>
                      </div>
                    </div>

                    {/* Assigned Agent Control */}
                    <div className="flex items-center justify-between bg-purple-50/70 p-3 rounded-2xl border border-purple-100 text-xs">
                      <div className="flex items-center gap-2">
                        <UserCheck className="w-4 h-4 text-purple-600" />
                        <span className="font-bold text-neutral-700">Penugasan Agen:</span>
                      </div>
                      <select
                        value={selectedTicket.assignedAgent || 'Unassigned'}
                        onChange={(e) => {
                          assignTicketAgent(selectedTicket.id, e.target.value);
                          showToast(`Tiket ditugaskan ke ${e.target.value}`);
                        }}
                        className="bg-white text-xs font-bold text-purple-950 border border-purple-200 px-3 py-1 rounded-xl shadow-xs cursor-pointer focus:outline-none"
                      >
                        {AGENT_OPTIONS.map(ag => (
                          <option key={ag} value={ag}>{ag}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Conversation Message Thread */}
                  <div className="flex-1 overflow-y-auto space-y-4 pr-1 py-2 max-h-[420px]">
                    {selectedTicket.messages.map(msg => (
                      <div 
                        key={msg.id} 
                        className={`p-4 rounded-2xl max-w-[90%] text-xs space-y-2 transition ${
                          msg.isInternalNote
                            ? 'bg-amber-50 border border-amber-200 text-amber-950 ml-auto w-full border-dashed'
                            : msg.sender === 'superadmin' || msg.sender === 'agent'
                            ? 'bg-purple-950 text-white ml-auto shadow-xs'
                            : 'bg-neutral-100 text-neutral-900 mr-auto border border-neutral-200/80'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] border-b pb-1.5 opacity-80 border-current">
                          <div className="flex items-center gap-2">
                            {msg.isInternalNote && <Lock className="w-3 h-3 text-amber-600" />}
                            <span className="font-extrabold">{msg.senderName}</span>
                            {msg.senderRole && (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-white/20 uppercase">
                                {msg.senderRole}
                              </span>
                            )}
                          </div>
                          <span>{new Date(msg.timestamp).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}</span>
                        </div>

                        {msg.isInternalNote && (
                          <span className="inline-block bg-amber-200 text-amber-900 text-[9px] font-black px-2 py-0.5 rounded uppercase mb-1">
                            Catatan Staf Internal (Hanya Admin)
                          </span>
                        )}

                        <p className="leading-relaxed whitespace-pre-line text-xs">{msg.text}</p>

                        {/* Attachments rendering */}
                        {msg.attachments && msg.attachments.length > 0 && (
                          <div className="pt-2 flex flex-wrap gap-2 border-t border-current/20">
                            {msg.attachments.map(att => (
                              <a
                                key={att.id}
                                href={att.url}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-[11px] font-bold bg-black/10 hover:bg-black/20 transition text-current border border-current/20"
                              >
                                {att.type === 'image' ? <ImageIcon className="w-3.5 h-3.5 text-purple-400" /> : <FileText className="w-3.5 h-3.5 text-blue-400" />}
                                <span className="truncate max-w-[140px]">{att.name}</span>
                                <ExternalLink className="w-3 h-3 opacity-60" />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Pending attachments preview */}
                  {pendingAttachments.length > 0 && (
                    <div className="p-3 bg-purple-50 rounded-2xl border border-purple-100 flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-purple-900">Lampiran siap dikirim:</span>
                      {pendingAttachments.map(att => (
                        <div key={att.id} className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-xl border border-purple-200 text-xs font-semibold text-neutral-800 shadow-xs">
                          <span>{att.name}</span>
                          <button onClick={() => setPendingAttachments(prev => prev.filter(a => a.id !== att.id))} className="text-neutral-400 hover:text-red-600">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Comprehensive Reply Form */}
                  <form onSubmit={handleSendReply} className="space-y-3 pt-3 border-t border-neutral-100">
                    <div className="flex items-center justify-between">
                      {/* Public vs Internal Note Toggle */}
                      <div className="flex items-center bg-neutral-100 p-1 rounded-xl border border-neutral-200 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => setIsInternalNote(false)}
                          className={`px-3 py-1.5 rounded-lg transition ${!isInternalNote ? 'bg-purple-950 text-white shadow-xs' : 'text-neutral-600 hover:text-neutral-900'}`}
                        >
                          Balasan Publik (Ke Tenant)
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsInternalNote(true)}
                          className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${isInternalNote ? 'bg-amber-500 text-white shadow-xs' : 'text-neutral-600 hover:text-neutral-900'}`}
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Catatan Internal Staf</span>
                        </button>
                      </div>

                      {/* Add Attachment Button */}
                      <button
                        type="button"
                        onClick={() => setShowAttachmentModal(true)}
                        className="px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition border border-neutral-200/80"
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>Tambah Lampiran</span>
                      </button>
                    </div>

                    <textarea
                      rows={3}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={isInternalNote ? "Tulis catatan internal untuk tim staf support..." : "Ketik balasan resmi Super Admin untuk tenant..."}
                      className={`w-full p-3.5 rounded-2xl text-xs font-medium focus:ring-2 focus:outline-none transition ${
                        isInternalNote ? 'bg-amber-50/60 border border-amber-300 focus:ring-amber-500' : 'bg-neutral-50 border border-neutral-200 focus:ring-purple-600'
                      }`}
                    />

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="submit"
                        className={`px-5 py-2.5 rounded-xl text-xs font-bold text-white flex items-center gap-2 transition shadow-xs ${
                          isInternalNote ? 'bg-amber-600 hover:bg-amber-700' : 'bg-purple-950 hover:bg-black'
                        }`}
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{isInternalNote ? 'Simpan Catatan Staf' : 'Kirim Balasan Resmi'}</span>
                      </button>
                    </div>
                  </form>

                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-neutral-400 text-xs font-medium py-16">
                  <HelpCircle className="w-12 h-12 mb-3 text-neutral-300" />
                  <p>Pilih salah satu tiket di sebelah kiri untuk membuka ruang percakapan dan analisis detail.</p>
                </div>
              )}
            </div>

            {/* Right Column: Customer & Tenant Details, Device Specs, History Timeline (3 Cols on LG) */}
            <div className="lg:col-span-3 space-y-4">
              {selectedTicket ? (
                <>
                  {/* Customer & Company Details Panel */}
                  <div className="bg-white rounded-3xl border border-neutral-200/80 p-5 shadow-xs space-y-4">
                    <h4 className="text-xs font-extrabold text-neutral-900 uppercase tracking-wider flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-purple-600" />
                      <span>Informasi Tenant & Pelanggan</span>
                    </h4>

                    <div className="space-y-3 text-xs">
                      <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200/60 space-y-1">
                        <p className="text-[10px] text-neutral-400 font-bold uppercase">Perusahaan Tenant</p>
                        <p className="font-extrabold text-neutral-900 text-sm">{selectedTicket.tenantName}</p>
                        <p className="text-neutral-500 font-medium">{selectedTenant?.subdomain || 'domain.bos.id'}</p>
                      </div>

                      <div className="space-y-1.5 px-1">
                        <div className="flex justify-between">
                          <span className="text-neutral-500">Pemohon:</span>
                          <span className="font-bold text-neutral-900">{selectedTicket.requesterName}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-500">Email:</span>
                          <span className="font-medium text-purple-700 truncate max-w-[140px]">{selectedTicket.requesterEmail}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-500">Telepon:</span>
                          <span className="font-medium text-neutral-800">{selectedTicket.requesterPhone || '-'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-500">Peran Akun:</span>
                          <span className="font-bold text-neutral-800 uppercase">{selectedTicket.requesterRole || 'Owner'}</span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-neutral-100 flex items-center justify-between">
                        <span className="text-neutral-500 font-medium">Paket SaaS:</span>
                        <span className="bg-purple-100 text-purple-800 font-extrabold px-2.5 py-0.5 rounded-full text-[10px]">
                          {selectedPlan?.name || 'Pro Tier'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Device & System Specifications */}
                  {selectedTicket.deviceInfo && (
                    <div className="bg-white rounded-3xl border border-neutral-200/80 p-5 shadow-xs space-y-3">
                      <h4 className="text-xs font-extrabold text-neutral-900 uppercase tracking-wider flex items-center gap-2">
                        <Monitor className="w-4 h-4 text-indigo-600" />
                        <span>Spesifikasi Perangkat User</span>
                      </h4>

                      <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200/60 text-[11px] space-y-1 font-mono">
                        <p><strong className="text-neutral-500">Browser:</strong> {selectedTicket.deviceInfo.browser || '-'}</p>
                        <p><strong className="text-neutral-500">OS:</strong> {selectedTicket.deviceInfo.os || '-'}</p>
                        <p><strong className="text-neutral-500">Layar:</strong> {selectedTicket.deviceInfo.screenResolution || '-'}</p>
                        <p><strong className="text-neutral-500">Versi App:</strong> {selectedTicket.deviceInfo.appVersion || 'v2.4.0'}</p>
                      </div>
                    </div>
                  )}

                  {/* Activity History & Audit Timeline */}
                  <div className="bg-white rounded-3xl border border-neutral-200/80 p-5 shadow-xs space-y-3">
                    <h4 className="text-xs font-extrabold text-neutral-900 uppercase tracking-wider flex items-center gap-2">
                      <Clock className="w-4 h-4 text-purple-600" />
                      <span>Timeline Aktivitas Tiket</span>
                    </h4>

                    <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1 text-xs">
                      {selectedTicket.history && selectedTicket.history.length > 0 ? (
                        selectedTicket.history.map((hist, idx) => (
                          <div key={hist.id || idx} className="flex items-start gap-2 text-[11px]">
                            <div className="w-2 h-2 rounded-full bg-purple-600 mt-1 shrink-0" />
                            <div>
                              <p className="font-bold text-neutral-900">{hist.action} • <span className="text-neutral-500 font-normal">{hist.actorName}</span></p>
                              <p className="text-neutral-600 mt-0.5">{hist.details}</p>
                              <p className="text-[10px] text-neutral-400 mt-0.5">{new Date(hist.timestamp).toLocaleString('id-ID')}</p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-neutral-400 text-[11px] italic">Belum ada catatan riwayat tambahan.</p>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="bg-white rounded-3xl border border-neutral-200/80 p-6 shadow-xs text-center text-neutral-400 text-xs py-12">
                  <span>Tidak ada tiket aktif terpilih</span>
                </div>
              )}
            </div>

          </div>
        </>
      )}

      {/* Sub-Tab 2: Customer Support Channels Management */}
      {activeSubTab === 'channels' && (
        <div className="space-y-6 w-full">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs">
            <div>
              <h3 className="text-lg font-extrabold text-neutral-900">Pengaturan Saluran Bantuan Customer (Support Channels)</h3>
              <p className="text-xs text-neutral-500 font-medium mt-1">
                Saluran bantuan ini secara otomatis ditampilkan pada Customer Support Center yang diakses oleh Owner, Manager, Kasir, dan Staf Gudang tenant.
              </p>
            </div>
            <button
              onClick={handleOpenCreateChannel}
              className="px-4 py-2.5 bg-purple-950 hover:bg-black text-white rounded-2xl text-xs font-bold flex items-center gap-2 transition shadow-xs shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Saluran Bantuan</span>
            </button>
          </div>

          {/* Channels Grid (Responsive auto-fit layout) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 w-full">
            {supportChannels.map((chan, idx) => (
              <div 
                key={chan.id} 
                className={`bg-white rounded-3xl p-6 border shadow-xs transition flex flex-col justify-between space-y-4 ${
                  chan.isActive ? 'border-neutral-200/80 hover:border-purple-300' : 'border-neutral-200 bg-neutral-50/60 opacity-60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="w-9 h-9 rounded-2xl bg-purple-100 text-purple-800 font-bold flex items-center justify-center text-xs">
                      #{chan.displayOrder}
                    </span>
                    
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleMoveChannelOrder(idx, 'up')}
                        disabled={idx === 0}
                        className="p-1.5 text-neutral-400 hover:text-purple-600 disabled:opacity-30 rounded-lg hover:bg-neutral-100"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleMoveChannelOrder(idx, 'down')}
                        disabled={idx === supportChannels.length - 1}
                        className="p-1.5 text-neutral-400 hover:text-purple-600 disabled:opacity-30 rounded-lg hover:bg-neutral-100"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <h4 className="text-base font-extrabold text-neutral-900">{chan.channelName}</h4>
                  <span className="text-[10px] font-bold uppercase bg-neutral-100 text-neutral-600 px-2.5 py-0.5 rounded-full inline-block mt-1">
                    Tipe: {chan.type}
                  </span>

                  <p className="text-xs text-neutral-600 font-medium mt-2 leading-relaxed">
                    {chan.description || 'Saluran kontak resmi untuk penanganan kendala pengguna.'}
                  </p>

                  <div className="mt-4 p-3 bg-neutral-50 rounded-2xl border border-neutral-200/60 text-[11px] space-y-1">
                    <p><strong className="text-neutral-500">Jam Layanan:</strong> {chan.businessHours || '24 Jam'}</p>
                    <p><strong className="text-neutral-500">Estimasi Respon:</strong> {chan.responseTimeEstimate || 'Segera'}</p>
                    <p className="truncate text-purple-700 font-mono mt-1">{chan.contactUrl}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-neutral-100 flex items-center justify-between">
                  <button
                    onClick={() => {
                      updateSupportChannel(chan.id, { isActive: !chan.isActive });
                      showToast(`Status ${chan.channelName} diubah ke ${!chan.isActive ? 'Aktif' : 'Nonaktif'}`);
                    }}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition ${
                      chan.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-700'
                    }`}
                  >
                    {chan.isActive ? 'AKTIF (TAMPIL)' : 'NONAKTIF (SEMBUNYI)'}
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleOpenEditChannel(chan)}
                      className="p-2 text-neutral-600 hover:text-purple-600 hover:bg-purple-50 rounded-xl transition"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Hapus saluran ${chan.channelName}?`)) {
                          deleteSupportChannel(chan.id);
                          showToast('Saluran bantuan berhasil dihapus');
                        }
                      }}
                      className="p-2 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Attachment Upload Modal */}
      <AnimatePresence>
        {showAttachmentModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="text-base font-extrabold text-neutral-900">Tambah Lampiran Berkas / Tangkapan Layar</h3>
                <button onClick={() => setShowAttachmentModal(false)} className="text-neutral-400 hover:text-neutral-900">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs font-medium">
                <div>
                  <label className="block text-neutral-700 font-bold mb-1">Nama Berkas</label>
                  <input
                    type="text"
                    value={attachmentFormName}
                    onChange={(e) => setAttachmentFormName(e.target.value)}
                    placeholder="Contoh: log_printer_error.txt / screenshot.png"
                    className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-purple-600"
                  />
                </div>

                <div>
                  <label className="block text-neutral-700 font-bold mb-1">Tipe Berkas</label>
                  <select
                    value={attachmentFormType}
                    onChange={(e) => setAttachmentFormType(e.target.value as any)}
                    className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-xl font-bold cursor-pointer"
                  >
                    <option value="image">Gambar / Tangkapan Layar (PNG, JPG)</option>
                    <option value="pdf">Dokumen PDF (PDF)</option>
                    <option value="log">Log File System (TXT, LOG)</option>
                    <option value="file">Berkas Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-neutral-700 font-bold mb-1">URL Berkas / Gambar</label>
                  <input
                    type="text"
                    value={attachmentFormUrl}
                    onChange={(e) => setAttachmentFormUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-purple-600"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowAttachmentModal(false)}
                  className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl text-xs font-bold"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleAddAttachment}
                  className="px-5 py-2 bg-purple-950 hover:bg-black text-white rounded-xl text-xs font-bold"
                >
                  Lampirkan
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Support Channel Modal (Create / Edit) */}
      <AnimatePresence>
        {showChannelModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="text-base font-extrabold text-neutral-900">
                  {editingChannel ? 'Edit Saluran Dukungan' : 'Tambah Saluran Bantuan Baru'}
                </h3>
                <button onClick={() => setShowChannelModal(false)} className="text-neutral-400 hover:text-neutral-900">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveChannel} className="space-y-4 text-xs font-medium">
                <div>
                  <label className="block text-neutral-700 font-bold mb-1">Nama Saluran Bantuan *</label>
                  <input
                    type="text"
                    value={channelForm.channelName}
                    onChange={(e) => setChannelForm({ ...channelForm, channelName: e.target.value })}
                    placeholder="Contoh: WhatsApp Official Care"
                    className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-purple-600 font-bold"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-neutral-700 font-bold mb-1">Tipe Saluran</label>
                    <select
                      value={channelForm.type}
                      onChange={(e) => setChannelForm({ ...channelForm, type: e.target.value as any })}
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-xl font-bold cursor-pointer"
                    >
                      <option value="whatsapp">WhatsApp</option>
                      <option value="zalo">Zalo</option>
                      <option value="telegram">Telegram</option>
                      <option value="messenger">Facebook Messenger</option>
                      <option value="instagram">Instagram</option>
                      <option value="email">Email Ticket</option>
                      <option value="phone">Hotline Panggilan</option>
                      <option value="livechat">Live Chat Web</option>
                      <option value="custom">Custom URL Link</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-neutral-700 font-bold mb-1">Urutan Tampil (Display Order)</label>
                    <input
                      type="number"
                      value={channelForm.displayOrder}
                      onChange={(e) => setChannelForm({ ...channelForm, displayOrder: parseInt(e.target.value) || 1 })}
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-xl font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-neutral-700 font-bold mb-1">URL Kontak / Link Tujuan *</label>
                  <input
                    type="text"
                    value={channelForm.contactUrl}
                    onChange={(e) => setChannelForm({ ...channelForm, contactUrl: e.target.value })}
                    placeholder="Contoh: https://wa.me/6281234567890 / mailto:support@..."
                    className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-xl font-mono focus:ring-2 focus:ring-purple-600"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-neutral-700 font-bold mb-1">Jam Operasional</label>
                    <input
                      type="text"
                      value={channelForm.businessHours}
                      onChange={(e) => setChannelForm({ ...channelForm, businessHours: e.target.value })}
                      placeholder="Senin - Minggu: 24 Jam"
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-neutral-700 font-bold mb-1">Estimasi Respon</label>
                    <input
                      type="text"
                      value={channelForm.responseTimeEstimate}
                      onChange={(e) => setChannelForm({ ...channelForm, responseTimeEstimate: e.target.value })}
                      placeholder="< 10 Menit"
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-xl"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-neutral-700 font-bold mb-1">Deskripsi Singkat</label>
                  <textarea
                    rows={2}
                    value={channelForm.description}
                    onChange={(e) => setChannelForm({ ...channelForm, description: e.target.value })}
                    placeholder="Penjelasan layanan saluran bantuan..."
                    className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-xl"
                  />
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="channelActiveCheck"
                    checked={channelForm.isActive}
                    onChange={(e) => setChannelForm({ ...channelForm, isActive: e.target.checked })}
                    className="w-4 h-4 text-purple-600 rounded cursor-pointer"
                  />
                  <label htmlFor="channelActiveCheck" className="text-xs font-bold text-neutral-800 cursor-pointer">
                    Aktifkan Saluran Ini (Langsung terlihat di aplikasi tenant)
                  </label>
                </div>

                <div className="flex items-center justify-end gap-2 pt-4 border-t">
                  <button
                    type="button"
                    onClick={() => setShowChannelModal(false)}
                    className="px-4 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl text-xs font-bold"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-purple-950 hover:bg-black text-white rounded-xl text-xs font-bold"
                  >
                    {editingChannel ? 'Simpan Perubahan' : 'Tambah Saluran'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

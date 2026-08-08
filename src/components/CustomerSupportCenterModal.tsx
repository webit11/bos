import React, { useState } from 'react';
import { useStateContext } from '../context/StateContext';
import { SupportTicketAttachment } from '../types';
import { 
  HelpCircle, MessageSquare, Send, Paperclip, Image as ImageIcon, FileText, 
  CheckCircle2, Clock, ShieldAlert, Phone, Mail, Globe, Sparkles, 
  Copy, ExternalLink, ChevronDown, ChevronUp, AlertCircle, RefreshCw, 
  Monitor, Check, X, Megaphone, Server, Database, Wifi
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CustomerSupportCenterProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CustomerSupportCenterModal({ isOpen, onClose }: CustomerSupportCenterProps) {
  const { 
    currentUser, 
    supportChannels, 
    faqs, 
    troubleshootingGuides, 
    supportTickets, 
    announcements,
    createSupportTicket, 
    replySupportTicket 
  } = useStateContext();

  const [activeTab, setActiveTab] = useState<'channels' | 'new_ticket' | 'my_tickets' | 'faq_guides' | 'system_info'>('channels');
  
  // Selected Ticket in Tenant View
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  // New Ticket Form State
  const [newSubject, setNewSubject] = useState('');
  const [newCategory, setNewCategory] = useState<any>('technical');
  const [newPriority, setNewPriority] = useState<any>('medium');
  const [newMessage, setNewMessage] = useState('');
  const [newAttachments, setNewAttachments] = useState<SupportTicketAttachment[]>([]);
  const [attachmentName, setAttachmentName] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentType, setAttachmentType] = useState<'image' | 'pdf' | 'log'>('image');
  const [showAddAttachmentModal, setShowAddAttachmentModal] = useState(false);

  // Reply Message State
  const [replyText, setReplyText] = useState('');

  // Accordions State
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [openGuideId, setOpenGuideId] = useState<string | null>(troubleshootingGuides[0]?.id || null);
  const [checkedGuideSteps, setCheckedGuideSteps] = useState<Record<string, boolean>>({});

  // Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Filter tickets for current tenant user or company
  const myTenantTickets = supportTickets.filter(t => 
    t.tenantName.toLowerCase().includes(currentUser?.companyName?.toLowerCase() || '') ||
    t.requesterEmail.toLowerCase() === currentUser?.email?.toLowerCase() ||
    t.requesterName.toLowerCase() === currentUser?.name?.toLowerCase()
  );

  const selectedTicket = supportTickets.find(t => t.id === selectedTicketId) || myTenantTickets[0] || null;

  // Active Support Channels (Filter active only and sort by display order)
  const activeChannels = supportChannels
    .filter(c => c.isActive)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  // Auto-detected Device Info
  const deviceInfo = {
    browser: navigator.userAgent.includes('Chrome') ? 'Google Chrome' : navigator.userAgent.includes('Firefox') ? 'Mozilla Firefox' : 'Safari / WebKit',
    os: navigator.platform.includes('Win') ? 'Windows OS' : navigator.platform.includes('Mac') ? 'macOS' : 'Linux / Mobile OS',
    screenResolution: `${window.innerWidth} x ${window.innerHeight}`,
    appVersion: 'v2.4.0 (Production Stable Build)'
  };

  // Handle New Ticket Submit
  const handleCreateTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.trim() || !newMessage.trim()) {
      showToast('Harap isi subjek dan pesan detail kendala.');
      return;
    }

    const created = createSupportTicket({
      tenantId: currentUser?.brandId || 'tenant-1',
      tenantName: currentUser?.companyName || 'Perusahaan Resto & Retail',
      requesterName: currentUser?.name || 'Pengguna',
      requesterEmail: currentUser?.email || 'user@resto.id',
      requesterPhone: currentUser?.phone || '0812-3456-7890',
      requesterRole: currentUser?.role || 'User',
      subject: newSubject.trim(),
      category: newCategory,
      priority: newPriority,
      status: 'open',
      initialMessage: newMessage.trim(),
      attachments: newAttachments,
      deviceInfo
    });

    setNewSubject('');
    setNewMessage('');
    setNewAttachments([]);
    setSelectedTicketId(created.id);
    setActiveTab('my_tickets');
    showToast(`Tiket #${created.ticketNumber} berhasil dibuat! Tim helpdesk akan segera membalas.`);
  };

  // Handle Reply Ticket Submit
  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;

    replySupportTicket(selectedTicket.id, replyText.trim(), false, []);
    setReplyText('');
    showToast('Pesan balasan berhasil terkirim ke Tim Support.');
  };

  // Add Attachment in New Ticket
  const handleAddAttachment = () => {
    if (!attachmentUrl.trim()) return;
    const att: SupportTicketAttachment = {
      id: `att-${Date.now()}`,
      name: attachmentName.trim() || 'lampiran_file',
      url: attachmentUrl.trim(),
      type: attachmentType,
      size: '1.2 MB'
    };
    setNewAttachments(prev => [...prev, att]);
    setAttachmentName('');
    setAttachmentUrl('');
    setShowAddAttachmentModal(false);
  };

  // Copy Device Info
  const handleCopyDeviceInfo = () => {
    const text = `
=== BOS POS Device Specifications ===
Browser: ${deviceInfo.browser}
Operating System: ${deviceInfo.os}
Screen Resolution: ${deviceInfo.screenResolution}
App Version: ${deviceInfo.appVersion}
User: ${currentUser?.name} (${currentUser?.role})
Company: ${currentUser?.companyName}
Timestamp: ${new Date().toISOString()}
    `.trim();

    navigator.clipboard.writeText(text);
    showToast('Spesifikasi perangkat disalin ke clipboard!');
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
      default:
        return 'bg-neutral-100 text-neutral-800 border-neutral-200';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 font-sans">
      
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

      <motion.div 
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        className="bg-white rounded-3xl w-full max-w-5xl h-[92vh] max-h-[850px] shadow-2xl flex flex-col overflow-hidden border border-neutral-200"
      >
        
        {/* Modal Top Bar Header */}
        <div className="bg-neutral-900 text-white p-5 flex items-center justify-between shrink-0 border-b border-neutral-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-600 flex items-center justify-center font-bold text-white shadow-lg">
              <HelpCircle className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold tracking-tight">Pusat Bantuan & Customer Support</h3>
                <span className="flex items-center gap-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Sistem Normal
                </span>
              </div>
              <p className="text-xs text-neutral-400 font-medium">
                Solusi cepat kendala sistem, kontak bantuan langsung, FAQ, & pelacakan status tiket.
              </p>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="p-2 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-2xl transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="bg-neutral-100 border-b border-neutral-200/80 px-5 py-2 flex items-center gap-2 overflow-x-auto shrink-0 scrollbar-none">
          <button
            onClick={() => setActiveTab('channels')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'channels' ? 'bg-purple-950 text-white shadow-xs' : 'text-neutral-600 hover:bg-white'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-purple-400" />
            <span>Kontak Langsung ({activeChannels.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('new_ticket')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'new_ticket' ? 'bg-purple-950 text-white shadow-xs' : 'text-neutral-600 hover:bg-white'
            }`}
          >
            <HelpCircle className="w-4 h-4 text-emerald-400" />
            <span>Buat Tiket Bantuan</span>
          </button>

          <button
            onClick={() => setActiveTab('my_tickets')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'my_tickets' ? 'bg-purple-950 text-white shadow-xs' : 'text-neutral-600 hover:bg-white'
            }`}
          >
            <Clock className="w-4 h-4 text-amber-400" />
            <span>Tiket Saya ({myTenantTickets.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('faq_guides')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'faq_guides' ? 'bg-purple-950 text-white shadow-xs' : 'text-neutral-600 hover:bg-white'
            }`}
          >
            <FileText className="w-4 h-4 text-blue-400" />
            <span>FAQ & Panduan Mandiri</span>
          </button>

          <button
            onClick={() => setActiveTab('system_info')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'system_info' ? 'bg-purple-950 text-white shadow-xs' : 'text-neutral-600 hover:bg-white'
            }`}
          >
            <Monitor className="w-4 h-4 text-indigo-400" />
            <span>Status Sistem & Pengumuman</span>
          </button>
        </div>

        {/* Modal Body Content Area */}
        <div className="flex-1 overflow-y-auto p-6">
          
          {/* TAB 1: Direct Support Channels */}
          {activeTab === 'channels' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-lg font-extrabold text-neutral-900">Pilih Saluran Komunikasi Bantuan</h4>
                <p className="text-xs text-neutral-500 font-medium mt-1">
                  Hubungi tim bantuan teknis kami secara langsung melalui saluran favorit Anda.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {activeChannels.map(chan => (
                  <div key={chan.id} className="bg-white rounded-3xl p-5 border border-neutral-200/80 hover:border-purple-300 shadow-xs transition flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-800 font-bold flex items-center justify-center">
                          <MessageSquare className="w-5 h-5" />
                        </div>
                        <div>
                          <h5 className="text-sm font-extrabold text-neutral-900">{chan.channelName}</h5>
                          <span className="text-[10px] font-bold text-neutral-500 uppercase">{chan.type}</span>
                        </div>
                      </div>

                      <p className="text-xs text-neutral-600 mt-3 font-medium leading-relaxed">
                        {chan.description || 'Layanan bantuan resmi untuk solusi langsung.'}
                      </p>

                      <div className="mt-3 p-3 bg-neutral-50 rounded-2xl border border-neutral-200/60 text-[11px] space-y-1">
                        <p><strong className="text-neutral-500">Jam Layanan:</strong> {chan.businessHours || '24 Jam'}</p>
                        <p><strong className="text-neutral-500">Estimasi Respon:</strong> {chan.responseTimeEstimate || 'Segera'}</p>
                      </div>
                    </div>

                    <a
                      href={chan.contactUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full py-2.5 bg-purple-950 hover:bg-black text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition shadow-xs"
                    >
                      <span>Hubungi Sekarang</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: Create New Ticket */}
          {activeTab === 'new_ticket' && (
            <div className="max-w-2xl mx-auto space-y-6">
              <div>
                <h4 className="text-lg font-extrabold text-neutral-900">Buat Tiket Dukungan Teknis Baru</h4>
                <p className="text-xs text-neutral-500 font-medium mt-1">
                  Jelaskan kendala yang Anda alami secara detail agar tim teknisi Super Admin dapat memberikan solusi cepat.
                </p>
              </div>

              <form onSubmit={handleCreateTicketSubmit} className="space-y-4 text-xs font-medium bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs">
                <div>
                  <label className="block text-neutral-700 font-bold mb-1">Subjek Tiket / Judul Kendala *</label>
                  <input
                    type="text"
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    placeholder="Contoh: Printer bluetooth tidak mencetak struk kasir"
                    className="w-full p-3.5 bg-neutral-50 border border-neutral-200 rounded-2xl focus:ring-2 focus:ring-purple-600 font-bold"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-neutral-700 font-bold mb-1">Kategori Kendala</label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as any)}
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold cursor-pointer"
                    >
                      <option value="technical">Masalah Teknis & System Error</option>
                      <option value="hardware">Printer, Bluetooth, & Hardware</option>
                      <option value="billing">Tagihan & Paket Langganan</option>
                      <option value="account">Akun & Hak Akses Staf</option>
                      <option value="feature_request">Usulan Fitur Baru</option>
                      <option value="other">Pertanyaan Lainnya</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-neutral-700 font-bold mb-1">Tingkat Urgensi / Prioritas</label>
                    <select
                      value={newPriority}
                      onChange={(e) => setNewPriority(e.target.value as any)}
                      className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl font-bold cursor-pointer"
                    >
                      <option value="low">Rendah (Penyelesaian Biasa)</option>
                      <option value="medium">Sedang (Kendala Operasional Normal)</option>
                      <option value="high">Tinggi (Mengganggu Operasional Toko)</option>
                      <option value="urgent">Darurat / Merekam Sistem Mati (Urgent)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-neutral-700 font-bold mb-1">Penjelasan Detail Kendala *</label>
                  <textarea
                    rows={5}
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Jelaskan langkah-langkah terjadinya kendala, pesan error yang muncul, dan waktu kejadian..."
                    className="w-full p-3.5 bg-neutral-50 border border-neutral-200 rounded-2xl focus:ring-2 focus:ring-purple-600 leading-relaxed"
                    required
                  />
                </div>

                {/* Attachments Section */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-neutral-700 font-bold">Lampiran Tangkapan Layar / Dokumen</label>
                    <button
                      type="button"
                      onClick={() => setShowAddAttachmentModal(true)}
                      className="text-purple-700 hover:text-purple-900 font-bold flex items-center gap-1"
                    >
                      <Paperclip className="w-3.5 h-3.5" />
                      <span>+ Tambah Lampiran</span>
                    </button>
                  </div>

                  {newAttachments.length > 0 && (
                    <div className="p-3 bg-purple-50 rounded-2xl border border-purple-100 flex items-center gap-2 flex-wrap">
                      {newAttachments.map(att => (
                        <div key={att.id} className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-purple-200 text-xs font-semibold text-neutral-800 shadow-xs">
                          <span>{att.name}</span>
                          <button 
                            type="button"
                            onClick={() => setNewAttachments(prev => prev.filter(a => a.id !== att.id))} 
                            className="text-neutral-400 hover:text-red-600"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Auto detected device preview */}
                <div className="p-3.5 bg-neutral-50 rounded-2xl border border-neutral-200/60 text-[11px] space-y-1">
                  <p className="font-bold text-neutral-800 flex items-center gap-1.5">
                    <Monitor className="w-3.5 h-3.5 text-purple-600" />
                    <span>Spesifikasi Perangkat Terdeteksi Otomatis (Akan dikirim bersama tiket):</span>
                  </p>
                  <p className="text-neutral-500 font-mono">{deviceInfo.browser} • {deviceInfo.os} • {deviceInfo.screenResolution} • {deviceInfo.appVersion}</p>
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 bg-purple-950 hover:bg-black text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition shadow-md"
                >
                  <Send className="w-4 h-4" />
                  <span>Kirim Tiket Dukungan</span>
                </button>
              </form>
            </div>
          )}

          {/* TAB 3: My Tickets Thread View */}
          {activeTab === 'my_tickets' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">
              
              {/* Left Column: Tickets List */}
              <div className="lg:col-span-4 bg-white rounded-3xl border border-neutral-200/80 p-4 shadow-xs space-y-3 max-h-[600px] overflow-y-auto">
                <h5 className="text-xs font-extrabold text-neutral-900 uppercase tracking-wider px-2">Daftar Tiket Anda ({myTenantTickets.length})</h5>

                {myTenantTickets.length === 0 ? (
                  <div className="text-center py-12 text-neutral-400 text-xs font-medium">
                    <HelpCircle className="w-8 h-8 mx-auto mb-2 text-neutral-300" />
                    <p>Belum ada tiket bantuan yang dibuat.</p>
                  </div>
                ) : (
                  myTenantTickets.map(t => {
                    const isSelected = selectedTicket?.id === t.id;
                    return (
                      <button
                        key={t.id}
                        onClick={() => setSelectedTicketId(t.id)}
                        className={`w-full text-left p-3.5 rounded-2xl border transition flex flex-col gap-2 ${
                          isSelected ? 'bg-purple-950 text-white border-purple-900 shadow-md' : 'bg-neutral-50 hover:bg-neutral-100 border-neutral-200 text-neutral-900'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`text-[10px] font-mono font-bold ${isSelected ? 'text-purple-300' : 'text-purple-700'}`}>{t.ticketNumber}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${getStatusBadge(t.status)}`}>
                            {t.status.replace('_', ' ')}
                          </span>
                        </div>
                        <h6 className="text-xs font-bold line-clamp-1">{t.subject}</h6>
                        <p className={`text-[10px] ${isSelected ? 'text-purple-200' : 'text-neutral-400'}`}>
                          {new Date(t.updatedAt).toLocaleDateString('id-ID')}
                        </p>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Right Column: Selected Ticket Thread & Reply Box */}
              <div className="lg:col-span-8 bg-white rounded-3xl border border-neutral-200/80 p-6 shadow-xs flex flex-col justify-between min-h-[550px]">
                {selectedTicket ? (
                  <div className="flex-1 flex flex-col justify-between space-y-4">
                    
                    {/* Header info */}
                    <div className="pb-3 border-b border-neutral-100 flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-purple-700">{selectedTicket.ticketNumber}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${getStatusBadge(selectedTicket.status)}`}>
                            {selectedTicket.status.replace('_', ' ')}
                          </span>
                        </div>
                        <h4 className="text-base font-extrabold text-neutral-900 mt-1">{selectedTicket.subject}</h4>
                      </div>

                      <div className="text-right text-xs">
                        <p className="text-neutral-500 font-medium">Agen Support:</p>
                        <p className="font-extrabold text-neutral-900">{selectedTicket.assignedAgent || 'Tim Helpdesk'}</p>
                      </div>
                    </div>

                    {/* Messages thread */}
                    <div className="flex-1 overflow-y-auto space-y-4 max-h-[380px] pr-1">
                      {selectedTicket.messages.map(msg => (
                        <div
                          key={msg.id}
                          className={`p-4 rounded-2xl max-w-[85%] text-xs space-y-2 ${
                            msg.sender === 'tenant'
                              ? 'bg-purple-950 text-white ml-auto shadow-xs'
                              : 'bg-neutral-100 text-neutral-900 mr-auto border border-neutral-200/80'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] border-b pb-1 opacity-80 border-current">
                            <span className="font-bold">{msg.senderName} ({msg.senderRole || 'Support'})</span>
                            <span>{new Date(msg.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <p className="leading-relaxed whitespace-pre-line">{msg.text}</p>
                        </div>
                      ))}
                    </div>

                    {/* Reply form */}
                    <form onSubmit={handleSendReply} className="space-y-3 pt-3 border-t border-neutral-100">
                      <textarea
                        rows={2}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Ketik balasan Anda..."
                        className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-2xl text-xs font-medium focus:ring-2 focus:ring-purple-600"
                      />
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="px-5 py-2 bg-purple-950 hover:bg-black text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Kirim Balasan</span>
                        </button>
                      </div>
                    </form>

                  </div>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-neutral-400 text-xs font-medium py-16">
                    <p>Pilih tiket untuk melihat percakapan.</p>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 4: FAQ & Interactive Troubleshooting Guides */}
          {activeTab === 'faq_guides' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">
              
              {/* Left Column: FAQ Accordion (6 Cols) */}
              <div className="lg:col-span-6 space-y-4">
                <h4 className="text-base font-extrabold text-neutral-900">Pertanyaan Sering Diajukan (FAQ)</h4>

                <div className="space-y-3">
                  {faqs.map((faq, idx) => {
                    const isOpen = openFaqIndex === idx;
                    return (
                      <div key={faq.id} className="bg-white rounded-2xl border border-neutral-200/80 overflow-hidden shadow-xs">
                        <button
                          onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                          className="w-full p-4 text-left font-bold text-xs text-neutral-900 flex items-center justify-between hover:bg-neutral-50"
                        >
                          <span>{faq.question}</span>
                          {isOpen ? <ChevronUp className="w-4 h-4 text-purple-600 shrink-0" /> : <ChevronDown className="w-4 h-4 text-neutral-400 shrink-0" />}
                        </button>

                        {isOpen && (
                          <div className="p-4 pt-0 text-xs text-neutral-600 leading-relaxed border-t border-neutral-100 bg-neutral-50/50">
                            {faq.answer}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Step-by-Step Troubleshooting Guides (6 Cols) */}
              <div className="lg:col-span-6 space-y-4">
                <h4 className="text-base font-extrabold text-neutral-900">Panduan Troubleshooting Mandiri</h4>

                <div className="space-y-4">
                  {troubleshootingGuides.map(guide => {
                    const isSelected = openGuideId === guide.id;
                    return (
                      <div key={guide.id} className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs space-y-3">
                        <div className="flex items-center justify-between cursor-pointer" onClick={() => setOpenGuideId(isSelected ? null : guide.id)}>
                          <div>
                            <span className="text-[10px] font-bold uppercase bg-purple-100 text-purple-800 px-2.5 py-0.5 rounded-full">{guide.category}</span>
                            <h5 className="text-sm font-extrabold text-neutral-900 mt-1">{guide.title}</h5>
                          </div>
                          {isSelected ? <ChevronUp className="w-4 h-4 text-purple-600" /> : <ChevronDown className="w-4 h-4 text-neutral-400" />}
                        </div>

                        {isSelected && (
                          <div className="pt-2 border-t border-neutral-100 space-y-2 text-xs">
                            <p className="text-neutral-500 font-medium">{guide.description}</p>
                            <div className="space-y-2 pt-2">
                              {guide.steps.map((st, sIdx) => {
                                const stepKey = `${guide.id}-${sIdx}`;
                                const isDone = !!checkedGuideSteps[stepKey];
                                return (
                                  <label key={sIdx} className="flex items-start gap-2.5 p-2 rounded-xl hover:bg-neutral-50 cursor-pointer text-neutral-800 font-medium">
                                    <input
                                      type="checkbox"
                                      checked={isDone}
                                      onChange={(e) => setCheckedGuideSteps(prev => ({ ...prev, [stepKey]: e.target.checked }))}
                                      className="w-4 h-4 text-purple-600 rounded mt-0.5"
                                    />
                                    <span className={isDone ? 'line-through text-neutral-400' : ''}>{st}</span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          )}

          {/* TAB 5: System Status, Announcements, & Device Info */}
          {activeTab === 'system_info' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">
              
              {/* System Operational Status (6 Cols) */}
              <div className="lg:col-span-6 space-y-4">
                <h4 className="text-base font-extrabold text-neutral-900">Status Operasional Cloud Server</h4>

                <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs space-y-3 text-xs">
                  <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-2xl border border-emerald-100">
                    <div className="flex items-center gap-2.5">
                      <Server className="w-4 h-4 text-emerald-600" />
                      <span className="font-bold text-emerald-950">Cloud Server REST API</span>
                    </div>
                    <span className="bg-emerald-200 text-emerald-900 font-bold px-2.5 py-0.5 rounded-full text-[10px]">OPERASIONAL 99.9%</span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-2xl border border-emerald-100">
                    <div className="flex items-center gap-2.5">
                      <Database className="w-4 h-4 text-emerald-600" />
                      <span className="font-bold text-emerald-950">Database Firestore Engine</span>
                    </div>
                    <span className="bg-emerald-200 text-emerald-900 font-bold px-2.5 py-0.5 rounded-full text-[10px]">NORMAL</span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-2xl border border-emerald-100">
                    <div className="flex items-center gap-2.5">
                      <Wifi className="w-4 h-4 text-emerald-600" />
                      <span className="font-bold text-emerald-950">Sinkronisasi Kasir Offline POS</span>
                    </div>
                    <span className="bg-emerald-200 text-emerald-900 font-bold px-2.5 py-0.5 rounded-full text-[10px]">AKTIF</span>
                  </div>
                </div>

                {/* Device Specifications Box */}
                <div className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h5 className="text-xs font-extrabold text-neutral-900 uppercase tracking-wider">Informasi Perangkat Kasir</h5>
                    <button
                      onClick={handleCopyDeviceInfo}
                      className="px-3 py-1.5 bg-purple-950 hover:bg-black text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin Info Perangkat</span>
                    </button>
                  </div>

                  <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200/60 font-mono text-xs space-y-1">
                    <p><strong className="text-neutral-500">Browser:</strong> {deviceInfo.browser}</p>
                    <p><strong className="text-neutral-500">Sistem Operasi:</strong> {deviceInfo.os}</p>
                    <p><strong className="text-neutral-500">Resolusi Layar:</strong> {deviceInfo.screenResolution}</p>
                    <p><strong className="text-neutral-500">Versi Aplikasi:</strong> {deviceInfo.appVersion}</p>
                  </div>
                </div>
              </div>

              {/* Broadcast Announcements (6 Cols) */}
              <div className="lg:col-span-6 space-y-4">
                <h4 className="text-base font-extrabold text-neutral-900">Pengumuman & Update Sistem Super Admin</h4>

                <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                  {announcements.length === 0 ? (
                    <div className="bg-white p-6 rounded-3xl border border-neutral-200 text-center text-neutral-400 text-xs">
                      <p>Belum ada pengumuman terbaru.</p>
                    </div>
                  ) : (
                    announcements.map(ann => (
                      <div key={ann.id} className="bg-white rounded-3xl p-5 border border-neutral-200/80 shadow-xs space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase bg-purple-100 text-purple-800 px-2.5 py-0.5 rounded-full">
                            {ann.type}
                          </span>
                          <span className="text-[10px] text-neutral-400 font-medium">
                            {new Date(ann.publishedAt).toLocaleDateString('id-ID')}
                          </span>
                        </div>
                        <h5 className="text-sm font-extrabold text-neutral-900">{ann.title}</h5>
                        <p className="text-xs text-neutral-600 font-medium leading-relaxed">{ann.content}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          )}

        </div>

      </motion.div>

      {/* Attachment Modal in New Ticket Form */}
      <AnimatePresence>
        {showAddAttachmentModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="text-base font-extrabold text-neutral-900">Tambah Lampiran Berkas</h3>
                <button onClick={() => setShowAddAttachmentModal(false)} className="text-neutral-400 hover:text-neutral-900">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs font-medium">
                <div>
                  <label className="block text-neutral-700 font-bold mb-1">Nama Berkas</label>
                  <input
                    type="text"
                    value={attachmentName}
                    onChange={(e) => setAttachmentName(e.target.value)}
                    placeholder="Contoh: foto_struk.jpg / error_log.txt"
                    className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-neutral-700 font-bold mb-1">URL Berkas / Gambar</label>
                  <input
                    type="text"
                    value={attachmentUrl}
                    onChange={(e) => setAttachmentUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full p-3 bg-neutral-50 border border-neutral-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddAttachmentModal(false)}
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

    </div>
  );
}

import React, { useState } from 'react';
import { 
  QrCode, Plus, Trash2, Globe, Utensils, Star, MessageSquare, 
  Instagram, Facebook, Video, Link, CreditCard, Lock, Check, Upload, X, Image as ImageIcon
} from 'lucide-react';
import { CustomQRCodeConfig, QRCodeType, QRCodePosition, QRCodeSize } from '../types';
import { optimizeAndCompressImage } from '../lib/imageOptimizer';

export const getQRCodeImageUrl = (qr: CustomQRCodeConfig): string => {
  if (qr.type === 'qris_image') {
    return qr.urlOrImage || '';
  }
  if (!qr.urlOrImage || !qr.urlOrImage.trim()) {
    return '';
  }
  let url = qr.urlOrImage.trim();
  if (qr.type === 'whatsapp' && !url.startsWith('http')) {
    const cleanNum = url.replace(/[^0-9]/g, '');
    url = `https://wa.me/${cleanNum}`;
  } else if (qr.type === 'instagram' && !url.startsWith('http')) {
    const handle = url.replace('@', '');
    url = `https://instagram.com/${handle}`;
  } else if (qr.type === 'facebook' && !url.startsWith('http')) {
    url = `https://facebook.com/${url}`;
  } else if (qr.type === 'tiktok' && !url.startsWith('http')) {
    const handle = url.replace('@', '');
    url = `https://tiktok.com/@${handle}`;
  } else if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = `https://${url}`;
  }
  return `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(url)}`;
};

export const getQRTypeInfo = (type: QRCodeType) => {
  switch (type) {
    case 'qris_image':
      return { 
        label: 'Static QRIS (Gambar Payment)', 
        icon: <CreditCard className="w-4 h-4 text-emerald-600" />, 
        bg: 'bg-emerald-50 text-emerald-900 border-emerald-200',
        placeholder: 'Upload gambar QRIS statis'
      };
    case 'website':
      return { 
        label: 'Website Utama', 
        icon: <Globe className="w-4 h-4 text-blue-600" />, 
        bg: 'bg-blue-50 text-blue-900 border-blue-200',
        placeholder: 'https://perusahaan.com'
      };
    case 'digital_menu':
      return { 
        label: 'Digital Menu & QR Order', 
        icon: <Utensils className="w-4 h-4 text-amber-600" />, 
        bg: 'bg-amber-50 text-amber-900 border-amber-200',
        placeholder: 'https://menu.perusahaan.com'
      };
    case 'google_review':
      return { 
        label: 'Google Review / Rating', 
        icon: <Star className="w-4 h-4 text-yellow-600" />, 
        bg: 'bg-yellow-50 text-yellow-900 border-yellow-200',
        placeholder: 'https://g.page/r/ulasan-kami'
      };
    case 'whatsapp':
      return { 
        label: 'WhatsApp Chat / CS', 
        icon: <MessageSquare className="w-4 h-4 text-emerald-600" />, 
        bg: 'bg-emerald-50 text-emerald-900 border-emerald-200',
        placeholder: '081234567890 atau https://wa.me/62812...'
      };
    case 'instagram':
      return { 
        label: 'Instagram Profile', 
        icon: <Instagram className="w-4 h-4 text-pink-600" />, 
        bg: 'bg-pink-50 text-pink-900 border-pink-200',
        placeholder: '@username.usaha'
      };
    case 'facebook':
      return { 
        label: 'Facebook Page', 
        icon: <Facebook className="w-4 h-4 text-indigo-600" />, 
        bg: 'bg-indigo-50 text-indigo-900 border-indigo-200',
        placeholder: 'nama.halaman.facebook'
      };
    case 'tiktok':
      return { 
        label: 'TikTok Profile', 
        icon: <Video className="w-4 h-4 text-neutral-800" />, 
        bg: 'bg-neutral-100 text-neutral-900 border-neutral-300',
        placeholder: '@username.tiktok'
      };
    case 'custom_url':
    default:
      return { 
        label: 'Custom Link / URL', 
        icon: <Link className="w-4 h-4 text-purple-600" />, 
        bg: 'bg-purple-50 text-purple-900 border-purple-200',
        placeholder: 'https://linktr.ee/usaha'
      };
  }
};

interface ReceiptQRCodesSectionProps {
  qrCodes: CustomQRCodeConfig[];
  onUpdateQRCodes: (newCodes: CustomQRCodeConfig[]) => void;
  disabled?: boolean;
}

export const ReceiptQRCodesSection: React.FC<ReceiptQRCodesSectionProps> = ({
  qrCodes,
  onUpdateQRCodes,
  disabled = false
}) => {
  const [showAddModal, setShowAddModal] = useState(false);

  const handleToggleEnable = (id: string, enabled: boolean) => {
    if (disabled) return;
    const updated = qrCodes.map(q => q.id === id ? { ...q, enabled } : q);
    onUpdateQRCodes(updated);
  };

  const handleUpdateItem = (id: string, updates: Partial<CustomQRCodeConfig>) => {
    if (disabled) return;
    const updated = qrCodes.map(q => q.id === id ? { ...q, ...updates } : q);
    onUpdateQRCodes(updated);
  };

  const handleDeleteItem = (id: string) => {
    if (disabled) return;
    const updated = qrCodes.filter(q => q.id !== id);
    onUpdateQRCodes(updated);
  };

  const handleAddPreset = (type: QRCodeType) => {
    if (disabled) return;
    const typeInfo = getQRTypeInfo(type);
    const newQR: CustomQRCodeConfig = {
      id: `qr-${type}-${Date.now()}`,
      type,
      label: type === 'qris_image' ? 'Scan QRIS Pembayaran' : typeInfo.label,
      urlOrImage: '',
      enabled: true,
      position: 'bottom',
      size: 'medium'
    };
    onUpdateQRCodes([...qrCodes, newQR]);
    setShowAddModal(false);
  };

  const handleFileUpload = async (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await optimizeAndCompressImage(file, 'receipt');
      handleUpdateItem(id, { urlOrImage: compressed });
    } catch (err) {
      console.error("Gagal memproses gambar QRIS:", err);
    }
  };

  return (
    <div className={`bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-5 transition ${
      disabled ? 'opacity-80' : ''
    }`}>
      {/* Section Header */}
      <div className="flex items-center justify-between pb-3 border-b border-gray-100">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-neutral-900 text-white rounded-xl shadow-2xs">
            <QrCode className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-extrabold text-black uppercase tracking-wider">5. QR Codes Configuration</h3>
            <p className="text-[10px] text-gray-400 font-medium">
              Konfigurasi kode QR untuk Pembayaran QRIS, Digital Menu, Google Review, WhatsApp, atau Medsos
            </p>
          </div>
        </div>
        {disabled && (
          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-1 rounded-lg border border-amber-200 flex items-center gap-1">
            <Lock className="w-3 h-3" /> Read-Only
          </span>
        )}
      </div>

      {/* QR Codes List */}
      <div className="space-y-4">
        {qrCodes.length === 0 ? (
          <div className="text-center py-6 px-4 bg-neutral-50 rounded-2xl border border-dashed border-gray-200 space-y-2">
            <QrCode className="w-8 h-8 text-gray-300 mx-auto" />
            <div className="text-xs font-bold text-gray-600">Belum Ada Kode QR Yang Dikonfigurasi</div>
            <p className="text-[10px] text-gray-400 max-w-sm mx-auto">
              Klik tombol di bawah untuk menambahkan Kode QRIS, Website, Menu Digital, atau Media Sosial ke nota cetak Anda.
            </p>
          </div>
        ) : (
          qrCodes.map((qr) => {
            const typeInfo = getQRTypeInfo(qr.type);
            return (
              <div 
                key={qr.id}
                className={`p-4 rounded-2xl border transition-all ${
                  qr.enabled 
                    ? 'bg-neutral-50/80 border-gray-200 shadow-2xs' 
                    : 'bg-neutral-100/50 border-gray-200 opacity-60'
                }`}
              >
                {/* Item Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-200/60 mb-3">
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-1 rounded-xl text-[10px] font-bold border flex items-center gap-1.5 ${typeInfo.bg}`}>
                      {typeInfo.icon}
                      <span>{typeInfo.label}</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Enable Toggle */}
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <span className="text-[11px] font-bold text-neutral-700">
                        {qr.enabled ? 'Aktif' : 'Nonaktif'}
                      </span>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => handleToggleEnable(qr.id, !qr.enabled)}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none ${
                          qr.enabled ? 'bg-black' : 'bg-gray-300'
                        } ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                            qr.enabled ? 'translate-x-4.5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </label>

                    {/* Delete Button */}
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleDeleteItem(qr.id)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition disabled:opacity-50"
                      title="Hapus Kode QR"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Item Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {/* Label Input */}
                  <div>
                    <label className="block text-[10px] text-gray-500 font-extrabold uppercase tracking-wider mb-1">
                      Label / Judul Kode QR
                    </label>
                    <input
                      type="text"
                      disabled={disabled}
                      value={qr.label}
                      onChange={(e) => handleUpdateItem(qr.id, { label: e.target.value })}
                      placeholder="e.g. Scan QRIS Pembayaran / Follow IG Kami"
                      className="w-full p-2.5 bg-white border border-gray-200 rounded-xl font-bold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black text-xs disabled:bg-neutral-100 disabled:text-neutral-500"
                    />
                  </div>

                  {/* URL or Image Upload Input */}
                  <div>
                    <label className="block text-[10px] text-gray-500 font-extrabold uppercase tracking-wider mb-1">
                      {qr.type === 'qris_image' ? 'Upload Gambar QRIS' : 'URL / Username / Link'}
                    </label>
                    {qr.type === 'qris_image' ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          disabled={disabled}
                          value={qr.urlOrImage ? (qr.urlOrImage.startsWith('data:') ? 'Gambar ter-upload' : qr.urlOrImage) : ''}
                          onChange={(e) => handleUpdateItem(qr.id, { urlOrImage: e.target.value })}
                          placeholder="Base64 / URL Gambar QRIS"
                          className="flex-1 p-2.5 bg-white border border-gray-200 rounded-xl font-medium text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black text-xs disabled:bg-neutral-100"
                        />
                        <label className={`p-2.5 bg-neutral-900 text-white rounded-xl text-xs font-bold cursor-pointer hover:bg-black transition flex items-center gap-1 shrink-0 ${
                          disabled ? 'opacity-50 cursor-not-allowed' : ''
                        }`}>
                          <Upload className="w-3.5 h-3.5" />
                          <span>Browse</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={disabled}
                            onChange={(e) => handleFileUpload(qr.id, e)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    ) : (
                      <input
                        type="text"
                        disabled={disabled}
                        value={qr.urlOrImage}
                        onChange={(e) => handleUpdateItem(qr.id, { urlOrImage: e.target.value })}
                        placeholder={typeInfo.placeholder}
                        className="w-full p-2.5 bg-white border border-gray-200 rounded-xl font-medium text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black text-xs disabled:bg-neutral-100 disabled:text-neutral-500"
                      />
                    )}
                  </div>

                  {/* Position Radio Cards */}
                  <div>
                    <label className="block text-[10px] text-gray-500 font-extrabold uppercase tracking-wider mb-1">
                      Posisi Pada Struk
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => handleUpdateItem(qr.id, { position: 'top' })}
                        className={`p-2 rounded-xl text-xs font-bold border transition text-center ${
                          qr.position === 'top'
                            ? 'bg-neutral-900 text-white border-neutral-900 shadow-2xs'
                            : 'bg-white text-neutral-700 border-gray-200 hover:bg-neutral-50'
                        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        Atas (Header)
                      </button>

                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => handleUpdateItem(qr.id, { position: 'bottom' })}
                        className={`p-2 rounded-xl text-xs font-bold border transition text-center ${
                          qr.position === 'bottom'
                            ? 'bg-neutral-900 text-white border-neutral-900 shadow-2xs'
                            : 'bg-white text-neutral-700 border-gray-200 hover:bg-neutral-50'
                        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        Bawah (Footer)
                      </button>
                    </div>
                  </div>

                  {/* Size Radio Cards */}
                  <div>
                    <label className="block text-[10px] text-gray-500 font-extrabold uppercase tracking-wider mb-1">
                      Ukuran Cetak Kode QR
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['small', 'medium', 'large'] as QRCodeSize[]).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          disabled={disabled}
                          onClick={() => handleUpdateItem(qr.id, { size: sz })}
                          className={`p-2 rounded-xl text-xs font-bold border transition text-center capitalize ${
                            qr.size === sz
                              ? 'bg-neutral-900 text-white border-neutral-900 shadow-2xs'
                              : 'bg-white text-neutral-700 border-gray-200 hover:bg-neutral-50'
                          } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          {sz === 'small' ? 'Kecil (64px)' : sz === 'medium' ? 'Sedang (96px)' : 'Besar (128px)'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add New QR Code Trigger */}
      <div className="pt-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setShowAddModal(true)}
          className={`w-full py-3 px-4 bg-neutral-900 hover:bg-black text-white rounded-2xl text-xs font-extrabold transition flex items-center justify-center gap-2 shadow-xs active:scale-98 ${
            disabled ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        >
          <Plus className="w-4 h-4 text-emerald-400" />
          <span>Tambah Kode QR Baru (QRIS / URL / Medsos)</span>
        </button>
      </div>

      {/* PRESET SELECTION MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-gray-100 animate-scaleUp">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-neutral-100 text-black rounded-xl">
                  <QrCode className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-black">Pilih Tipe Kode QR</h3>
                  <p className="text-[11px] text-gray-400">Pilih jenis QR code yang ingin Anda tambahkan ke nota</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 text-gray-400 hover:text-black hover:bg-neutral-100 rounded-xl transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(
                [
                  'qris_image', 
                  'digital_menu', 
                  'google_review', 
                  'whatsapp', 
                  'instagram', 
                  'website', 
                  'tiktok', 
                  'facebook', 
                  'custom_url'
                ] as QRCodeType[]
              ).map((type) => {
                const info = getQRTypeInfo(type);
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleAddPreset(type)}
                    className="p-3 bg-neutral-50 hover:bg-neutral-100 border border-gray-200 rounded-2xl text-left transition flex flex-col justify-between items-start gap-2.5 hover:border-black group"
                  >
                    <div className="p-2 bg-white rounded-xl border border-gray-200 group-hover:scale-105 transition">
                      {info.icon}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-neutral-900 group-hover:text-black">{info.label}</div>
                      <div className="text-[9px] text-gray-400 mt-0.5">Klik untuk mebuat</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl text-xs font-bold transition"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

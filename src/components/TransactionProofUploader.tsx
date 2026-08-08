import React, { useState, useRef } from 'react';
import { Camera, Upload, Eye, RefreshCw, Trash2, CheckCircle2, AlertCircle, X, Image as ImageIcon } from 'lucide-react';
import { optimizeAndCompressImage, ImageModulePreset } from '../lib/imageOptimizer';

export interface TransactionProofUploaderProps {
  value: string | null | undefined;
  onChange: (dataUrl: string | null) => void;
  required?: boolean;
  label?: string;
  preset?: ImageModulePreset;
  disabled?: boolean;
}

export const TransactionProofUploader: React.FC<TransactionProofUploaderProps> = ({
  value,
  onChange,
  required = true,
  label = 'Bukti Transaksi (Nota / Faktur / Transfer)',
  preset = 'receipt',
  disabled = false
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showLightbox, setShowLightbox] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Helper to calculate approximate size from Base64 string
  const getBase64SizeBytes = (base64Str: string): number => {
    if (!base64Str) return 0;
    const base64 = base64Str.split(',')[1] || base64Str;
    const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
    return (base64.length * 3) / 4 - padding;
  };

  const formatSize = (bytes: number): string => {
    if (bytes <= 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const currentSizeBytes = value ? getBase64SizeBytes(value) : 0;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);

    // Validate format
    const validFormats = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    const extension = file.name.split('.').pop()?.toLowerCase();
    const validExts = ['jpg', 'jpeg', 'png', 'webp'];

    if (!validFormats.includes(file.type) && (!extension || !validExts.includes(extension))) {
      setErrorMsg('Format file tidak didukung. Harap unggah foto berformat JPG, PNG, atau WEBP.');
      if (e.target) e.target.value = '';
      return;
    }

    try {
      setIsProcessing(true);
      // Process & compress image below 1MB
      const activePreset: ImageModulePreset = (preset as ImageModulePreset) || 'receipt';
      const compressedDataUrl = await optimizeAndCompressImage(file, activePreset, 0.85);
      const compressedBytes = getBase64SizeBytes(compressedDataUrl);

      if (compressedBytes > 1024 * 1024) {
        // Enforce extra compression pass if still > 1MB
        const retryCompressed = await optimizeAndCompressImage(compressedDataUrl, 'receipt', 0.65);
        onChange(retryCompressed);
      } else {
        onChange(compressedDataUrl);
      }
    } catch (err) {
      console.error('Error processing transaction proof:', err);
      setErrorMsg('Gagal memproses gambar. Silakan coba unggah foto lain.');
    } finally {
      setIsProcessing(false);
      if (e.target) e.target.value = '';
    }
  };

  return (
    <div className="space-y-1.5 text-xs">
      <div className="flex justify-between items-center">
        <label className="font-extrabold text-neutral-800 block flex items-center gap-1">
          <span>{label}</span>
          {required && <span className="text-red-500 font-bold">*</span>}
        </label>
        {value && (
          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[10px] font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>{formatSize(currentSizeBytes)} (Terkompresi &lt; 1MB)</span>
          </span>
        )}
      </div>

      {/* Hidden File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled || isProcessing}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled || isProcessing}
      />

      {/* Processing Spinner */}
      {isProcessing && (
        <div className="p-4 bg-neutral-50 rounded-2xl border border-dashed border-purple-300 flex items-center justify-center gap-3 text-purple-700 font-bold animate-pulse">
          <RefreshCw className="w-4 h-4 animate-spin text-purple-600" />
          <span>Mengompresi & Memproses Bukti Transaksi...</span>
        </div>
      )}

      {/* Upload Buttons when no image value */}
      {!value && !isProcessing && (
        <div className="space-y-1.5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              disabled={disabled}
              className="py-2.5 px-3 bg-neutral-900 hover:bg-black text-white rounded-xl font-bold transition flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-[0.98]"
            >
              <Camera className="w-4 h-4 text-purple-300" />
              <span>Foto Kamera</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled}
              className="py-2.5 px-3 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-xl font-bold transition flex items-center justify-center gap-2 border border-neutral-200 cursor-pointer active:scale-[0.98]"
            >
              <Upload className="w-4 h-4 text-neutral-600" />
              <span>Pilih File</span>
            </button>
          </div>
          <p className="text-[10px] text-neutral-400 font-medium text-center">
            Format yang didukung: JPG, PNG, WEBP. Kompresi otomatis di bawah 1 MB.
          </p>
        </div>
      )}

      {/* Thumbnail Preview with View, Replace, Remove buttons */}
      {value && !isProcessing && (
        <div className="p-2.5 bg-neutral-50 rounded-2xl border border-neutral-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-14 h-14 bg-neutral-200 rounded-xl overflow-hidden shrink-0 border border-neutral-300">
              <img
                src={value}
                alt="Bukti Transaksi"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-neutral-900 truncate">
                Bukti Transaksi
              </p>
              <p className="text-[10px] text-neutral-500 font-mono">
                Ukuran: {formatSize(currentSizeBytes)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setShowLightbox(true)}
              className="p-1.5 bg-white hover:bg-neutral-100 text-neutral-700 rounded-lg border border-neutral-200 transition"
              title="Lihat Bukti"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-1.5 bg-white hover:bg-neutral-100 text-neutral-700 rounded-lg border border-neutral-200 transition"
              title="Ganti Foto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChange(null)}
              className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg border border-red-200 transition"
              title="Hapus Foto"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Error Message */}
      {errorMsg && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-[11px] font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Lightbox Modal */}
      {showLightbox && value && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full p-4 space-y-3 shadow-2xl relative">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
              <span className="font-extrabold text-xs text-neutral-900 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-purple-600" />
                <span>Lampiran Bukti Transaksi</span>
              </span>
              <button
                type="button"
                onClick={() => setShowLightbox(false)}
                className="p-1 text-neutral-400 hover:text-neutral-800 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[70vh] overflow-auto bg-neutral-100 rounded-2xl flex items-center justify-center p-2 border border-neutral-200">
              <img
                src={value}
                alt="Bukti Transaksi Full"
                className="max-w-full max-h-full object-contain rounded-lg"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="flex justify-between items-center pt-1 text-[11px] text-neutral-500 font-mono">
              <span>{formatSize(currentSizeBytes)}</span>
              <button
                type="button"
                onClick={() => setShowLightbox(false)}
                className="px-4 py-1.5 bg-neutral-900 text-white font-bold rounded-xl"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React from 'react';
import { Wifi, WifiOff, RefreshCw, CheckCircle2, Clock, Trash2, ShieldCheck, Database, X, AlertTriangle, Smartphone } from 'lucide-react';
import { useStateContext } from '../context/StateContext';

interface OfflineSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OfflineSyncModal: React.FC<OfflineSyncModalProps> = ({ isOpen, onClose }) => {
  const { 
    isOffline, 
    isForceOffline, 
    setIsForceOffline, 
    offlineQueue, 
    syncOfflineData, 
    clearOfflineQueue,
    lastSyncTime 
  } = useStateContext();

  if (!isOpen) return null;

  const pendingItems = offlineQueue.filter(i => i.status === 'pending');
  const syncedItems = offlineQueue.filter(i => i.status === 'synced');

  const handleSyncAll = () => {
    const result = syncOfflineData();
    alert(`Sukses! ${result.syncedCount} data offline berhasil disinkronkan ke Cloud Server.`);
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-scaleUp text-xs font-sans">
        
        {/* Header */}
        <div className={`p-4 text-white flex items-center justify-between ${isOffline ? 'bg-amber-600' : 'bg-neutral-900'}`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isOffline ? 'bg-amber-500/40 text-amber-100' : 'bg-emerald-500/20 text-emerald-400'}`}>
              {isOffline ? <WifiOff className="w-5 h-5" /> : <Wifi className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-extrabold text-sm tracking-wide">
                {isOffline ? 'Mode Offline (Luring)' : 'Mode Online (Daring)'}
              </h3>
              <p className="text-[10px] text-white/80 font-medium">
                {isOffline ? 'Tersimpan lokal di perangkat, siap sinkronisasi' : 'Terhubung langsung dengan cloud database'}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4 overflow-y-auto flex-1">
          
          {/* Status Box */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3 bg-neutral-50 border border-neutral-200/80 rounded-xl space-y-1">
              <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block">Status Koneksi</span>
              <div className="flex items-center gap-1.5 font-black text-neutral-800 text-xs">
                {isOffline ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                    <span className="text-amber-700">Terputus / Offline</span>
                  </>
                ) : (
                  <>
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="text-emerald-700">Online & Stabil</span>
                  </>
                )}
              </div>
            </div>

            <div className="p-3 bg-neutral-50 border border-neutral-200/80 rounded-xl space-y-1">
              <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block">Antrean Unsynced</span>
              <div className="flex items-center gap-1.5 font-black text-neutral-800 text-xs">
                <Database className="w-3.5 h-3.5 text-neutral-500" />
                <span>{pendingItems.length} Transaksi Pend</span>
              </div>
            </div>
          </div>

          {/* Toggle Offline Simulation */}
          <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="font-extrabold text-amber-900 text-xs flex items-center gap-1">
                <Smartphone className="w-3.5 h-3.5 text-amber-700" />
                Simulasi Mode Offline
              </span>
              <p className="text-[10px] text-amber-700 font-medium">Paksa aplikasi berjalan luring untuk uji coba POS & Absensi</p>
            </div>
            <button
              onClick={() => setIsForceOffline(!isForceOffline)}
              className={`px-3 py-1.5 rounded-lg font-bold text-[10px] uppercase tracking-wider transition ${
                isForceOffline 
                  ? 'bg-amber-600 text-white shadow-xs' 
                  : 'bg-neutral-200 text-neutral-700 hover:bg-neutral-300'
              }`}
            >
              {isForceOffline ? 'Aktif' : 'Nonaktif'}
            </button>
          </div>

          {/* Unsynced Queue List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-neutral-800 text-xs uppercase tracking-wide flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-neutral-500" />
                Daftar Transaksi Offline Pending ({pendingItems.length})
              </h4>
              {pendingItems.length > 0 && !isOffline && (
                <button
                  onClick={handleSyncAll}
                  className="text-[10px] font-extrabold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  Sinkronkan Sekarang
                </button>
              )}
            </div>

            {pendingItems.length === 0 ? (
              <div className="p-6 text-center bg-neutral-50 border border-dashed border-neutral-200 rounded-xl space-y-1">
                <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto" />
                <p className="font-bold text-neutral-700 text-xs">Semua Data Sudah Tersinkronasi</p>
                <p className="text-[10px] text-neutral-400">Tidak ada transaksi offline yang tertunda di antrean lokal.</p>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                {pendingItems.map((item) => (
                  <div key={item.id} className="p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl flex items-center justify-between text-[11px]">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5 font-bold text-neutral-800">
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] uppercase font-black">
                          {item.type}
                        </span>
                        <span>{item.details}</span>
                      </div>
                      <span className="text-[9px] text-neutral-400 font-mono block">
                        {new Date(item.timestamp).toLocaleString('id-ID')}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 font-extrabold text-[9px] rounded-md uppercase">
                      Pending
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Offline Information Note */}
          <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl flex items-start gap-2.5 text-[10px] text-blue-900 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block mb-0.5">Sistem Keamanan & Keandalan Offline</span>
              Seluruh transaksi kasir (POS), absensi clock-in/out, dan pergerakan stok yang dilakukan saat offline disimpan terenkripsi di penyimpanan lokal browser (IndexedDB / localStorage) dan akan otomatis terkirim begitu koneksi dipulihkan.
            </div>
          </div>

          {lastSyncTime && (
            <p className="text-[10px] text-neutral-400 text-center font-mono">
              Terakhir sinkron: {new Date(lastSyncTime).toLocaleString('id-ID')}
            </p>
          )}

        </div>

        {/* Footer Actions */}
        <div className="p-3 bg-neutral-50 border-t border-neutral-200 flex items-center justify-between gap-2">
          {pendingItems.length > 0 && (
            <button
              onClick={() => {
                if (confirm('Apakah Anda yakin ingin menghapus semua antrean offline pending? Data yang belum tersinkron akan hilang.')) {
                  clearOfflineQueue();
                }
              }}
              className="px-3 py-2 text-rose-600 hover:bg-rose-50 rounded-xl font-bold text-[10px] uppercase flex items-center gap-1 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Reset Antrean
            </button>
          )}

          <div className="flex gap-2 ml-auto">
            {!isOffline && pendingItems.length > 0 && (
              <button
                onClick={handleSyncAll}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-xs transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Sync ({pendingItems.length})
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 bg-neutral-900 hover:bg-black text-white font-bold rounded-xl text-xs uppercase tracking-wider transition"
            >
              Tutup
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Wifi, WifiOff, RefreshCw, Smartphone, Database, AlertCircle } from 'lucide-react';
import { useStateContext } from '../context/StateContext';
import { OfflineSyncModal } from './OfflineSyncModal';

export const OfflineStatusBanner: React.FC = () => {
  const { isOffline, isForceOffline, offlineQueue, syncOfflineData } = useStateContext();
  const [showModal, setShowModal] = useState(false);

  const pendingItems = offlineQueue.filter(i => i.status === 'pending');

  return (
    <>
      <div id="offline_status_indicator_bar" className="w-full select-none">
        {isOffline ? (
          <div className="bg-amber-600 text-white px-3 py-1.5 flex items-center justify-between text-xs font-medium shadow-sm transition animate-fadeIn">
            <div className="flex items-center gap-2 overflow-hidden">
              <span className="flex h-2.5 w-2.5 relative shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-300 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-200"></span>
              </span>
              <WifiOff className="w-4 h-4 shrink-0 text-amber-200" />
              <span className="font-bold tracking-wide truncate">
                MODE OFFLINE (LURING) - Berjalan Lokal
              </span>
              {isForceOffline && (
                <span className="bg-amber-800 text-amber-100 text-[9px] font-black uppercase px-2 py-0.5 rounded-full border border-amber-500/40 shrink-0">
                  Simulasi
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {pendingItems.length > 0 && (
                <button
                  onClick={() => setShowModal(true)}
                  className="bg-amber-800/80 hover:bg-amber-900 text-amber-100 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold flex items-center gap-1 border border-amber-500/50 transition"
                >
                  <Database className="w-3 h-3 text-amber-300" />
                  <span>{pendingItems.length} Pending</span>
                </button>
              )}

              <button
                onClick={() => setShowModal(true)}
                className="bg-white/20 hover:bg-white/30 text-white px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition"
              >
                Atur Offline
              </button>
            </div>
          </div>
        ) : pendingItems.length > 0 ? (
          <div className="bg-emerald-600 text-white px-3 py-1.5 flex items-center justify-between text-xs font-medium shadow-sm transition animate-fadeIn">
            <div className="flex items-center gap-2">
              <Wifi className="w-4 h-4 text-emerald-200" />
              <span className="font-bold">
                KONEKSI PULIH - {pendingItems.length} Transaksi Offline SIAP DISINKRONKAN
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  const res = syncOfflineData();
                  alert(`Sukses! ${res.syncedCount} transaksi offline tersinkronisasi.`);
                }}
                className="bg-white text-emerald-800 hover:bg-emerald-50 px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-xs transition"
              >
                <RefreshCw className="w-3 h-3" />
                Sync Sekarang
              </button>

              <button
                onClick={() => setShowModal(true)}
                className="text-white/80 hover:text-white underline text-[10px] font-bold"
              >
                Detail
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <OfflineSyncModal 
        isOpen={showModal} 
        onClose={() => setShowModal(false)} 
      />
    </>
  );
};

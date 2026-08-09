/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useStateContext } from '../context/StateContext';
import { Coffee, Lock, User, QrCode } from 'lucide-react';
import { motion } from 'motion/react';

interface LoginScreenProps {
  onLoginSuccess: (requireAttendance: boolean) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const { login } = useStateContext();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState(''); // Empty by default
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      setError('Masukkan username atau email Anda');
      return;
    }
    if (!password) {
      setError('Masukkan kata sandi Anda');
      return;
    }

    setIsLoading(true);
    setError('');

    // Simulate subtle premium lag for luxurious interface feel
    setTimeout(() => {
      const res = login(username, password);
      setIsLoading(false);
      if (res.success) {
        onLoginSuccess(!!res.requireAttendance);
      } else {
        setError(res.error || 'Login gagal');
      }
    }, 600);
  };

  return (
    <div id="login_screen_container" className="min-h-screen bg-[#F7F7F7] flex flex-col items-center justify-center p-4 sm:p-6 select-none font-sans">
      
      {/* Brand Header */}
      <div className="mb-8 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-black text-white mb-4 shadow-sm">
          <Coffee className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-semibold text-black tracking-tight">Business Operating System</h1>
        <p className="text-sm text-gray-500 mt-1">Sistem Manajemen Bisnis Minuman UMKM</p>
      </div>

      {/* Main Login Card */}
      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="w-full max-w-[420px] bg-white rounded-[24px] p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.03)] border border-gray-100"
      >
        <h2 className="text-xl font-medium text-black mb-1">Selamat Datang</h2>
        <p className="text-xs text-gray-400 mb-6 font-medium">Silakan login ke akun operasional Anda</p>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wider">Username atau Email</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                <User className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="misal: kasir atau wibawa081@gmail.com"
                className="w-full pl-10 pr-4 py-3 bg-[#F7F7F7] border-0 rounded-2xl text-sm focus:ring-2 focus:ring-black placeholder-gray-400 text-black font-medium transition"
                disabled={isLoading}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wider">Kata Sandi</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-3 bg-[#F7F7F7] border-0 rounded-2xl text-sm focus:ring-2 focus:ring-black placeholder-gray-400 text-black font-medium transition"
                disabled={isLoading}
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-4 mt-2 bg-black text-white hover:bg-neutral-900 active:scale-[0.98] rounded-2xl text-sm font-semibold transition-all shadow-sm flex items-center justify-center"
            disabled={isLoading}
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : (
              'Masuk Aplikasi'
            )}
          </button>
        </form>

        {/* Customer Demo Section */}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-100"></div>
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="px-3 bg-white text-gray-400 font-semibold uppercase tracking-wider">Customer Demo</span>
          </div>
        </div>

        <div className="bg-amber-50/40 rounded-2xl p-4 border border-amber-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-neutral-800">Customer Ordering Demo</h3>
              <p className="text-[10px] text-neutral-500 font-medium leading-tight">Simulasi pemesanan menu pelanggan via QR</p>
            </div>
          </div>
          <button
            onClick={() => {
              window.location.search = '?brandId=brand-1&branchId=branch-1&table=Meja%20Demo%205&demo=true';
            }}
            className="px-3.5 py-2 bg-black hover:bg-neutral-900 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition shadow-sm shrink-0"
          >
            Preview
          </button>
        </div>

      </motion.div>

      {/* Footer metadata */}
      <div className="mt-8 text-center text-[11px] text-gray-400 font-medium">
        BOS Minuman v1.0 • Keamanan Enkripsi • Sandboxed Environment
      </div>

    </div>
  );
}

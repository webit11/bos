/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { StateProvider, useStateContext } from './context/StateContext';
import LoginScreen from './components/LoginScreen';
import AttendanceScreen from './components/AttendanceScreen';
import CashierDashboard from './components/CashierDashboard';
import WarehouseDashboard from './components/WarehouseDashboard';
import ManagerDashboard from './components/ManagerDashboard';
import OwnerDashboard from './components/OwnerDashboard';
import SuperAdminDashboard from './components/SuperAdminDashboard';
import CustomerOrderingScreen from './components/CustomerOrderingScreen';
import { OfflineStatusBanner } from './components/OfflineStatusBanner';
import { Coffee, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

function AppContent() {
  const { currentUser, shifts } = useStateContext();
  const [showSplash, setShowSplash] = useState(true);
  const [needsAttendance, setNeedsAttendance] = useState(false);

  // QR Ordering system interception
  const params = new URLSearchParams(window.location.search);
  const brandId = params.get('brandId');
  const branchId = params.get('branchId');
  const table = params.get('table');
  const isDemo = params.get('demo') === 'true';

  if (brandId && branchId) {
    return (
      <div id="customer_layout_container" className="min-h-screen bg-neutral-100 flex flex-col">
        <OfflineStatusBanner />
        <div className="flex-1">
          <CustomerOrderingScreen brandId={brandId} branchId={branchId} table={table} isDemo={isDemo} />
        </div>
      </div>
    );
  }

  // Loading animation duration
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  // Update attendance requirement flags when user or shifts state changes
  useEffect(() => {
    if (currentUser) {
      if (currentUser.role === 'superadmin' || currentUser.role === 'owner' || currentUser.role === 'manager') {
        setNeedsAttendance(false);
      } else {
        // Cashier, Warehouse Staff, and other operational staff: Must have active clock-in & open shift
        const activeShift = shifts.find(s => s.userId === currentUser.id && s.status === 'open');
        setNeedsAttendance(!currentUser.isClockedIn || !currentUser.currentShiftId || !activeShift);
      }
    } else {
      setNeedsAttendance(false);
    }
  }, [currentUser, shifts]);

  // Splash Screen
  if (showSplash) {
    return (
      <div id="splash_screen" className="min-h-screen bg-[#F7F7F7] flex flex-col items-center justify-center p-6 select-none font-sans">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="flex flex-col items-center"
        >
          <div className="w-20 h-20 bg-black text-white rounded-[24px] flex items-center justify-center shadow-md mb-5">
            <Coffee className="w-10 h-10 animate-pulse" />
          </div>
          <h1 className="text-3xl font-extrabold text-black tracking-tight uppercase">BOS Minuman</h1>
          <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-1">Sistem Operasi Ritel Indonesia</p>
          
          <div className="flex items-center gap-1 mt-8 text-[10px] text-green-600 font-bold bg-green-50 px-3 py-1.5 rounded-full border border-green-100">
            <Sparkles className="w-3.5 h-3.5 animate-spin" />
            <span>MENGHUBUNGKAN PERSEDIAAN MASTER...</span>
          </div>
        </motion.div>
      </div>
    );
  }

  // If no user is logged in
  if (!currentUser) {
    return (
      <div className="min-h-screen flex flex-col">
        <OfflineStatusBanner />
        <div className="flex-1">
          <LoginScreen 
            onLoginSuccess={(requireAttendance) => {
              setNeedsAttendance(requireAttendance);
            }}
          />
        </div>
      </div>
    );
  }

  // If user is logged in but has not clocked in yet
  if (needsAttendance) {
    return (
      <div className="min-h-screen flex flex-col">
        <OfflineStatusBanner />
        <div className="flex-1">
          <AttendanceScreen 
            onAttendanceCompleted={() => {
              setNeedsAttendance(false);
            }}
          />
        </div>
      </div>
    );
  }

  // Render appropriate dashboard depending on role
  return (
    <div id="active_workspace_viewport" className="min-h-screen bg-[#F7F7F7] flex flex-col">
      <OfflineStatusBanner />

      <div className="flex-1">
        {currentUser.role === 'superadmin' && <SuperAdminDashboard />}
        {currentUser.role === 'owner' && <OwnerDashboard />}
        {currentUser.role === 'cashier' && <CashierDashboard />}
        {currentUser.role === 'warehouse' && <WarehouseDashboard />}
        {currentUser.role === 'manager' && <ManagerDashboard />}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <StateProvider>
      <AppContent />
    </StateProvider>
  );
}

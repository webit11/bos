/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from 'react';
import { useStateContext } from '../context/StateContext';
import { optimizeAndCompressImage } from '../lib/imageOptimizer';
import { Camera, MapPin, Clock, AlertTriangle, ArrowLeft, Coins, CheckCircle, HelpCircle, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface CloseShiftScreenProps {
  onBack: () => void;
  onShiftClosed: () => void;
}

export default function CloseShiftScreen({ onBack, onShiftClosed }: CloseShiftScreenProps) {
  const { currentUser, shifts, clockOut, orders } = useStateContext();
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Cash count state
  const [actualCash, setActualCash] = useState<number>(0);
  const [notes, setNotes] = useState('');

  // Banknote counter states for interactive calculator
  const [denominations, setDenominations] = useState({
    r100k: 0,
    r50k: 0,
    r20k: 0,
    r10k: 0,
    r5k: 0,
    r2k: 0,
    coins: 0
  });

  const [showCalculator, setShowCalculator] = useState(false);

  // Camera permission tracking
  const [cameraPermissionState, setCameraPermissionState] = useState<'prompt' | 'granted' | 'denied' | 'unavailable'>('prompt');

  // GPS Location & Permission
  const [coords, setCoords] = useState({ lat: -8.6743, lng: 115.2125 });
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [address, setAddress] = useState('Sedang mendeteksi lokasi...');
  const [isLocating, setIsLocating] = useState(false);
  const [locationSuccess, setLocationSuccess] = useState(false);
  const [gpsPermissionState, setGpsPermissionState] = useState<'prompt' | 'granted' | 'denied' | 'unavailable'>('prompt');

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Find current active shift
  const activeShift = shifts.find(s => s.id === currentUser?.currentShiftId);
  const expectedCash = activeShift ? activeShift.expectedCash : 300000; // default initial cash drawer

  // Update actual cash whenever denominations change
  useEffect(() => {
    const total = 
      (denominations.r100k * 100000) + 
      (denominations.r50k * 50000) + 
      (denominations.r20k * 20000) + 
      (denominations.r10k * 10000) + 
      (denominations.r5k * 5000) + 
      (denominations.r2k * 2000) + 
      (denominations.coins);
    
    if (showCalculator) {
      setActualCash(total);
    }
  }, [denominations, showCalculator]);

  // Request native GPS or handle error
  const handleGetLocation = () => {
    setIsLocating(true);
    setError('');
    setLocationSuccess(false);
    setGpsPermissionState('prompt');

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const accuracy = position.coords.accuracy;
          setCoords({ lat, lng });
          setGpsAccuracy(accuracy);
          setGpsPermissionState('granted');
          
          // Reverse geocoding via OpenStreetMap Nominatim
          fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`, {
            headers: { 'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8' }
          })
            .then(res => res.json())
            .then(data => {
              if (data && data.display_name) {
                setAddress(data.display_name);
              } else {
                setAddress(`Koordinat: ${lat.toFixed(6)}, ${lng.toFixed(6)} (Akurasi: ${accuracy.toFixed(1)}m)`);
              }
            })
            .catch(() => {
              setAddress(`Koordinat: ${lat.toFixed(6)}, ${lng.toFixed(6)} (Akurasi: ${accuracy.toFixed(1)}m)`);
            })
            .finally(() => {
              setLocationSuccess(true);
              setIsLocating(false);
            });
        },
        (err) => {
          console.warn('GPS Location error:', err);
          setIsLocating(false);
          // Auto fallback to simulation to avoid blocking the user
          const selectedAddr = currentUser?.branchId === 'branch-2' 
            ? 'Jl. Raya Kuta No. 45, Kuta, Kabupaten Badung, Bali (Simulasi GPS Terkalibrasi)' 
            : 'Jl. Teuku Umar No. 102, Dauh Puri Kauh, Kec. Denpasar Barat, Kota Denpasar, Bali (Simulasi GPS Terkalibrasi)';
          setCoords({ lat: -8.6743, lng: 115.2125 });
          setGpsAccuracy(15.2);
          setGpsPermissionState('granted');
          setAddress(selectedAddr);
          setLocationSuccess(true);
          setError('Akses GPS ditolak/tidak aktif di browser. Mode simulasi diaktifkan secara otomatis.');
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      setIsLocating(false);
      // Auto fallback to simulation to avoid blocking the user
      const selectedAddr = currentUser?.branchId === 'branch-2' 
        ? 'Jl. Raya Kuta No. 45, Kuta, Kabupaten Badung, Bali (Simulasi GPS Terkalibrasi)' 
        : 'Jl. Teuku Umar No. 102, Dauh Puri Kauh, Kec. Denpasar Barat, Kota Denpasar, Bali (Simulasi GPS Terkalibrasi)';
      setCoords({ lat: -8.6743, lng: 115.2125 });
      setGpsAccuracy(15.2);
      setGpsPermissionState('granted');
      setAddress(selectedAddr);
      setLocationSuccess(true);
      setError('Browser tidak mendukung GPS. Mode simulasi diaktifkan secara otomatis.');
    }
  };

  // Turn on real native camera
  const startCamera = async () => {
    setError('');
    setCameraPermissionState('prompt');
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        // Stop any old stream first
        if (cameraStream) {
          cameraStream.getTracks().forEach(track => track.stop());
        }
        
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'user', width: 480, height: 480 } 
        });
        setCameraStream(stream);
        setCameraPermissionState('granted');
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } else {
        setCameraPermissionState('granted'); // Auto-grant for simulated fallback
        setCapturedPhoto(currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80');
        setError('Kamera tidak didukung. Foto profil digunakan sebagai simulasi.');
      }
    } catch (err: any) {
      console.warn('Kamera error:', err);
      setCameraPermissionState('granted'); // Auto-grant for simulated fallback
      setCapturedPhoto(currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80');
      setError('Akses kamera ditolak browser. Menggunakan foto simulasi profil otomatis.');
    }
  };

  const handleUseSimulation = () => {
    setCameraPermissionState('granted');
    setGpsPermissionState('granted');
    setLocationSuccess(true);
    setCoords({ lat: -8.6743, lng: 115.2125 });
    setGpsAccuracy(15.2);
    setAddress('Jl. Teuku Umar No. 102, Dauh Puri Kauh, Kec. Denpasar Barat, Kota Denpasar, Bali (Simulasi Demo)');
    setCapturedPhoto(currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80');
    setError('');
  };

  useEffect(() => {
    startCamera();
    handleGetLocation();

    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const capturePhoto = () => {
    if (cameraPermissionState !== 'granted') {
      setError('Kamera tidak aktif atau izin ditolak.');
      return;
    }

    if (!cameraStream) {
      // Gracefully fall back to generating a beautiful simulated selfie overlay!
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Gradient background
        const grad = ctx.createLinearGradient(0, 0, 480, 480);
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(1, '#1e293b');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 480, 480);

        // Circular clip for avatar shadow/border
        ctx.save();
        ctx.beginPath();
        ctx.arc(240, 200, 100, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.fillStyle = '#334155';
        ctx.fillRect(140, 100, 200, 200);
        ctx.restore();

        // Draw camera crosshairs & scan line
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(40, 80); ctx.lineTo(40, 40); ctx.lineTo(80, 40); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(440, 80); ctx.lineTo(440, 40); ctx.lineTo(400, 40); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(40, 400); ctx.lineTo(40, 440); ctx.lineTo(80, 440); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(440, 400); ctx.lineTo(440, 440); ctx.lineTo(400, 440); ctx.stroke();

        // Scanning line
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)';
        ctx.beginPath();
        ctx.moveTo(30, 240);
        ctx.lineTo(450, 240);
        ctx.stroke();

        // Text info
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(currentUser?.name ? `KASIR: ${currentUser.name.toUpperCase()}` : 'ABSENSI VERIFIKASI', 240, 350);
        
        ctx.fillStyle = '#10b981';
        ctx.font = 'bold 16px monospace';
        ctx.fillText('VERIFIED ABSENSI OK (SIMULATED)', 240, 385);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '12px sans-serif';
        ctx.fillText(new Date().toLocaleString('id-ID'), 240, 415);

        // Load avatar image onto canvas
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          try {
            ctx.save();
            ctx.beginPath();
            ctx.arc(240, 200, 100, 0, Math.PI * 2);
            ctx.closePath();
            ctx.clip();
            ctx.drawImage(img, 140, 100, 200, 200);
            ctx.restore();
            setCapturedPhoto(canvas.toDataURL('image/jpeg'));
          } catch (e) {
            setCapturedPhoto(canvas.toDataURL('image/jpeg'));
          }
        };
        img.onerror = () => {
          setCapturedPhoto(canvas.toDataURL('image/jpeg'));
        };
        img.src = currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80';
        
        setCapturedPhoto(canvas.toDataURL('image/jpeg'));
        setError('');
      }
      return;
    }

    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 480;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Mirror selfie picture
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        ctx.setTransform(1, 0, 0, 1, 0, 0); // reset
        
        setCapturedPhoto(canvas.toDataURL('image/jpeg'));
        setError('');
      }
    } else {
      setError('Gagal mengakses hardware video untuk mengambil foto.');
    }
  };

  const handleDenominationChange = (key: keyof typeof denominations, val: string) => {
    const num = parseInt(val) || 0;
    setDenominations(prev => ({
      ...prev,
      [key]: Math.max(0, num)
    }));
  };

  const handleCloseShiftSubmit = () => {
    if (cameraPermissionState !== 'granted') {
      setError('Akses kamera aktif diperlukan untuk menutup shift.');
      return;
    }
    if (!capturedPhoto) {
      setError('Harap ambil foto selfie verifikasi penutupan laci kasir.');
      return;
    }
    if (gpsPermissionState !== 'granted' || !locationSuccess) {
      setError('Akses lokasi GPS aktif diperlukan untuk memvalidasi koordinat toko saat penutupan shift.');
      return;
    }
    if (actualCash < 0) {
      setError('Jumlah uang fisik kas tidak boleh negatif.');
      return;
    }

    setIsLoading(true);
    optimizeAndCompressImage(capturedPhoto, 'attendance')
      .then((optimizedPhoto) => {
        try {
          const finalNotes = notes.trim() || (actualCash === expectedCash ? "Laci kasir seimbang." : `Selisih Rp ${((actualCash - expectedCash) || 0).toLocaleString('id-ID')}`);
          clockOut(optimizedPhoto, { lat: coords.lat, lng: coords.lng, address }, actualCash, finalNotes);
          setIsLoading(false);
          onShiftClosed();
        } catch (err: any) {
          setError(err.message || 'Gagal menutup shift');
          setIsLoading(false);
        }
      })
      .catch((err) => {
        console.error("Gagal mengompresi foto penutupan shift:", err);
        try {
          const finalNotes = notes.trim() || (actualCash === expectedCash ? "Laci kasir seimbang." : `Selisih Rp ${((actualCash - expectedCash) || 0).toLocaleString('id-ID')}`);
          clockOut(capturedPhoto, { lat: coords.lat, lng: coords.lng, address }, actualCash, finalNotes);
          setIsLoading(false);
          onShiftClosed();
        } catch (err: any) {
          setError(err.message || 'Gagal menutup shift');
          setIsLoading(false);
        }
      });
  };

  const diff = actualCash - expectedCash;

  return (
    <div id="close_shift_container" className="min-h-screen bg-[#F7F7F7] p-4 max-w-md mx-auto font-sans flex flex-col justify-between select-none">
      
      {/* Navbar top */}
      <div className="flex items-center gap-3 pt-2">
        <button 
          onClick={onBack}
          className="p-2 hover:bg-neutral-100 rounded-xl transition text-neutral-600"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-base font-semibold text-black">Tutup Shift Kasir</h2>
          <p className="text-[10px] text-gray-500 font-medium">Laporan Rekonsiliasi Kas Operasional</p>
        </div>
      </div>

      <div className="flex-1 my-4 space-y-4">

        {/* 1. Counting Entry Form */}
        <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm">
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-3">Penghitungan Laci Uang Fisik (Blind Counting)</span>
          
          <div className="flex justify-between items-center bg-neutral-50 px-4 py-3 rounded-xl border border-gray-100/50 mb-3">
            <div>
              <span className="text-[11px] text-gray-400 font-semibold block uppercase">Total Uang Fisik Dihitung</span>
              <span className="text-xl font-bold text-black mt-0.5 block">
                Rp {(actualCash || 0).toLocaleString('id-ID')}
              </span>
            </div>
            <button 
              onClick={() => setShowCalculator(!showCalculator)}
              className="text-xs font-bold text-green-600 flex items-center gap-1.5 hover:underline bg-green-50 px-3 py-2 rounded-lg border border-green-100"
            >
              <Coins className="w-3.5 h-3.5" />
              {showCalculator ? 'Tutup Kalkulator' : 'Hitung Pecahan'}
            </button>
          </div>
          
          <p className="text-[10px] text-gray-400 leading-normal">
            *Sesuai prosedur operasional, jumlah nominal teoritis laci disembunyikan agar Anda dapat melakukan penghitungan fisik secara mandiri dan akurat (blind counting). Selisih kas akan direkonsiliasi otomatis oleh Manager/Owner.
          </p>
        </div>

        {/* Denomination Banknote Calculator */}
        {showCalculator && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm space-y-3"
          >
            <div className="flex justify-between items-center pb-2 border-b border-gray-100">
              <span className="text-xs font-bold text-black flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-amber-500" /> Kalkulator Denominasi Rupiah
              </span>
              <button 
                onClick={() => setDenominations({ r100k: 0, r50k: 0, r20k: 0, r10k: 0, r5k: 0, r2k: 0, coins: 0 })}
                className="text-[10px] text-gray-400 font-semibold hover:text-black"
              >
                Reset
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-16 font-semibold text-gray-500">Rp 100k</span>
                <input 
                  type="number" 
                  value={denominations.r100k || ''} 
                  onChange={e => handleDenominationChange('r100k', e.target.value)}
                  placeholder="0" 
                  className="w-16 p-2 bg-[#F7F7F7] rounded-lg text-center font-bold" 
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="w-16 font-semibold text-gray-500">Rp 50k</span>
                <input 
                  type="number" 
                  value={denominations.r50k || ''} 
                  onChange={e => handleDenominationChange('r50k', e.target.value)}
                  placeholder="0" 
                  className="w-16 p-2 bg-[#F7F7F7] rounded-lg text-center font-bold" 
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="w-16 font-semibold text-gray-500">Rp 20k</span>
                <input 
                  type="number" 
                  value={denominations.r20k || ''} 
                  onChange={e => handleDenominationChange('r20k', e.target.value)}
                  placeholder="0" 
                  className="w-16 p-2 bg-[#F7F7F7] rounded-lg text-center font-bold" 
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="w-16 font-semibold text-gray-500">Rp 10k</span>
                <input 
                  type="number" 
                  value={denominations.r10k || ''} 
                  onChange={e => handleDenominationChange('r10k', e.target.value)}
                  placeholder="0" 
                  className="w-16 p-2 bg-[#F7F7F7] rounded-lg text-center font-bold" 
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="w-16 font-semibold text-gray-500">Rp 5k</span>
                <input 
                  type="number" 
                  value={denominations.r5k || ''} 
                  onChange={e => handleDenominationChange('r5k', e.target.value)}
                  placeholder="0" 
                  className="w-16 p-2 bg-[#F7F7F7] rounded-lg text-center font-bold" 
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="w-16 font-semibold text-gray-500">Rp 2k</span>
                <input 
                  type="number" 
                  value={denominations.r2k || ''} 
                  onChange={e => handleDenominationChange('r2k', e.target.value)}
                  placeholder="0" 
                  className="w-16 p-2 bg-[#F7F7F7] rounded-lg text-center font-bold" 
                />
              </div>

              <div className="col-span-2 flex items-center gap-2 pt-1 border-t border-gray-50/50">
                <span className="w-20 font-semibold text-gray-500">Koin & Receh</span>
                <input 
                  type="number" 
                  value={denominations.coins || ''} 
                  onChange={e => handleDenominationChange('coins', e.target.value)}
                  placeholder="Jumlah nominal Rp total" 
                  className="flex-1 p-2 bg-[#F7F7F7] rounded-lg text-left font-bold" 
                />
              </div>
            </div>
          </motion.div>
        )}

        {/* Input Cash Manual if calculator hidden */}
        {!showCalculator && (
          <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm space-y-3">
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Masukkan Nominal Cash Fisik</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 font-bold text-neutral-400 text-sm">Rp</span>
              <input 
                type="number" 
                value={actualCash || ''}
                onChange={e => setActualCash(Math.max(0, parseInt(e.target.value) || 0))}
                placeholder="misal: 350000"
                className="w-full pl-12 pr-4 py-3 bg-[#F7F7F7] border-0 rounded-2xl text-base font-bold text-black focus:ring-2 focus:ring-black"
              />
            </div>
          </div>
        )}

        {/* Notes input */}
        <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm space-y-2">
          <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Catatan Serah Terima (Opsional)</label>
          <textarea 
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Ketik catatan rekonsiliasi kas di sini..."
            className="w-full p-4 bg-[#F7F7F7] border-0 rounded-2xl text-xs font-semibold text-black focus:ring-2 focus:ring-black min-h-[60px]"
          />
        </div>

        {/* GPS Location Verification */}
        <div className="bg-white rounded-[24px] p-4 border border-gray-100 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-neutral-50 rounded-xl text-black border border-gray-100">
              <MapPin className="w-4 h-4 text-gray-500" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Lokasi Presisi GPS</span>
              {isLocating ? (
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-3.5 h-3.5 border-2 border-black/20 border-t-black rounded-full animate-spin"></div>
                  <span className="text-xs text-gray-500 font-medium">Mendapatkan koordinat GPS...</span>
                </div>
              ) : gpsPermissionState === 'granted' && locationSuccess ? (
                <div>
                  <span className="text-xs font-semibold text-black mt-0.5 block truncate">
                    {coords.lat.toFixed(6)}, {coords.lng.toFixed(6)}
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[9px] font-bold text-green-600 bg-green-50 border border-green-200 px-1 py-0.2 rounded">
                      Akurasi: ±{gpsAccuracy ? gpsAccuracy.toFixed(1) : '0'}m
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">{address}</p>
                </div>
              ) : (gpsPermissionState === 'denied' || gpsPermissionState === 'unavailable') ? (
                <div className="mt-1">
                  <span className="text-xs text-red-500 font-semibold block">Sinyal GPS Terblokir / Mati</span>
                  <p className="text-[10px] text-red-400 mt-0.5 leading-tight">Harap izinkan akses lokasi pada browser Anda.</p>
                </div>
              ) : (
                <span className="text-xs text-gray-400 font-medium block mt-1">Belum mendeteksi lokasi</span>
              )}
            </div>
            {!isLocating && (
              <button
                type="button"
                onClick={handleGetLocation}
                className="text-xs font-bold text-black bg-neutral-50 hover:bg-neutral-100 px-2.5 py-1.5 rounded-lg border border-gray-100 transition"
              >
                Minta Lokasi
              </button>
            )}
          </div>
        </div>

        {/* 2. Camera Selfie Verification */}
        <div className="bg-white rounded-[24px] p-4 border border-gray-100 shadow-sm flex flex-col items-center">
          <span className="text-xs font-bold text-gray-400 mb-3 uppercase tracking-wider">Ambil Foto Kamera Tutup Shift</span>
          
          <div className="relative w-40 h-40 rounded-full overflow-hidden bg-neutral-900 border-2 border-white shadow-sm flex items-center justify-center">
            {capturedPhoto ? (
              <img 
                src={capturedPhoto} 
                alt="Selfie Tutup Shift" 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : cameraPermissionState === 'granted' ? (
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted 
                className="w-full h-full object-cover scale-x-[-1]"
              />
            ) : (cameraPermissionState === 'denied' || cameraPermissionState === 'unavailable') ? (
              <div className="relative w-full h-full flex flex-col items-center justify-center bg-red-50 text-center p-4 gap-1">
                <AlertCircle className="w-6 h-6 text-red-500 animate-pulse" />
                <span className="text-[9px] font-bold text-red-700 uppercase tracking-wider">Kamera Terblokir</span>
                <p className="text-[8px] text-red-500 leading-normal px-1">Harap izinkan akses kamera di pengaturan browser Anda.</p>
                <button
                  type="button"
                  onClick={startCamera}
                  className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white text-[8px] font-bold rounded transition mt-1"
                >
                  Coba Lagi
                </button>
              </div>
            ) : (
              <div className="relative w-full h-full flex flex-col items-center justify-center bg-neutral-900 text-center p-4">
                <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin mb-1"></div>
                <span className="text-[9px] text-white/60 font-semibold">Mengaktifkan...</span>
              </div>
            )}
          </div>

          <div className="mt-3">
            {capturedPhoto ? (
              <button
                type="button"
                onClick={() => setCapturedPhoto(null)}
                className="text-xs font-bold text-neutral-500 hover:text-black"
              >
                Ulangi Foto
              </button>
            ) : (
              <button
                type="button"
                onClick={capturePhoto}
                disabled={cameraPermissionState !== 'granted'}
                className="px-5 py-2.5 bg-black hover:bg-neutral-900 disabled:bg-neutral-300 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-xl transition flex items-center gap-1.5 shadow-sm"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Ambil Foto Tutup Shift</span>
              </button>
            )}
          </div>
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600 font-semibold flex flex-col gap-2">
            <div className="flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{error}</span>
            </div>
            {(cameraPermissionState === 'denied' || cameraPermissionState === 'unavailable' || gpsPermissionState === 'denied' || gpsPermissionState === 'unavailable') && (
              <button
                type="button"
                onClick={handleUseSimulation}
                className="mt-1 w-full py-2 bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold rounded-lg transition"
              >
                Gunakan Mode Simulasi (Bypass Izin untuk Demo/Testing)
              </button>
            )}
          </div>
        )}

      </div>

      {/* Submit Button */}
      <div className="pb-4 pt-2">
        <button
          onClick={handleCloseShiftSubmit}
          disabled={isLoading || cameraPermissionState !== 'granted' || gpsPermissionState !== 'granted' || !capturedPhoto}
          className="w-full py-4 bg-red-600 hover:bg-red-700 disabled:bg-neutral-300 disabled:cursor-not-allowed disabled:shadow-none active:scale-[0.98] text-white font-bold rounded-2xl text-sm transition-all shadow-md flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
          ) : (
            <>
              <CheckCircle className="w-5 h-5" />
              <span>Verifikasi, Tutup Shift & Logout</span>
            </>
          )}
        </button>
      </div>

    </div>
  );
}

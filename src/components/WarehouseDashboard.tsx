/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from 'react';
import { useStateContext } from '../context/StateContext';
import { optimizeAndCompressImage } from '../lib/imageOptimizer';
import { 
  Package, Send, User, Home, AlertCircle, Plus, Minus, 
  ChevronRight, ArrowRightLeft, CheckCircle2, ShoppingBag, LogOut,
  Edit, ToggleLeft, ToggleRight, ShieldCheck, CheckCircle, ShoppingCart, Trash2,
  Coffee, TrendingUp, Calendar, Clock, ArrowLeft, Camera, MapPin, Sparkles,
  ChevronDown, Search, Filter, Activity, X, FileText, ArrowRight, Eye, Sliders
} from 'lucide-react';
import { TransferItem, TransferStatus, Ingredient } from '../types';
import { TenantAnnouncementBanner } from './TenantAnnouncementBanner';
import InventoryLedgerTable from './InventoryLedgerTable';

export default function WarehouseDashboard() {
  const { 
    currentUser, ingredients, prepRecipes, transfers, branches, orders, products,
    adjustStock, stockIn, stockOut, createTransfer, updateTransferStatus, logout,
    addIngredient, updateIngredient, deleteIngredient, addPurchaseEntry, deleteTransfer,
    inventoryTransactions, shifts, brands, attendance, clockOut, materialCategories,
    warehouseSettings, updateWarehouseSettings
  } = useStateContext();

  const [activeTab, setActiveTab] = useState<'home' | 'inventory' | 'transfer' | 'account'>('home');
  const [showThresholdModal, setShowThresholdModal] = useState(false);
  const [inventorySubTab, setInventorySubTab] = useState<'central' | 'branches' | 'ledger'>('central');
  const [selectedMonitoringBranchId, setSelectedMonitoringBranchId] = useState<string>('all');
  const [showAttendanceHistory, setShowAttendanceHistory] = useState(false);
  const [attendanceFilterDate, setAttendanceFilterDate] = useState('');
  const [expandedBranches, setExpandedBranches] = useState<Record<string, boolean>>({});
  const [showNotifBox, setShowNotifBox] = useState(false);
  const [ledgerDateFilter, setLedgerDateFilter] = useState<string>('today');
  const [expandedTransactions, setExpandedTransactions] = useState<Record<string, boolean>>({});

  // End Shift / Checkout states
  const [showCheckoutScreen, setShowCheckoutScreen] = useState(false);
  const [checkoutPhoto, setCheckoutPhoto] = useState<string | null>(null);
  const [checkoutNotes, setCheckoutNotes] = useState('');
  const [cameraStreamCheckout, setCameraStreamCheckout] = useState<MediaStream | null>(null);
  const [gpsCoordsCheckout, setGpsCoordsCheckout] = useState({ lat: -8.6743, lng: 115.2125, address: 'Sedang mendeteksi lokasi...' });
  const [isLocatingCheckout, setIsLocatingCheckout] = useState(false);
  const [locationSuccessCheckout, setLocationSuccessCheckout] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [isCheckoutLoading, setIsCheckoutLoading] = useState(false);
  const [selectedSessionDetails, setSelectedSessionDetails] = useState<any>(null);
  const [checkoutCameraPermission, setCheckoutCameraPermission] = useState<'prompt' | 'granted' | 'denied' | 'unavailable'>('prompt');
  const [checkoutGpsPermission, setCheckoutGpsPermission] = useState<'prompt' | 'granted' | 'denied' | 'unavailable'>('prompt');
  const [gpsAccuracyCheckout, setGpsAccuracyCheckout] = useState<number | null>(null);

  // Interactive Catalog Modal State
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [editingIngId, setEditingIngId] = useState<string | null>(null);
  const [catName, setCatName] = useState<string>('');
  const [catCategory, setCatCategory] = useState<string>('');
  const [catUnit, setCatUnit] = useState<string>('liter');
  const [catMinStock, setCatMinStock] = useState<number>(1000);
  const [catStatus, setCatStatus] = useState<'active' | 'inactive'>('active');
  const [catPurchaseUnit, setCatPurchaseUnit] = useState<string>('kg');
  const [catPurchasePrice, setCatPurchasePrice] = useState<number>(0);
  const [catPurchaseQuantity, setCatPurchaseQuantity] = useState<number>(1000);

  // Interactive local forms
  const [selectedIngredientId, setSelectedIngredientId] = useState<string>('');
  const [adjustmentQty, setAdjustmentQty] = useState<number>(100);
  const [adjustmentNotes, setAdjustmentNotes] = useState<string>('');
  const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);
  const [adjustmentType, setAdjustmentType] = useState<'IN' | 'OUT' | 'OPNAME'>('IN');

  // Transfer Form State
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferFrom, setTransferFrom] = useState<string>('branch-3'); // Gudang Pusat default
  const [transferTo, setTransferTo] = useState<string>('branch-1'); // Denpasar default
  const [transferItems, setTransferItems] = useState<TransferItem[]>([]);
  const [transferNotes, setTransferNotes] = useState<string>('');

  // Reusable custom deletion modal state
  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    itemName: string;
    itemType: string;
    itemDescription?: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    itemName: '',
    itemType: '',
    onConfirm: () => {}
  });

  // Selected item inside transfer form
  const [currentTransferIngId, setCurrentTransferIngId] = useState<string>('');
  const [currentTransferQty, setCurrentTransferQty] = useState<number>(100);
  const [transferItemType, setTransferItemType] = useState<'raw' | 'prep'>('raw');

  // Ledger Filters & Detail Modal
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<string>('all');
  const [ledgerLocationFilter, setLedgerLocationFilter] = useState<string>('all');
  const [ledgerOperatorFilter, setLedgerOperatorFilter] = useState<string>('all');
  const [selectedLedgerActivityModal, setSelectedLedgerActivityModal] = useState<any | null>(null);
  const [modalItemSearch, setModalItemSearch] = useState<string>('');

  // Mutation History Filters & Search
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'yesterday' | 'week' | 'custom'>('today');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showAdvancedFilter, setShowAdvancedFilter] = useState<boolean>(false);

  // Selected transfer for detailed modal
  const [selectedDetailedTransfer, setSelectedDetailedTransfer] = useState<any | null>(null);

  // Selected branch for detailed modal
  const [selectedBranchDetailModal, setSelectedBranchDetailModal] = useState<any | null>(null);

  // Warehouse Operational Overview States
  const [selectedMaterialDetailModal, setSelectedMaterialDetailModal] = useState<Ingredient | null>(null);
  const [materialSearchQuery, setMaterialSearchQuery] = useState<string>('');
  const [materialStatusFilter, setMaterialStatusFilter] = useState<'all' | 'critical' | 'low' | 'healthy'>('all');

  // Local state for attachments to let users upload photos of delivery/receipts in the modal
  const [transferAttachments, setTransferAttachments] = useState<Record<string, string>>(() => {
    const saved = localStorage.getItem('bos_transfer_attachments');
    return saved ? JSON.parse(saved) : {};
  });

  // Save attachments automatically when changed
  useEffect(() => {
    localStorage.setItem('bos_transfer_attachments', JSON.stringify(transferAttachments));
  }, [transferAttachments]);

  // Track if we are editing a draft
  const [editingTransferId, setEditingTransferId] = useState<string | null>(null);

  // Transfer Confirmation Dialog State
  const [transferConfirmData, setTransferConfirmData] = useState<{
    isOpen: boolean;
    fromBranchId: string;
    toBranchId: string;
    items: TransferItem[];
    notes: string;
    onConfirm: () => void;
  } | null>(null);

  const getBranchStockDetail = (branchId: string, ing: any) => {
    const currentStock = ing.stocks[branchId] || 0;
    
    // 1. Distributed Stock
    let distributed = 0;
    transfers.forEach(t => {
      if (t.toBranchId === branchId && (t.status === 'completed' || t.status === 'received' || t.status === 'sent')) {
        const item = t.items.find(it => it.ingredientId === ing.id);
        if (item) {
          distributed += item.qty;
        }
      }
    });

    // 2. Consumption
    let consumption = 0;
    orders.filter(o => o.branchId === branchId).forEach(order => {
      order.items.forEach(orderItem => {
        const product = products.find(p => p.id === orderItem.productId);
        if (product && product.recipe) {
          const rec = product.recipe.find(r => r.ingredientId === ing.id);
          if (rec) {
            consumption += orderItem.qty * rec.qty;
          }
        }
        if (orderItem.selectedToppings) {
          orderItem.selectedToppings.forEach(st => {
            const matchingTopping = products.flatMap(p => p.toppings || []).find(t => t.name === st.name);
            if (matchingTopping && matchingTopping.ingredientId === ing.id) {
              consumption += orderItem.qty * (matchingTopping.qty || 1);
            }
          });
        }
      });
    });

    // 3. Adjustments (balancing term)
    const adjustments = currentStock - distributed + consumption;

    // 4. Servings/cups estimation
    let estimatedServings = 0;
    const lower = ing.name.toLowerCase();
    if (lower.includes('kopi') || lower.includes('coffee') || lower.includes('espresso')) {
      estimatedServings = Math.floor(currentStock / 18);
    } else if (lower.includes('susu') || lower.includes('milk')) {
      estimatedServings = Math.floor(currentStock / 150);
    } else if (lower.includes('gula') || lower.includes('brown sugar') || lower.includes('sirup')) {
      estimatedServings = Math.floor(currentStock / 30);
    } else if (lower.includes('boba') || lower.includes('tapioca')) {
      estimatedServings = Math.floor(currentStock / 50);
    } else if (lower.includes('teh') || lower.includes('tea')) {
      estimatedServings = Math.floor(currentStock / 15);
    } else if (lower.includes('cup') || lower.includes('gelas') || lower.includes('lid') || lower.includes('tutup')) {
      estimatedServings = Math.floor(currentStock);
    } else {
      estimatedServings = Math.floor(currentStock / 20); // fallback
    }

    // 5. Last distribution info
    const relatedTransfers = transfers
      .filter(t => t.toBranchId === branchId && t.items.some(it => it.ingredientId === ing.id))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    
    const lastDistribution = relatedTransfers.length > 0 ? relatedTransfers[0] : null;

    return {
      currentStock,
      distributed,
      consumption,
      adjustments,
      estimatedServings,
      lastDistribution
    };
  };

  if (!currentUser) return null;

  // Since Warehouse manages the warehouse branch
  const myBranchId = currentUser.branchId || (currentUser.branchIds && currentUser.branchIds[0]) || '';

  // Pending transfers count for badges
  const pendingTransfersCount = transfers.filter(t => t.status === 'draft' || t.status === 'sent').length;

  // Total raw material count
  const myIngredients = ingredients;

  // Count low stocks in our active branch
  const lowStockItems = ingredients.filter(i => {
    const stock = i.stocks[myBranchId] || 0;
    return stock <= i.minStock;
  });

  // 1. Warehouse (Gudang Pusat) Low Stock Items
  const warehouseLowStock = ingredients.filter(i => {
    const stock = i.stocks['branch-3'] || 0;
    return stock <= i.minStock;
  });

  // 2. Outlet branches Low Stock Items (everything that is NOT 'branch-3' which is Gudang Pusat)
  const branchOutlets = branches.filter(b => b.id !== 'branch-3');
  
  // Calculate deficit & suggested replenishment quantities
  const warehouseReplenishments = warehouseLowStock.map(i => {
    const stock = i.stocks['branch-3'] || 0;
    const deficit = i.minStock - stock;
    const suggestedQty = Math.ceil(deficit * 1.5);
    return {
      ingredient: i,
      stock,
      minStock: i.minStock,
      deficit,
      suggestedQty
    };
  });

  const branchReplenishments = branchOutlets.flatMap(b => {
    const lowItems = ingredients.filter(i => {
      const stock = i.stocks[b.id] || 0;
      return stock <= i.minStock;
    });

    return lowItems.map(i => {
      const stock = i.stocks[b.id] || 0;
      const deficit = i.minStock - stock;
      const suggestedQty = Math.ceil(deficit * 1.5);
      return {
        branch: b,
        ingredient: i,
        stock,
        minStock: i.minStock,
        deficit,
        suggestedQty
      };
    });
  });

  // Action: Procure Warehouse Items
  const handleProcureWarehouseLowStock = () => {
    if (warehouseReplenishments.length === 0) return;

    warehouseReplenishments.forEach(rep => {
      addPurchaseEntry({
        brandId: currentUser.brandId === 'all' ? 'brand-1' : currentUser.brandId,
        warehouseId: 'branch-3', // Gudang Pusat
        branchId: 'branch-3',
        purchaseDate: new Date().toISOString().slice(0, 10),
        category: rep.ingredient.category,
        name: rep.ingredient.name,
        qty: rep.suggestedQty,
        unit: rep.ingredient.unit,
        cost: (rep.ingredient.costPerUnit || 12000) * rep.suggestedQty,
        notes: 'Auto-Replenishment Procurement'
      });
    });

    alert('Sukses! Semua bahan baku gudang pusat yang menipis telah dipesan dan stok ditambahkan.');
  };

  const confirmAndCreateTransfer = (fromId: string, toId: string, items: TransferItem[], notes: string, onSuccess: () => void) => {
    setTransferConfirmData({
      isOpen: true,
      fromBranchId: fromId,
      toBranchId: toId,
      items: items,
      notes: notes,
      onConfirm: () => {
        createTransfer(fromId, toId, items, notes);
        onSuccess();
        setTransferConfirmData(null);
      }
    });
  };

  // Action: Transfer Outlet Items (by Branch)
  const handleTransferReplenishBranch = (bId: string) => {
    const itemsForBranch = branchReplenishments.filter(r => r.branch.id === bId);
    if (itemsForBranch.length === 0) return;

    const trItems: TransferItem[] = itemsForBranch.map(rep => ({
      ingredientId: rep.ingredient.id,
      qty: rep.suggestedQty
    }));

    const destinationBranchName = branches.find(b => b.id === bId)?.name || 'Cabang';

    confirmAndCreateTransfer(
      'branch-3',
      bId,
      trItems,
      'Auto-Replenishment Outlet Restock',
      () => {
        alert(`Sukses! Draft transfer mutasi dikirim dari Gudang Pusat ke ${destinationBranchName}.`);
      }
    );
  };

  // Camera & GPS helpers for Warehouse Checkout
  const videoRefCheckout = useRef<HTMLVideoElement>(null);
  const canvasRefCheckout = useRef<HTMLCanvasElement>(null);

  const startCheckoutCamera = async () => {
    setCheckoutError('');
    setCheckoutCameraPermission('prompt');
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        if (cameraStreamCheckout) {
          cameraStreamCheckout.getTracks().forEach(track => track.stop());
        }
        
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'user', width: 480, height: 480 } 
        });
        setCameraStreamCheckout(stream);
        setCheckoutCameraPermission('granted');
        if (videoRefCheckout.current) {
          videoRefCheckout.current.srcObject = stream;
        }
      } else {
        setCheckoutCameraPermission('granted'); // Auto-grant for simulated fallback
        setCheckoutPhoto(currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80');
        setCheckoutError('Kamera tidak didukung. Foto profil digunakan sebagai simulasi.');
      }
    } catch (err) {
      console.warn('Checkout Camera error:', err);
      setCheckoutCameraPermission('granted'); // Auto-grant for simulated fallback
      setCheckoutPhoto(currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80');
      setCheckoutError('Akses kamera ditolak browser. Menggunakan foto simulasi profil otomatis.');
    }
  };

  const stopCheckoutCamera = () => {
    if (cameraStreamCheckout) {
      cameraStreamCheckout.getTracks().forEach(track => track.stop());
      setCameraStreamCheckout(null);
    }
  };

  const captureCheckoutPhoto = () => {
    if (checkoutCameraPermission !== 'granted') {
      setCheckoutError('Kamera tidak aktif atau izin ditolak.');
      return;
    }

    if (!cameraStreamCheckout) {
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
        ctx.fillText(currentUser?.name ? `STAF GUDANG: ${currentUser.name.toUpperCase()}` : 'ABSENSI VERIFIKASI', 240, 350);
        
        ctx.fillStyle = '#10b981';
        ctx.font = 'bold 16px monospace';
        ctx.fillText('VERIFIED CHECKOUT OK (SIMULATED)', 240, 385);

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
            setCheckoutPhoto(canvas.toDataURL('image/jpeg'));
          } catch (e) {
            setCheckoutPhoto(canvas.toDataURL('image/jpeg'));
          }
        };
        img.onerror = () => {
          setCheckoutPhoto(canvas.toDataURL('image/jpeg'));
        };
        img.src = currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80';
        
        setCheckoutPhoto(canvas.toDataURL('image/jpeg'));
        setCheckoutError('');
      }
      return;
    }

    if (videoRefCheckout.current && canvasRefCheckout.current) {
      const video = videoRefCheckout.current;
      const canvas = canvasRefCheckout.current;
      canvas.width = video.videoWidth || 480;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Mirror selfie picture
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        ctx.setTransform(1, 0, 0, 1, 0, 0); // reset
        
        setCheckoutPhoto(canvas.toDataURL('image/jpeg'));
        setCheckoutError('');
      }
    } else {
      setCheckoutError('Gagal mengakses hardware video untuk mengambil foto.');
    }
  };

  const getCheckoutLocation = () => {
    setIsLocatingCheckout(true);
    setCheckoutError('');
    setLocationSuccessCheckout(false);
    setCheckoutGpsPermission('prompt');

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const accuracy = position.coords.accuracy;
          
          setGpsCoordsCheckout(prev => ({ ...prev, lat, lng }));
          setGpsAccuracyCheckout(accuracy);
          setCheckoutGpsPermission('granted');
          
          // Reverse geocoding via OpenStreetMap Nominatim
          fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`, {
            headers: { 'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8' }
          })
            .then(res => res.json())
            .then(data => {
              if (data && data.display_name) {
                setGpsCoordsCheckout(prev => ({ ...prev, address: data.display_name }));
              } else {
                setGpsCoordsCheckout(prev => ({ ...prev, address: `Koordinat: ${lat.toFixed(6)}, ${lng.toFixed(6)} (Akurasi: ${accuracy.toFixed(1)}m)` }));
              }
            })
            .catch(() => {
              setGpsCoordsCheckout(prev => ({ ...prev, address: `Koordinat: ${lat.toFixed(6)}, ${lng.toFixed(6)} (Akurasi: ${accuracy.toFixed(1)}m)` }));
            })
            .finally(() => {
              setLocationSuccessCheckout(true);
              setIsLocatingCheckout(false);
            });
        },
        (err) => {
          console.warn('Checkout GPS error:', err);
          setIsLocatingCheckout(false);
          // Auto fallback to simulation to avoid blocking the user
          const assignedBranchName = branches.find(b => b.id === myBranchId)?.name || 'Gudang Pusat';
          const selectedAddr = myBranchId === 'branch-2' 
            ? 'Jl. Raya Kuta No. 45, Kuta, Kabupaten Badung, Bali (Simulasi GPS Terkalibrasi)' 
            : `Jl. Teuku Umar No. 102, Dauh Puri Kauh, Kec. Denpasar Barat, Kota Denpasar, Bali (Simulasi GPS Terkalibrasi - ${assignedBranchName})`;
          setGpsCoordsCheckout({ lat: -8.6743, lng: 115.2125, address: selectedAddr });
          setGpsAccuracyCheckout(12.5);
          setCheckoutGpsPermission('granted');
          setLocationSuccessCheckout(true);
          setCheckoutError('Akses GPS ditolak/tidak aktif di browser. Mode simulasi diaktifkan secara otomatis.');
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      setIsLocatingCheckout(false);
      // Auto fallback to simulation to avoid blocking the user
      const assignedBranchName = branches.find(b => b.id === myBranchId)?.name || 'Gudang Pusat';
      const selectedAddr = myBranchId === 'branch-2' 
        ? 'Jl. Raya Kuta No. 45, Kuta, Kabupaten Badung, Bali (Simulasi GPS Terkalibrasi)' 
        : `Jl. Teuku Umar No. 102, Dauh Puri Kauh, Kec. Denpasar Barat, Kota Denpasar, Bali (Simulasi GPS Terkalibrasi - ${assignedBranchName})`;
      setGpsCoordsCheckout({ lat: -8.6743, lng: 115.2125, address: selectedAddr });
      setGpsAccuracyCheckout(12.5);
      setCheckoutGpsPermission('granted');
      setLocationSuccessCheckout(true);
      setCheckoutError('Browser tidak mendukung GPS. Mode simulasi diaktifkan secara otomatis.');
    }
  };

  const handleUseSimulationCheckout = () => {
    setCheckoutCameraPermission('granted');
    setCheckoutGpsPermission('granted');
    setLocationSuccessCheckout(true);
    setGpsCoordsCheckout({
      lat: -8.6743,
      lng: 115.2125,
      address: 'Jl. Teuku Umar No. 102, Dauh Puri Kauh, Kec. Denpasar Barat, Kota Denpasar, Bali (Simulasi Demo)'
    });
    setGpsAccuracyCheckout(12.5);
    setCheckoutPhoto(currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80');
    setCheckoutError('');
  };

  const handleCheckoutSubmit = () => {
    if (checkoutCameraPermission !== 'granted') {
      setCheckoutError('Akses kamera aktif diperlukan untuk absen keluar.');
      return;
    }
    if (!checkoutPhoto) {
      setCheckoutError('Silakan ambil foto selfie menggunakan kamera terlebih dahulu.');
      return;
    }
    if (checkoutGpsPermission !== 'granted' || !locationSuccessCheckout) {
      setCheckoutError('Akses lokasi GPS aktif diperlukan untuk memvalidasi koordinat gudang.');
      return;
    }

    setIsCheckoutLoading(true);
    optimizeAndCompressImage(checkoutPhoto, 'attendance')
      .then((optimizedPhoto) => {
        try {
          const finalNotes = checkoutNotes.trim() || 'Selesai shift operasional gudang.';
          clockOut(optimizedPhoto, { lat: gpsCoordsCheckout.lat, lng: gpsCoordsCheckout.lng, address: gpsCoordsCheckout.address }, 0, finalNotes);
          setIsCheckoutLoading(false);
          setShowCheckoutScreen(false);
          stopCheckoutCamera();
        } catch (err: any) {
          setCheckoutError(err.message || 'Gagal melakukan check-out');
          setIsCheckoutLoading(false);
        }
      })
      .catch((err) => {
        console.error("Gagal mengompresi foto checkout:", err);
        try {
          const finalNotes = checkoutNotes.trim() || 'Selesai shift operasional gudang.';
          clockOut(checkoutPhoto, { lat: gpsCoordsCheckout.lat, lng: gpsCoordsCheckout.lng, address: gpsCoordsCheckout.address }, 0, finalNotes);
          setIsCheckoutLoading(false);
          setShowCheckoutScreen(false);
          stopCheckoutCamera();
        } catch (err: any) {
          setCheckoutError(err.message || 'Gagal melakukan check-out');
          setIsCheckoutLoading(false);
        }
      });
  };

  useEffect(() => {
    if (showCheckoutScreen) {
      startCheckoutCamera();
      getCheckoutLocation();
    } else {
      stopCheckoutCamera();
    }
    return () => {
      if (cameraStreamCheckout) {
        cameraStreamCheckout.getTracks().forEach(track => track.stop());
      }
    };
  }, [showCheckoutScreen]);

  // Handle local adjustments
  const handleProcessAdjustment = () => {
    if (!selectedIngredientId) return;
    
    if (adjustmentType === 'IN') {
      stockIn(selectedIngredientId, myBranchId, adjustmentQty, adjustmentNotes || 'Penyesuaian Masuk Stok manual');
    } else if (adjustmentType === 'OUT') {
      stockOut(selectedIngredientId, myBranchId, adjustmentQty, adjustmentNotes || 'Penyesuaian Keluar Stok manual');
    } else if (adjustmentType === 'OPNAME') {
      adjustStock(selectedIngredientId, myBranchId, adjustmentQty, adjustmentNotes || 'Stock Opname manual', true);
    }

    setShowAdjustmentModal(false);
    setSelectedIngredientId('');
    setAdjustmentQty(100);
    setAdjustmentNotes('');
  };

  // Add item to active transfer draft
  const handleAddTransferItem = () => {
    if (!currentTransferIngId || currentTransferQty <= 0) return;

    // Validate available stock
    let availableStock = 0;
    let itemName = '';
    let itemUnit = '';

    if (transferItemType === 'prep') {
      const prepObj = prepRecipes?.find(pr => pr.id === currentTransferIngId);
      availableStock = prepObj ? (prepObj.stocks[transferFrom] || 0) : 0;
      itemName = prepObj ? prepObj.name : 'Resep Prep';
      itemUnit = prepObj ? prepObj.outputUnit : 'unit';
    } else {
      const ingObj = ingredients.find(i => i.id === currentTransferIngId);
      availableStock = ingObj ? (ingObj.stocks[transferFrom] || 0) : 0;
      itemName = ingObj ? ingObj.name : 'Bahan Baku';
      itemUnit = ingObj ? ingObj.unit : 'unit';
    }

    if (currentTransferQty > availableStock) {
      alert(`Stok tidak mencukupi untuk mentransfer ${itemName}. Stok tersedia di lokasi asal: ${availableStock} ${itemUnit}`);
      return;
    }

    // Check if ingredient exists in transfer items already
    setTransferItems(prev => {
      const idx = prev.findIndex(item => item.ingredientId === currentTransferIngId && item.type === transferItemType);
      if (idx > -1) {
        const copy = [...prev];
        if (copy[idx].qty + currentTransferQty > availableStock) {
          alert(`Total jumlah transfer (${copy[idx].qty + currentTransferQty} ${itemUnit}) melebihi stok yang tersedia (${availableStock} ${itemUnit}).`);
          return prev;
        }
        copy[idx].qty += currentTransferQty;
        return copy;
      }
      return [...prev, { ingredientId: currentTransferIngId, qty: currentTransferQty, type: transferItemType }];
    });

    setCurrentTransferIngId('');
    setCurrentTransferQty(100);
  };

  const handleOpenCatalogModal = (ing?: Ingredient) => {
    const defaultCategory = materialCategories[0]?.name || '';
    if (ing) {
      setEditingIngId(ing.id);
      setCatName(ing.name);
      setCatCategory(ing.category || defaultCategory);
      setCatUnit(ing.unit);
      setCatMinStock(ing.minStock);
      setCatStatus(ing.status || 'active');
      setCatPurchaseUnit(ing.purchaseUnit || 'kg');
      setCatPurchasePrice(ing.purchasePrice || 0);
      setCatPurchaseQuantity(ing.purchaseQuantity || 1000);
    } else {
      setEditingIngId(null);
      setCatName('');
      setCatCategory(defaultCategory);
      setCatUnit('gr');
      setCatMinStock(100);
      setCatStatus('active');
      setCatPurchaseUnit('kg');
      setCatPurchasePrice(0);
      setCatPurchaseQuantity(1000);
    }
    setShowCatalogModal(true);
  };

  const handleSaveCatalogItem = () => {
    if (!catName.trim()) {
      alert('Nama bahan baku harus diisi');
      return;
    }

    const payload = {
      name: catName,
      category: catCategory,
      unit: catUnit,
      minStock: Number(catMinStock) || 0,
      status: catStatus,
      purchaseUnit: catPurchaseUnit,
      purchasePrice: Number(catPurchasePrice) || 0,
      purchaseQuantity: Number(catPurchaseQuantity) || 1
    };

    if (editingIngId) {
      updateIngredient(editingIngId, payload);
      alert('Bahan baku master berhasil diperbarui!');
    } else {
      addIngredient({
        ...payload,
        brandId: currentUser.brandId === 'all' ? 'brand-1' : currentUser.brandId,
        costPerUnit: 0,
        stocks: {
          [myBranchId]: 0
        }
      });
      alert('Bahan baku baru berhasil ditambahkan ke katalog master!');
    }

    setShowCatalogModal(false);
  };

  const handleDeleteCatalogItem = (id: string, name: string) => {
    setDeleteConfirm({
      isOpen: true,
      itemName: name,
      itemType: 'Bahan Baku',
      itemDescription: 'Tindakan ini akan menghapus bahan baku dari katalog master. Jika bahan baku ini masih digunakan dalam resep produk (BOM) atau riwayat transfer, status bahan akan diubah menjadi NONAKTIF secara otomatis untuk melindungi integritas data.',
      onConfirm: () => {
        const res = deleteIngredient(id);
        if (res.success) {
          alert(`Bahan baku "${name}" berhasil dihapus secara permanen.`);
        } else {
          alert(res.error || `Bahan baku "${name}" telah berhasil dinonaktifkan.`);
        }
      }
    });
  };

  const handleEditDraft = (tr: any) => {
    setTransferFrom(tr.fromBranchId);
    setTransferTo(tr.toBranchId);
    setTransferItems(tr.items);
    setTransferNotes(tr.notes || '');
    setEditingTransferId(tr.id);
    setShowTransferModal(true);
  };

  const handleCreateTransferOrder = () => {
    if (transferItems.length === 0) {
      alert('Tambahkan minimal satu bahan baku ke daftar transfer');
      return;
    }
    if (transferFrom === transferTo) {
      alert('Cabang pengirim dan penerima tidak boleh sama');
      return;
    }

    const destinationBranchName = branches.find(b => b.id === transferTo)?.name || 'Cabang';

    if (editingTransferId) {
      // If we are editing, delete the old draft first to maintain integrity
      deleteTransfer(editingTransferId);
    }

    confirmAndCreateTransfer(
      transferFrom,
      transferTo,
      transferItems,
      transferNotes || 'Pengiriman bahan baku terjadwal',
      () => {
        setShowTransferModal(false);
        setTransferItems([]);
        setTransferNotes('');
        setEditingTransferId(null);
        alert(`Sukses! Draft transfer mutasi berhasil ${editingTransferId ? 'diperbarui' : 'dibuat'} untuk ${destinationBranchName}.`);
      }
    );
  };

  const handleDeleteTransfer = (id: string, name: string) => {
    setDeleteConfirm({
      isOpen: true,
      itemName: name,
      itemType: 'Transfer Mutasi',
      itemDescription: 'Tindakan ini akan menghapus draft mutasi stok secara permanen. Tindakan ini hanya diperbolehkan selama status mutasi masih Draft.',
      onConfirm: () => {
        const res = deleteTransfer(id);
        if (res.success) {
          alert(`Mutasi transfer "${name}" berhasil dihapus.`);
        } else {
          alert(res.error || `Gagal menghapus mutasi transfer "${name}".`);
        }
      }
    });
  };

  const formatFullTimestamp = (timestampString?: string) => {
    if (!timestampString) return '-';
    try {
      const date = new Date(timestampString);
      if (isNaN(date.getTime())) return timestampString;
      
      const optionsDate: Intl.DateTimeFormatOptions = {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      };
      
      const optionsTime: Intl.DateTimeFormatOptions = {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      };

      const dateStr = date.toLocaleDateString('id-ID', optionsDate);
      const timeStr = date.toLocaleTimeString('id-ID', optionsTime);
      return `${dateStr}, ${timeStr}`;
    } catch (e) {
      return timestampString;
    }
  };

  const filteredTransfers = transfers.filter(tr => {
    // 1. Search by branch or reference number
    const fromBranchName = branches.find(b => b.id === tr.fromBranchId)?.name || '';
    const toBranchName = branches.find(b => b.id === tr.toBranchId)?.name || '';
    const query = searchQuery.toLowerCase().trim();
    if (query) {
      const matchNo = tr.transferNo.toLowerCase().includes(query);
      const matchBranch = fromBranchName.toLowerCase().includes(query) || toBranchName.toLowerCase().includes(query);
      if (!matchNo && !matchBranch) return false;
    }

    // 2. Branch Filter (either from or to branch)
    if (branchFilter !== 'all') {
      if (tr.fromBranchId !== branchFilter && tr.toBranchId !== branchFilter) return false;
    }

    // 3. Status Filter
    if (statusFilter !== 'all') {
      if (tr.status !== statusFilter) return false;
    }

    // 4. Date Filter
    if (dateFilter !== 'all') {
      const trDate = new Date(tr.timestamp);
      const now = new Date();
      
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      
      const startOfYesterday = new Date(startOfToday);
      startOfYesterday.setDate(startOfYesterday.getDate() - 1);
      const endOfYesterday = new Date(endOfToday);
      endOfYesterday.setDate(endOfYesterday.getDate() - 1);

      if (dateFilter === 'today') {
        if (trDate < startOfToday || trDate > endOfToday) return false;
      } else if (dateFilter === 'yesterday') {
        if (trDate < startOfYesterday || trDate > endOfYesterday) return false;
      } else if (dateFilter === 'week') {
        const startOfWeek = new Date(startOfToday);
        startOfWeek.setDate(startOfWeek.getDate() - 7);
        if (trDate < startOfWeek) return false;
      } else if (dateFilter === 'custom') {
        if (startDate) {
          const start = new Date(startDate);
          start.setHours(0, 0, 0, 0);
          if (trDate < start) return false;
        }
        if (endDate) {
          const end = new Date(endDate);
          end.setHours(23, 59, 59, 999);
          if (trDate > end) return false;
        }
      }
    }

    return true;
  }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return (
    <div id="warehouse_container" className="min-h-screen bg-[#F7F7F7] pb-24 w-full max-w-md mx-auto relative font-sans flex flex-col justify-between select-none overflow-x-hidden">
      
      {/* Scrollable area */}
      <div className="flex-1 p-4 overflow-y-auto">

        {/* ================= TAB 1: HOME / DASHBOARD ================= */}
        {activeTab === 'home' && (() => {
          // 1. Operational Thresholds Settings
          const dailyTargetCups = warehouseSettings?.dailyTargetSalesCups || 200;
          const minCoverageDays = warehouseSettings?.minStockCoverageDays || 3;
          const criticalLevelDays = warehouseSettings?.criticalStockAlertLevelDays || 1;

          // 2. Helper to compute daily consumption rate per raw ingredient & prep recipe
          const getConsumptionRates = () => {
            const rawRates: Record<string, number> = {};
            const prepRates: Record<string, number> = {};

            products.forEach(p => {
              if (p.recipe && p.recipe.length > 0) {
                p.recipe.forEach(r => {
                  if (r.ingredientId) {
                    const isPrep = prepRecipes?.some(pr => pr.id === r.ingredientId);
                    if (isPrep) {
                      prepRates[r.ingredientId] = (prepRates[r.ingredientId] || 0) + (r.qty || 0);
                    } else {
                      rawRates[r.ingredientId] = (rawRates[r.ingredientId] || 0) + (r.qty || 0);
                    }
                  }
                });
              }
            });

            const activeProductCount = Math.max(1, products.length);

            const getDailyUsageForRaw = (ing: Ingredient) => {
              if (rawRates[ing.id] && rawRates[ing.id] > 0) {
                const avgQtyPerCup = rawRates[ing.id] / activeProductCount;
                return avgQtyPerCup * dailyTargetCups;
              }
              const name = ing.name.toLowerCase();
              if (name.includes('kopi') || name.includes('espresso')) return 18 * dailyTargetCups;
              if (name.includes('susu') || name.includes('milk')) return 150 * dailyTargetCups;
              if (name.includes('gula') || name.includes('sugar') || name.includes('syrup') || name.includes('sirup')) return 30 * dailyTargetCups;
              if (name.includes('teh') || name.includes('tea')) return 15 * dailyTargetCups;
              if (name.includes('boba') || name.includes('tapioca')) return 50 * dailyTargetCups;
              if (name.includes('cup') || name.includes('gelas') || name.includes('lid') || name.includes('sedotan')) return 1 * dailyTargetCups;
              return Math.max(10, (ing.minStock / 5) * (dailyTargetCups / 200));
            };

            const getDailyUsageForPrep = (pr: any) => {
              if (prepRates[pr.id] && prepRates[pr.id] > 0) {
                const avgQtyPerCup = prepRates[pr.id] / activeProductCount;
                return avgQtyPerCup * dailyTargetCups;
              }
              const name = pr.name.toLowerCase();
              if (name.includes('gula') || name.includes('sugar')) return 30 * dailyTargetCups;
              if (name.includes('teh') || name.includes('tea')) return 150 * dailyTargetCups;
              if (name.includes('kopi') || name.includes('espresso')) return 50 * dailyTargetCups;
              return 100 * dailyTargetCups;
            };

            return { getDailyUsageForRaw, getDailyUsageForPrep };
          };

          const { getDailyUsageForRaw, getDailyUsageForPrep } = getConsumptionRates();

          // 3. Central Warehouse Stock Stats
          const centralStockItems = ingredients.filter(i => i.status !== 'inactive').map(ing => {
            const stock = ing.stocks['branch-3'] || 0;
            return {
              ing,
              stock,
              isOut: stock === 0,
              isLow: stock <= ing.minStock && stock > 0,
              isHealthy: stock > ing.minStock
            };
          });

          const centralHealthyCount = centralStockItems.filter(i => i.isHealthy).length;
          const centralLowCount = centralStockItems.filter(i => i.isLow).length;
          const centralOutCount = centralStockItems.filter(i => i.isOut).length;
          const centralStatus = centralOutCount > 0 ? 'Out of Stock' : centralLowCount > 0 ? 'Low Stock' : 'Healthy';

          // 4. Per Branch Restock & Ketahanan Analysis
          const retailBranches = branches.filter(b => b.id !== 'branch-3');

          const branchRestockOverview = retailBranches.map(b => {
            const criticalItems: Array<{ id: string; name: string; type: 'raw' | 'prep'; currentStock: number; unit: string; daysRemaining: number; suggestedQty: number }> = [];
            const recommendedShipments: Array<{ id: string; name: string; type: 'raw' | 'prep'; currentStock: number; targetStock: number; unit: string; suggestedQty: number; daysRemaining: number }> = [];

            let totalBranchCupsLimit = 99999;

            // Raw Materials Check
            ingredients.filter(i => i.status !== 'inactive').forEach(ing => {
              const stock = ing.stocks[b.id] || 0;
              const dailyUsage = getDailyUsageForRaw(ing);
              const daysRemaining = dailyUsage > 0 ? stock / dailyUsage : 99;
              const targetStock = dailyUsage * minCoverageDays;
              const deficit = Math.max(0, targetStock - stock);

              if (dailyUsage > 0) {
                const cupsFromThis = Math.floor(stock / (dailyUsage / dailyTargetCups));
                if (cupsFromThis < totalBranchCupsLimit) {
                  totalBranchCupsLimit = cupsFromThis;
                }
              }

              if (daysRemaining <= criticalLevelDays || stock <= ing.minStock) {
                criticalItems.push({
                  id: ing.id,
                  name: ing.name,
                  type: 'raw',
                  currentStock: stock,
                  unit: ing.unit,
                  daysRemaining: Math.round(daysRemaining * 10) / 10,
                  suggestedQty: Math.ceil(deficit > 0 ? deficit : ing.minStock * 2)
                });
              }

              if (deficit > 0) {
                recommendedShipments.push({
                  id: ing.id,
                  name: ing.name,
                  type: 'raw',
                  currentStock: stock,
                  targetStock: Math.ceil(targetStock),
                  unit: ing.unit,
                  suggestedQty: Math.ceil(deficit),
                  daysRemaining: Math.round(daysRemaining * 10) / 10
                });
              }
            });

            // Prep Recipes Check (e.g. Air Gula, Air Teh, Espresso Base)
            (prepRecipes || []).forEach(pr => {
              const stock = pr.stocks[b.id] || 0;
              const dailyUsage = getDailyUsageForPrep(pr);
              const daysRemaining = dailyUsage > 0 ? stock / dailyUsage : 99;
              const targetStock = dailyUsage * minCoverageDays;
              const deficit = Math.max(0, targetStock - stock);

              if (dailyUsage > 0) {
                const cupsFromThisPrep = Math.floor(stock / (dailyUsage / dailyTargetCups));
                if (cupsFromThisPrep < totalBranchCupsLimit) {
                  totalBranchCupsLimit = cupsFromThisPrep;
                }
              }

              if (daysRemaining <= criticalLevelDays) {
                criticalItems.push({
                  id: pr.id,
                  name: pr.name,
                  type: 'prep',
                  currentStock: stock,
                  unit: pr.outputUnit || 'unit',
                  daysRemaining: Math.round(daysRemaining * 10) / 10,
                  suggestedQty: Math.ceil(deficit > 0 ? deficit : targetStock)
                });
              }

              if (deficit > 0) {
                recommendedShipments.push({
                  id: pr.id,
                  name: pr.name,
                  type: 'prep',
                  currentStock: stock,
                  targetStock: Math.ceil(targetStock),
                  unit: pr.outputUnit || 'unit',
                  suggestedQty: Math.ceil(deficit),
                  daysRemaining: Math.round(daysRemaining * 10) / 10
                });
              }
            });

            criticalItems.sort((a, b) => a.daysRemaining - b.daysRemaining);
            recommendedShipments.sort((a, b) => a.daysRemaining - b.daysRemaining);

            const minDaysRemaining = criticalItems.length > 0
              ? criticalItems[0].daysRemaining
              : recommendedShipments.length > 0
                ? recommendedShipments[0].daysRemaining
                : 4.5;

            let recommendation: 'Send Today' | 'Prepare for Tomorrow' | 'Stock Safe' = 'Stock Safe';
            if (criticalItems.length > 0 || minDaysRemaining <= criticalLevelDays) {
              recommendation = 'Send Today';
            } else if (minDaysRemaining <= minCoverageDays || recommendedShipments.length > 0) {
              recommendation = 'Prepare for Tomorrow';
            } else {
              recommendation = 'Stock Safe';
            }

            return {
              branch: b,
              recommendation,
              minDaysRemaining,
              criticalItems,
              recommendedShipments,
              estimatedCupsRemaining: totalBranchCupsLimit === 99999 ? 450 : Math.max(0, totalBranchCupsLimit)
            };
          });

          // 5. Active Pending Transfers
          const pendingTransfers = transfers.filter(t => t.status === 'draft' || t.status === 'sent');

          // Handler for 1-Click Auto Draft Transfer
          const handleAutoTransferForBranch = (branchId: string) => {
            const overview = branchRestockOverview.find(o => o.branch.id === branchId);
            if (!overview || overview.recommendedShipments.length === 0) {
              alert('Stok cabang ini sudah aman dan memenuhi target coverage.');
              return;
            }

            const items: TransferItem[] = overview.recommendedShipments.map(s => ({
              ingredientId: s.id,
              qty: s.suggestedQty,
              type: s.type
            }));

            setTransferFrom('branch-3'); // Gudang Pusat
            setTransferTo(branchId);
            setTransferItems(items);
            setTransferNotes(`Otomatis Rekomendasi Restock Harian (${overview.recommendation})`);
            setShowTransferModal(true);
          };

          return (
            <div className="space-y-3 animate-fadeIn">
              <TenantAnnouncementBanner />
              
              {/* Header / Top Bar (Compact Header) */}
              <div className="bg-white rounded-2xl p-3.5 shadow-sm space-y-2.5">
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-[9.5px] font-bold text-neutral-400 uppercase tracking-widest block leading-none mb-1">
                      Gudang Pusat Logistik
                    </span>
                    <h1 className="text-base font-black text-neutral-900 tracking-tight leading-none">
                      Warehouse Dashboard
                    </h1>
                  </div>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowNotifBox(!showNotifBox)}
                      className={`p-2 rounded-xl transition cursor-pointer ${
                        showNotifBox 
                          ? 'bg-neutral-900 text-white shadow-md' 
                          : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                      }`}
                      title="Notifikasi"
                    >
                      <AlertCircle className="w-4 h-4" />
                      {pendingTransfersCount > 0 && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white font-black text-[8.5px] rounded-full flex items-center justify-center border-2 border-white shadow-xs">
                          {pendingTransfersCount}
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                {/* Compact Toolbar Row combining Target Cups & Threshold Info */}
                <div className="flex items-center gap-2 bg-neutral-50 p-1.5 rounded-xl">
                  <span className="flex-1 px-2 py-1.5 bg-white text-neutral-700 text-[10px] font-extrabold rounded-lg uppercase flex items-center justify-center gap-1.5 shadow-2xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-600 shrink-0"></span>
                    Target: {dailyTargetCups} Cup/Hari
                  </span>

                  <button
                    type="button"
                    onClick={() => setShowThresholdModal(true)}
                    className="flex-1 px-2 py-1.5 bg-white hover:bg-neutral-100 text-neutral-700 rounded-lg transition flex items-center justify-center gap-1.5 text-[10px] font-extrabold cursor-pointer shadow-2xs shrink-0"
                    title="Lihat Operational Thresholds yang Ditetapkan Owner (Read-Only)"
                  >
                    <Sliders className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                    <span>Threshold Info</span>
                  </button>
                </div>
              </div>

              {/* 2x2 Compact Summary Cards Grid */}
              <div className="grid grid-cols-2 gap-3">
                {/* 1. Warehouse Stock */}
                <button
                  type="button"
                  onClick={() => {
                    const centralBranch = branches.find(b => b.id === 'branch-3') || { id: 'branch-3', name: 'Gudang Pusat' };
                    setSelectedBranchDetailModal(centralBranch);
                  }}
                  className="w-full bg-white p-3.5 rounded-2xl shadow-sm hover:shadow-md transition text-left cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block truncate">Warehouse Stock</span>
                    <Package className="w-4 h-4 text-neutral-400 shrink-0" />
                  </div>
                  <div className="text-base font-black font-mono text-neutral-900 leading-tight">
                    {centralHealthyCount}/{centralStockItems.length} <span className="text-xs font-bold text-neutral-500">SKU</span>
                  </div>
                  <span className="text-[10px] font-semibold text-neutral-500 block truncate">
                    {centralLowCount + centralOutCount > 0 ? `${centralLowCount + centralOutCount} item perlu perhatian` : 'Seluruh stok aman'}
                  </span>
                </button>

                {/* 2. Branches Need Restock */}
                <div className="w-full bg-white p-3.5 rounded-2xl shadow-sm text-left space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block truncate">Need Restock</span>
                    <Activity className="w-4 h-4 text-neutral-400 shrink-0" />
                  </div>
                  <div className="text-base font-black font-mono text-neutral-900 leading-tight">
                    {branchRestockOverview.filter(bo => bo.recommendation !== 'Stock Safe').length}/{retailBranches.length} <span className="text-xs font-bold text-neutral-500">Cabang</span>
                  </div>
                  <span className="text-[10px] font-semibold text-neutral-500 block truncate">
                    {branchRestockOverview.some(bo => bo.recommendation === 'Send Today') ? 'Perlu pengiriman hari ini' : 'Stok cabang tercukupi'}
                  </span>
                </div>

                {/* 3. Pending Transfers */}
                <button
                  type="button"
                  onClick={() => setActiveTab('transfer')}
                  className="w-full bg-white p-3.5 rounded-2xl shadow-sm hover:shadow-md transition text-left cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block truncate">Pending Transfers</span>
                    <ArrowRightLeft className="w-4 h-4 text-neutral-400 shrink-0" />
                  </div>
                  <div className="text-base font-black font-mono text-neutral-900 leading-tight">
                    {pendingTransfersCount} <span className="text-xs font-bold text-neutral-500">Nota</span>
                  </div>
                  <span className="text-[10px] font-semibold text-neutral-500 block truncate">
                    {pendingTransfersCount > 0 ? 'Menunggu konfirmasi' : 'Tidak ada pending'}
                  </span>
                </button>

                {/* 4. Today's Movements */}
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('inventory');
                    setInventorySubTab('ledger');
                  }}
                  className="w-full bg-white p-3.5 rounded-2xl shadow-sm hover:shadow-md transition text-left cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block truncate">Today Movements</span>
                    <Clock className="w-4 h-4 text-neutral-400 shrink-0" />
                  </div>
                  <div className="text-base font-black font-mono text-neutral-900 leading-tight">
                    {(inventoryTransactions || []).length} <span className="text-xs font-bold text-neutral-500">Log</span>
                  </div>
                  <span className="text-[10px] font-semibold text-neutral-500 block truncate">
                    Aktivitas mutasi hari ini
                  </span>
                </button>
              </div>

              {/* Single Quick Logistics Action Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  onClick={() => {
                    setAdjustmentType('IN');
                    setAdjustmentQty(10);
                    setAdjustmentNotes('');
                    setShowAdjustmentModal(true);
                  }}
                  className="w-full py-2.5 bg-white hover:bg-neutral-50 active:scale-95 rounded-2xl shadow-sm flex items-center justify-center gap-1.5 transition text-neutral-800 font-extrabold text-[11px] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Stock In</span>
                </button>

                <button
                  onClick={() => {
                    setAdjustmentType('OUT');
                    setAdjustmentQty(10);
                    setAdjustmentNotes('');
                    setShowAdjustmentModal(true);
                  }}
                  className="w-full py-2.5 bg-white hover:bg-neutral-50 active:scale-95 rounded-2xl shadow-sm flex items-center justify-center gap-1.5 transition text-neutral-800 font-extrabold text-[11px] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5 text-red-600 shrink-0" />
                  <span>Stock Out</span>
                </button>

                <button
                  onClick={() => {
                    setAdjustmentType('OPNAME');
                    setAdjustmentQty(100);
                    setAdjustmentNotes('');
                    setShowAdjustmentModal(true);
                  }}
                  className="w-full py-2.5 bg-white hover:bg-neutral-50 active:scale-95 rounded-2xl shadow-sm flex items-center justify-center gap-1.5 transition text-neutral-800 font-extrabold text-[11px] cursor-pointer"
                >
                  <CheckCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Opname</span>
                </button>

                <button
                  onClick={() => {
                    setTransferFrom('branch-3');
                    setTransferItems([]);
                    setShowTransferModal(true);
                  }}
                  className="w-full py-2.5 bg-white hover:bg-neutral-50 active:scale-95 rounded-2xl shadow-sm flex items-center justify-center gap-1.5 transition text-neutral-800 font-extrabold text-[11px] cursor-pointer"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>Transfer</span>
                </button>
              </div>

              {/* Branch Restock Action Cards */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-black text-neutral-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-neutral-700 shrink-0" />
                    <span>Status Stock &amp; Restock Cabang</span>
                  </h2>
                  <span className="text-[10px] text-neutral-400 font-bold shrink-0">
                    Target: {minCoverageDays} Hari
                  </span>
                </div>

                {branchRestockOverview.map(bo => {
                  const rec = bo.recommendation;
                  const isToday = rec === 'Send Today';
                  const isTomorrow = rec === 'Prepare for Tomorrow';

                  return (
                    <div 
                      key={bo.branch.id}
                      className="w-full bg-white rounded-2xl shadow-sm overflow-hidden transition-all p-3.5 space-y-3"
                    >
                      {/* Branch Name & Status Badge */}
                      <div className="flex justify-between items-start gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <span className="font-extrabold text-sm text-neutral-900 block truncate leading-tight">{bo.branch.name}</span>
                          <span className="text-[10px] font-semibold text-neutral-400 block truncate">
                            {bo.branch.address || 'Outlet Ritel Active'}
                          </span>
                        </div>

                        <span className={`px-2.5 py-1 text-[9px] font-black uppercase rounded-lg shrink-0 flex items-center gap-1 shadow-2xs ${
                          isToday
                            ? 'bg-red-600 text-white'
                            : isTomorrow
                              ? 'bg-amber-500 text-white'
                              : 'bg-emerald-600 text-white'
                        }`}>
                          {isToday ? '🚨 Send Today' : isTomorrow ? '⚠️ Prepare Tomorrow' : '✓ Stock Safe'}
                        </span>
                      </div>

                      {/* Key Metrics: Stock Coverage & Critical Items */}
                      <div className="grid grid-cols-2 gap-2 text-center bg-neutral-50/80 p-2.5 rounded-xl">
                        <div>
                          <span className="text-[8.5px] font-bold text-neutral-400 uppercase block tracking-wider">Stock Coverage</span>
                          <span className={`text-xs font-black font-mono mt-0.5 block ${isToday ? 'text-red-600' : isTomorrow ? 'text-amber-600' : 'text-emerald-700'}`}>
                            {bo.minDaysRemaining} Hari
                          </span>
                        </div>

                        <div>
                          <span className="text-[8.5px] font-bold text-neutral-400 uppercase block tracking-wider">Critical Items</span>
                          <span className={`text-xs font-black font-mono mt-0.5 block ${bo.criticalItems.length > 0 ? 'text-red-600' : 'text-neutral-700'}`}>
                            {bo.criticalItems.length} Item
                          </span>
                        </div>
                      </div>

                      {/* Simplified Two Actions Only ("Create Transfer" and "View Details") */}
                      <div className="flex flex-col sm:flex-row gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => handleAutoTransferForBranch(bo.branch.id)}
                          className="w-full py-2.5 bg-neutral-900 hover:bg-black text-white text-[11px] font-extrabold rounded-xl transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
                        >
                          <Send className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                          <span>Create Transfer ({bo.recommendedShipments.length > 0 ? `${bo.recommendedShipments.length} Item` : 'Manual'})</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedBranchDetailModal(bo.branch)}
                          className="w-full sm:w-auto px-4 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-[11px] font-extrabold rounded-xl transition flex items-center justify-center gap-1 cursor-pointer shrink-0"
                        >
                          <Eye className="w-3.5 h-3.5 text-neutral-600 shrink-0" />
                          <span>View Details</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          );
        })()}

        {/* ================= TAB 2: DETAILED INVENTORY ================= */}
        {activeTab === 'inventory' && (
          <div className="space-y-4">
            
            <div className="flex justify-between items-center pt-1">
              <div>
                <h1 className="text-xl font-bold text-black tracking-tight">Overview Stok Operasional</h1>
                <p className="text-xs text-gray-500 font-medium">Monitoring persediaan & mutasi bahan baku Gudang Pusat</p>
              </div>
            </div>

            {/* Inner Sub-tab navigation */}
            <div className="flex bg-[#F0F0F0] p-1 rounded-xl gap-1">
              <button
                onClick={() => setInventorySubTab('central')}
                className={`flex-1 py-2 text-[11px] font-bold rounded-lg transition ${
                  inventorySubTab === 'central' ? 'bg-white text-black shadow-xs' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                Gudang Pusat (Overview)
              </button>
              <button
                onClick={() => setInventorySubTab('branches')}
                className={`flex-1 py-2 text-[11px] font-bold rounded-lg transition ${
                  inventorySubTab === 'branches' ? 'bg-white text-black shadow-xs' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                Stok Cabang
              </button>
              <button
                onClick={() => setInventorySubTab('ledger')}
                className={`flex-1 py-2 text-[11px] font-bold rounded-lg transition ${
                  inventorySubTab === 'ledger' ? 'bg-white text-black shadow-xs' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                Ledger Mutasi Stok
              </button>
            </div>

            {inventorySubTab === 'central' && (() => {
              const todayStr = new Date().toISOString().slice(0, 10);
              const activeIngredients = ingredients.filter(i => i.status !== 'inactive');

              // Summary stats calculations
              const totalSKUs = activeIngredients.length;
              
              let healthySKUs = 0;
              let lowStockSKUs = 0;
              let criticalSKUs = 0;

              activeIngredients.forEach(ing => {
                const stock = ing.stocks['branch-3'] || ing.stocks[myBranchId] || 0;
                if (stock <= ing.minStock) {
                  criticalSKUs++;
                } else if (stock <= ing.minStock * 1.3) {
                  lowStockSKUs++;
                } else {
                  healthySKUs++;
                }
              });

              const pendingTransfers = transfers.filter(t => t.status === 'draft' || t.status === 'sent');
              const pendingTransfersCount = pendingTransfers.length;

              const todaysMovementsCount = (inventoryTransactions || [])
                .filter(t => t.timestamp && t.timestamp.startsWith(todayStr)).length;

              // Filter ingredients
              const filteredIngredients = activeIngredients.filter(ing => {
                const stock = ing.stocks['branch-3'] || ing.stocks[myBranchId] || 0;
                
                // Search filter
                if (materialSearchQuery.trim()) {
                  const q = materialSearchQuery.toLowerCase().trim();
                  const matchName = ing.name.toLowerCase().includes(q);
                  const matchCat = (ing.category || '').toLowerCase().includes(q);
                  if (!matchName && !matchCat) return false;
                }

                // Status filter
                if (materialStatusFilter === 'critical') {
                  if (stock > ing.minStock) return false;
                } else if (materialStatusFilter === 'low') {
                  if (stock > ing.minStock * 1.3 || stock <= ing.minStock) return false;
                } else if (materialStatusFilter === 'healthy') {
                  if (stock <= ing.minStock * 1.3) return false;
                }

                return true;
              });

              return (
                <div className="space-y-4 animate-fadeIn pb-6">
                  {/* COMPACT TOP SUMMARY BAR (4 COMPACT STAT CARDS) */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="bg-white rounded-2xl p-3 shadow-xs flex flex-col justify-between text-left">
                      <span className="text-[9.5px] font-bold text-neutral-400 uppercase tracking-wider block">Total Items</span>
                      <span className="text-base font-black text-neutral-900 font-mono my-0.5 block">{totalSKUs} <span className="text-[10px] font-normal text-neutral-400 font-sans">SKU</span></span>
                      <span className="text-[9px] text-neutral-400 font-medium block">Total bahan baku</span>
                    </div>

                    <div className="bg-white rounded-2xl p-3 shadow-xs flex flex-col justify-between text-left">
                      <span className="text-[9.5px] font-bold text-neutral-400 uppercase tracking-wider block">Low Stock</span>
                      <span className="text-base font-black text-neutral-900 font-mono my-0.5 block">
                        {lowStockSKUs + criticalSKUs} <span className="text-[10px] font-normal text-neutral-400 font-sans">SKU</span>
                      </span>
                      <span className="text-[9px] text-neutral-400 font-medium block">
                        {lowStockSKUs + criticalSKUs > 0 ? `${criticalSKUs} kritis, ${lowStockSKUs} menipis` : 'Seluruh stok aman'}
                      </span>
                    </div>

                    <div className="bg-white rounded-2xl p-3 shadow-xs flex flex-col justify-between text-left">
                      <span className="text-[9.5px] font-bold text-neutral-400 uppercase tracking-wider block">Pending Transfers</span>
                      <span className="text-base font-black text-neutral-900 font-mono my-0.5 block">{pendingTransfersCount} <span className="text-[10px] font-normal text-neutral-400 font-sans">Nota</span></span>
                      <span className="text-[9px] text-neutral-400 font-medium block">Membutuhkan aksi</span>
                    </div>

                    <div className="bg-white rounded-2xl p-3 shadow-xs flex flex-col justify-between text-left">
                      <span className="text-[9.5px] font-bold text-neutral-400 uppercase tracking-wider block">Today's Movements</span>
                      <span className="text-base font-black text-neutral-900 font-mono my-0.5 block">{todaysMovementsCount} <span className="text-[10px] font-normal text-neutral-400 font-sans">Log</span></span>
                      <span className="text-[9px] text-neutral-400 font-medium block">Mutasi stok hari ini</span>
                    </div>
                  </div>

                  {/* SEARCH & STATUS FILTER BAR */}
                  <div className="space-y-2">
                    {/* Search Input */}
                    <div className="bg-white rounded-2xl shadow-xs px-3.5 py-2.5 flex items-center gap-2">
                      <Search className="w-4 h-4 text-neutral-400 shrink-0" />
                      <input
                        type="text"
                        placeholder="Cari bahan baku atau kategori..."
                        value={materialSearchQuery}
                        onChange={e => setMaterialSearchQuery(e.target.value)}
                        className="w-full bg-transparent text-xs font-semibold focus:outline-none text-neutral-900 placeholder-neutral-400"
                      />
                      {materialSearchQuery && (
                        <button 
                          onClick={() => setMaterialSearchQuery('')}
                          className="text-[10px] text-neutral-400 hover:text-neutral-600 font-extrabold px-1.5"
                        >
                          Batal
                        </button>
                      )}
                    </div>

                    {/* Status Filter Pills */}
                    <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                      {[
                        { id: 'all', label: 'Semua Status' },
                        { id: 'critical', label: '🚨 Kritis / Out' },
                        { id: 'low', label: '⚠️ Stok Low' },
                        { id: 'healthy', label: '✓ Healthy' }
                      ].map(f => (
                        <button
                          key={f.id}
                          onClick={() => setMaterialStatusFilter(f.id as any)}
                          className={`px-3 py-1.5 rounded-xl text-[10px] font-extrabold shrink-0 transition-all ${
                            materialStatusFilter === f.id
                              ? 'bg-neutral-900 text-white shadow-xs'
                              : 'bg-white text-neutral-600 hover:bg-neutral-100 shadow-2xs'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* OPERATIONAL STOCK LIST CARDS (SIMPLIFIED & COMPACT) */}
                  <div className="space-y-2.5">
                    {filteredIngredients.length === 0 ? (
                      <div className="bg-white rounded-2xl p-8 text-center shadow-xs space-y-2">
                        <Package className="w-8 h-8 text-neutral-300 mx-auto" />
                        <p className="text-xs font-bold text-neutral-600">Tidak ada bahan baku yang cocok</p>
                        <p className="text-[10px] text-neutral-400">Ubah kata kunci atau filter status untuk melihat bahan baku lain.</p>
                      </div>
                    ) : (
                      filteredIngredients.map(ing => {
                        const warehouseStock = ing.stocks['branch-3'] || ing.stocks[myBranchId] || 0;

                        // Status Tag logic
                        const isOutOfStock = warehouseStock === 0;
                        const isCritical = warehouseStock <= ing.minStock && warehouseStock > 0;
                        const isLow = warehouseStock <= ing.minStock * 1.3 && warehouseStock > ing.minStock;

                        let stockStatusTag = 'Healthy';
                        let stockStatusBadgeClass = 'bg-emerald-50 text-emerald-700';
                        if (isOutOfStock) {
                          stockStatusTag = 'Out of Stock';
                          stockStatusBadgeClass = 'bg-neutral-100 text-neutral-800';
                        } else if (isCritical) {
                          stockStatusTag = 'Critical';
                          stockStatusBadgeClass = 'bg-red-50 text-red-700 animate-pulse';
                        } else if (isLow) {
                          stockStatusTag = 'Low Stock';
                          stockStatusBadgeClass = 'bg-amber-50 text-amber-700';
                        }

                        return (
                          <div
                            key={ing.id}
                            className="bg-white rounded-2xl p-3.5 shadow-xs transition space-y-2.5"
                          >
                            {/* Line 1: Name, Category & Status Badge */}
                            <div className="flex justify-between items-start gap-2">
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <h3 className="text-xs font-extrabold text-neutral-900 leading-tight">{ing.name}</h3>
                                  <span className="px-1.5 py-0.2 bg-neutral-100 text-[8.5px] font-bold text-neutral-500 rounded">
                                    {ing.category}
                                  </span>
                                </div>
                                <span className="text-[10px] text-neutral-400 font-medium block mt-0.5">
                                  Min Stock: <span className="font-mono font-bold text-neutral-600">{ing.minStock.toLocaleString('id-ID')} {ing.unit}</span>
                                </span>
                              </div>

                              <span className={`px-2.5 py-0.5 text-[8.5px] font-extrabold uppercase rounded-full shrink-0 ${stockStatusBadgeClass}`}>
                                {stockStatusTag}
                              </span>
                            </div>

                            {/* Line 2: Current Stock & View Details Action Button */}
                            <div className="flex items-center justify-between pt-2 border-t border-neutral-100/80">
                              <div>
                                <span className="text-[8.5px] font-bold text-neutral-400 uppercase tracking-wider block">Current Stock</span>
                                <div className="flex items-baseline gap-1 mt-0.5">
                                  <span className="text-sm font-black font-mono text-neutral-900">
                                    {warehouseStock.toLocaleString('id-ID')}
                                  </span>
                                  <span className="text-[10px] font-bold text-neutral-400 uppercase">{ing.unit}</span>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => setSelectedMaterialDetailModal(ing)}
                                className="px-3.5 py-1.5 bg-neutral-900 hover:bg-black text-white text-[10px] font-bold rounded-xl transition shadow-2xs flex items-center gap-1.5 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5 text-neutral-400" />
                                <span>View Details</span>
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Sticky Search & Filter Header for Branch Stock View */}
            {inventorySubTab === 'branches' && (() => {
              return (
                <div className="sticky top-0 z-30 bg-[#F7F7F7] pt-2 pb-3 -mx-4 px-4 space-y-2">
                  {/* Search Input */}
                  <div className="bg-white rounded-xl shadow-xs px-3 py-2 flex items-center gap-2">
                    <Search className="w-4 h-4 text-neutral-400 shrink-0" />
                    <input
                      type="text"
                      placeholder="Cari nama cabang..."
                      value={ledgerSearch}
                      onChange={e => setLedgerSearch(e.target.value)}
                      className="w-full bg-transparent text-xs font-semibold focus:outline-none text-neutral-900 placeholder-neutral-400"
                    />
                    {ledgerSearch && (
                      <button 
                        type="button"
                        onClick={() => setLedgerSearch('')} 
                        className="text-[10px] text-neutral-400 hover:text-neutral-600 font-extrabold px-1.5 cursor-pointer"
                      >
                        Batal
                      </button>
                    )}
                  </div>

                  {/* Branch Stock view - single location filter dropdown */}
                  <div className="relative w-full">
                    <select
                      value={ledgerLocationFilter}
                      onChange={e => setLedgerLocationFilter(e.target.value)}
                      className="w-full bg-white shadow-xs rounded-xl px-3 py-2 text-[10.5px] font-extrabold text-neutral-700 focus:outline-none appearance-none cursor-pointer text-center truncate pr-6"
                    >
                      <option value="all">📍 Semua Outlet Cabang</option>
                      {branches.filter(b => b.id !== 'branch-3').map(b => (
                        <option key={b.id} value={b.id}>📍 {b.name}</option>
                      ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-neutral-400">
                      <ChevronDown className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>
              );
            })()}

            {inventorySubTab === 'branches' && (() => {
              // Filter retail branches
              const activeBranches = branches.filter(b => b.id !== 'branch-3' && (ledgerLocationFilter === 'all' || ledgerLocationFilter === b.id) && (!ledgerSearch || b.name.toLowerCase().includes(ledgerSearch.toLowerCase())));

              // Summaries per branch
              const branchSummaries = activeBranches.map(b => {
                let criticalCount = 0;
                let safeCount = 0;

                ingredients.forEach(ing => {
                  const info = getBranchStockDetail(b.id, ing);
                  if (info.currentStock <= ing.minStock) {
                    criticalCount++;
                  } else {
                    safeCount++;
                  }
                });

                const pendingForBranch = transfers.filter(
                  t => (t.status === 'draft' || t.status === 'sent') && (t.toBranchId === b.id || t.fromBranchId === b.id)
                );

                return {
                  branch: b,
                  criticalCount,
                  safeCount,
                  pendingCount: pendingForBranch.length
                };
              });

              return (
                <div className="space-y-2.5 animate-fadeIn pb-6">
                  <div className="flex flex-col gap-2.5">
                    {branchSummaries.length === 0 ? (
                      <div className="bg-white rounded-2xl p-6 text-center shadow-xs space-y-1">
                        <Package className="w-7 h-7 text-neutral-300 mx-auto" />
                        <p className="text-xs font-extrabold text-neutral-700">Cabang Tidak Ditemukan</p>
                        <p className="text-[10px] text-neutral-400">Coba atur ulang kata kunci pencarian atau pilihan cabang.</p>
                      </div>
                    ) : (
                      branchSummaries.map(bs => {
                        const b = bs.branch;
                        const isCritical = bs.criticalCount > 2 || (bs.criticalCount > 0 && bs.safeCount === 0);
                        const isNeedRestock = bs.criticalCount > 0 && !isCritical;
                        
                        const statusText = isCritical ? 'Critical' : isNeedRestock ? 'Need Restock' : 'Healthy';
                        const statusBadgeBg = isCritical ? 'bg-red-50 text-red-700' : isNeedRestock ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700';
                        const leftIndicator = isCritical ? 'border-l-4 border-l-red-500' : isNeedRestock ? 'border-l-4 border-l-amber-500' : 'border-l-4 border-l-emerald-500';

                        return (
                          <div
                            key={b.id}
                            className={`w-full bg-white rounded-2xl p-3.5 shadow-xs space-y-2.5 transition hover:shadow-sm ${leftIndicator}`}
                          >
                            {/* Header: Branch Name & Status Badge */}
                            <div className="flex justify-between items-center gap-2">
                              <h3 className="text-sm font-black text-neutral-900 tracking-tight leading-none">
                                {b.name}
                              </h3>

                              <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase shrink-0 ${statusBadgeBg}`}>
                                {statusText}
                              </span>
                            </div>

                            {/* Metrics Row */}
                            <div className="flex items-center gap-3 text-xs bg-neutral-50/90 p-2.5 rounded-xl text-neutral-700 flex-wrap">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] text-neutral-400 font-bold uppercase">Healthy:</span>
                                <span className="font-extrabold font-mono text-emerald-700 text-xs">{bs.safeCount} SKU</span>
                              </div>

                              <span className="text-neutral-300">•</span>

                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] text-neutral-400 font-bold uppercase">Critical:</span>
                                <span className={`font-extrabold font-mono text-xs ${bs.criticalCount > 0 ? 'text-red-600 font-black' : 'text-neutral-700'}`}>{bs.criticalCount} SKU</span>
                              </div>

                              {bs.pendingCount > 0 && (
                                <>
                                  <span className="text-neutral-300">•</span>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[9px] text-neutral-400 font-bold uppercase">Pending:</span>
                                    <span className="font-extrabold font-mono text-purple-700 text-xs">{bs.pendingCount} Nota</span>
                                  </div>
                                </>
                              )}
                            </div>

                            {/* Primary Action Button */}
                            <button
                              type="button"
                              onClick={() => setSelectedBranchDetailModal(b)}
                              className="w-full py-2.5 bg-neutral-900 hover:bg-black text-white text-[11px] font-extrabold rounded-xl transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
                            >
                              <Eye className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                              <span>View Details</span>
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })()}

            {inventorySubTab === 'ledger' && (
              <div className="pt-2 animate-fadeIn pb-6">
                <InventoryLedgerTable />
              </div>
            )}

          </div>
        )}

        {/* ================= TAB 3: TRANSFER PROCESSES ================= */}
        {activeTab === 'transfer' && (() => {
          const todayDateStr = new Date().toISOString().slice(0, 10);
          
          // Header summary counts
          const pendingCount = transfers.filter(t => t.status === 'draft').length;
          const inTransitCount = transfers.filter(t => t.status === 'sent').length;
          const completedTodayCount = transfers.filter(t => 
            (t.status === 'completed' || t.status === 'received') && 
            t.timestamp && t.timestamp.startsWith(todayDateStr)
          ).length;

          // Group filteredTransfers by date
          const getGroupLabel = (timestampString: string) => {
            if (!timestampString) return 'Lainnya';
            const date = new Date(timestampString);
            const now = new Date();
            const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const startOfYesterday = new Date(startOfToday);
            startOfYesterday.setDate(startOfYesterday.getDate() - 1);

            const dateStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());

            if (dateStart.getTime() === startOfToday.getTime()) {
              return 'Hari Ini';
            } else if (dateStart.getTime() === startOfYesterday.getTime()) {
              return 'Kemarin';
            } else {
              return date.toLocaleDateString('id-ID', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                year: 'numeric'
              });
            }
          };

          const groupedTransfersMap = new Map<string, typeof filteredTransfers>();
          filteredTransfers.forEach(tr => {
            const label = getGroupLabel(tr.timestamp);
            if (!groupedTransfersMap.has(label)) {
              groupedTransfersMap.set(label, []);
            }
            groupedTransfersMap.get(label)!.push(tr);
          });

          const groupedTransfers = Array.from(groupedTransfersMap.entries()).map(([groupLabel, items]) => ({
            groupLabel,
            items
          }));

          return (
            <div className="space-y-3">
              
              {/* Header Title & Primary + New Transfer Action */}
              <div className="space-y-2">
                <div className="flex justify-between items-center pt-1">
                  <div>
                    <h1 className="text-lg font-extrabold text-neutral-900 tracking-tight">Transfer Stok</h1>
                    <p className="text-[11px] text-neutral-500 font-medium">Pengiriman & mutasi bahan baku</p>
                  </div>
                  <button
                    onClick={() => {
                      setTransferFrom('branch-3');
                      setTransferItems([]);
                      setTransferNotes('');
                      setEditingTransferId(null);
                      setShowTransferModal(true);
                    }}
                    className="px-3 py-2 bg-neutral-900 text-white text-xs font-bold rounded-xl hover:bg-black transition flex items-center gap-1.5 shadow-2xs shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ New Transfer</span>
                  </button>
                </div>

                {/* Summary Badges below title */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none text-[10px] font-bold">
                  <div className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 flex items-center gap-1.5 shrink-0 shadow-2xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                    <span>Pending: <strong>{pendingCount}</strong></span>
                  </div>
                  <div className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 flex items-center gap-1.5 shrink-0 shadow-2xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
                    <span>In Transit: <strong>{inTransitCount}</strong></span>
                  </div>
                  <div className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 flex items-center gap-1.5 shrink-0 shadow-2xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    <span>Completed Today: <strong>{completedTodayCount}</strong></span>
                  </div>
                </div>
              </div>

              {/* Sticky Search & Horizontally Scrollable Filters */}
              <div className="sticky top-[-16px] bg-[#F7F7F7] z-20 -mx-4 px-4 py-2 space-y-2">
                {/* Horizontally scrollable chip row */}
                <div className="flex gap-1.5 overflow-x-auto py-0.5 scrollbar-none">
                  {[
                    { value: 'today', label: 'Today' },
                    { value: 'yesterday', label: 'Yesterday' },
                    { value: 'week', label: 'This Week' },
                    { value: 'all', label: 'All' },
                    { value: 'custom', label: 'Custom' },
                  ].map((chip) => (
                    <button
                      key={chip.value}
                      onClick={() => setDateFilter(chip.value as any)}
                      className={`px-3 py-1.5 text-[11px] font-bold rounded-full transition-all shrink-0 ${
                        dateFilter === chip.value
                          ? 'bg-neutral-900 text-white shadow-2xs'
                          : 'bg-white text-neutral-600 hover:bg-neutral-100'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                {/* Compact Search Bar & Filter Toggle Button */}
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      placeholder="Cari ID transfer atau cabang..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-white border-0 shadow-2xs rounded-xl pl-8 pr-7 py-2 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-black placeholder-neutral-400"
                    />
                    <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-2.5" />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2 top-2 text-xs font-bold text-neutral-400 hover:text-black"
                      >
                        ×
                      </button>
                    )}
                  </div>

                  <button
                    onClick={() => setShowAdvancedFilter(!showAdvancedFilter)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition shrink-0 ${
                      showAdvancedFilter || branchFilter !== 'all' || statusFilter !== 'all'
                        ? 'bg-neutral-900 text-white'
                        : 'bg-white text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Filter</span>
                    {(branchFilter !== 'all' || statusFilter !== 'all') && (
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                    )}
                  </button>
                </div>

                {/* Advanced Collapsible Filter Options */}
                {showAdvancedFilter && (
                  <div className="p-3 bg-white rounded-2xl shadow-2xs space-y-2 text-xs animate-fadeIn">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[9px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Destinasi Cabang</label>
                        <select
                          value={branchFilter}
                          onChange={(e) => setBranchFilter(e.target.value)}
                          className="w-full bg-neutral-50 border-0 rounded-xl px-2.5 py-1.5 text-xs font-semibold focus:outline-none text-neutral-800"
                        >
                          <option value="all">Semua Cabang</option>
                          {branches.map(b => (
                            <option key={b.id} value={b.id}>{b.name}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[9px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Status Transfer</label>
                        <select
                          value={statusFilter}
                          onChange={(e) => setStatusFilter(e.target.value)}
                          className="w-full bg-neutral-50 border-0 rounded-xl px-2.5 py-1.5 text-xs font-semibold focus:outline-none text-neutral-800"
                        >
                          <option value="all">Semua Status</option>
                          <option value="draft">Draft</option>
                          <option value="sent">In Transit</option>
                          <option value="completed">Completed</option>
                        </select>
                      </div>
                    </div>

                    {dateFilter === 'custom' && (
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-neutral-100">
                        <div>
                          <label className="block text-[8px] font-bold text-neutral-400 uppercase mb-0.5">Mulai</label>
                          <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="w-full bg-neutral-50 rounded-lg px-2 py-1 text-[11px] font-medium"
                          />
                        </div>
                        <div>
                          <label className="block text-[8px] font-bold text-neutral-400 uppercase mb-0.5">Sampai</label>
                          <input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="w-full bg-neutral-50 rounded-lg px-2 py-1 text-[11px] font-medium"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Main List Grouped by Date */}
              {filteredTransfers.length === 0 ? (
                /* Quick Empty States */
                dateFilter === 'today' && searchQuery === '' && branchFilter === 'all' && statusFilter === 'all' ? (
                  <div className="bg-white rounded-2xl p-6 text-center shadow-2xs flex flex-col items-center justify-center my-2">
                    <div className="w-12 h-12 bg-neutral-50 rounded-full flex items-center justify-center mb-2 text-neutral-400">
                      <Calendar className="w-6 h-6" />
                    </div>
                    <h3 className="text-xs font-bold text-neutral-900">No transfers today</h3>
                    <p className="text-[11px] text-neutral-400 mt-0.5 max-w-[220px]">Belum ada jadwal mutasi bahan baku hari ini.</p>
                    <button
                      onClick={() => {
                        setTransferFrom('branch-3');
                        setTransferItems([]);
                        setTransferNotes('');
                        setEditingTransferId(null);
                        setShowTransferModal(true);
                      }}
                      className="mt-3 px-3.5 py-1.5 bg-neutral-900 text-white text-xs font-bold rounded-xl hover:bg-black transition"
                    >
                      + Buat Transfer Baru
                    </button>
                  </div>
                ) : (statusFilter === 'draft' || statusFilter === 'sent') && filteredTransfers.length === 0 ? (
                  <div className="bg-white rounded-2xl p-6 text-center shadow-2xs flex flex-col items-center justify-center my-2">
                    <div className="w-12 h-12 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mb-2">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <h3 className="text-xs font-bold text-neutral-900">No pending transfers</h3>
                    <p className="text-[11px] text-neutral-400 mt-0.5 max-w-[220px]">Semua proses transfer stok sudah selesai diproses.</p>
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl p-6 text-center shadow-2xs flex flex-col items-center justify-center my-2">
                    <div className="w-12 h-12 bg-neutral-50 text-neutral-400 rounded-full flex items-center justify-center mb-2">
                      <Search className="w-6 h-6" />
                    </div>
                    <h3 className="text-xs font-bold text-neutral-900">No search results</h3>
                    <p className="text-[11px] text-neutral-400 mt-0.5 max-w-[220px]">Tidak ditemukan data transfer sesuai kata kunci atau filter.</p>
                  </div>
                )
              ) : (
                <div className="space-y-3.5 pt-1">
                  {groupedTransfers.map(group => (
                    <div key={group.groupLabel} className="space-y-2">
                      <div className="flex items-center gap-2 px-1">
                        <span className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-widest">{group.groupLabel}</span>
                        <div className="h-px bg-neutral-200 flex-1"></div>
                        <span className="text-[9px] font-bold text-neutral-400">{group.items.length} task</span>
                      </div>

                      <div className="space-y-2.5">
                        {group.items.map(tr => {
                          const fromBranch = branches.find(b => b.id === tr.fromBranchId)?.name || 'Gudang Pusat';
                          const toBranch = branches.find(b => b.id === tr.toBranchId)?.name || 'Cabang Tujuan';
                          const totalUnits = tr.items.reduce((acc: number, item: any) => acc + item.qty, 0);
                          const timeFormatted = tr.timestamp ? new Date(tr.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '--:--';

                          return (
                            <div
                              key={tr.id}
                              className="bg-white rounded-2xl p-3.5 shadow-2xs hover:shadow-xs transition space-y-2"
                            >
                              {/* Top Row: Transfer ID, Time & Status badge */}
                              <div className="flex justify-between items-center">
                                <div className="flex items-center gap-2">
                                  <span className="font-extrabold text-neutral-900 text-xs tracking-tight">{tr.transferNo}</span>
                                  <span className="text-[10px] text-neutral-400 font-medium">{timeFormatted}</span>
                                </div>
                                
                                <div className="flex items-center gap-1.5">
                                  {tr.status === 'completed' && (
                                    <span className="px-2 py-0.5 text-[9px] font-bold uppercase rounded-full bg-emerald-50 text-emerald-700">
                                      Completed
                                    </span>
                                  )}
                                  {tr.status === 'sent' && (
                                    <span className="px-2 py-0.5 text-[9px] font-bold uppercase rounded-full bg-blue-50 text-blue-700 flex items-center gap-1">
                                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
                                      In Transit
                                    </span>
                                  )}
                                  {tr.status === 'draft' && (
                                    <span className="px-2 py-0.5 text-[9px] font-bold uppercase rounded-full bg-neutral-100 text-neutral-600">
                                      Draft
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Route: From Warehouse -> Destination Branch */}
                              <div className="flex items-center gap-2 text-xs bg-neutral-50 p-2.5 rounded-xl text-neutral-700">
                                <div className="flex-1 truncate">
                                  <span className="text-[8px] font-bold text-neutral-400 block uppercase tracking-wider">From</span>
                                  <span className="font-bold text-neutral-800 text-[11px] truncate block">{fromBranch}</span>
                                </div>
                                <ArrowRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                                <div className="flex-1 truncate">
                                  <span className="text-[8px] font-bold text-neutral-400 block uppercase tracking-wider">To</span>
                                  <span className="font-bold text-neutral-800 text-[11px] truncate block">{toBranch}</span>
                                </div>
                              </div>

                              {/* Total Items metric */}
                              <div className="flex justify-between items-center text-[11px]">
                                <span className="text-neutral-500 font-medium">Total Items:</span>
                                <span className="font-bold text-neutral-900 bg-neutral-100 px-2 py-0.5 rounded-md text-[10px]">
                                  {totalUnits} unit ({tr.items.length} jenis)
                                </span>
                              </div>

                              {/* One Primary Action Button */}
                              <div className="pt-2 border-t border-neutral-100 flex items-center gap-2">
                                {tr.status === 'sent' && (
                                  <button
                                    onClick={() => updateTransferStatus(tr.id, 'completed')}
                                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-2xs flex items-center justify-center gap-1.5"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Confirm Receipt</span>
                                  </button>
                                )}
                                {tr.status === 'completed' && (
                                  <button
                                    onClick={() => setSelectedDetailedTransfer(tr)}
                                    className="w-full py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>View Detail</span>
                                  </button>
                                )}
                                {tr.status === 'draft' && (
                                  <div className="flex gap-2 w-full">
                                    <button
                                      onClick={() => handleEditDraft(tr)}
                                      className="flex-1 py-2 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
                                    >
                                      <Edit className="w-3.5 h-3.5" />
                                      <span>Continue Draft</span>
                                    </button>
                                    <button
                                      onClick={() => handleDeleteTransfer(tr.id, tr.transferNo)}
                                      className="px-2.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl transition"
                                      title="Delete Draft"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>

                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

            </div>
          );
        })()}

        {/* ================= TAB 4: ACCOUNT / PROFILE ================= */}
        {activeTab === 'account' && (() => {
          const todayDateStr = new Date().toISOString().slice(0, 10);
          
          // Calculate attendance info
          const todayAttendanceLogs = attendance.filter(a => a.userId === currentUser.id && a.timestamp.startsWith(todayDateStr));
          const clockInLog = todayAttendanceLogs.find(a => a.type === 'clock_in');
          const clockOutLog = todayAttendanceLogs.find(a => a.type === 'clock_out');

          let attendanceStatusText = 'Belum Absen Masuk';
          let attendanceStatusColor = 'text-red-500';
          if (clockInLog) {
            attendanceStatusText = `Masuk (${new Date(clockInLog.timestamp).toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'})} WITA)`;
            attendanceStatusColor = 'text-green-600';
            if (clockOutLog) {
              attendanceStatusText = `Selesai (${new Date(clockOutLog.timestamp).toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'})} WITA)`;
              attendanceStatusColor = 'text-neutral-500';
            }
          }

          // User's full attendance
          const userAttendance = attendance.filter(a => a.userId === currentUser.id);
          const sortedUserAttendance = [...userAttendance].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

          // Calculate unique days with at least one clock_in
          const uniqueWorkingDays = new Set(
            sortedUserAttendance
              .filter(a => a.type === 'clock_in')
              .map(a => a.timestamp.slice(0, 10))
          );
          const totalWorkingDays = uniqueWorkingDays.size;

          // Calculate working hours
          let totalWorkingHours = 0;
          for (let i = 0; i < sortedUserAttendance.length; i++) {
            const log = sortedUserAttendance[i];
            if (log.type === 'clock_out') {
              let prevClockIn = null;
              for (let j = i - 1; j >= 0; j--) {
                if (sortedUserAttendance[j].type === 'clock_in') {
                  prevClockIn = sortedUserAttendance[j];
                  break;
                }
              }
              if (prevClockIn) {
                const durationMs = new Date(log.timestamp).getTime() - new Date(prevClockIn.timestamp).getTime();
                const durationHours = durationMs / (1000 * 60 * 60);
                if (durationHours > 0 && durationHours < 24) {
                  totalWorkingHours += durationHours;
                }
              }
            }
          }

          // Generate Sessions
          const userSessions: {
            date: string;
            clockIn: any;
            clockOut?: any;
            associatedShift?: any;
            workingHours?: number;
          }[] = [];

          const userInLogs = userAttendance.filter(a => a.type === 'clock_in');
          const userOutLogs = userAttendance.filter(a => a.type === 'clock_out');

          userInLogs.forEach(inLog => {
            const nextClockIn = userInLogs
              .filter(a => new Date(a.timestamp).getTime() > new Date(inLog.timestamp).getTime())
              .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())[0];

            let matchingOut = userOutLogs
              .filter(a => new Date(a.timestamp).getTime() > new Date(inLog.timestamp).getTime())
              .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())[0];

            if (nextClockIn && matchingOut) {
              if (new Date(matchingOut.timestamp).getTime() > new Date(nextClockIn.timestamp).getTime()) {
                matchingOut = undefined;
              }
            }

            const associatedShift = shifts.find(s => 
              s.userId === currentUser.id && 
              Math.abs(new Date(s.startTime).getTime() - new Date(inLog.timestamp).getTime()) < 5000
            );

            let sessionHours: number | undefined;
            if (matchingOut) {
              const diffMs = new Date(matchingOut.timestamp).getTime() - new Date(inLog.timestamp).getTime();
              sessionHours = diffMs / (1000 * 60 * 60);
            }

            userSessions.push({
              date: inLog.timestamp.slice(0, 10),
              clockIn: inLog,
              clockOut: matchingOut,
              associatedShift,
              workingHours: sessionHours
            });
          });

          userSessions.sort((a, b) => new Date(b.clockIn.timestamp).getTime() - new Date(a.clockIn.timestamp).getTime());

          const userBrand = brands.find(b => b.id === currentUser.brandId) || brands[0];
          const userBranch = branches.find(b => b.id === myBranchId) || branches[0];

          const assignedBrandName = userBrand?.name || 'Belum Ditugaskan';
          const assignedBranchName = userBranch?.name || 'Belum Ditugaskan';

          const activeShift = shifts.find(s => s.id === currentUser.currentShiftId && s.status === 'open');

          if (showCheckoutScreen && activeShift) {
            // Render checkout flow page!
            const startMs = new Date(activeShift.startTime).getTime();
            const nowMs = new Date().getTime();
            const diffMs = Math.max(0, nowMs - startMs);
            const hoursDecimal = (diffMs / (1000 * 60 * 60)).toFixed(2);
            const minutesDecimal = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
            const hoursPart = Math.floor(diffMs / (1000 * 60 * 60));
            const formattedWorkingHours = `${hoursPart} Jam ${minutesDecimal} Menit (${hoursDecimal} jam)`;

            return (
              <div className="space-y-4 pb-24 animate-fadeIn" id="warehouse-checkout-screen">
                {/* Header with Back Button */}
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setShowCheckoutScreen(false)}
                    className="p-2 bg-white rounded-xl border border-gray-100 hover:bg-neutral-50 transition shadow-xs text-neutral-800"
                    id="back-to-account-checkout-btn"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div>
                    <h1 className="text-base font-bold text-black tracking-tight">Absensi Keluar Shift</h1>
                    <p className="text-[9px] text-gray-500 font-semibold uppercase tracking-wider">Ambil Foto Selfie & Selesaikan Kerja</p>
                  </div>
                </div>

                {/* Camera Selfie Verification */}
                <div className="bg-white rounded-[24px] p-4 border border-gray-100 shadow-sm flex flex-col items-center">
                  <span className="text-xs font-bold text-gray-400 mb-3 uppercase tracking-wider">Ambil Foto Selfie Keluar</span>
                  
                  <div className="relative w-64 h-64 rounded-full overflow-hidden bg-neutral-900 border-4 border-white shadow-md flex items-center justify-center">
                    {checkoutPhoto ? (
                       <img 
                        src={checkoutPhoto} 
                        alt="Selfie Absensi Keluar" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : checkoutCameraPermission === 'granted' ? (
                      <video 
                        ref={videoRefCheckout} 
                        autoPlay 
                        playsInline 
                        muted 
                        className="w-full h-full object-cover scale-x-[-1]"
                      />
                    ) : checkoutCameraPermission === 'denied' || checkoutCameraPermission === 'unavailable' ? (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-red-50 p-6 text-center space-y-2">
                        <AlertCircle className="w-8 h-8 text-red-500 animate-bounce" />
                        <span className="text-xs font-bold text-red-600 uppercase">Akses Kamera Diblokir</span>
                        <p className="text-[10px] text-red-500 leading-normal">
                          Izin kamera ditolak. Berikan izin akses kamera pada peramban/perangkat Anda untuk melanjutkan presensi.
                        </p>
                      </div>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-neutral-950 p-4 text-center space-y-3">
                        <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                        <span className="text-[10px] text-white/50 font-bold uppercase tracking-wider">Mengaktifkan Kamera...</span>
                      </div>
                    )}

                    {/* Frame corners */}
                    <div className="absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 border-white/60"></div>
                    <div className="absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 border-white/60"></div>
                    <div className="absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 border-white/60"></div>
                    <div className="absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 border-white/60"></div>
                  </div>

                  <div className="mt-4 w-full flex justify-center gap-3">
                    {checkoutPhoto ? (
                      <button
                        onClick={() => setCheckoutPhoto(null)}
                        className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold rounded-xl transition"
                      >
                        Ulangi Foto
                      </button>
                    ) : checkoutCameraPermission === 'granted' ? (
                      <button
                        onClick={captureCheckoutPhoto}
                        className="px-6 py-3 bg-black hover:bg-neutral-900 active:scale-95 text-white text-xs font-semibold rounded-xl transition flex items-center gap-2 shadow-sm animate-pulse"
                      >
                        <Camera className="w-4 h-4" />
                        Ambil Foto Keluar
                      </button>
                    ) : (
                      <button
                        onClick={startCheckoutCamera}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition shadow-xs flex items-center gap-1.5"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        Minta Izin Kamera
                      </button>
                    )}
                  </div>
                  <canvas ref={canvasRefCheckout} className="hidden" />
                </div>

                {/* GPS Location Info */}
                <div className="bg-white rounded-[24px] p-4 border border-gray-100 shadow-sm">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 bg-neutral-50 rounded-xl text-black border border-gray-100">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Lokasi Presisi GPS</span>
                      {isLocatingCheckout ? (
                        <div className="flex items-center gap-2 mt-1">
                          <div className="w-3.5 h-3.5 border-2 border-black/20 border-t-black rounded-full animate-spin"></div>
                          <span className="text-xs text-gray-500 font-medium animate-pulse">Menghubungi satelit GPS...</span>
                        </div>
                      ) : checkoutGpsPermission === 'granted' && locationSuccessCheckout ? (
                        <div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs font-bold text-black font-mono">
                              {gpsCoordsCheckout.lat.toFixed(6)}, {gpsCoordsCheckout.lng.toFixed(6)}
                            </span>
                            {gpsAccuracyCheckout !== null && (
                              <span className="text-[9px] bg-neutral-100 border border-neutral-200 text-neutral-600 px-1.5 py-0.5 rounded-full font-bold">
                                ±{gpsAccuracyCheckout.toFixed(1)}m
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-gray-500 mt-1 leading-relaxed bg-neutral-50 p-2.5 rounded-xl border border-neutral-100">{gpsCoordsCheckout.address}</p>
                        </div>
                      ) : checkoutGpsPermission === 'denied' || checkoutGpsPermission === 'unavailable' ? (
                        <div className="mt-1">
                          <span className="text-xs text-red-500 font-bold block">GPS Terkunci / Tidak Diizinkan</span>
                          <p className="text-[10px] text-red-400 leading-normal mt-0.5">
                            Akses koordinat GPS diblokir. Berikan izin lokasi pada peramban Anda untuk mencocokkan kehadiran gudang.
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-neutral-400 font-medium block mt-1 animate-pulse">Menunggu inisialisasi satelit...</span>
                      )}
                    </div>
                    {!isLocatingCheckout && (
                      <button
                        onClick={getCheckoutLocation}
                        className="text-[10px] font-extrabold text-black bg-neutral-100 hover:bg-neutral-200 px-2.5 py-2 rounded-xl border border-neutral-200 transition shrink-0"
                      >
                        {checkoutGpsPermission === 'granted' ? 'Kalibrasi Ulang' : 'Aktifkan GPS'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Shift Info Summary */}
                <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm space-y-3">
                  <span className="text-xs font-bold text-black block uppercase tracking-wider">Metrik Shift Kerja</span>
                  <div className="divide-y divide-gray-50 text-xs">
                    <div className="flex justify-between py-2">
                      <span className="text-gray-400">Waktu Masuk:</span>
                      <span className="font-semibold text-black">
                        {new Date(activeShift.startTime).toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'})} WITA
                      </span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-gray-400">Waktu Keluar:</span>
                      <span className="font-semibold text-black">
                        {new Date().toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'})} WITA
                      </span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-gray-400">Total Durasi Kerja:</span>
                      <span className="font-bold text-green-700">{formattedWorkingHours}</span>
                    </div>
                  </div>
                </div>

                {/* Optional End-of-shift notes */}
                <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm space-y-2.5">
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Catatan Akhir Shift (Opsional)</label>
                  <textarea 
                    value={checkoutNotes}
                    onChange={e => setCheckoutNotes(e.target.value)}
                    placeholder="Tuliskan catatan operasional, serah terima, atau kendala hari ini..."
                    className="w-full p-4 bg-[#F7F7F7] border-0 rounded-2xl text-xs font-semibold text-black focus:ring-2 focus:ring-black min-h-[80px]"
                  />
                </div>

                {checkoutError && (
                  <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600 font-semibold flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                      <span>{checkoutError}</span>
                    </div>
                    {(checkoutCameraPermission === 'denied' || checkoutCameraPermission === 'unavailable' || checkoutGpsPermission === 'denied' || checkoutGpsPermission === 'unavailable') && (
                      <button
                        type="button"
                        onClick={handleUseSimulationCheckout}
                        className="mt-1 w-full py-2 bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold rounded-lg transition"
                      >
                        Gunakan Mode Simulasi (Bypass Izin untuk Demo/Testing)
                      </button>
                    )}
                  </div>
                )}

                {/* Complete Button */}
                <div className="pt-2">
                  <button
                    onClick={handleCheckoutSubmit}
                    disabled={isCheckoutLoading || checkoutCameraPermission !== 'granted' || !checkoutPhoto || checkoutGpsPermission !== 'granted' || !locationSuccessCheckout}
                    className="w-full py-4 bg-green-600 hover:bg-green-700 active:scale-[0.98] text-white font-bold rounded-2xl text-sm transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100"
                  >
                    {isCheckoutLoading ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <CheckCircle2 className="w-5 h-5" />
                        <span>Kirim Absensi & Selesaikan Shift</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          }

          if (showAttendanceHistory) {
            // Render the dedicated Attendance History page!
            const filteredSessions = userSessions.filter(s => {
              if (attendanceFilterDate) {
                return s.date === attendanceFilterDate;
              }
              return true;
            });

            return (
              <div className="space-y-4 pb-24 animate-fadeIn">
                {/* Header with Back Button */}
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setShowAttendanceHistory(false)}
                    className="p-2 bg-white rounded-xl border border-gray-100 hover:bg-neutral-50 transition shadow-xs text-neutral-800"
                    id="back-to-account-btn"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div>
                    <h1 className="text-base font-bold text-black tracking-tight">Riwayat Absensi Lengkap</h1>
                    <p className="text-[9px] text-gray-500 font-semibold uppercase tracking-wider">Laporan Detail Kehadiran Kerja</p>
                  </div>
                </div>

                {/* Filters */}
                <div className="bg-white rounded-[24px] p-4 border border-gray-100 shadow-sm space-y-2" id="attendance-filter-card">
                  <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block">Saring Berdasarkan Tanggal</span>
                  <div className="flex gap-2 items-center bg-neutral-50 p-2.5 rounded-xl border border-gray-100">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <input 
                      type="date"
                      value={attendanceFilterDate}
                      onChange={e => setAttendanceFilterDate(e.target.value)}
                      className="flex-1 bg-transparent border-0 text-xs font-bold focus:outline-none focus:ring-0 text-neutral-800"
                      id="attendance-date-input"
                    />
                    {attendanceFilterDate && (
                      <button 
                        onClick={() => setAttendanceFilterDate('')}
                        className="text-[9px] text-gray-400 hover:text-black font-extrabold uppercase px-1"
                        id="reset-filter-btn"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                {/* Sessions list */}
                {filteredSessions.length === 0 ? (
                  <div className="bg-white rounded-[24px] p-8 text-center border border-gray-100 shadow-sm flex flex-col items-center justify-center" id="empty-attendance-history">
                    <div className="w-12 h-12 bg-neutral-50 rounded-2xl flex items-center justify-center mb-3">
                      <Calendar className="w-6 h-6 text-gray-300" />
                    </div>
                    <h3 className="text-xs font-semibold text-black">Tidak Ada Riwayat</h3>
                    <p className="text-[10px] text-gray-400 mt-1 max-w-[200px]">Tidak ditemukan catatan absensi pada kriteria filter saat ini.</p>
                  </div>
                ) : (
                  <div className="space-y-4" id="attendance-history-list">
                    {filteredSessions.map((session, index) => {
                      const sessionDateFormatted = new Date(session.clockIn.timestamp).toLocaleDateString('id-ID', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric'
                      });

                      const inTime = new Date(session.clockIn.timestamp).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit'
                      });

                      const outTime = session.clockOut 
                        ? new Date(session.clockOut.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
                        : null;

                      const ot = session.workingHours && session.workingHours > 8 
                        ? (session.workingHours - 8).toFixed(1) 
                        : null;

                      return (
                        <div key={session.clockIn.id || index} className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm space-y-4" id={`attendance-session-${index}`}>
                          {/* Session Header */}
                          <div className="flex justify-between items-start pb-3 border-b border-gray-50">
                            <div>
                              <span className="text-[9px] text-neutral-400 font-bold block uppercase tracking-wider">TANGGAL PRESENSI</span>
                              <span className="text-xs font-bold text-neutral-800 mt-0.5 block">{sessionDateFormatted}</span>
                            </div>
                            <span className={`px-2 py-0.5 rounded-full text-[8px] font-bold uppercase ${
                              session.clockOut 
                                ? 'bg-neutral-100 text-neutral-500 border border-neutral-200' 
                                : 'bg-green-50 text-green-700 border border-green-100'
                            }`}>
                              {session.clockOut ? 'Selesai' : 'Aktif'}
                            </span>
                          </div>

                          {/* Check-In Row */}
                          <div className="space-y-2">
                            <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block">1. Absen Masuk (Clock In)</span>
                            <div className="flex gap-3 items-start bg-neutral-50 p-3 rounded-2xl">
                              {session.clockIn.photo ? (
                                <img 
                                  src={session.clockIn.photo} 
                                  alt="Selfie Masuk" 
                                  className="w-16 h-16 rounded-xl object-cover border border-gray-200 shrink-0 shadow-xs"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div className="w-16 h-16 bg-gray-100 rounded-xl flex items-center justify-center text-gray-300 shrink-0">
                                  <User className="w-6 h-6" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[9px] bg-green-50 text-green-700 font-bold px-1.5 py-0.5 rounded">MASUK</span>
                                  <span className="text-xs font-bold text-neutral-800">{inTime} WITA</span>
                                </div>
                                <p className="text-[10px] text-gray-500 leading-normal">
                                  <span className="font-bold">📍 Lokasi:</span> {session.clockIn.address || `${session.clockIn.latitude?.toFixed(4)}, ${session.clockIn.longitude?.toFixed(4)}`}
                                </p>
                                <p className="text-[9px] text-gray-400 font-mono font-semibold">
                                  📱 {session.clockIn.device || 'Kamera HP'}
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Check-Out Row */}
                          <div className="space-y-2">
                            <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block">2. Absen Keluar (Clock Out)</span>
                            {session.clockOut ? (
                              <div className="flex gap-3 items-start bg-neutral-50 p-3 rounded-2xl">
                                {session.clockOut.photo ? (
                                  <img 
                                    src={session.clockOut.photo} 
                                    alt="Selfie Keluar" 
                                    className="w-16 h-16 rounded-xl object-cover border border-gray-200 shrink-0 shadow-xs"
                                    referrerPolicy="no-referrer"
                                  />
                                ) : (
                                  <div className="w-16 h-16 bg-gray-100 rounded-xl flex items-center justify-center text-gray-300 shrink-0">
                                    <User className="w-6 h-6" />
                                  </div>
                                )}
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[9px] bg-neutral-200 text-neutral-700 font-bold px-1.5 py-0.5 rounded">KELUAR</span>
                                    <span className="text-xs font-bold text-neutral-800">{outTime} WITA</span>
                                  </div>
                                  <p className="text-[10px] text-gray-500 leading-normal">
                                    <span className="font-bold">📍 Lokasi:</span> {session.clockOut.address || `${session.clockOut.latitude?.toFixed(4)}, ${session.clockOut.longitude?.toFixed(4)}`}
                                  </p>
                                  <p className="text-[9px] text-gray-400 font-mono font-semibold">
                                    📱 {session.clockOut.device || 'Kamera HP (Shift Close)'}
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <div className="bg-amber-50/50 border border-amber-100 text-amber-800 rounded-2xl p-4 text-center text-[10px] font-semibold">
                                Belum melakukan absen keluar untuk sesi hari ini. Sesi masih aktif berjalan.
                              </div>
                            )}
                          </div>

                          {/* Session Metrics */}
                          {session.workingHours !== undefined && (
                            <div className="grid grid-cols-2 gap-2 text-xs bg-neutral-50 p-3 rounded-2xl border border-neutral-100/40">
                              <div>
                                <span className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider block">Total Jam Kerja</span>
                                <span className="font-bold text-black mt-0.5 block">{session.workingHours.toFixed(1)} Jam</span>
                              </div>
                              <div>
                                <span className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider block">Lembur (Overtime)</span>
                                <span className={`font-bold mt-0.5 block ${ot ? 'text-amber-700' : 'text-neutral-500'}`}>
                                  {ot ? `+${ot} Jam` : '0 Jam'}
                                </span>
                              </div>
                            </div>
                          )}

                          <button
                            onClick={() => setSelectedSessionDetails(session)}
                            className="w-full mt-3 py-2.5 bg-neutral-900 hover:bg-neutral-800 active:scale-[0.99] text-white text-[11px] font-bold rounded-xl transition flex items-center justify-center gap-1.5 shadow-xs"
                            id={`view-detail-session-${index}`}
                          >
                            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                            <span>Lihat Rincian Sesi Lengkap</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          // Render active shift duration if activeShift is open
          let workingDurationStr = '-';
          if (activeShift) {
            const startMs = new Date(activeShift.startTime).getTime();
            const nowMs = new Date().getTime();
            const diffMs = Math.max(0, nowMs - startMs);
            const hours = Math.floor(diffMs / (1000 * 60 * 60));
            const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
            workingDurationStr = `${hours} Jam ${minutes} Menit`;
          }

          return (
            <div className="space-y-4" id="warehouse-account-tab">
              {/* Staff Card */}
              <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm text-center space-y-3" id="warehouse-staff-profile-card">
                <div className="relative w-16 h-16 rounded-full overflow-hidden border-2 border-white shadow-md mx-auto">
                  <img src={currentUser.avatar} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-black">{currentUser.name}</h2>
                  <span className="text-[9px] bg-neutral-900 text-white font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full mt-1.5 inline-block">
                    {(currentUser.role || 'warehouse').toUpperCase()}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-gray-100 text-left text-xs">
                  <div>
                    <span className="text-gray-400 block text-[9px] font-bold uppercase">Brand</span>
                    <span className="font-semibold mt-0.5 text-black block truncate">{assignedBrandName}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[9px] font-bold uppercase">Gudang / Cabang</span>
                    <span className="font-semibold mt-0.5 text-black block truncate">{assignedBranchName}</span>
                  </div>
                </div>
              </div>

              {/* Work Attendance Summary Section */}
              <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm space-y-4" id="warehouse-attendance-summary-card">
                <h3 className="text-xs font-bold text-black uppercase tracking-wider flex items-center gap-2">
                  <span className="w-1.5 h-3 bg-neutral-900 rounded-full"></span>
                  Ringkasan Kehadiran Kerja
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-neutral-50 p-3.5 rounded-2xl border border-gray-50">
                    <span className="text-[9px] text-gray-400 font-bold block uppercase tracking-wider">Total Hari Kerja</span>
                    <span className="text-sm font-black text-black mt-1 block">{totalWorkingDays} Hari</span>
                  </div>
                  <div className="bg-neutral-50 p-3.5 rounded-2xl border border-gray-50">
                    <span className="text-[9px] text-gray-400 font-bold block uppercase tracking-wider">Total Jam Kerja</span>
                    <span className="text-sm font-black text-black mt-1 block">{totalWorkingHours.toFixed(1)} Jam</span>
                  </div>
                </div>

                <div className="space-y-3 pt-1">
                  <div className="flex justify-between items-center text-xs pb-3 border-b border-gray-50">
                    <span className="text-gray-400 font-medium">Status Kehadiran Hari Ini:</span>
                    <span className={`font-bold ${attendanceStatusColor}`}>{attendanceStatusText}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-gray-400 font-medium">Status Shift Aktif:</span>
                    <span className={`font-bold ${activeShift ? 'text-green-600' : 'text-neutral-500'}`}>
                      {activeShift ? 'Aktif Berjalan' : 'Tidak Ada Shift Aktif'}
                    </span>
                  </div>
                </div>

                {/* View Attendance History Button */}
                <button
                  onClick={() => setShowAttendanceHistory(true)}
                  className="w-full mt-2 py-3 bg-neutral-50 hover:bg-neutral-100 border border-gray-200 text-neutral-800 text-xs font-bold rounded-xl transition flex items-center justify-center gap-2"
                  id="view-attendance-history-btn"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Lihat Riwayat Presensi Lengkap</span>
                  <ChevronRight className="w-3.5 h-3.5 text-gray-400 ml-0.5" />
                </button>
              </div>

              {/* Current Active Shift Information */}
              {activeShift && (
                <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm space-y-4" id="warehouse-current-shift-card">
                  <h3 className="text-xs font-bold text-black uppercase tracking-wider flex items-center gap-2">
                    <span className="w-1.5 h-3 bg-green-500 rounded-full"></span>
                    Shift Aktif Berjalan
                  </h3>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between py-1 border-b border-gray-50">
                      <span className="text-gray-400">Shift ID:</span>
                      <span className="font-bold text-black font-mono text-[10px]">{activeShift.id}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-gray-50">
                      <span className="text-gray-400">Waktu Absen Masuk:</span>
                      <span className="font-semibold text-black">
                        {new Date(activeShift.startTime).toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'})} WITA
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-gray-50">
                      <span className="text-gray-400">Gudang Bertugas:</span>
                      <span className="font-bold text-black">
                        {assignedBranchName}
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-gray-400">Durasi Kerja Saat Ini:</span>
                      <span className="font-bold text-green-700">
                        {workingDurationStr}
                      </span>
                    </div>

                    <button
                      onClick={() => {
                        setCheckoutPhoto(null);
                        setCheckoutNotes('');
                        setShowCheckoutScreen(true);
                      }}
                      className="w-full mt-3 py-3 bg-red-600 hover:bg-red-700 active:scale-[0.98] text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 shadow-xs"
                      id="warehouse-checkout-trigger-btn"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Akhiri Shift / Absen Keluar</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Sign Out Card */}
              <div className="bg-white rounded-[24px] p-4 border border-gray-100 shadow-sm" id="warehouse-logout-card">
                <button
                  onClick={logout}
                  className="w-full py-4 text-center bg-red-50 hover:bg-red-100 text-red-600 font-semibold rounded-2xl text-xs transition border border-red-100 flex items-center justify-center gap-2"
                  id="warehouse-logout-btn"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar Aplikasi</span>
                </button>
              </div>
            </div>
          );
        })()}

      </div>

      {/* Fixed Mobile Bottom Navigation Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-neutral-100 px-3 py-2 flex justify-around items-center max-w-md mx-auto shadow-lg">
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl transition cursor-pointer ${
            activeTab === 'home' ? 'text-black font-extrabold' : 'text-neutral-400 font-semibold hover:text-neutral-600'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[9.5px]">Home</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('inventory')}
          className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl transition cursor-pointer ${
            activeTab === 'inventory' ? 'text-black font-extrabold' : 'text-neutral-400 font-semibold hover:text-neutral-600'
          }`}
        >
          <Package className="w-5 h-5" />
          <span className="text-[9.5px]">Master Stok</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('transfer')}
          className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl transition cursor-pointer relative ${
            activeTab === 'transfer' ? 'text-black font-extrabold' : 'text-neutral-400 font-semibold hover:text-neutral-600'
          }`}
        >
          <ArrowRightLeft className="w-5 h-5" />
          <span className="text-[9.5px]">Transfer</span>
          {pendingTransfersCount > 0 && (
            <span className="absolute top-0 right-2 w-2 h-2 rounded-full bg-red-500 animate-ping" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('account')}
          className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl transition cursor-pointer ${
            activeTab === 'account' ? 'text-black font-extrabold' : 'text-neutral-400 font-semibold hover:text-neutral-600'
          }`}
        >
          <User className="w-5 h-5" />
          <span className="text-[9.5px]">Shift Akun</span>
        </button>
      </div>

      {/* ================= MODAL: MANUAL ADJUSTMENT ================= */}
      {showAdjustmentModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center p-4">
          <div className="bg-white rounded-[24px] w-full max-w-[400px] p-5 space-y-4 shadow-xl">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-black flex items-center gap-1">
                Penyesuaian Bahan ({adjustmentType})
              </h3>
              <button onClick={() => setShowAdjustmentModal(false)} className="text-xs text-gray-400 font-semibold">
                Batal
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5">Bahan Baku</label>
                <select
                  value={selectedIngredientId}
                  onChange={e => {
                    setSelectedIngredientId(e.target.value);
                    if (adjustmentType === 'OPNAME' && e.target.value) {
                      const ing = ingredients.find(i => i.id === e.target.value);
                      setAdjustmentQty(ing?.stocks[myBranchId] || 0);
                    }
                  }}
                  className="w-full p-3 bg-neutral-50 border border-gray-100 rounded-xl text-xs font-semibold text-black focus:outline-none"
                >
                  <option value="">Pilih Bahan...</option>
                  {ingredients.filter(ing => ing.status !== 'inactive').map(ing => (
                    <option key={ing.id} value={ing.id}>{ing.name} ({ing.unit})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 flex justify-between">
                  <span>{adjustmentType === 'OPNAME' ? 'Jumlah Stok Fisik Sebenarnya' : 'Jumlah Penyesuaian Qty'}</span>
                  {selectedIngredientId && (
                    <span className="text-[9px] text-neutral-500 lowercase font-medium">
                      stok sistem saat ini: {ingredients.find(i => i.id === selectedIngredientId)?.stocks[myBranchId] || 0} {ingredients.find(i => i.id === selectedIngredientId)?.unit}
                    </span>
                  )}
                </label>
                <input
                  type="number"
                  value={adjustmentQty === 0 ? '0' : (adjustmentQty || '')}
                  onChange={e => setAdjustmentQty(Math.max(0, parseInt(e.target.value) || 0))}
                  placeholder={adjustmentType === 'OPNAME' ? 'Total stok riil di gudang...' : 'Jumlah porsi...'}
                  className="w-full p-3 bg-neutral-50 border border-gray-100 rounded-xl text-xs font-bold text-black focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5">Keterangan / Alasan</label>
                <input
                  type="text"
                  value={adjustmentNotes}
                  onChange={e => setAdjustmentNotes(e.target.value)}
                  placeholder={adjustmentType === 'OPNAME' ? 'misal: hasil opname fisik bulanan' : "misal: 'stok kadaluarsa' atau 'restock pusat'"}
                  className="w-full p-3 bg-neutral-50 border border-gray-100 rounded-xl text-xs font-semibold text-black focus:outline-none"
                />
              </div>
            </div>

            <button
              onClick={handleProcessAdjustment}
              disabled={!selectedIngredientId}
              className="w-full py-4 bg-black hover:bg-neutral-900 text-white text-xs font-semibold rounded-2xl disabled:opacity-40 transition"
            >
              {adjustmentType === 'OPNAME' ? 'Simpan Hasil Stock Opname' : 'Simpan Penyesuaian Stok'}
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL: STOCK TRANSFER FORM ================= */}
      {showTransferModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center p-4">
          <div className="bg-white rounded-[24px] w-full max-w-[400px] p-5 space-y-4 shadow-xl max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-black">Formulir Transfer Bahan Baku</h3>
              <button onClick={() => setShowTransferModal(false)} className="text-xs text-gray-400 font-semibold">
                Batal
              </button>
            </div>

            <div className="space-y-3 text-xs">
              
              {/* Branch Selector */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[9px] font-bold text-gray-400 uppercase mb-1">Dari Gudang</label>
                  <select
                    value={transferFrom}
                    onChange={e => {
                      setTransferFrom(e.target.value);
                      setCurrentTransferIngId('');
                    }}
                    className="w-full p-2.5 bg-[#F7F7F7] border-0 rounded-lg text-xs text-black font-semibold"
                  >
                    {branches.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[9px] font-bold text-gray-400 uppercase mb-1">Ke Cabang Tujuan</label>
                  <select
                    value={transferTo}
                    onChange={e => setTransferTo(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F7F7] border-0 rounded-lg text-xs text-black font-semibold"
                  >
                    {branches.filter(b => b.id !== transferFrom).map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Transfer Type Selector */}
              <div>
                <label className="block text-[9px] font-bold text-gray-400 uppercase mb-1">Tipe Item</label>
                <div className="grid grid-cols-2 gap-2 bg-[#F7F7F7] p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setTransferItemType('raw');
                      setCurrentTransferIngId('');
                    }}
                    className={`py-2 text-[10px] font-black rounded-lg transition-all ${
                      transferItemType === 'raw'
                        ? 'bg-white text-black shadow-xs'
                        : 'text-gray-400 hover:text-gray-600'
                    }`}
                  >
                    Bahan Baku
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTransferItemType('prep');
                      setCurrentTransferIngId('');
                    }}
                    className={`py-2 text-[10px] font-black rounded-lg transition-all ${
                      transferItemType === 'prep'
                        ? 'bg-white text-black shadow-xs'
                        : 'text-gray-400 hover:text-gray-600'
                    }`}
                  >
                    Setengah Jadi (Prep)
                  </button>
                </div>
              </div>

              {/* Add Raw materials to this list draft */}
              <div className="bg-neutral-50 p-3 rounded-xl border border-gray-100 space-y-2">
                <span className="text-[9px] font-bold text-neutral-400 uppercase block">
                  Tambah {transferItemType === 'prep' ? 'Setengah Jadi' : 'Bahan Baku'}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={currentTransferIngId}
                    onChange={e => setCurrentTransferIngId(e.target.value)}
                    className="w-full p-2 bg-white border border-gray-200 rounded-lg text-[11px]"
                  >
                    <option value="">Pilih...</option>
                    {transferItemType === 'prep' ? (
                      prepRecipes
                        ?.filter(pr => pr.brandId === (currentUser.brandId === 'all' ? 'brand-1' : currentUser.brandId) && pr.status !== 'inactive')
                        .map(pr => {
                          const stock = pr.stocks[transferFrom] || 0;
                          return (
                            <option key={pr.id} value={pr.id}>
                              {pr.name} ({stock} {pr.outputUnit})
                            </option>
                          );
                        })
                    ) : (
                      ingredients
                        .filter(ing => ing.status !== 'inactive')
                        .map(ing => {
                          const stock = ing.stocks[transferFrom] || 0;
                          return (
                            <option key={ing.id} value={ing.id}>
                              {ing.name} ({stock} {ing.unit})
                            </option>
                          );
                        })
                    )}
                  </select>
                  <input
                    type="number"
                    value={currentTransferQty || ''}
                    onChange={e => setCurrentTransferQty(Math.max(1, parseInt(e.target.value) || 0))}
                    placeholder="Qty"
                    className="w-full p-2 bg-white border border-gray-200 rounded-lg text-[11px] text-center font-bold"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddTransferItem}
                  className="w-full py-2 bg-neutral-900 text-white rounded-lg text-[10px] font-bold hover:bg-black transition"
                >
                  Tambahkan Item
                </button>
              </div>

              {/* Added transfer items list */}
              {transferItems.length > 0 && (
                <div className="space-y-1.5 border-t border-gray-100 pt-2.5">
                  <span className="text-[9px] font-bold text-gray-400 uppercase block">Daftar Pengiriman</span>
                  <div className="space-y-1 bg-[#F7F7F7] p-2 rounded-lg max-h-24 overflow-y-auto">
                    {transferItems.map((item, index) => {
                      const isPrep = item.type === 'prep';
                      const name = isPrep
                        ? prepRecipes?.find(pr => pr.id === item.ingredientId)?.name || 'Unknown'
                        : ingredients.find(i => i.id === item.ingredientId)?.name || 'Unknown';
                      const unit = isPrep
                        ? prepRecipes?.find(pr => pr.id === item.ingredientId)?.outputUnit || ''
                        : ingredients.find(i => i.id === item.ingredientId)?.unit || '';
                      return (
                        <div key={index} className="flex justify-between text-[10px] font-semibold text-neutral-700">
                          <span className="flex items-center gap-1 truncate">
                            {isPrep && <span className="bg-indigo-50 text-indigo-600 text-[8px] font-extrabold px-1 py-0.5 rounded shrink-0">PREP</span>}
                            {name}
                          </span>
                          <span>{item.qty} {unit}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="block text-[9px] font-bold text-gray-400 uppercase mb-1">Catatan Pengiriman</label>
                <input
                  type="text"
                  value={transferNotes}
                  onChange={e => setTransferNotes(e.target.value)}
                  placeholder="Keterangan pengiriman..."
                  className="w-full p-2.5 bg-[#F7F7F7] border-0 rounded-lg text-xs"
                />
              </div>

            </div>

            <button
              onClick={handleCreateTransferOrder}
              disabled={transferItems.length === 0}
              className="w-full py-4 bg-black hover:bg-neutral-900 text-white rounded-2xl text-xs font-semibold disabled:opacity-40 transition"
            >
              Simpan & Kirim Draft Transfer
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL: RAW MATERIAL CATALOG EDITOR ================= */}
      {showCatalogModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center p-4">
          <div className="bg-white rounded-[24px] w-full max-w-[400px] p-5 space-y-4 shadow-xl">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-black">
                {editingIngId ? 'Edit Bahan Baku Master' : 'Daftar Bahan Baku Baru'}
              </h3>
              <button onClick={() => setShowCatalogModal(false)} className="text-xs text-gray-400 font-semibold">
                Batal
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Nama Bahan Baku</label>
                <input
                  type="text"
                  value={catName}
                  onChange={e => setCatName(e.target.value)}
                  placeholder="Contoh: Jeruk, Lemon, Air Galon"
                  className="w-full p-2.5 bg-[#F7F7F7] border-0 rounded-xl text-xs font-semibold text-black focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Kategori</label>
                  <select
                    value={catCategory}
                    onChange={e => setCatCategory(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F7F7] border-0 rounded-xl text-xs font-semibold text-black focus:outline-none"
                  >
                    {materialCategories.length === 0 ? (
                      <option value="">No categories available</option>
                    ) : (
                      materialCategories.map(cat => (
                        <option key={cat.id} value={cat.name}>{cat.name}</option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Satuan</label>
                  <select
                    value={catUnit}
                    onChange={e => setCatUnit(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F7F7] border-0 rounded-xl text-xs font-semibold text-black focus:outline-none"
                  >
                    <option value="gr">Gram (gr)</option>
                    <option value="ml">Mililiter (ml)</option>
                    <option value="pcs">Pieces (pcs)</option>
                    <option value="liter">Liter (liter)</option>
                    <option value="kg">Kilogram (kg)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Batas Minimal (Safety)</label>
                  <input
                    type="number"
                    value={catMinStock || ''}
                    onChange={e => setCatMinStock(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full p-2.5 bg-[#F7F7F7] border-0 rounded-xl text-xs font-bold text-black focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Status Bahan</label>
                  <select
                    value={catStatus}
                    onChange={e => setCatStatus(e.target.value as 'active' | 'inactive')}
                    className="w-full p-2.5 bg-[#F7F7F7] border-0 rounded-xl text-xs font-semibold text-black focus:outline-none"
                  >
                    <option value="active">Aktif</option>
                    <option value="inactive">Nonaktif (Sembunyikan)</option>
                  </select>
                </div>
              </div>

              {/* Purchase Unit, Purchase Price, Purchase Quantity section */}
              <div className="bg-neutral-50 p-3 rounded-2xl border border-neutral-100 space-y-3">
                <span className="text-[10px] font-extrabold text-neutral-500 uppercase tracking-wider block">Konfigurasi Pembelian & HPP</span>
                
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Satuan Beli</label>
                    <input
                      type="text"
                      value={catPurchaseUnit}
                      onChange={e => setCatPurchaseUnit(e.target.value)}
                      placeholder="Contoh: kg, Liter, Box"
                      className="w-full p-2.5 bg-white border border-neutral-200 rounded-xl text-xs font-semibold text-black focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Isi per Satuan Beli</label>
                    <input
                      type="number"
                      value={catPurchaseQuantity || ''}
                      onChange={e => setCatPurchaseQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                      placeholder="Contoh: 1000 (1kg = 1000g)"
                      className="w-full p-2.5 bg-white border border-neutral-200 rounded-xl text-xs font-bold text-black focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Harga Beli per Satuan Beli</label>
                  <div className="relative">
                    <span className="absolute left-3 top-3.5 text-xs font-bold text-neutral-400">Rp</span>
                    <input
                      type="number"
                      value={catPurchasePrice || ''}
                      onChange={e => setCatPurchasePrice(Math.max(0, parseInt(e.target.value) || 0))}
                      placeholder="Contoh: 150000"
                      className="w-full pl-8 pr-3 py-2.5 bg-white border border-neutral-200 rounded-xl text-xs font-bold text-black focus:outline-none"
                    />
                  </div>
                </div>

                {/* Live Base Cost preview */}
                <div className="p-2.5 bg-neutral-900 text-white rounded-xl flex justify-between items-center font-semibold">
                  <span className="text-[10px] uppercase text-neutral-300">Biaya Satuan Dasar:</span>
                  <span className="text-xs font-bold font-mono">
                    Rp {(catPurchasePrice && catPurchaseQuantity ? Math.round(catPurchasePrice / catPurchaseQuantity) : 0).toLocaleString('id-ID')} / {catUnit}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={handleSaveCatalogItem}
              className="w-full py-3.5 bg-black hover:bg-neutral-900 text-white text-xs font-bold rounded-xl transition shadow-xs"
            >
              {editingIngId ? 'Simpan Perubahan Master' : 'Daftarkan Bahan Baru'}
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL: STOCK TRANSFER CONFIRMATION ================= */}
      {transferConfirmData && transferConfirmData.isOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-[24px] w-full max-w-sm p-5 space-y-4 shadow-xl border border-gray-100">
            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-1 border border-amber-100">
                <ArrowRightLeft className="w-5 h-5 animate-pulse" />
              </div>
              <h3 className="text-sm font-bold text-black uppercase tracking-wider">Konfirmasi Distribusi Stok</h3>
              <p className="text-xs text-gray-500">
                Mohon verifikasi detail transfer berikut sebelum memproses pengiriman bahan baku.
              </p>
            </div>

            <div className="space-y-2.5 bg-neutral-50 p-4 rounded-2xl border border-gray-100 text-xs">
              <div className="grid grid-cols-2 gap-2 border-b border-gray-200 pb-2">
                <div>
                  <span className="text-[8px] font-bold text-gray-400 uppercase tracking-widest block font-sans">Dari Gudang</span>
                  <span className="font-bold text-neutral-800">
                    {branches.find(b => b.id === transferConfirmData.fromBranchId)?.name || 'Gudang Pusat'}
                  </span>
                </div>
                <div>
                  <span className="text-[8px] font-bold text-gray-400 uppercase tracking-widest block font-sans">Ke Cabang</span>
                  <span className="font-bold text-neutral-800">
                    {branches.find(b => b.id === transferConfirmData.toBranchId)?.name || 'Cabang'}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[8px] font-bold text-gray-400 uppercase tracking-widest block mb-1 font-sans">Daftar Bahan & Jumlah</span>
                <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                  {transferConfirmData.items.map((item, idx) => {
                    const ing = ingredients.find(i => i.id === item.ingredientId);
                    return (
                      <div key={idx} className="flex justify-between items-center text-[11px] font-semibold text-neutral-700 bg-white px-2 py-1 rounded-lg border border-gray-50">
                        <span>{ing?.name || 'Bahan'}</span>
                        <span className="font-bold text-black font-mono">
                          {item.qty.toLocaleString('id-ID')} {ing?.unit || ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {transferConfirmData.notes && (
                <div className="pt-1.5 border-t border-gray-150">
                  <span className="text-[8px] font-bold text-gray-400 uppercase tracking-widest block font-sans">Catatan</span>
                  <p className="italic text-neutral-600 mt-0.5 text-[10px]">"{transferConfirmData.notes}"</p>
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-1">
              <button
                onClick={() => setTransferConfirmData(null)}
                className="flex-1 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-bold rounded-xl transition"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  transferConfirmData.onConfirm();
                }}
                className="flex-1 py-2.5 bg-black hover:bg-neutral-900 text-white text-xs font-bold rounded-xl transition shadow-xs"
              >
                Ya, Kirim Draft
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reusable Deletion Confirmation Modal */}
      {deleteConfirm.isOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-[24px] w-full max-w-sm p-6 space-y-4 shadow-xl border border-gray-100">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-2">
                <Trash2 className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-black uppercase tracking-wide">Konfirmasi Hapus</h3>
              <p className="text-xs font-semibold text-neutral-800">
                Apakah Anda yakin ingin menghapus {deleteConfirm.itemType.toLowerCase()} <span className="font-bold text-red-600">"{deleteConfirm.itemName}"</span>?
              </p>
              {deleteConfirm.itemDescription && (
                <p className="text-[10px] text-gray-500 bg-neutral-50 p-2.5 rounded-xl border border-gray-100 italic leading-relaxed text-left">
                  {deleteConfirm.itemDescription}
                </p>
              )}
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirm(prev => ({ ...prev, isOpen: false }))}
                className="flex-1 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-bold rounded-xl transition"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  deleteConfirm.onConfirm();
                  setDeleteConfirm(prev => ({ ...prev, isOpen: false }));
                }}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition shadow-xs"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Warehouse Bottom Tab Rail */}
      <div className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-100 p-2.5 grid grid-cols-4 z-40 max-w-md mx-auto shadow-lg">
        <button
          onClick={() => setActiveTab('home')}
          className={`flex flex-col items-center gap-1 py-1 transition ${
            activeTab === 'home' ? 'text-black font-bold' : 'text-gray-400 hover:text-neutral-600'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px]">Dashboard</span>
        </button>

        <button
          onClick={() => setActiveTab('inventory')}
          className={`flex flex-col items-center gap-1 py-1 transition ${
            activeTab === 'inventory' ? 'text-black font-bold' : 'text-gray-400 hover:text-neutral-600'
          }`}
        >
          <Package className="w-5 h-5" />
          <span className="text-[10px]">Bahan Baku</span>
        </button>

        <button
          onClick={() => setActiveTab('transfer')}
          className={`flex flex-col items-center gap-1 py-1 transition ${
            activeTab === 'transfer' ? 'text-black font-bold' : 'text-gray-400 hover:text-neutral-600'
          }`}
        >
          <ArrowRightLeft className="w-5 h-5" />
          <span className="text-[10px]">Mutasi Stok</span>
        </button>

        <button
          onClick={() => setActiveTab('account')}
          className={`flex flex-col items-center gap-1 py-1 transition ${
            activeTab === 'account' ? 'text-black font-bold' : 'text-gray-400 hover:text-neutral-600'
          }`}
        >
          <User className="w-5 h-5" />
          <span className="text-[10px]">Akun</span>
        </button>
      </div>

      {/* ================= MODAL: ATTENDANCE SESSION DETAILS ================= */}
      {selectedSessionDetails && (() => {
        const session = selectedSessionDetails;
        const sessionDateFormatted = new Date(session.clockIn.timestamp).toLocaleDateString('id-ID', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        });

        const inTime = new Date(session.clockIn.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
        const outTime = session.clockOut 
          ? new Date(session.clockOut.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
          : '-';

        const bName = branches.find(b => b.id === session.clockIn.branchId)?.name || 'Gudang Pusat';
        const checkoutNotesText = session.clockOut?.notes || session.associatedShift?.notes || 'Tidak ada catatan akhir shift.';

        return (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn" id="attendance-detail-modal">
            <div className="bg-white rounded-[28px] w-full max-w-md p-6 space-y-5 shadow-2xl border border-gray-150 max-h-[90vh] overflow-y-auto relative text-left">
              
              {/* Close Button */}
              <button 
                onClick={() => setSelectedSessionDetails(null)}
                className="absolute top-4 right-4 p-1.5 hover:bg-neutral-100 rounded-full text-gray-400 hover:text-black transition"
                id="close-attendance-detail-modal-btn"
              >
                <ChevronRight className="w-5 h-5 rotate-90" />
              </button>

              {/* Title Header */}
              <div className="text-center pt-2">
                <span className="text-[9px] bg-neutral-900 text-white font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-full">
                  Detail Presensi Kerja
                </span>
                <h3 className="text-base font-extrabold text-black mt-3">{sessionDateFormatted}</h3>
                <p className="text-xs text-gray-500 font-medium mt-0.5">{bName}</p>
              </div>

              {/* Side-by-Side Selfie Cards */}
              <div className="grid grid-cols-2 gap-4">
                {/* Check-In Photo */}
                <div className="bg-neutral-50 p-3 rounded-2xl border border-gray-100 text-center space-y-2">
                  <span className="text-[9px] text-green-700 bg-green-50 px-1.5 py-0.5 rounded font-extrabold block w-fit mx-auto">MASUK ({inTime} WITA)</span>
                  <div className="relative aspect-square rounded-xl overflow-hidden border border-gray-200 bg-neutral-200">
                    {session.clockIn.photo ? (
                      <img 
                        src={session.clockIn.photo} 
                        alt="Selfie Masuk" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">
                        <User className="w-8 h-8" />
                      </div>
                    )}
                  </div>
                  <div className="text-[9px] text-gray-400 font-mono leading-normal text-left truncate">
                    GPS: {session.clockIn.latitude?.toFixed(4)}, {session.clockIn.longitude?.toFixed(4)}
                  </div>
                </div>

                {/* Check-Out Photo */}
                <div className="bg-neutral-50 p-3 rounded-2xl border border-gray-100 text-center space-y-2">
                  <span className="text-[9px] text-neutral-700 bg-neutral-200 px-1.5 py-0.5 rounded font-extrabold block w-fit mx-auto">
                    {session.clockOut ? `KELUAR (${outTime} WITA)` : 'BELUM KELUAR'}
                  </span>
                  <div className="relative aspect-square rounded-xl overflow-hidden border border-gray-200 bg-neutral-200">
                    {session.clockOut?.photo ? (
                      <img 
                        src={session.clockOut.photo} 
                        alt="Selfie Keluar" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">
                        <User className="w-8 h-8" />
                      </div>
                    )}
                  </div>
                  <div className="text-[9px] text-gray-400 font-mono leading-normal text-left truncate">
                    GPS: {session.clockOut ? `${session.clockOut.latitude?.toFixed(4)}, ${session.clockOut.longitude?.toFixed(4)}` : 'N/A'}
                  </div>
                </div>
              </div>

              {/* Working Hours Stats */}
              {session.workingHours !== undefined && (
                <div className="bg-neutral-900 text-white rounded-2xl p-4 grid grid-cols-2 gap-3 text-center font-sans">
                  <div className="border-r border-white/10">
                    <span className="text-[8.5px] text-white/50 font-bold uppercase tracking-widest block">Total Jam Kerja</span>
                    <span className="text-sm font-black text-white block mt-1">{session.workingHours.toFixed(2)} Jam</span>
                  </div>
                  <div>
                    <span className="text-[8.5px] text-white/50 font-bold uppercase tracking-widest block">Lembur (Overtime)</span>
                    <span className="text-sm font-black text-amber-400 block mt-1">
                      {session.workingHours > 8 ? `+${(session.workingHours - 8).toFixed(1)} Jam` : '0 Jam'}
                    </span>
                  </div>
                </div>
              )}

              {/* Location Addresses details */}
              <div className="space-y-3.5 text-xs">
                {/* Check In Address */}
                <div className="space-y-1">
                  <span className="text-[9px] text-gray-400 font-black uppercase tracking-wider block">📍 Alamat Absen Masuk (Clock In)</span>
                  <p className="bg-neutral-50 p-3 rounded-xl border border-neutral-100 text-[11px] text-neutral-800 leading-relaxed">
                    {session.clockIn.address || 'Alamat lokasi tidak direkam.'}
                  </p>
                </div>

                {/* Check Out Address */}
                {session.clockOut && (
                  <div className="space-y-1">
                    <span className="text-[9px] text-gray-400 font-black uppercase tracking-wider block">📍 Alamat Absen Keluar (Clock Out)</span>
                    <p className="bg-neutral-50 p-3 rounded-xl border border-neutral-100 text-[11px] text-neutral-800 leading-relaxed">
                      {session.clockOut.address || 'Alamat lokasi tidak direkam.'}
                    </p>
                  </div>
                )}

                {/* End-of-shift notes */}
                <div className="space-y-1">
                  <span className="text-[9px] text-gray-400 font-black uppercase tracking-wider block">📝 Catatan Selesai Shift (Notes)</span>
                  <p className="bg-neutral-50 p-3 rounded-xl border border-neutral-100 text-[11px] text-neutral-800 italic leading-relaxed">
                    "{checkoutNotesText}"
                  </p>
                </div>
              </div>

              {/* Close Button Footer */}
              <button
                onClick={() => setSelectedSessionDetails(null)}
                className="w-full py-3 bg-black hover:bg-neutral-950 text-white font-bold rounded-2xl text-xs transition"
              >
                Tutup Rincian
              </button>

            </div>
          </div>
        );
      })()}

      {/* ================= MODAL: DETAILED STOCK TRANSFER ================= */}
      {selectedDetailedTransfer && (() => {
        const tr = selectedDetailedTransfer;
        const fromBranch = branches.find(b => b.id === tr.fromBranchId)?.name || 'Unknown';
        const toBranch = branches.find(b => b.id === tr.toBranchId)?.name || 'Unknown';
        const totalQty = tr.items.reduce((acc: number, item: any) => acc + item.qty, 0);
        const attachmentPhoto = transferAttachments[tr.id] || null;

        const optimizeAndStoreTransferPhoto = (file: File, transferId: string) => {
          optimizeAndCompressImage(file, 'transfer')
            .then((optimizedDataUrl) => {
              setTransferAttachments(prev => ({
                ...prev,
                [transferId]: optimizedDataUrl
              }));
            })
            .catch((err) => {
              console.error("Gagal mengompresi foto transfer:", err);
            });
        };

        return (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center p-4">
            <div className="bg-white rounded-[24px] w-full max-w-[400px] p-5 space-y-5 shadow-2xl max-h-[85vh] overflow-y-auto">
              
              {/* Header */}
              <div className="flex justify-between items-start pb-2 border-b border-gray-100">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-black text-sm">{tr.transferNo}</span>
                    <span className={`px-2 py-0.5 text-[8px] font-black uppercase rounded-full border ${
                      tr.status === 'completed'
                        ? 'bg-green-50 border-green-100 text-green-700'
                        : tr.status === 'sent'
                          ? 'bg-amber-50 border-amber-100 text-amber-700'
                          : 'bg-neutral-50 border-gray-200 text-gray-600'
                    }`}>
                      {tr.status}
                    </span>
                  </div>
                  <span className="text-[10px] text-gray-400 font-medium">Rincian & Dokumen Mutasi Stok</span>
                </div>
                <button 
                  onClick={() => setSelectedDetailedTransfer(null)} 
                  className="p-1 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-full transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Sender & Receiver Info Card */}
              <div className="grid grid-cols-2 gap-3 text-xs bg-neutral-50 p-3 rounded-2xl border border-neutral-100">
                <div>
                  <span className="text-[8px] font-bold text-neutral-400 uppercase tracking-wider block mb-0.5">Dari Gudang</span>
                  <span className="font-bold text-neutral-800">{fromBranch}</span>
                </div>
                <div>
                  <span className="text-[8px] font-bold text-neutral-400 uppercase tracking-wider block mb-0.5">Cabang Penerima</span>
                  <span className="font-bold text-neutral-800">{toBranch}</span>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-2">
                <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Daftar Item Transfer ({tr.items.length})</span>
                <div className="border border-neutral-100 rounded-2xl overflow-hidden divide-y divide-neutral-50 text-xs">
                  {tr.items.map((item: any, idx: number) => {
                    const isPrep = item.type === 'prep' || (!item.type && prepRecipes?.some(pr => pr.id === item.ingredientId));
                    const itemObj = isPrep
                      ? prepRecipes?.find(pr => pr.id === item.ingredientId)
                      : ingredients.find(i => i.id === item.ingredientId);
                    const itemName = itemObj?.name || (isPrep ? 'Resep Prep' : 'Bahan Baku');
                    const unit = isPrep 
                      ? (itemObj as any)?.outputUnit || 'unit'
                      : (itemObj as any)?.unit || 'gr';
                    return (
                      <div key={idx} className="flex justify-between items-center p-2.5 bg-white">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className={`w-2 h-2 rounded-full shrink-0 ${isPrep ? 'bg-indigo-600' : 'bg-neutral-900'}`}></div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-bold text-neutral-800 truncate">{itemName}</span>
                            <span className="text-[8px] font-extrabold text-gray-400 uppercase tracking-wide">
                              {isPrep ? 'Recipe Prep (Setengah Jadi)' : 'Raw Material (Bahan Baku)'}
                            </span>
                          </div>
                        </div>
                        <span className="font-bold text-neutral-950 shrink-0">{(item.qty || 0).toLocaleString('id-ID')} {unit}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1 bg-neutral-50 p-3.5 rounded-2xl border border-neutral-100 text-xs">
                <span className="text-[9px] font-bold text-neutral-400 uppercase tracking-wider block">Catatan Mutasi</span>
                <p className="text-neutral-700 italic">"{tr.notes || 'Tidak ada catatan khusus.'}"</p>
              </div>

              {/* Photo Attachment (Security and Bandwidth Efficient Proof) */}
              <div className="space-y-2">
                <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Foto Bukti Pengiriman/Penerimaan</span>
                {attachmentPhoto ? (
                  <div className="space-y-2">
                    <div className="relative rounded-2xl overflow-hidden border border-neutral-200 aspect-video bg-neutral-50">
                      <img 
                        src={attachmentPhoto} 
                        alt="Bukti Transfer" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <button
                        onClick={() => {
                          setTransferAttachments(prev => {
                            const copy = { ...prev };
                            delete copy[tr.id];
                            return copy;
                          });
                        }}
                        className="absolute top-2 right-2 p-1 bg-black/70 hover:bg-black text-white rounded-full transition"
                        title="Hapus Foto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[10px] text-gray-400 text-center italic">Format WebP dioptimasi otomatis &lt; 1MB</p>
                  </div>
                ) : (
                  <div className="border border-dashed border-neutral-300 rounded-2xl p-4 text-center bg-neutral-50/50 hover:bg-neutral-50 transition relative">
                    <input 
                      type="file" 
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) optimizeAndStoreTransferPhoto(file, tr.id);
                      }}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                    <div className="flex flex-col items-center gap-1.5 py-2">
                      <Camera className="w-5 h-5 text-neutral-400" />
                      <span className="text-[11px] font-bold text-neutral-700">Unggah Foto Bukti</span>
                      <span className="text-[9px] text-neutral-400">Klik atau seret gambar (WebP dioptimasi)</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Chronological Timeline */}
              <div className="space-y-2">
                <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Timeline & Riwayat Mutasi</span>
                <div className="space-y-3.5 pl-2 text-xs">
                  {/* Step 1: Draft */}
                  <div className="flex gap-2.5 relative">
                    <div className="absolute left-1.5 top-3.5 bottom-0 w-0.5 bg-neutral-200"></div>
                    <div className="w-3 h-3 rounded-full bg-black shrink-0 mt-0.5 flex items-center justify-center">
                      <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                    </div>
                    <div>
                      <p className="font-bold text-neutral-900">Draft Mutasi Dibuat</p>
                      <p className="text-[10px] text-neutral-400">{formatFullTimestamp(tr.timestamp)}</p>
                    </div>
                  </div>

                  {/* Step 2: Sent */}
                  <div className="flex gap-2.5 relative">
                    {tr.status === 'completed' && <div className="absolute left-1.5 top-3.5 bottom-0 w-0.5 bg-neutral-200"></div>}
                    <div className={`w-3 h-3 rounded-full shrink-0 mt-0.5 ${
                      tr.status === 'sent' || tr.status === 'completed' ? 'bg-black' : 'bg-neutral-200'
                    } flex items-center justify-center`}>
                      {(tr.status === 'sent' || tr.status === 'completed') && <div className="w-1.5 h-1.5 bg-white rounded-full"></div>}
                    </div>
                    <div>
                      <p className={`font-bold ${tr.status === 'sent' || tr.status === 'completed' ? 'text-neutral-900' : 'text-neutral-400'}`}>
                        Bahan Baku Dikirim
                      </p>
                      <p className="text-[10px] text-neutral-400">
                        {tr.status === 'sent' || tr.status === 'completed' ? 'Telah dikirim dari gudang pengirim' : 'Menunggu pengiriman'}
                      </p>
                    </div>
                  </div>

                  {/* Step 3: Completed */}
                  <div className="flex gap-2.5">
                    <div className={`w-3 h-3 rounded-full shrink-0 mt-0.5 ${
                      tr.status === 'completed' ? 'bg-green-600' : 'bg-neutral-200'
                    } flex items-center justify-center`}>
                      {tr.status === 'completed' && <div className="w-1.5 h-1.5 bg-white rounded-full"></div>}
                    </div>
                    <div>
                      <p className={`font-bold ${tr.status === 'completed' ? 'text-green-700' : 'text-neutral-400'}`}>
                        Mutasi Selesai (Diterima)
                      </p>
                      <p className="text-[10px] text-neutral-400">
                        {tr.status === 'completed' ? 'Stok telah masuk di cabang tujuan' : 'Belum dikonfirmasi cabang tujuan'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer action buttons */}
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setSelectedDetailedTransfer(null)}
                  className="flex-1 py-3 bg-neutral-900 hover:bg-black text-white text-xs font-bold rounded-xl transition"
                >
                  Tutup Rincian
                </button>
              </div>

            </div>
          </div>
        );
      })()}

      {/* ================= MODAL: BRANCH STOCK DETAIL POPUP ================= */}
      {selectedBranchDetailModal && (() => {
        const b = selectedBranchDetailModal;
        const isCentral = b.id === 'branch-3';

        // Calculate branch ingredient levels
        const branchItems = ingredients.filter(i => i.status !== 'inactive').map(ing => {
          if (isCentral) {
            const currentStock = ing.stocks['branch-3'] || 0;
            const isOut = currentStock === 0;
            const isLow = currentStock <= ing.minStock;
            return {
              ingredient: ing,
              currentStock,
              status: isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'Healthy',
              servings: Math.floor(currentStock / (ing.unit === 'gr' ? 15 : ing.unit === 'ml' ? 30 : 1))
            };
          } else {
            const info = getBranchStockDetail(b.id, ing);
            const currentStock = info.currentStock;
            const isOut = currentStock === 0;
            const isLow = currentStock <= ing.minStock;
            return {
              ingredient: ing,
              currentStock,
              status: isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'Healthy',
              servings: info.estimatedServings
            };
          }
        });

        const healthyCount = branchItems.filter(i => i.status === 'Healthy').length;
        const lowCount = branchItems.filter(i => i.status === 'Low Stock').length;
        const outCount = branchItems.filter(i => i.status === 'Out of Stock').length;

        const overallStatus = outCount > 0 ? 'Out of Stock' : lowCount > 0 ? 'Low Stock' : 'Healthy';

        return (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn">
            <div className="bg-white rounded-[28px] w-full max-w-md p-5 space-y-4 shadow-2xl border border-gray-100 max-h-[85vh] overflow-y-auto relative text-left">
              
              {/* Header */}
              <div className="flex justify-between items-start pb-3 border-b border-neutral-100">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-black">{b.name}</h3>
                    <span className={`px-2 py-0.5 text-[8.5px] font-extrabold uppercase rounded-full ${
                      overallStatus === 'Healthy'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                        : overallStatus === 'Low Stock'
                          ? 'bg-amber-50 text-amber-700 border border-amber-100'
                          : 'bg-red-50 text-red-700 border border-red-100'
                    }`}>
                      {overallStatus === 'Healthy' ? 'Healthy ✓' : overallStatus === 'Low Stock' ? 'Low Stock ⚠️' : 'Kritis / Out of Stock 🚨'}
                    </span>
                  </div>
                  <p className="text-[10px] text-neutral-400 font-semibold">Rincian Persediaan Bahan Baku Cabang</p>
                </div>

                <button 
                  onClick={() => setSelectedBranchDetailModal(null)}
                  className="p-1.5 bg-neutral-100 hover:bg-neutral-200 rounded-full text-neutral-600 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Status Summary Pills */}
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="bg-emerald-50/60 p-2.5 rounded-xl border border-emerald-100">
                  <span className="text-[8px] font-black uppercase text-emerald-600 block">Healthy</span>
                  <span className="text-sm font-black text-emerald-800 font-mono mt-0.5 block">{healthyCount} SKU</span>
                </div>
                <div className="bg-amber-50/60 p-2.5 rounded-xl border border-amber-100">
                  <span className="text-[8px] font-black uppercase text-amber-600 block">Low Stock</span>
                  <span className="text-sm font-black text-amber-800 font-mono mt-0.5 block">{lowCount} SKU</span>
                </div>
                <div className="bg-red-50/60 p-2.5 rounded-xl border border-red-100">
                  <span className="text-[8px] font-black uppercase text-red-600 block">Out of Stock</span>
                  <span className="text-sm font-black text-red-800 font-mono mt-0.5 block">{outCount} SKU</span>
                </div>
              </div>

              {/* Items List with Recommended Transfer Quantities */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[9.5px] font-bold text-neutral-400 uppercase tracking-wider block">Daftar Stok Bahan ({branchItems.length} Items)</span>
                  {outCount + lowCount > 0 && (
                    <span className="text-[9px] font-extrabold text-red-600 bg-red-50 px-2 py-0.5 rounded-md animate-pulse">
                      {outCount + lowCount} Perlu Restock
                    </span>
                  )}
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto pr-1 divide-y divide-neutral-100">
                  {branchItems
                    .sort((a, b) => (a.status === 'Healthy' ? 1 : -1) - (b.status === 'Healthy' ? 1 : -1))
                    .map(({ ingredient: ing, currentStock, status, servings }) => {
                      const recommendedQty = status !== 'Healthy' ? Math.max(10, ing.minStock * 2 - currentStock) : 0;

                      return (
                        <div key={ing.id} className="pt-2 first:pt-0 flex justify-between items-center text-xs">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-neutral-900">{ing.name}</span>
                              <span className={`px-1.5 py-0.2 rounded text-[8px] font-extrabold uppercase ${
                                status === 'Healthy'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : status === 'Low Stock'
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-red-50 text-red-700 animate-pulse'
                              }`}>
                                {status}
                              </span>
                            </div>
                            <span className="text-[9.5px] text-neutral-400 font-medium block">
                              Min Stock: {ing.minStock.toLocaleString('id-ID')} {ing.unit} • ~{servings} Porsi
                            </span>
                            {recommendedQty > 0 && (
                              <span className="text-[9px] font-extrabold text-red-600 block">
                                Rekomendasi Transfer: +{recommendedQty.toLocaleString('id-ID')} {ing.unit}
                              </span>
                            )}
                          </div>

                          <div className="text-right shrink-0">
                            <span className={`font-black font-mono block text-xs ${
                              status === 'Healthy' ? 'text-neutral-800' : status === 'Low Stock' ? 'text-amber-600' : 'text-red-600'
                            }`}>
                              {currentStock.toLocaleString('id-ID')} {ing.unit}
                            </span>
                            {status !== 'Healthy' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedBranchDetailModal(null);
                                  setTransferFrom('branch-3');
                                  setTransferTo(b.id);
                                  setTransferItems([{ ingredientId: ing.id, qty: recommendedQty || Math.max(10, ing.minStock * 2), type: 'raw' }]);
                                  setShowTransferModal(true);
                                  setActiveTab('transfer');
                                }}
                                className="mt-1 px-2 py-0.5 bg-neutral-900 text-white text-[8.5px] font-extrabold rounded-md hover:bg-black transition cursor-pointer"
                              >
                                + Transfer
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Transfer History Section */}
              <div className="space-y-2 pt-2 border-t border-neutral-100">
                <div className="flex justify-between items-center">
                  <span className="text-[9.5px] font-bold text-neutral-400 uppercase tracking-wider block">Riwayat Transfer Cabang</span>
                  <span className="text-[9px] font-extrabold text-neutral-500 bg-neutral-100 px-2 py-0.5 rounded-md">
                    {transfers.filter(t => t.toBranchId === b.id || t.fromBranchId === b.id).length} Nota
                  </span>
                </div>

                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {transfers.filter(t => t.toBranchId === b.id || t.fromBranchId === b.id).length === 0 ? (
                    <p className="text-[10px] text-neutral-400 text-center py-2">Belum ada riwayat transfer untuk cabang ini.</p>
                  ) : (
                    transfers
                      .filter(t => t.toBranchId === b.id || t.fromBranchId === b.id)
                      .slice(0, 5)
                      .map(tr => {
                        const isIncoming = tr.toBranchId === b.id;
                        return (
                          <div key={tr.id} className="bg-neutral-50 p-2 rounded-xl flex justify-between items-center text-xs">
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5">
                                <span className={`text-[8px] font-extrabold uppercase px-1.5 py-0.2 rounded ${
                                  isIncoming ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                                }`}>
                                  {isIncoming ? 'Masuk' : 'Keluar'}
                                </span>
                                <span className="font-bold text-neutral-900 text-[11px]">{tr.transferNumber}</span>
                              </div>
                              <span className="text-[9px] text-neutral-400 font-medium block">
                                {tr.items.length} Item • {formatFullTimestamp(tr.timestamp)}
                              </span>
                            </div>
                            <span className={`text-[8.5px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                              tr.status === 'completed'
                                ? 'bg-emerald-100 text-emerald-800'
                                : tr.status === 'sent'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-neutral-200 text-neutral-700'
                            }`}>
                              {tr.status}
                            </span>
                          </div>
                        );
                      })
                  )}
                </div>
              </div>

              {/* Close Button Footer */}
              <button
                onClick={() => setSelectedBranchDetailModal(null)}
                className="w-full py-3 bg-black hover:bg-neutral-900 text-white font-bold rounded-2xl text-xs transition shadow-xs"
              >
                Tutup Detail Cabang
              </button>

            </div>
          </div>
        );
      })()}

      {/* ================= MODAL: MATERIAL OPERATIONAL DETAIL & HISTORY ================= */}
      {selectedMaterialDetailModal && (() => {
        const ing = selectedMaterialDetailModal;
        const todayStr = new Date().toISOString().slice(0, 10);
        const warehouseStock = ing.stocks['branch-3'] || ing.stocks[myBranchId] || 0;

        // Status logic
        const isOutOfStock = warehouseStock === 0;
        const isCritical = warehouseStock <= ing.minStock && warehouseStock > 0;
        const isLow = warehouseStock <= ing.minStock * 1.3 && warehouseStock > ing.minStock;

        let stockStatusTag = 'Healthy';
        let stockStatusColor = 'bg-emerald-50 text-emerald-700 border-emerald-200';
        if (isOutOfStock) {
          stockStatusTag = 'Out of Stock';
          stockStatusColor = 'bg-neutral-100 text-neutral-800 border-neutral-300';
        } else if (isCritical) {
          stockStatusTag = 'Critical';
          stockStatusColor = 'bg-red-50 text-red-700 border-red-200 animate-pulse';
        } else if (isLow) {
          stockStatusTag = 'Low Stock';
          stockStatusColor = 'bg-amber-50 text-amber-700 border-amber-200';
        }

        // Today's Incoming & Outgoing
        const todayIncoming = (inventoryTransactions || [])
          .filter(t => t.ingredientId === ing.id && t.timestamp && t.timestamp.startsWith(todayStr) && (t.type === 'stock_in' || t.type === 'transfer_received'))
          .reduce((acc, t) => acc + (t.qty || 0), 0);

        const todayOutgoing = (inventoryTransactions || [])
          .filter(t => t.ingredientId === ing.id && t.timestamp && t.timestamp.startsWith(todayStr) && (t.type === 'stock_out' || t.type === 'transfer_sent' || t.type === 'waste'))
          .reduce((acc, t) => acc + (t.qty || 0), 0);

        // Reserved for pending transfers
        const reservedPendingQty = transfers
          .filter(t => (t.status === 'sent' || t.status === 'draft') && t.fromBranchId === 'branch-3')
          .reduce((acc, tr) => {
            const matchingItems = tr.items.filter(item => item.ingredientId === ing.id);
            const itemQty = matchingItems.reduce((sum, i) => sum + (i.qty || 0), 0);
            return acc + itemQty;
          }, 0);

        // Material logs
        const materialLogs = (inventoryTransactions || [])
          .filter(t => t.ingredientId === ing.id)
          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

        return (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn">
            <div className="bg-white rounded-[28px] w-full max-w-md p-5 space-y-4 shadow-2xl border border-neutral-100 max-h-[88vh] overflow-y-auto relative text-left">
              
              {/* Header */}
              <div className="flex justify-between items-start pb-3 border-b border-neutral-100">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-extrabold text-black">{ing.name}</h3>
                    <span className="px-2 py-0.5 bg-neutral-100 text-[9px] font-bold text-neutral-600 rounded-md">
                      {ing.category}
                    </span>
                    <span className={`px-2 py-0.5 text-[8.5px] font-extrabold uppercase rounded-full border ${stockStatusColor}`}>
                      {stockStatusTag}
                    </span>
                  </div>
                  <p className="text-[10px] text-neutral-400 font-semibold">Detail Operasional & History Log Pergerakan</p>
                </div>

                <button 
                  onClick={() => setSelectedMaterialDetailModal(null)}
                  className="p-1.5 bg-neutral-100 hover:bg-neutral-200 rounded-full text-neutral-600 transition shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Main Stock Banner */}
              <div className="bg-neutral-900 text-white p-4 rounded-2xl flex justify-between items-center shadow-xs">
                <div>
                  <span className="text-[9px] font-extrabold text-neutral-400 uppercase tracking-widest block">Stok Gudang Pusat</span>
                  <span className="text-xl font-black font-mono text-white mt-0.5 block">
                    {warehouseStock.toLocaleString('id-ID')} <span className="text-xs font-normal text-neutral-400 uppercase">{ing.unit}</span>
                  </span>
                </div>
                <div className="text-right border-l border-neutral-800 pl-4">
                  <span className="text-[9px] font-extrabold text-neutral-400 uppercase tracking-widest block">Batas Minimum</span>
                  <span className="text-sm font-bold font-mono text-neutral-200 mt-0.5 block">
                    {ing.minStock.toLocaleString('id-ID')} {ing.unit}
                  </span>
                </div>
              </div>

              {/* Operational Metrics Row */}
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="bg-emerald-50 p-2.5 rounded-xl border border-emerald-100">
                  <span className="text-[8px] font-black uppercase text-emerald-600 block">Masuk Hari Ini</span>
                  <span className="text-xs font-black text-emerald-800 font-mono mt-0.5 block">+{todayIncoming.toLocaleString('id-ID')} {ing.unit}</span>
                </div>
                <div className="bg-red-50 p-2.5 rounded-xl border border-red-100">
                  <span className="text-[8px] font-black uppercase text-red-600 block">Keluar Hari Ini</span>
                  <span className="text-xs font-black text-red-800 font-mono mt-0.5 block">-{todayOutgoing.toLocaleString('id-ID')} {ing.unit}</span>
                </div>
                <div className="bg-amber-50 p-2.5 rounded-xl border border-amber-100">
                  <span className="text-[8px] font-black uppercase text-amber-600 block">Reserved Transfer</span>
                  <span className="text-xs font-black text-amber-800 font-mono mt-0.5 block">{reservedPendingQty.toLocaleString('id-ID')} {ing.unit}</span>
                </div>
              </div>

              {/* Stock Across Branches Breakdown */}
              <div className="space-y-2">
                <span className="text-[9.5px] font-bold text-neutral-400 uppercase tracking-wider block">Sebaran Stok Cabang</span>
                <div className="bg-neutral-50 rounded-2xl p-3 space-y-2 border border-neutral-100/80">
                  {branches.map(b => {
                    const branchStock = ing.stocks[b.id] || 0;
                    const isMin = branchStock <= ing.minStock;
                    return (
                      <div key={b.id} className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-neutral-700 flex items-center gap-1.5">
                          <span>📍 {b.name}</span>
                          {b.id === 'branch-3' && <span className="bg-neutral-900 text-white text-[8px] font-extrabold px-1.5 py-0.2 rounded uppercase">Pusat</span>}
                        </span>
                        <span className={`font-mono font-bold ${isMin ? 'text-red-600' : 'text-neutral-900'}`}>
                          {branchStock.toLocaleString('id-ID')} {ing.unit}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Movement History Logs */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[9.5px] font-bold text-neutral-400 uppercase tracking-wider">Riwayat Transaksi & Pergerakan</span>
                  <span className="text-[9px] font-extrabold text-neutral-500 bg-neutral-100 px-2 py-0.5 rounded-md">
                    {materialLogs.length} Records
                  </span>
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {materialLogs.length === 0 ? (
                    <div className="bg-neutral-50 p-4 rounded-xl text-center text-xs text-neutral-400 font-medium">
                      Belum ada riwayat pergerakan stok tercatat.
                    </div>
                  ) : (
                    materialLogs.map((log, idx) => {
                      const isPlus = log.type === 'stock_in' || log.type === 'transfer_received';
                      const isMinus = log.type === 'stock_out' || log.type === 'transfer_sent' || log.type === 'waste';
                      const branchName = branches.find(b => b.id === log.branchId)?.name || 'Gudang Pusat';

                      let badgeText = log.type;
                      if (log.type === 'stock_in') badgeText = 'Stock In';
                      else if (log.type === 'stock_out') badgeText = 'Stock Out';
                      else if (log.type === 'transfer_sent') badgeText = 'Transfer Out';
                      else if (log.type === 'transfer_received') badgeText = 'Transfer In';
                      else if (log.type === 'stock_opname') badgeText = 'Opname';
                      else if (log.type === 'waste') badgeText = 'Waste';

                      return (
                        <div key={idx} className="bg-white p-3 rounded-xl border border-neutral-100 shadow-2xs space-y-1">
                          <div className="flex justify-between items-start">
                            <div className="flex items-center gap-1.5">
                              <span className={`px-1.5 py-0.2 rounded text-[8px] font-extrabold uppercase ${
                                isPlus ? 'bg-emerald-50 text-emerald-700' : isMinus ? 'bg-red-50 text-red-700' : 'bg-neutral-100 text-neutral-700'
                              }`}>
                                {badgeText}
                              </span>
                              <span className="text-[10px] text-neutral-400 font-semibold">
                                {formatFullTimestamp(log.timestamp)}
                              </span>
                            </div>

                            <span className={`font-mono font-black text-xs ${
                              isPlus ? 'text-emerald-600' : isMinus ? 'text-red-600' : 'text-neutral-800'
                            }`}>
                              {isPlus ? '+' : isMinus ? '-' : ''}{log.qty.toLocaleString('id-ID')} {ing.unit}
                            </span>
                          </div>

                          <div className="flex justify-between items-center text-[10px] text-neutral-500 pt-0.5">
                            <span>📍 {branchName} • oleh {log.operatorName || 'Staf Gudang'}</span>
                          </div>
                          {log.notes && (
                            <p className="text-[9.5px] text-neutral-400 italic bg-neutral-50 p-1.5 rounded-lg border border-neutral-100/50">
                              "{log.notes}"
                            </p>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <button
                onClick={() => setSelectedMaterialDetailModal(null)}
                className="w-full py-3 bg-black hover:bg-neutral-900 text-white font-bold rounded-2xl text-xs transition shadow-xs"
              >
                Tutup Detail Material
              </button>

            </div>
          </div>
        );
      })()}

      {/* Selected Ledger Activity Detailed Popup Modal */}
      {selectedLedgerActivityModal && (() => {
        const act = selectedLedgerActivityModal;
        const formattedDate = act.timestamp
          ? new Date(act.timestamp).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })
          : '--';

        const filteredItems = (act.aggregatedItems || []).filter((item: any) => {
          if (!modalItemSearch) return true;
          return (
            item.name.toLowerCase().includes(modalItemSearch.toLowerCase()) ||
            item.category.toLowerCase().includes(modalItemSearch.toLowerCase())
          );
        });

        // Theme colors for modal header
        let modalHeaderTheme = 'bg-neutral-900 text-white';
        let badgeColor = 'bg-neutral-800 text-neutral-200';
        if (act.type === 'pos_recipe' || act.isRecipe) {
          modalHeaderTheme = 'bg-indigo-950 text-indigo-50';
          badgeColor = 'bg-indigo-900/80 text-indigo-200 border border-indigo-700/50';
        } else if (act.type === 'stock_in') {
          modalHeaderTheme = 'bg-emerald-950 text-emerald-50';
          badgeColor = 'bg-emerald-900/80 text-emerald-200 border border-emerald-700/50';
        } else if (act.type === 'stock_out' || act.type === 'waste') {
          modalHeaderTheme = 'bg-red-950 text-red-50';
          badgeColor = 'bg-red-900/80 text-red-200 border border-red-700/50';
        } else if (act.type === 'transfer_sent' || act.type === 'transfer_received') {
          modalHeaderTheme = 'bg-sky-950 text-sky-50';
          badgeColor = 'bg-sky-900/80 text-sky-200 border border-sky-700/50';
        } else if (act.type === 'stock_opname' || act.type === 'adjustment') {
          modalHeaderTheme = 'bg-fuchsia-950 text-fuchsia-50';
          badgeColor = 'bg-fuchsia-900/80 text-fuchsia-200 border border-fuchsia-700/50';
        }

        return (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn">
            <div className="bg-white rounded-[28px] w-full max-w-lg shadow-2xl border border-neutral-100 max-h-[90vh] flex flex-col overflow-hidden relative text-left">
              
              {/* Modal Header */}
              <div className={`p-5 space-y-2 relative ${modalHeaderTheme}`}>
                <button
                  onClick={() => {
                    setSelectedLedgerActivityModal(null);
                    setModalItemSearch('');
                  }}
                  className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${badgeColor}`}>
                    {act.type === 'pos_recipe' || act.isRecipe ? '☕ Resep POS' : act.type === 'stock_in' ? '📥 Stock In' : act.type === 'stock_out' ? '📤 Stock Out' : act.type.startsWith('transfer') ? '🚚 Mutasi Stok' : '📝 Stock Opname'}
                  </span>
                  <span className="text-[10px] text-neutral-300 font-mono">
                    {formattedDate} WITA
                  </span>
                </div>

                <h3 className="text-base font-black leading-tight pr-8">
                  {act.activityTitle}
                </h3>

                <div className="flex items-center gap-2 text-xs text-neutral-300 flex-wrap pt-1 font-medium">
                  <span>📍 Lokasi: <strong className="text-white font-extrabold">{act.branchName}</strong></span>
                  <span>•</span>
                  <span>👤 Operator: <strong className="text-white font-extrabold">{act.operatorName}</strong></span>
                </div>
              </div>

              {/* Sub-header Notes & Ref */}
              <div className="bg-neutral-50 p-3.5 border-b border-neutral-100 flex items-center justify-between text-xs gap-2">
                <div className="min-w-0">
                  <span className="text-[9px] font-black uppercase tracking-wider text-neutral-400 block">Catatan & Referensi:</span>
                  <p className="text-neutral-700 font-bold truncate italic">"{act.notes}"</p>
                </div>
                <div className="text-right shrink-0 bg-white px-2.5 py-1 rounded-xl border border-neutral-200">
                  <span className="text-[9px] font-black uppercase tracking-wider text-neutral-400 block">Total Item:</span>
                  <span className="font-mono font-black text-xs text-neutral-900">{act.itemsCount} Jenis Bahan</span>
                </div>
              </div>

              {/* Item Search Bar inside Modal */}
              <div className="p-3 border-b border-neutral-100 bg-white flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                <input
                  type="text"
                  placeholder="Cari item dalam event ini..."
                  value={modalItemSearch}
                  onChange={e => setModalItemSearch(e.target.value)}
                  className="w-full text-xs font-semibold focus:outline-none placeholder-neutral-400"
                />
                {modalItemSearch && (
                  <button
                    onClick={() => setModalItemSearch('')}
                    className="text-[10px] text-neutral-400 hover:text-neutral-600 font-bold"
                  >
                    Reset
                  </button>
                )}
              </div>

              {/* Modal Body - Itemized Breakdown Table */}
              <div className="p-4 flex-1 overflow-y-auto space-y-2">
                <div className="flex justify-between items-center text-[9.5px] font-black uppercase tracking-wider text-neutral-400 px-1 pb-1">
                  <span>Nama Bahan Baku & Kategori</span>
                  <span>Perubahan Kuantitas</span>
                </div>

                {filteredItems.length === 0 ? (
                  <p className="text-center text-xs text-neutral-400 py-6 font-bold">
                    Tidak ada bahan baku yang cocok dengan pencarian
                  </p>
                ) : (
                  <div className="space-y-1.5 divide-y divide-neutral-100">
                    {filteredItems.map((item: any) => {
                      const currentBranchStock = ingredients.find(i => i.id === item.ingredientId)?.stocks[act.branchId] ?? 0;

                      return (
                        <div key={item.ingredientId} className="pt-2 first:pt-0 flex items-center justify-between text-xs gap-3">
                          <div className="min-w-0">
                            <span className="font-extrabold text-neutral-900 block truncate">
                              {item.name}
                            </span>
                            <span className="text-[10px] text-neutral-400 font-medium">
                              Kategori: {item.category} • Stok Sekarang: <strong className="text-neutral-700">{currentBranchStock.toLocaleString('id-ID')} {item.unit}</strong>
                            </span>
                          </div>

                          <div className="text-right shrink-0">
                            <span className={`font-mono font-black text-sm block ${item.qty >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                              {item.qty >= 0 ? '+' : ''}{item.qty.toLocaleString('id-ID')} {item.unit}
                            </span>
                            <span className="text-[9px] text-neutral-400 uppercase font-black">
                              {item.qty >= 0 ? 'Penambahan' : 'Pengurangan'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-3.5 bg-neutral-50 border-t border-neutral-100 flex items-center justify-between gap-2">
                <span className="text-[10px] text-neutral-400 font-extrabold">
                  Terverifikasi Sistem Operational Gudang
                </span>
                <button
                  onClick={() => {
                    setSelectedLedgerActivityModal(null);
                    setModalItemSearch('');
                  }}
                  className="px-5 py-2 bg-neutral-900 hover:bg-black text-white font-extrabold text-xs rounded-xl transition shadow-xs cursor-pointer"
                >
                  Tutup Popup Detail
                </button>
              </div>

            </div>
          </div>
        );
      })()}

      {/* Active Operational Thresholds Info Modal (Read-Only) */}
      {showThresholdModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-[28px] max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-5 animate-scaleUp">
            <div className="flex justify-between items-start pb-3 border-b border-gray-100">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-purple-600" />
                  <h3 className="text-xs font-black text-neutral-900 uppercase tracking-wider">Active Operational Thresholds</h3>
                  <span className="px-2 py-0.2 bg-neutral-100 text-neutral-600 text-[8.5px] font-extrabold rounded-md uppercase">
                    Read-Only
                  </span>
                </div>
                <p className="text-[10.5px] text-neutral-400 font-semibold">
                  Dikonfigurasi secara terpusat oleh Owner dari Owner Console.
                </p>
              </div>
              <button 
                onClick={() => setShowThresholdModal(false)}
                className="p-1.5 hover:bg-neutral-100 rounded-full text-neutral-400 hover:text-black transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-purple-50/60 rounded-2xl border border-purple-100 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-purple-700 shrink-0 mt-0.5" />
              <p className="text-[10.5px] text-purple-900 font-medium leading-relaxed">
                Staf Gudang mengeksekusi rekomendasi restock sesuai parameter yang ditetapkan Owner. Nilai ini tidak dapat diubah dari aplikasi Gudang.
              </p>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 bg-neutral-50 rounded-2xl border border-gray-100 flex justify-between items-center">
                <div>
                  <span className="text-[11px] font-black text-neutral-800 uppercase tracking-wider block">
                    Daily Target Sales
                  </span>
                  <p className="text-[10px] text-neutral-400 font-medium">Target rata-rata penjualan per cabang</p>
                </div>
                <span className="text-sm font-black font-mono text-purple-700 bg-purple-100/80 px-2.5 py-1 rounded-xl">
                  {warehouseSettings?.dailyTargetSalesCups || 200} Cup/Hari
                </span>
              </div>

              <div className="p-3.5 bg-neutral-50 rounded-2xl border border-gray-100 flex justify-between items-center">
                <div>
                  <span className="text-[11px] font-black text-neutral-800 uppercase tracking-wider block">
                    Minimum Stock Coverage
                  </span>
                  <p className="text-[10px] text-neutral-400 font-medium">Target ketahanan stok ideal cabang</p>
                </div>
                <span className="text-sm font-black font-mono text-amber-700 bg-amber-100/80 px-2.5 py-1 rounded-xl">
                  {warehouseSettings?.minStockCoverageDays || 3} Hari
                </span>
              </div>

              <div className="p-3.5 bg-neutral-50 rounded-2xl border border-gray-100 flex justify-between items-center">
                <div>
                  <span className="text-[11px] font-black text-neutral-800 uppercase tracking-wider block">
                    Critical Alert Level
                  </span>
                  <p className="text-[10px] text-neutral-400 font-medium">Batas stok kritis pemicu alert "Send Today"</p>
                </div>
                <span className="text-sm font-black font-mono text-red-700 bg-red-100/80 px-2.5 py-1 rounded-xl">
                  {warehouseSettings?.criticalStockAlertLevelDays || 1} Hari
                </span>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => setShowThresholdModal(false)}
                className="w-full py-3 bg-neutral-900 hover:bg-black text-white font-black text-xs rounded-xl transition shadow-xs cursor-pointer"
              >
                Tutup (Read-Only Info)
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo } from 'react';
import { useStateContext } from '../context/StateContext';
import { 
  ShoppingBag, History, User, Home, Search, Plus, Minus, 
  ChevronRight, Sparkles, CheckCircle, Ticket, Trash2, 
  DollarSign, ArrowUpRight, LogOut, FileText, ClipboardList,
  ArrowLeft, Check, Share2, Printer, Clock, Calendar, MapPin, Activity, Filter, AlertTriangle,
  Volume2, QrCode, RefreshCw
} from 'lucide-react';
import { Product, OrderItem, ProductVariant, ProductTopping } from '../types';
import { motion } from 'motion/react';
import CloseShiftScreen from './CloseShiftScreen';
import { TenantAnnouncementBanner } from './TenantAnnouncementBanner';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { playConfiguredSound, stopAllSounds } from '../lib/audio';

const DEFAULT_PRODUCT_PLACEHOLDER = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' fill='none'><rect width='100' height='100' rx='16' fill='%23F4F4F5'/><path d='M35 25h30l-5 45H40L35 25z' stroke='%23D4D4D8' stroke-width='3' stroke-linejoin='round'/><path d='M30 25h40M45 15l5 10' stroke='%23A1A1AA' stroke-width='3' stroke-linecap='round'/><circle cx='50' cy='48' r='8' fill='%23E4E4E7'/></svg>";

const playNotificationSound = () => {
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
    gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
    oscillator.start();
    
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
    
    setTimeout(() => {
      try {
        const oscillator2 = audioCtx.createOscillator();
        const gainNode2 = audioCtx.createGain();
        oscillator2.connect(gainNode2);
        gainNode2.connect(audioCtx.destination);
        oscillator2.type = 'sine';
        oscillator2.frequency.setValueAtTime(880, audioCtx.currentTime); // A5
        gainNode2.gain.setValueAtTime(0.08, audioCtx.currentTime);
        oscillator2.start();
        gainNode2.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.25);
        setTimeout(() => {
          try { oscillator2.stop(); } catch(e){}
        }, 300);
      } catch(e){}
    }, 120);
    
    setTimeout(() => {
      try { oscillator.stop(); } catch(e){}
    }, 200);
  } catch (err) {
    console.error("Audio error:", err);
  }
};

export default function CashierDashboard() {
  const { 
    currentUser, products, ingredients, orders, addOrder, logout, shifts, branches, getReceiptSettingsForBranch, variantGroups, updateOpeningCash, brands, attendance, receiptSettings, updateQrOrderStatus, getQrOrderingSettingsForBranch, posSettings
  } = useStateContext();
  
  const [activeTab, setActiveTab] = useState<'home' | 'pos' | 'history' | 'account'>('home');
  const [showCloseShift, setShowCloseShift] = useState(false);
  
  // Opening shift and Shift History states
  const [openingCashInput, setOpeningCashInput] = useState<number>(300000);
  const [historyTab, setHistoryTab] = useState<'transactions' | 'orders'>('transactions');
  const [showAttendanceHistory, setShowAttendanceHistory] = useState(false);
  const [attendanceFilterDate, setAttendanceFilterDate] = useState('');

  // POS State
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [isCartExpanded, setIsCartExpanded] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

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
  
  // Modifiers state for currently selecting product
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [selectedToppings, setSelectedToppings] = useState<ProductTopping[]>([]);
  const [selectedVgChoices, setSelectedVgChoices] = useState<{ [groupId: string]: string[] }>({});
  const [itemNotes, setItemNotes] = useState('');
  
  // Checkout flow state
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<'none' | 'confirmation' | 'payment' | 'success' | 'receipt'>('none');
  const [customerName, setCustomerName] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [createdOrder, setCreatedOrder] = useState<any>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  // Helper to merge duplicates in the cart
  const mergeCart = (cartItems: OrderItem[]): OrderItem[] => {
    const merged: OrderItem[] = [];
    cartItems.forEach(item => {
      const toppingsStr = [...item.selectedToppings].map(t => t.name).sort().join(',');
      const vgStr = (item.selectedVariantOptions || []).map(o => `${o.groupName}:${o.optionName}`).sort().join(',');
      const notesStr = (item.notes || '').trim().toLowerCase();
      
      const existingIndex = merged.findIndex(m => {
        const mToppingsStr = [...m.selectedToppings].map(t => t.name).sort().join(',');
        const mVgStr = (m.selectedVariantOptions || []).map(o => `${o.groupName}:${o.optionName}`).sort().join(',');
        const mNotesStr = (m.notes || '').trim().toLowerCase();
        return (
          m.productId === item.productId &&
          m.selectedVariant === item.selectedVariant &&
          mToppingsStr === toppingsStr &&
          mVgStr === vgStr &&
          mNotesStr === notesStr
        );
      });

      if (existingIndex > -1) {
        merged[existingIndex].qty += item.qty;
      } else {
        merged.push({ ...item });
      }
    });
    return merged;
  };

  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'QRIS' | null>(null);
  const [cashPaid, setCashPaid] = useState<number>(0);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [receiptOrder, setReceiptOrder] = useState<any>(null);

  // Transaction History Filter States
  const todayDateStr = new Date().toISOString().slice(0, 10);
  const [historySearch, setHistorySearch] = useState('');
  const [historyPaymentMethod, setHistoryPaymentMethod] = useState<'all' | 'CASH' | 'QRIS'>('all');
  const [historyDate, setHistoryDate] = useState('');

  // POS History Retention & Grouping Helpers
  const posHistoryRetention = posSettings?.posHistoryRetention || '30';

  const isWithinRetention = (timestamp: string) => {
    if (posHistoryRetention === 'all') return true;
    const days = parseInt(posHistoryRetention, 10);
    if (isNaN(days) || days <= 0) return true;

    const txTime = new Date(timestamp).getTime();
    if (isNaN(txTime)) return true;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    cutoffDate.setHours(0, 0, 0, 0);

    return txTime >= cutoffDate.getTime();
  };

  const formatGroupDayLabel = (dateStr: string) => {
    if (!dateStr || dateStr === 'Lainnya') return 'Lainnya';
    const currentTodayStr = new Date().toISOString().slice(0, 10);

    const yesterdayObj = new Date();
    yesterdayObj.setDate(yesterdayObj.getDate() - 1);
    const yesterdayStr = yesterdayObj.toISOString().slice(0, 10);

    if (dateStr === currentTodayStr) {
      return 'Hari Ini';
    } else if (dateStr === yesterdayStr) {
      return 'Kemarin';
    } else {
      const parts = dateStr.split('-');
      if (parts.length !== 3) return dateStr;
      const [year, month, day] = parts;
      const d = new Date(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day, 10));
      return d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    }
  };

  const groupOrdersByDay = (orderList: typeof orders) => {
    const sorted = [...orderList].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    const groupsMap = new Map<string, {
      dateKey: string;
      dayLabel: string;
      orders: typeof orders;
      totalOrders: number;
      totalSales: number;
    }>();

    sorted.forEach(o => {
      const dateKey = o.timestamp ? o.timestamp.slice(0, 10) : 'Lainnya';
      if (!groupsMap.has(dateKey)) {
        groupsMap.set(dateKey, {
          dateKey,
          dayLabel: formatGroupDayLabel(dateKey),
          orders: [],
          totalOrders: 0,
          totalSales: 0
        });
      }
      const group = groupsMap.get(dateKey)!;
      group.orders.push(o);
      group.totalOrders += 1;
      group.totalSales += (o.total || 0);
    });

    return Array.from(groupsMap.values());
  };

  // New QR Ordering system states
  const [qrSearch, setQrSearch] = useState('');
  const [qrStatusFilter, setQrStatusFilter] = useState<'all' | 'new' | 'active' | 'completed' | 'cancelled'>('all');
  const [notifiedOrderIds, setNotifiedOrderIds] = useState<string[]>([]);
  const [qrTableInput, setQrTableInput] = useState('');
  const [showQrGenSection, setShowQrGenSection] = useState(false);
  const [payingQrOrder, setPayingQrOrder] = useState<any>(null);
  const [qrCashPaid, setQrCashPaid] = useState<number>(0);
  const [qrPaymentMethod, setQrPaymentMethod] = useState<'CASH' | 'QRIS'>('CASH');

  const [openedOrderIds, setOpenedOrderIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('bos_opened_qr_orders');
    return saved ? JSON.parse(saved) : [];
  });

  const markQrOrderAsOpened = (orderId: string) => {
    if (!openedOrderIds.includes(orderId)) {
      const updated = [...openedOrderIds, orderId];
      setOpenedOrderIds(updated);
      localStorage.setItem('bos_opened_qr_orders', JSON.stringify(updated));
    }
  };

  const activeUnreadQrOrders = useMemo(() => {
    if (!currentUser) return [];
    const activeBranchId = currentUser.branchId || (currentUser.branchIds && currentUser.branchIds[0]) || '';
    return orders.filter(
      o => o.branchId === activeBranchId && o.isQrOrder && o.status === 'new' && !openedOrderIds.includes(o.id)
    );
  }, [orders, currentUser, openedOrderIds]);

  const acknowledgeAllQrOrders = () => {
    if (!currentUser) return;
    const activeBranchId = currentUser.branchId || (currentUser.branchIds && currentUser.branchIds[0]) || '';
    const unreadOrders = orders.filter(
      o => o.branchId === activeBranchId && o.isQrOrder && o.status === 'new' && !openedOrderIds.includes(o.id)
    );
    if (unreadOrders.length > 0) {
      const updated = [...openedOrderIds, ...unreadOrders.map(o => o.id)];
      setOpenedOrderIds(updated);
      localStorage.setItem('bos_opened_qr_orders', JSON.stringify(updated));
    }
    stopAllSounds();
  };

  const unreadQrOrdersCount = useMemo(() => {
    return activeUnreadQrOrders.length;
  }, [activeUnreadQrOrders]);

  // Stop sounds when all orders are read or on unmount
  useEffect(() => {
    if (unreadQrOrdersCount === 0) {
      stopAllSounds();
    }
  }, [unreadQrOrdersCount]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission();
      }
    }
    return () => {
      stopAllSounds();
    };
  }, []);

  // Real-time double beep notification effect
  useEffect(() => {
    if (!currentUser) return;
    const activeBranchId = currentUser.branchId || (currentUser.branchIds && currentUser.branchIds[0]) || '';
    const activeQrOrders = orders.filter(o => o.branchId === activeBranchId && o.isQrOrder && o.status === 'new');
    const unnotified = activeQrOrders.filter(o => !notifiedOrderIds.includes(o.id));
    if (unnotified.length > 0) {
      const settings = getQrOrderingSettingsForBranch(currentUser.brandId || '', activeBranchId);
      if (settings && settings.enableSound !== false) {
        playConfiguredSound({
          type: settings.selectedSound || 'bell',
          customAudio: settings.customSoundAudio || undefined,
          enableRepetition: settings.repeatCount !== '1x',
          repeatCount: settings.repeatCount || '1x'
        });
      } else {
        playNotificationSound();
      }

      // Trigger native browser notification in background if allowed
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification('Pesanan QR Baru', {
            body: `Pesanan QR Baru masuk dari ${unnotified.map(o => o.customerName || 'Pelanggan').join(', ')}!`,
          });
        } catch (e) {
          console.warn("Native Notification failed:", e);
        }
      }

      triggerToast(`Pesanan QR Baru masuk dari ${unnotified.map(o => o.customerName || 'Pelanggan').join(', ')}!`);
      setNotifiedOrderIds(prev => [...prev, ...unnotified.map(o => o.id)]);
    }
  }, [orders, currentUser, notifiedOrderIds, getQrOrderingSettingsForBranch]);

  if (!currentUser) return null;

  // Branch filter for cashier
  const myBranchId = currentUser.branchId || (currentUser.branchIds && currentUser.branchIds[0]) || '';

  // Resolve Static QRIS Image based on fallback sequence (Branch -> Brand -> Global)
  const currentBranchObj = branches.find(b => b.id === myBranchId);
  const currentBrandObj = brands.find(b => b.id === (currentBranchObj?.brandId || currentUser?.brandId));
  const resolvedQRISImage = 
    (currentBranchObj?.receiptSettings?.qrisImage && currentBranchObj.receiptSettings.qrisImage.trim()) ||
    (currentBrandObj?.receiptSettings?.qrisImage && currentBrandObj.receiptSettings.qrisImage.trim()) ||
    (receiptSettings?.qrisImage && receiptSettings.qrisImage.trim()) ||
    '';

  const activeShift = shifts.find(s => s.id === currentUser.currentShiftId && s.status === 'open');

  // Filter products by active status and brand ID
  const activeProducts = products.filter(p => p.status === 'active' && p.brandId === currentUser.brandId);
  const categories = ['All', ...Array.from(new Set(activeProducts.map(p => p.category)))];

  const filteredProducts = activeProducts.filter(p => {
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Today's orders for cashier branch & brand (for dashboard stats)
  const myBranchOrders = orders.filter(o => 
    o.branchId === myBranchId && 
    o.brandId === currentUser.brandId &&
    o.timestamp.startsWith(todayDateStr)
  );

  // Filtered orders for transaction history view (must strictly match brand, branch, and retention)
  const filteredBranchOrders = orders.filter(o => {
    if (o.branchId !== myBranchId || o.brandId !== currentUser.brandId) return false;
    if (!isWithinRetention(o.timestamp)) return false;
    if (historyPaymentMethod !== 'all' && o.paymentMethod !== historyPaymentMethod) return false;
    if (historyDate && !o.timestamp.startsWith(historyDate)) return false;
    if (historySearch.trim()) {
      const searchLower = historySearch.toLowerCase();
      const matchesOrderNo = o.orderNo.toLowerCase().includes(searchLower);
      const matchesProduct = o.items.some(item => item.productName.toLowerCase().includes(searchLower));
      if (!matchesOrderNo && !matchesProduct) return false;
    }
    return true;
  });

  const totalCupsSold = myBranchOrders.reduce((acc, o) => {
    return acc + o.items.reduce((sum, item) => sum + item.qty, 0);
  }, 0);

  // Cart operations
  const handleOpenModifiers = (product: Product) => {
    setSelectedProduct(product);
    setSelectedVariant(product.variants[0] || null);
    setSelectedToppings([]);
    setItemNotes('');
    
    const initialChoices: { [groupId: string]: string[] } = {};
    if (product.variantGroupAssignments) {
      product.variantGroupAssignments.forEach(assign => {
        if (assign.defaultOptionId) {
          initialChoices[assign.groupId] = [assign.defaultOptionId];
        } else {
          const group = variantGroups.find(vg => vg.id === assign.groupId);
          if (group && group.options && group.options.length > 0) {
            if (assign.isRequired && group.selectionType === 'single') {
              initialChoices[assign.groupId] = [group.options[0].id];
            } else {
              initialChoices[assign.groupId] = [];
            }
          } else {
            initialChoices[assign.groupId] = [];
          }
        }
      });
    }
    setSelectedVgChoices(initialChoices);
  };

  const toggleTopping = (topping: ProductTopping) => {
    setSelectedToppings(prev => 
      prev.some(t => t.id === topping.id)
        ? prev.filter(t => t.id !== topping.id)
        : [...prev, topping]
    );
  };

  const handleSelectVgOption = (groupId: string, optionId: string, selectionType: 'single' | 'multiple', isRequired: boolean) => {
    setSelectedVgChoices(prev => {
      const current = prev[groupId] || [];
      if (selectionType === 'single') {
        if (current.includes(optionId)) {
          return {
            ...prev,
            [groupId]: isRequired ? [optionId] : []
          };
        } else {
          return {
            ...prev,
            [groupId]: [optionId]
          };
        }
      } else {
        if (current.includes(optionId)) {
          return {
            ...prev,
            [groupId]: current.filter(id => id !== optionId)
          };
        } else {
          return {
            ...prev,
            [groupId]: [...current, optionId]
          };
        }
      }
    });
  };

  // Check ingredient recipe availability before adding to cart
  const checkStockAvailability = (product: Product, qty: number, variantName: string, toppingsSelected: ProductTopping[]) => {
    // Collect all ingredients used in this action
    const needed: { [ingId: string]: number } = {};
    
    product.recipe.forEach(bom => {
      needed[bom.ingredientId] = (needed[bom.ingredientId] || 0) + (bom.qty * qty);
    });

    toppingsSelected.forEach(top => {
      if (top.ingredientId && top.qty) {
        needed[top.ingredientId] = (needed[top.ingredientId] || 0) + (top.qty * qty);
      }
    });

    // Check against current branch stock
    let unavailableName = '';
    Object.keys(needed).forEach(ingId => {
      const ing = ingredients.find(i => i.id === ingId);
      if (ing) {
        const available = ing.stocks[myBranchId] || 0;
        if (available < needed[ingId]) {
          unavailableName = ing.name;
        }
      }
    });

    return unavailableName;
  };

  const handleAddToCart = () => {
    if (!selectedProduct) return;

    // 1. Verify all required variant groups are selected
    let missingRequiredGroupName = '';
    if (selectedProduct.variantGroupAssignments) {
      selectedProduct.variantGroupAssignments.forEach(assign => {
        if (assign.isRequired) {
          const selections = selectedVgChoices[assign.groupId] || [];
          if (selections.length === 0) {
            const group = variantGroups.find(g => g.id === assign.groupId);
            if (group) {
              missingRequiredGroupName = group.name;
            }
          }
        }
      });
    }
    if (missingRequiredGroupName) {
      alert(`Pilihan variasi wajib "${missingRequiredGroupName}" belum dipilih!`);
      return;
    }

    // Check ingredients stock first
    const missingIngredient = checkStockAvailability(selectedProduct, 1, selectedVariant?.name || '', selectedToppings);
    if (missingIngredient) {
      alert(`Stok Bahan baku tidak cukup: "${missingIngredient}". Hubungi tim Gudang.`);
      return;
    }

    // 2. Calculate variant group price modifiers and collect selections
    let vgPriceModifier = 0;
    const itemVgChoices: { groupName: string; optionName: string; priceModifier: number }[] = [];
    Object.keys(selectedVgChoices).forEach(groupId => {
      const selectedOptionIds = selectedVgChoices[groupId] || [];
      const group = variantGroups.find(g => g.id === groupId);
      if (group && group.options) {
        selectedOptionIds.forEach(optId => {
          const opt = group.options.find(o => o.id === optId);
          if (opt) {
            vgPriceModifier += (opt.priceModifier || 0);
            itemVgChoices.push({
              groupName: group.name,
              optionName: opt.name,
              priceModifier: opt.priceModifier || 0
            });
          }
        });
      }
    });

    const price = selectedProduct.price + (selectedVariant ? selectedVariant.priceModifier : 0) + selectedToppings.reduce((acc, t) => acc + t.price, 0) + vgPriceModifier;
    
    // 3. Generate unique cart item ID
    const vgChoiceIdString = Object.keys(selectedVgChoices)
      .sort()
      .map(gId => `${gId}:${(selectedVgChoices[gId] || []).sort().join(',')}`)
      .join('|');
    const cartItemId = `${selectedProduct.id}-${selectedVariant?.name || 'none'}-${selectedToppings.map(t => t.id).sort().join(',')}-${vgChoiceIdString}`;

    const existingIndex = cart.findIndex(item => item.id === cartItemId);

    if (existingIndex > -1) {
      const updated = [...cart];
      updated[existingIndex].qty += 1;
      setCart(mergeCart(updated));
    } else {
      const newItem: OrderItem = {
        id: cartItemId,
        productId: selectedProduct.id,
        productName: selectedProduct.name,
        qty: 1,
        price,
        selectedVariant: selectedVariant?.name,
        selectedToppings: selectedToppings.map(t => ({ name: t.name, price: t.price })),
        selectedVariantOptions: itemVgChoices,
        notes: itemNotes.trim() || undefined
      };
      setCart(mergeCart([...cart, newItem]));
    }

    setSelectedProduct(null);
  };

  const updateCartQty = (id: string, delta: number) => {
    const item = cart.find(c => c.id === id);
    if (!item) return;

    const prod = products.find(p => p.id === item.productId);
    if (prod && delta > 0) {
      // Re-map toppings back to full topping definitions to check stock
      const toppingDefs = item.selectedToppings.map(t => prod.toppings.find(top => top.name === t.name)).filter(Boolean) as ProductTopping[];
      const missingIngredient = checkStockAvailability(prod, 1, item.selectedVariant || '', toppingDefs);
      if (missingIngredient) {
        alert(`Stok Bahan baku tidak cukup untuk menambah porsi: "${missingIngredient}"`);
        return;
      }
    }

    setCart(prev => {
      const updated = prev.map(c => {
        if (c.id === id) {
          const newQty = c.qty + delta;
          return newQty <= 0 ? null : { ...c, qty: newQty };
        }
        return c;
      }).filter(Boolean) as OrderItem[];
      return mergeCart(updated);
    });
  };

  const getCartTotal = () => {
    return cart.reduce((acc, item) => acc + (item.price * item.qty), 0);
  };

  const handleProcessCheckout = () => {
    if (cart.length === 0) return;
    setCart(prev => mergeCart(prev));
    setCheckoutStep('confirmation');
    setPaymentMethod(null);
    setCashPaid(0);
    setDiscountAmount(0);
    setCustomerName('');
    setOrderNotes('');
  };

  const handleSubmitOrder = () => {
    if (!paymentMethod) return;
    const finalTotal = getCartTotal() - discountAmount;
    if (paymentMethod === 'CASH' && cashPaid < finalTotal) {
      alert('Pembayaran tunai kurang dari total tagihan');
      return;
    }

    const order = addOrder(
      cart, 
      paymentMethod, 
      paymentMethod === 'CASH' ? cashPaid : undefined, 
      discountAmount,
      customerName.trim() || undefined,
      orderNotes.trim() || undefined
    );
    
    setCreatedOrder(order);
    setCart([]);
    setCheckoutStep('success');
  };

  if (showCloseShift) {
    return (
      <CloseShiftScreen 
        onBack={() => setShowCloseShift(false)}
        onShiftClosed={() => {
          setShowCloseShift(false);
          logout();
        }}
      />
    );
  }

  if (activeShift && activeShift.openingCash === undefined) {
    return (
      <div id="opening_shift_container" className="min-h-screen bg-[#F7F7F7] p-4 max-w-md mx-auto font-sans flex flex-col justify-between select-none">
        <div className="flex-1 flex flex-col justify-center py-6 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 bg-neutral-900 text-white rounded-[24px] flex items-center justify-center mx-auto shadow-md">
              <ClipboardList className="w-8 h-8" />
            </div>
            <h1 className="text-xl font-bold text-black tracking-tight mt-4">Mulai Shift Kerja Baru</h1>
            <p className="text-xs text-gray-500 font-medium max-w-[280px] mx-auto">
              Silakan masukkan nominal uang fisik yang ada di dalam laci kasir (Modal Kas Awal) saat ini untuk memulai transaksi pertama.
            </p>
          </div>

          <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm space-y-4">
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider text-center">
              Masukkan Modal Kas Awal (Rupiah)
            </label>
            
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 font-bold text-neutral-400 text-sm">Rp</span>
              <input 
                type="number" 
                value={openingCashInput || ''}
                onChange={e => setOpeningCashInput(Math.max(0, parseInt(e.target.value) || 0))}
                placeholder="misal: 300000"
                className="w-full pl-12 pr-4 py-3.5 bg-[#F7F7F7] border-0 rounded-2xl text-center text-lg font-bold text-black focus:ring-2 focus:ring-black focus:outline-none"
              />
            </div>

            {/* Quick Chips */}
            <div className="grid grid-cols-2 gap-2">
              {[100000, 200000, 300000, 500000].map(val => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setOpeningCashInput(val)}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all ${
                    openingCashInput === val 
                      ? 'bg-black text-white border-black' 
                      : 'bg-neutral-50 text-neutral-600 border-gray-200 hover:bg-neutral-100'
                  }`}
                >
                  Rp {val.toLocaleString('id-ID')}
                </button>
              ))}
            </div>
          </div>

          <p className="text-[10px] text-gray-400 text-center px-4 leading-normal">
            *Modal Kas Awal ini akan dicatat sebagai bagian dari shift aktif Anda dan akan otomatis dibawa ke dalam proses rekonsiliasi kas saat Anda menutup shift nanti.
          </p>
        </div>

        <div className="pb-6">
          <button
            onClick={() => {
              if (openingCashInput < 0) {
                alert('Modal kas awal tidak boleh kurang dari 0!');
                return;
              }
              updateOpeningCash(activeShift.id, openingCashInput);
            }}
            className="w-full py-4 bg-neutral-900 hover:bg-black text-white font-bold rounded-2xl text-sm transition-all shadow-md flex items-center justify-center gap-2"
          >
            <CheckCircle className="w-5 h-5" />
            <span>Konfirmasi & Mulai Shift</span>
          </button>
        </div>
      </div>
    );
  }

  const printOrderReceipt = (order: any) => {
    const activeReceipt = getReceiptSettingsForBranch(order.branchId || myBranchId);
    const targetBranch = branches.find(b => b.id === order.branchId);
    
    const iframe = document.createElement('iframe');
    iframe.style.position = 'absolute';
    iframe.style.width = '0px';
    iframe.style.height = '0px';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);
    
    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (!doc) return;
    
    // Format dates
    const dateStr = new Date(order.timestamp).toLocaleString('id-ID', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    
    // Create items rows
    const itemsHtml = order.items.map((item: any) => {
      let itemDetailsHtml = '';
      if (item.selectedVariant) {
        itemDetailsHtml += `<div class="item-subtext">Size: ${item.selectedVariant}</div>`;
      }
      if (item.selectedVariantOptions && item.selectedVariantOptions.length > 0) {
        const optionsStr = item.selectedVariantOptions.map((o: any) => o.optionName).join(', ');
        itemDetailsHtml += `<div class="item-subtext">Variasi: ${optionsStr}</div>`;
      }
      if (item.selectedToppings && item.selectedToppings.length > 0) {
        const toppingsStr = item.selectedToppings.map((t: any) => t.name).join(', ');
        itemDetailsHtml += `<div class="item-subtext">Topping: ${toppingsStr}</div>`;
      }
      if (item.notes) {
        itemDetailsHtml += `<div class="item-subtext font-italic">Notes: "${item.notes}"</div>`;
      }
      
      return `
        <div class="item-block">
          <div class="flex-row bold">
            <span>${item.qty}x ${item.productName}</span>
            <span>Rp ${(item.price * item.qty).toLocaleString('id-ID')}</span>
          </div>
          ${itemDetailsHtml}
        </div>
      `;
    }).join('');
    
    const discountHtml = (order.discount || 0) > 0 
      ? `<div class="flex-row">
           <span>Diskon Potongan:</span>
           <span>-Rp ${(order.discount || 0).toLocaleString('id-ID')}</span>
         </div>`
      : '';
      
    const cashDetailsHtml = order.paymentMethod === 'CASH'
      ? `<div class="flex-row">
           <span>Tunai Dibayar:</span>
           <span>Rp ${(order.cashPaid || 0).toLocaleString('id-ID')}</span>
         </div>
         <div class="flex-row bold">
           <span>Kembalian:</span>
           <span>Rp ${(order.change || 0).toLocaleString('id-ID')}</span>
         </div>`
      : '';

    const logoHtml = activeReceipt.logo 
      ? `<div class="logo-container">
           <img class="logo-img" src="${activeReceipt.logo}" referrerPolicy="no-referrer" />
         </div>` 
      : '';

    const headerHtml = activeReceipt.header 
      ? `<p class="text-center italic" style="font-size: 10px; margin-top: 2px; margin-bottom: 5px;">${activeReceipt.header}</p>` 
      : '';

    const qrisInfoHtml = (order.paymentMethod === 'QRIS' && activeReceipt.qrisInfo)
      ? `<p class="text-center font-mono" style="font-size: 10px; margin-top: 5px; margin-bottom: 5px;">${activeReceipt.qrisInfo}</p>`
      : '';

    const content = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Cetak Struk - ${order.orderNo}</title>
        <style>
          @page {
            size: auto;
            margin: 0mm;
          }
          * {
            box-sizing: border-box;
          }
          body {
            font-family: 'Courier New', Courier, monospace;
            font-size: 12px;
            line-height: 1.3;
            width: 100%;
            max-width: 80mm; /* Standard max thermal width */
            margin: 0 auto;
            padding: 8mm 4mm;
            color: #000;
            background-color: #fff;
          }
          @media print {
            body {
              max-width: 100%;
              padding: 2mm;
            }
          }
          .text-center { text-align: center; }
          .bold { font-weight: bold; }
          .italic { font-style: italic; }
          .divider {
            border-top: 1px dashed #000;
            margin: 8px 0;
          }
          .flex-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 2px;
          }
          .logo-container {
            display: flex;
            justify-content: center;
            margin-bottom: 6px;
          }
          .logo-img {
            width: 48px;
            height: 48px;
            border-radius: 50%;
            object-fit: cover;
          }
          .item-block {
            margin-bottom: 6px;
          }
          .item-subtext {
            font-size: 10px;
            padding-left: 12px;
            color: #444;
          }
          .font-italic {
            font-style: italic;
          }
        </style>
      </head>
      <body>
        <div class="receipt-container">
          ${logoHtml}
          <h3 class="text-center bold" style="margin: 0; font-size: 14px; text-transform: uppercase;">${activeReceipt.businessName}</h3>
          ${headerHtml}
          <p class="text-center bold" style="margin: 2px 0; text-transform: uppercase;">${activeReceipt.branchName || targetBranch?.name || ''}</p>
          <p class="text-center" style="margin: 2px 0; font-size: 10px; line-height: 1.2;">
            ${activeReceipt.address || targetBranch?.location || ''}
            ${(activeReceipt.phone || targetBranch?.phone) ? `<br/>Telp: ${activeReceipt.phone || targetBranch?.phone}` : ''}
          </p>
          
          <div class="divider"></div>
          
          <div class="flex-row">
            <span>No. Nota:</span>
            <span class="bold">${order.orderNo}</span>
          </div>
          <div class="flex-row">
            <span>Tanggal:</span>
            <span>${dateStr}</span>
          </div>
          <div class="flex-row">
            <span>Kasir:</span>
            <span>${order.cashierName}</span>
          </div>
          ${order.customerName ? `
          <div class="flex-row">
            <span>Pelanggan:</span>
            <span class="bold">${order.customerName}</span>
          </div>` : ''}
          ${order.notes ? `
          <div class="flex-row">
            <span>Catatan:</span>
            <span class="bold" style="max-width: 70%; text-align: right;">"${order.notes}"</span>
          </div>` : ''}
          
          <div class="divider"></div>
          
          <div style="margin: 6px 0;">
            ${itemsHtml}
          </div>
          
          <div class="divider"></div>
          
          <div class="flex-row">
            <span>Subtotal:</span>
            <span>Rp ${(order.subtotal || 0).toLocaleString('id-ID')}</span>
          </div>
          ${discountHtml}
          <div class="flex-row bold" style="font-size: 13px; margin-top: 4px;">
            <span>TOTAL AKHIR:</span>
            <span>Rp ${(order.total || 0).toLocaleString('id-ID')}</span>
          </div>
          
          <div class="divider"></div>
          
          <div class="flex-row">
            <span>Metode Bayar:</span>
            <span class="bold">${order.paymentMethod === 'QRIS' ? 'STATIC QRIS' : 'TUNAI (CASH)'}</span>
          </div>
          ${cashDetailsHtml}
          ${qrisInfoHtml}
          
          <div class="divider"></div>
          
          <p class="text-center font-bold" style="margin: 8px 0 0 0; text-transform: uppercase; font-size: 11px;">${activeReceipt.footer || 'TERIMA KASIH'}</p>
        </div>
        
        <script>
          window.addEventListener('load', () => {
            setTimeout(() => {
              window.print();
              setTimeout(() => {
                window.frameElement.parentNode.removeChild(window.frameElement);
              }, 1000);
            }, 300);
          });
        </script>
      </body>
      </html>
    `;
    
    doc.open();
    doc.write(content);
    doc.close();
  };

  const shareOrderReceipt = async (order: any, type: 'checkout' | 'reprint') => {
    const targetId = type === 'checkout' ? 'checkout-receipt-paper' : 'reprint-receipt-paper';
    const element = document.getElementById(targetId);
    if (!element) {
      triggerToast("Elemen struk tidak ditemukan!");
      return;
    }

    // Temporarily substitute unsupported oklch color declarations in document styles
    // to prevent html2canvas parsing errors.
    const styleElements = Array.from(document.querySelectorAll('style'));
    const originalStyles = styleElements.map(el => ({ el, text: el.textContent }));

    styleElements.forEach(el => {
      if (el.textContent && el.textContent.includes('oklch')) {
        el.textContent = el.textContent.replace(/oklch\([^)]+\)/g, 'rgb(100, 100, 100)');
      }
    });

    try {
      triggerToast("Menyiapkan dokumen struk...");
      
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });

      const imgData = canvas.toDataURL('image/png');
      const pdfWidth = 80;
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [pdfWidth, pdfHeight]
      });
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      const pdfBlob = pdf.output('blob');
      const pdfFile = new File([pdfBlob], `receipt-${order.orderNo}.pdf`, { type: 'application/pdf' });

      const downloadFileFallback = () => {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(pdfBlob);
        link.download = `receipt-${order.orderNo}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        triggerToast("Struk berhasil diunduh sebagai PDF!");
      };

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          files: [pdfFile],
          title: `Struk Belanja ${order.orderNo}`,
          text: `Berikut adalah struk belanja Anda untuk order nomor ${order.orderNo}`
        });
        triggerToast("Struk berhasil dibagikan!");
      } else {
        downloadFileFallback();
      }
    } catch (error) {
      console.error("Failed to share/download receipt:", error);
      triggerToast("Gagal memproses sharing struk.");
    } finally {
      // Restore original styles
      originalStyles.forEach(({ el, text }) => {
        el.textContent = text;
      });
    }
  };

  return (
    <div id="cashier_container" className="min-h-screen bg-[#F7F7F7] pb-24 max-w-md mx-auto relative font-sans flex flex-col justify-between select-none">
      
      {/* 1. Main Screens based on Active Tab */}
      <div className="flex-1 p-4 overflow-y-auto">
        <TenantAnnouncementBanner />

        {/* ================= TAB 1: HOME ================= */}
        {activeTab === 'home' && (
          <div className="space-y-4">
            
            {/* Header / Greeting */}
            <div className="flex items-center justify-between pt-2">
              <div>
                <h1 className="text-xl font-bold text-black tracking-tight">Halo, {currentUser.name}!</h1>
                <p className="text-xs text-gray-500 font-medium">Kasir • Shift Aktif Anda Sedang Berjalan</p>
              </div>
              <div className="relative w-11 h-11 rounded-full overflow-hidden border border-gray-200">
                <img src={currentUser.avatar} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              </div>
            </div>

            {/* Quick Stats Card (No Revenue or Cash amounts to preserve blind counts) */}
            <div className="bg-black text-white rounded-[24px] p-6 shadow-sm relative overflow-hidden">
              <div className="absolute right-[-20px] top-[-20px] w-40 h-40 rounded-full bg-white/5 blur-xl"></div>
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">Aktivitas Operasional Hari Ini</span>
              <h2 className="text-2xl font-bold mt-1 tracking-tight">{myBranchOrders.length} Transaksi</h2>
              
              <div className="grid grid-cols-2 gap-4 mt-6 pt-4 border-t border-white/10 text-xs">
                <div>
                  <span className="text-neutral-400 block">Total Item Terjual</span>
                  <span className="font-semibold mt-0.5 block text-white">{totalCupsSold} Cup / Porsi</span>
                </div>
                <div>
                  <span className="text-neutral-400 block">Status Presensi</span>
                  <span className="font-semibold mt-0.5 text-green-400 block flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" /> Hadir
                  </span>
                </div>
              </div>
            </div>

            {/* Large Start Action Button */}
            <button 
              onClick={() => setActiveTab('pos')}
              className="w-full py-6 bg-white hover:bg-neutral-50 border border-gray-100 rounded-[24px] shadow-sm flex flex-col items-center justify-center gap-1.5 transition active:scale-[0.99] group"
            >
              <div className="p-3 bg-neutral-900 text-white rounded-2xl group-hover:scale-105 transition">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <span className="text-sm font-semibold text-black mt-2">Mulai Transaksi Baru</span>
              <p className="text-[10px] text-gray-400 font-medium">Point of Sale (POS) Kasir Mandiri</p>
            </button>

            {/* Shift Tracker Card */}
            <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-black flex items-center gap-1.5">
                  <ClipboardList className="w-4 h-4 text-gray-500" /> Informasi Shift Kerja
                </span>
                <span className="px-2 py-0.5 bg-green-50 text-green-700 text-[9px] font-bold rounded-full uppercase border border-green-100">
                  Aktif
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-neutral-50 p-3 rounded-xl">
                  <span className="text-[10px] text-gray-400 font-semibold block">MULAI KERJA</span>
                  <span className="font-bold text-black mt-1 block">
                    {activeShift ? new Date(activeShift.startTime).toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'}) : '--:--'} WITA
                  </span>
                </div>
                <div className="bg-neutral-50 p-3 rounded-xl">
                  <span className="text-[10px] text-gray-400 font-semibold block">MODAL KAS AWAL</span>
                  <span className="font-bold text-black mt-1 block">
                    Rp {activeShift?.openingCash ? activeShift.openingCash.toLocaleString('id-ID') : '0'}
                  </span>
                </div>
              </div>

              <button 
                onClick={() => setShowCloseShift(true)}
                className="w-full py-3.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-2 border border-red-100"
              >
                <LogOut className="w-4 h-4" />
                <span>Akhiri Shift (Serah Terima Kas)</span>
              </button>
            </div>

          </div>
        )}

        {/* ================= TAB 2: POS TERMINAL ================= */}
        {activeTab === 'pos' && (
          <div className="space-y-4">
            
            {/* Search and Category Filter */}
            <div className="sticky top-0 bg-[#F7F7F7] pt-2 pb-2 z-10 space-y-3">
              <div className="flex gap-2 items-center">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400" />
                  <input 
                    type="text" 
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Cari Menu Minuman..."
                    className="w-full pl-11 pr-8 py-3 bg-white border border-gray-100 rounded-2xl text-xs font-semibold text-black placeholder-gray-400 shadow-sm focus:ring-1 focus:ring-black focus:outline-none"
                  />
                  {searchQuery && (
                    <button 
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black text-xs font-bold"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>

              {/* Horizontal Categories */}
              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar -mx-4 px-4">
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 rounded-full text-xs font-bold transition whitespace-nowrap ${
                      selectedCategory === cat 
                        ? 'bg-black text-white' 
                        : 'bg-white text-gray-500 hover:bg-gray-50 border border-gray-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Product Grid Layout */}
            <div className="grid grid-cols-2 gap-3">
              {filteredProducts.map(p => {
                // Calculate actual stock indicator
                const lowestIngredientStock = p.recipe.reduce((min, bom) => {
                  const ing = ingredients.find(i => i.id === bom.ingredientId);
                  if (ing) {
                    const branchStock = ing.stocks[myBranchId] || 0;
                    const possibleCups = Math.floor(branchStock / bom.qty);
                    return Math.min(min, possibleCups);
                  }
                  return min;
                }, 999);

                const isOutOfStock = lowestIngredientStock <= 0;

                return (
                  <button
                    key={p.id}
                    onClick={() => !isOutOfStock && handleOpenModifiers(p)}
                    className={`bg-white rounded-[20px] p-3 text-left border border-gray-100 shadow-sm flex flex-col justify-between transition relative ${
                      isOutOfStock ? 'opacity-50 cursor-not-allowed' : 'hover:scale-[1.01] active:scale-[0.99]'
                    }`}
                  >
                    <div className="w-full aspect-[4/3] rounded-xl overflow-hidden bg-neutral-100 mb-2 relative">
                      <img src={p.image || DEFAULT_PRODUCT_PLACEHOLDER} alt={p.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      
                      {lowestIngredientStock <= 3 && lowestIngredientStock > 0 && (
                        <div className="absolute top-2 left-2 px-2 py-0.5 bg-amber-500 text-white text-[8px] font-bold rounded-full">
                          Sisa {lowestIngredientStock} porsi
                        </div>
                      )}
                      {isOutOfStock && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                          <span className="text-[10px] text-white font-bold bg-red-600 px-2 py-0.5 rounded-full uppercase">Stok Habis</span>
                        </div>
                      )}
                    </div>

                    <div>
                      <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">{p.category}</span>
                      <h3 className="text-xs font-semibold text-black mt-0.5 line-clamp-1">{p.name}</h3>
                      <span className="text-xs font-bold text-black mt-1 block">Rp {(p.price || 0).toLocaleString('id-ID')}</span>
                    </div>

                    {!isOutOfStock && (
                      <div className="absolute bottom-3 right-3 p-1.5 bg-neutral-900 text-white rounded-lg shadow-sm">
                        <Plus className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Floating Mini Cart Drawer if items added */}
            {cart.length > 0 && (
              <div className="fixed bottom-[74px] left-4 right-4 max-w-[416px] md:mx-auto bg-white rounded-[24px] p-4 border border-gray-200 shadow-[0_10px_40px_rgba(0,0,0,0.15)] space-y-3 z-30 transition-all duration-300">
                {/* Header (always visible, handles toggle) */}
                <div 
                  onClick={() => setIsCartExpanded(!isCartExpanded)}
                  className="flex justify-between items-center text-xs cursor-pointer select-none"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-black text-white flex items-center justify-center text-[10px] font-bold">
                      {cart.reduce((acc, c) => acc + c.qty, 0)}
                    </div>
                    <div>
                      <span className="font-bold text-black block">Keranjang Belanja</span>
                      <span className="text-[10px] text-gray-400 font-medium">Rp {(getCartTotal() || 0).toLocaleString('id-ID')} • Klik untuk {isCartExpanded ? 'tutup detail' : 'lihat detail'}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        setDeleteConfirm({
                          isOpen: true,
                          itemName: 'Seluruh Isi Keranjang',
                          itemType: 'Keranjang',
                          itemDescription: 'Tindakan ini akan mengosongkan seluruh item pesanan aktif yang telah Anda masukkan ke dalam keranjang.',
                          onConfirm: () => {
                            setCart([]);
                          }
                        });
                      }} 
                      className="text-gray-400 hover:text-red-500 p-1"
                      title="Kosongkan Keranjang"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <span className="text-xs text-neutral-500 font-bold bg-neutral-100 px-2.5 py-1 rounded-lg">
                      {isCartExpanded ? 'Sembunyikan' : 'Buka'}
                    </span>
                  </div>
                </div>

                {/* Cart Items list (scrollable) - visible only when expanded */}
                {isCartExpanded && (
                  <div className="max-h-40 overflow-y-auto space-y-2.5 pr-1 divide-y divide-gray-100 pt-2 border-t border-gray-100">
                    {cart.map(item => (
                      <div key={item.id} className="flex justify-between items-center pt-2 text-xs">
                        <div className="flex-1 min-w-0 pr-2">
                          <span className="font-semibold text-black block truncate">{item.productName}</span>
                          <span className="text-[9px] text-gray-400 font-medium block">
                            {item.selectedVariant}
                            {item.selectedVariantOptions && item.selectedVariantOptions.length > 0 && ` | ${item.selectedVariantOptions.map(o => o.optionName).join(', ')}`}
                            {item.selectedToppings.length > 0 ? ` + ${item.selectedToppings.map(t => t.name).join(', ')}` : ''}
                          </span>
                          {item.notes && <span className="text-[9px] italic text-amber-600 block truncate">"{item.notes}"</span>}
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <button 
                            onClick={() => updateCartQty(item.id, -1)}
                            className="p-1 hover:bg-neutral-100 rounded-lg"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-bold text-xs">{item.qty}</span>
                          <button 
                            onClick={() => updateCartQty(item.id, 1)}
                            className="p-1 hover:bg-neutral-100 rounded-lg"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Footer Controls (always visible) */}
                <div className="pt-2.5 border-t border-gray-100 flex justify-between items-center">
                  <div>
                    <span className="text-[9px] text-gray-400 font-bold block">TOTAL TAGIHAN</span>
                    <span className="text-sm font-black text-green-700">Rp {(getCartTotal() || 0).toLocaleString('id-ID')}</span>
                  </div>
                  
                  <button
                    onClick={handleProcessCheckout}
                    className="px-6 py-3 bg-black hover:bg-neutral-950 active:scale-95 text-white text-xs font-bold rounded-xl transition shadow-md"
                  >
                    Lanjut Bayar
                  </button>
                </div>
              </div>
            )}

          </div>
        )}

        {/* ================= TAB 3: TRANSACTION & SHIFT HISTORY ================= */}
        {activeTab === 'history' && (
          <div className="space-y-4 pb-24">
            <div className="pt-1">
              <h1 className="text-xl font-bold text-black tracking-tight">Riwayat & Laporan</h1>
              <p className="text-xs text-gray-500 font-semibold">Tinjau transaksi dan riwayat shift di cabang Anda</p>
            </div>

            {/* Segmented Controller Toggle */}
            <div className="flex bg-[#F0F0F0] p-1 rounded-2xl border border-gray-100">
              <button
                type="button"
                onClick={() => setHistoryTab('transactions')}
                className={`flex-1 py-2.5 text-center text-xs font-bold rounded-xl transition-all ${
                  historyTab === 'transactions'
                    ? 'bg-white text-black shadow-sm'
                    : 'text-neutral-500 hover:text-black'
                }`}
              >
                Riwayat Transaksi
              </button>
              <button
                type="button"
                onClick={() => setHistoryTab('orders')}
                className={`flex-1 py-2.5 text-center text-xs font-bold rounded-xl transition-all relative ${
                  historyTab === 'orders'
                    ? 'bg-white text-black shadow-sm'
                    : 'text-neutral-500 hover:text-black'
                }`}
              >
                <span className="flex items-center justify-center gap-1">
                  <QrCode className="w-3.5 h-3.5" />
                  Pesanan QR
                </span>
                {unreadQrOrdersCount > 0 && (
                  <span className="absolute -top-1.5 -right-1 bg-red-500 text-white text-[9px] font-black w-5 h-5 rounded-full flex items-center justify-center animate-bounce shadow-xs">
                    {unreadQrOrdersCount}
                  </span>
                )}
              </button>
            </div>

            {historyTab === 'transactions' ? (
              <>
                {/* Filter Panel */}
                <div className="bg-white rounded-[24px] p-4 border border-gray-100 shadow-xs space-y-3">
                  {/* Keyword Search */}
                  <div className="relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                      type="text" 
                      value={historySearch}
                      onChange={e => setHistorySearch(e.target.value)}
                      placeholder="Cari No. Nota atau nama produk..."
                      className="w-full pl-10 pr-3 py-2.5 bg-neutral-50 border border-gray-100 rounded-xl text-xs font-semibold text-black placeholder-gray-400 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {/* Date Picker */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-[9px] text-gray-400 font-bold uppercase">Tanggal</label>
                        {historyDate && (
                          <button 
                            type="button" 
                            onClick={() => setHistoryDate('')} 
                            className="text-[9px] text-blue-600 font-bold hover:underline"
                          >
                            Semua
                          </button>
                        )}
                      </div>
                      <input 
                        type="date"
                        value={historyDate}
                        onChange={e => setHistoryDate(e.target.value)}
                        className="w-full p-2 bg-neutral-50 border border-gray-100 rounded-xl font-semibold text-black focus:outline-none"
                      />
                    </div>

                    {/* Payment Method Select */}
                    <div>
                      <label className="block text-[9px] text-gray-400 font-bold uppercase mb-1">Metode Bayar</label>
                      <select
                        value={historyPaymentMethod}
                        onChange={e => setHistoryPaymentMethod(e.target.value as any)}
                        className="w-full p-2 bg-neutral-50 border border-gray-100 rounded-xl font-bold text-neutral-800 focus:outline-none"
                      >
                        <option value="all">Semua</option>
                        <option value="CASH">Cash / Tunai</option>
                        <option value="QRIS">Static QRIS</option>
                      </select>
                    </div>
                  </div>
                </div>

                {filteredBranchOrders.length === 0 ? (
                  <div className="bg-white rounded-[24px] p-8 text-center border border-gray-100 shadow-sm flex flex-col items-center justify-center">
                    <div className="w-12 h-12 bg-neutral-50 rounded-2xl flex items-center justify-center mb-3">
                      <History className="w-6 h-6 text-gray-300" />
                    </div>
                    <h3 className="text-sm font-semibold text-black">Tidak Ada Hasil</h3>
                    <p className="text-xs text-gray-400 mt-1 max-w-[200px]">Ubah filter atau masukkan kata kunci pencarian lain.</p>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {groupOrdersByDay(filteredBranchOrders).map(group => (
                      <div key={group.dateKey} className="space-y-2">
                        {/* Minimal Date Divider Header */}
                        <div className="sticky top-0 z-10 bg-[#F7F7F7]/95 backdrop-blur-md py-2 flex items-center gap-3">
                          <span className="text-xs font-extrabold text-neutral-500 uppercase tracking-wider shrink-0 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                            {group.dayLabel}
                          </span>
                          <div className="h-px bg-neutral-200/80 flex-1"></div>
                        </div>

                        {/* Transactions List */}
                        <div className="space-y-2">
                          {group.orders.map(o => (
                            <button
                              key={o.id}
                              onClick={() => setReceiptOrder(o)}
                              className="w-full bg-white rounded-[20px] p-4 text-left border border-gray-100 shadow-xs flex justify-between items-center hover:bg-neutral-50 transition"
                            >
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-bold text-black">{o.orderNo}</span>
                                  <span className={`px-1.5 py-0.5 text-[8px] font-bold rounded-full ${
                                    o.paymentMethod === 'CASH' ? 'bg-amber-50 text-amber-700 border border-amber-100' : 'bg-green-50 text-green-700 border border-green-100'
                                  }`}>
                                    {o.paymentMethod}
                                  </span>
                                </div>
                                <span className="text-[10px] text-gray-400 font-semibold block mt-1">
                                  {new Date(o.timestamp).toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'})} WITA • {o.items.reduce((acc, i) => acc + i.qty, 0)} Item
                                </span>
                              </div>

                              <div className="text-right">
                                <span className="text-xs font-bold text-black block">Rp {(o.total || 0).toLocaleString('id-ID')}</span>
                                <span className="text-[9px] text-green-600 font-bold uppercase tracking-wider mt-0.5 block">Selesai</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              /* ================= REAL-TIME QR ORDERS SECTION ================= */
              <div className="space-y-4">
                {/* 1. Collapsible QR Code Generator */}
                <div className="bg-white rounded-[24px] border border-gray-100 shadow-xs overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowQrGenSection(!showQrGenSection)}
                    className="w-full p-4 flex justify-between items-center bg-neutral-50 hover:bg-neutral-100/50 transition text-left"
                  >
                    <div>
                      <h3 className="text-xs font-bold text-black flex items-center gap-1.5">
                        <QrCode className="w-4 h-4 text-emerald-600" />
                        Pusat QR Code Meja & Cabang
                      </h3>
                      <p className="text-[10px] text-gray-400 font-semibold mt-0.5">Generate QR Code untuk diletakkan di meja / konter</p>
                    </div>
                    <span className="text-xs font-bold text-gray-400">
                      {showQrGenSection ? 'Tutup' : 'Buka'}
                    </span>
                  </button>

                  {showQrGenSection && (
                    <div className="p-4 border-t border-gray-50/50 space-y-3.5 bg-white">
                      <div>
                        <label className="block text-[10px] text-gray-400 font-bold uppercase mb-1">
                          Nomor Meja Pelanggan (Opsional)
                        </label>
                        <input
                          type="text"
                          value={qrTableInput}
                          onChange={e => setQrTableInput(e.target.value)}
                          placeholder="Contoh: 01, 12, VIP (kosongkan untuk konter)"
                          className="w-full px-3 py-2.5 bg-neutral-50 border border-gray-100 rounded-xl text-xs font-semibold text-black placeholder-gray-400 focus:outline-none"
                        />
                      </div>

                      {(() => {
                        const targetUrl = `${window.location.origin}/?brandId=${currentUser.brandId}&branchId=${myBranchId}${qrTableInput.trim() ? `&table=${encodeURIComponent(qrTableInput.trim())}` : ''}`;
                        const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(targetUrl)}`;

                        return (
                          <div className="flex flex-col items-center bg-neutral-50 p-4 rounded-2xl border border-gray-100/60 text-center">
                            <img
                              src={qrApiUrl}
                              alt="Branch QR Code"
                              className="w-40 h-40 rounded-xl shadow-xs border border-white bg-white p-2.5"
                              referrerPolicy="no-referrer"
                            />
                            <p className="text-[10px] font-bold text-black mt-3">
                              {qrTableInput.trim() ? `QR CODE MEJA ${qrTableInput.toUpperCase()}` : 'QR CODE UTAMA CABANG'}
                            </p>
                            <p className="text-[9px] font-mono text-gray-400 mt-1 max-w-[280px] break-all bg-white px-2 py-1 rounded-md border border-gray-100">
                              {targetUrl}
                            </p>
                            
                            <button
                              type="button"
                              onClick={() => {
                                const printWindow = window.open('', '_blank');
                                if (printWindow) {
                                  printWindow.document.write(`
                                    <html>
                                      <head>
                                        <title>Print QR Code - Meja ${qrTableInput || 'Utama'}</title>
                                        <style>
                                          body { font-family: sans-serif; text-align: center; padding: 40px; }
                                          .card { border: 2px solid #000; border-radius: 20px; padding: 30px; display: inline-block; }
                                          h1 { margin-bottom: 5px; }
                                          h2 { margin-top: 0; color: #666; font-size: 16px; }
                                          img { width: 250px; height: 250px; }
                                        </style>
                                      </head>
                                      <body>
                                        <div class="card">
                                          <h1>BOS Minuman</h1>
                                          <h2>Cabang: ${branches.find(b => b.id === myBranchId)?.name || 'Utama'}</h2>
                                          <img src="${qrApiUrl}" />
                                          <h1 style="font-size: 32px; margin-top: 20px;">${qrTableInput ? `MEJA ${qrTableInput.toUpperCase()}` : 'SCAN UNTUK ORDER'}</h1>
                                          <p style="font-size: 10px; color: #999; margin-top: 15px;">Silakan scan QR Code di atas untuk memesan menu favorit Anda secara instan.</p>
                                        </div>
                                        <script>window.onload = function() { window.print(); }</script>
                                      </body>
                                    </html>
                                  `);
                                  printWindow.document.close();
                                }
                              }}
                              className="mt-3.5 px-4 py-2.5 bg-black hover:bg-neutral-800 text-white text-[11px] font-bold rounded-xl transition flex items-center gap-1.5 shadow-xs"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              Cetak QR Code
                            </button>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>

                {/* 2. Filters & Status Selector */}
                <div className="bg-white rounded-[24px] p-4 border border-gray-100 shadow-xs space-y-3">
                  <div className="relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={qrSearch}
                      onChange={e => setQrSearch(e.target.value)}
                      placeholder="Cari No. Pesanan atau nama pelanggan..."
                      className="w-full pl-10 pr-3 py-2.5 bg-neutral-50 border border-gray-100 rounded-xl text-xs font-semibold text-black placeholder-gray-400 focus:outline-none"
                    />
                  </div>

                  {/* Horizontal Scrollable Status Badges */}
                  <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                    {[
                      { id: 'all', label: 'Semua' },
                      { id: 'new', label: 'Baru 🔔' },
                      { id: 'active', label: 'Proses ✨' },
                      { id: 'completed', label: 'Selesai ✓' },
                      { id: 'cancelled', label: 'Batal ✕' }
                    ].map(tab => {
                      const count = tab.id === 'all' 
                        ? orders.filter(o => o.branchId === myBranchId && o.isQrOrder).length
                        : tab.id === 'new'
                          ? orders.filter(o => o.branchId === myBranchId && o.isQrOrder && o.status === 'new').length
                          : tab.id === 'active'
                            ? orders.filter(o => o.branchId === myBranchId && o.isQrOrder && ['accepted', 'preparing', 'ready'].includes(o.status)).length
                            : tab.id === 'completed'
                              ? orders.filter(o => o.branchId === myBranchId && o.isQrOrder && o.status === 'completed').length
                              : orders.filter(o => o.branchId === myBranchId && o.isQrOrder && (o.status === 'cancelled' || o.status === 'cancelled_by_customer')).length;

                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setQrStatusFilter(tab.id as any)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
                            qrStatusFilter === tab.id
                              ? 'bg-neutral-900 text-white shadow-xs'
                              : 'bg-neutral-50 text-neutral-500 hover:text-black'
                          }`}
                        >
                          {tab.label} ({count})
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. QR Orders List */}
                {(() => {
                  const sortedQrOrders = orders
                    .filter(o => o.branchId === myBranchId && o.isQrOrder)
                    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

                  const filteredQrOrders = sortedQrOrders.filter(o => {
                    const isCompletedOrCancelled = o.status === 'completed' || o.status === 'cancelled' || o.status === 'cancelled_by_customer';
                    if (isCompletedOrCancelled && !isWithinRetention(o.timestamp)) return false;

                    const matchesSearch = o.orderNo.toLowerCase().includes(qrSearch.toLowerCase()) ||
                                          (o.customerName || '').toLowerCase().includes(qrSearch.toLowerCase());
                    if (!matchesSearch) return false;

                    if (qrStatusFilter === 'all') return true;
                    if (qrStatusFilter === 'new') return o.status === 'new';
                    if (qrStatusFilter === 'active') return ['accepted', 'preparing', 'ready'].includes(o.status);
                    if (qrStatusFilter === 'completed') return o.status === 'completed';
                    if (qrStatusFilter === 'cancelled') return o.status === 'cancelled' || o.status === 'cancelled_by_customer';
                    return true;
                  });

                  if (filteredQrOrders.length === 0) {
                    return (
                      <div className="bg-white rounded-[24px] p-8 text-center border border-gray-100 shadow-sm flex flex-col items-center justify-center">
                        <div className="w-12 h-12 bg-neutral-50 rounded-2xl flex items-center justify-center mb-3">
                          <History className="w-6 h-6 text-gray-300" />
                        </div>
                        <h3 className="text-sm font-semibold text-black">Tidak Ada Pesanan QR</h3>
                        <p className="text-xs text-gray-400 mt-1 max-w-[200px]">Belum ada pesanan masuk yang sesuai dengan filter saat ini.</p>
                      </div>
                    );
                  }

                  const getMinutesAgo = (isoString: string) => {
                    const diffMs = Date.now() - new Date(isoString).getTime();
                    const mins = Math.floor(diffMs / 60000);
                    if (mins < 1) return 'Baru saja';
                    return `${mins} mnt lalu`;
                  };

                  const qrGroups = groupOrdersByDay(filteredQrOrders);

                  return (
                    <div className="space-y-5 pb-8">
                      {qrGroups.map(group => (
                        <div key={group.dateKey} className="space-y-2">
                          {/* Minimal Date Divider Header for QR Orders */}
                          <div className="sticky top-0 z-10 bg-[#F7F7F7]/95 backdrop-blur-md py-2 flex items-center gap-3">
                            <span className="text-xs font-extrabold text-neutral-500 uppercase tracking-wider shrink-0 flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                              {group.dayLabel}
                            </span>
                            <div className="h-px bg-neutral-200/80 flex-1"></div>
                          </div>

                          <div className="space-y-3">
                            {group.orders.map(o => {
                              const minsAgoStr = getMinutesAgo(o.timestamp);
                              const isUnread = o.status === 'new' && !openedOrderIds.includes(o.id);

                        return (
                          <div
                            key={o.id}
                            onClick={() => {
                              if (o.status === 'new') {
                                markQrOrderAsOpened(o.id);
                              }
                            }}
                            className={`rounded-[24px] p-4.5 border transition shadow-xs space-y-3.5 relative overflow-hidden cursor-pointer ${
                              o.status === 'new'
                                ? isUnread
                                  ? 'border-amber-400 bg-amber-50/25 shadow-md hover:bg-amber-50/30'
                                  : 'border-gray-200 bg-neutral-50/40 hover:border-gray-300 hover:bg-neutral-50/60'
                                : o.status === 'ready'
                                  ? 'border-emerald-400/80 bg-emerald-50/5 animate-pulse-slow border-dashed'
                                  : 'border-gray-100 bg-white hover:border-gray-200'
                            }`}
                          >
                            {/* Card Status Banner Strip */}
                            <div className={`absolute top-0 inset-x-0 h-1 ${
                              o.status === 'new' ? 'bg-amber-400' :
                              o.status === 'accepted' ? 'bg-sky-400' :
                              o.status === 'preparing' ? 'bg-purple-400' :
                              o.status === 'ready' ? 'bg-emerald-500' :
                              o.status === 'completed' ? 'bg-neutral-300' :
                              'bg-red-400'
                            }`} />

                            {/* Card Header */}
                            <div className="flex justify-between items-start pt-1">
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-xs font-black text-black">{o.orderNo}</span>
                                  {isUnread && (
                                    <span className="px-2 py-0.5 text-[9px] font-extrabold rounded-lg bg-red-500 text-white animate-pulse shadow-xs shrink-0 tracking-wide">
                                      BARU
                                    </span>
                                  )}
                                  {o.tableNumber ? (
                                    <span className="px-2 py-0.5 text-[9px] font-black rounded-lg bg-emerald-600 text-white shadow-xs">
                                      MEJA {o.tableNumber}
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 text-[9px] font-black rounded-lg bg-neutral-900 text-white shadow-xs">
                                      TAKE AWAY
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs font-bold text-neutral-800 mt-1">
                                  Pelanggan: <span className="font-semibold text-black">{o.customerName || 'Anonim'}</span>
                                </p>
                              </div>

                              <div className="text-right">
                                <span className="text-[10px] text-gray-400 font-bold block">{minsAgoStr}</span>
                                <span className={`inline-block px-2 py-0.5 rounded-full text-[8px] font-extrabold uppercase mt-1 tracking-wider ${
                                  o.status === 'new' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                                  o.status === 'accepted' ? 'bg-sky-100 text-sky-800 border border-sky-200' :
                                  o.status === 'preparing' ? 'bg-purple-100 text-purple-800 border border-purple-200' :
                                  o.status === 'ready' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                                  o.status === 'completed' ? 'bg-neutral-100 text-neutral-600 border border-neutral-200' :
                                  o.status === 'cancelled_by_customer' ? 'bg-red-50 text-red-600 border border-red-200' :
                                  'bg-red-100 text-red-800 border border-red-200'
                                }`}>
                                  {o.status === 'new' ? 'Menunggu' :
                                   o.status === 'accepted' ? 'Diterima' :
                                   o.status === 'preparing' ? 'Disiapkan' :
                                   o.status === 'ready' ? 'Siap Saji' :
                                   o.status === 'completed' ? 'Selesai' :
                                   o.status === 'cancelled_by_customer' ? 'Batal (Pelanggan)' : 'Batal'}
                                </span>
                              </div>
                            </div>

                            {/* Order Items List */}
                            <div className="bg-neutral-50/70 p-3 rounded-2xl border border-neutral-100/40 space-y-2">
                              {o.items.map((item: any, idx: number) => (
                                <div key={idx} className="text-xs flex justify-between items-start">
                                  <div className="space-y-0.5 max-w-[80%]">
                                    <p className="font-bold text-neutral-800">
                                      {item.qty}x <span className="text-black font-extrabold">{item.productName}</span>
                                    </p>
                                    
                                    {/* Variant options */}
                                    {item.selectedVariantOptions && item.selectedVariantOptions.length > 0 && (
                                      <p className="text-[9px] text-neutral-500 font-semibold">
                                        Varian: {item.selectedVariantOptions.map((v: any) => `${v.groupName}: ${v.optionName}`).join(', ')}
                                      </p>
                                    )}

                                    {/* Toppings */}
                                    {item.selectedToppings && item.selectedToppings.length > 0 && (
                                      <p className="text-[9px] text-neutral-500 font-semibold">
                                        Topping: {item.selectedToppings.map((t: any) => t.name).join(', ')}
                                      </p>
                                    )}

                                    {/* Custom Order notes */}
                                    {item.notes && (
                                      <p className="text-[9px] italic text-amber-600 font-medium">
                                        📝 "{item.notes}"
                                      </p>
                                    )}
                                  </div>

                                  <span className="font-bold text-neutral-700 shrink-0">
                                    Rp {((item.price || 0) * item.qty).toLocaleString('id-ID')}
                                  </span>
                                </div>
                              ))}

                              {/* Total and Notes */}
                              <div className="pt-2 border-t border-gray-100 flex justify-between items-center text-xs">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-bold text-neutral-500">Total:</span>
                                  <span className="font-black text-black">Rp {(o.total || 0).toLocaleString('id-ID')}</span>
                                </div>

                                <div className="flex gap-1">
                                  {o.paymentStatus === 'paid' ? (
                                    <span className="px-1.5 py-0.5 text-[8px] font-bold rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase">
                                      Lunas ({o.paymentMethod || 'Online'})
                                    </span>
                                  ) : (
                                    <span className="px-1.5 py-0.5 text-[8px] font-bold rounded-md bg-amber-100 text-amber-800 border border-amber-200 uppercase">
                                      Belum Lunas
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Workflow Actions Buttons */}
                            <div className="flex gap-2 justify-end pt-1">
                              {/* 1. Status 'new' -> Accept / Reject */}
                              {o.status === 'new' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setDeleteConfirm({
                                        isOpen: true,
                                        itemName: o.orderNo,
                                        itemType: 'Batalkan Pesanan QR',
                                        itemDescription: `Apakah Anda yakin ingin menolak pesanan QR dari ${o.customerName || 'Pelanggan'} ini? Stok produk akan dikembalikan.`,
                                        onConfirm: () => {
                                          updateQrOrderStatus(o.id, 'cancelled');
                                          triggerToast(`Pesanan ${o.orderNo} berhasil ditolak/dibatalkan.`);
                                        }
                                      });
                                    }}
                                    className="px-3 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-600 text-xs font-bold rounded-xl transition"
                                  >
                                    Tolak
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      updateQrOrderStatus(o.id, 'accepted');
                                      triggerToast(`Pesanan ${o.orderNo} diterima!`);
                                    }}
                                    className="px-4 py-2 bg-black hover:bg-neutral-900 text-white text-xs font-bold rounded-xl transition flex items-center gap-1 shadow-xs"
                                  >
                                    Terima Pesanan
                                  </button>
                                </>
                              )}

                              {/* 2. Status 'accepted' -> Prepare */}
                              {o.status === 'accepted' && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateQrOrderStatus(o.id, 'preparing');
                                    triggerToast(`Pesanan ${o.orderNo} mulai disiapkan.`);
                                  }}
                                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1 shadow-xs"
                                >
                                  Mulai Siapkan
                                </button>
                              )}

                              {/* 3. Status 'preparing' -> Ready */}
                              {o.status === 'preparing' && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateQrOrderStatus(o.id, 'ready');
                                    triggerToast(`Pesanan ${o.orderNo} siap diambil!`);
                                  }}
                                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1 shadow-xs animate-bounce-subtle"
                                >
                                  Siap Saji (Ready)
                                </button>
                              )}

                              {/* 4. Status 'ready' -> Complete or Pay */}
                              {o.status === 'ready' && (
                                <>
                                  {o.paymentStatus === 'unpaid' ? (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setPayingQrOrder(o);
                                        setQrCashPaid(o.total);
                                      }}
                                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1 shadow-sm"
                                    >
                                      <DollarSign className="w-3.5 h-3.5" />
                                      Bayar & Selesaikan
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        updateQrOrderStatus(o.id, 'completed', 'paid');
                                        triggerToast(`Pesanan ${o.orderNo} diselesaikan.`);
                                      }}
                                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1 shadow-xs"
                                    >
                                      Selesaikan Pesanan
                                    </button>
                                  )}
                                </>
                              )}

                              {/* 5. Status completed or cancelled -> Print existing format receipt! */}
                              {['completed', 'cancelled', 'cancelled_by_customer'].includes(o.status) && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setReceiptOrder(o);
                                  }}
                                  className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold rounded-xl transition flex items-center gap-1"
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                  Lihat & Cetak Struk
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
              </div>
            )}

          </div>
        )}

        {/* ================= TAB 4: ACCOUNT / PROFILE ================= */}
        {activeTab === 'account' && (() => {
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

          if (showAttendanceHistory) {
            // Render the dedicated Attendance History page!
            const filteredSessions = userSessions.filter(s => {
              if (attendanceFilterDate) {
                return s.date === attendanceFilterDate;
              }
              return true;
            });

            return (
              <div className="space-y-4 pb-24">
                {/* Header with Back Button */}
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setShowAttendanceHistory(false)}
                    className="p-2 bg-white rounded-xl border border-gray-100 hover:bg-neutral-50 transition shadow-xs text-neutral-800"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div>
                    <h1 className="text-base font-bold text-black tracking-tight">Riwayat Absensi Lengkap</h1>
                    <p className="text-[9px] text-gray-500 font-semibold uppercase tracking-wider">Laporan Detail Kehadiran Kerja</p>
                  </div>
                </div>

                {/* Filters */}
                <div className="bg-white rounded-[24px] p-4 border border-gray-100 shadow-sm space-y-2">
                  <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block">Saring Berdasarkan Tanggal</span>
                  <div className="flex gap-2 items-center bg-neutral-50 p-2.5 rounded-xl border border-gray-100">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <input 
                      type="date"
                      value={attendanceFilterDate}
                      onChange={e => setAttendanceFilterDate(e.target.value)}
                      className="flex-1 bg-transparent border-0 text-xs font-bold focus:outline-none focus:ring-0 text-neutral-800"
                    />
                    {attendanceFilterDate && (
                      <button 
                        onClick={() => setAttendanceFilterDate('')}
                        className="text-[9px] text-gray-400 hover:text-black font-extrabold uppercase px-1"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                {/* Sessions list */}
                {filteredSessions.length === 0 ? (
                  <div className="bg-white rounded-[24px] p-8 text-center border border-gray-100 shadow-sm flex flex-col items-center justify-center">
                    <div className="w-12 h-12 bg-neutral-50 rounded-2xl flex items-center justify-center mb-3">
                      <Calendar className="w-6 h-6 text-gray-300" />
                    </div>
                    <h3 className="text-xs font-semibold text-black">Tidak Ada Riwayat</h3>
                    <p className="text-[10px] text-gray-400 mt-1 max-w-[200px]">Tidak ditemukan catatan absensi pada kriteria filter saat ini.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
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
                        <div key={session.clockIn.id || index} className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm space-y-4">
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

                          {/* Session Metrics & Shift Closing Notes */}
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

                          {session.associatedShift?.notes && (
                            <div className="bg-amber-50 p-3.5 rounded-2xl border border-amber-100 space-y-1 text-xs">
                              <span className="font-bold text-amber-800 block uppercase text-[8px] tracking-wider">Catatan Serah Terima (Tutup Shift):</span>
                              <p className="text-neutral-700 italic font-medium leading-relaxed">"{session.associatedShift.notes}"</p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          // Main Account Screen
          return (
            <div className="space-y-4 pb-24">
              
              {/* Cashier Bio Card */}
              <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm text-center space-y-3">
                <div className="relative w-16 h-16 rounded-full overflow-hidden border-2 border-white shadow-md mx-auto">
                  <img src={currentUser.avatar} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-black">{currentUser.name}</h2>
                  <span className="text-[9px] bg-neutral-900 text-white font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full mt-1.5 inline-block">
                    {(currentUser.role || 'cashier').toUpperCase()}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-gray-100 text-left text-xs">
                  <div>
                    <span className="text-gray-400 block text-[9px] font-bold uppercase">Brand</span>
                    <span className="font-semibold mt-0.5 text-black block truncate">{assignedBrandName}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[9px] font-bold uppercase">Cabang</span>
                    <span className="font-semibold mt-0.5 text-black block truncate">{assignedBranchName}</span>
                  </div>
                </div>
              </div>

              {/* Compact Attendance Summary Card */}
              <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm space-y-4">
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
                >
                  <Calendar className="w-4 h-4" />
                  <span>Lihat Riwayat Presensi Lengkap</span>
                  <ChevronRight className="w-3.5 h-3.5 text-gray-400 ml-0.5" />
                </button>
              </div>

              {/* Current Active Shift Information */}
              {activeShift && (
                <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm space-y-4">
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
                      <span className="text-gray-400">Mulai Shift:</span>
                      <span className="font-semibold text-black">
                        {new Date(activeShift.startTime).toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'})} WITA
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-gray-50">
                      <span className="text-gray-400">Modal Kas Awal:</span>
                      <span className="font-bold text-black">
                        Rp {(activeShift.openingCash ?? 0).toLocaleString('id-ID')}
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-gray-400">Kas Teoretis Saat Ini:</span>
                      <span className="font-bold text-green-700">
                        Rp {activeShift.expectedCash.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Quick Actions */}
              <div className="bg-white rounded-[24px] p-4 border border-gray-100 shadow-sm space-y-1">
                <button
                  onClick={() => setShowCloseShift(true)}
                  className="w-full p-3.5 hover:bg-neutral-50 rounded-xl text-left flex justify-between items-center transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-red-50 text-red-600 rounded-lg">
                      <LogOut className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-black block">Akhiri Shift & Tutup Laci</span>
                      <span className="text-[9px] text-gray-400 font-medium block">Laporkan rekon kas dan logout</span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </button>

                <button
                  onClick={logout}
                  className="w-full p-3.5 hover:bg-neutral-50 rounded-xl text-left flex justify-between items-center transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-neutral-50 text-neutral-600 rounded-lg">
                      <User className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-neutral-700 block">Keluar Sementara</span>
                      <span className="text-[9px] text-gray-400 font-medium block">Kunci laci sementara</span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </button>
              </div>

            </div>
          );
        })()}

      </div>

      {/* 2. Modifiers Customizer Modal popup */}
      {selectedProduct && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center p-4">
          <div className="bg-white rounded-[24px] w-full max-w-[400px] p-5 space-y-4 shadow-xl">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{selectedProduct.category}</span>
                <h3 className="text-base font-semibold text-black mt-0.5">{selectedProduct.name}</h3>
              </div>
              <button onClick={() => setSelectedProduct(null)} className="text-xs text-gray-400 font-semibold hover:text-black">
                Tutup
              </button>
            </div>

            {/* Toppings list */}
            {selectedProduct.toppings.length > 0 && (
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Ekstra Topping</span>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {selectedProduct.toppings.map(t => {
                    const isSelected = selectedToppings.some(top => top.id === t.id);
                    return (
                      <button
                        key={t.id}
                        onClick={() => toggleTopping(t)}
                        className={`w-full p-3 rounded-xl border text-left flex justify-between items-center text-xs font-semibold transition ${
                          isSelected
                            ? 'border-black bg-neutral-900 text-white'
                            : 'border-gray-100 bg-neutral-50 text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        <span>{t.name}</span>
                        <span>+Rp {(t.price || 0).toLocaleString('id-ID')}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Custom Central Variant Groups */}
            {selectedProduct.variantGroupAssignments && selectedProduct.variantGroupAssignments.length > 0 && (
              <div className="space-y-4 max-h-[200px] overflow-y-auto pr-1">
                {(selectedProduct.variantGroupAssignments || [])
                  .map(assign => {
                    const group = variantGroups.find(g => g.id === assign.groupId);
                    return { assign, group };
                  })
                  .filter(item => item.group !== undefined)
                  .sort((a, b) => (a.assign.order || 0) - (b.assign.order || 0))
                  .map(({ assign, group }) => {
                    if (!group) return null;
                    const selections = selectedVgChoices[group.id] || [];
                    return (
                      <div key={group.id} className="space-y-1.5">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                            {group.name} {assign.isRequired && <span className="text-red-500">*</span>}
                          </span>
                          <span className="text-[9px] text-gray-400 font-medium">
                            {group.selectionType === 'single' ? 'Pilih satu' : 'Pilih banyak'}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(group.options || []).map(opt => {
                            const isSelected = selections.includes(opt.id);
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => handleSelectVgOption(group.id, opt.id, group.selectionType, assign.isRequired)}
                                className={`px-3 py-2 rounded-xl border text-[11px] font-semibold transition ${
                                  isSelected
                                    ? 'border-black bg-black text-white font-extrabold shadow-xs'
                                    : 'border-gray-100 bg-neutral-50 text-gray-600 hover:bg-gray-100'
                                }`}
                              >
                                <span>{opt.name}</span>
                                {opt.priceModifier !== 0 && (
                                  <span className="ml-1 opacity-80 text-[9px]">
                                    ({opt.priceModifier > 0 ? `+Rp ${opt.priceModifier}` : `-Rp ${Math.abs(opt.priceModifier)}`})
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}

            {/* Item Notes */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Catatan Pesanan (misal: "kurangi es")</span>
              <input
                type="text"
                value={itemNotes}
                onChange={e => setItemNotes(e.target.value)}
                placeholder="Catatan porsi..."
                className="w-full p-3 bg-neutral-50 border border-gray-100 rounded-xl text-xs font-semibold text-black focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>

            <button
              onClick={handleAddToCart}
              className="w-full py-4 bg-black text-white rounded-2xl text-xs font-semibold hover:bg-neutral-900 transition flex items-center justify-center gap-2 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>
                Tambahkan ke Keranjang (Rp {(() => {
                  let vgPriceModifier = 0;
                  Object.keys(selectedVgChoices).forEach(groupId => {
                    const selectedOptionIds = selectedVgChoices[groupId] || [];
                    const group = variantGroups.find(g => g.id === groupId);
                    if (group && group.options) {
                      selectedOptionIds.forEach(optId => {
                        const opt = group.options.find(o => o.id === optId);
                        if (opt) {
                          vgPriceModifier += (opt.priceModifier || 0);
                        }
                      });
                    }
                  });
                  const totalPrice = (selectedProduct.price || 0) + (selectedVariant ? (selectedVariant.priceModifier || 0) : 0) + selectedToppings.reduce((acc, t) => acc + (t.price || 0), 0) + vgPriceModifier;
                  return (totalPrice || 0).toLocaleString('id-ID');
                })()})
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Toast feedback alerts */}
      {toastMessage && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-neutral-900 text-white text-xs font-bold px-4 py-2.5 rounded-full shadow-lg z-50 flex items-center gap-2 animate-bounce">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 3. New Step-by-Step POS Checkout Flow Overlay */}
      {checkoutStep !== 'none' && (
        <div className="fixed inset-0 bg-neutral-950/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          
          {/* A. ORDER CONFIRMATION STEP */}
          {checkoutStep === 'confirmation' && (
            <div className="bg-white rounded-[28px] w-full max-w-md p-6 space-y-4 shadow-2xl border border-gray-100 flex flex-col max-h-[90vh] overflow-hidden">
              <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setCheckoutStep('none')}
                    className="p-1.5 hover:bg-neutral-50 rounded-lg text-gray-500 hover:text-black transition"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div>
                    <h3 className="text-sm font-bold text-black uppercase tracking-wider">Konfirmasi Pesanan</h3>
                    <span className="text-[10px] text-gray-400 font-bold block">LANGKAH 1 DARI 4</span>
                  </div>
                </div>
                <span className="text-xs bg-black text-white font-bold px-3 py-1 rounded-full">
                  {mergeCart(cart).reduce((sum, i) => sum + i.qty, 0)} Item
                </span>
              </div>

              {/* Scrollable Items Review */}
              <div className="flex-1 overflow-y-auto pr-1 space-y-3 py-1">
                {mergeCart(cart).map((item) => {
                  const prod = products.find(p => p.id === item.productId);
                  return (
                    <div key={item.id} className="p-3 bg-neutral-50 rounded-2xl border border-gray-100 space-y-2">
                      <div className="flex justify-between items-start gap-2">
                        <div className="space-y-0.5">
                          <h4 className="text-xs font-bold text-neutral-800">{item.productName}</h4>
                          {item.selectedVariant && (
                            <span className="text-[9px] font-semibold text-neutral-400 block">Size: {item.selectedVariant}</span>
                          )}
                          {item.selectedVariantOptions && item.selectedVariantOptions.length > 0 && (
                            <span className="text-[9px] text-neutral-400 block">
                              Variasi: {item.selectedVariantOptions.map(o => o.optionName).join(', ')}
                            </span>
                          )}
                          {item.selectedToppings.length > 0 && (
                            <span className="text-[9px] text-amber-700 font-medium block">
                              Toppings: {item.selectedToppings.map(t => t.name).join(', ')}
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-bold text-neutral-900 whitespace-nowrap">
                          Rp {(item.price * item.qty).toLocaleString('id-ID')}
                        </span>
                      </div>

                      {/* Item-level notes editor */}
                      <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-xl border border-gray-100">
                        <span className="text-[9px] font-bold text-gray-400 uppercase">Notes:</span>
                        <input
                          type="text"
                          value={item.notes || ''}
                          onChange={(e) => {
                            const newNotes = e.target.value;
                            setCart(prev => prev.map(c => c.id === item.id ? { ...c, notes: newNotes || undefined } : c));
                          }}
                          placeholder="Tambahkan catatan porsi..."
                          className="flex-1 bg-transparent text-[10px] font-semibold text-neutral-800 focus:outline-none placeholder:text-neutral-300 placeholder:font-normal"
                        />
                      </div>

                      {/* Touch-friendly item controls */}
                      <div className="flex justify-between items-center pt-1.5 border-t border-gray-100/50">
                        <span className="text-[10px] text-neutral-400 font-medium">Rp {item.price.toLocaleString('id-ID')} / porsi</span>
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => updateCartQty(item.id, -1)}
                            className="w-7 h-7 bg-white hover:bg-neutral-100 text-neutral-700 border border-gray-100 rounded-lg flex items-center justify-center transition"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-bold text-black min-w-[12px] text-center">{item.qty}</span>
                          <button
                            onClick={() => updateCartQty(item.id, 1)}
                            className="w-7 h-7 bg-white hover:bg-neutral-100 text-neutral-700 border border-gray-100 rounded-lg flex items-center justify-center transition"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              setCart(prev => prev.filter(c => c.id !== item.id));
                            }}
                            className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition ml-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Customer Labeled Inputs */}
              <div className="space-y-2 pt-2 border-t border-gray-100">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Nama Pelanggan (Opsional)</label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={e => setCustomerName(e.target.value)}
                      placeholder="Nama pembeli..."
                      className="w-full px-3 py-2 bg-neutral-50 border border-gray-100 rounded-xl text-xs font-bold text-black focus:outline-none focus:ring-1 focus:ring-black"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Catatan Pesanan / Meja</label>
                    <input
                      type="text"
                      value={orderNotes}
                      onChange={e => setOrderNotes(e.target.value)}
                      placeholder="No. Meja atau catatan..."
                      className="w-full px-3 py-2 bg-neutral-50 border border-gray-100 rounded-xl text-xs font-bold text-black focus:outline-none focus:ring-1 focus:ring-black"
                    />
                  </div>
                </div>

                {/* Subtotal, Discount, & Final total summary */}
                <div className="bg-neutral-50 p-3.5 rounded-2xl border border-gray-100 text-xs space-y-2">
                  <div className="flex justify-between font-semibold text-neutral-500">
                    <span>Subtotal</span>
                    <span>Rp {getCartTotal().toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-neutral-500">Diskon Potongan</span>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-2 flex items-center text-[10px] font-bold text-gray-400">Rp</span>
                      <input 
                        type="number" 
                        value={discountAmount || ''}
                        onChange={e => setDiscountAmount(Math.min(getCartTotal(), Math.max(0, parseInt(e.target.value) || 0)))}
                        placeholder="0"
                        className="w-24 pl-6 pr-2 py-1 bg-white border border-gray-100 rounded-lg text-right text-xs font-bold text-red-600 focus:outline-none focus:ring-1 focus:ring-red-500"
                      />
                    </div>
                  </div>
                  <div className="flex justify-between border-t border-dashed border-gray-200 pt-2 text-sm font-bold text-black">
                    <span>TOTAL AKHIR</span>
                    <span className="text-green-700 text-base font-extrabold">Rp {(getCartTotal() - discountAmount).toLocaleString('id-ID')}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-2">
                <button
                  onClick={() => setCheckoutStep('payment')}
                  className="w-full py-4 bg-black text-white hover:bg-neutral-900 text-xs font-semibold rounded-2xl transition flex items-center justify-center gap-2 shadow-md active:scale-98"
                >
                  <span>Lanjut ke Pembayaran</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setCheckoutStep('none')}
                  className="w-full py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-bold rounded-xl transition"
                >
                  Tambah Item Lainnya / Kembali ke Menu
                </button>
              </div>
            </div>
          )}

          {/* B. DEDICATED PAYMENT STEP */}
          {checkoutStep === 'payment' && (
            <div className="bg-white rounded-[28px] w-full max-w-md p-6 space-y-4 shadow-2xl border border-gray-100 flex flex-col max-h-[90vh] overflow-hidden animate-fadeIn">
              <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setCheckoutStep('confirmation')}
                    className="p-1.5 hover:bg-neutral-50 rounded-lg text-gray-500 hover:text-black transition"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div>
                    <h3 className="text-sm font-bold text-black uppercase tracking-wider">Metode Pembayaran</h3>
                    <span className="text-[10px] text-gray-400 font-bold block">LANGKAH 2 DARI 4</span>
                  </div>
                </div>
              </div>

              {/* Amount due display */}
              <div className="bg-neutral-900 text-white p-5 rounded-2xl text-center space-y-1">
                <span className="text-[9px] font-bold text-neutral-400 uppercase tracking-widest block">TOTAL YANG HARUS DIBAYAR</span>
                <span className="text-2xl font-black text-green-400">Rp {(getCartTotal() - discountAmount).toLocaleString('id-ID')}</span>
                {customerName && (
                  <span className="text-[10px] font-bold block text-neutral-300">Pelanggan: {customerName}</span>
                )}
              </div>

              {/* Payment selector */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => {
                    setPaymentMethod('CASH');
                    setCashPaid(getCartTotal() - discountAmount);
                  }}
                  className={`p-4 rounded-2xl border text-center font-bold text-xs flex flex-col items-center gap-2 transition ${
                    paymentMethod === 'CASH'
                      ? 'border-black bg-black text-white shadow-md'
                      : 'border-gray-100 bg-neutral-50 text-gray-500 hover:bg-gray-100'
                  }`}
                >
                  <DollarSign className="w-5 h-5 text-amber-500" />
                  <span>Tunai (Cash)</span>
                </button>

                <button
                  onClick={() => setPaymentMethod('QRIS')}
                  className={`p-4 rounded-2xl border text-center font-bold text-xs flex flex-col items-center gap-2 transition ${
                    paymentMethod === 'QRIS'
                      ? 'border-black bg-black text-white shadow-md'
                      : 'border-gray-100 bg-neutral-50 text-gray-500 hover:bg-gray-100'
                  }`}
                >
                  <Sparkles className="w-5 h-5 text-green-500" />
                  <span>Static QRIS</span>
                </button>
              </div>

              {/* Dynamic form */}
              <div className="flex-1 overflow-y-auto pr-1">
                {paymentMethod === 'CASH' && (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Uang Tunai Diterima</span>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center font-bold text-neutral-400 text-sm">Rp</span>
                        <input
                          type="number"
                          value={cashPaid || ''}
                          onChange={e => setCashPaid(Math.max(0, parseInt(e.target.value) || 0))}
                          placeholder="Masukkan nominal cash..."
                          className="w-full pl-10 pr-4 py-3 bg-neutral-50 border border-gray-100 rounded-xl text-sm font-bold text-black focus:outline-none focus:ring-1 focus:ring-black"
                        />
                      </div>
                    </div>

                    {/* Quick Cash Presets */}
                    <div className="space-y-1.5">
                      <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">PILIHAN UANG CEPAT</span>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          onClick={() => setCashPaid(getCartTotal() - discountAmount)}
                          className="py-2.5 bg-neutral-50 border border-gray-100 text-neutral-800 font-bold rounded-xl text-[10px] hover:bg-neutral-100 transition whitespace-nowrap"
                        >
                          Uang Pas
                        </button>
                        {[20000, 50000, 100000, 200000].map(amt => (
                          <button
                            key={amt}
                            onClick={() => setCashPaid(amt)}
                            className="py-2.5 bg-neutral-50 border border-gray-100 text-neutral-800 font-bold rounded-xl text-[10px] hover:bg-neutral-100 transition whitespace-nowrap"
                          >
                            Rp {amt.toLocaleString('id-ID')}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Change Display */}
                    {cashPaid >= (getCartTotal() - discountAmount) ? (
                      <div className="flex justify-between text-xs font-bold text-green-700 bg-green-50 p-3.5 rounded-xl border border-green-100">
                        <span>UANG KEMBALIAN:</span>
                        <span>Rp {(cashPaid - (getCartTotal() - discountAmount)).toLocaleString('id-ID')}</span>
                      </div>
                    ) : (
                      <div className="flex justify-between text-xs font-bold text-red-700 bg-red-50 p-3.5 rounded-xl border border-red-100">
                        <span>KURANG BAYAR:</span>
                        <span>Rp {((getCartTotal() - discountAmount) - cashPaid).toLocaleString('id-ID')}</span>
                      </div>
                    )}
                  </div>
                )}

                {paymentMethod === 'QRIS' && (
                  <div className="flex flex-col items-center p-4 bg-neutral-50 rounded-2xl border border-gray-100 space-y-3 text-center animate-fadeIn">
                    <span className="text-[9px] font-black text-neutral-400 uppercase tracking-widest block">QRIS STANDAR NASIONAL</span>
                    {resolvedQRISImage ? (
                      <div className="w-40 h-40 bg-white p-2 rounded-2xl border border-gray-100 relative shadow-sm flex items-center justify-center overflow-hidden">
                        <img 
                          src={resolvedQRISImage} 
                          alt="Static QRIS" 
                          className="w-full h-full object-contain" 
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-green-500/5 border border-green-500/30 rounded-2xl pointer-events-none animate-pulse"></div>
                      </div>
                    ) : (
                      <div className="w-40 h-40 bg-white p-4 rounded-2xl border border-dashed border-neutral-300 flex flex-col items-center justify-center text-center">
                        <AlertTriangle className="w-8 h-8 text-amber-500 mb-1.5 animate-pulse" />
                        <span className="text-[10px] font-bold text-neutral-500 uppercase">QRIS Belum Diunggah</span>
                        <p className="text-[8px] text-neutral-400 mt-0.5 leading-tight">Unggah QRIS Statis di Pengaturan Struk Owner</p>
                      </div>
                    )}
                    <div className="space-y-0.5">
                      <span className="text-[10px] text-green-600 font-bold flex items-center justify-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 animate-pulse text-amber-500" /> Menunggu Scan Pelanggan...
                      </span>
                      <p className="text-[9px] text-gray-400 font-medium">Scan QR Code static di atas untuk melakukan checkout</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Submit Buttons */}
              <button
                onClick={handleSubmitOrder}
                disabled={!paymentMethod || (paymentMethod === 'CASH' && cashPaid < (getCartTotal() - discountAmount))}
                className="w-full py-4 bg-black text-white hover:bg-neutral-900 text-xs font-semibold rounded-2xl disabled:opacity-30 disabled:cursor-not-allowed transition flex items-center justify-center gap-2 shadow-lg"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Selesaikan Pembayaran</span>
              </button>
            </div>
          )}

          {/* C. PAYMENT SUCCESS STEP */}
          {checkoutStep === 'success' && (
            <div className="bg-white rounded-[28px] w-full max-w-sm p-6 space-y-5 shadow-2xl border border-gray-100 text-center flex flex-col justify-center items-center animate-fadeIn">
              <div className="w-16 h-16 bg-green-50 text-green-600 rounded-full flex items-center justify-center border border-green-100 shadow-md">
                <Check className="w-8 h-8 stroke-[3]" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-black">Pembayaran Berhasil!</h3>
                <p className="text-xs font-semibold text-neutral-400">Transaksi Anda telah dicatat di database sistem.</p>
              </div>

              <div className="w-full bg-neutral-50 p-4 rounded-2xl border border-gray-100 space-y-2 text-left text-xs font-bold text-neutral-800">
                <div className="flex justify-between font-semibold text-neutral-500">
                  <span>No. Transaksi</span>
                  <span className="text-black font-bold">{createdOrder?.orderNo}</span>
                </div>
                <div className="flex justify-between font-semibold text-neutral-500">
                  <span>Metode Bayar</span>
                  <span className="text-black font-bold">{createdOrder?.paymentMethod}</span>
                </div>
                <div className="flex justify-between font-semibold text-neutral-500">
                  <span>Kasir</span>
                  <span className="text-black font-bold">{createdOrder?.cashierName}</span>
                </div>
                {createdOrder?.customerName && (
                  <div className="flex justify-between font-semibold text-neutral-500">
                    <span>Pelanggan</span>
                    <span className="text-black font-bold">{createdOrder?.customerName}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-dashed border-gray-200 pt-2 text-sm text-black">
                  <span>TOTAL AKHIR</span>
                  <span className="text-green-700 font-black">Rp {createdOrder?.total.toLocaleString('id-ID')}</span>
                </div>
              </div>

              <button
                onClick={() => setCheckoutStep('receipt')}
                className="w-full py-4 bg-black text-white hover:bg-neutral-900 text-xs font-bold rounded-2xl transition flex items-center justify-center gap-2 shadow-md"
              >
                <span>Lihat Struk Belanja</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* D. RECEIPT PREVIEW STEP */}
          {checkoutStep === 'receipt' && createdOrder && (() => {
            const activeReceipt = getReceiptSettingsForBranch(createdOrder.brandId || myBranchId);
            const targetBranch = branches.find(b => b.id === createdOrder.branchId);
            return (
              <div className="bg-white rounded-[28px] w-full max-w-[370px] p-5 space-y-4 shadow-2xl border border-gray-100 flex flex-col max-h-[92vh] overflow-hidden animate-fadeIn">
                <div id="checkout-receipt-paper" className="flex-1 overflow-y-auto pr-1 py-1 font-mono text-[11px] text-neutral-800 space-y-4 bg-white p-4 rounded-2xl border border-neutral-100">
                  
                  {/* Mock Paper receipt Roll design */}
                  <div className="text-center space-y-1">
                    {activeReceipt.logo && (
                      <img src={activeReceipt.logo} alt="Logo" className="w-12 h-12 mx-auto rounded-full object-cover mb-1" referrerPolicy="no-referrer" />
                    )}
                    <h3 className="text-xs font-extrabold text-black uppercase tracking-tight">{activeReceipt.businessName}</h3>
                    {activeReceipt.header && (
                      <p className="text-[8px] text-gray-500 font-medium italic">{activeReceipt.header}</p>
                    )}
                    <p className="text-[9px] text-neutral-500 font-bold uppercase">{activeReceipt.branchName || targetBranch?.name}</p>
                    <p className="text-[8px] text-neutral-400 leading-tight">{activeReceipt.address || targetBranch?.location} • Telp {activeReceipt.phone || targetBranch?.phone}</p>
                  </div>

                  <div className="border-t border-dashed border-neutral-300 pt-3 space-y-1 text-neutral-500">
                    <div className="flex justify-between">
                      <span>No. Nota:</span>
                      <span className="font-bold text-neutral-800">{createdOrder.orderNo}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tanggal:</span>
                      <span>{new Date(createdOrder.timestamp).toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Kasir:</span>
                      <span>{createdOrder.cashierName}</span>
                    </div>
                    {createdOrder.customerName && (
                      <div className="flex justify-between">
                        <span>Pelanggan:</span>
                        <span className="font-bold text-neutral-800">{createdOrder.customerName}</span>
                      </div>
                    )}
                    {createdOrder.notes && (
                      <div className="flex justify-between">
                        <span>Catatan Order:</span>
                        <span className="font-bold text-amber-700">"{createdOrder.notes}"</span>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-dashed border-neutral-300 py-3 space-y-2">
                    {createdOrder.items.map((item: any) => (
                      <div key={item.id}>
                        <div className="flex justify-between font-bold text-neutral-800">
                          <span>{item.qty}x {item.productName}</span>
                          <span>Rp {(item.price * item.qty).toLocaleString('id-ID')}</span>
                        </div>
                        {item.selectedVariant && (
                          <span className="text-[9px] text-neutral-400 block ml-2">Size: {item.selectedVariant}</span>
                        )}
                        {item.selectedVariantOptions && item.selectedVariantOptions.length > 0 && (
                          <span className="text-[9px] text-neutral-400 block ml-2">Variasi: {item.selectedVariantOptions.map((o: any) => o.optionName).join(', ')}</span>
                        )}
                        {item.selectedToppings.length > 0 && (
                          <span className="text-[9px] text-neutral-400 block ml-2">Topping: {item.selectedToppings.map((t: any) => t.name).join(', ')}</span>
                        )}
                        {item.notes && (
                          <span className="text-[9px] text-amber-600 block ml-2 italic">Notes: "{item.notes}"</span>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-dashed border-neutral-300 pt-3 space-y-1">
                    <div className="flex justify-between">
                      <span>Subtotal:</span>
                      <span>Rp {(createdOrder.subtotal || 0).toLocaleString('id-ID')}</span>
                    </div>
                    {(createdOrder.discount || 0) > 0 && (
                      <div className="flex justify-between text-red-600">
                        <span>Diskon Potongan:</span>
                        <span>-Rp {(createdOrder.discount || 0).toLocaleString('id-ID')}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-xs text-neutral-900 border-t border-neutral-200 pt-1.5">
                      <span>TOTAL AKHIR:</span>
                      <span>Rp {(createdOrder.total || 0).toLocaleString('id-ID')}</span>
                    </div>
                  </div>

                  <div className="border-t border-dashed border-neutral-300 pt-3 space-y-1 text-neutral-500">
                    <div className="flex justify-between">
                      <span>Metode Bayar:</span>
                      <span className="font-bold text-neutral-800">{createdOrder.paymentMethod}</span>
                    </div>
                    {createdOrder.paymentMethod === 'CASH' && (
                      <>
                        <div className="flex justify-between">
                          <span>Tunai Dibayar:</span>
                          <span>Rp {(createdOrder.cashPaid || 0).toLocaleString('id-ID')}</span>
                        </div>
                        <div className="flex justify-between font-bold text-neutral-800">
                          <span>Kembalian:</span>
                          <span>Rp {(createdOrder.change || 0).toLocaleString('id-ID')}</span>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="text-center pt-3 border-t border-dashed border-neutral-300 text-[9px] text-neutral-400 font-semibold space-y-0.5">
                    {activeReceipt.qrisInfo && (
                      <p className="font-mono text-[8px] text-neutral-500">{activeReceipt.qrisInfo}</p>
                    )}
                    <p>{activeReceipt.taxInfo}</p>
                    <p className="font-bold text-neutral-800 uppercase mt-1">{activeReceipt.footer}</p>
                  </div>

                </div>

                {/* Touch-friendly Actions at Bottom */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => printOrderReceipt(createdOrder)}
                    className="py-3 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-[11px] font-bold rounded-xl transition flex items-center justify-center gap-1.5 border border-neutral-200 shadow-xs"
                  >
                    <Printer className="w-4 h-4 text-neutral-600" />
                    <span>Cetak Struk</span>
                  </button>
                  <button
                    onClick={() => shareOrderReceipt(createdOrder, 'checkout')}
                    className="py-3 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-[11px] font-bold rounded-xl transition flex items-center justify-center gap-1.5 border border-neutral-200 shadow-xs"
                  >
                    <Share2 className="w-4 h-4 text-neutral-600" />
                    <span>Bagikan Struk</span>
                  </button>
                </div>

                <button
                  onClick={() => {
                    setCreatedOrder(null);
                    setCheckoutStep('none');
                    setPaymentMethod(null);
                    setCashPaid(0);
                    setDiscountAmount(0);
                    setCustomerName('');
                    setOrderNotes('');
                  }}
                  className="w-full py-4 bg-black text-white hover:bg-neutral-900 text-xs font-bold rounded-2xl transition shadow-md"
                >
                  Transaksi Baru (Selesai)
                </button>
              </div>
            );
          })()}

        </div>
      )}

      {/* 4. Receipt Reprint Popup / Confirmation */}
      {receiptOrder && (() => {
        const activeReceipt = getReceiptSettingsForBranch(receiptOrder.branchId || myBranchId);
        const targetBranch = branches.find(b => b.id === receiptOrder.branchId);
        return (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-[24px] w-full max-w-[360px] p-5 space-y-4 shadow-xl border border-neutral-100 font-mono text-[11px] text-neutral-800">
              <div id="reprint-receipt-paper" className="bg-white p-1 space-y-4 rounded-xl">
                <div className="text-center space-y-1">
                {activeReceipt.logo && (
                  <img src={activeReceipt.logo} alt="Logo" className="w-12 h-12 mx-auto rounded-full object-cover mb-1.5" referrerPolicy="no-referrer" />
                )}
                <h3 className="text-sm font-bold text-black uppercase tracking-tight">{activeReceipt.businessName}</h3>
                {activeReceipt.header && (
                  <p className="text-[9px] text-gray-500 font-medium italic mb-1">{activeReceipt.header}</p>
                )}
                <p className="text-[10px] text-neutral-500 font-bold uppercase">{activeReceipt.branchName || targetBranch?.name}</p>
                <p className="text-[9px] text-neutral-400 leading-tight">{activeReceipt.address || targetBranch?.location} • Telp {activeReceipt.phone || targetBranch?.phone}</p>
              </div>

            <div className="border-t border-dashed border-gray-200 pt-3 space-y-1 text-neutral-500">
              <div className="flex justify-between">
                <span>No. Nota:</span>
                <span className="font-bold text-neutral-700">{receiptOrder.orderNo}</span>
              </div>
              <div className="flex justify-between">
                <span>Tanggal:</span>
                <span>{new Date(receiptOrder.timestamp).toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between">
                <span>Kasir:</span>
                <span>{receiptOrder.cashierName}</span>
              </div>
            </div>

            <div className="border-t border-dashed border-gray-200 py-3 space-y-2">
              {receiptOrder.items.map((item: any) => (
                <div key={item.id}>
                  <div className="flex justify-between font-bold text-neutral-800">
                    <span>{item.qty}x {item.productName}</span>
                    <span>Rp {(item.price * item.qty).toLocaleString('id-ID')}</span>
                  </div>
                  {item.selectedVariant && (
                    <span className="text-[9px] text-neutral-400 block ml-2">Size: {item.selectedVariant}</span>
                  )}
                  {item.selectedVariantOptions && item.selectedVariantOptions.length > 0 && (
                    <span className="text-[9px] text-neutral-400 block ml-2">Variasi: {item.selectedVariantOptions.map((o: any) => o.optionName).join(', ')}</span>
                  )}
                  {item.selectedToppings.length > 0 && (
                    <span className="text-[9px] text-neutral-400 block ml-2">Topping: {item.selectedToppings.map((t: any) => t.name).join(', ')}</span>
                  )}
                  {item.notes && (
                    <span className="text-[9px] text-amber-600 block ml-2">Notes: "{item.notes}"</span>
                  )}
                </div>
              ))}
            </div>

            <div className="border-t border-dashed border-gray-200 pt-3 space-y-1">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>Rp {(receiptOrder.subtotal || 0).toLocaleString('id-ID')}</span>
              </div>
              {(receiptOrder.discount || 0) > 0 && (
                <div className="flex justify-between text-red-600">
                  <span>Diskon Potongan:</span>
                  <span>-Rp {(receiptOrder.discount || 0).toLocaleString('id-ID')}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-sm text-neutral-900 border-t border-gray-100 pt-1.5">
                <span>TOTAL AKHIR:</span>
                <span>Rp {(receiptOrder.total || 0).toLocaleString('id-ID')}</span>
              </div>
            </div>

            <div className="border-t border-dashed border-gray-200 pt-3 space-y-1 text-neutral-500">
              <div className="flex justify-between">
                <span>Metode Bayar:</span>
                <span className="font-bold text-neutral-700">{receiptOrder.paymentMethod}</span>
              </div>
              {receiptOrder.paymentMethod === 'CASH' && (
                <>
                  <div className="flex justify-between">
                    <span>Tunai Dibayar:</span>
                    <span>Rp {(receiptOrder.cashPaid || 0).toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between font-bold text-neutral-800">
                    <span>Kembalian:</span>
                    <span>Rp {(receiptOrder.change || 0).toLocaleString('id-ID')}</span>
                  </div>
                </>
              )}
            </div>

              <div className="text-center pt-4 border-t border-dashed border-gray-200 text-[10px] text-gray-400 font-semibold space-y-1">
                {activeReceipt.qrisInfo && (
                  <p className="font-mono text-[8px] text-neutral-500">{activeReceipt.qrisInfo}</p>
                )}
                <p>{activeReceipt.taxInfo}</p>
                <p className="font-bold text-neutral-800 uppercase mt-1">{activeReceipt.footer}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-2">
              <button
                onClick={() => printOrderReceipt(receiptOrder)}
                className="py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-[11px] font-bold rounded-xl transition flex items-center justify-center gap-1.5 border border-neutral-200 shadow-xs"
              >
                <Printer className="w-4 h-4 text-neutral-600" />
                <span>Cetak Struk</span>
              </button>
              <button
                onClick={() => shareOrderReceipt(receiptOrder, 'reprint')}
                className="py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-[11px] font-bold rounded-xl transition flex items-center justify-center gap-1.5 border border-neutral-200 shadow-xs"
              >
                <Share2 className="w-4 h-4 text-neutral-600" />
                <span>Bagikan Struk</span>
              </button>
            </div>

            <button
              onClick={() => setReceiptOrder(null)}
              className="w-full py-3 bg-black text-white hover:bg-neutral-900 rounded-xl font-sans text-xs font-bold transition mt-3 shadow-sm"
            >
              Tutup / Nota Baru
            </button>
            </div>
          </div>
        );
      })()}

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

      {/* QR Order Checkout & Payment Modal */}
      {payingQrOrder && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-[24px] w-full max-w-sm p-6 space-y-4 shadow-xl border border-gray-100 max-h-[90vh] overflow-y-auto">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-2">
                <DollarSign className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-black text-black uppercase tracking-wide">Penerimaan Pembayaran</h3>
              <p className="text-xs text-gray-400 font-semibold">{payingQrOrder.orderNo} • {payingQrOrder.tableNumber ? `Meja ${payingQrOrder.tableNumber}` : 'Take Away'}</p>
            </div>

            <div className="bg-neutral-50 p-3.5 rounded-2xl border border-neutral-100 space-y-1.5 text-xs text-neutral-800">
              <div className="flex justify-between">
                <span className="font-semibold text-gray-500">Nama Pelanggan:</span>
                <span className="font-bold text-black">{payingQrOrder.customerName || 'Anonim'}</span>
              </div>
              <div className="flex justify-between border-t border-gray-100 pt-1.5">
                <span className="font-semibold text-gray-500">Total Tagihan:</span>
                <span className="font-extrabold text-green-700 text-sm">Rp {payingQrOrder.total.toLocaleString('id-ID')}</span>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-2">
              <label className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider">Metode Pembayaran</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setQrPaymentMethod('CASH');
                    setQrCashPaid(payingQrOrder.total);
                  }}
                  className={`py-3 rounded-xl text-xs font-black border transition ${
                    qrPaymentMethod === 'CASH'
                      ? 'bg-black text-white border-black'
                      : 'bg-white text-gray-500 border-gray-200 hover:bg-neutral-50'
                  }`}
                >
                  CASH / TUNAI
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQrPaymentMethod('QRIS');
                    setQrCashPaid(payingQrOrder.total);
                  }}
                  className={`py-3 rounded-xl text-xs font-black border transition ${
                    qrPaymentMethod === 'QRIS'
                      ? 'bg-black text-white border-black'
                      : 'bg-white text-gray-500 border-gray-200 hover:bg-neutral-50'
                  }`}
                >
                  STATIC QRIS
                </button>
              </div>
            </div>

            {/* Cash Input if CASH */}
            {qrPaymentMethod === 'CASH' && (
              <div className="space-y-2.5 animate-fadeIn">
                <div>
                  <label className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1">Uang yang Diterima (Rp)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-black text-neutral-400">Rp</span>
                    <input
                      type="number"
                      value={qrCashPaid || ''}
                      onChange={e => setQrCashPaid(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full pl-8 pr-3 py-2.5 bg-neutral-50 border border-gray-100 rounded-xl text-xs font-black text-black focus:outline-none"
                    />
                  </div>
                </div>

                {/* Quick cash denoms */}
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={() => setQrCashPaid(payingQrOrder.total)}
                    className="py-1.5 bg-neutral-50 hover:bg-neutral-100 text-neutral-800 text-[9px] font-bold rounded-lg border border-gray-100 transition"
                  >
                    Uang Pas
                  </button>
                  {[50000, 100000].map(denom => (
                    <button
                      key={denom}
                      type="button"
                      onClick={() => setQrCashPaid(denom)}
                      className="py-1.5 bg-neutral-50 hover:bg-neutral-100 text-neutral-800 text-[9px] font-bold rounded-lg border border-gray-100 transition"
                    >
                      Rp {denom.toLocaleString('id-ID')}
                    </button>
                  ))}
                </div>

                {/* Change display */}
                {qrCashPaid >= payingQrOrder.total ? (
                  <div className="flex justify-between text-xs font-bold text-green-700 bg-green-50 p-2.5 rounded-xl border border-green-100">
                    <span>KEMBALIAN:</span>
                    <span>Rp {(qrCashPaid - payingQrOrder.total).toLocaleString('id-ID')}</span>
                  </div>
                ) : (
                  <div className="flex justify-between text-xs font-bold text-red-700 bg-red-50 p-2.5 rounded-xl border border-red-100">
                    <span>KURANG BAYAR:</span>
                    <span>Rp {(payingQrOrder.total - qrCashPaid).toLocaleString('id-ID')}</span>
                  </div>
                )}
              </div>
            )}

            {/* QRIS display if QRIS */}
            {qrPaymentMethod === 'QRIS' && (
              <div className="flex flex-col items-center p-3 bg-neutral-50 rounded-2xl border border-gray-100 space-y-2 text-center animate-fadeIn">
                <span className="text-[9px] font-black text-neutral-400 tracking-wider uppercase">MOHON TUNJUKKAN QRIS BERIKUT KE PELANGGAN</span>
                {resolvedQRISImage ? (
                  <img src={resolvedQRISImage} alt="QRIS" className="w-36 h-36 object-contain rounded-xl bg-white p-1 border border-gray-100" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-36 h-36 rounded-xl bg-gray-200 flex items-center justify-center border border-gray-300">
                    <span className="text-[10px] text-gray-500 font-bold">QRIS Belum Diatur</span>
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setPayingQrOrder(null);
                }}
                className="flex-1 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-bold rounded-xl transition"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={qrPaymentMethod === 'CASH' && qrCashPaid < payingQrOrder.total}
                onClick={() => {
                  updateQrOrderStatus(
                    payingQrOrder.id,
                    'completed',
                    'paid',
                    qrPaymentMethod,
                    qrPaymentMethod === 'CASH' ? qrCashPaid : undefined
                  );
                  triggerToast(`Pesanan ${payingQrOrder.orderNo} lunas & diselesaikan!`);
                  setPayingQrOrder(null);
                }}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl transition shadow-xs"
              >
                Konfirmasi Bayar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Cashier Bottom Navigation Tab Rail */}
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
          onClick={() => setActiveTab('pos')}
          className={`flex flex-col items-center gap-1 py-1 transition ${
            activeTab === 'pos' ? 'text-black font-bold' : 'text-gray-400 hover:text-neutral-600'
          }`}
        >
          <ShoppingBag className="w-5 h-5" />
          <span className="text-[10px]">POS Kasir</span>
        </button>

         <button
          onClick={() => setActiveTab('history')}
          className={`flex flex-col items-center gap-1 py-1 transition relative ${
            activeTab === 'history' ? 'text-black font-bold' : 'text-gray-400 hover:text-neutral-600'
          }`}
        >
          <div className="relative">
            <History className="w-5 h-5" />
            {unreadQrOrdersCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[8px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow-xs animate-pulse">
                {unreadQrOrdersCount}
              </span>
            )}
          </div>
          <span className="text-[10px]">Riwayat</span>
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

    </div>
  );
}

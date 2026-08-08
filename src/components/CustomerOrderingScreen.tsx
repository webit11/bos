/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo, useRef } from 'react';
import { useStateContext } from '../context/StateContext';
import { Product, OrderItem, ProductTopping, Order } from '../types';
import { 
  Search, ShoppingBag, X, Plus, Minus, ChevronRight, 
  Clock, Utensils, Check, MapPin, Sparkles, Coffee, 
  ArrowLeft, ArrowRight, ShieldCheck, Heart, Download, Share2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { playConfiguredSound } from '../lib/audio';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const DEFAULT_PRODUCT_PLACEHOLDER = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' fill='none'><rect width='100' height='100' rx='16' fill='%23F4F4F5'/><path d='M35 25h30l-5 45H40L35 25z' stroke='%23D4D4D8' stroke-width='3' stroke-linejoin='round'/><path d='M30 25h40M45 15l5 10' stroke='%23A1A1AA' stroke-width='3' stroke-linecap='round'/><circle cx='50' cy='48' r='8' fill='%23E4E4E7'/></svg>";

const getProductDescription = (prod: Product) => {
  const nameLower = prod.name.toLowerCase();
  const catLower = (prod.category || '').toLowerCase();
  if (nameLower.includes('kopi') || nameLower.includes('coffee') || nameLower.includes('latte') || nameLower.includes('cappuccino') || nameLower.includes('espresso') || nameLower.includes('americano') || nameLower.includes('mocca') || nameLower.includes('flat white')) {
    return "Racikan espresso premium berkualitas tinggi dari biji kopi arabika & robusta pilihan dengan susu segar dingin/panas.";
  }
  if (nameLower.includes('teh') || nameLower.includes('tea') || nameLower.includes('matcha') || nameLower.includes('earl grey') || nameLower.includes('chamomile') || nameLower.includes('oolong')) {
    return "Seduhan premium dari pucuk daun teh terbaik yang menyegarkan dengan aroma yang menenangkan jiwa.";
  }
  if (nameLower.includes('croissant') || nameLower.includes('pastry') || nameLower.includes('roti') || nameLower.includes('bakery') || nameLower.includes('cake') || nameLower.includes('donat') || nameLower.includes('brownie')) {
    return "Pastry mentega premium yang dipanggang segar setiap hari hingga menghasilkan tekstur renyah di luar dan lembut di dalam.";
  }
  if (catLower.includes('makanan') || catLower.includes('food') || catLower.includes('snack') || nameLower.includes('kentang') || nameLower.includes('fries') || nameLower.includes('roti bakar') || nameLower.includes('burger')) {
    return "Camilan lezat pendamping minuman favorit Anda, disajikan hangat dengan rasa gurih yang memanjakan lidah.";
  }
  return "Sajian istimewa yang dibuat khusus dengan bahan-bahan premium pilihan untuk menemani momen berharga Anda.";
};

interface CustomerOrderingScreenProps {
  brandId: string;
  branchId: string;
  table?: string | null;
  isDemo?: boolean;
}

export default function CustomerOrderingScreen({ brandId, branchId, table, isDemo = false }: CustomerOrderingScreenProps) {
  const { 
    products, 
    categories, 
    brands, 
    branches, 
    variantGroups,
    addQrOrder,
    updateQrOrderStatus,
    orders,
    qrOrderingSettingsList,
    qrViewSettingsList,
    getQrOrderingSettingsForBranch,
    getQrViewSettingsForBranch
  } = useStateContext();

  // Find active brand and branch
  const activeBrand = useMemo(() => brands.find(b => b.id === brandId), [brands, brandId]);
  const activeBranch = useMemo(() => branches.find(b => b.id === branchId), [branches, branchId]);

  // Load custom QR configurations
  const orderingSettings = useMemo(() => {
    return getQrOrderingSettingsForBranch(brandId, branchId);
  }, [getQrOrderingSettingsForBranch, qrOrderingSettingsList, brandId, branchId]);

  const viewSettings = useMemo(() => {
    return getQrViewSettingsForBranch(brandId, branchId);
  }, [getQrViewSettingsForBranch, qrViewSettingsList, brandId, branchId]);

  // States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  
  // Customizer States
  const [quantity, setQuantity] = useState(1);
  const [itemNotes, setItemNotes] = useState('');
  const [selectedToppings, setSelectedToppings] = useState<ProductTopping[]>([]);
  const [selectedVgChoices, setSelectedVgChoices] = useState<{ [groupId: string]: string[] }>({});

  // Cart State
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Checkout info
  const [customerName, setCustomerName] = useState('');
  const [tableNumber, setTableNumber] = useState(() => {
    if (!table) return '';
    const decodedTable = decodeURIComponent(table);
    if (decodedTable === 'Meja Demo 5') return '';
    return decodedTable;
  });
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'QRIS'>('CASH');

  // Receipt and Share States
  const [showShareModal, setShowShareModal] = useState(false);
  const [showCancelConfirmModal, setShowCancelConfirmModal] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const triggerLocalToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };
  
  // Session ID uniquely identifying customer browser session
  const [customerSessionId] = useState(() => {
    let sessId = localStorage.getItem('bos_customer_session_id');
    if (!sessId) {
      sessId = `sess-${Math.random().toString(36).substring(2, 11)}`;
      localStorage.setItem('bos_customer_session_id', sessId);
    }
    return sessId;
  });

  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const qrId = useMemo(() => params.get('qrId') || params.get('qr') || 'qr_default', [params]);

  // Placed Order Tracking State
  const [placedOrderId, setPlacedOrderId] = useState<string | null>(() => {
    return localStorage.getItem('bos_customer_active_order_id') || localStorage.getItem('bos_customer_active_demo_order_id');
  });

  // Retrieve full order from context to track status
  const activeOrder = useMemo(() => {
    if (!placedOrderId) return null;
    return orders.find(o => o.id === placedOrderId) || null;
  }, [orders, placedOrderId]);

  // Tracks status changes for notification sound
  const lastKnownStatusRef = useRef<string | null>(null);

  useEffect(() => {
    if (!activeOrder) {
      lastKnownStatusRef.current = null;
      return;
    }

    const currentStatus = activeOrder.status;
    const previousStatus = lastKnownStatusRef.current;

    // Only play sound if there was a previous status and it changed
    if (previousStatus && previousStatus !== currentStatus) {
      const orderBranchId = activeOrder.branchId || branchId;
      const settings = getQrOrderingSettingsForBranch(brandId, orderBranchId);
      const isSoundEnabled = settings?.enableSound !== false;

      // Play sounds on transition to accepted, preparing, ready, or completed
      const allowedStatuses = ['accepted', 'preparing', 'ready', 'completed'];
      if (isSoundEnabled && allowedStatuses.includes(currentStatus)) {
        playConfiguredSound({
          type: settings?.selectedSound || 'bell',
          customAudio: settings?.customSoundAudio || undefined,
          enableRepetition: settings?.repeatCount !== '1x',
          repeatCount: settings?.repeatCount || '1x'
        });
      }
    }

    lastKnownStatusRef.current = currentStatus;
  }, [activeOrder, brandId, branchId, getQrOrderingSettingsForBranch]);

  // If order is completed or cancelled, let customer clear it and order again
  const handleOrderAgain = () => {
    localStorage.removeItem('bos_customer_active_order_id');
    localStorage.removeItem('bos_customer_active_demo_order_id');
    localStorage.removeItem('bos_customer_demo_order_data');
    setPlacedOrderId(null);
    setCart([]);
  };

  // Filter products for this Brand
  const brandProducts = useMemo(() => {
    return products.filter(p => p.brandId === brandId && p.status !== 'inactive');
  }, [products, brandId]);

  // Filter categories for this Brand
  const brandCategories = useMemo(() => {
    return categories.filter(c => c.brandId === brandId);
  }, [categories, brandId]);

  // Filtered Products by search and category
  const filteredProducts = useMemo(() => {
    return brandProducts.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [brandProducts, searchQuery, selectedCategory]);

  // Featured / Best Seller Products (top 3)
  const featuredProducts = useMemo(() => {
    if (viewSettings.recommendationMode === 'manual') {
      const manualIds = viewSettings.recommendedProductIds || [];
      if (manualIds.length > 0) {
        return manualIds
          .map(id => brandProducts.find(p => p.id === id))
          .filter(Boolean) as typeof brandProducts;
      }
    }
    
    // Default or 'auto': use sales data to sort, or fallback to first 3 products if no sales
    const productSalesMap: { [pId: string]: number } = {};
    const relevantOrders = orders.filter(o => 
      o.brandId === brandId && 
      (branchId === 'all' || o.branchId === branchId)
    );
    relevantOrders.forEach(o => {
      o.items.forEach(item => {
        productSalesMap[item.productId] = (productSalesMap[item.productId] || 0) + item.qty;
      });
    });
    
    const hasSales = Object.values(productSalesMap).some(qty => qty > 0);
    if (!hasSales) {
      return brandProducts.slice(0, 3);
    }

    return [...brandProducts]
      .sort((a, b) => (productSalesMap[b.id] || 0) - (productSalesMap[a.id] || 0))
      .slice(0, 3);
  }, [brandProducts, viewSettings.recommendationMode, viewSettings.recommendedProductIds, orders, brandId, branchId]);

  // Reset customizer when product changes
  useEffect(() => {
    if (selectedProduct) {
      setQuantity(1);
      setItemNotes('');
      setSelectedToppings([]);
      
      // Prefill required variant group options with their defaults or first available active option
      const initialChoices: { [groupId: string]: string[] } = {};
      if (selectedProduct.variantGroupAssignments) {
        selectedProduct.variantGroupAssignments.forEach(assign => {
          const group = variantGroups.find(g => g.id === assign.groupId);
          if (group && group.options && group.options.length > 0) {
            const activeOptions = group.options.filter(o => o.status !== 'inactive');
            if (activeOptions.length > 0) {
              if (assign.defaultOptionId) {
                initialChoices[group.id] = [assign.defaultOptionId];
              } else if (assign.isRequired) {
                initialChoices[group.id] = [activeOptions[0].id];
              } else {
                initialChoices[group.id] = [];
              }
            }
          }
        });
      }
      setSelectedVgChoices(initialChoices);
    }
  }, [selectedProduct, variantGroups]);

  // Customizer - Toggle topping
  const toggleTopping = (topping: ProductTopping) => {
    setSelectedToppings(prev => {
      const exists = prev.some(t => t.id === topping.id);
      if (exists) {
        return prev.filter(t => t.id !== topping.id);
      } else {
        return [...prev, topping];
      }
    });
  };

  // Customizer - Select Variant Group option
  const handleSelectVgOption = (groupId: string, optionId: string, type: 'single' | 'multiple', isRequired: boolean) => {
    setSelectedVgChoices(prev => {
      const currentChoices = prev[groupId] || [];
      if (type === 'single') {
        // If required and clicking already selected, keep it. Otherwise toggle.
        if (isRequired && currentChoices.includes(optionId)) {
          return prev;
        }
        return {
          ...prev,
          [groupId]: currentChoices.includes(optionId) ? [] : [optionId]
        };
      } else {
        const isSelected = currentChoices.includes(optionId);
        const nextChoices = isSelected
          ? currentChoices.filter(id => id !== optionId)
          : [...currentChoices, optionId];
        return {
          ...prev,
          [groupId]: nextChoices
        };
      }
    });
  };

  // Calculate customized unit price
  const currentCustomizedPrice = useMemo(() => {
    if (!selectedProduct) return 0;
    let basePrice = selectedProduct.price;

    // Add topping prices
    const toppingsCost = selectedToppings.reduce((sum, t) => sum + (t.price || 0), 0);
    basePrice += toppingsCost;

    // Add variant group modifier prices
    if (selectedProduct.variantGroupAssignments) {
      selectedProduct.variantGroupAssignments.forEach(assign => {
        const group = variantGroups.find(g => g.id === assign.groupId);
        if (group) {
          const selectedOptionIds = selectedVgChoices[group.id] || [];
          selectedOptionIds.forEach(optId => {
            const opt = group.options.find(o => o.id === optId);
            if (opt) {
              basePrice += opt.priceModifier || 0;
            }
          });
        }
      });
    }

    return basePrice;
  }, [selectedProduct, selectedToppings, selectedVgChoices, variantGroups]);

  // Add customized item to cart
  const handleAddToCart = () => {
    if (!selectedProduct) return;

    // Ensure all required variant groups have selections
    if (selectedProduct.variantGroupAssignments) {
      const missingRequired = selectedProduct.variantGroupAssignments.some(assign => {
        if (assign.isRequired) {
          const choices = selectedVgChoices[assign.groupId] || [];
          return choices.length === 0;
        }
        return false;
      });

      if (missingRequired) {
        alert('Silakan pilih opsi wajib bertanda bintang (*).');
        return;
      }
    }

    // Assemble cart item
    const selectedVariantOptions: { groupName: string; optionName: string; priceModifier: number }[] = [];
    if (selectedProduct.variantGroupAssignments) {
      selectedProduct.variantGroupAssignments.forEach(assign => {
        const group = variantGroups.find(g => g.id === assign.groupId);
        if (group) {
          const selectedOptionIds = selectedVgChoices[group.id] || [];
          selectedOptionIds.forEach(optId => {
            const opt = group.options.find(o => o.id === optId);
            if (opt) {
              selectedVariantOptions.push({
                groupName: group.name,
                optionName: opt.name,
                priceModifier: opt.priceModifier
              });
            }
          });
        }
      });
    }

    // Compose a descriptor for the variant to group similar configurations
    const variantStr = selectedVariantOptions.map(vo => `${vo.groupName}:${vo.optionName}`).sort().join(', ');
    const toppingsStr = selectedToppings.map(t => t.name).sort().join(', ');
    const uniqueCartItemId = `${selectedProduct.id}-${variantStr}-${toppingsStr}-${itemNotes}`;

    const newCartItem: OrderItem = {
      id: uniqueCartItemId,
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      qty: quantity,
      price: currentCustomizedPrice,
      selectedVariant: variantStr || undefined,
      selectedToppings: selectedToppings.map(t => ({ name: t.name, price: t.price })),
      selectedVariantOptions,
      notes: itemNotes.trim() || undefined
    };

    setCart(prev => {
      // Check if item with exact same configuration already exists in cart
      const existingIdx = prev.findIndex(item => item.id === uniqueCartItemId);
      if (existingIdx > -1) {
        const updated = [...prev];
        updated[existingIdx].qty += quantity;
        return updated;
      }
      return [...prev, newCartItem];
    });

    setSelectedProduct(null);
  };

  // Adjust Cart Item Quantity
  const handleUpdateCartItemQty = (itemId: string, diff: number) => {
    setCart(prev => {
      return prev.map(item => {
        if (item.id === itemId) {
          const nextQty = item.qty + diff;
          return nextQty > 0 ? { ...item, qty: nextQty } : null;
        }
        return item;
      }).filter((item): item is OrderItem => item !== null);
    });
  };

  // Total Cart Items Count and Price
  const cartTotals = useMemo(() => {
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    return { count, total };
  }, [cart]);

  // Submit Order
  const handlePlaceOrder = () => {
    if (!customerName.trim()) {
      alert('Silakan masukkan nama Anda untuk memesan.');
      return;
    }
    if (orderingSettings.enableTableNumbers && !tableNumber.trim()) {
      alert('Silakan masukkan nomor meja Anda untuk memesan.');
      return;
    }
    if (cart.length === 0) {
      alert('Keranjang Anda kosong.');
      return;
    }

    try {
      const finalBranchId = brandId === 'brand-1' && branchId === 'all' ? 'branch-1' : branchId;
      const newOrder = addQrOrder(
        brandId,
        finalBranchId,
        cart,
        customerName.trim(),
        undefined, // general notes from customer
        orderingSettings.enableTableNumbers ? (tableNumber.trim() || undefined) : undefined,
        paymentMethod,
        qrId,
        customerSessionId
      );

      // Save order ID to trace status
      localStorage.setItem('bos_customer_active_order_id', newOrder.id);
      setPlacedOrderId(newOrder.id);
      setIsCartOpen(false);
    } catch (err: any) {
      alert(err?.message || 'Gagal mengirimkan pesanan.');
    }
  };

  const generateReceiptPDF = async (order: Order): Promise<File | null> => {
    const element = document.getElementById('customer-thermal-receipt');
    if (!element) {
      triggerLocalToast("Elemen struk tidak ditemukan!");
      return null;
    }

    setIsGenerating(true);
    triggerLocalToast("Menyiapkan dokumen struk...");

    // Temporarily substitute unsupported oklch declarations in document styles
    const styleElements = Array.from(document.querySelectorAll('style'));
    const originalStyles = styleElements.map(el => ({ el, text: el.textContent }));

    styleElements.forEach(el => {
      if (el.textContent && el.textContent.includes('oklch')) {
        el.textContent = el.textContent.replace(/oklch\([^)]+\)/g, 'rgb(100, 100, 100)');
      }
    });

    try {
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
      return pdfFile;
    } catch (error) {
      console.error("Failed to generate receipt PDF:", error);
      triggerLocalToast("Gagal memproses struk belanja.");
      return null;
    } finally {
      // Restore styles
      originalStyles.forEach(({ el, text }) => {
        el.textContent = text;
      });
      setIsGenerating(false);
    }
  };

  const downloadReceipt = async (order: Order) => {
    const pdfFile = await generateReceiptPDF(order);
    if (!pdfFile) return;

    try {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(pdfFile);
      link.download = `receipt-${order.orderNo}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      triggerLocalToast("Struk berhasil diunduh sebagai PDF!");
    } catch (err) {
      console.error("Download failed:", err);
      triggerLocalToast("Gagal mengunduh file.");
    }
  };

  const handleShareNative = async (order: Order) => {
    const pdfFile = await generateReceiptPDF(order);
    if (!pdfFile) return;

    if (navigator.share && navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
      try {
        await navigator.share({
          files: [pdfFile],
          title: `Struk Belanja ${order.orderNo}`,
          text: `Berikut adalah struk belanja Anda untuk order nomor ${order.orderNo}`
        });
        triggerLocalToast("Struk berhasil dibagikan!");
      } catch (err) {
        console.warn("Share failed or cancelled", err);
      }
    } else {
      // Fallback
      setShowShareModal(true);
    }
  };

  const handleSocialShare = (order: Order, platform: 'whatsapp' | 'telegram' | 'email') => {
    const text = `Halo! Berikut adalah rincian pesanan saya di ${activeBrand?.name || 'BOS Minuman'}:
No. Pesanan: ${order.orderNo}
Atas Nama: ${order.customerName}
Total Belanja: Rp ${order.total.toLocaleString('id-ID')}
Status: ${order.paymentStatus === 'paid' ? 'LUNAS' : 'Belum Bayar'}`;

    const encodedText = encodeURIComponent(text);

    if (platform === 'whatsapp') {
      window.open(`https://api.whatsapp.com/send?text=${encodedText}`, '_blank');
    } else if (platform === 'telegram') {
      window.open(`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodedText}`, '_blank');
    } else if (platform === 'email') {
      window.open(`mailto:?subject=${encodeURIComponent('Struk Belanja ' + order.orderNo)}&body=${encodedText}`, '_blank');
    }
    setShowShareModal(false);
  };

  // Status tracking helper
  const getStatusProgress = (status: string | undefined) => {
    switch (status) {
      case 'new': return { progress: 25, label: 'Menunggu Konfirmasi', desc: 'Kasir kami sedang meninjau pesanan Anda.' };
      case 'accepted': return { progress: 50, label: 'Pesanan Diterima', desc: 'Pesanan telah dikonfirmasi dan segera disiapkan.' };
      case 'preparing': return { progress: 75, label: 'Sedang Disiapkan', desc: 'Barista sedang meracik minuman segar Anda.' };
      case 'ready': return { progress: 95, label: 'Siap Diambil', desc: 'Silakan ambil pesanan Anda di meja bar kasir.' };
      case 'completed': return { progress: 100, label: 'Selesai', desc: 'Nikmati minuman Anda! Terima kasih telah berkunjung.' };
      case 'cancelled': return { progress: 0, label: 'Dibatalkan', desc: 'Maaf, pesanan Anda dibatalkan oleh kasir.' };
      case 'cancelled_by_customer': return { progress: 0, label: 'Cancelled by Customer', desc: 'Pesanan telah dibatalkan oleh Anda.' };
      default: return { progress: 10, label: 'Mengirimkan...', desc: 'Pesanan Anda sedang diproses oleh sistem.' };
    }
  };

  const statusMeta = getStatusProgress(activeOrder?.status);

  // If customer has an active order, render real-time tracking dashboard
  if (activeOrder) {
    return (
      <div id="customer_order_tracker" className="min-h-screen bg-[#FDFDFD] font-sans pb-10 select-none max-w-md mx-auto shadow-xl border-x border-neutral-100 flex flex-col justify-between relative">
        <div className="bg-emerald-600 text-white text-xs font-bold py-2.5 px-4 flex items-center justify-between sticky top-0 z-50 shadow-sm">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="bg-white text-emerald-700 text-[9px] font-black uppercase px-1.5 py-0.5 rounded shadow-xs shrink-0">LIVE</span>
            {isDemo && (
              <button
                type="button"
                id="btn_back_to_demo_login_tracker"
                onClick={() => {
                  window.location.search = '';
                }}
                className="bg-emerald-800 hover:bg-emerald-900 active:scale-95 text-white text-[9px] font-bold uppercase px-2 py-0.5 rounded transition shrink-0 border border-emerald-500/20"
              >
                Demo Login
              </button>
            )}
            <span className="truncate">Pelacakan Status Pesanan POS</span>
          </div>
          <button 
            onClick={() => {
              window.location.search = '';
            }}
            className="bg-black text-white hover:bg-neutral-900 text-[10px] font-bold uppercase px-2.5 py-1 rounded-lg transition shrink-0 ml-2"
          >
            Selesai
          </button>
        </div>
        
        {/* Tracker Header */}
        <div className="bg-black text-white p-6 rounded-b-[32px] shadow-md space-y-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center">
                <Coffee className="w-4 h-4 text-white" />
              </div>
              <span className="text-xs font-bold tracking-wider text-emerald-400 uppercase flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full inline-block animate-ping" />
                Live POS Integration
              </span>
            </div>
            {orderingSettings.enableTableNumbers ? (
              activeOrder.tableNumber && (
                <span className="bg-white/10 text-white px-3 py-1 rounded-full text-xs font-bold">
                  Meja {activeOrder.tableNumber}
                </span>
              )
            ) : (
              <span className="bg-white/10 text-white px-3 py-1 rounded-full text-xs font-bold">
                Counter Pickup / Walk-in
              </span>
            )}
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold tracking-widest text-neutral-400 block">Nomor Nota</span>
            <h1 className="text-2xl font-black tracking-tight">{activeOrder.orderNo}</h1>
            <p className="text-xs text-neutral-300 font-medium">Pelanggan: <span className="font-bold text-white">{activeOrder.customerName}</span></p>
          </div>
        </div>

        {/* Real-time Status Card */}
        <div className="p-6 flex-1 space-y-6">
          <div className="bg-white rounded-[28px] p-6 border border-neutral-100 shadow-xs space-y-6">
            <div className="text-center space-y-2">
              <div className="relative w-16 h-16 mx-auto flex items-center justify-center bg-neutral-50 rounded-full">
                {activeOrder.status === 'new' && <Clock className="w-7 h-7 text-amber-500 animate-pulse" />}
                {activeOrder.status === 'accepted' && <Check className="w-7 h-7 text-blue-500 animate-bounce" />}
                {activeOrder.status === 'preparing' && <Sparkles className="w-7 h-7 text-violet-500 animate-spin" />}
                {activeOrder.status === 'ready' && <Utensils className="w-7 h-7 text-green-500 animate-bounce" />}
                {activeOrder.status === 'completed' && <ShieldCheck className="w-7 h-7 text-green-600" />}
                {(activeOrder.status === 'cancelled' || activeOrder.status === 'cancelled_by_customer') && <X className="w-7 h-7 text-red-500" />}
              </div>
              <h2 className="text-lg font-extrabold text-black">{statusMeta.label}</h2>
              <p className="text-xs text-neutral-500 px-4 leading-relaxed font-medium">{statusMeta.desc}</p>
            </div>

            {/* Custom Status Tracker Progress Bar */}
            <div className="space-y-2">
              <div className="w-full h-2.5 bg-neutral-100 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${statusMeta.progress}%` }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  className={`h-full rounded-full ${
                    (activeOrder.status === 'cancelled' || activeOrder.status === 'cancelled_by_customer') 
                      ? 'bg-red-500' 
                      : activeOrder.status === 'ready' || activeOrder.status === 'completed'
                        ? 'bg-green-500'
                        : 'bg-black'
                  }`}
                />
              </div>

              {/* Step indicator labels */}
              <div className="grid grid-cols-4 text-[9px] font-bold text-neutral-400 uppercase text-center pt-1">
                <span className={activeOrder.status === 'new' ? 'text-black' : ''}>Diterima</span>
                <span className={activeOrder.status === 'accepted' || activeOrder.status === 'preparing' ? 'text-black' : ''}>Diproses</span>
                <span className={activeOrder.status === 'ready' ? 'text-green-600 font-extrabold' : ''}>Ready</span>
                <span className={activeOrder.status === 'completed' ? 'text-green-600 font-extrabold' : ''}>Selesai</span>
              </div>
            </div>
          </div>

          {/* Waiting Time Display */}
          {activeOrder.status !== 'completed' && activeOrder.status !== 'cancelled' && activeOrder.status !== 'cancelled_by_customer' && (
            <div className="bg-neutral-50 rounded-2xl p-4 flex items-center gap-3 border border-neutral-100">
              <Clock className="w-5 h-5 text-gray-500 shrink-0" />
              <div>
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Estimasi Tunggu</span>
                <span className="text-xs font-bold text-neutral-800">
                  {activeOrder.status === 'new' ? '~15 Menit' : activeOrder.status === 'accepted' ? '~10 Menit' : '~5 Menit'}
                </span>
              </div>
            </div>
          )}

          {/* Payment Status Bar */}
          <div className="bg-white rounded-2xl p-4 border border-neutral-100 flex justify-between items-center text-xs">
            <span className="text-gray-500 font-medium">Status Pembayaran:</span>
            <span className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
              activeOrder.paymentStatus === 'paid'
                ? 'bg-green-50 text-green-700 border border-green-100'
                : 'bg-amber-50 text-amber-700 border border-amber-100 animate-pulse'
            }`}>
              {activeOrder.paymentStatus === 'paid' ? 'LUNAS (Paid)' : 'BELUM BAYAR (Unpaid)'}
            </span>
          </div>

          {/* Items Summary list */}
          <div className="space-y-2.5">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Detail Pesanan</span>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {activeOrder.items.map((item, idx) => {
                const matchedProduct = products.find(p => p.id === item.productId);
                const productImg = matchedProduct?.image || DEFAULT_PRODUCT_PLACEHOLDER;
                return (
                  <div key={idx} className="bg-white rounded-xl p-3.5 border border-neutral-100 flex gap-3 items-start text-xs">
                    <div className="w-10 h-10 rounded-lg overflow-hidden bg-neutral-50 border border-neutral-100 shrink-0">
                      <img src={productImg} alt={item.productName} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <span className="font-bold text-black block truncate">{item.productName} <span className="text-neutral-400 font-medium">x{item.qty}</span></span>
                      {item.selectedVariant && (
                        <p className="text-[10px] text-neutral-400 font-medium leading-tight">{item.selectedVariant}</p>
                      )}
                      {item.selectedToppings && item.selectedToppings.length > 0 && (
                        <p className="text-[10px] text-neutral-400 font-semibold leading-tight">
                          Topping: {item.selectedToppings.map(t => t.name).join(', ')}
                        </p>
                      )}
                      {item.notes && (
                        <p className="text-[10px] text-amber-600 bg-amber-50 px-2 py-0.5 rounded italic font-medium w-max">
                          Note: "{item.notes}"
                        </p>
                      )}
                    </div>
                    <span className="font-extrabold text-black shrink-0">Rp {(item.price * item.qty).toLocaleString('id-ID')}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Download & Share Receipt Section */}
        {(activeOrder.paymentStatus === 'paid' || activeOrder.status === 'completed') && (
          <div className="p-6 pt-0 space-y-2.5">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block text-center">Struk Pembelian</span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => downloadReceipt(activeOrder)}
                disabled={isGenerating}
                className="flex items-center justify-center gap-2 py-3 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 disabled:opacity-50 text-xs font-bold rounded-xl transition border border-neutral-200/60"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Struk</span>
              </button>
              <button
                type="button"
                onClick={() => handleShareNative(activeOrder)}
                disabled={isGenerating}
                className="flex items-center justify-center gap-2 py-3 bg-black hover:bg-neutral-900 text-white disabled:opacity-50 text-xs font-bold rounded-xl transition shadow-xs"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Bagikan Struk</span>
              </button>
            </div>
          </div>
        )}

        {/* Action Button */}
        <div className="p-6 pt-0">
          {(activeOrder.status === 'completed' || activeOrder.status === 'cancelled' || activeOrder.status === 'cancelled_by_customer') ? (
            <button
              onClick={handleOrderAgain}
              className="w-full py-4 bg-black text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-md hover:bg-neutral-900 transition flex items-center justify-center gap-2"
            >
              <span>Pesan Menu Lain</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <div className="text-center space-y-3">
              {activeOrder.status === 'new' && (
                <button
                  type="button"
                  id="btn_cancel_order_customer"
                  onClick={() => setShowCancelConfirmModal(true)}
                  className="w-full py-3.5 bg-red-50 hover:bg-red-100/80 active:scale-[0.99] text-red-600 rounded-2xl text-xs font-black uppercase tracking-wider transition-all duration-150 flex items-center justify-center gap-2 border border-red-200/50 shadow-xs"
                >
                  <X className="w-4 h-4" />
                  <span>Batalkan Pesanan</span>
                </button>
              )}
              <p className="text-[10px] text-neutral-400 font-semibold">Gunakan halaman ini untuk memantau status pembuatan minuman Anda secara real-time.</p>
              <button 
                onClick={handleOrderAgain}
                className="text-[11px] font-bold text-neutral-500 hover:text-black underline"
              >
                Pesan menu tambahan
              </button>
            </div>
          )}
        </div>

        {/* Hidden Thermal Receipt Container for PDF generation */}
        <div className="absolute left-[-9999px] top-[-9999px]">
          <div 
            id="customer-thermal-receipt" 
            className="w-[300px] bg-white p-6 text-black font-mono text-[11px] leading-relaxed select-text text-left"
            style={{ fontFamily: "'Courier New', Courier, monospace" }}
          >
            <div className="text-center space-y-1 mb-4">
              <h3 className="text-base font-extrabold uppercase tracking-tight">{activeBrand?.name || 'BOS Minuman'}</h3>
              <p className="text-[10px] text-neutral-600 leading-normal">{activeBranch?.name || 'Cabang Utama'}</p>
              <p className="text-[9px] text-neutral-500 leading-normal">{activeBranch?.address || 'Jl. Teuku Umar No. 100'}</p>
              <p className="text-[9px] text-neutral-500 leading-normal">Telp: {activeBranch?.phone || '081123456789'}</p>
            </div>

            <div className="border-b border-dashed border-black my-2" />

            <div className="space-y-0.5 text-[9px] text-neutral-700">
              <div className="flex justify-between">
                <span>No. Transaksi:</span>
                <span className="font-bold">{activeOrder.orderNo}</span>
              </div>
              <div className="flex justify-between">
                <span>Tanggal:</span>
                <span>{new Date(activeOrder.timestamp || Date.now()).toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between">
                <span>Pelanggan:</span>
                <span className="font-bold">{activeOrder.customerName}</span>
              </div>
              {orderingSettings.enableTableNumbers ? (
                activeOrder.tableNumber && (
                  <div className="flex justify-between">
                    <span>Meja:</span>
                    <span className="font-bold">Meja #{activeOrder.tableNumber}</span>
                  </div>
                )
              ) : (
                <div className="flex justify-between">
                  <span>Layanan:</span>
                  <span className="font-bold">Counter Pickup / Walk-in</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Metode Bayar:</span>
                <span className="font-bold">{activeOrder.paymentMethod || 'QRIS'}</span>
              </div>
              <div className="flex justify-between">
                <span>Status:</span>
                <span className="font-bold uppercase text-emerald-600">{activeOrder.paymentStatus === 'paid' ? 'LUNAS (PAID)' : 'BELUM BAYAR'}</span>
              </div>
            </div>

            <div className="border-b border-dashed border-black my-2" />

            {/* Items */}
            <div className="space-y-2 py-1 text-[9px]">
              {activeOrder.items.map((item, idx) => (
                <div key={idx} className="space-y-0.5">
                  <div className="flex justify-between font-bold">
                    <span>{item.productName} (x{item.qty})</span>
                    <span>Rp {(item.price * item.qty).toLocaleString('id-ID')}</span>
                  </div>
                  {item.selectedVariant && (
                    <p className="text-[8px] text-neutral-600 pl-2">- Varian: {item.selectedVariant}</p>
                  )}
                  {item.selectedToppings && item.selectedToppings.length > 0 && (
                    <p className="text-[8px] text-neutral-600 pl-2">- Toppings: {item.selectedToppings.map(t => t.name).join(', ')}</p>
                  )}
                </div>
              ))}
            </div>

            <div className="border-b border-dashed border-black my-2" />

            <div className="space-y-0.5 text-[9px] font-bold">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>Rp {activeOrder.total.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between text-neutral-700 font-normal">
                <span>Pajak (PB1 10%):</span>
                <span>Sudah Termasuk</span>
              </div>
              <div className="flex justify-between text-base pt-1 font-black">
                <span>TOTAL:</span>
                <span>Rp {activeOrder.total.toLocaleString('id-ID')}</span>
              </div>
            </div>

            <div className="border-b border-dashed border-black my-4" />

            <div className="text-center text-[9px] space-y-1 text-neutral-600">
              <p className="font-bold">Terima Kasih Atas Kunjungan Anda</p>
              <p>Struk ini merupakan bukti pembayaran sah.</p>
              <p className="text-[8px] text-neutral-400 mt-2">Powered by BOS MSME OS</p>
            </div>
          </div>
        </div>

        {/* Custom Share Dialog / Bottom Sheet Fallback */}
        <AnimatePresence>
          {showShareModal && (
            <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 font-sans">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowShareModal(false)}
                className="absolute inset-0"
              />
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 220 }}
                className="relative w-full max-w-md bg-white rounded-t-[32px] p-6 space-y-5 z-10 shadow-xl"
              >
                <div className="w-12 h-1.5 bg-neutral-200 rounded-full mx-auto" />
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-black text-black">Bagikan Struk Belanja</h3>
                  <button 
                    onClick={() => setShowShareModal(false)}
                    className="p-1 rounded-full hover:bg-neutral-100 text-neutral-500"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={() => handleSocialShare(activeOrder, 'whatsapp')}
                    className="flex flex-col items-center justify-center p-4 bg-emerald-50 hover:bg-emerald-100/80 rounded-2xl transition border border-emerald-100/60 text-emerald-800 space-y-2"
                  >
                    <div className="w-10 h-10 bg-emerald-500 text-white rounded-full flex items-center justify-center font-black flex justify-center items-center">WA</div>
                    <span className="text-[10px] font-bold">WhatsApp</span>
                  </button>
                  <button
                    onClick={() => handleSocialShare(activeOrder, 'telegram')}
                    className="flex flex-col items-center justify-center p-4 bg-sky-50 hover:bg-sky-100/80 rounded-2xl transition border border-sky-100/60 text-sky-800 space-y-2"
                  >
                    <div className="w-10 h-10 bg-sky-500 text-white rounded-full flex items-center justify-center font-black flex justify-center items-center">TG</div>
                    <span className="text-[10px] font-bold">Telegram</span>
                  </button>
                  <button
                    onClick={() => handleSocialShare(activeOrder, 'email')}
                    className="flex flex-col items-center justify-center p-4 bg-red-50 hover:bg-red-100/80 rounded-2xl transition border border-red-100/60 text-red-800 space-y-2"
                  >
                    <div className="w-10 h-10 bg-red-500 text-white rounded-full flex items-center justify-center font-black flex justify-center items-center">✉</div>
                    <span className="text-[10px] font-bold">Email</span>
                  </button>
                </div>
              </motion.div>
            </div>
          )}

          {showCancelConfirmModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 font-sans p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowCancelConfirmModal(false)}
                className="absolute inset-0"
              />
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                transition={{ type: 'spring', damping: 25, stiffness: 220 }}
                className="relative w-full max-w-sm bg-white rounded-[28px] p-6 space-y-5 z-10 shadow-2xl border border-neutral-100 text-center"
              >
                <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto">
                  <X className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-black text-black">Batalkan Pesanan?</h3>
                  <p className="text-xs text-neutral-500 font-medium">Are you sure you want to cancel this order? Tindakan ini tidak dapat dibatalkan.</p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCancelConfirmModal(false)}
                    className="py-3 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold rounded-xl transition"
                  >
                    Kembali
                  </button>
                  <button
                    type="button"
                    id="btn_confirm_cancel_order_customer"
                    onClick={() => {
                      updateQrOrderStatus(activeOrder.id, 'cancelled_by_customer');
                      setShowCancelConfirmModal(false);
                      triggerLocalToast('Pesanan berhasil dibatalkan');
                    }}
                    className="py-3 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition shadow-sm"
                  >
                    Ya, Batalkan
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Local Toast Banner */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-black text-white px-5 py-3 rounded-full text-xs font-bold shadow-2xl flex items-center gap-2 z-[110]"
            >
              <div className="w-2 h-2 bg-emerald-400 rounded-full animate-ping" />
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Fallback if brand or branch is incorrect
  if (!activeBrand || !activeBranch) {
    return (
      <div className="min-h-screen bg-neutral-50 flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-xs border border-neutral-100 mb-4">
          <Coffee className="w-8 h-8 text-neutral-400" />
        </div>
        <h1 className="text-lg font-extrabold text-neutral-900">QR Code Tidak Valid</h1>
        <p className="text-xs text-neutral-500 mt-2 max-w-xs leading-relaxed">
          Silakan pindai ulang QR Code resmi yang berada di meja atau konter kasir BOS Minuman untuk memesan.
        </p>
      </div>
    );
  }

  return (
    <div id="customer_ordering_portal" className="min-h-screen bg-[#FAFAFA] font-sans pb-28 select-none max-w-md mx-auto shadow-2xl border-x border-neutral-100 relative">
      
        <div className="bg-emerald-600 text-white text-xs font-bold py-2.5 px-4 flex items-center justify-between sticky top-0 z-50 shadow-sm">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="bg-white text-emerald-700 text-[9px] font-black uppercase px-1.5 py-0.5 rounded shadow-xs shrink-0">LIVE</span>
            {isDemo && (
              <button
                type="button"
                id="btn_back_to_demo_login"
                onClick={() => {
                  window.location.search = '';
                }}
                className="bg-emerald-800 hover:bg-emerald-900 active:scale-95 text-white text-[9px] font-bold uppercase px-2 py-0.5 rounded transition shrink-0 border border-emerald-500/20"
              >
                Demo Login
              </button>
            )}
            <span className="truncate">Sistem QR Order Terintegrasi POS</span>
          </div>
        </div>

      {/* 1. Brand Cover Banner */}
      <div className="relative h-44 bg-neutral-900 text-white overflow-hidden flex flex-col justify-end p-5">
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent z-10" />
        <img 
          src={viewSettings.coverImage || viewSettings.banner || "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=500&auto=format&fit=crop&q=80"}
          alt={activeBrand.name}
          className="absolute inset-0 w-full h-full object-cover opacity-65"
          referrerPolicy="no-referrer"
        />

        {/* Brand Information Overlaid */}
        <div className="relative z-20 space-y-1.5">
          <div className="flex items-center gap-3">
            {(viewSettings.logo || activeBrand.logo) && (
              <img 
                src={viewSettings.logo || activeBrand.logo}
                alt="Logo"
                className="w-12 h-12 rounded-xl object-cover bg-white p-0.5 border border-white/20 shadow-sm shrink-0"
                referrerPolicy="no-referrer"
              />
            )}
            <div>
              <h1 className="text-2xl font-black tracking-tight">{activeBrand.name}</h1>
              <div className="flex items-center gap-1 text-[10px] text-neutral-300 font-semibold">
                <MapPin className="w-3 h-3 text-neutral-400 shrink-0" />
                <span className="truncate">{activeBranch.name}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Customer Welcome Bar */}
      <div className="bg-white px-5 py-3.5 border-b border-neutral-100 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div 
            style={{ backgroundColor: viewSettings.themeColor || '#10b981' }}
            className="w-2.5 h-2.5 rounded-full animate-ping" 
          />
          <span className="text-[11px] font-extrabold text-neutral-800 uppercase tracking-wide">Pemesanan Mandiri Aktif</span>
        </div>
        <div className="flex items-center gap-1 text-[11px] text-neutral-400 font-semibold">
          <Clock className="w-3.5 h-3.5" />
          <span>Antrean: {viewSettings.estimatedPrepTime || '~10 mnt'}</span>
        </div>
      </div>

      {/* Welcome Message Description */}
      {viewSettings.welcomeMessage && (
        <div className="bg-white px-5 py-3 border-b border-neutral-100">
          <p className="text-xs text-neutral-500 font-medium leading-relaxed italic">
            "{viewSettings.welcomeMessage}"
          </p>
        </div>
      )}

      {/* Promotional Banners slider */}
      {viewSettings.promotionalBanners && viewSettings.promotionalBanners.length > 0 && (
        <div className="bg-white py-4 border-b border-neutral-100 overflow-hidden">
          {/* Section title for context */}
          <div className="px-5 mb-2.5 flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-widest flex items-center gap-1.5">
              <Sparkles 
                style={{ color: viewSettings.themeColor || '#10b981' }}
                className="w-3.5 h-3.5 animate-pulse" 
              />
              Promo & Penawaran Spesial
            </span>
            <div className="flex gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-neutral-300" />
              <span className="w-1.5 h-1.5 rounded-full bg-neutral-200" />
            </div>
          </div>

          <div className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar px-5 pb-1">
            {viewSettings.promotionalBanners.map((promo, idx) => (
              <div 
                key={idx} 
                className={`flex items-start gap-3 shrink-0 snap-center bg-neutral-50 p-4 rounded-2xl border border-neutral-200/60 shadow-3xs transition duration-300 hover:shadow-2xs ${
                  viewSettings.promotionalBanners.length === 1 ? 'w-full' : 'w-[85%] max-w-[320px]'
                }`}
              >
                <div 
                  style={{ backgroundColor: (viewSettings.themeColor || '#10b981') + '15', color: viewSettings.themeColor || '#10b981' }}
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                >
                  <Sparkles className="w-4.5 h-4.5" />
                </div>
                <div className="space-y-1 flex-1 min-w-0">
                  <span 
                    style={{ color: viewSettings.themeColor || '#10b981' }}
                    className="text-[9px] font-black uppercase tracking-wider block"
                  >
                    PROMO {idx + 1}
                  </span>
                  <p className="text-xs font-bold text-neutral-800 leading-relaxed whitespace-normal break-words">
                    {promo}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Search and Categories Filter Bar */}
      <div className="sticky top-0 bg-white/95 backdrop-blur-md z-30 p-4 border-b border-neutral-100/80 space-y-3 shadow-xs">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input 
            type="text" 
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Cari minuman favoritmu di sini..."
            className="w-full pl-10 pr-4 py-2.5 bg-neutral-50 border border-neutral-100 rounded-2xl text-xs font-semibold text-black placeholder-gray-400 focus:outline-none focus:border-neutral-300 transition"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-black">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Categories Carousel */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar -mx-4 px-4">
          <button
            onClick={() => setSelectedCategory('all')}
            style={selectedCategory === 'all' ? { backgroundColor: viewSettings.themeColor || '#000000' } : {}}
            className={`px-4 py-2 rounded-full text-xs font-bold transition shrink-0 ${
              selectedCategory === 'all'
                ? 'text-white shadow-sm font-black'
                : 'bg-neutral-50 text-neutral-600 hover:bg-neutral-100'
            }`}
          >
            Semua Menu
          </button>
          {brandCategories.map(cat => {
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.name)}
                style={selectedCategory === cat.name ? { backgroundColor: viewSettings.themeColor || '#000000' } : {}}
                className={`px-4 py-2 rounded-full text-xs font-bold transition shrink-0 ${
                  selectedCategory === cat.name
                    ? 'text-white shadow-sm font-black'
                    : 'bg-neutral-50 text-neutral-600 hover:bg-neutral-100'
                }`}
              >
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Menu Items Section */}
      <div className="p-4 space-y-6">
        
        {/* Featured Items Block (rendered only on all menu start) */}
        {selectedCategory === 'all' && !searchQuery && featuredProducts.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-1">
              <Heart className="w-4 h-4 text-red-500 fill-red-500" />
              <h2 className="text-xs font-extrabold text-neutral-400 uppercase tracking-widest">Paling Populer (Best Sellers)</h2>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              {featuredProducts.map(p => (
                <button
                  key={p.id}
                  onClick={() => setSelectedProduct(p)}
                  className="bg-white rounded-3xl p-3.5 text-left border border-neutral-100 shadow-xs space-y-3 hover:shadow-md transition group"
                >
                  <div className="relative h-28 rounded-2xl overflow-hidden bg-neutral-50">
                    <img 
                      src={p.image || DEFAULT_PRODUCT_PLACEHOLDER} 
                      alt={p.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xs font-bold text-neutral-800 line-clamp-1 group-hover:text-black transition">{p.name}</h3>
                    <p className="text-[10px] text-gray-400 font-semibold">{p.category}</p>
                    <div className="flex justify-between items-center pt-1.5">
                      <span className="text-xs font-black text-black">Rp {p.price.toLocaleString('id-ID')}</span>
                      <span className="w-7 h-7 bg-neutral-900 text-white rounded-full flex items-center justify-center font-bold text-xs hover:bg-black">+</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Core Products List */}
        <div className="space-y-3">
          <h2 className="text-xs font-extrabold text-neutral-400 uppercase tracking-widest">
            {selectedCategory === 'all' ? 'Daftar Menu' : selectedCategory} ({filteredProducts.length})
          </h2>

          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-neutral-100 flex flex-col items-center justify-center">
              <Utensils className="w-10 h-10 text-neutral-200 mb-3" />
              <h3 className="text-xs font-bold text-neutral-800">Menu Tidak Ditemukan</h3>
              <p className="text-[11px] text-neutral-400 mt-1">Gunakan kata kunci pencarian lain.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredProducts.map(p => (
                <button
                  key={p.id}
                  onClick={() => setSelectedProduct(p)}
                  className="w-full bg-white rounded-3xl p-3.5 text-left border border-neutral-100 shadow-xs flex gap-3.5 hover:shadow-md transition group"
                >
                  <div className="w-20 h-20 bg-neutral-50 rounded-2xl overflow-hidden shrink-0">
                    <img 
                      src={p.image || DEFAULT_PRODUCT_PLACEHOLDER} 
                      alt={p.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="flex-1 flex flex-col justify-between py-0.5">
                    <div className="space-y-0.5">
                      <span className="text-[9px] font-bold text-neutral-400 uppercase tracking-wider">{p.category}</span>
                      <h3 className="text-xs font-bold text-neutral-800 line-clamp-1 group-hover:text-black transition">{p.name}</h3>
                      <p className="text-[10px] text-neutral-400 line-clamp-1">Formula resep premium terjamin segar.</p>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-black text-black">Rp {p.price.toLocaleString('id-ID')}</span>
                      <span className="px-3 py-1 bg-neutral-50 group-hover:bg-neutral-900 group-hover:text-white rounded-full text-[10px] font-extrabold text-neutral-700 transition">
                        Pilih +
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* 5. ITEM CUSTOMIZER BOTTOM SHEET / DIALOG */}
      <AnimatePresence>
        {selectedProduct && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center p-4">
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="bg-white rounded-t-[32px] rounded-b-[24px] w-full max-w-md shadow-2xl overflow-hidden flex flex-col max-h-[90vh] md:max-h-[85vh] border border-neutral-100"
            >
              {/* Product Hero Image - 35-45% of modal height */}
              <div className="w-full h-[35vh] min-h-[220px] max-h-[300px] relative overflow-hidden shrink-0 bg-neutral-100">
                <img 
                  src={selectedProduct.image || DEFAULT_PRODUCT_PLACEHOLDER} 
                  alt={selectedProduct.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                
                {/* Visual Glassmorphism overlay on top of image */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/10 via-transparent to-black/20" />

                {/* Floating Apple-Style Close Button */}
                <button 
                  type="button"
                  id="btn_close_customizer"
                  onClick={() => setSelectedProduct(null)} 
                  className="absolute top-4 right-4 w-9 h-9 bg-white/80 backdrop-blur-md rounded-full flex items-center justify-center shadow-md hover:bg-white active:scale-90 transition duration-200 shrink-0 z-10"
                >
                  <X className="w-4 h-4 text-neutral-800" />
                </button>
              </div>

              {/* Product Prominent Details Area */}
              <div className="px-6 pt-5 pb-4 border-b border-neutral-100 shrink-0 bg-white">
                <div className="flex justify-between items-start gap-4">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <span className="text-[10px] text-neutral-400 font-extrabold uppercase tracking-widest block">
                      {selectedProduct.category}
                    </span>
                    <h3 className="text-xl md:text-2xl font-black text-black leading-tight tracking-tight truncate">
                      {selectedProduct.name}
                    </h3>
                    <p className="text-xs text-neutral-500 font-medium leading-relaxed">
                      {getProductDescription(selectedProduct)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[9px] font-extrabold text-neutral-400 block uppercase tracking-widest mb-0.5">
                      Harga Base
                    </span>
                    <span className="text-lg md:text-xl font-black text-black block">
                      Rp {selectedProduct.price.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Options Scroll Container - Styled with subtle off-white background */}
              <div className="flex-1 overflow-y-auto space-y-6 px-6 py-5 bg-neutral-50/40">
                
                {/* 1. Toppings Section */}
                {selectedProduct.toppings.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-widest flex items-center gap-1.5">
                        <span className="w-1 h-3.5 bg-black rounded-full" />
                        Ekstra Topping
                      </span>
                      <span className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider bg-neutral-100 px-2 py-0.5 rounded-md">
                        Pilih Banyak
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2">
                      {selectedProduct.toppings.map(t => {
                        const isSelected = selectedToppings.some(top => top.id === t.id);
                        return (
                          <button
                            key={t.id}
                            id={`topping_chip_${t.id}`}
                            type="button"
                            onClick={() => toggleTopping(t)}
                            className={`px-3.5 py-3 rounded-2xl border text-left flex flex-col justify-between gap-1 transition duration-200 ${
                              isSelected
                                ? 'border-black bg-black text-white shadow-sm font-bold'
                                : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 hover:border-neutral-300'
                            }`}
                          >
                            <span className="text-xs font-bold line-clamp-1">{t.name}</span>
                            <span className={`text-[10px] font-semibold ${isSelected ? 'text-neutral-300' : 'text-neutral-500'}`}>
                              +Rp {t.price.toLocaleString('id-ID')}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 2. Variant Groups Section */}
                {selectedProduct.variantGroupAssignments && selectedProduct.variantGroupAssignments.length > 0 && (
                  <div className="space-y-6">
                    {(selectedProduct.variantGroupAssignments || [])
                      .map(assign => {
                        const group = variantGroups.find(g => g.id === assign.groupId);
                        return { assign, group };
                      })
                      .filter(item => item.group !== undefined)
                      .sort((a, b) => (a.assign.order || 0) - (b.assign.order || 0))
                      .map(({ assign, group }) => {
                        if (!group) return null;
                        const choices = selectedVgChoices[group.id] || [];
                        return (
                          <div key={group.id} className="space-y-3">
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-widest flex items-center gap-1.5">
                                <span className="w-1 h-3.5 bg-black rounded-full" />
                                {group.name}
                                {assign.isRequired && <span className="text-red-500 font-extrabold">*</span>}
                              </span>
                              <span className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider bg-neutral-100 px-2 py-0.5 rounded-md">
                                {assign.isRequired ? 'Wajib' : 'Opsional'}
                              </span>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              {(group.options || []).map(opt => {
                                const isSelected = choices.includes(opt.id);
                                return (
                                  <button
                                    key={opt.id}
                                    id={`vg_option_${group.id}_${opt.id}`}
                                    type="button"
                                    onClick={() => handleSelectVgOption(group.id, opt.id, group.selectionType, assign.isRequired)}
                                    className={`px-4 py-2.5 rounded-2xl border text-xs font-bold transition duration-200 flex items-center gap-1.5 ${
                                      isSelected
                                        ? 'border-black bg-black text-white shadow-sm font-black'
                                        : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 hover:border-neutral-300'
                                    }`}
                                  >
                                    <span>{opt.name}</span>
                                    {opt.priceModifier > 0 && (
                                      <span className={`text-[10px] ${isSelected ? 'text-neutral-300 font-bold' : 'text-neutral-500 font-semibold'}`}>
                                        (+Rp {opt.priceModifier.toLocaleString('id-ID')})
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

                {/* 3. Item Note Section */}
                <div className="space-y-3">
                  <span className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-widest flex items-center gap-1.5">
                    <span className="w-1 h-3.5 bg-black rounded-full" />
                    Catatan Khusus (Notes)
                  </span>
                  <div className="relative">
                    <input 
                      type="text"
                      id="input_item_notes"
                      value={itemNotes}
                      onChange={e => setItemNotes(e.target.value)}
                      placeholder="Contoh: Sedikit es, kurangi manis, tanpa krim..."
                      className="w-full px-4 py-3 bg-white border border-neutral-200 rounded-2xl text-xs font-semibold placeholder-neutral-400 focus:outline-none focus:border-black focus:ring-1 focus:ring-black transition duration-200 shadow-3xs"
                    />
                  </div>
                </div>

              </div>

              {/* Fixed Sticky Bottom Control Panel */}
              <div className="p-5 border-t border-neutral-100 bg-white shrink-0 flex items-center gap-4">
                {/* Quantity Adjuster Side-by-Side */}
                <div className="flex items-center justify-between bg-neutral-100 p-1 rounded-2xl border border-neutral-200/60 shrink-0">
                  <button 
                    type="button"
                    id="btn_qty_minus"
                    onClick={() => setQuantity(q => Math.max(1, q - 1))}
                    className="w-8 h-8 bg-white border border-neutral-200/60 rounded-xl flex items-center justify-center font-bold text-neutral-800 hover:bg-neutral-50 hover:text-black active:scale-95 transition"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-black w-8 text-center text-black">{quantity}</span>
                  <button 
                    type="button"
                    id="btn_qty_plus"
                    onClick={() => setQuantity(q => q + 1)}
                    className="w-8 h-8 bg-white border border-neutral-200/60 rounded-xl flex items-center justify-center font-bold text-neutral-800 hover:bg-neutral-50 hover:text-black active:scale-95 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Confirm Action Button */}
                <button
                  type="button"
                  id="btn_add_to_cart"
                  onClick={handleAddToCart}
                  className="flex-1 py-3.5 bg-black hover:bg-neutral-900 active:scale-[0.98] text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-md transition duration-200 flex justify-between items-center px-5 gap-2"
                >
                  <span>Masukkan Keranjang</span>
                  <span className="bg-white/20 px-2.5 py-1 rounded-lg text-[10px] font-black tracking-normal text-white">
                    Rp {(currentCustomizedPrice * quantity).toLocaleString('id-ID')}
                  </span>
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 6. FLOATING FLOATING CART BAR */}
      {cartTotals.count > 0 && !isCartOpen && (
        <div className="fixed bottom-6 inset-x-6 z-40 max-w-sm mx-auto">
          <motion.button
            layoutId="floating_cart_button"
            onClick={() => setIsCartOpen(true)}
            className="w-full bg-black text-white py-4 px-5 rounded-2xl shadow-xl flex justify-between items-center hover:bg-neutral-900 transition"
          >
            <div className="flex items-center gap-2.5">
              <div className="relative w-8 h-8 bg-white/15 rounded-xl flex items-center justify-center">
                <ShoppingBag className="w-4 h-4 text-white" />
                <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                  {cartTotals.count}
                </span>
              </div>
              <div className="text-left">
                <span className="text-[10px] text-neutral-400 block font-bold uppercase tracking-wider">Keranjang Pesanan</span>
                <span className="text-xs font-extrabold text-white">{cartTotals.count} Item Terpilih</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs font-black">Rp {cartTotals.total.toLocaleString('id-ID')}</span>
              <ChevronRight className="w-4 h-4 text-neutral-300" />
            </div>
          </motion.button>
        </div>
      )}

      {/* 7. CART DETAIL BOTTOM DRAWER */}
      <AnimatePresence>
        {isCartOpen && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center p-4">
            <motion.div 
              layoutId="floating_cart_button"
              className="bg-white rounded-t-[32px] rounded-b-[24px] w-full max-w-md p-6 space-y-5 shadow-2xl flex flex-col max-h-[90vh]"
            >
              {/* Cart Drawer Header */}
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-black" />
                  <h3 className="text-base font-extrabold text-black">Konfirmasi Pesanan Anda</h3>
                </div>
                <button 
                  onClick={() => setIsCartOpen(false)} 
                  className="w-8 h-8 bg-neutral-100 rounded-full flex items-center justify-center hover:bg-neutral-200 transition"
                >
                  <X className="w-4 h-4 text-neutral-500" />
                </button>
              </div>

              {/* Items List in Cart */}
              <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 py-1">
                {cart.map(item => {
                  const matchedProduct = products.find(p => p.id === item.productId);
                  const productImg = matchedProduct?.image || DEFAULT_PRODUCT_PLACEHOLDER;
                  return (
                    <div key={item.id} className="bg-white rounded-2xl p-4 border border-neutral-100 flex gap-3.5 items-start text-xs">
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-neutral-50 border border-neutral-100 shrink-0">
                        <img src={productImg} alt={item.productName} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <h4 className="font-bold text-black text-xs leading-tight block truncate">{item.productName}</h4>
                        {item.selectedVariant && (
                          <p className="text-[10px] text-neutral-400 font-semibold leading-tight">{item.selectedVariant}</p>
                        )}
                        {item.selectedToppings && item.selectedToppings.length > 0 && (
                          <p className="text-[10px] text-neutral-400 font-semibold leading-tight">
                            Topping: {item.selectedToppings.map(t => t.name).join(', ')}
                          </p>
                        )}
                        {item.notes && (
                          <p className="text-[10px] text-amber-600 bg-amber-50 px-2 py-0.5 rounded italic font-medium w-max">
                            Note: "{item.notes}"
                          </p>
                        )}
                        <span className="text-xs font-black text-neutral-800 block mt-1.5">
                          Rp {item.price.toLocaleString('id-ID')} / Porsi
                        </span>
                      </div>

                      <div className="flex flex-col items-end gap-3 shrink-0">
                        <span className="font-extrabold text-black text-xs">
                          Rp {(item.price * item.qty).toLocaleString('id-ID')}
                        </span>
                        {/* Cart Item Quantity Adjuster */}
                        <div className="flex items-center gap-2 bg-neutral-50 p-1 rounded-full border border-neutral-100">
                          <button 
                            onClick={() => handleUpdateCartItemQty(item.id, -1)}
                            className="w-6 h-6 bg-white rounded-full flex items-center justify-center hover:bg-neutral-100"
                          >
                            <Minus className="w-2.5 h-2.5 text-neutral-600" />
                          </button>
                          <span className="text-[11px] font-black w-4 text-center">{item.qty}</span>
                          <button 
                            onClick={() => handleUpdateCartItemQty(item.id, 1)}
                            className="w-6 h-6 bg-white rounded-full flex items-center justify-center hover:bg-neutral-100"
                          >
                            <Plus className="w-2.5 h-2.5 text-neutral-600" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Checkout Fields Form */}
                <div className="bg-neutral-50 rounded-2xl p-4.5 border border-neutral-100 space-y-4">
                  <span className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-widest block">Kredensial & Lokasi Antrean</span>
                  
                  {/* Name Input */}
                  <div className="space-y-1">
                    <label className="text-[10px] text-neutral-400 font-extrabold uppercase tracking-wide block">Nama Pemesan <span className="text-red-500 font-black">*</span></label>
                    <input 
                      type="text" 
                      value={customerName}
                      onChange={e => setCustomerName(e.target.value)}
                      placeholder="Masukkan nama panggilan Anda..."
                      className="w-full px-3.5 py-2.5 bg-white border border-neutral-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-neutral-400"
                    />
                  </div>

                  {/* Table Number Input */}
                  {orderingSettings.enableTableNumbers && (
                    <div className="space-y-1">
                      <label className="text-[10px] text-neutral-400 font-extrabold uppercase tracking-wide block">
                        <span>Nomor Meja <span className="text-red-500 font-black">*</span></span>
                      </label>
                      <input 
                        type="text" 
                        value={tableNumber}
                        onChange={e => setTableNumber(e.target.value)}
                        placeholder="Masukkan nomor meja Anda (Wajib)..."
                        className="w-full px-3.5 py-2.5 bg-white border border-neutral-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-neutral-400"
                      />
                    </div>
                  )}

                  {/* Payment Method Selector */}
                  <div className="space-y-2">
                    <label className="text-[10px] text-neutral-400 font-extrabold uppercase tracking-wide block">Pilihan Pembayaran</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('CASH')}
                        className={`py-2.5 text-center text-xs font-bold rounded-xl border transition ${
                          paymentMethod === 'CASH'
                            ? 'bg-black text-white border-black font-extrabold'
                            : 'bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50'
                        }`}
                      >
                        Bayar di Kasir (Cash)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('QRIS')}
                        className={`py-2.5 text-center text-xs font-bold rounded-xl border transition ${
                          paymentMethod === 'QRIS'
                            ? 'bg-black text-white border-black font-extrabold'
                            : 'bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50'
                        }`}
                      >
                        Scan Static QRIS
                      </button>
                    </div>
                  </div>
                </div>

                {/* Subtotal Calculation summary */}
                <div className="space-y-1.5 p-1 text-xs">
                  <div className="flex justify-between font-semibold text-neutral-500">
                    <span>Subtotal Menu</span>
                    <span>Rp {cartTotals.total.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-neutral-500">
                    <span>Biaya Layanan & Pajak</span>
                    <span className="text-green-600 font-bold">Rp 0 (Gratis)</span>
                  </div>
                  <div className="flex justify-between font-black text-neutral-900 border-t border-neutral-100 pt-2 text-sm mt-1">
                    <span>Total Tagihan</span>
                    <span>Rp {cartTotals.total.toLocaleString('id-ID')}</span>
                  </div>
                </div>
              </div>

              {/* Action Submit Checkout */}
              <div className="pt-3 border-t border-neutral-100">
                <button
                  onClick={handlePlaceOrder}
                  className="w-full py-4 bg-green-600 text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-md hover:bg-green-700 transition flex items-center justify-center gap-2"
                >
                  <span>Kirim Pesanan Sekarang</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

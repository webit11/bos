import React, { useState, useMemo } from 'react';
import { 
  Search, Filter, Calendar, ArrowDownLeft, ArrowUpRight, ArrowRightLeft, 
  Sliders, ClipboardCheck, Layers, Download, RefreshCw, FileSpreadsheet, 
  FileText, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, 
  ArrowUpDown, ArrowUp, ArrowDown, Eye, X, CheckCircle2, Clock, 
  Building2, User, Hash, Package, ShieldCheck, Activity, Info, Truck
} from 'lucide-react';
import { useStateContext } from '../context/StateContext';
import { InventoryTransaction, InventoryTxType } from '../types';

export interface InventoryLedgerTableProps {
  initialBranchId?: string;
  initialMaterialId?: string;
  hideHeaderSummary?: boolean;
}

export const InventoryLedgerTable: React.FC<InventoryLedgerTableProps> = ({
  initialBranchId = 'all',
  initialMaterialId = 'all',
  hideHeaderSummary = false,
}) => {
  const {
    inventoryTransactions,
    ingredients,
    branches,
    warehouses,
    transfers,
    selectedBrandId,
    brands,
    workingDate,
    workingTimezoneAbbrev,
    formatDateInBusinessTz
  } = useStateContext();

  // --- FILTER STATES ---
  const [searchQuery, setSearchQuery] = useState('');
  const [refSearchQuery, setRefSearchQuery] = useState('');
  const [datePreset, setDatePreset] = useState<'today' | 'yesterday' | 'week' | 'month' | 'custom' | 'all'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [materialFilter, setMaterialFilter] = useState<string>(initialMaterialId);
  const [locationFilter, setLocationFilter] = useState<string>(initialBranchId);
  const [operatorFilter, setOperatorFilter] = useState<string>('all');

  // --- PAGINATION & SORTING STATES ---
  const [pageSize, setPageSize] = useState<number>(25);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [sortField, setSortField] = useState<'timestamp' | 'refNo' | 'material' | 'type' | 'qty' | 'location' | 'operator'>('timestamp');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // --- DETAIL MODAL STATE ---
  const [selectedLedgerRow, setSelectedLedgerRow] = useState<any | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Helper to format timestamps consistently using business timezone
  const formatDateTime = (ts: string) => {
    if (!ts) return '--';
    return formatDateInBusinessTz(ts, { includeTime: true, format: 'short' });
  };

  const formatShortTime = (ts: string) => {
    if (!ts) return '--:--';
    return formatDateInBusinessTz(ts, { format: 'timeOnly' });
  };

  // Helper to get location name
  const getLocationName = (branchId: string) => {
    if (!branchId) return 'Sistem Central';
    if (branchId === 'branch-3' || branchId.includes('wh') || branchId.includes('warehouse')) {
      return 'Gudang Pusat (Central)';
    }
    const b = branches.find(item => item.id === branchId);
    if (b) return b.name;
    const w = warehouses.find(item => item.id === branchId);
    if (w) return w.name;
    return 'Gudang / Cabang';
  };

  // Extract list of unique operators
  const uniqueOperators = useMemo(() => {
    const set = new Set<string>();
    (inventoryTransactions || []).forEach(tx => {
      if (tx.operatorName) set.add(tx.operatorName);
    });
    return Array.from(set).sort();
  }, [inventoryTransactions]);

  // Enrich raw inventory transactions with reference IDs, locations, and normalized metadata
  const enrichedTransactions = useMemo(() => {
    const todayStr = workingDate;
    const activeBrand = selectedBrandId;

    return (inventoryTransactions || [])
      .filter(tx => !activeBrand || tx.brandId === activeBrand || !tx.brandId)
      .map((tx, idx) => {
        const ing = ingredients.find(i => i.id === tx.ingredientId);
        const notes = tx.notes || '';
        const notesLower = notes.toLowerCase();

        // Check if POS recipe
        const isRecipe = notesLower.includes('resep') || notesLower.includes('consumption') || notesLower.includes('pos');
        const isPrep = notesLower.includes('prep') || notesLower.includes('produksi');

        // Derived Transaction Category
        let derivedCategory: 'stock_in' | 'stock_out' | 'transfer_in' | 'transfer_out' | 'adjustment' | 'opname' | 'production' | 'waste' | 'consumption' = 'adjustment';
        
        if (tx.type === 'stock_in') {
          derivedCategory = notesLower.includes('beli') || notesLower.includes('purchase') ? 'stock_in' : 'stock_in';
        } else if (tx.type === 'stock_out') {
          derivedCategory = isRecipe ? 'consumption' : 'stock_out';
        } else if (tx.type === 'transfer_sent') {
          derivedCategory = 'transfer_out';
        } else if (tx.type === 'transfer_received') {
          derivedCategory = 'transfer_in';
        } else if (tx.type === 'stock_opname') {
          derivedCategory = 'opname';
        } else if (tx.type === 'adjustment') {
          derivedCategory = 'adjustment';
        } else if (tx.type === 'waste') {
          derivedCategory = 'waste';
        } else if (isPrep) {
          derivedCategory = 'production';
        }

        // Immutable Reference ID Generation / Extraction
        let refNo = tx.id ? (tx.id.startsWith('tx-') ? `REF-${tx.id.replace('tx-', '').slice(-8).toUpperCase()}` : tx.id) : `REF-INV-${idx + 1000}`;
        if (notes.includes('TRF-') || notes.includes('TRF')) {
          const match = notes.match(/TRF-[A-Z0-9-]+/i);
          if (match) refNo = match[0].toUpperCase();
        } else if (notes.includes('PO-') || notes.includes('PO#')) {
          const match = notes.match(/(PO-?[A-Z0-9-]+)/i);
          if (match) refNo = match[0].toUpperCase();
        } else if (notes.includes('POS#') || notes.includes('POS-')) {
          const match = notes.match(/(POS-?[A-Z0-9-]+)/i);
          if (match) refNo = match[0].toUpperCase();
        }

        // Source & Destination Location Determination
        let sourceLocation = getLocationName(tx.branchId);
        let destinationLocation = '-';

        if (tx.type === 'transfer_sent') {
          sourceLocation = getLocationName(tx.branchId);
          // find related transfer order if available
          const relatedTrf = transfers.find(t => t.fromBranchId === tx.branchId || t.items.some(i => i.ingredientId === tx.ingredientId));
          destinationLocation = relatedTrf ? getLocationName(relatedTrf.toBranchId) : 'Cabang Tujuan';
        } else if (tx.type === 'transfer_received') {
          destinationLocation = getLocationName(tx.branchId);
          const relatedTrf = transfers.find(t => t.toBranchId === tx.branchId || t.items.some(i => i.ingredientId === tx.ingredientId));
          sourceLocation = relatedTrf ? getLocationName(relatedTrf.fromBranchId) : 'Gudang Pusat';
        } else if (tx.type === 'stock_in') {
          sourceLocation = 'Pemasok / Vendor';
          destinationLocation = getLocationName(tx.branchId);
        } else if (tx.type === 'stock_out' || tx.type === 'waste') {
          sourceLocation = getLocationName(tx.branchId);
          destinationLocation = tx.type === 'waste' ? 'Pencatatan Waste' : 'Operasional';
        } else if (isRecipe) {
          sourceLocation = getLocationName(tx.branchId);
          destinationLocation = 'Penjualan POS';
        }

        // Derived Status
        let statusText = 'Selesai';
        let statusBadge = 'bg-emerald-50 text-emerald-700 border-emerald-200';
        if (notesLower.includes('draft') || notesLower.includes('pending')) {
          statusText = 'Pending';
          statusBadge = 'bg-amber-50 text-amber-700 border-amber-200';
        } else if (tx.type === 'transfer_sent') {
          statusText = 'Terikirim';
          statusBadge = 'bg-sky-50 text-sky-700 border-sky-200';
        }

        return {
          raw: tx,
          id: tx.id || `tx-${idx}`,
          timestamp: tx.timestamp,
          refNo,
          materialId: tx.ingredientId,
          materialName: ing ? ing.name : 'Bahan Baku',
          materialCategory: ing ? ing.category : 'Umum',
          unit: ing ? ing.unit : 'unit',
          currentStockInBranch: ing && ing.stocks ? (ing.stocks[tx.branchId] ?? 0) : 0,
          minStock: ing ? ing.minStock : 0,
          type: tx.type,
          derivedCategory,
          qty: tx.qty,
          isPositive: tx.qty > 0 || tx.type === 'stock_in' || tx.type === 'transfer_received',
          sourceLocation,
          destinationLocation,
          branchId: tx.branchId,
          operatorName: tx.operatorName || 'Sistem',
          notes: notes || 'Mutasi stok terverifikasi',
          statusText,
          statusBadge
        };
      });
  }, [inventoryTransactions, ingredients, branches, warehouses, transfers, selectedBrandId]);

  // --- KPI CALCULATIONS ---
  const kpiStats = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    let todaysMovements = 0;
    let stockInQty = 0;
    let stockOutQty = 0;
    let transferCount = 0;
    let adjustmentCount = 0;

    enrichedTransactions.forEach(item => {
      const txTime = new Date(item.timestamp).getTime();
      const isToday = !isNaN(txTime) && txTime >= todayStart;

      if (isToday) {
        todaysMovements++;
        if (item.isPositive) {
          stockInQty += Math.abs(item.qty);
        } else {
          stockOutQty += Math.abs(item.qty);
        }

        if (item.type === 'transfer_sent' || item.type === 'transfer_received') {
          transferCount++;
        }

        if (item.type === 'stock_opname' || item.type === 'adjustment') {
          adjustmentCount++;
        }
      }
    });

    const pendingTransfers = (transfers || []).filter(t => t.status === 'draft' || t.status === 'sent').length;

    return {
      todaysMovements,
      stockInQty,
      stockOutQty,
      transferCount,
      adjustmentCount,
      pendingTransfers
    };
  }, [enrichedTransactions, transfers]);

  // --- FILTERING LOGIC ---
  const filteredTransactions = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterdayStart = todayStart - 24 * 60 * 60 * 1000;
    const weekAgoStart = todayStart - 7 * 24 * 60 * 60 * 1000;
    const monthAgoStart = todayStart - 30 * 24 * 60 * 60 * 1000;

    let customStartMs = startDate ? new Date(startDate).getTime() : 0;
    let customEndMs = endDate ? new Date(endDate).getTime() + 86400000 : Infinity;

    return enrichedTransactions.filter(item => {
      const txTime = new Date(item.timestamp).getTime();

      // Date Range Filter
      if (datePreset === 'today' && txTime < todayStart) return false;
      if (datePreset === 'yesterday' && (txTime < yesterdayStart || txTime >= todayStart)) return false;
      if (datePreset === 'week' && txTime < weekAgoStart) return false;
      if (datePreset === 'month' && txTime < monthAgoStart) return false;
      if (datePreset === 'custom') {
        if (!isNaN(customStartMs) && customStartMs > 0 && txTime < customStartMs) return false;
        if (!isNaN(customEndMs) && customEndMs > 0 && txTime > customEndMs) return false;
      }

      // Search Query (Global Search)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = item.materialName.toLowerCase().includes(q);
        const matchRef = item.refNo.toLowerCase().includes(q);
        const matchOp = item.operatorName.toLowerCase().includes(q);
        const matchNotes = item.notes.toLowerCase().includes(q);
        const matchSrc = item.sourceLocation.toLowerCase().includes(q);
        const matchDst = item.destinationLocation.toLowerCase().includes(q);
        const matchCat = item.materialCategory.toLowerCase().includes(q);
        if (!matchName && !matchRef && !matchOp && !matchNotes && !matchSrc && !matchDst && !matchCat) {
          return false;
        }
      }

      // Reference ID filter
      if (refSearchQuery.trim()) {
        const refQ = refSearchQuery.toLowerCase().trim();
        if (!item.refNo.toLowerCase().includes(refQ)) return false;
      }

      // Transaction Type Filter
      if (typeFilter !== 'all') {
        if (typeFilter === 'stock_in' && !item.isPositive && item.type !== 'stock_in') return false;
        if (typeFilter === 'stock_out' && (item.isPositive || item.type === 'transfer_sent')) return false;
        if (typeFilter === 'transfer' && item.type !== 'transfer_sent' && item.type !== 'transfer_received') return false;
        if (typeFilter === 'opname' && item.type !== 'stock_opname' && item.type !== 'adjustment') return false;
        if (typeFilter === 'consumption' && item.derivedCategory !== 'consumption') return false;
        if (typeFilter === 'production' && item.derivedCategory !== 'production') return false;
        if (typeFilter === 'waste' && item.type !== 'waste') return false;
      }

      // Material Filter
      if (materialFilter !== 'all' && item.materialId !== materialFilter) {
        return false;
      }

      // Location Filter
      if (locationFilter !== 'all' && item.branchId !== locationFilter) {
        return false;
      }

      // Operator Filter
      if (operatorFilter !== 'all' && item.operatorName !== operatorFilter) {
        return false;
      }

      return true;
    });
  }, [enrichedTransactions, searchQuery, refSearchQuery, datePreset, startDate, endDate, typeFilter, materialFilter, locationFilter, operatorFilter]);

  // --- SORTING LOGIC ---
  const sortedTransactions = useMemo(() => {
    return [...filteredTransactions].sort((a, b) => {
      let valA: any = a[sortField] || '';
      let valB: any = b[sortField] || '';

      if (sortField === 'timestamp') {
        valA = new Date(a.timestamp).getTime() || 0;
        valB = new Date(b.timestamp).getTime() || 0;
      } else if (sortField === 'material') {
        valA = a.materialName;
        valB = b.materialName;
      } else if (sortField === 'qty') {
        valA = a.qty;
        valB = b.qty;
      } else if (sortField === 'location') {
        valA = a.sourceLocation;
        valB = b.sourceLocation;
      } else if (sortField === 'operator') {
        valA = a.operatorName;
        valB = b.operatorName;
      }

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredTransactions, sortField, sortDirection]);

  // --- PAGINATION LOGIC ---
  const totalPages = Math.ceil(sortedTransactions.length / pageSize) || 1;
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedRows = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return sortedTransactions.slice(start, start + pageSize);
  }, [sortedTransactions, safeCurrentPage, pageSize]);

  // Toggle sort
  const handleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  // Render Sort Header Indicator
  const renderSortHeader = (field: typeof sortField, label: string) => {
    const isActive = sortField === field;
    return (
      <button
        type="button"
        onClick={() => handleSort(field)}
        className="flex items-center gap-1 hover:text-neutral-900 transition font-bold cursor-pointer uppercase text-[10px] tracking-wider"
      >
        <span>{label}</span>
        {isActive ? (
          sortDirection === 'asc' ? (
            <ArrowUp className="w-3 h-3 text-neutral-900" />
          ) : (
            <ArrowDown className="w-3 h-3 text-neutral-900" />
          )
        ) : (
          <ArrowUpDown className="w-3 h-3 text-neutral-300 opacity-60" />
        )}
      </button>
    );
  };

  // --- EXPORT TO CSV FUNCTION ---
  const handleExportCSV = () => {
    const headers = [
      'Timestamp',
      'Ref ID',
      'Material Name',
      'Category',
      'Type',
      'Quantity',
      'Unit',
      'Source Location',
      'Destination Location',
      'Operator',
      'Status',
      'Notes'
    ];

    const rows = sortedTransactions.map(tx => [
      `"${tx.timestamp}"`,
      `"${tx.refNo}"`,
      `"${tx.materialName}"`,
      `"${tx.materialCategory}"`,
      `"${tx.derivedCategory}"`,
      tx.qty,
      `"${tx.unit}"`,
      `"${tx.sourceLocation}"`,
      `"${tx.destinationLocation}"`,
      `"${tx.operatorName}"`,
      `"${tx.statusText}"`,
      `"${tx.notes.replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Inventory_Ledger_Export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- EXPORT TO PDF / PRINT FUNCTION ---
  const handleExportPrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Laporan Mutasi Stok & Inventory Ledger</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; font-size: 11px; color: #111827; padding: 20px; }
            h2 { margin: 0 0 4px 0; font-size: 16px; font-weight: 800; }
            p { margin: 0 0 16px 0; color: #6b7280; font-size: 11px; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th, td { border: 1px solid #e5e7eb; padding: 6px 8px; text-align: left; }
            th { background-color: #f9fafb; font-weight: 800; text-transform: uppercase; font-size: 9px; color: #374151; }
            .font-mono { font-family: monospace; font-weight: 700; }
            .green { color: #059669; font-weight: 700; }
            .red { color: #dc2626; font-weight: 700; }
          </style>
        </head>
        <body>
          <h2>LAPORAN MUTASI STOK & INVENTORY LEDGER</h2>
          <p>Dicetak pada: ${new Date().toLocaleString('id-ID')} • Total Record: ${sortedTransactions.length}</p>
          <table>
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Ref ID</th>
                <th>Bahan Baku</th>
                <th>Tipe</th>
                <th>Jumlah</th>
                <th>Lokasi Asal</th>
                <th>Lokasi Tujuan</th>
                <th>Operator</th>
                <th>Catatan</th>
              </tr>
            </thead>
            <tbody>
              ${sortedTransactions.map(tx => `
                <tr>
                  <td>${formatDateTime(tx.timestamp)}</td>
                  <td class="font-mono">${tx.refNo}</td>
                  <td><strong>${tx.materialName}</strong> (${tx.materialCategory})</td>
                  <td>${tx.derivedCategory.toUpperCase()}</td>
                  <td class="${tx.isPositive ? 'green' : 'red'} font-mono">${tx.isPositive ? '+' : ''}${tx.qty.toLocaleString('id-ID')} ${tx.unit}</td>
                  <td>${tx.sourceLocation}</td>
                  <td>${tx.destinationLocation}</td>
                  <td>${tx.operatorName}</td>
                  <td>${tx.notes}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
  };

  // Quick refresh animation
  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 400);
  };

  // Color-coded badge helper for transaction types
  const renderTypeBadge = (tx: typeof enrichedTransactions[0]) => {
    switch (tx.derivedCategory) {
      case 'stock_in':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
            <ArrowDownLeft className="w-3 h-3 text-emerald-600" />
            <span>Stock In</span>
          </span>
        );
      case 'consumption':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-50 text-rose-700 border border-rose-200/80">
            <ArrowUpRight className="w-3 h-3 text-rose-600" />
            <span>Konsumsi POS</span>
          </span>
        );
      case 'stock_out':
      case 'waste':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-50 text-red-700 border border-red-200/80">
            <ArrowUpRight className="w-3 h-3 text-red-600" />
            <span>{tx.type === 'waste' ? 'Waste' : 'Stock Out'}</span>
          </span>
        );
      case 'transfer_in':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-sky-50 text-sky-700 border border-sky-200/80">
            <Truck className="w-3 h-3 text-sky-600" />
            <span>Transfer In</span>
          </span>
        );
      case 'transfer_out':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200/80">
            <ArrowRightLeft className="w-3 h-3 text-blue-600" />
            <span>Transfer Out</span>
          </span>
        );
      case 'opname':
      case 'adjustment':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200/80">
            <Sliders className="w-3 h-3 text-amber-600" />
            <span>{tx.derivedCategory === 'opname' ? 'Opname' : 'Adjustment'}</span>
          </span>
        );
      case 'production':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-50 text-purple-700 border border-purple-200/80">
            <Layers className="w-3 h-3 text-purple-600" />
            <span>Production</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-neutral-100 text-neutral-700 border border-neutral-200">
            <span>{tx.type}</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-4 font-sans text-neutral-900">
      
      {/* 1. TOP KPI SUMMARY CARDS */}
      {!hideHeaderSummary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {/* Today's Movements */}
          <div className="bg-white rounded-2xl p-3.5 border border-neutral-200/80 shadow-2xs space-y-1 hover:border-neutral-300 transition">
            <div className="flex justify-between items-center text-neutral-400">
              <span className="text-[10px] font-bold uppercase tracking-wider block">Today's Movements</span>
              <Activity className="w-4 h-4 text-purple-600" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-black font-mono text-neutral-900">{kpiStats.todaysMovements}</span>
              <span className="text-[10px] font-bold text-neutral-400">Log</span>
            </div>
            <p className="text-[9.5px] text-neutral-400 font-medium truncate">Aktivitas pergerakan hari ini</p>
          </div>

          {/* Stock In */}
          <div className="bg-white rounded-2xl p-3.5 border border-neutral-200/80 shadow-2xs space-y-1 hover:border-neutral-300 transition">
            <div className="flex justify-between items-center text-neutral-400">
              <span className="text-[10px] font-bold uppercase tracking-wider block text-emerald-700">Stock In</span>
              <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-black font-mono text-emerald-600">+{kpiStats.stockInQty.toLocaleString('id-ID')}</span>
              <span className="text-[10px] font-bold text-neutral-400">Unit</span>
            </div>
            <p className="text-[9.5px] text-neutral-400 font-medium truncate">Total stok masuk hari ini</p>
          </div>

          {/* Stock Out */}
          <div className="bg-white rounded-2xl p-3.5 border border-neutral-200/80 shadow-2xs space-y-1 hover:border-neutral-300 transition">
            <div className="flex justify-between items-center text-neutral-400">
              <span className="text-[10px] font-bold uppercase tracking-wider block text-rose-700">Stock Out</span>
              <ArrowUpRight className="w-4 h-4 text-rose-600" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-black font-mono text-rose-600">-{kpiStats.stockOutQty.toLocaleString('id-ID')}</span>
              <span className="text-[10px] font-bold text-neutral-400">Unit</span>
            </div>
            <p className="text-[9.5px] text-neutral-400 font-medium truncate">Total stok keluar hari ini</p>
          </div>

          {/* Transfers */}
          <div className="bg-white rounded-2xl p-3.5 border border-neutral-200/80 shadow-2xs space-y-1 hover:border-neutral-300 transition">
            <div className="flex justify-between items-center text-neutral-400">
              <span className="text-[10px] font-bold uppercase tracking-wider block text-sky-700">Transfers</span>
              <ArrowRightLeft className="w-4 h-4 text-sky-600" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-black font-mono text-neutral-900">{kpiStats.transferCount}</span>
              <span className="text-[10px] font-bold text-neutral-400">Mutasi</span>
            </div>
            <p className="text-[9.5px] text-neutral-400 font-medium truncate">Antar cabang / gudang</p>
          </div>

          {/* Adjustments */}
          <div className="bg-white rounded-2xl p-3.5 border border-neutral-200/80 shadow-2xs space-y-1 hover:border-neutral-300 transition">
            <div className="flex justify-between items-center text-neutral-400">
              <span className="text-[10px] font-bold uppercase tracking-wider block text-amber-700">Adjustments</span>
              <Sliders className="w-4 h-4 text-amber-600" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-black font-mono text-neutral-900">{kpiStats.adjustmentCount}</span>
              <span className="text-[10px] font-bold text-neutral-400">Opname</span>
            </div>
            <p className="text-[9.5px] text-neutral-400 font-medium truncate">Penyesuaian fisik stok</p>
          </div>

          {/* Pending Transactions */}
          <div className="bg-white rounded-2xl p-3.5 border border-neutral-200/80 shadow-2xs space-y-1 hover:border-neutral-300 transition">
            <div className="flex justify-between items-center text-neutral-400">
              <span className="text-[10px] font-bold uppercase tracking-wider block text-neutral-500">Pending</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-black font-mono text-amber-600">{kpiStats.pendingTransfers}</span>
              <span className="text-[10px] font-bold text-neutral-400">Nota</span>
            </div>
            <p className="text-[9.5px] text-neutral-400 font-medium truncate">Membutuhkan verifikasi</p>
          </div>
        </div>
      )}

      {/* 2. STICKY FILTER TOOLBAR & ACTION BAR */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 p-3.5 shadow-2xs space-y-3 sticky top-0 z-30">
        
        {/* Top Control Header: Search & Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          
          {/* Search Box */}
          <div className="flex-1 min-w-[240px] bg-neutral-100/80 hover:bg-neutral-100 focus-within:bg-white focus-within:ring-2 focus-within:ring-neutral-900 rounded-xl px-3 py-2 flex items-center gap-2 transition border border-transparent focus-within:border-neutral-900">
            <Search className="w-4 h-4 text-neutral-400 shrink-0" />
            <input
              type="text"
              placeholder="Cari nama bahan, Ref ID, operator, catatan..."
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-transparent text-xs font-semibold text-neutral-900 focus:outline-none placeholder-neutral-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCurrentPage(1);
                }}
                className="text-neutral-400 hover:text-neutral-800 text-[10px] font-extrabold cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          {/* Quick Actions: Export CSV, Export PDF, Refresh */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleRefresh}
              title="Refresh Data"
              className="p-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-purple-600' : ''}`} />
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-extrabold text-[11px] rounded-xl transition flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={handleExportPrint}
              className="px-3 py-2 bg-neutral-900 hover:bg-black text-white font-extrabold text-[11px] rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <PrinterIcon className="w-3.5 h-3.5" />
              <span>Cetak / PDF</span>
            </button>
          </div>
        </div>

        {/* Secondary Filter Controls Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 pt-1 border-t border-neutral-100 text-xs">
          
          {/* Date Range Preset */}
          <div>
            <label className="text-[9px] font-extrabold text-neutral-400 uppercase tracking-wider block mb-1">
              Rentang Waktu
            </label>
            <select
              value={datePreset}
              onChange={e => {
                setDatePreset(e.target.value as any);
                setCurrentPage(1);
              }}
              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-neutral-800 focus:outline-none focus:border-neutral-900 cursor-pointer"
            >
              <option value="all">Semua Waktu</option>
              <option value="today">Hari Ini</option>
              <option value="yesterday">Kemarin</option>
              <option value="week">7 Hari Terakhir</option>
              <option value="month">30 Hari Terakhir</option>
              <option value="custom">Rentang Kustom</option>
            </select>
          </div>

          {/* Transaction Type Filter */}
          <div>
            <label className="text-[9px] font-extrabold text-neutral-400 uppercase tracking-wider block mb-1">
              Tipe Transaksi
            </label>
            <select
              value={typeFilter}
              onChange={e => {
                setTypeFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-neutral-800 focus:outline-none focus:border-neutral-900 cursor-pointer"
            >
              <option value="all">Semua Tipe</option>
              <option value="stock_in">📥 Stock In / Beli</option>
              <option value="stock_out">📤 Stock Out / Keluar</option>
              <option value="transfer">🚚 Transfer Mutasi</option>
              <option value="opname">📝 Opname & Adjust</option>
              <option value="consumption">☕ Konsumsi POS</option>
              <option value="production">🍳 Produksi Prep</option>
              <option value="waste">🗑️ Waste / Cacat</option>
            </select>
          </div>

          {/* Material Selector */}
          <div>
            <label className="text-[9px] font-extrabold text-neutral-400 uppercase tracking-wider block mb-1">
              Bahan Baku
            </label>
            <select
              value={materialFilter}
              onChange={e => {
                setMaterialFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-neutral-800 focus:outline-none focus:border-neutral-900 cursor-pointer truncate"
            >
              <option value="all">Semua Bahan Baku</option>
              {ingredients.map(ing => (
                <option key={ing.id} value={ing.id}>
                  {ing.name} ({ing.unit})
                </option>
              ))}
            </select>
          </div>

          {/* Location Selector */}
          <div>
            <label className="text-[9px] font-extrabold text-neutral-400 uppercase tracking-wider block mb-1">
              Lokasi / Cabang
            </label>
            <select
              value={locationFilter}
              onChange={e => {
                setLocationFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-neutral-800 focus:outline-none focus:border-neutral-900 cursor-pointer truncate"
            >
              <option value="all">Semua Lokasi</option>
              <option value="branch-3">Gudang Pusat (Central)</option>
              {branches.filter(b => b.id !== 'branch-3').map(b => (
                <option key={b.id} value={b.id}>📍 {b.name}</option>
              ))}
            </select>
          </div>

          {/* Operator Selector */}
          <div>
            <label className="text-[9px] font-extrabold text-neutral-400 uppercase tracking-wider block mb-1">
              Operator
            </label>
            <select
              value={operatorFilter}
              onChange={e => {
                setOperatorFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-neutral-800 focus:outline-none focus:border-neutral-900 cursor-pointer truncate"
            >
              <option value="all">Semua Operator</option>
              {uniqueOperators.map(op => (
                <option key={op} value={op}>👤 {op}</option>
              ))}
            </select>
          </div>

          {/* Reference ID Search */}
          <div>
            <label className="text-[9px] font-extrabold text-neutral-400 uppercase tracking-wider block mb-1">
              Ref ID / No. Dok
            </label>
            <input
              type="text"
              placeholder="e.g. REF-1029"
              value={refSearchQuery}
              onChange={e => {
                setRefSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-neutral-800 focus:outline-none focus:border-neutral-900 placeholder-neutral-400 font-mono"
            />
          </div>
        </div>

        {/* Custom Date Inputs if Custom Selected */}
        {datePreset === 'custom' && (
          <div className="flex items-center gap-2 pt-2 border-t border-neutral-100 text-xs">
            <span className="text-[10px] font-extrabold text-neutral-400 uppercase">Dari:</span>
            <input
              type="date"
              value={startDate}
              onChange={e => {
                setStartDate(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-neutral-50 border border-neutral-200 rounded-xl px-2.5 py-1 text-xs font-bold text-neutral-800 focus:outline-none"
            />
            <span className="text-[10px] font-extrabold text-neutral-400 uppercase">Sampai:</span>
            <input
              type="date"
              value={endDate}
              onChange={e => {
                setEndDate(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-neutral-50 border border-neutral-200 rounded-xl px-2.5 py-1 text-xs font-bold text-neutral-800 focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* 3. HIGH-DENSITY LEDGER TABLE CONTAINER */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-2xs overflow-hidden">
        
        {/* Table Top Info Header */}
        <div className="px-4 py-3 bg-neutral-50/80 border-b border-neutral-200/80 flex items-center justify-between text-xs gap-2">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-neutral-900 uppercase text-[10px] tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Record Inventory Ledger ({sortedTransactions.length} Record)</span>
            </span>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-neutral-500 font-medium">
            <span>Baris per halaman:</span>
            <select
              value={pageSize}
              onChange={e => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-white border border-neutral-200 rounded-lg px-2 py-0.5 text-xs font-bold text-neutral-900 cursor-pointer"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        </div>

        {/* Responsive Table View */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-neutral-100/70 border-b border-neutral-200 text-neutral-600">
                <th className="p-3 font-extrabold">
                  {renderSortHeader('timestamp', 'Waktu & Tanggal')}
                </th>
                <th className="p-3 font-extrabold">
                  {renderSortHeader('refNo', 'Ref ID')}
                </th>
                <th className="p-3 font-extrabold">
                  {renderSortHeader('material', 'Bahan Baku')}
                </th>
                <th className="p-3 font-extrabold">
                  {renderSortHeader('type', 'Tipe Mutasi')}
                </th>
                <th className="p-3 font-extrabold text-right">
                  {renderSortHeader('qty', 'Jumlah (+/-)')}
                </th>
                <th className="p-3 font-extrabold">
                  {renderSortHeader('location', 'Lokasi Asal ➔ Tujuan')}
                </th>
                <th className="p-3 font-extrabold">
                  {renderSortHeader('operator', 'Operator')}
                </th>
                <th className="p-3 font-extrabold text-center">
                  Status
                </th>
                <th className="p-3 font-extrabold text-center">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-12 text-center text-neutral-400 font-semibold space-y-2">
                    <Package className="w-8 h-8 mx-auto text-neutral-300 stroke-[1.5]" />
                    <p>Tidak ada rekaman mutasi stok yang sesuai dengan filter.</p>
                  </td>
                </tr>
              ) : (
                paginatedRows.map(tx => {
                  return (
                    <tr
                      key={tx.id}
                      onClick={() => setSelectedLedgerRow(tx)}
                      className="hover:bg-neutral-50/80 transition cursor-pointer group"
                    >
                      {/* Date & Time */}
                      <td className="p-3 whitespace-nowrap">
                        <div className="font-extrabold text-neutral-900 text-xs">
                          {formatDateTime(tx.timestamp)}
                        </div>
                        <span className="text-[10px] text-neutral-400 font-mono font-medium">
                          {formatShortTime(tx.timestamp)} {workingTimezoneAbbrev}
                        </span>
                      </td>

                      {/* Immutable Reference ID */}
                      <td className="p-3 whitespace-nowrap">
                        <span className="font-mono font-bold text-[11px] text-neutral-800 bg-neutral-100 border border-neutral-200 px-2 py-0.5 rounded-md">
                          {tx.refNo}
                        </span>
                      </td>

                      {/* Material Name */}
                      <td className="p-3 max-w-[180px]">
                        <div className="font-extrabold text-neutral-900 truncate">
                          {tx.materialName}
                        </div>
                        <div className="text-[10px] text-neutral-400 font-medium truncate flex items-center gap-1">
                          <span>{tx.materialCategory}</span>
                        </div>
                      </td>

                      {/* Transaction Type Badge */}
                      <td className="p-3 whitespace-nowrap">
                        {renderTypeBadge(tx)}
                      </td>

                      {/* Quantity (+/-) */}
                      <td className="p-3 text-right whitespace-nowrap">
                        <span className={`font-mono text-xs font-black ${
                          tx.isPositive ? 'text-emerald-600' : 'text-rose-600'
                        }`}>
                          {tx.isPositive ? '+' : ''}{tx.qty.toLocaleString('id-ID')} {tx.unit}
                        </span>
                      </td>

                      {/* Source & Destination Location */}
                      <td className="p-3 max-w-[200px]">
                        <div className="text-[11px] font-bold text-neutral-800 truncate">
                          {tx.sourceLocation}
                        </div>
                        {tx.destinationLocation && tx.destinationLocation !== '-' && (
                          <div className="text-[10px] text-neutral-400 font-medium truncate flex items-center gap-1">
                            <span>➔ {tx.destinationLocation}</span>
                          </div>
                        )}
                      </td>

                      {/* Operator */}
                      <td className="p-3 whitespace-nowrap">
                        <div className="text-xs font-extrabold text-neutral-800 flex items-center gap-1">
                          <User className="w-3 h-3 text-neutral-400" />
                          <span>{tx.operatorName}</span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="p-3 text-center whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-black uppercase border ${tx.statusBadge}`}>
                          {tx.statusText}
                        </span>
                      </td>

                      {/* Action Button */}
                      <td className="p-3 text-center whitespace-nowrap" onClick={e => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setSelectedLedgerRow(tx)}
                          className="px-2.5 py-1 bg-neutral-100 hover:bg-neutral-900 hover:text-white text-neutral-700 text-[10px] font-extrabold rounded-lg transition flex items-center gap-1 mx-auto cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Detail</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 4. PAGINATION FOOTER BAR */}
        <div className="px-4 py-3 bg-neutral-50/80 border-t border-neutral-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="text-neutral-500 font-medium text-[11px]">
            Menampilkan <strong className="text-neutral-900 font-bold">{sortedTransactions.length > 0 ? (safeCurrentPage - 1) * pageSize + 1 : 0}</strong> - <strong className="text-neutral-900 font-bold">{Math.min(sortedTransactions.length, safeCurrentPage * pageSize)}</strong> dari <strong className="text-neutral-900 font-bold">{sortedTransactions.length}</strong> mutasi
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCurrentPage(1)}
              disabled={safeCurrentPage === 1}
              className="p-1.5 bg-white border border-neutral-200 text-neutral-700 rounded-lg hover:bg-neutral-100 disabled:opacity-40 disabled:hover:bg-white cursor-pointer"
              title="Halaman Pertama"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={safeCurrentPage === 1}
              className="p-1.5 bg-white border border-neutral-200 text-neutral-700 rounded-lg hover:bg-neutral-100 disabled:opacity-40 disabled:hover:bg-white cursor-pointer"
              title="Halaman Sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="px-3 py-1 font-mono font-bold text-neutral-800 text-xs">
              Halaman {safeCurrentPage} dari {totalPages}
            </span>

            <button
              type="button"
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={safeCurrentPage === totalPages}
              className="p-1.5 bg-white border border-neutral-200 text-neutral-700 rounded-lg hover:bg-neutral-100 disabled:opacity-40 disabled:hover:bg-white cursor-pointer"
              title="Halaman Selanjutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setCurrentPage(totalPages)}
              disabled={safeCurrentPage === totalPages}
              className="p-1.5 bg-white border border-neutral-200 text-neutral-700 rounded-lg hover:bg-neutral-100 disabled:opacity-40 disabled:hover:bg-white cursor-pointer"
              title="Halaman Terakhir"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>

      {/* 5. AUDIT & DETAIL DRAWER / MODAL FOR SELECTED ROW */}
      {selectedLedgerRow && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-[28px] w-full max-w-lg shadow-2xl border border-neutral-100 max-h-[90vh] flex flex-col overflow-hidden text-left relative">
            
            {/* Modal Header */}
            <div className="p-5 bg-neutral-900 text-white space-y-2 relative">
              <button
                type="button"
                onClick={() => setSelectedLedgerRow(null)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-white/15 text-white border border-white/20">
                  {selectedLedgerRow.derivedCategory.toUpperCase()}
                </span>
                <span className="text-[11px] font-mono text-neutral-300">
                  Ref: {selectedLedgerRow.refNo}
                </span>
              </div>

              <h3 className="text-base font-black leading-tight pr-8">
                Rincian Mutasi: {selectedLedgerRow.materialName}
              </h3>

              <div className="flex items-center gap-2 text-xs text-neutral-300 flex-wrap pt-0.5">
                <span>📍 Location: <strong className="text-white">{selectedLedgerRow.sourceLocation}</strong></span>
                <span>•</span>
                <span>👤 Operator: <strong className="text-white">{selectedLedgerRow.operatorName}</strong></span>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              
              {/* Quantities & Stock Impact */}
              <div className="grid grid-cols-3 gap-2 bg-neutral-50 p-3.5 rounded-2xl border border-neutral-100 text-center">
                <div>
                  <span className="text-[9px] font-extrabold text-neutral-400 uppercase block">Stok Terakhir</span>
                  <span className="text-sm font-black text-neutral-800 font-mono">
                    {(selectedLedgerRow.currentStockInBranch - selectedLedgerRow.qty).toLocaleString('id-ID')} {selectedLedgerRow.unit}
                  </span>
                </div>

                <div className="border-x border-neutral-200/80 px-1">
                  <span className="text-[9px] font-extrabold text-neutral-400 uppercase block">Perubahan (Delta)</span>
                  <span className={`text-sm font-black font-mono ${selectedLedgerRow.isPositive ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {selectedLedgerRow.isPositive ? '+' : ''}{selectedLedgerRow.qty.toLocaleString('id-ID')} {selectedLedgerRow.unit}
                  </span>
                </div>

                <div>
                  <span className="text-[9px] font-extrabold text-neutral-400 uppercase block">Stok Sekarang</span>
                  <span className="text-sm font-black text-neutral-900 font-mono">
                    {selectedLedgerRow.currentStockInBranch.toLocaleString('id-ID')} {selectedLedgerRow.unit}
                  </span>
                </div>
              </div>

              {/* Movement Metadata Table */}
              <div className="space-y-2 border-t border-b border-neutral-100 py-3">
                <div className="flex justify-between">
                  <span className="text-neutral-500">Waktu Transaksi:</span>
                  <span className="font-bold text-neutral-900 font-mono">{formatDateTime(selectedLedgerRow.timestamp)}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-neutral-500">Nomor Referensi:</span>
                  <span className="font-bold text-neutral-900 font-mono bg-neutral-100 px-2 py-0.5 rounded">{selectedLedgerRow.refNo}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-neutral-500">Lokasi Asal:</span>
                  <span className="font-bold text-neutral-900">{selectedLedgerRow.sourceLocation}</span>
                </div>

                {selectedLedgerRow.destinationLocation && selectedLedgerRow.destinationLocation !== '-' && (
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Lokasi Tujuan:</span>
                    <span className="font-bold text-neutral-900">{selectedLedgerRow.destinationLocation}</span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span className="text-neutral-500">Operator Verifikator:</span>
                  <span className="font-bold text-neutral-900">{selectedLedgerRow.operatorName}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-neutral-500">Status Mutasi:</span>
                  <span className={`font-extrabold uppercase px-2 py-0.5 rounded text-[10px] ${selectedLedgerRow.statusBadge}`}>
                    {selectedLedgerRow.statusText}
                  </span>
                </div>
              </div>

              {/* Notes & Audit Verification */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-wider block">Catatan Mutasi & Auditing</span>
                <div className="bg-neutral-50 p-3 rounded-xl border border-neutral-200/80 text-neutral-700 italic font-medium">
                  "{selectedLedgerRow.notes}"
                </div>
              </div>

              <div className="bg-emerald-50/80 border border-emerald-200/80 rounded-2xl p-3 flex items-start gap-2 text-emerald-900">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5 text-[11px]">
                  <span className="font-extrabold block">Tercatat di Central Immutable Ledger</span>
                  <p className="text-[10px] text-emerald-700 leading-snug">
                    Mutasi ini telah disinkronkan ke pusat log operasional secara real-time dan tidak dapat diubah (immutable).
                  </p>
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-neutral-50 border-t border-neutral-100 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedLedgerRow(null)}
                className="px-5 py-2 bg-neutral-900 hover:bg-black text-white font-extrabold text-xs rounded-xl transition cursor-pointer"
              >
                Tutup Detail Mutasi
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

function PrinterIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6" />
      <rect x="6" y="14" width="12" height="8" rx="1" />
    </svg>
  );
}
export default InventoryLedgerTable;

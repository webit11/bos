import React, { useState } from 'react';
import { 
  BarChart2, Package, Layers, Sliders, FileText, 
  AlertTriangle, ArrowRight, CheckCircle2, Search, Eye, 
  Edit2, ChevronLeft, ChevronRight, X 
} from 'lucide-react';
import { useStateContext } from '../context/StateContext';
import { Ingredient } from '../types';
import OwnerRawMaterialsView from './OwnerRawMaterialsView';
import OwnerRawCategoriesView from './OwnerRawCategoriesView';
import OwnerPrepRecipesView from './OwnerPrepRecipesView';
import InventoryLedgerTable from './InventoryLedgerTable';
import { calculateProductHPP } from '../utils/costing';

export const UnifiedInventoryView: React.FC = () => {
  const {
    ingredients,
    materialCategories,
    prepRecipes,
    transfers,
    orders,
    products,
    brands,
    branches,
    warehouses,
    inventoryTransactions,
    selectedBrandId,
    updateIngredient
  } = useStateContext();

  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'ingredients' | 'prep_recipes' | 'matrix' | 'ledger'>('overview');
  const [ingredientsTab, setIngredientsTab] = useState<'raw_materials' | 'raw_categories'>('raw_materials');

  // Stock Matrix State
  const [editingMinStockIngId, setEditingMinStockIngId] = useState<string | null>(null);
  const [tempMinStock, setTempMinStock] = useState<number>(0);
  const [invSearch, setInvSearch] = useState<string>('');
  const [invCategoryFilter, setInvCategoryFilter] = useState<string>('all');
  const [invStatusFilter, setInvStatusFilter] = useState<'all' | 'critical' | 'low_stock' | 'healthy' | 'out_of_stock'>('all');
  const [invRowsPerPage, setInvRowsPerPage] = useState<number>(10);
  const [invCurrentPage, setInvCurrentPage] = useState<number>(1);
  const [showCriticalModal, setShowCriticalModal] = useState<boolean>(false);
  const [selectedDetailMaterialId, setSelectedDetailMaterialId] = useState<string | null>(null);

  // Ledger State
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<string>('all');
  const [ledgerLocationFilter, setLedgerLocationFilter] = useState<string>('all');

  const activeBrandId = selectedBrandId || (brands && brands.length > 0 ? brands[0].id : 'brand-1');

  const getBrandWarehouseId = (bId: string) => {
    const wh = warehouses.find(w => w.brandId === bId);
    if (wh) {
      const br = branches.find(b => b.warehouseId === wh.id || b.brandId === bId);
      return br ? br.id : 'branch-3';
    }
    const b = branches.find(br => br.brandId === bId && (br.name.toLowerCase().includes('gudang') || br.name.toLowerCase().includes('pusat')));
    if (b) return b.id;
    const b2 = branches.find(br => br.brandId === bId);
    return b2 ? b2.id : 'branch-3';
  };

  const activeWarehouseId = getBrandWarehouseId(activeBrandId);
  const brandBranchIds = new Set(branches.filter(b => b.brandId === activeBrandId).map(b => b.id));

  // Helper to calculate stock metrics
  const getIngredientMetrics = (ing: Ingredient) => {
    const whStock = ing.stocks[activeWarehouseId] || 0;

    const brStock = Object.entries(ing.stocks).reduce((acc, [locId, qty]) => {
      if (locId !== activeWarehouseId && (brandBranchIds.has(locId) || locId.startsWith('wh-'))) {
        return acc + qty;
      }
      return acc;
    }, 0);

    const distributed = transfers.filter(t => t.brandId === activeBrandId).reduce((acc, t) => {
      if ((t.status === 'completed' || t.status === 'received') && t.fromBranchId === activeWarehouseId && t.toBranchId !== activeWarehouseId) {
        const item = t.items.find(it => it.ingredientId === ing.id);
        if (item) acc += item.qty;
      }
      return acc;
    }, 0);

    const consumed = orders.filter(o => o.brandId === activeBrandId).reduce((acc, o) => {
      let sum = 0;
      o.items.forEach(cartItem => {
        const prod = products.find(p => p.id === cartItem.productId);
        if (prod) {
          prod.recipe.forEach(bom => {
            if (bom.ingredientId === ing.id) {
              sum += bom.qty * cartItem.qty;
            }
          });
          cartItem.selectedToppings.forEach(topItem => {
            const topDef = prod.toppings.find(t => t.name === topItem.name);
            if (topDef && topDef.ingredientId === ing.id && topDef.qty) {
              sum += topDef.qty * cartItem.qty;
            }
          });
        }
      });
      return acc + sum;
    }, 0);

    const remaining = whStock + brStock;
    const totalValue = remaining * (ing.costPerUnit || 0);

    let statusKey: 'out_of_stock' | 'critical' | 'low_stock' | 'healthy' = 'healthy';
    if (remaining <= 0) {
      statusKey = 'out_of_stock';
    } else if (remaining <= Math.max(1, ing.minStock * 0.5)) {
      statusKey = 'critical';
    } else if (remaining <= ing.minStock) {
      statusKey = 'low_stock';
    } else {
      statusKey = 'healthy';
    }

    return { whStock, brStock, distributed, consumed, remaining, totalValue, statusKey };
  };

  const activeIngredients = ingredients.filter(ing => ing.brandId === activeBrandId);

  // Summary Metrics
  let totalWarehouseValuation = 0;
  let totalBranchValuation = 0;
  let countOutOfStock = 0;
  let countCritical = 0;
  let countLowStock = 0;
  let countHealthy = 0;

  const ingredientMetricsMap = new Map<string, ReturnType<typeof getIngredientMetrics>>();

  activeIngredients.forEach(ing => {
    const metrics = getIngredientMetrics(ing);
    ingredientMetricsMap.set(ing.id, metrics);

    totalWarehouseValuation += metrics.whStock * (ing.costPerUnit || 0);
    totalBranchValuation += metrics.brStock * (ing.costPerUnit || 0);

    if (ing.status !== 'inactive') {
      if (metrics.statusKey === 'out_of_stock') countOutOfStock++;
      else if (metrics.statusKey === 'critical') countCritical++;
      else if (metrics.statusKey === 'low_stock') countLowStock++;
      else countHealthy++;
    }
  });

  const totalCriticalAndLow = countOutOfStock + countCritical + countLowStock;

  // Filter Ingredients for Matrix
  const filteredIngredients = activeIngredients.filter(ing => {
    if (ing.status === 'inactive') return false;
    const m = ingredientMetricsMap.get(ing.id) || getIngredientMetrics(ing);

    const matchesSearch = ing.name.toLowerCase().includes(invSearch.toLowerCase()) || 
                          (ing.category || '').toLowerCase().includes(invSearch.toLowerCase());
    const matchesCategory = invCategoryFilter === 'all' || ing.category === invCategoryFilter;

    let matchesStatus = true;
    if (invStatusFilter === 'critical') matchesStatus = m.statusKey === 'critical';
    else if (invStatusFilter === 'low_stock') matchesStatus = m.statusKey === 'low_stock';
    else if (invStatusFilter === 'healthy') matchesStatus = m.statusKey === 'healthy';
    else if (invStatusFilter === 'out_of_stock') matchesStatus = m.statusKey === 'out_of_stock';

    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Pagination
  const totalItems = filteredIngredients.length;
  const totalPages = Math.ceil(totalItems / invRowsPerPage) || 1;
  const safeCurrentPage = Math.min(Math.max(1, invCurrentPage), totalPages);
  const startIndex = (safeCurrentPage - 1) * invRowsPerPage;
  const endIndex = Math.min(startIndex + invRowsPerPage, totalItems);
  const paginatedIngredients = filteredIngredients.slice(startIndex, endIndex);

  const categoriesList = (materialCategories || []).filter(c => c.brandId === activeBrandId).map(c => c.name);

  const renderStatusBadge = (statusKey: 'out_of_stock' | 'critical' | 'low_stock' | 'healthy') => {
    switch (statusKey) {
      case 'out_of_stock':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 inline-flex items-center gap-1 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-ping"></span>
            Out of Stock
          </span>
        );
      case 'critical':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 inline-flex items-center gap-1 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
            Critical
          </span>
        );
      case 'low_stock':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-yellow-50 text-yellow-800 border border-yellow-200 inline-flex items-center gap-1 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-yellow-600"></span>
            Low Stock
          </span>
        );
      case 'healthy':
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
            Healthy
          </span>
        );
    }
  };

  const selectedDetailIng = selectedDetailMaterialId ? ingredients.find(i => i.id === selectedDetailMaterialId) : null;
  const selectedDetailMetrics = selectedDetailIng ? ingredientMetricsMap.get(selectedDetailIng.id) || getIngredientMetrics(selectedDetailIng) : null;

  const criticalItemsList = activeIngredients
    .map(ing => ({ ing, m: ingredientMetricsMap.get(ing.id) || getIngredientMetrics(ing) }))
    .filter(({ ing, m }) => ing.status !== 'inactive' && (m.statusKey === 'out_of_stock' || m.statusKey === 'critical' || m.statusKey === 'low_stock'))
    .slice(0, 5);

  const activeBrandPrepRecipes = (prepRecipes || []).filter(r => r.brandId === activeBrandId);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* UNIFIED INVENTORY TOP TAB NAVIGATION */}
      <div className="bg-white p-1.5 rounded-2xl border border-gray-100 shadow-xs flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1.5 min-w-max">
          <button
            onClick={() => setActiveSubTab('overview')}
            className={`px-4 py-2.5 text-xs font-bold rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeSubTab === 'overview' ? 'bg-black text-white shadow-xs' : 'text-gray-500 hover:text-black hover:bg-neutral-100'
            }`}
          >
            <BarChart2 className="w-4 h-4" />
            <span>Overview</span>
          </button>

          <button
            onClick={() => setActiveSubTab('ingredients')}
            className={`px-4 py-2.5 text-xs font-bold rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeSubTab === 'ingredients' ? 'bg-black text-white shadow-xs' : 'text-gray-500 hover:text-black hover:bg-neutral-100'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Ingredients</span>
            <span className={`px-1.5 py-0.2 rounded-md text-[9px] font-mono ${
              activeSubTab === 'ingredients' ? 'bg-white/20 text-white' : 'bg-neutral-100 text-gray-700'
            }`}>
              {activeIngredients.length}
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('prep_recipes')}
            className={`px-4 py-2.5 text-xs font-bold rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeSubTab === 'prep_recipes' ? 'bg-black text-white shadow-xs' : 'text-gray-500 hover:text-black hover:bg-neutral-100'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Prep Recipes</span>
            <span className={`px-1.5 py-0.2 rounded-md text-[9px] font-mono ${
              activeSubTab === 'prep_recipes' ? 'bg-white/20 text-white' : 'bg-neutral-100 text-gray-700'
            }`}>
              {activeBrandPrepRecipes.length}
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('matrix')}
            className={`px-4 py-2.5 text-xs font-bold rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeSubTab === 'matrix' ? 'bg-black text-white shadow-xs' : 'text-gray-500 hover:text-black hover:bg-neutral-100'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Stock Matrix</span>
            {totalCriticalAndLow > 0 && (
              <span className="px-1.5 py-0.2 rounded-md text-[9px] font-mono bg-amber-500 text-white font-bold">
                {totalCriticalAndLow}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveSubTab('ledger')}
            className={`px-4 py-2.5 text-xs font-bold rounded-xl transition flex items-center gap-2 shrink-0 ${
              activeSubTab === 'ledger' ? 'bg-black text-white shadow-xs' : 'text-gray-500 hover:text-black hover:bg-neutral-100'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Movement History</span>
          </button>
        </div>
      </div>

      {/* 1. OVERVIEW TAB */}
      {activeSubTab === 'overview' && (
        <div className="space-y-6 animate-fadeIn">
          {/* KPI CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs flex flex-col justify-between h-32 hover:shadow-sm transition">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Central Warehouse Value</span>
              <div>
                <h3 className="text-xl font-bold text-neutral-900 mt-1 font-mono">
                  Rp {totalWarehouseValuation.toLocaleString('id-ID')}
                </h3>
                <p className="text-[10px] text-gray-400 font-medium mt-0.5">Nilai aset di Gudang Utama</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs flex flex-col justify-between h-32 hover:shadow-sm transition">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Branch Inventory Value</span>
              <div>
                <h3 className="text-xl font-bold text-neutral-900 mt-1 font-mono">
                  Rp {totalBranchValuation.toLocaleString('id-ID')}
                </h3>
                <p className="text-[10px] text-gray-400 font-medium mt-0.5">Nilai aset di seluruh cabang ritel</p>
              </div>
            </div>

            <div className="bg-neutral-900 text-white rounded-2xl p-5 shadow-xs flex flex-col justify-between h-32 hover:shadow-sm transition">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">Total Inventory Value</span>
              <div>
                <h3 className="text-xl font-bold text-emerald-400 mt-1 font-mono">
                  Rp {(totalWarehouseValuation + totalBranchValuation).toLocaleString('id-ID')}
                </h3>
                <p className="text-[10px] text-neutral-400 font-medium mt-0.5">Valuasi konsolidasian nasional</p>
              </div>
            </div>

            <div className={`rounded-2xl p-5 border shadow-xs flex flex-col justify-between h-32 transition ${
              totalCriticalAndLow > 0 ? 'bg-amber-50/60 border-amber-200' : 'bg-white border-gray-100'
            }`}>
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Critical Items</span>
                {totalCriticalAndLow > 0 && (
                  <button 
                    onClick={() => setShowCriticalModal(true)}
                    className="text-[10px] font-extrabold text-amber-800 bg-amber-100 hover:bg-amber-200 px-2 py-0.5 rounded-lg transition"
                  >
                    Restock Now
                  </button>
                )}
              </div>
              <div>
                <h3 className={`text-xl font-bold mt-1 ${totalCriticalAndLow > 0 ? 'text-amber-800' : 'text-neutral-900'}`}>
                  {totalCriticalAndLow} SKU
                </h3>
                <p className="text-[10px] text-gray-500 font-medium mt-0.5">
                  {totalCriticalAndLow > 0 ? `${countOutOfStock} Habis • ${countCritical} Kritis • ${countLowStock} Menipis` : 'Semua stok aman di atas batas minimum'}
                </p>
              </div>
            </div>
          </div>

          {/* CRITICAL ALERT BANNER */}
          {totalCriticalAndLow > 0 && (
            <div className="bg-amber-50/80 border border-amber-200/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-100 text-amber-700 rounded-xl shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-amber-900">Perhatian: {totalCriticalAndLow} Bahan Baku Memerlukan Pengisian Ulang</h4>
                  <p className="text-[11px] text-amber-700 font-medium mt-0.5">Beberapa stok bahan baku berada di bawah atau mendekati batas aman minimum.</p>
                </div>
              </div>
              <button
                onClick={() => setActiveSubTab('matrix')}
                className="px-3.5 py-1.5 bg-amber-800 hover:bg-amber-900 text-white rounded-xl text-xs font-bold transition shrink-0 self-start sm:self-auto shadow-2xs flex items-center gap-1.5"
              >
                <span>Buka Matriks Stok</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* QUICK ACTIONS BAR */}
          <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-xs space-y-3">
            <h3 className="text-xs font-bold text-black uppercase tracking-wider">Aksi Cepat Inventaris</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <button
                onClick={() => {
                  setActiveSubTab('ingredients');
                  setIngredientsTab('raw_materials');
                }}
                className="p-3 bg-neutral-50 hover:bg-black hover:text-white rounded-2xl border border-neutral-200/60 transition group flex flex-col items-center text-center gap-2 text-neutral-800"
              >
                <div className="p-2 bg-white group-hover:bg-neutral-800 text-black group-hover:text-white rounded-xl shadow-2xs transition">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold">Kelola Bahan Baku</div>
                  <div className="text-[10px] text-gray-400 group-hover:text-neutral-300 font-medium">Add/Edit Ingredients</div>
                </div>
              </button>

              <button
                onClick={() => {
                  setActiveSubTab('ingredients');
                  setIngredientsTab('raw_categories');
                }}
                className="p-3 bg-neutral-50 hover:bg-black hover:text-white rounded-2xl border border-neutral-200/60 transition group flex flex-col items-center text-center gap-2 text-neutral-800"
              >
                <div className="p-2 bg-white group-hover:bg-neutral-800 text-black group-hover:text-white rounded-xl shadow-2xs transition">
                  <Sliders className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold">Kategori Bahan</div>
                  <div className="text-[10px] text-gray-400 group-hover:text-neutral-300 font-medium">Organize Categories</div>
                </div>
              </button>

              <button
                onClick={() => setActiveSubTab('prep_recipes')}
                className="p-3 bg-neutral-50 hover:bg-black hover:text-white rounded-2xl border border-neutral-200/60 transition group flex flex-col items-center text-center gap-2 text-neutral-800"
              >
                <div className="p-2 bg-white group-hover:bg-neutral-800 text-black group-hover:text-white rounded-xl shadow-2xs transition">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold">Buat Resep Prep</div>
                  <div className="text-[10px] text-gray-400 group-hover:text-neutral-300 font-medium">Semi-Finished Recipes</div>
                </div>
              </button>

              <button
                onClick={() => setActiveSubTab('matrix')}
                className="p-3 bg-neutral-50 hover:bg-black hover:text-white rounded-2xl border border-neutral-200/60 transition group flex flex-col items-center text-center gap-2 text-neutral-800"
              >
                <div className="p-2 bg-white group-hover:bg-neutral-800 text-black group-hover:text-white rounded-xl shadow-2xs transition">
                  <BarChart2 className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold">Matriks Stok</div>
                  <div className="text-[10px] text-gray-400 group-hover:text-neutral-300 font-medium">Stock & Valuation Matrix</div>
                </div>
              </button>

              <button
                onClick={() => setActiveSubTab('ledger')}
                className="p-3 bg-neutral-50 hover:bg-black hover:text-white rounded-2xl border border-neutral-200/60 transition group flex flex-col items-center text-center gap-2 text-neutral-800 col-span-2 sm:col-span-1"
              >
                <div className="p-2 bg-white group-hover:bg-neutral-800 text-black group-hover:text-white rounded-xl shadow-2xs transition">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold">Ledger Mutasi</div>
                  <div className="text-[10px] text-gray-400 group-hover:text-neutral-300 font-medium">Audit Stock History</div>
                </div>
              </button>
            </div>
          </div>

          {/* CRITICAL ITEMS SUMMARY & PREP RECIPES SUMMARY */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* CRITICAL / LOW STOCK ITEMS TABLE */}
            <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-xs space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-xs font-bold text-black uppercase tracking-wider">Status Bahan Baku Kritis & Menipis</h3>
                  <p className="text-[10px] text-gray-400 font-semibold mt-0.5">Bahan baku di bawah atau mendekati batas aman</p>
                </div>
                <button
                  onClick={() => setActiveSubTab('matrix')}
                  className="text-[11px] font-bold text-black hover:underline flex items-center gap-1"
                >
                  <span>Lihat Matriks</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>

              {criticalItemsList.length > 0 ? (
                <div className="overflow-x-auto rounded-2xl border border-gray-100">
                  <table className="w-full text-xs text-left text-neutral-700">
                    <thead className="bg-neutral-50 font-bold uppercase text-[9px] text-gray-400 border-b border-gray-100">
                      <tr>
                        <th className="py-2.5 px-3">Bahan</th>
                        <th className="py-2.5 px-3 text-center">Stok Sisa</th>
                        <th className="py-2.5 px-3 text-center">Status</th>
                        <th className="py-2.5 px-3 text-right">Rekomendasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {criticalItemsList.map(({ ing, m }) => {
                        const purchaseAmt = Math.ceil(ing.minStock * 2 - m.remaining);
                        return (
                          <tr key={ing.id} className="hover:bg-neutral-50 transition">
                            <td className="py-2 px-3">
                              <div className="font-bold text-black text-xs">{ing.name}</div>
                              <div className="text-[9px] text-gray-400">{ing.category || 'Bahan Baku'}</div>
                            </td>
                            <td className="py-2 px-3 text-center font-mono font-bold text-xs">
                              {m.remaining.toLocaleString('id-ID')} {ing.unit}
                            </td>
                            <td className="py-2 px-3 text-center">
                              {renderStatusBadge(m.statusKey)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-amber-800 text-xs">
                              +{purchaseAmt} {ing.unit}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-emerald-700 bg-emerald-50/50 rounded-2xl border border-emerald-100 space-y-1">
                  <CheckCircle2 className="w-6 h-6 mx-auto text-emerald-600" />
                  <p className="text-xs font-bold">Semua Stok Aman</p>
                  <p className="text-[10px] text-emerald-600 font-medium">Seluruh bahan baku master di atas batas minimum stok.</p>
                </div>
              )}
            </div>

            {/* PREP RECIPES SUMMARY */}
            <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-xs space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-xs font-bold text-black uppercase tracking-wider">Ringkasan Resep Prep (Semi-Finished)</h3>
                  <p className="text-[10px] text-gray-400 font-semibold mt-0.5">Produksi bahan baku setengah jadi mandiri</p>
                </div>
                <button
                  onClick={() => setActiveSubTab('prep_recipes')}
                  className="text-[11px] font-bold text-black hover:underline flex items-center gap-1"
                >
                  <span>Kelola Resep Prep</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>

              {activeBrandPrepRecipes.length > 0 ? (
                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                  {activeBrandPrepRecipes.map(recipe => {
                    const totalRecipeCost = recipe.ingredients.reduce((sum, ing) => {
                      const rawIng = ingredients.find(i => i.id === ing.ingredientId);
                      return sum + (ing.qty * (rawIng?.costPerUnit || 0));
                    }, 0);
                    const costPerUnit = recipe.outputQty > 0 ? totalRecipeCost / recipe.outputQty : 0;

                    return (
                      <div key={recipe.id} className="p-3 bg-neutral-50 rounded-2xl border border-neutral-100 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-bold text-black">{recipe.name}</div>
                          <div className="text-[10px] text-gray-400 font-medium">
                            Hasil: <span className="font-bold font-mono text-gray-700">{recipe.outputQty} {recipe.unit}</span> per batch • {recipe.ingredients.length} Bahan
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-gray-400 block font-semibold">Estimasi HPP / {recipe.unit}</span>
                          <span className="font-bold font-mono text-emerald-600 text-xs">
                            Rp {Math.round(costPerUnit).toLocaleString('id-ID')}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-8 text-center text-gray-400 bg-neutral-50 rounded-2xl border border-neutral-100 space-y-1">
                  <Layers className="w-6 h-6 mx-auto opacity-40" />
                  <p className="text-xs font-bold text-gray-600">Belum Ada Resep Prep</p>
                  <p className="text-[10px] text-gray-400">Buat resep prep semi-finished untuk saus, sirup, atau adonan racikan.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. INGREDIENTS TAB */}
      {activeSubTab === 'ingredients' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="flex bg-neutral-100 p-1 rounded-2xl w-fit gap-1 text-xs">
            <button
              onClick={() => setIngredientsTab('raw_materials')}
              className={`px-4 py-2 font-bold rounded-xl transition ${
                ingredientsTab === 'raw_materials' ? 'bg-white text-black shadow-xs' : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              Master Bahan Baku
            </button>
            <button
              onClick={() => setIngredientsTab('raw_categories')}
              className={`px-4 py-2 font-bold rounded-xl transition ${
                ingredientsTab === 'raw_categories' ? 'bg-white text-black shadow-xs' : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              Kategori Bahan Baku
            </button>
          </div>

          {ingredientsTab === 'raw_materials' && <OwnerRawMaterialsView />}
          {ingredientsTab === 'raw_categories' && <OwnerRawCategoriesView />}
        </div>
      )}

      {/* 3. PREP RECIPES TAB */}
      {activeSubTab === 'prep_recipes' && <OwnerPrepRecipesView />}

      {/* 4. STOCK MATRIX TAB */}
      {activeSubTab === 'matrix' && (
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-5 animate-fadeIn">
          {/* Toolbar */}
          <div className="space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-black uppercase tracking-wider">Matriks Stok & Inventaris Central</h3>
                <p className="text-[10px] text-gray-400 font-semibold">Pemantauan stok bahan baku nasional secara ringkas dan efisien</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Cari bahan baku..."
                    value={invSearch}
                    onChange={e => {
                      setInvSearch(e.target.value);
                      setInvCurrentPage(1);
                    }}
                    className="pl-8 pr-3 py-1.5 border border-gray-200 rounded-xl focus:outline-none w-48 font-semibold text-xs text-black"
                  />
                </div>

                <select
                  value={invCategoryFilter}
                  onChange={e => {
                    setInvCategoryFilter(e.target.value);
                    setInvCurrentPage(1);
                  }}
                  className="px-3 py-1.5 border border-gray-200 rounded-xl focus:outline-none font-semibold text-xs bg-white text-black cursor-pointer"
                >
                  <option value="all">Semua Kategori</option>
                  {categoriesList.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Filter Chips */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-gray-100 text-xs">
              <span className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mr-1">Status:</span>
              
              <button
                onClick={() => { setInvStatusFilter('all'); setInvCurrentPage(1); }}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  invStatusFilter === 'all'
                    ? 'bg-black text-white'
                    : 'bg-neutral-100 text-gray-600 hover:bg-neutral-200'
                }`}
              >
                <span>All</span>
                <span className={`px-1.5 py-0.2 rounded-md text-[9px] font-mono ${invStatusFilter === 'all' ? 'bg-white/20 text-white' : 'bg-white text-gray-700'}`}>
                  {activeIngredients.length}
                </span>
              </button>

              <button
                onClick={() => { setInvStatusFilter('critical'); setInvCurrentPage(1); }}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  invStatusFilter === 'critical'
                    ? 'bg-amber-800 text-white'
                    : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                }`}
              >
                <span>Critical</span>
                <span className={`px-1.5 py-0.2 rounded-md text-[9px] font-mono ${invStatusFilter === 'critical' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-900'}`}>
                  {countCritical}
                </span>
              </button>

              <button
                onClick={() => { setInvStatusFilter('low_stock'); setInvCurrentPage(1); }}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  invStatusFilter === 'low_stock'
                    ? 'bg-yellow-700 text-white'
                    : 'bg-yellow-50 text-yellow-800 hover:bg-yellow-100 border border-yellow-200'
                }`}
              >
                <span>Low Stock</span>
                <span className={`px-1.5 py-0.2 rounded-md text-[9px] font-mono ${invStatusFilter === 'low_stock' ? 'bg-white/20 text-white' : 'bg-yellow-100 text-yellow-900'}`}>
                  {countLowStock}
                </span>
              </button>

              <button
                onClick={() => { setInvStatusFilter('healthy'); setInvCurrentPage(1); }}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  invStatusFilter === 'healthy'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                }`}
              >
                <span>Healthy</span>
                <span className={`px-1.5 py-0.2 rounded-md text-[9px] font-mono ${invStatusFilter === 'healthy' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-900'}`}>
                  {countHealthy}
                </span>
              </button>

              <button
                onClick={() => { setInvStatusFilter('out_of_stock'); setInvCurrentPage(1); }}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  invStatusFilter === 'out_of_stock'
                    ? 'bg-rose-700 text-white'
                    : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
                }`}
              >
                <span>Out of Stock</span>
                <span className={`px-1.5 py-0.2 rounded-md text-[9px] font-mono ${invStatusFilter === 'out_of_stock' ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-900'}`}>
                  {countOutOfStock}
                </span>
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-2xl shadow-3xs max-h-[520px] overflow-y-auto">
            <table className="w-full text-xs text-left text-neutral-700">
              <thead className="sticky top-0 bg-neutral-50/95 backdrop-blur-xs z-10 text-gray-400 font-bold uppercase text-[9.5px] tracking-wider border-b border-gray-100">
                <tr>
                  <th className="py-3 px-4">Material Name</th>
                  <th className="py-3 px-3 text-center">Minimum Stock</th>
                  <th className="py-3 px-3 text-right">Warehouse Stock</th>
                  <th className="py-3 px-3 text-right">Branch Stock</th>
                  <th className="py-3 px-3 text-right">Total Remaining</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {paginatedIngredients.map(ing => {
                  const m = ingredientMetricsMap.get(ing.id) || getIngredientMetrics(ing);
                  const isEditing = editingMinStockIngId === ing.id;

                  return (
                    <tr key={ing.id} className="hover:bg-neutral-50/80 transition font-medium">
                      <td className="py-2.5 px-4">
                        <div className="font-bold text-black text-xs">{ing.name}</div>
                        <div className="text-[10px] text-gray-400 font-semibold">{ing.category || 'Bahan Baku'}</div>
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        {isEditing ? (
                          <div className="flex items-center justify-center gap-1">
                            <input
                              type="number"
                              value={tempMinStock}
                              onChange={e => setTempMinStock(Math.max(0, parseInt(e.target.value) || 0))}
                              className="w-16 p-1 text-center border border-neutral-300 rounded-lg font-bold font-mono text-xs focus:outline-none focus:border-black"
                              autoFocus
                            />
                            <button
                              onClick={() => {
                                updateIngredient(ing.id, { minStock: tempMinStock });
                                setEditingMinStockIngId(null);
                              }}
                              className="p-1 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition text-[10px] font-extrabold"
                              title="Simpan"
                            >
                              ✓
                            </button>
                            <button
                              onClick={() => setEditingMinStockIngId(null)}
                              className="p-1 bg-gray-200 text-neutral-600 rounded-lg hover:bg-gray-300 transition text-[10px] font-extrabold"
                              title="Batal"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-1">
                            <span className="font-semibold text-neutral-600 font-mono text-xs">
                              {ing.minStock.toLocaleString('id-ID')} {ing.unit}
                            </span>
                            <button
                              onClick={() => {
                                setEditingMinStockIngId(ing.id);
                                setTempMinStock(ing.minStock);
                              }}
                              className="p-1 hover:bg-neutral-100 rounded text-neutral-400 hover:text-black transition"
                              title="Ubah Batas Minimum"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-right font-bold text-neutral-800 font-mono text-xs">
                        {m.whStock.toLocaleString('id-ID')} {ing.unit}
                      </td>

                      <td className="py-2.5 px-3 text-right font-bold text-neutral-800 font-mono text-xs">
                        {m.brStock.toLocaleString('id-ID')} {ing.unit}
                      </td>

                      <td className="py-2.5 px-3 text-right font-bold text-neutral-900 font-mono text-xs">
                        {m.remaining.toLocaleString('id-ID')} {ing.unit}
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        {renderStatusBadge(m.statusKey)}
                      </td>

                      <td className="py-2.5 px-4 text-center">
                        <button
                          onClick={() => setSelectedDetailMaterialId(ing.id)}
                          className="px-2.5 py-1 bg-neutral-100 hover:bg-black hover:text-white text-neutral-700 rounded-lg text-xs font-bold transition flex items-center gap-1 mx-auto"
                          title="Lihat Detail Materia"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Detail</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}

                {paginatedIngredients.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-gray-400 font-semibold">
                      <Package className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p>Tidak ada bahan baku yang cocok dengan filter.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-gray-100 text-xs">
            <div className="text-gray-500 font-medium">
              Showing <span className="font-bold text-black">{totalItems > 0 ? startIndex + 1 : 0}</span>–<span className="font-bold text-black">{endIndex}</span> of <span className="font-bold text-black">{totalItems}</span> materials
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-gray-400 font-semibold text-[11px]">Rows per page:</span>
                <select
                  value={invRowsPerPage}
                  onChange={e => {
                    setInvRowsPerPage(Number(e.target.value));
                    setInvCurrentPage(1);
                  }}
                  className="px-2 py-1 border border-gray-200 rounded-lg font-bold text-xs bg-white text-black focus:outline-none"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setInvCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={safeCurrentPage <= 1}
                  className="p-1.5 border border-gray-200 rounded-lg text-gray-600 hover:bg-neutral-100 disabled:opacity-40 disabled:hover:bg-transparent transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-2 font-bold text-black font-mono text-xs">
                  {safeCurrentPage} / {totalPages}
                </span>
                <button
                  onClick={() => setInvCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={safeCurrentPage >= totalPages}
                  className="p-1.5 border border-gray-200 rounded-lg text-gray-600 hover:bg-neutral-100 disabled:opacity-40 disabled:hover:bg-transparent transition"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. MOVEMENT HISTORY TAB */}
      {activeSubTab === 'ledger' && (
        <div className="space-y-4 animate-fadeIn text-xs">
          <InventoryLedgerTable />
        </div>
      )}

      {/* Material Detail Modal */}
      {selectedDetailIng && selectedDetailMetrics && (() => {
        const ing = selectedDetailIng;
        const m = selectedDetailMetrics;

        let maxServings = -1;
        let servingsProduct = '';
        let maxHppContribution = 0;
        let hppProduct = '';

        (products || []).forEach(p => {
          let directQty = 0;
          let indirectQty = 0;

          p.recipe.forEach(bom => {
            if (bom.ingredientId === ing.id && bom.type !== 'prep') {
              directQty += bom.qty;
            } else if (bom.type === 'prep') {
              const pr = (prepRecipes || []).find(r => r.id === bom.ingredientId);
              if (pr) {
                const recipeIng = pr.ingredients.find(ri => ri.ingredientId === ing.id);
                if (recipeIng) {
                  indirectQty += (recipeIng.qty / pr.outputQty) * bom.qty;
                }
              }
            }
          });

          const totalQtyPerServing = directQty + indirectQty;
          if (totalQtyPerServing > 0) {
            const servings = Math.floor(m.remaining / totalQtyPerServing);
            if (maxServings === -1 || servings < maxServings) {
              maxServings = servings;
              servingsProduct = p.name;
            }

            const costShare = totalQtyPerServing * (ing.costPerUnit || 0);
            const productHpp = calculateProductHPP(p, ingredients, prepRecipes);
            const hppContribution = productHpp > 0 ? (costShare / productHpp) * 100 : 0;
            if (hppContribution > maxHppContribution) {
              maxHppContribution = hppContribution;
              hppProduct = p.name;
            }
          }
        });

        const purchaseAmt = Math.ceil(ing.minStock * 2 - m.remaining);

        return (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
            <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-5 border border-gray-100">
              <div className="flex justify-between items-start border-b border-gray-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-black">{ing.name}</h3>
                    {renderStatusBadge(m.statusKey)}
                  </div>
                  <p className="text-xs text-gray-400 font-semibold mt-0.5">
                    Kategori: <span className="text-gray-700">{ing.category || 'Bahan Baku'}</span> • Satuan: <span className="text-gray-700 font-mono">{ing.unit}</span>
                  </p>
                </div>
                <button
                  onClick={() => setSelectedDetailMaterialId(null)}
                  className="p-1.5 text-gray-400 hover:text-black rounded-lg hover:bg-neutral-100 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4 text-xs">
                <div className="bg-neutral-50 p-4 rounded-2xl space-y-2 border border-neutral-100">
                  <h4 className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Metrik Finansial & Valuasi</h4>
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <span className="text-gray-400 font-semibold block text-[10px]">HPP Satuan</span>
                      <span className="font-bold font-mono text-black text-sm">
                        Rp {(ing.costPerUnit || 0).toLocaleString('id-ID')} <span className="text-[10px] text-gray-400 font-normal">/ {ing.unit}</span>
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400 font-semibold block text-[10px]">Total Nilai Inventaris</span>
                      <span className="font-bold font-mono text-emerald-600 text-sm">
                        Rp {m.totalValue.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                  {ing.purchasePrice ? (
                    <div className="pt-2 text-[10px] text-gray-500 border-t border-gray-200/60 font-medium">
                      Pembelian: <strong className="text-black">{ing.purchaseQuantity} {ing.unit}</strong> per <strong className="text-black uppercase">{ing.purchaseUnit || 'Pack'}</strong> @ <strong className="font-mono text-black">Rp {ing.purchasePrice.toLocaleString('id-ID')}</strong>
                    </div>
                  ) : null}
                </div>

                <div className="bg-white p-4 rounded-2xl space-y-3 border border-gray-150 shadow-2xs">
                  <h4 className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Alokasi & Arus Stok</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono">
                    <div className="p-2 bg-neutral-50 rounded-xl">
                      <span className="text-[9px] text-gray-400 font-sans block uppercase font-bold">Gudang Central</span>
                      <span className="font-bold text-black">{m.whStock.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="p-2 bg-neutral-50 rounded-xl">
                      <span className="text-[9px] text-gray-400 font-sans block uppercase font-bold">Cabang Retail</span>
                      <span className="font-bold text-black">{m.brStock.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="p-2 bg-neutral-50 rounded-xl">
                      <span className="text-[9px] text-gray-400 font-sans block uppercase font-bold">Batas Minimum</span>
                      <span className="font-bold text-amber-700">{ing.minStock.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="p-2 bg-neutral-900 text-white rounded-xl">
                      <span className="text-[9px] text-gray-400 font-sans block uppercase font-bold">Total Remaining</span>
                      <span className="font-bold text-emerald-400">{m.remaining.toLocaleString('id-ID')}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2 text-[11px] border-t border-gray-100">
                    <div className="flex justify-between items-center text-gray-600 font-medium">
                      <span>Distributed (Terkirim):</span>
                      <span className="font-mono font-bold text-black">+{m.distributed.toLocaleString('id-ID')} {ing.unit}</span>
                    </div>
                    <div className="flex justify-between items-center text-gray-600 font-medium">
                      <span>Consumed (Terpakai POS):</span>
                      <span className="font-mono font-bold text-amber-700">-{m.consumed.toLocaleString('id-ID')} {ing.unit}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-neutral-50 p-4 rounded-2xl space-y-2 border border-neutral-100">
                  <h4 className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Analisis Resep & Pengadaan</h4>
                  <div className="space-y-1.5 text-xs text-gray-700">
                    {maxServings !== -1 ? (
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500 font-medium">Estimasi Sisa Porsi Menu:</span>
                        <span className="font-bold text-black">~{maxServings.toLocaleString('id-ID')} porsi <span className="text-gray-400 text-[10px]">({servingsProduct})</span></span>
                      </div>
                    ) : null}

                    {maxHppContribution > 0 ? (
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500 font-medium">Kontribusi HPP Tertinggi:</span>
                        <span className="font-bold text-indigo-700">{maxHppContribution.toFixed(1)}% <span className="text-gray-400 text-[10px]">({hppProduct})</span></span>
                      </div>
                    ) : null}

                    {m.remaining <= ing.minStock && (
                      <div className="pt-2 border-t border-amber-200/60 flex items-center justify-between text-amber-800 font-bold">
                        <span>🛒 Rekomendasi Restock:</span>
                        <span className="font-mono bg-amber-100 px-2 py-0.5 rounded-lg">+{purchaseAmt} {ing.unit}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setSelectedDetailMaterialId(null)}
                  className="px-5 py-2 bg-black text-white rounded-xl text-xs font-bold hover:bg-neutral-900 transition"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Critical Items Modal */}
      {showCriticalModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-2xl w-full shadow-2xl space-y-5 border border-gray-100 max-h-[85vh] flex flex-col">
            <div className="flex justify-between items-start border-b border-gray-100 pb-4 shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-amber-900">Daftar Bahan Baku Kritis & Menipis</h3>
                  <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full text-xs font-bold font-mono">
                    {totalCriticalAndLow} SKU
                  </span>
                </div>
                <p className="text-xs text-gray-500 font-medium mt-0.5">
                  Semua bahan baku nasional yang memerlukan restocking segera di bawah batas stok aman minimum.
                </p>
              </div>
              <button
                onClick={() => setShowCriticalModal(false)}
                className="p-1.5 text-gray-400 hover:text-black rounded-lg hover:bg-neutral-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 rounded-2xl border border-gray-100">
              <table className="w-full text-xs text-left text-neutral-700">
                <thead className="sticky top-0 bg-neutral-50 font-bold uppercase text-[9px] text-gray-400 border-b border-gray-100">
                  <tr>
                    <th className="py-2.5 px-3">Bahan Baku</th>
                    <th className="py-2.5 px-3 text-center">Remaining / Min</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                    <th className="py-2.5 px-3 text-right">Rekomendasi Restock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {activeIngredients
                    .map(ing => ({ ing, m: ingredientMetricsMap.get(ing.id) || getIngredientMetrics(ing) }))
                    .filter(({ ing, m }) => ing.status !== 'inactive' && (m.statusKey === 'out_of_stock' || m.statusKey === 'critical' || m.statusKey === 'low_stock'))
                    .map(({ ing, m }) => {
                      const purchaseAmt = Math.ceil(ing.minStock * 2 - m.remaining);
                      return (
                        <tr key={ing.id} className="hover:bg-amber-50/30 transition font-medium">
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-black">{ing.name}</div>
                            <div className="text-[10px] text-gray-400">{ing.category || 'Bahan Baku'}</div>
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold">
                            <span className="text-red-600">{m.remaining.toLocaleString('id-ID')}</span> / <span className="text-gray-500">{ing.minStock.toLocaleString('id-ID')} {ing.unit}</span>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {renderStatusBadge(m.statusKey)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-amber-800">
                            +{purchaseAmt} {ing.unit}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-2 shrink-0 border-t border-gray-100">
              <button
                onClick={() => setShowCriticalModal(false)}
                className="px-5 py-2 bg-black text-white rounded-xl text-xs font-bold hover:bg-neutral-900 transition"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

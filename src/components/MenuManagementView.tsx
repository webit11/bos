import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Copy,
  LayoutGrid,
  Table,
  Sliders,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Eye,
  CheckCircle2,
  XCircle,
  Package,
  Layers,
  FileSpreadsheet,
  Columns,
  X,
  Sparkles,
  Info,
  Check
} from 'lucide-react';
import {
  Product,
  Category,
  VariantGroup,
  VariantOption,
  Ingredient,
  PrepRecipe,
  Brand
} from '../types';
import { getBomItemDetails, calculateProductHPP } from '../utils/costing';

export const DEFAULT_PRODUCT_PLACEHOLDER = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' fill='none'><rect width='100' height='100' rx='16' fill='%23F4F4F5'/><path d='M35 25h30l-5 45H40L35 25z' stroke='%23D4D4D8' stroke-width='3' stroke-linejoin='round'/><path d='M30 25h40M45 15l5 10' stroke='%23A1A1AA' stroke-width='3' stroke-linecap='round'/><circle cx='50' cy='48' r='8' fill='%23E4E4E7'/></svg>";

export interface MenuManagementViewProps {
  products: Product[];
  categories: Category[];
  variantGroups: VariantGroup[];
  ingredients: Ingredient[];
  prepRecipes: PrepRecipe[];
  brands: Brand[];
  selectedBrandId: string;
  selectedBrandMenuId: string;
  effectiveBrandMenuId: string;

  // Product Actions
  handleOpenAddProduct: () => void;
  handleOpenEditProduct: (p: Product) => void;
  handleDuplicateProduct: (p: Product) => void;
  deleteProduct: (id: string) => { success: boolean; error?: string };
  setDeleteConfirm: (config: any) => void;

  // Variant Group Actions
  setShowVariantGroupModal: (show: boolean) => void;
  setEditingVariantGroup: (vg: VariantGroup | null) => void;
  setVgName: (name: string) => void;
  setVgSelectionType: (type: 'single' | 'multi') => void;
  setVgIsRequired: (req: boolean) => void;
  setVgBrandId: (brandId: string) => void;
  deleteVariantGroup: (id: string) => void;

  // Option Actions
  setShowOptionModal: (show: boolean) => void;
  setEditingOption: (opt: VariantOption | null) => void;
  setOptName: (name: string) => void;
  setOptPriceModifier: (mod: number) => void;
  setOptStatus: (status: 'active' | 'inactive') => void;
  setOptParentGroupId: (id: string) => void;
  handleDeleteOption: (groupId: string, optionId: string) => void;

  // Category Actions
  setShowCategoryModal: (show: boolean) => void;
  handleDeleteCategoryWithConfirmation: (c: Category) => void;
}

export const MenuManagementView: React.FC<MenuManagementViewProps> = ({
  products,
  categories,
  variantGroups,
  ingredients,
  prepRecipes,
  brands,
  selectedBrandId,
  selectedBrandMenuId,
  effectiveBrandMenuId,
  handleOpenAddProduct,
  handleOpenEditProduct,
  handleDuplicateProduct,
  deleteProduct,
  setDeleteConfirm,
  setShowVariantGroupModal,
  setEditingVariantGroup,
  setVgName,
  setVgSelectionType,
  setVgIsRequired,
  setVgBrandId,
  deleteVariantGroup,
  setShowOptionModal,
  setEditingOption,
  setOptName,
  setOptPriceModifier,
  setOptStatus,
  setOptParentGroupId,
  handleDeleteOption,
  setShowCategoryModal,
  handleDeleteCategoryWithConfirmation
}) => {
  // 1. Navigation & View Mode state
  const [menuSubTab, setMenuSubTab] = useState<'products' | 'variants' | 'categories'>('products');
  const [viewMode, setViewMode] = useState<'card' | 'table'>(() => {
    return (localStorage.getItem('owner_menu_view_mode') as 'card' | 'table') || 'card';
  });

  const handleSetViewMode = (mode: 'card' | 'table') => {
    setViewMode(mode);
    localStorage.setItem('owner_menu_view_mode', mode);
  };

  // 2. Search, Filter & Pagination state
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // 3. Sorting state
  const [sortField, setSortField] = useState<string>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // 4. Column Visibility state
  const [showColumnDropdown, setShowColumnDropdown] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({
    image: true,
    name: true,
    category: true,
    price: true,
    cogs: true,
    margin: true,
    status: true,
    bom: true,
    actions: true
  });

  const toggleColumn = (key: string) => {
    setVisibleColumns(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // 5. BOM Recipe Detail Modal state
  const [selectedBomProduct, setSelectedBomProduct] = useState<Product | null>(null);

  // Brand context
  const currentBrandObj = brands.find(b => b.id === effectiveBrandMenuId) || brands[0];

  // ================= PRODUCTS FILTERED & SORTED =================
  const brandProducts = useMemo(() => {
    return products.filter(p => p.brandId === effectiveBrandMenuId);
  }, [products, effectiveBrandMenuId]);

  const filteredProducts = useMemo(() => {
    return brandProducts.filter(p => {
      const matchesSearch =
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.category.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory =
        categoryFilter === 'all' || p.category === categoryFilter;

      const matchesStatus =
        statusFilter === 'all' || (p.status || 'active') === statusFilter;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [brandProducts, searchTerm, categoryFilter, statusFilter]);

  const sortedProducts = useMemo(() => {
    return [...filteredProducts].sort((a, b) => {
      let valA: any = '';
      let valB: any = '';

      if (sortField === 'name') {
        valA = a.name.toLowerCase();
        valB = b.name.toLowerCase();
      } else if (sortField === 'category') {
        valA = a.category.toLowerCase();
        valB = b.category.toLowerCase();
      } else if (sortField === 'price') {
        valA = a.price || 0;
        valB = b.price || 0;
      } else if (sortField === 'cogs') {
        valA = a.cost || 0;
        valB = b.cost || 0;
      } else if (sortField === 'margin') {
        const marginA = (a.price || 0) - (a.cost || 0);
        const marginB = (b.price || 0) - (b.cost || 0);
        valA = marginA;
        valB = marginB;
      } else if (sortField === 'status') {
        valA = a.status || 'active';
        valB = b.status || 'active';
      } else {
        valA = a.name.toLowerCase();
        valB = b.name.toLowerCase();
      }

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredProducts, sortField, sortDirection]);

  // Pagination for Products
  const totalProductPages = Math.ceil(sortedProducts.length / pageSize) || 1;
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedProducts.slice(start, start + pageSize);
  }, [sortedProducts, currentPage, pageSize]);

  // ================= VARIANTS FILTERED & SORTED =================
  const brandVariantGroups = useMemo(() => {
    return (variantGroups || []).filter(vg => vg.brandId === effectiveBrandMenuId);
  }, [variantGroups, effectiveBrandMenuId]);

  const filteredVariantGroups = useMemo(() => {
    return brandVariantGroups.filter(vg => {
      const matchesSearch =
        vg.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (vg.options || []).some(opt => opt.name.toLowerCase().includes(searchTerm.toLowerCase()));
      return matchesSearch;
    });
  }, [brandVariantGroups, searchTerm]);

  const sortedVariantGroups = useMemo(() => {
    return [...filteredVariantGroups].sort((a, b) => {
      let valA = a.name.toLowerCase();
      let valB = b.name.toLowerCase();
      if (sortField === 'name') {
        valA = a.name.toLowerCase();
        valB = b.name.toLowerCase();
      } else if (sortField === 'optionsCount') {
        return sortDirection === 'asc'
          ? (a.options || []).length - (b.options || []).length
          : (b.options || []).length - (a.options || []).length;
      }
      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredVariantGroups, sortField, sortDirection]);

  const paginatedVariantGroups = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedVariantGroups.slice(start, start + pageSize);
  }, [sortedVariantGroups, currentPage, pageSize]);

  // ================= CATEGORIES FILTERED & SORTED =================
  const brandCategories = useMemo(() => {
    return categories.filter(c => c.brandId === effectiveBrandMenuId);
  }, [categories, effectiveBrandMenuId]);

  const filteredCategories = useMemo(() => {
    return brandCategories.filter(c => {
      const matchesSearch =
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.description || '').toLowerCase().includes(searchTerm.toLowerCase());
      return matchesSearch;
    });
  }, [brandCategories, searchTerm]);

  const sortedCategories = useMemo(() => {
    return [...filteredCategories].sort((a, b) => {
      const valA = a.name.toLowerCase();
      const valB = b.name.toLowerCase();
      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredCategories, sortDirection]);

  const paginatedCategories = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedCategories.slice(start, start + pageSize);
  }, [sortedCategories, currentPage, pageSize]);

  // Get count of products in category
  const getProductCountForCategory = (catName: string) => {
    return brandProducts.filter(p => p.category === catName).length;
  };

  // Reset page when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, categoryFilter, statusFilter, menuSubTab, pageSize]);

  // Calculate high-level metrics for toolbar badge
  const activeProductsCount = brandProducts.filter(p => p.status !== 'inactive').length;
  const avgProfitMarginPct = useMemo(() => {
    if (brandProducts.length === 0) return 0;
    const totalMarginPct = brandProducts.reduce((sum, p) => {
      const price = p.price || 0;
      const cogs = p.cost || 0;
      const margin = price > 0 ? ((price - cogs) / price) * 100 : 0;
      return sum + margin;
    }, 0);
    return Math.round(totalMarginPct / brandProducts.length);
  }, [brandProducts]);

  return (
    <div className="space-y-6">
      {/* Active Brand Workspace Header */}
      <div className="flex justify-between items-center bg-neutral-900 text-white px-5 py-3.5 rounded-[20px] shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-white text-black rounded-lg flex items-center justify-center font-extrabold text-xs uppercase">
            {currentBrandObj?.name.charAt(0) || 'B'}
          </div>
          <div>
            <span className="text-[8px] font-bold text-gray-400 uppercase block tracking-wider">
              {selectedBrandId ? 'Workspace Brand Aktif' : 'Konsol Global (Menu Synchronized)'}
            </span>
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">
              {currentBrandObj?.name || 'Brand Workspace'}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-3 text-[10px] text-neutral-300 font-medium">
            <span className="bg-white/10 px-2.5 py-1 rounded-lg">
              📊 Total Produk: <strong className="text-white">{brandProducts.length}</strong>
            </span>
            <span className="bg-white/10 px-2.5 py-1 rounded-lg">
              ✨ Margin Rata-rata: <strong className="text-emerald-400">{avgProfitMarginPct}%</strong>
            </span>
          </div>

          <span className="text-[9px] font-extrabold text-neutral-400 uppercase tracking-wider bg-white/10 px-3 py-1.5 rounded-lg hidden sm:block">
            Pilih Brand via Sidebar
          </span>
        </div>
      </div>

      {/* Main Control Panel Bar: Subtabs + View Switcher + Primary Action */}
      <div className="bg-white p-3.5 rounded-2xl border border-gray-100 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
          {/* Subtab Navigation Pills */}
          <div className="flex overflow-x-auto no-scrollbar gap-1.5">
            <button
              onClick={() => setMenuSubTab('products')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                menuSubTab === 'products'
                  ? 'bg-black text-white shadow-xs'
                  : 'text-gray-500 hover:bg-neutral-100'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Menu Minuman & BOM</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                menuSubTab === 'products' ? 'bg-neutral-800 text-neutral-200' : 'bg-neutral-100 text-neutral-600'
              }`}>
                {brandProducts.length}
              </span>
            </button>

            <button
              onClick={() => setMenuSubTab('variants')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                menuSubTab === 'variants'
                  ? 'bg-black text-white shadow-xs'
                  : 'text-gray-500 hover:bg-neutral-100'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Variasi & Topping</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                menuSubTab === 'variants' ? 'bg-neutral-800 text-neutral-200' : 'bg-neutral-100 text-neutral-600'
              }`}>
                {brandVariantGroups.length}
              </span>
            </button>

            <button
              onClick={() => setMenuSubTab('categories')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                menuSubTab === 'categories'
                  ? 'bg-black text-white shadow-xs'
                  : 'text-gray-500 hover:bg-neutral-100'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Kategori Menu</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                menuSubTab === 'categories' ? 'bg-neutral-800 text-neutral-200' : 'bg-neutral-100 text-neutral-600'
              }`}>
                {brandCategories.length}
              </span>
            </button>
          </div>

          {/* View Switcher Toolbar & Primary Action */}
          <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
            {/* View Mode Segmented Control */}
            <div className="flex items-center bg-neutral-100 p-1 rounded-xl border border-neutral-200/80">
              <button
                onClick={() => handleSetViewMode('card')}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition ${
                  viewMode === 'card'
                    ? 'bg-white text-black shadow-xs'
                    : 'text-neutral-500 hover:text-black'
                }`}
                title="Tampilan Kartu (Visual Card View)"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden lg:inline text-[11px]">Kartu</span>
              </button>

              <button
                onClick={() => handleSetViewMode('table')}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition ${
                  viewMode === 'table'
                    ? 'bg-black text-white shadow-xs'
                    : 'text-neutral-500 hover:text-black'
                }`}
                title="Tampilan Tabel Compact Spreadsheet"
              >
                <Table className="w-3.5 h-3.5" />
                <span className="hidden lg:inline text-[11px]">Tabel Data</span>
              </button>
            </div>

            {/* Subtab-specific Primary Action Button */}
            {menuSubTab === 'products' && (
              <button
                onClick={handleOpenAddProduct}
                className="px-3.5 py-2 bg-black hover:bg-neutral-900 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1 shadow-sm shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Produk</span>
              </button>
            )}

            {menuSubTab === 'variants' && (
              <button
                onClick={() => {
                  setEditingVariantGroup(null);
                  setVgName('');
                  setVgSelectionType('single');
                  setVgIsRequired(false);
                  setVgBrandId(selectedBrandMenuId);
                  setShowVariantGroupModal(true);
                }}
                className="px-3.5 py-2 bg-black hover:bg-neutral-900 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1 shadow-sm shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Grup Variasi</span>
              </button>
            )}

            {menuSubTab === 'categories' && (
              <button
                onClick={() => setShowCategoryModal(true)}
                className="px-3.5 py-2 bg-black hover:bg-neutral-900 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1 shadow-sm shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Kategori</span>
              </button>
            )}
          </div>
        </div>

        {/* Secondary Toolbar: Search, Filters & Column Visibility */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 pt-2 border-t border-gray-100 text-xs">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={
                menuSubTab === 'products'
                  ? 'Cari nama produk, kategori, atau resep...'
                  : menuSubTab === 'variants'
                  ? 'Cari grup variasi atau nama opsi...'
                  : 'Cari nama kategori atau deskripsi...'
              }
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-neutral-50 border border-gray-200 rounded-xl focus:outline-none focus:bg-white text-xs font-medium text-black placeholder-gray-400"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Filters & Column Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            {menuSubTab === 'products' && (
              <>
                {/* Category Filter */}
                <select
                  value={categoryFilter}
                  onChange={e => setCategoryFilter(e.target.value)}
                  className="px-2.5 py-1.5 bg-neutral-50 border border-gray-200 rounded-xl font-bold text-xs text-neutral-800 focus:outline-none cursor-pointer"
                >
                  <option value="all">Semua Kategori</option>
                  {categories
                    .filter(c => c.brandId === effectiveBrandMenuId)
                    .map(c => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                </select>

                {/* Status Filter */}
                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value as any)}
                  className="px-2.5 py-1.5 bg-neutral-50 border border-gray-200 rounded-xl font-bold text-xs text-neutral-800 focus:outline-none cursor-pointer"
                >
                  <option value="all">Semua Status</option>
                  <option value="active">Aktif</option>
                  <option value="inactive">Nonaktif</option>
                </select>
              </>
            )}

            {/* Column Visibility Toggle (In Table View) */}
            {viewMode === 'table' && (
              <div className="relative">
                <button
                  onClick={() => setShowColumnDropdown(prev => !prev)}
                  className="px-2.5 py-1.5 bg-neutral-50 hover:bg-neutral-100 border border-gray-200 rounded-xl font-bold text-xs text-neutral-700 flex items-center gap-1.5 transition cursor-pointer"
                  title="Atur Visibilitas Kolom Tabel"
                >
                  <Columns className="w-3.5 h-3.5 text-neutral-500" />
                  <span>Kolom</span>
                </button>

                {showColumnDropdown && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl border border-gray-200 shadow-xl p-2.5 z-50 space-y-1 animate-fadeIn">
                    <div className="flex justify-between items-center pb-1.5 border-b border-gray-100 px-1">
                      <span className="text-[10px] font-extrabold uppercase text-gray-400">Tampilkan Kolom</span>
                      <button onClick={() => setShowColumnDropdown(false)} className="text-gray-400 hover:text-black">
                        <X className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="space-y-1 text-xs">
                      {Object.entries({
                        image: 'Gambar Produk',
                        name: 'Nama Produk',
                        category: 'Kategori',
                        price: 'Harga Jual',
                        cogs: 'COGS (HPP)',
                        margin: 'Margin %',
                        status: 'Status Produk',
                        bom: 'Formula BOM'
                      }).map(([key, label]) => (
                        <label key={key} className="flex items-center gap-2 p-1 hover:bg-neutral-50 rounded-lg cursor-pointer">
                          <input
                            type="checkbox"
                            checked={visibleColumns[key] ?? true}
                            onChange={() => toggleColumn(key)}
                            className="rounded border-gray-300 text-black focus:ring-black"
                          />
                          <span className="text-neutral-700 font-semibold text-[11px]">{label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ================= SUBTAB 1: PRODUCTS ================= */}
      {menuSubTab === 'products' && (
        <>
          {brandProducts.length === 0 ? (
            <div className="bg-white rounded-[24px] p-12 border border-gray-100 shadow-xs text-center space-y-3">
              <Package className="w-10 h-10 text-gray-300 mx-auto" />
              <h4 className="text-sm font-extrabold text-black uppercase">Belum Ada Menu Minuman</h4>
              <p className="text-xs text-gray-400 italic max-w-sm mx-auto">
                Belum ada menu minuman untuk brand ini. Klik tombol "Tambah Produk" di atas untuk menambahkan menu baru.
              </p>
            </div>
          ) : viewMode === 'card' ? (
            /* ---- PRODUCTS CARD VIEW ---- */
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
              {filteredProducts.map(p => {
                const cogs = calculateProductHPP(p, ingredients, prepRecipes);
                const margin = (p.price || 0) - cogs;
                const marginPct = p.price > 0 ? ((margin / p.price) * 100).toFixed(1) : '0';

                return (
                  <div
                    key={p.id}
                    className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-xs flex gap-4 text-xs hover:border-gray-200 transition"
                  >
                    <div className="w-24 h-24 rounded-xl overflow-hidden bg-neutral-100 shrink-0 border border-gray-100 relative group">
                      <img
                        src={p.image || DEFAULT_PRODUCT_PLACEHOLDER}
                        alt={p.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                        <button
                          onClick={() => setSelectedBomProduct(p)}
                          className="p-1.5 bg-white text-black rounded-lg shadow-sm"
                          title="Lihat Detail BOM"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[9px] font-bold text-gray-400 uppercase">
                                {p.category}
                              </span>
                              {p.status === 'inactive' && (
                                <span className="text-[8px] bg-red-50 text-red-600 px-1.5 py-0.2 rounded font-bold uppercase">
                                  Nonaktif
                                </span>
                              )}
                            </div>
                            <h3 className="text-sm font-bold text-black block truncate">{p.name}</h3>
                          </div>

                          <div className="flex gap-1 shrink-0 ml-2">
                            <button
                              onClick={() => setSelectedBomProduct(p)}
                              className="p-1 hover:bg-neutral-100 rounded text-blue-600"
                              title="Detail Resep BOM"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDuplicateProduct(p)}
                              className="p-1 hover:bg-neutral-100 rounded text-amber-600"
                              title="Duplikat Produk / Resep"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleOpenEditProduct(p)}
                              className="p-1 hover:bg-neutral-100 rounded text-gray-500"
                              title="Edit Produk"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                setDeleteConfirm({
                                  isOpen: true,
                                  itemName: p.name,
                                  itemType: 'Produk',
                                  itemDescription:
                                    'Jika produk ini sudah memiliki riwayat penjualan, produk tidak dapat dihapus secara permanen, melainkan statusnya akan otomatis diubah menjadi NONAKTIF.',
                                  onConfirm: () => {
                                    const res = deleteProduct(p.id);
                                    if (res.success) {
                                      alert(`Produk "${p.name}" berhasil dihapus secara permanen.`);
                                    } else {
                                      alert(res.error || `Produk "${p.name}" dinonaktifkan.`);
                                    }
                                  }
                                });
                              }}
                              className="p-1 hover:bg-red-50 rounded text-red-500"
                              title="Hapus Produk"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 mt-2 pt-2 border-t border-gray-50 font-semibold text-neutral-700">
                          <div>
                            <span className="text-[9px] text-gray-400 block font-bold">HARGA JUAL</span>
                            <span className="text-xs font-bold text-black">
                              Rp {(p.price || 0).toLocaleString('id-ID')}
                            </span>
                          </div>
                          <div>
                            <span className="text-[9px] text-gray-400 block font-bold">COGS (HPP)</span>
                            <span className="text-xs font-bold text-red-600 font-mono">
                              Rp {Math.round(cogs).toLocaleString('id-ID')}
                            </span>
                          </div>
                          <div>
                            <span className="text-[9px] text-gray-400 block font-bold">MARGIN</span>
                            <span className="text-xs font-bold text-emerald-600 font-mono">
                              {marginPct}%
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-gray-50/50 mt-2">
                        <span className="text-[9px] font-bold text-gray-400 uppercase block mb-1">
                          BOM Recipe ({p.recipe ? p.recipe.length : 0} bahan):
                        </span>
                        <div className="flex flex-wrap gap-1.5 max-h-16 overflow-y-auto">
                          {(p.recipe || []).map((bom, idx) => {
                            const detail = getBomItemDetails(bom, ingredients, prepRecipes);
                            return (
                              <span
                                key={idx}
                                className="bg-neutral-50 text-[9px] font-semibold text-neutral-600 px-2 py-0.5 rounded-md border border-gray-100"
                              >
                                {detail.name}: {bom.qty} {detail.unit}
                              </span>
                            );
                          })}
                          {(!p.recipe || p.recipe.length === 0) && (
                            <span className="text-[9px] text-amber-600 bg-amber-50 px-2 py-0.5 rounded font-bold">
                              ⚠️ Belum ada formula BOM
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* ---- PRODUCTS TABLE VIEW ---- */
            <div className="bg-white rounded-[24px] border border-gray-100 shadow-xs overflow-hidden animate-fadeIn space-y-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-neutral-50/90 text-neutral-500 font-extrabold text-[10px] uppercase tracking-wider border-b border-gray-100 select-none">
                      {visibleColumns.image && <th className="p-3.5 w-14 text-center">Gambar</th>}
                      
                      {visibleColumns.name && (
                        <th
                          onClick={() => handleSort('name')}
                          className="p-3.5 cursor-pointer hover:bg-neutral-100/70 transition"
                        >
                          <div className="flex items-center gap-1">
                            <span>Nama Produk</span>
                            {sortField === 'name' ? (
                              sortDirection === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                            ) : (
                              <ArrowUpDown className="w-3 h-3 text-gray-300" />
                            )}
                          </div>
                        </th>
                      )}

                      {visibleColumns.category && (
                        <th
                          onClick={() => handleSort('category')}
                          className="p-3.5 cursor-pointer hover:bg-neutral-100/70 transition"
                        >
                          <div className="flex items-center gap-1">
                            <span>Kategori</span>
                            {sortField === 'category' ? (
                              sortDirection === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                            ) : (
                              <ArrowUpDown className="w-3 h-3 text-gray-300" />
                            )}
                          </div>
                        </th>
                      )}

                      {visibleColumns.price && (
                        <th
                          onClick={() => handleSort('price')}
                          className="p-3.5 text-right cursor-pointer hover:bg-neutral-100/70 transition"
                        >
                          <div className="flex items-center justify-end gap-1">
                            <span>Harga Jual</span>
                            {sortField === 'price' ? (
                              sortDirection === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                            ) : (
                              <ArrowUpDown className="w-3 h-3 text-gray-300" />
                            )}
                          </div>
                        </th>
                      )}

                      {visibleColumns.cogs && (
                        <th
                          onClick={() => handleSort('cogs')}
                          className="p-3.5 text-right cursor-pointer hover:bg-neutral-100/70 transition"
                        >
                          <div className="flex items-center justify-end gap-1">
                            <span>COGS (HPP)</span>
                            {sortField === 'cogs' ? (
                              sortDirection === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                            ) : (
                              <ArrowUpDown className="w-3 h-3 text-gray-300" />
                            )}
                          </div>
                        </th>
                      )}

                      {visibleColumns.margin && (
                        <th
                          onClick={() => handleSort('margin')}
                          className="p-3.5 text-right cursor-pointer hover:bg-neutral-100/70 transition"
                        >
                          <div className="flex items-center justify-end gap-1">
                            <span>Margin</span>
                            {sortField === 'margin' ? (
                              sortDirection === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                            ) : (
                              <ArrowUpDown className="w-3 h-3 text-gray-300" />
                            )}
                          </div>
                        </th>
                      )}

                      {visibleColumns.status && (
                        <th
                          onClick={() => handleSort('status')}
                          className="p-3.5 text-center cursor-pointer hover:bg-neutral-100/70 transition"
                        >
                          <div className="flex items-center justify-center gap-1">
                            <span>Status</span>
                            {sortField === 'status' ? (
                              sortDirection === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                            ) : (
                              <ArrowUpDown className="w-3 h-3 text-gray-300" />
                            )}
                          </div>
                        </th>
                      )}

                      {visibleColumns.bom && <th className="p-3.5">Formula BOM</th>}
                      {visibleColumns.actions && <th className="p-3.5 text-center">Aksi</th>}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {paginatedProducts.map(p => {
                      const price = p.price || 0;
                      const cogs = calculateProductHPP(p, ingredients, prepRecipes);
                      const marginRp = price - cogs;
                      const marginPct = price > 0 ? ((marginRp / price) * 100).toFixed(1) : '0';
                      const hasBom = p.recipe && p.recipe.length > 0;

                      return (
                        <tr key={p.id} className="hover:bg-neutral-50/70 transition group">
                          {visibleColumns.image && (
                            <td className="p-3 text-center">
                              <div className="w-10 h-10 rounded-lg overflow-hidden bg-neutral-100 mx-auto border border-gray-100 shrink-0">
                                <img
                                  src={p.image || DEFAULT_PRODUCT_PLACEHOLDER}
                                  alt={p.name}
                                  className="w-full h-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                              </div>
                            </td>
                          )}

                          {visibleColumns.name && (
                            <td className="p-3">
                              <div className="font-extrabold text-neutral-900 flex items-center gap-1.5">
                                <span>{p.name}</span>
                              </div>
                              <span className="text-[10px] text-gray-400 font-mono">ID: {p.id}</span>
                            </td>
                          )}

                          {visibleColumns.category && (
                            <td className="p-3">
                              <span className="bg-neutral-100 text-neutral-700 px-2.5 py-1 rounded-lg text-[10.5px] font-bold">
                                {p.category}
                              </span>
                            </td>
                          )}

                          {visibleColumns.price && (
                            <td className="p-3 text-right font-bold text-neutral-900 font-mono">
                              Rp {price.toLocaleString('id-ID')}
                            </td>
                          )}

                          {visibleColumns.cogs && (
                            <td className="p-3 text-right font-bold text-red-600 font-mono">
                              Rp {cogs.toLocaleString('id-ID')}
                            </td>
                          )}

                          {visibleColumns.margin && (
                            <td className="p-3 text-right">
                              <span
                                className={`inline-flex flex-col items-end font-mono font-extrabold text-[11px] px-2 py-0.5 rounded-md ${
                                  Number(marginPct) >= 50
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : Number(marginPct) >= 25
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-red-50 text-red-700'
                                }`}
                              >
                                <span>+{marginPct}%</span>
                                <span className="text-[9px] font-normal opacity-80">
                                  (Rp {marginRp.toLocaleString('id-ID')})
                                </span>
                              </span>
                            </td>
                          )}

                          {visibleColumns.status && (
                            <td className="p-3 text-center">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold uppercase inline-flex items-center gap-1 ${
                                  p.status === 'inactive'
                                    ? 'bg-red-50 text-red-600 border border-red-100'
                                    : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                }`}
                              >
                                {p.status === 'inactive' ? (
                                  <>
                                    <XCircle className="w-2.5 h-2.5" /> Nonaktif
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="w-2.5 h-2.5" /> Aktif
                                  </>
                                )}
                              </span>
                            </td>
                          )}

                          {visibleColumns.bom && (
                            <td className="p-3">
                              <button
                                onClick={() => setSelectedBomProduct(p)}
                                className="group/bom flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-gray-200 hover:border-black bg-white hover:bg-neutral-50 transition cursor-pointer"
                              >
                                {hasBom ? (
                                  <span className="text-[10px] font-bold text-neutral-800 flex items-center gap-1">
                                    <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                                    <span>{p.recipe.length} Bahan BOM</span>
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-bold text-amber-600 flex items-center gap-1">
                                    <Info className="w-3 h-3 text-amber-500" />
                                    <span>BOM Kosong</span>
                                  </span>
                                )}
                              </button>
                            </td>
                          )}

                          {visibleColumns.actions && (
                            <td className="p-3 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  onClick={() => setSelectedBomProduct(p)}
                                  className="p-1.5 hover:bg-neutral-100 text-blue-600 rounded-lg transition"
                                  title="Lihat Detail Formula BOM"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDuplicateProduct(p)}
                                  className="p-1.5 hover:bg-neutral-100 text-amber-600 rounded-lg transition"
                                  title="Duplikat Produk"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleOpenEditProduct(p)}
                                  className="p-1.5 hover:bg-neutral-100 text-neutral-600 rounded-lg transition"
                                  title="Edit Produk"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => {
                                    setDeleteConfirm({
                                      isOpen: true,
                                      itemName: p.name,
                                      itemType: 'Produk',
                                      itemDescription:
                                        'Jika produk ini sudah memiliki riwayat penjualan, statusnya akan otomatis diubah menjadi NONAKTIF.',
                                      onConfirm: () => {
                                        const res = deleteProduct(p.id);
                                        if (res.success) {
                                          alert(`Produk "${p.name}" berhasil dihapus.`);
                                        } else {
                                          alert(res.error || `Produk "${p.name}" dinonaktifkan.`);
                                        }
                                      }
                                    });
                                  }}
                                  className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition"
                                  title="Hapus Produk"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}

                    {paginatedProducts.length === 0 && (
                      <tr>
                        <td colSpan={10} className="p-8 text-center text-gray-400 italic">
                          Tidak ada produk ditemukan sesuai filter pencarian.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Bar */}
              <div className="p-3 bg-neutral-50 border-t border-gray-100 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs">
                <div className="flex items-center gap-2 text-neutral-500 font-medium">
                  <span>Tampilkan:</span>
                  <select
                    value={pageSize}
                    onChange={e => setPageSize(Number(e.target.value))}
                    className="bg-white border border-gray-200 rounded-lg px-2 py-1 font-bold text-black focus:outline-none"
                  >
                    <option value={10}>10 Baris</option>
                    <option value={25}>25 Baris</option>
                    <option value={50}>50 Baris</option>
                    <option value={100}>100 Baris</option>
                  </select>
                  <span>
                    Menampilkan {sortedProducts.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} -{' '}
                    {Math.min(currentPage * pageSize, sortedProducts.length)} dari {sortedProducts.length} produk
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <span className="px-3 font-bold text-neutral-800">
                    Halaman {currentPage} dari {totalProductPages}
                  </span>

                  <button
                    disabled={currentPage >= totalProductPages}
                    onClick={() => setCurrentPage(p => Math.min(totalProductPages, p + 1))}
                    className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ================= SUBTAB 2: VARIANTS & TOPPINGS ================= */}
      {menuSubTab === 'variants' && (
        <>
          {brandVariantGroups.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 shadow-xs">
              <div className="w-12 h-12 bg-neutral-50 rounded-full flex items-center justify-center mx-auto mb-3">
                <Sliders className="w-5 h-5 text-gray-400" />
              </div>
              <h3 className="text-sm font-bold text-black uppercase">Belum Ada Grup Variasi</h3>
              <p className="text-[11px] text-gray-400 font-semibold max-w-sm mx-auto mt-1">
                Buat grup variasi seperti "Level Kemanisan", "Ukuran Gelas", atau "Toppings" untuk mengkustomisasi menu Anda.
              </p>
              <button
                onClick={() => {
                  setEditingVariantGroup(null);
                  setVgName('');
                  setVgSelectionType('single');
                  setVgIsRequired(false);
                  setVgBrandId(selectedBrandMenuId);
                  setShowVariantGroupModal(true);
                }}
                className="mt-4 px-4 py-2 bg-black text-white hover:bg-neutral-900 rounded-xl text-xs font-bold transition inline-flex items-center gap-1 shadow-sm cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Grup Variasi</span>
              </button>
            </div>
          ) : viewMode === 'card' ? (
            /* ---- VARIANTS CARD VIEW ---- */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredVariantGroups.map(vg => {
                const brandName = brands.find(b => b.id === vg.brandId)?.name || 'Semua Brand';
                return (
                  <div
                    key={vg.id}
                    className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-xs flex flex-col justify-between space-y-4 hover:border-gray-200 transition"
                  >
                    {/* Card Header */}
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[9px] font-extrabold bg-neutral-100 text-neutral-600 px-2 py-0.5 rounded uppercase block w-fit mb-1">
                          {brandName}
                        </span>
                        <h4 className="text-sm font-extrabold text-black uppercase tracking-wide flex items-center gap-2">
                          <span>{vg.name}</span>
                          {vg.isRequired && (
                            <span className="text-[8.5px] bg-red-50 text-red-600 border border-red-100 px-1.5 py-0.5 rounded-full font-bold uppercase">
                              Wajib (Required)
                            </span>
                          )}
                        </h4>
                        <p className="text-[10px] text-gray-400 font-semibold mt-0.5">
                          Tipe Pilihan:{' '}
                          <span className="text-neutral-800 font-bold uppercase">
                            {vg.selectionType === 'single'
                              ? 'Single Select (Radio)'
                              : 'Multi Select (Checkbox)'}
                          </span>
                        </p>
                      </div>

                      {/* Group Actions */}
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => {
                            setEditingVariantGroup(vg);
                            setVgName(vg.name);
                            setVgSelectionType(vg.selectionType);
                            setVgIsRequired(vg.isRequired);
                            setVgBrandId(vg.brandId);
                            setShowVariantGroupModal(true);
                          }}
                          className="p-1.5 hover:bg-neutral-100 rounded-lg text-gray-500 transition"
                          title="Edit Grup"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setDeleteConfirm({
                              isOpen: true,
                              itemName: vg.name,
                              itemType: 'Grup Variasi / Topping',
                              itemDescription:
                                'Peringatan: Seluruh pilihan variasi/topping di dalam grup ini serta hubungannya ke seluruh produk akan dihapus secara permanen.',
                              onConfirm: () => {
                                deleteVariantGroup(vg.id);
                                alert(`Grup variasi "${vg.name}" berhasil dihapus.`);
                              }
                            });
                          }}
                          className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition"
                          title="Hapus Grup"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Options List */}
                    <div className="border-t border-dashed border-gray-100 pt-3 flex-1">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[10px] text-gray-400 font-extrabold uppercase">
                          Daftar Pilihan Opsi ({(vg.options || []).length})
                        </span>
                      </div>

                      <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
                        {(vg.options || []).map(opt => (
                          <div
                            key={opt.id}
                            className="p-2.5 bg-neutral-50 hover:bg-neutral-100/50 rounded-xl border border-gray-100 flex justify-between items-center text-xs transition"
                          >
                            <div className="flex items-center gap-2">
                              <div
                                className={`w-2 h-2 rounded-full ${
                                  opt.status === 'active' ? 'bg-green-500 animate-pulse' : 'bg-gray-300'
                                }`}
                              />
                              <span className="font-bold text-black">{opt.name}</span>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[11px] font-extrabold text-neutral-800">
                                {opt.priceModifier > 0
                                  ? `+Rp ${opt.priceModifier.toLocaleString('id-ID')}`
                                  : opt.priceModifier < 0
                                  ? `-Rp ${Math.abs(opt.priceModifier).toLocaleString('id-ID')}`
                                  : 'Rp 0'}
                              </span>

                              <div className="flex gap-1">
                                <button
                                  onClick={() => {
                                    setEditingOption(opt);
                                    setOptName(opt.name);
                                    setOptPriceModifier(opt.priceModifier);
                                    setOptStatus(opt.status || 'active');
                                    setOptParentGroupId(vg.id);
                                    setShowOptionModal(true);
                                  }}
                                  className="p-1 hover:bg-neutral-200 rounded text-gray-500 transition"
                                  title="Edit Pilihan"
                                >
                                  <Edit2 className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => handleDeleteOption(vg.id, opt.id)}
                                  className="p-1 hover:bg-red-50 text-red-500 rounded transition"
                                  title="Hapus Pilihan"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}

                        {(vg.options || []).length === 0 && (
                          <p className="text-[10px] text-gray-400 font-semibold italic text-center py-4 bg-neutral-50 rounded-xl border border-dashed border-gray-200">
                            Belum ada pilihan variasi. Silakan tambah opsi baru.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Add Option Trigger button */}
                    <button
                      onClick={() => {
                        setEditingOption(null);
                        setOptName('');
                        setOptPriceModifier(0);
                        setOptStatus('active');
                        setOptParentGroupId(vg.id);
                        setShowOptionModal(true);
                      }}
                      className="w-full py-2 bg-neutral-50 hover:bg-neutral-100 border border-dashed border-gray-300 hover:border-gray-400 text-neutral-600 font-bold rounded-xl text-[10px] uppercase tracking-wider text-center flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Opsi Pilihan</span>
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            /* ---- VARIANTS TABLE VIEW ---- */
            <div className="bg-white rounded-[24px] border border-gray-100 shadow-xs overflow-hidden animate-fadeIn">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-neutral-50/90 text-neutral-500 font-extrabold text-[10px] uppercase tracking-wider border-b border-gray-100 select-none">
                      <th
                        onClick={() => handleSort('name')}
                        className="p-3.5 cursor-pointer hover:bg-neutral-100/70 transition"
                      >
                        <div className="flex items-center gap-1">
                          <span>Grup Variasi</span>
                          {sortField === 'name' ? (
                            sortDirection === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                          ) : (
                            <ArrowUpDown className="w-3 h-3 text-gray-300" />
                          )}
                        </div>
                      </th>
                      <th className="p-3.5">Tipe & Aturan</th>
                      <th className="p-3.5">Brand</th>
                      <th className="p-3.5 text-center">Opsi Terdaftar</th>
                      <th className="p-3.5">Preview Opsi & Penyesuaian Harga</th>
                      <th className="p-3.5 text-center">Aksi</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {paginatedVariantGroups.map(vg => {
                      const brandName = brands.find(b => b.id === vg.brandId)?.name || 'Semua Brand';
                      const opts = vg.options || [];

                      return (
                        <tr key={vg.id} className="hover:bg-neutral-50/70 transition">
                          <td className="p-3.5">
                            <div className="font-extrabold text-neutral-900">{vg.name}</div>
                            <span className="text-[10px] text-gray-400 font-mono">ID: {vg.id}</span>
                          </td>

                          <td className="p-3.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="bg-neutral-100 text-neutral-800 px-2 py-0.5 rounded text-[10px] font-bold uppercase">
                                {vg.selectionType === 'single' ? 'Single Select' : 'Multi Select'}
                              </span>
                              {vg.isRequired && (
                                <span className="bg-red-50 text-red-600 border border-red-100 px-2 py-0.5 rounded text-[9.5px] font-bold uppercase">
                                  Wajib
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="p-3.5">
                            <span className="bg-neutral-100 text-neutral-600 px-2.5 py-1 rounded-lg text-[10.5px] font-bold">
                              {brandName}
                            </span>
                          </td>

                          <td className="p-3.5 text-center font-bold text-neutral-800 font-mono">
                            {opts.length} Opsi
                          </td>

                          <td className="p-3.5">
                            <div className="flex flex-wrap gap-1.5 max-w-md">
                              {opts.slice(0, 4).map(opt => (
                                <span
                                  key={opt.id}
                                  className="bg-neutral-100/80 text-neutral-800 border border-gray-200 px-2 py-0.5 rounded-lg text-[10px] font-semibold flex items-center gap-1"
                                >
                                  <span>{opt.name}:</span>
                                  <strong className="font-mono text-[10.5px]">
                                    {opt.priceModifier > 0
                                      ? `+Rp ${opt.priceModifier.toLocaleString('id-ID')}`
                                      : 'Rp 0'}
                                  </strong>
                                </span>
                              ))}
                              {opts.length > 4 && (
                                <span className="text-[10px] font-bold text-gray-400 bg-neutral-50 px-2 py-0.5 rounded-lg">
                                  +{opts.length - 4} opsi lainnya
                                </span>
                              )}
                              {opts.length === 0 && (
                                <span className="text-[10px] italic text-gray-400">Belum ada opsi</span>
                              )}
                            </div>
                          </td>

                          <td className="p-3.5 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => {
                                  setEditingOption(null);
                                  setOptName('');
                                  setOptPriceModifier(0);
                                  setOptStatus('active');
                                  setOptParentGroupId(vg.id);
                                  setShowOptionModal(true);
                                }}
                                className="px-2 py-1 bg-black text-white hover:bg-neutral-800 rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                                title="Tambah Opsi"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Opsi</span>
                              </button>

                              <button
                                onClick={() => {
                                  setEditingVariantGroup(vg);
                                  setVgName(vg.name);
                                  setVgSelectionType(vg.selectionType);
                                  setVgIsRequired(vg.isRequired);
                                  setVgBrandId(vg.brandId);
                                  setShowVariantGroupModal(true);
                                }}
                                className="p-1.5 hover:bg-neutral-100 text-neutral-600 rounded-lg transition"
                                title="Edit Grup"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => {
                                  setDeleteConfirm({
                                    isOpen: true,
                                    itemName: vg.name,
                                    itemType: 'Grup Variasi',
                                    itemDescription:
                                      'Seluruh pilihan variasi di dalam grup ini akan dihapus.',
                                    onConfirm: () => {
                                      deleteVariantGroup(vg.id);
                                      alert(`Grup variasi "${vg.name}" berhasil dihapus.`);
                                    }
                                  });
                                }}
                                className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition"
                                title="Hapus Grup"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                    {paginatedVariantGroups.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-gray-400 italic">
                          Tidak ada grup variasi ditemukan.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Bar */}
              <div className="p-3 bg-neutral-50 border-t border-gray-100 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs">
                <div className="text-neutral-500">
                  Menampilkan {sortedVariantGroups.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} -{' '}
                  {Math.min(currentPage * pageSize, sortedVariantGroups.length)} dari {sortedVariantGroups.length} grup variasi
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <span className="px-3 font-bold text-neutral-800">
                    Halaman {currentPage} dari {Math.ceil(sortedVariantGroups.length / pageSize) || 1}
                  </span>

                  <button
                    disabled={currentPage >= (Math.ceil(sortedVariantGroups.length / pageSize) || 1)}
                    onClick={() => setCurrentPage(p => p + 1)}
                    className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ================= SUBTAB 3: CATEGORIES ================= */}
      {menuSubTab === 'categories' && (
        <>
          {brandCategories.length === 0 ? (
            <div className="bg-white rounded-[24px] p-8 border border-gray-100 shadow-xs text-center space-y-2 col-span-full">
              <p className="text-xs text-gray-400 italic">
                Belum ada kategori untuk brand ini. Tambahkan kategori baru di atas!
              </p>
            </div>
          ) : viewMode === 'card' ? (
            /* ---- CATEGORIES CARD VIEW ---- */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCategories.map(c => {
                const prodCount = getProductCountForCategory(c.name);
                return (
                  <div
                    key={c.id}
                    className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-xs space-y-2 text-xs flex flex-col justify-between hover:border-gray-200 transition"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h4 className="font-extrabold text-black text-sm">{c.name}</h4>
                        <span className="bg-neutral-100 text-neutral-700 px-2 py-0.5 text-[9.5px] font-bold rounded-md font-mono">
                          {prodCount} Produk
                        </span>
                      </div>
                      <p className="text-gray-400 leading-normal mt-1 text-[11px]">
                        {c.description || 'Tidak ada deskripsi tambahan.'}
                      </p>
                    </div>

                    <div className="flex justify-between items-center pt-3 border-t border-gray-50 mt-2">
                      <span className="inline-block bg-neutral-100 text-neutral-600 px-2 py-0.5 text-[9px] font-bold rounded uppercase">
                        ID: {c.id}
                      </span>
                      <button
                        onClick={() => handleDeleteCategoryWithConfirmation(c)}
                        className="p-1 hover:bg-red-50 text-neutral-500 hover:text-red-600 rounded transition flex items-center gap-1 font-bold text-[10px] cursor-pointer"
                        title="Hapus Kategori"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* ---- CATEGORIES TABLE VIEW ---- */
            <div className="bg-white rounded-[24px] border border-gray-100 shadow-xs overflow-hidden animate-fadeIn">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-neutral-50/90 text-neutral-500 font-extrabold text-[10px] uppercase tracking-wider border-b border-gray-100 select-none">
                      <th
                        onClick={() => handleSort('name')}
                        className="p-3.5 cursor-pointer hover:bg-neutral-100/70 transition"
                      >
                        <div className="flex items-center gap-1">
                          <span>Nama Kategori</span>
                          {sortField === 'name' ? (
                            sortDirection === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                          ) : (
                            <ArrowUpDown className="w-3 h-3 text-gray-300" />
                          )}
                        </div>
                      </th>
                      <th className="p-3.5">Deskripsi</th>
                      <th className="p-3.5 text-center">Total Produk Terkait</th>
                      <th className="p-3.5">ID Kategori</th>
                      <th className="p-3.5 text-center">Aksi</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {paginatedCategories.map(c => {
                      const prodCount = getProductCountForCategory(c.name);
                      return (
                        <tr key={c.id} className="hover:bg-neutral-50/70 transition">
                          <td className="p-3.5 font-extrabold text-neutral-900 flex items-center gap-2">
                            <Layers className="w-4 h-4 text-neutral-400 shrink-0" />
                            <span>{c.name}</span>
                          </td>

                          <td className="p-3.5 text-neutral-600 max-w-xs truncate">
                            {c.description || '-'}
                          </td>

                          <td className="p-3.5 text-center">
                            <span className="bg-neutral-100 text-neutral-800 font-bold px-2.5 py-1 rounded-lg text-[11px] font-mono">
                              {prodCount} Produk
                            </span>
                          </td>

                          <td className="p-3.5 text-neutral-400 font-mono text-[10.5px]">
                            {c.id}
                          </td>

                          <td className="p-3.5 text-center">
                            <button
                              onClick={() => handleDeleteCategoryWithConfirmation(c)}
                              className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition inline-flex items-center gap-1 font-bold text-xs cursor-pointer"
                              title="Hapus Kategori"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Hapus</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}

                    {paginatedCategories.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-gray-400 italic">
                          Tidak ada kategori ditemukan.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Bar */}
              <div className="p-3 bg-neutral-50 border-t border-gray-100 flex justify-between items-center text-xs text-neutral-500">
                <span>Total: {sortedCategories.length} Kategori</span>
                <div className="flex items-center gap-1.5">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-2 font-bold text-black">
                    Halaman {currentPage} dari {Math.ceil(sortedCategories.length / pageSize) || 1}
                  </span>
                  <button
                    disabled={currentPage >= (Math.ceil(sortedCategories.length / pageSize) || 1)}
                    onClick={() => setCurrentPage(p => p + 1)}
                    className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ================= BOM DETAIL MODAL / POPOVER ================= */}
      {selectedBomProduct && (() => {
        const calculatedHpp = calculateProductHPP(selectedBomProduct, ingredients, prepRecipes);
        const price = selectedBomProduct.price || 0;
        const marginVal = price - calculatedHpp;
        const marginPct = price > 0 ? ((marginVal / price) * 100).toFixed(1) : '0.0';

        return (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
            <div className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-2xl border border-gray-100 relative animate-scaleUp">
              <button
                onClick={() => setSelectedBomProduct(null)}
                className="absolute top-4 right-4 text-gray-400 hover:text-black p-1 rounded-lg hover:bg-neutral-100 cursor-pointer transition"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Modal Header */}
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl overflow-hidden bg-neutral-100 border border-gray-100 shrink-0">
                  <img
                    src={selectedBomProduct.image || DEFAULT_PRODUCT_PLACEHOLDER}
                    alt={selectedBomProduct.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div>
                  <span className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-wider">
                    Detail Formula Bill of Materials (BOM)
                  </span>
                  <h3 className="text-base font-extrabold text-black">{selectedBomProduct.name}</h3>
                </div>
              </div>

              {/* Price & COGS summary card */}
              <div className="grid grid-cols-3 gap-2 bg-neutral-50 p-3 rounded-2xl border border-gray-100 text-xs">
                <div>
                  <span className="text-[9px] text-gray-400 font-extrabold uppercase block">Harga Jual</span>
                  <strong className="text-sm font-extrabold text-black font-mono">
                    Rp {price.toLocaleString('id-ID')}
                  </strong>
                </div>
                <div>
                  <span className="text-[9px] text-gray-400 font-extrabold uppercase block">COGS (HPP Otomatis)</span>
                  <strong className="text-sm font-extrabold text-red-600 font-mono">
                    Rp {Math.round(calculatedHpp).toLocaleString('id-ID')}
                  </strong>
                </div>
                <div>
                  <span className="text-[9px] text-gray-400 font-extrabold uppercase block">Profit Margin</span>
                  <strong className="text-sm font-extrabold text-emerald-600 font-mono">
                    {marginPct}%
                  </strong>
                </div>
              </div>

              {/* BOM Ingredients Breakdown Table */}
              <div className="space-y-2">
                <span className="text-[11px] font-extrabold text-neutral-800 uppercase tracking-wider block">
                  Rincian Bahan Baku & Takaran Resep:
                </span>

                <div className="border border-gray-100 rounded-2xl overflow-hidden max-h-72 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-100 text-neutral-500 text-[10px] uppercase font-extrabold sticky top-0 z-10">
                      <tr>
                        <th className="p-2.5">Bahan / Komponen</th>
                        <th className="p-2.5">Sumber</th>
                        <th className="p-2.5 text-right">Takaran</th>
                        <th className="p-2.5 text-right">Biaya / Unit</th>
                        <th className="p-2.5 text-right">Kontribusi HPP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {(selectedBomProduct.recipe || []).map((bom, idx) => {
                        const detail = getBomItemDetails(bom, ingredients, prepRecipes);

                        return (
                          <tr key={idx} className="hover:bg-neutral-50 transition">
                            <td className="p-2.5 font-bold text-black">{detail.name}</td>
                            <td className="p-2.5">
                              <span
                                className={`text-[9px] px-1.5 py-0.5 rounded font-extrabold uppercase ${
                                  detail.type === 'prep' ? 'bg-purple-50 text-purple-700 border border-purple-100' : 'bg-blue-50 text-blue-700 border border-blue-100'
                                }`}
                              >
                                {detail.typeLabel}
                              </span>
                            </td>
                            <td className="p-2.5 text-right font-mono font-bold text-neutral-800">
                              {detail.qty.toLocaleString('id-ID')} {detail.unit}
                            </td>
                            <td className="p-2.5 text-right font-mono text-neutral-500 text-[11px]">
                              Rp {detail.unitCost.toLocaleString('id-ID', { maximumFractionDigits: 1 })} /{detail.unit}
                            </td>
                            <td className="p-2.5 text-right font-mono text-neutral-900 font-extrabold">
                              Rp {Math.round(detail.itemCost).toLocaleString('id-ID')}
                            </td>
                          </tr>
                        );
                      })}

                      {(!selectedBomProduct.recipe || selectedBomProduct.recipe.length === 0) && (
                        <tr>
                          <td colSpan={5} className="p-6 text-center text-gray-400 italic">
                            Belum ada formula BOM yang dikonfigurasi untuk produk ini.
                          </td>
                        </tr>
                      )}
                    </tbody>
                    <tfoot className="bg-neutral-50 border-t border-gray-200 font-extrabold">
                      <tr>
                        <td colSpan={4} className="p-2.5 text-right text-neutral-700 uppercase text-[10px]">Total HPP Per Porsi (Cup):</td>
                        <td className="p-2.5 text-right font-mono text-red-600 font-black text-xs">
                          Rp {Math.round(calculatedHpp).toLocaleString('id-ID')}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="pt-2 flex justify-between items-center border-t border-gray-100">
                <button
                  onClick={() => setSelectedBomProduct(null)}
                  className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  Tutup
                </button>

                <button
                  onClick={() => {
                    const prod = selectedBomProduct;
                    setSelectedBomProduct(null);
                    handleOpenEditProduct(prod);
                  }}
                  className="px-4 py-2 bg-black hover:bg-neutral-900 text-white rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Produk & Resep BOM</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default MenuManagementView;

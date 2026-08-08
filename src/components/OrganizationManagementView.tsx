import React, { useState, useMemo } from 'react';
import { 
  Building2, 
  Store, 
  Package, 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  Eye, 
  ToggleLeft, 
  ChevronLeft, 
  ChevronRight, 
  ArrowUpDown, 
  XCircle, 
  X, 
  MapPin, 
  Phone, 
  UserCheck, 
  DollarSign, 
  Layers,
  Building,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';
import { Brand, Branch, Warehouse, Order } from '../types';

export interface UnifiedOrgItem {
  id: string;
  name: string;
  type: 'brand' | 'branch' | 'warehouse';
  typeLabel: string;
  brandId?: string;
  brandName: string;
  location?: string;
  phone?: string;
  managerName: string;
  warehouseId?: string;
  warehouseName?: string;
  status: 'active' | 'inactive';
  description?: string;
  logo?: string;
  totalSales?: number;
  rawItem: Brand | Branch | Warehouse;
}

interface OrganizationManagementViewProps {
  brands: Brand[];
  branches: Branch[];
  warehouses: Warehouse[];
  orders: Order[];
  onAddBrand: () => void;
  onEditBrand: (b: Brand) => void;
  onDeleteBrand: (b: Brand) => void;
  onAddBranch: () => void;
  onEditBranch: (b: Branch) => void;
  onToggleBranchStatus: (b: Branch) => void;
  onDeleteBranch: (b: Branch) => void;
  onAddWarehouse: () => void;
  onDeleteWarehouse: (w: Warehouse) => void;
  onSelectBranchWorkspace?: (branchId: string) => void;
  onSelectBrandWorkspace?: (brandId: string) => void;
}

export const OrganizationManagementView: React.FC<OrganizationManagementViewProps> = ({
  brands,
  branches,
  warehouses,
  orders,
  onAddBrand,
  onEditBrand,
  onDeleteBrand,
  onAddBranch,
  onEditBranch,
  onToggleBranchStatus,
  onDeleteBranch,
  onAddWarehouse,
  onDeleteWarehouse,
  onSelectBranchWorkspace,
  onSelectBrandWorkspace
}) => {
  // Filters State
  const [typeFilter, setTypeFilter] = useState<'all' | 'brand' | 'branch' | 'warehouse'>('all');
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Sorting & Pagination State
  const [sortField, setSortField] = useState<'name' | 'type' | 'brandName' | 'managerName' | 'status'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Detail Modal State
  const [detailItem, setDetailItem] = useState<UnifiedOrgItem | null>(null);

  // Unified List Data Assembly
  const unifiedList = useMemo<UnifiedOrgItem[]>(() => {
    const brandItems: UnifiedOrgItem[] = brands.map(b => ({
      id: b.id,
      name: b.name,
      type: 'brand',
      typeLabel: 'Head Office',
      brandId: b.id,
      brandName: b.name,
      location: 'Kantor Pusat / HQ',
      phone: '-',
      managerName: 'Owner / HQ',
      status: b.status === 'inactive' ? 'inactive' : 'active',
      description: b.description,
      logo: b.logo,
      rawItem: b
    }));

    const branchItems: UnifiedOrgItem[] = branches.map(b => {
      const parentBrand = brands.find(br => br.id === b.brandId);
      const assignedWh = warehouses.find(w => w.id === b.warehouseId);
      const bOrders = orders.filter(o => o.branchId === b.id);
      const bRev = bOrders.reduce((acc, o) => acc + o.total, 0);

      return {
        id: b.id,
        name: b.name,
        type: 'branch',
        typeLabel: 'Cabang Ritel',
        brandId: b.brandId,
        brandName: parentBrand?.name || 'Brand Umum',
        location: b.location,
        phone: b.phone,
        managerName: b.managerName || 'Belum diatur',
        warehouseId: b.warehouseId,
        warehouseName: assignedWh?.name || 'Gudang Logistik',
        status: b.status === 'inactive' ? 'inactive' : 'active',
        totalSales: bRev,
        rawItem: b
      };
    });

    const warehouseItems: UnifiedOrgItem[] = warehouses.map(w => {
      const parentBrand = brands.find(br => br.id === w.brandId);
      return {
        id: w.id,
        name: w.name,
        type: 'warehouse',
        typeLabel: 'Gudang Logistik',
        brandId: w.brandId,
        brandName: parentBrand?.name || 'Global Logistics',
        location: w.location,
        phone: '-',
        managerName: w.supervisorName || 'M. Ihsan',
        status: 'active',
        rawItem: w
      };
    });

    return [...brandItems, ...branchItems, ...warehouseItems];
  }, [brands, branches, warehouses, orders]);

  // Summary Metrics
  const metrics = useMemo(() => {
    const totalLocations = unifiedList.length;
    const activeBranches = unifiedList.filter(i => i.type === 'branch' && i.status === 'active').length;
    const totalWarehouses = unifiedList.filter(i => i.type === 'warehouse').length;
    const inactiveLocations = unifiedList.filter(i => i.status === 'inactive').length;
    return { totalLocations, activeBranches, totalWarehouses, inactiveLocations };
  }, [unifiedList]);

  // Filtering & Sorting
  const filteredAndSorted = useMemo(() => {
    let list = unifiedList.filter(item => {
      // Type Filter
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      // Brand Filter
      if (brandFilter !== 'all' && item.brandId !== brandFilter) return false;
      // Status Filter
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = item.name.toLowerCase().includes(q);
        const matchBrand = item.brandName.toLowerCase().includes(q);
        const matchManager = item.managerName.toLowerCase().includes(q);
        const matchLoc = (item.location || '').toLowerCase().includes(q);
        const matchId = item.id.toLowerCase().includes(q);
        if (!matchName && !matchBrand && !matchManager && !matchLoc && !matchId) return false;
      }
      return true;
    });

    // Sort
    list.sort((a, b) => {
      let valA = (a[sortField] || '').toString().toLowerCase();
      let valB = (b[sortField] || '').toString().toLowerCase();

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return list;
  }, [unifiedList, typeFilter, brandFilter, statusFilter, searchQuery, sortField, sortOrder]);

  // Pagination Logic
  const totalItems = filteredAndSorted.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const validCurrentPage = Math.min(currentPage, totalPages);
  
  const paginatedItems = useMemo(() => {
    const start = (validCurrentPage - 1) * pageSize;
    return filteredAndSorted.slice(start, start + pageSize);
  }, [filteredAndSorted, validCurrentPage, pageSize]);

  const handleSort = (field: 'name' | 'type' | 'brandName' | 'managerName' | 'status') => {
    if (sortField === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  return (
    <div className="space-y-6 font-sans">
      
      {/* 1. TOP SUMMARY CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        
        {/* Total Locations */}
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Total Lokasi</span>
            <div className="text-xl sm:text-2xl font-black text-black mt-0.5">{metrics.totalLocations}</div>
            <span className="text-[10px] text-gray-400 font-medium">Head Office, Branch & Gudang</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <Building className="w-5 h-5" />
          </div>
        </div>

        {/* Active Branches */}
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Cabang Aktif</span>
            <div className="text-xl sm:text-2xl font-black text-emerald-600 mt-0.5">{metrics.activeBranches}</div>
            <span className="text-[10px] text-gray-400 font-medium">Outlet ritel beroperasi</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </div>
        </div>

        {/* Warehouses */}
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Gudang Logistik</span>
            <div className="text-xl sm:text-2xl font-black text-amber-600 mt-0.5">{metrics.totalWarehouses}</div>
            <span className="text-[10px] text-gray-400 font-medium">Pusat pasokan & stok</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
        </div>

        {/* Inactive Locations */}
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Non-Aktif / Arsip</span>
            <div className="text-xl sm:text-2xl font-black text-neutral-500 mt-0.5">{metrics.inactiveLocations}</div>
            <span className="text-[10px] text-gray-400 font-medium">Entitas diarsipkan</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-neutral-100 text-neutral-500 flex items-center justify-center shrink-0">
            <XCircle className="w-5 h-5" />
          </div>
        </div>

      </div>

      {/* 2. MAIN UNIFIED TABLE CARD */}
      <div className="bg-white rounded-[24px] border border-gray-100 shadow-xs overflow-hidden">
        
        {/* FILTER & SEARCH HEADER BAR */}
        <div className="p-4 sm:p-5 border-b border-gray-100 space-y-3 sm:space-y-4">
          <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-3">
            
            {/* Search Input */}
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input 
                type="text" 
                value={searchQuery}
                onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                placeholder="Cari nama lokasi, manager, alamat..." 
                className="w-full pl-10 pr-4 py-2 bg-neutral-50 border border-gray-200 rounded-xl text-xs font-medium focus:outline-none focus:border-black transition"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black text-xs font-bold p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={onAddBrand}
                className="px-3 py-2 bg-neutral-900 hover:bg-black text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Brand</span>
              </button>
              <button
                onClick={onAddBranch}
                className="px-3 py-2 bg-black hover:bg-neutral-900 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Cabang</span>
              </button>
              <button
                onClick={onAddWarehouse}
                className="px-3 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-bold rounded-xl text-xs flex items-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5 text-neutral-600" />
                <span>+ Gudang</span>
              </button>
            </div>

          </div>

          {/* FILTER DROPDOWNS BAR */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-gray-50 text-xs">
            
            {/* Type Filter */}
            <div className="flex items-center gap-1.5 bg-neutral-50 p-1 rounded-xl border border-gray-200/60">
              <span className="text-[10px] font-bold text-gray-400 uppercase px-2">Tipe:</span>
              <button
                onClick={() => { setTypeFilter('all'); setCurrentPage(1); }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${typeFilter === 'all' ? 'bg-black text-white' : 'text-gray-600 hover:text-black'}`}
              >
                Semua
              </button>
              <button
                onClick={() => { setTypeFilter('brand'); setCurrentPage(1); }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${typeFilter === 'brand' ? 'bg-black text-white' : 'text-gray-600 hover:text-black'}`}
              >
                Head Office
              </button>
              <button
                onClick={() => { setTypeFilter('branch'); setCurrentPage(1); }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${typeFilter === 'branch' ? 'bg-black text-white' : 'text-gray-600 hover:text-black'}`}
              >
                Cabang
              </button>
              <button
                onClick={() => { setTypeFilter('warehouse'); setCurrentPage(1); }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${typeFilter === 'warehouse' ? 'bg-black text-white' : 'text-gray-600 hover:text-black'}`}
              >
                Gudang
              </button>
            </div>

            {/* Brand Select Filter */}
            <select
              value={brandFilter}
              onChange={e => { setBrandFilter(e.target.value); setCurrentPage(1); }}
              className="px-3 py-1.5 bg-neutral-50 border border-gray-200/60 rounded-xl text-xs font-semibold text-gray-700 focus:outline-none focus:border-black cursor-pointer"
            >
              <option value="all">Semua Merek (Brand)</option>
              {brands.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>

            {/* Status Select Filter */}
            <select
              value={statusFilter}
              onChange={e => { setStatusFilter(e.target.value as any); setCurrentPage(1); }}
              className="px-3 py-1.5 bg-neutral-50 border border-gray-200/60 rounded-xl text-xs font-semibold text-gray-700 focus:outline-none focus:border-black cursor-pointer"
            >
              <option value="all">Semua Status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Non-Aktif / Arsip</option>
            </select>

            {/* Reset Filters */}
            {(typeFilter !== 'all' || brandFilter !== 'all' || statusFilter !== 'all' || searchQuery) && (
              <button
                onClick={() => {
                  setTypeFilter('all');
                  setBrandFilter('all');
                  setStatusFilter('all');
                  setSearchQuery('');
                  setCurrentPage(1);
                }}
                className="text-[11px] text-red-600 hover:text-red-700 font-bold px-2 py-1 transition"
              >
                Reset Filter
              </button>
            )}

          </div>
        </div>

        {/* 3. TABLE BODY */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            
            {/* Table Header */}
            <thead className="bg-neutral-50/80 text-gray-400 font-bold uppercase text-[10px] border-b border-gray-100 tracking-wider">
              <tr>
                <th 
                  onClick={() => handleSort('name')}
                  className="py-3 px-4 cursor-pointer hover:text-black transition select-none"
                >
                  <div className="flex items-center gap-1">
                    <span>Nama Entitas / Lokasi</span>
                    <ArrowUpDown className="w-3 h-3 opacity-60" />
                  </div>
                </th>
                <th 
                  onClick={() => handleSort('type')}
                  className="py-3 px-4 cursor-pointer hover:text-black transition select-none"
                >
                  <div className="flex items-center gap-1">
                    <span>Tipe</span>
                    <ArrowUpDown className="w-3 h-3 opacity-60" />
                  </div>
                </th>
                <th 
                  onClick={() => handleSort('brandName')}
                  className="py-3 px-4 cursor-pointer hover:text-black transition select-none"
                >
                  <div className="flex items-center gap-1">
                    <span>Brand Induk</span>
                    <ArrowUpDown className="w-3 h-3 opacity-60" />
                  </div>
                </th>
                <th 
                  onClick={() => handleSort('managerName')}
                  className="py-3 px-4 cursor-pointer hover:text-black transition select-none"
                >
                  <div className="flex items-center gap-1">
                    <span>Manager / Penanggung Jawab</span>
                    <ArrowUpDown className="w-3 h-3 opacity-60" />
                  </div>
                </th>
                <th 
                  onClick={() => handleSort('status')}
                  className="py-3 px-4 cursor-pointer hover:text-black transition select-none"
                >
                  <div className="flex items-center gap-1">
                    <span>Status</span>
                    <ArrowUpDown className="w-3 h-3 opacity-60" />
                  </div>
                </th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>

            {/* Table Rows */}
            <tbody className="divide-y divide-gray-100 font-medium">
              {paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400">
                    <Building2 className="w-8 h-8 mx-auto mb-2 opacity-30 text-gray-400" />
                    <p className="font-semibold text-xs">Tidak ada lokasi atau entitas organisasi yang sesuai filter.</p>
                  </td>
                </tr>
              ) : (
                paginatedItems.map(item => (
                  <tr 
                    key={`${item.type}-${item.id}`} 
                    className="hover:bg-neutral-50/60 transition group"
                  >
                    
                    {/* Name */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border overflow-hidden font-bold text-xs uppercase ${
                          item.type === 'brand' 
                            ? 'bg-purple-50 text-purple-700 border-purple-100' 
                            : item.type === 'branch' 
                            ? 'bg-blue-50 text-blue-700 border-blue-100' 
                            : 'bg-amber-50 text-amber-700 border-amber-100'
                        }`}>
                          {item.logo ? (
                            <img src={item.logo} alt={item.name} className="w-full h-full object-cover" />
                          ) : item.type === 'brand' ? (
                            <Building className="w-4 h-4" />
                          ) : item.type === 'branch' ? (
                            <Store className="w-4 h-4" />
                          ) : (
                            <Package className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <span className="font-bold text-black text-xs block truncate group-hover:text-blue-600 transition">
                            {item.name}
                          </span>
                          <span className="text-[10px] text-gray-400 font-mono block">
                            ID: {item.id}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Type Badge */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold border uppercase tracking-wider ${
                        item.type === 'brand'
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : item.type === 'branch'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>
                        {item.type === 'brand' && <Building className="w-3 h-3" />}
                        {item.type === 'branch' && <Store className="w-3 h-3" />}
                        {item.type === 'warehouse' && <Package className="w-3 h-3" />}
                        <span>{item.typeLabel}</span>
                      </span>
                    </td>

                    {/* Brand Name */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-semibold text-neutral-800 bg-neutral-100/70 px-2 py-0.5 rounded-lg border border-neutral-200/50 text-[11px]">
                        {item.brandName}
                      </span>
                    </td>

                    {/* Manager Name */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-neutral-700 font-medium">
                      {item.managerName}
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        item.status === 'inactive'
                          ? 'bg-neutral-100 text-neutral-500 border-neutral-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${item.status === 'inactive' ? 'bg-neutral-400' : 'bg-emerald-500'}`} />
                        <span>{item.status === 'inactive' ? 'Archived' : 'Active'}</span>
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        
                        {/* Open Workspace Button if Branch or Brand */}
                        {item.type === 'brand' && onSelectBrandWorkspace && (
                          <button
                            onClick={() => onSelectBrandWorkspace(item.id)}
                            className="p-1.5 hover:bg-neutral-100 text-neutral-600 hover:text-black rounded-lg transition"
                            title="Buka Workspace Brand"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {item.type === 'branch' && onSelectBranchWorkspace && (
                          <button
                            onClick={() => onSelectBranchWorkspace(item.id)}
                            className="p-1.5 hover:bg-neutral-100 text-neutral-600 hover:text-black rounded-lg transition"
                            title="Pilih Cabang Aktif"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* View Detail Button */}
                        <button
                          onClick={() => setDetailItem(item)}
                          className="p-1.5 hover:bg-neutral-100 text-neutral-600 hover:text-blue-600 rounded-lg transition"
                          title="Lihat Detail Lengkap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        {/* Toggle Status (Branch only) */}
                        {item.type === 'branch' && (
                          <button
                            onClick={() => onToggleBranchStatus(item.rawItem as Branch)}
                            className="p-1.5 hover:bg-neutral-100 text-neutral-500 hover:text-amber-600 rounded-lg transition"
                            title={item.status === 'inactive' ? 'Aktifkan Cabang' : 'Arsipkan Cabang'}
                          >
                            <ToggleLeft className={`w-4 h-4 ${item.status !== 'inactive' ? 'text-emerald-600 rotate-180' : 'text-neutral-400'}`} />
                          </button>
                        )}

                        {/* Edit Button */}
                        <button
                          onClick={() => {
                            if (item.type === 'brand') onEditBrand(item.rawItem as Brand);
                            else if (item.type === 'branch') onEditBranch(item.rawItem as Branch);
                            else if (item.type === 'warehouse') {
                              // Warehouses use confirmation modal or detail view
                              setDetailItem(item);
                            }
                          }}
                          className="p-1.5 hover:bg-neutral-100 text-neutral-600 hover:text-blue-600 rounded-lg transition"
                          title="Edit Informasi"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete Button */}
                        <button
                          onClick={() => {
                            if (item.type === 'brand') onDeleteBrand(item.rawItem as Brand);
                            else if (item.type === 'branch') onDeleteBranch(item.rawItem as Branch);
                            else if (item.type === 'warehouse') onDeleteWarehouse(item.rawItem as Warehouse);
                          }}
                          className="p-1.5 hover:bg-red-50 text-neutral-400 hover:text-red-600 rounded-lg transition"
                          title="Hapus Entitas"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* 4. FOOTER PAGINATION */}
        <div className="p-4 border-t border-gray-100 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-gray-500 font-medium">
          
          {/* Rows count & size selector */}
          <div className="flex items-center gap-3">
            <span>
              Menampilkan {totalItems === 0 ? 0 : (validCurrentPage - 1) * pageSize + 1} - {Math.min(validCurrentPage * pageSize, totalItems)} dari {totalItems} lokasi
            </span>
            <select
              value={pageSize}
              onChange={e => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-neutral-50 border border-gray-200 rounded-lg px-2 py-1 text-xs font-semibold focus:outline-none focus:border-black cursor-pointer"
            >
              <option value={10}>10 per halaman</option>
              <option value={25}>25 per halaman</option>
              <option value={50}>50 per halaman</option>
            </select>
          </div>

          {/* Pagination Navigation Controls */}
          <div className="flex items-center gap-1.5">
            <button
              disabled={validCurrentPage <= 1}
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              className="p-1.5 border border-gray-200 rounded-lg hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 py-1 font-bold text-black text-xs">
              Halaman {validCurrentPage} dari {totalPages}
            </span>
            <button
              disabled={validCurrentPage >= totalPages}
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              className="p-1.5 border border-gray-200 rounded-lg hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

        </div>

      </div>

      {/* 5. LOCATION DETAIL POPUP MODAL */}
      {detailItem && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] w-full max-w-lg p-6 space-y-5 shadow-2xl animate-in fade-in duration-150">
            
            {/* Modal Header */}
            <div className="flex justify-between items-start pb-3 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border uppercase font-bold text-sm ${
                  detailItem.type === 'brand' 
                    ? 'bg-purple-50 text-purple-700 border-purple-100' 
                    : detailItem.type === 'branch' 
                    ? 'bg-blue-50 text-blue-700 border-blue-100' 
                    : 'bg-amber-50 text-amber-700 border-amber-100'
                }`}>
                  {detailItem.logo ? (
                    <img src={detailItem.logo} alt={detailItem.name} className="w-full h-full object-cover rounded-xl" />
                  ) : detailItem.type === 'brand' ? (
                    <Building className="w-5 h-5" />
                  ) : detailItem.type === 'branch' ? (
                    <Store className="w-5 h-5" />
                  ) : (
                    <Package className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="text-base font-bold text-black">{detailItem.name}</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600 border border-neutral-200">
                      {detailItem.typeLabel}
                    </span>
                    <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                      detailItem.status === 'inactive' ? 'bg-neutral-100 text-neutral-500 border-neutral-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}>
                      {detailItem.status === 'inactive' ? 'Archived' : 'Active'}
                    </span>
                  </div>
                </div>
              </div>

              <button 
                onClick={() => setDetailItem(null)}
                className="p-1 hover:bg-neutral-100 text-gray-400 hover:text-black rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Detailed Key-Value Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              
              <div className="bg-neutral-50 p-3 rounded-xl border border-gray-100 space-y-1">
                <span className="text-[10px] font-bold text-gray-400 uppercase block">ID System</span>
                <span className="font-mono font-bold text-neutral-800">{detailItem.id}</span>
              </div>

              <div className="bg-neutral-50 p-3 rounded-xl border border-gray-100 space-y-1">
                <span className="text-[10px] font-bold text-gray-400 uppercase block">Brand Induk</span>
                <span className="font-semibold text-neutral-800">{detailItem.brandName}</span>
              </div>

              <div className="bg-neutral-50 p-3 rounded-xl border border-gray-100 space-y-1">
                <div className="flex items-center gap-1 text-gray-400">
                  <UserCheck className="w-3 h-3" />
                  <span className="text-[10px] font-bold uppercase">Penanggung Jawab</span>
                </div>
                <span className="font-bold text-neutral-900">{detailItem.managerName}</span>
              </div>

              <div className="bg-neutral-50 p-3 rounded-xl border border-gray-100 space-y-1">
                <div className="flex items-center gap-1 text-gray-400">
                  <Phone className="w-3 h-3" />
                  <span className="text-[10px] font-bold uppercase">Telepon Kontak</span>
                </div>
                <span className="font-semibold text-neutral-800">{detailItem.phone || '-'}</span>
              </div>

              <div className="bg-neutral-50 p-3 rounded-xl border border-gray-100 space-y-1 sm:col-span-2">
                <div className="flex items-center gap-1 text-gray-400">
                  <MapPin className="w-3 h-3" />
                  <span className="text-[10px] font-bold uppercase">Lokasi / Alamat</span>
                </div>
                <span className="font-medium text-neutral-800">{detailItem.location || '-'}</span>
              </div>

              {detailItem.type === 'branch' && (
                <>
                  <div className="bg-neutral-50 p-3 rounded-xl border border-gray-100 space-y-1">
                    <div className="flex items-center gap-1 text-gray-400">
                      <Package className="w-3 h-3" />
                      <span className="text-[10px] font-bold uppercase">Gudang Penyuplai</span>
                    </div>
                    <span className="font-semibold text-neutral-800">{detailItem.warehouseName || 'Gudang Utama'}</span>
                  </div>

                  <div className="bg-emerald-50/60 p-3 rounded-xl border border-emerald-100 space-y-1">
                    <div className="flex items-center gap-1 text-emerald-700">
                      <DollarSign className="w-3 h-3" />
                      <span className="text-[10px] font-bold uppercase">Total Omset Transaksi</span>
                    </div>
                    <span className="font-black text-emerald-800 text-sm">
                      Rp {(detailItem.totalSales || 0).toLocaleString('id-ID')}
                    </span>
                  </div>
                </>
              )}

              {detailItem.type === 'brand' && detailItem.description && (
                <div className="bg-neutral-50 p-3 rounded-xl border border-gray-100 space-y-1 sm:col-span-2">
                  <span className="text-[10px] font-bold text-gray-400 uppercase block">Deskripsi Brand</span>
                  <p className="text-neutral-700 leading-relaxed">{detailItem.description}</p>
                </div>
              )}

            </div>

            {/* Modal Footer Actions */}
            <div className="flex justify-between items-center pt-3 border-t border-gray-100">
              <button
                onClick={() => {
                  const item = detailItem;
                  setDetailItem(null);
                  if (item.type === 'brand') onEditBrand(item.rawItem as Brand);
                  else if (item.type === 'branch') onEditBranch(item.rawItem as Branch);
                }}
                className="px-4 py-2 bg-black hover:bg-neutral-900 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Edit Informasi</span>
              </button>

              <button
                onClick={() => setDetailItem(null)}
                className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-bold rounded-xl text-xs transition"
              >
                Tutup
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

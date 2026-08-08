import { Branch, Warehouse } from '../types';

export type LocationType = 'branch' | 'warehouse';

export interface LocationInfo {
  id: string;
  name: string;
  type: LocationType;
  typeLabel: string; // 'Cabang Ritel' | 'Gudang Logistik'
  icon: string; // '🏪' | '📦'
  brandId: string;
  address?: string;
  contactPerson?: string;
  raw: Branch | Warehouse;
}

/**
 * Identify whether a location ID belongs to a Branch or a Warehouse
 */
export function getLocationType(
  locationId: string,
  branches: Branch[] = [],
  warehouses: Warehouse[] = []
): LocationType | 'unknown' {
  if (!locationId) return 'unknown';
  if (branches.some(b => b.id === locationId)) return 'branch';
  if (warehouses.some(w => w.id === locationId)) return 'warehouse';
  
  // Fallback heuristic based on ID prefix or name if needed
  if (locationId.startsWith('branch-')) return 'branch';
  if (locationId.startsWith('wh-') || locationId.startsWith('warehouse-')) return 'warehouse';
  
  return 'unknown';
}

/**
 * Get detailed metadata about a location by ID
 */
export function getLocationInfo(
  locationId: string,
  branches: Branch[] = [],
  warehouses: Warehouse[] = []
): LocationInfo | null {
  const branch = branches.find(b => b.id === locationId);
  if (branch) {
    return {
      id: branch.id,
      name: branch.name,
      type: 'branch',
      typeLabel: 'Cabang Ritel',
      icon: '🏪',
      brandId: branch.brandId,
      address: branch.location,
      contactPerson: branch.managerName,
      raw: branch
    };
  }

  const warehouse = warehouses.find(w => w.id === locationId);
  if (warehouse) {
    return {
      id: warehouse.id,
      name: warehouse.name,
      type: 'warehouse',
      typeLabel: 'Gudang Logistik',
      icon: '📦',
      brandId: warehouse.brandId,
      address: warehouse.location,
      contactPerson: warehouse.supervisorName,
      raw: warehouse
    };
  }

  return null;
}

/**
 * Formats a location name with its explicit entity icon and badge label
 */
export function formatLocationName(
  locationId: string,
  branches: Branch[] = [],
  warehouses: Warehouse[] = [],
  fallbackName?: string
): string {
  const info = getLocationInfo(locationId, branches, warehouses);
  if (info) {
    return `${info.icon} ${info.name}`;
  }
  if (fallbackName) {
    if (fallbackName.toLowerCase().includes('gudang') || fallbackName.toLowerCase().includes('warehouse')) {
      return `📦 ${fallbackName}`;
    }
    return `🏪 ${fallbackName}`;
  }
  return locationId || 'Lokasi Tidak Diketahui';
}

/**
 * Returns branches and warehouses formatted for dropdowns with grouped sections (Cabang Ritel vs Gudang Logistik)
 */
export function getGroupedLocationOptions(
  branches: Branch[] = [],
  warehouses: Warehouse[] = [],
  options?: {
    brandId?: string;
    excludeId?: string;
    filterType?: 'all' | 'branches_only' | 'warehouses_only';
    activeOnly?: boolean;
  }
) {
  const brandId = options?.brandId;
  const excludeId = options?.excludeId;
  const filterType = options?.filterType || 'all';
  const activeOnly = options?.activeOnly !== false; // default true

  let filteredBranches = branches.filter(b => {
    if (activeOnly && b.status === 'inactive') return false;
    if (brandId && brandId !== 'all' && b.brandId !== brandId) return false;
    if (excludeId && b.id === excludeId) return false;
    return true;
  });

  let filteredWarehouses = warehouses.filter(w => {
    if (brandId && brandId !== 'all' && w.brandId !== brandId) return false;
    if (excludeId && w.id === excludeId) return false;
    return true;
  });

  if (filterType === 'branches_only') {
    filteredWarehouses = [];
  } else if (filterType === 'warehouses_only') {
    filteredBranches = [];
  }

  return {
    branches: filteredBranches.map(b => ({
      id: b.id,
      name: b.name,
      label: `🏪 ${b.name}`,
      type: 'branch' as const,
      typeLabel: 'Cabang Ritel',
      brandId: b.brandId,
      raw: b
    })),
    warehouses: filteredWarehouses.map(w => ({
      id: w.id,
      name: w.name,
      label: `📦 ${w.name}`,
      type: 'warehouse' as const,
      typeLabel: 'Gudang Logistik',
      brandId: w.brandId,
      raw: w
    }))
  };
}

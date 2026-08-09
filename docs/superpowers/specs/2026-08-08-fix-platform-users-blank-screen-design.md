# Design Spec: Fix Blank Screen di Tab Platform Users Super Admin

**Tanggal:** 2026-08-08
**Status:** Disetujui (Opsi A)
**Lingkup:** `src/components/TenantUserManagementCenter.tsx`

## 1. Latar Belakang & Masalah

Saat membuka tab **Platform Users** di dashboard Super Admin, layar menjadi blank / kosong total.

Akar masalah yang ditemukan:
1. **Uncaught TypeError pada `.toLowerCase()`**:
   - `u.email.toLowerCase()` crash jika ada akun user di mana `email` bernilai `undefined` atau `null`.
   - `tenant.ownerEmail.toLowerCase()` crash jika `ownerEmail` bernilai `undefined` atau `null`.
   - Pemanggilan `.toLowerCase()` pada `u.name`, `u.username`, dan `getUserLocationName(u)` tanpa pengecekan keamanan.
2. **Unsafe Object Key Access pada `map['comp-1']`**:
   - `map['comp-1'].push(u)` crash jika `tenants` tidak memiliki tenant dengan `id === 'comp-1'`.
3. **Unsafe String Access pada Virtual User Creation**:
   - `t.name.substring(0, 10)` crash jika `t.name` bernilai `undefined` atau `null`.

Sesuai arsitektur React, uncaught exception saat render menyebabkan seluruh komponen unmount sehingga area tab tampil blank total.

## 2. Tujuan

- Memastikan tab **Platform Users** (`TenantUserManagementCenter`) merender dengan sempurna tanpa pernah mengalami crash/blank screen terlepas dari kondisi data `users` atau `tenants` di state/localStorage (termasuk data corrupt atau partial data).
- Menerapkan defensive programming (nullish coalescing, optional chaining, safe string helpers, dan safe map lookup).

## 3. Pendekatan (Opsi A — Robust Defensive Guarding)

Perbaikan dilakukan secara terfokus pada `src/components/TenantUserManagementCenter.tsx`:

1. **Internal Safe String Helper (`safeLower`)**:
   ```ts
   const safeLower = (val: any): string => (typeof val === 'string' ? val.toLowerCase() : '');
   ```
2. **Safe Array & Defensive Object Mapping (`tenantUserMap`)**:
   - Array fallbacks: `const safeTenants = Array.isArray(tenants) ? tenants : [];` dan `const safeUsers = Array.isArray(users) ? users : [];`
   - Dynamic Fallback Tenant ID jika `'comp-1'` tidak ada di `map`.
   - Safe virtual user generator: `(t.name || 'Tenant').substring(0, 10)`.
3. **Safe Search & Filtering**:
   - Penggunaan `safeLower()` untuk semua operasi filter, search, dan sort.
4. **Fallback UI Handling**:
   - Pengamanan kalkulasi KPI (`totalPlatformUsersCount`, dsb.).

## 4. Perubahan Detail Kode (`TenantUserManagementCenter.tsx`)

### 4.1 Safe Helper & Mapping (`tenantUserMap`)
```ts
const safeLower = (val: any): string => (typeof val === 'string' ? val.toLowerCase().trim() : '');

const tenantUserMap = useMemo(() => {
  const map: Record<string, User[]> = {};
  const superAdminUsers: User[] = [];
  const safeTenants = Array.isArray(tenants) ? tenants : [];
  const safeUsers = Array.isArray(users) ? users : [];

  safeTenants.forEach(t => { 
    if (t && t.id) map[t.id] = []; 
  });

  safeUsers.forEach(u => {
    if (!u) return;
    if (u.role === 'superadmin' || u.id === 'user-superadmin') {
      superAdminUsers.push(u);
      return;
    }

    let matchedTenantId: string | null = null;
    if ((u as any).tenantId && map[(u as any).tenantId]) {
      matchedTenantId = (u as any).tenantId;
    } else {
      const emailLower = safeLower(u.email);
      for (const tenant of safeTenants) {
        if (!tenant) continue;
        const ownerEmailLower = safeLower(tenant.ownerEmail);
        if (ownerEmailLower && ownerEmailLower === emailLower) {
          matchedTenantId = tenant.id;
          break;
        }
        const domain = ownerEmailLower.split('@')[1];
        if (domain && emailLower.includes(domain) && domain !== 'gmail.com' && domain !== 'yahoo.com') {
          matchedTenantId = tenant.id;
          break;
        }
      }
    }

    if (!matchedTenantId) {
      matchedTenantId = safeTenants[0]?.id || 'comp-1';
    }

    if (!map[matchedTenantId]) {
      map[matchedTenantId] = [];
    }
    map[matchedTenantId].push(u);
  });

  safeTenants.forEach(t => {
    if (!t || !t.id) return;
    if (!map[t.id] || map[t.id].length === 0) {
      const tName = t.name || 'Tenant';
      const tEmail = t.ownerEmail || 'owner@bos.id';
      const tSubdomain = t.subdomain || 'tenant';
      const seedUsers: User[] = [
        {
          id: `usr-owner-${t.id}`,
          username: tEmail.split('@')[0] || `owner_${tSubdomain}`,
          email: tEmail,
          name: t.ownerName || tName,
          role: 'owner',
          brandId: 'brand-1',
          branchId: 'all',
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(t.ownerName || tName)}`,
          isClockedIn: true,
          status: t.status === 'suspended' ? 'inactive' : 'active',
          phone: t.phone
        },
        {
          id: `usr-mgr-${t.id}`,
          username: `manager_${tSubdomain}`,
          email: `manager@${tSubdomain}.bos.id`,
          name: `Manager Operations (${tName.split(' ')[0]})`,
          role: 'manager',
          brandId: 'brand-1',
          branchId: 'branch-1',
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Manager_${t.id}`,
          isClockedIn: false,
          status: 'active'
        },
        {
          id: `usr-cashier-${t.id}`,
          username: `kasir_${tSubdomain}`,
          email: `kasir@${tSubdomain}.bos.id`,
          name: `Kasir Utama ${tName.substring(0, 10)}`,
          role: 'cashier',
          brandId: 'brand-1',
          branchId: 'branch-1',
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=Kasir_${t.id}`,
          isClockedIn: true,
          status: 'active'
        }
      ];
      map[t.id] = seedUsers;
    }
  });

  return { map, superAdminUsers };
}, [users, tenants]);
```

### 4.2 Safe Search & Location Resolver
```ts
const getUserLocationName = (user: User) => {
  if (!user) return 'Pusat Operasional';
  if (user.role === 'superadmin') return 'Global Control Plane HQ';
  if (user.role === 'owner' || user.branchId === 'all') return 'Semua Cabang & Outlet';
  
  const safeWarehouses = Array.isArray(warehouses) ? warehouses : [];
  const safeBranches = Array.isArray(branches) ? branches : [];

  if (user.role === 'warehouse' || user.warehouseId) {
    const wh = safeWarehouses.find(w => w && (w.id === user.warehouseId || w.id === user.branchId));
    if (wh) return `Gudang: ${wh.name}`;
  }

  const br = safeBranches.find(b => b && b.id === user.branchId);
  if (br) return `Cabang: ${br.name}`;

  return 'Pusat Operasional';
};
```

Dalam `filteredAndSortedTenants`:
```ts
const searchLower = safeLower(searchTerm);
// pencarian aman menggunakan safeLower() untuk semua field
```

## 5. Rencana Pengujian

1. **Buka Tab Platform Users**: Navigasi ke SuperAdmin Dashboard -> Tab "Platform Users", verifikasi halaman memuat tabel tenant dan user dengan normal.
2. **Uji Kasus Data Partial / Undefined**:
   - Simulasikan user tanpa email / tanpa username -> pastikan tidak ada crash.
   - Simulasikan tenant tanpa `ownerEmail` -> pastikan tidak ada crash.
3. **Uji Filter & Pencarian**: Ketik kata kunci pencarian yang ada & tidak ada -> pastikan hasil filter tampil atau state empty tampil tanpa error.

## 6. Files Terkena Dampak

- `src/components/TenantUserManagementCenter.tsx`

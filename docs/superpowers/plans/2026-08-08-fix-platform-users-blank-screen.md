# Fix Platform Users Blank Screen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mencegah terjadinya blank screen / crash saat membuka tab Platform Users SuperAdmin (`TenantUserManagementCenter.tsx`) dengan menambahkan defensive nullish guarding, safe string helper, safe tenant user mapping, dan fallbacks.

**Architecture:** Menerapkan helper `safeLower` dan optional chaining/fallbacks pada seluruh string operations, safe array checking untuk state inputs (`tenants`, `users`, `warehouses`, `branches`), serta pengamanan dynamic key lookup pada `tenantUserMap`.

**Tech Stack:** React 19, TypeScript, Vite, lucide-react.

## Global Constraints

- Mencegah TypeError pada operasi `.toLowerCase()`, `.substring()`, `.includes()`, dan `.split()` saat data `email`, `ownerEmail`, `name`, `username`, atau properti string lain bernilai `undefined`/`null`.
- Memastikan `map[matchedTenantId]` selalu terdefinisi dan tidak crash jika ID tenant tidak ada di map.
- Tidak mengubah fungsionalitas UI, fitur pencarian, filter, atau struktur tampilan yang sudah ada.

---

## File Structure

| File | Tanggung Jawab | Aksi |
|---|---|---|
| `src/components/TenantUserManagementCenter.tsx` | Komponen utama direktori pengguna platform & tenant management | Modify |

---

### Task 1: Refactor `getUserLocationName` & `tenantUserMap` dengan Defensive Guarding

**Files:**
- Modify: `src/components/TenantUserManagementCenter.tsx:110-225`

**Interfaces:**
- Consumes: `users`, `tenants`, `warehouses`, `branches` dari `useStateContext()`
- Produces: `tenantUserMap` safe memoized object `{ map: Record<string, User[]>, superAdminUsers: User[] }` dan `getUserLocationName(user: User): string`

- [ ] **Step 1: Tambahkan `safeLower` helper di dalam komponen**

Di dalam komponen `TenantUserManagementCenter`, sebelum `getUserLocationName`:

```ts
  const safeLower = (val: any): string => (typeof val === 'string' ? val.toLowerCase().trim() : '');
```

- [ ] **Step 2: Update `getUserLocationName` dengan safe array lookup**

Replace `getUserLocationName` (lines 115-128) dengan:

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

- [ ] **Step 3: Update `tenantUserMap` `useMemo` dengan safe string and map operations**

Replace `tenantUserMap` (lines 131-224) dengan implementation dari spec:

```ts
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

      if (!matchedTenantId && u.brandId === 'brand-1') {
        matchedTenantId = safeTenants.find(t => t.id === 'comp-1')?.id || safeTenants[0]?.id;
      }

      if (!matchedTenantId) {
        matchedTenantId = safeTenants[0]?.id || 'comp-1';
      }

      if (!map[matchedTenantId]) {
        map[matchedTenantId] = [];
      }
      map[matchedTenantId].push(u);
    });

    // Ensure tenants without users in state get virtual accounts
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

- [ ] **Step 4: Verify TypeScript compile**

Run: `npm run lint` (or `npx tsc --noEmit`)
Expected: PASS (tidak ada syntax / type errors di `tenantUserMap`).

---

### Task 2: Refactor Filtering, Sorting, KPI, dan Display Render dengan Safe String Helpers

**Files:**
- Modify: `src/components/TenantUserManagementCenter.tsx:240-345, 920-1035, 1120-1200`

**Interfaces:**
- Consumes: `searchTerm`, `tenants`, `tenantUserMap`, `getUserLocationName`
- Produces: `filteredAndSortedTenants` memoized list tanpa throw error saat search / filter

- [ ] **Step 1: Refactor `filteredAndSortedTenants` dengan `safeLower`**

Replace `filteredAndSortedTenants` (lines 240-309) dengan:

```ts
  const filteredAndSortedTenants = useMemo(() => {
    const searchLower = safeLower(searchTerm);
    const safeTenants = Array.isArray(tenants) ? tenants : [];

    const filtered = safeTenants.filter(t => {
      if (!t) return false;

      // 1. Status Filter
      if (tenantStatusFilter !== 'all' && t.status !== tenantStatusFilter) {
        return false;
      }

      // 2. Plan Filter
      if (planFilter !== 'all' && t.planId !== planFilter) {
        return false;
      }

      // 3. Billing Status Filter
      if (billingStatusFilter !== 'all') {
        const billing = getTenantBillingStatus(t.id);
        if (billing.key !== billingStatusFilter) return false;
      }

      const tenantUsers = tenantUserMap.map[t.id] || [];

      // 4. User Count Filter
      if (userCountFilter !== 'all') {
        const uCount = tenantUsers.length;
        if (userCountFilter === '1-5' && (uCount < 1 || uCount > 5)) return false;
        if (userCountFilter === '6-20' && (uCount < 6 || uCount > 20)) return false;
        if (userCountFilter === '20+' && uCount <= 20) return false;
      }

      // 5. Search Filter
      if (searchLower) {
        const matchName = safeLower(t.name).includes(searchLower);
        const matchOwnerName = safeLower(t.ownerName).includes(searchLower);
        const matchOwnerEmail = safeLower(t.ownerEmail).includes(searchLower);
        const matchSubdomain = safeLower(t.subdomain).includes(searchLower);
        const matchDomain = safeLower(t.customDomain).includes(searchLower);

        const matchUser = tenantUsers.some(u => 
          u && (
            safeLower(u.name).includes(searchLower) ||
            safeLower(u.email).includes(searchLower) ||
            safeLower(u.username).includes(searchLower) ||
            safeLower(getUserLocationName(u)).includes(searchLower)
          )
        );

        if (!matchName && !matchOwnerName && !matchOwnerEmail && !matchSubdomain && !matchDomain && !matchUser) {
          return false;
        }
      }

      return true;
    });

    // Sort Logic
    return filtered.sort((a, b) => {
      if (sortBy === 'name-asc') return safeLower(a.name).localeCompare(safeLower(b.name));
      if (sortBy === 'name-desc') return safeLower(b.name).localeCompare(safeLower(a.name));
      if (sortBy === 'users-desc') {
        const countA = (tenantUserMap.map[a.id] || []).length;
        const countB = (tenantUserMap.map[b.id] || []).length;
        return countB - countA;
      }
      if (sortBy === 'branches-desc') return (b.branchCount || 0) - (a.branchCount || 0);
      // Default: 'newest'
      return new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime();
    });
  }, [
    tenants, tenantUserMap, searchTerm, tenantStatusFilter, planFilter, 
    billingStatusFilter, userCountFilter, sortBy
  ]);
```

- [ ] **Step 2: Safe KPI calculations**

Update KPI calculations (lines 340-346) untuk memastikan tidak ada `undefined` access:

```ts
  const safeTenantsList = Array.isArray(tenants) ? tenants : [];
  const safeUsersList = Array.isArray(users) ? users : [];

  const totalTenantsCount = safeTenantsList.length;
  const activeTenantsCount = safeTenantsList.filter(t => t && t.status === 'active').length;
  const trialTenantsCount = safeTenantsList.filter(t => t && t.status === 'trial').length;
  const suspendedTenantsCount = safeTenantsList.filter(t => t && t.status === 'suspended').length;
  const totalOnlineUsersCount = safeUsersList.filter(u => u && u.isClockedIn).length;
```

- [ ] **Step 3: Verification Pass**

Buka aplikasi / dev server, lalu masuk ke SuperAdmin -> Tab Platform Users.
Pasti kan halaman dirender dengan sempurna tanpa blank screen.

---

## Self-Review

- **Spec coverage:** Seluruh 4 poin perbaikan spesifikasi (safeLower, safe mapping, safe search/filter, safe KPI) tercakup dalam 2 task.
- **Placeholder check:** Tidak ada TODO / TBD.
- **Type consistency:** Menggunakan tipe `User` dan `TenantCompany` yang ada dari `src/types.ts`.

---

Plan complete and saved to `docs/superpowers/plans/2026-08-08-fix-platform-users-blank-screen.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**

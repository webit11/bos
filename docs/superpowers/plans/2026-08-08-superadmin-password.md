# Password untuk Super Admin & Login Fungsional — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Akun Super Admin yang dibuat melalui UI RBAC dapat login sungguhan ke aplikasi menggunakan email + password, dengan input password (wajib saat tambah, opsional saat edit) di modal Super Admin RBAC.

**Architecture:** Perluas model `SuperAdminAccount` dengan `password`, isi seed account dengan password default, lalu di `login()` tambahkan lookup prioritas ke `superAdminAccounts` sebelum lookup `users`. Modal RBAC menambah dua field kata sandi (+ validasi). Tidak ada perubahan pada alur login pengguna biasa.

**Tech Stack:** React 19, TypeScript, Vite, lucide-react, localStorage persistence (tanpa auth framework; `login()` adalah fungsi murni dalam StateContext).

## Global Constraints

- **Minimal panjang password:** 8 karakter (diberlakukan di `handleSubmit` modal RBAC).
- **Login SA tanpa pergeseran shift:** akun superadmin selalu `{ success: true, requireAttendance: false }`.
- **Status suspended:** akun SA dengan `status === 'suspended'` **tidak dapat login** — error `'Akun Super Admin ditangguhkan'`.
- **Email/username duplikat:** saat tambah superadmin, email di cek vs `superAdminAccounts` **dan** `users`; username (jika diberikan) cek vs keduanya → blokir + toast.
- **Edit tanpa mengubah password:** field password kosong → pertahankan password lama.
- Ikon password: `Lock` (existing import di SuperAdminRBACCenter.tsx line 4).
- UI copy bahasa Indonesia; pola toast `showToast` yang sudah ada.
- Commit per task dengan pesan convention (feat/fix/chore).
- **Strict mode NOT enabled** — tidak ada double-invoke masa kecil; namun tulis kode tetap idiomatik & tidak ada side effect berat di render.

---
## File Structure

| File | Tanggung jawab | Aksi |
|---|---|---|
| [src/types.ts](src/types.ts) | Definisi `SuperAdminAccount` — tambah `password`, `username?` | Modify |
| [src/data/superAdminSeedData.ts](src/data/superAdminSeedData.ts) | Seed 3 akun SA + password default | Modify |
| [src/context/StateContext.tsx](src/context/StateContext.tsx) | `login()` prioritas SA, helper derived user, update `lastLoginAt`, validasi duplikat | Modify |
| [src/components/SuperAdminRBACCenter.tsx](src/components/SuperAdminRBACCenter.tsx) | Field kata sandi (add/edit), validasi min 8 char + confirm, toast | Modify |

---
### Task 1: Tipe `SuperAdminAccount` + Seed Password Default

**Files:**
- Modify: `src/types.ts:893-905` (interface `SuperAdminAccount`)
- Modify: `src/data/superAdminSeedData.ts:1053-1098` (INITIAL_SUPER_ADMIN_ACCOUNTS)

**Interfaces:**
- Consumes: tidak ada (task pertama)
- Produces: `SuperAdminAccount` kini memiliki `password: string` (wajib) dan `username?: string` (opsional) — semua file later bergantung pada bentuk ini; seed akun memiliki `password` untuk tiap dari 3 akun (`sa-1`/`sa-2`/`sa-3`).

- [ ] **Step 1: Modify interface `SuperAdminAccount` di types.ts**

Tambahkan field `username?: string` setelah `email` dan `password: string` setelah `phone?`:

```ts
export interface SuperAdminAccount {
  id: string;
  name: string;
  email: string;
  username?: string;
  phone?: string;
  password: string;        // wajib — dipakai untuk login
  roleTitle: string;
  permissions: SuperAdminPermission[];
  status: 'active' | 'suspended';
  isPrimarySuperAdmin: boolean;
  createdAt: string;
  lastLoginAt?: string;
  avatarUrl?: string;
}
```

- [ ] **Step 2: Tambah password default di `INITIAL_SUPER_ADMIN_ACCOUNTS`**

Untuk tiap dari 3 objek akun (di [superAdminSeedData.ts:1053-1098]), tambahkan field sebagai berikut (tempatkan di dekat `email`):

- `sa-1` "Super Admin Platform": `password: 'superadmin'`
- `sa-2` "Budi Support Lead": `password: 'budisu2026'`
- `sa-3` "Siti Finance Officer": `password: 'siti2026'`

- [ ] **Step 3: Verify TypeScript compiles**

Run: `npm run lint` (tsc --noEmit)
Expected: tidak ada error baru; pastikan tidak ada tempat lain yang meng-instansiate `SuperAdminAccount` tanpa `password` (cek `addSuperAdminAccount` pemanggil di RBAC Center — akan dihandle di Task 3; jika error muncul hanya di komponen itu, itu diharapkan sampai Task 3).

- [ ] **Step 4: Commit**

```bash
git add src/types.ts src/data/superAdminSeedData.ts
git commit -m "feat: add password field to SuperAdminAccount type and seed defaults"
```

---
### Task 2: Otorisasi `login()` — Prioritas Akun SuperAdmin

**Files:**
- Modify: `src/context/StateContext.tsx:1155-1213` (fungsi `login`), plus perlu helper kecil di area yang sama

**Interfaces:**
- Consumes: `SuperAdminAccount` (Task 1) — `password`, `username?`, `status`, `isPrimarySuperAdmin`, `avatarUrl`; `superAdminAccounts` state; `setCurrentUser`; `setSuperAdminAccounts`
- Produces: `login(usernameOrEmail, passwordInput): { success, error?, requireAttendance? }` — perilaku baru: untuk identitas akun SA (email atau username), return `{ success: true, requireAttendance: false }` saat password cocok, `{ success: false, error: 'Password yang Anda masukkan salah' }` saat tidak, `{ success: false, error: 'Akun Super Admin ditangguhkan' }` saat `status === 'suspended'`.

- [ ] **Step 1: Refactor awal `login()` — insert SA-first logic**

Di [StateContext.tsx:1157](src/context/StateContext.tsx#L1157), **segera di awal body fungsi**, sebelum baris `const normalizedInput = ...` (line 1158), tambahkan blok berikut (ganti tanda kutip dengan string template biasa):

```ts
  const login = (usernameOrEmail: string, passwordInput: string) => {
    const normalizedInput = usernameOrEmail.trim().toLowerCase();

    // Priority: Super Admin accounts (RBAC) authenticate before users list
    const saAccount = superAdminAccounts.find(a =>
      a.email.toLowerCase() === normalizedInput ||
      (a.username && a.username.toLowerCase() === normalizedInput)
    );

    if (saAccount) {
      if (saAccount.status === 'suspended') {
        return { success: false, error: 'Akun Super Admin ditangguhkan' };
      }
      if (saAccount.password !== passwordInput) {
        return { success: false, error: 'Password yang Anda masukkan salah' };
      }

      // Update lastLoginAt on the account + derive a User for the session
      setSuperAdminAccounts(prev => prev.map(a =>
        a.id === saAccount.id
          ? { ...a, lastLoginAt: new Date().toISOString() }
          : a
      ));

      const saUser: User = {
        id: saAccount.id,                      // 'sa-1', 'sa-2', ...
        username: saAccount.username || saAccount.email,
        email: saAccount.email,
        password: saAccount.password,          // pola konsisten dengan users seed
        name: saAccount.name,
        role: 'superadmin',
        brandId: 'all',
        branchId: 'all',
        avatar: saAccount.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
        isClockedIn: false,
        status: 'active'
      };
      setCurrentUser(saUser);
      return { success: true, requireAttendance: false };
    }
```

> Catatan: `User` type sudah tersedia (diimpor secara global untuk baik dalam StateContext); jangan buat nama bentrok.

- [ ] **Step 2: Verify tidak ada regresi login biasa**

Lookup `users` dan fallback `superadmin`/`admin@bosplatform.com` (line 1159-1213) harus tetap dijalankan **hanya jika** `saAccount` undefined (karena blok di atas di awal, else tidak perlu; jika input bukan SA, code lanjut ke lookup users). Verifikasi:

- [ ] **Step 2 (lanjutan): lakukan verifikasi manual via TS compile**

Run: `npm run lint`
Expected: PASS (tidak ada type error `password` karena type sudah diperbarui di Task 1).

- [ ] **Step 3: Verifikasi behavior via dev server + login**

Run: `npm run dev` (di terminal terpisah), buka app di browser, logout dulu jika ada sesi, lalu login:
- `budi.support@bosplatform.com` / `budisu2026` → harus masuk ke **Super Admin Dashboard** (role superadmin).
- `budi.support@bosplatform.com` / `salah` → error "Password yang Anda masukkan salah".
- `siti.billing@bosplatform.com` / `siti2026` → masuk.
- `admin@bosplatform.com` / `superadmin` → tetap masuk (fallback users juga masih bekerja).
Expected: empat kasus di atas sesuai.

- [ ] **Step 4: Commit**

```bash
git add src/context/StateContext.tsx
git commit -m "feat: authenticate superadmin accounts in login with priority SA lookup"
```

---
### Task 3: Form Modal RBAC — Kolom Kata Sandi (Add & Edit) + Validasi

**Files:**
- Modify: `src/components/SuperAdminRBACCenter.tsx`
  - `formData` state (line 58-69) — tambah `password` & `confirmPassword`
  - `handleOpenAddModal` (line 78-90) — reset field kosong
  - `handleOpenEditModal` (line 92-104) — set kosong default
  - `handleSubmit` (line 120-152) — validasi + pass password ke context
  - JSX modal bagian "grid" (sekitar line 440-463) — tambah 2 input password

**Interfaces:**
- Consumes: `SuperAdminAccount` (Task 1); `addSuperAdminAccount`, `updateSuperAdminAccount`, `superAdminAccounts` dari `useStateContext`; fungsi `showToast`
- Produces: setelah task ini, modal add mengirim `password` dan `confirmPassword`; modal edit mengirim `password` hanya bila diisi; SA baru punya password dari form.

- [ ] **Step 1: Tambahkan `users` ke destructure context (untuk validasi duplikat)**

Pada [SuperAdminRBACCenter.tsx:44-50](src/components/SuperAdminRBACCenter.tsx#L44-L50):

```ts
  const { 
    currentUser, 
    users, 
    superAdminAccounts, 
    addSuperAdminAccount, 
    updateSuperAdminAccount, 
    deleteSuperAdminAccount 
  } = useStateContext();
```

- [ ] **Step 2: Tambah field password ke `formData` state**

Pada [SuperAdminRBACCenter.tsx:58-69](src/components/SuperAdminRBACCenter.tsx#L58-L69), tambahkan 2 field:

```ts
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    username: '',
    phone: '',
    roleTitle: 'Platform Support Administrator',
    status: 'active' as 'active' | 'suspended',
    isPrimarySuperAdmin: false,
    password: '',
    confirmPassword: '',
    permissions: [
      'customer_support',
      'subscription_management'
    ] as SuperAdminPermission[]
  });
```

- [ ] **Step 3: Reset di kedua modal handlers**

Di `handleOpenAddModal` (reset default), tambah `username: ''` dan `password: '', confirmPassword: ''` di objek `setFormData({...})`.

Di `handleOpenEditModal` (mengisi data akun), tambah `username: acc.username || ''`, dan **selalu** `password: '', confirmPassword: ''` (agar edit selalu dimulai dari password kosong).

- [ ] **Step 4: Validasi & submit di `handleSubmit`**

Replace blok `handleSubmit` [line 120-152] dengan versi berikut (perbaiki kapan saja pesan toast):

```ts
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.roleTitle.trim()) {
      showToast('Harap isi Nama, Email, dan Jabatan Admin');
      return;
    }

    const emailLower = formData.email.trim().toLowerCase();
    const duplicateEmail =
      superAdminAccounts.some(a => a.email.toLowerCase() === emailLower && a.id !== editingAccount?.id) ||
      (users as any[] || []).some(u => (u.email || '').toLowerCase() === emailLower);

    if (duplicateEmail) {
      showToast('Email sudah terdaftar di sistem (admin lain atau user tenant)');
      return;
    }

    if (!editingAccount && formData.password.length < 8) {
      showToast('Kata sandi minimal 8 karakter');
      return;
    }
    if (editingAccount && formData.password && formData.password.length < 8) {
      showToast('Kata sandi baru minimal 8 karakter');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      showToast('Konfirmasi kata sandi tidak cocok');
      return;
    }
    if (formData.username.trim() && formData.username.trim() !== formData.email.trim()) {
      const usernameLower = formData.username.trim().toLowerCase();
      if (
        superAdminAccounts.some(a => (a.username || '').toLowerCase() === usernameLower && a.id !== editingAccount?.id) ||
        (users as any[] || []).some(u => (u.username || '').toLowerCase() === usernameLower)
      ) {
        showToast('Username sudah digunakan');
        return;
      }
    }

    if (editingAccount) {
      const updates: Partial<SuperAdminAccount> = {
        name: formData.name,
        email: formData.email,
        username: formData.username.trim() || undefined,
        phone: formData.phone,
        roleTitle: formData.roleTitle,
        status: formData.status,
        isPrimarySuperAdmin: formData.isPrimarySuperAdmin,
        permissions: formData.permissions
      };
      if (formData.password) updates.password = formData.password;
      updateSuperAdminAccount(editingAccount.id, updates);
      showToast(`Berhasil memperbarui hak akses untuk ${formData.name}!`);
    } else {
      addSuperAdminAccount({
        name: formData.name,
        email: formData.email,
        username: formData.username.trim() || undefined,
        phone: formData.phone,
        password: formData.password,
        roleTitle: formData.roleTitle,
        status: formData.status,
        isPrimarySuperAdmin: formData.isPrimarySuperAdmin,
        permissions: formData.permissions
      });
      showToast(`Akun Super Admin baru '${formData.name}' berhasil ditambahkan!`);
    }

    setModalOpen(false);
  };
```

> Verifikasi: `users` **belum** di-destructure di [SuperAdminRBACCenter.tsx:44-50](src/components/SuperAdminRBACCenter.tsx#L44-L50). Tambahkan `users,` ke blok `const { ... } = useStateContext();` — ini dibutuhkan untuk validasi duplikat email/username. (StateContext sudah mengekspos `users` di return object, line 4152.)

- [ ] **Step 5: Tambah input password (add & edit) di JSX grid**

Di container grid setelah field "Email Administrator" (sekitar line 438-443), tambahkan blok berikut **di dalam grid yang sama** (setelah `Email` div, buat dua entri grid):

```tsx
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Username / Login ID</label>
                  <input
                    type="text"
                    placeholder="opsional, misal: budi.support"
                    value={formData.username}
                    onChange={e => setFormData({ ...formData, username: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:ring-2 focus:ring-black focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    {editingAccount ? 'Kata Sandi (opsional saat edit)' : 'Kata Sandi *'}
                  </label>
                  <input
                    type="password"
                    required={!editingAccount}
                    placeholder={editingAccount ? 'Kosongkan jika tidak ingin mengubah' : 'Minimal 8 karakter'}
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:ring-2 focus:ring-black focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    {editingAccount ? 'Konfirmasi Kata Sandi Baru' : 'Konfirmasi Kata Sandi *'}
                  </label>
                  <input
                    type="password"
                    required={!editingAccount}
                    placeholder="Ulangi kata sandi"
                    value={formData.confirmPassword}
                    onChange={e => setFormData({ ...formData, confirmPassword: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:ring-2 focus:ring-black focus:outline-none"
                  />
                </div>
                <div className="hidden sm:block" aria-hidden="true"></div>
              </div>
```

> Layout: Username di col 1, Kata Sandi di col 2 grid pertama; baris kedua Konfirmasi + spacer kosong agar tidak memanjang. Ikon `Lock`/`KeyRound` opsional (sudah ada import).

- [ ] **Step 6: Verify TypeScript + behavior**

Run: `npm run lint` → expected: no errors.
Run: `npm run dev` → buka app, RBAC Center:
1. Tambah admin baru: email `test@bosplatform.com`, password `rahasia123`, confirm sama → sukses toast + muncul di tabel.
2. Coba tambah password < 8 → toast "Kata sandi minimal 8 karakter"; password berbeda konfirmasi → toast "Konfirmasi kata sandi tidak cocok".
3. Edit admin itu: biarkan password kosong → simpan → logout → login `test@bosplatform.com` / password lama → masuk (password tetap).
4. Edit admin: isi password baru → simpan → logout → login password baru → sukses (sementara password lama ditolak).
5. Tambah email duplikat (`budi.support@bosplatform.com`) → toast "Email sudah terdaftar...".

- [ ] **Step 7: Commit**

```bash
git add src/components/SuperAdminRBACCenter.tsx src/context/StateContext.tsx
git commit -m "feat: add password fields and validation to Super Admin RBAC modal"
```

---
### Task 4: Test & Final Verification (Secondary SA login; suspended flow; refresh)

**Files:**
- No file changes (verification pass); if found issues, fix inline.

- [ ] **Step 1: Full regression of auth flows**

Run `npm run dev`, then verify in browser:
1. `superadmin` / `superadmin` → SuperAdminDashboard (fallback existing).
2. `admin@bosplatform.com` / `superadmin` → login (sa-1 via SA lookup).
3. `budi.support@bosplatform.com` / `budisu2026` dan `siti.billing@bosplatform.com` / `siti2026` → login.
4. Password salah → "Password yang Anda masukkan salah".
5. **Suspended flow**: di RBAC Center ubah status akun `budi.support@bosplatform.com` → Suspended → logout → login akun itu → "Akun Super Admin ditangguhkan" → ubah kembali ke Aktif.
6. **Refresh**: setelah login sebagai `sa-2`, refresh halaman → tetap login (blueprint `bos_current_user`).
7. **Audit logs**: di Super Admin → tab Audit Logs → cek ada `SUPER_ADMIN_CREATED`/`SUPER_ADMIN_UPDATED`/`LOGIN` (tidak wajib baru, tapi pastikan tak ter-klobber).

- [ ] **Step 2: Run lint one last time**

Run: `npm run lint`
Expected: no errors.

- [ ] **Step 3: Commit any residual fixes**

```bash
git add -A
git commit -m "chore: final verification fixes for superadmin password login"
```
(jika tidak ada perubahan, skip commit)

---
## Self-Review

- **Spec coverage:** type (Task 1), seed (Task 1), login priority (Task 2), form add/edit + validasi + toast (Task 3), edge cases suspended/duplicate/refresh (Task 3/4), audit log vérifikasi (Task 4). Semua bagian spec 1-7 tercover.
- **Placeholder:** tidak ada TBD/TODO; semua step punya kode/konten konkret.
- **Type consistent:** `password: string` definisi type → dipakai login compare, derived user, seed; `username?` dipakai di lookup + form. `formData.username`, `formData.password`, `formData.confirmPassword` konsisten di semua blok.
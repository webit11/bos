# Design Spec: Password untuk Super Admin & Login Fungsional

**Tanggal:** 2026-08-08
**Status:** Disetujui (A)
**Lingkup:** Halaman Super Admin → tab "Super Admin & RBAC"

## 1. Latar Belakang & Masalah

Form "Tambah Super Admin Baru" pada tab **Super Admin & RBAC** ([SuperAdminRBACCenter.tsx](src/components/SuperAdminRBACCenter.tsx)) tidak memiliki field input password. Akibatnya, akun Super Admin yang baru dibuat tidak dapat digunakan untuk login ke aplikasi.

Akar masalah yang ditemukan saat inspeksi:

1. **Form tidak punya input password** — form hanya berisi Nama, Email, Jabatan/Role Title, No. Telepon, Status, dan hak akses RBAC ([SuperAdminRBACCenter.tsx:413-547](src/components/SuperAdminRBACCenter.tsx#L413-L547)).
2. **Tipe data tidak punya field password** — `SuperAdminAccount` di [types.ts:893](src/types.ts#L893) hanya berisi `id`, `name`, `email`, `phone?`, `roleTitle`, `permissions`, `status`, `isPrimarySuperAdmin`, `createdAt`, `lastLoginAt?`, `avatarUrl?`.
3. **Akun SA tidak terhubung ke sistem autentikasi** — `login()` di [StateContext.tsx:1157-1219](src/context/StateContext.tsx#L1157-L1219) hanya mencari identitas di array `users` (di-seed dari `INITIAL_USERS`, [seedData.ts:65](src/data/seedData.ts#L65)) dan hanya berisi 1 superadmin (`superadmin` / `admin@bosplatform.com`, password `superadmin`). Akun yang dibuat melalui RBAC Center disimpan ke array terpisah `superAdminAccounts` ([StateContext.tsx:1243](src/context/StateContext.tsx#L1243)) — tidak pernah masuk ke `users`. Dengan kata lain, meskipun form diberi field password, akun baru tetap tidak akan bisa login.

## 2. Tujuan

- Akun Super Admin baru (yang dibuat lewat UI RBAC) **harus dapat login sungguhan** ke aplikasi menggunakan email + password yang dimasukkan pada saat pembuatan.
- Login diperluas agar **prioritas otentikasi menerima akun di `superAdminAccounts`** (Opsi A, disetujui).

## 3. Pendekatan (Opsi A — Minimal & Fokus)

Diterapkan pada 4 file:

1. **Tipe data** `SuperAdminAccount` — tambah `password: string` dan `username?: string`.
2. **Seed** `INITIAL_SUPER_ADMIN_ACCOUNTS` — berikan password default untuk 3 akun seed.
3. **Autentikasi** `login()` — perluas agar memprioritaskan akun di `superAdminAccounts`.
4. **Form RBAC** — tambah input kata sandi (tambah + opsional saat edit), validasi, dan umpan balik toast.

Opsi B (sinkron ke array `users`) dan Opsi C (refactor identitas gabungan) sengaja ditolak karena menambah scope tanpa manfaat nyata untuk modal superadmin (YAGNI).

## 4. Desain Detail

### 4.1 Tipe & Seed

**types.ts — `SuperAdminAccount`:**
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

**Seed ([superAdminSeedData.ts:1053](src/data/superAdminSeedData.ts#L1053)) — password default:**
| Akun | Password default |
|---|---|
| `sa-1` Super Admin Platform (primary) | `superadmin` (konsisten dengan user seed `user-superadmin`) |
| `sa-2` Budi Support Lead | `budisu2026` |
| `sa-3` Siti Finance Officer | `siti2026` |

> Password seed apa pun yang disetujui user akan dipakai; nilai di atas adalah proposal yang disetujui.

### 4.2 Autentikasi `login()` ([StateContext.tsx:1157])

Ekstensi logika di awal `login()`, **sebelum** lookup `users`:

```
1. normalized = input.trim().toLowerCase()
2. saAccount = superAdminAccounts.find(
     a => a.email.toLowerCase() === normalized
          || (a.username && a.username.toLowerCase() === normalized)
   )
3. if (saAccount):
   a. if status === 'suspended' → return { success: false, error: 'Akun Super Admin ditangguhkan' }
   b. if saAccount.password !== passwordInput → return { success: false, error: 'Password yang Anda masukkan salah' }
   c. else:
      - update lastLoginAt (setSuperAdminAccounts map)
      - setCurrentUser(deriveUserFromSA(saAccount))
      - return { success: true, requireAttendance: false }
4. (lanjut lookup `users` seperti sedia kala — user biasa, dan fallback primary superadmin)
```

**Candidate derived User dari akun SA:**
```ts
{
  id: sa.id,                      // 'sa-1', 'sa-2', ...
  username: sa.username || sa.email,
  email: sa.email,
  password: sa.password,          // disimpan di User agar konsisten pola yang ada
  name: sa.name,
  role: 'superadmin',
  brandId: 'all',
  branchId: 'all',
  avatar: sa.avatarUrl || <default>,
  isClockedIn: false,
  status: 'active'
}
```

Catatan shen:
- Lookup `users` tetap dijalankan **setelah** SA-lookup, untuk pengguna biasa dan fallback `superadmin`/`admin@bosplatform.com` (agar tidak crash akun primary yang sudah ada).
- Akun SA yang dibuat baru langsung dapat login tanpa masuk ke `users`.
- Sesi tersimpan ke `bos_current_user` (already ada) → refresh tetap login.

### 4.3 Form RBAC Center ([SuperAdminRBACCenter.tsx])

**Tambah Super Admin (modal add):**
- Field baru di bawah bagian "Email Administrator": `Kata Sandi *` dan `Konfirmasi Kata Sandi *` — `type="password"`, ikon `Lock`/`KeyRound`, placeholder `'Minimal 8 karakter'`.
- Validasi di `handleSubmit`:
  - `password.length >= 8` → toast `'Kata sandi minimal 8 karakter'`.
  - `password !== confirm` → toast `'Konfirmasi kata sandi tidak cocok'`.
  - Email/username duplikat terhadap `superAdminAccounts` **dan** `users` → toast blokir.

**Edit Admin (modal edit):**
- Password jadi **opsional**: placeholder `Kosongkan jika tidak ingin mengubah kata sandi`.
- Jika field kosong → gunakan password lama (tidak diubah); jika diisi → wajib validasi (minimal 8 char + `password === confirm` bila diisi keduanya).

**UX/Error handling:**
- Gunakan ikon `KeyRound`/`Lock` dari lucide (sudah diimpor di file — `KeyRound` sudah ada di line 3).
- Toast error mengikuti pola `showToast` yang ada di komponen.
- Setelah submit sukses, toast sukses tetap (existing).

### 4.4 Error Handling & Edge Cases (ringkasan)

| Kasus | Perilaku |
|---|---|
| Password salah | Toast/error `'Password yang Anda masukkan salah'` |
| Akun SA disuspended | Login ditolak: `'Akun Super Admin ditangguhkan'` |
| Email duplikat (di SA atau users) | Blokir submit, toast error |
| Primary superadmin dihapus | Diblokir (existing) |
| Edit tanpa ubah password | Password lama dipertahankan |
| Refresh halaman | Tetap login (`bos_current_user`) |
| Audit log | `SUPER_ADMIN_CREATED`/`UPDATED` tetap tercatat (existing) |

## 5. Testing

Langkah verifikasi manual (dev mode `bun dev` / `npm run dev`):

1. **Seed**: Buka app → logout → login `budi.support@bosplatform.com` + `budisu2026` → harus masuk ke SuperAdmin Dashboard.
2. **Login akun baru**: di RBAC Center, tambah admin baru (mis. `test@bosplatform.com` + password) → logout → login dengan akun tersebut → sukses.
3. **Password salah**: login dengan password salah → error toast "Password yang Anda masukkan salah".
4. **Akun suspended**: ubah status akun SA jadi Suspended → coba login → error "ditangguhkan".
5. **Edit password**: edit akun, ganti password → logout → login dengan password baru → sukses; biarkan kosong → password lama tetap aktif.
6. **Duplikat email**: coba tambah dengan email yang sudah ada → ditolak + toast.
7. **Refresh**: login sebagai admin, refresh halaman → tetap login.
8. **Audit:** cek Super Admin RBAC audit logs mencatat SUPER_ADMIN_CREATED/SUPER_ADMIN_UPDATED.

## 6. Files Terkena Dampak

| File | Perubahan |
|---|---|
| [src/types.ts](src/types.ts) | Tambah `password: string`, `username?: string` pada `SuperAdminAccount` |
| [src/context/StateContext.tsx](src/context/StateContext.tsx) | Logika khusus SA di `login()`; helper `derivedUserFromSA`; update `lastLoginAt`; validasi duplikat |
| [src/data/superAdminSeedData.ts](src/data/superAdminSeedData.ts) | Password default untuk ke-3 akun seed |
| [src/components/SuperAdminRBACCenter.tsx](src/components/SuperAdminRBACCenter.tsx) | Fields kata sandi (add + edit), validasi, toast, ikon |

## 7. Out of Scope

- 2FA/MFA (sudah ada konsep audit tapi bukan implementasi nyata; tidak diubah di sini).
- Sinkronisasi akun SA ke array `users` (Opsi B ditolak).
- Reset password via email (hanya ganti manual di modal edit).
- Frontend auth untuk peran non-superadmin (tidak berubah).
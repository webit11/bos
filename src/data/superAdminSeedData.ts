import { 
  TenantCompany, SubscriptionPlan, BillingInvoice, SupportTicket, 
  Announcement, SuperAdminAuditLog, SystemSettings, WhiteLabelConfig, SecurityConfig,
  SupportChannel, FAQItem, TroubleshootingGuideItem, SuperAdminAccount
} from '../types';

export const INITIAL_TENANTS: TenantCompany[] = [
  {
    id: 'comp-1',
    name: 'Waktunya Jeruk Group',
    ownerName: 'Wibawa Nugraha',
    ownerEmail: 'wibawa081@gmail.com',
    phone: '0812-3456-7890',
    subdomain: 'waktunyajeruk.bos.id',
    customDomain: 'pos.waktunyajeruk.com',
    planId: 'plan-pro',
    planName: 'Pro Tier',
    status: 'active',
    createdAt: '2025-01-15T08:00:00Z',
    expiredAt: '2027-01-15T08:00:00Z',
    storageUsedGb: 4.8,
    activeUsersCount: 14,
    brandCount: 1,
    branchCount: 3,
    warehouseCount: 3,
    monthlyTransactions: 12450,
    logoUrl: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=100&auto=format&fit=crop&q=80',
    notes: 'Primary anchor tenant. High volume beverage retail operations.'
  },
  {
    id: 'comp-2',
    name: 'Teh Nusantara Ritel',
    ownerName: 'Siti Rahmawati',
    ownerEmail: 'owner@tehnusantara.co.id',
    phone: '0813-9876-1234',
    subdomain: 'tehnusantara.bos.id',
    planId: 'plan-starter',
    planName: 'Starter Tier',
    status: 'active',
    createdAt: '2025-06-10T10:30:00Z',
    expiredAt: '2026-12-10T10:30:00Z',
    storageUsedGb: 1.2,
    activeUsersCount: 5,
    brandCount: 1,
    branchCount: 2,
    warehouseCount: 1,
    monthlyTransactions: 3420,
    notes: 'Specializes in authentic Indonesian iced tea.'
  },
  {
    id: 'comp-3',
    name: 'Kopi Kenangan Sultan',
    ownerName: 'Bambang Trihatmodjo',
    ownerEmail: 'bambang@kopisultan.com',
    phone: '0811-2233-4455',
    subdomain: 'kopisultan.bos.id',
    customDomain: 'app.kopisultan.com',
    planId: 'plan-enterprise',
    planName: 'Enterprise Custom',
    status: 'active',
    createdAt: '2024-11-01T09:00:00Z',
    expiredAt: '2027-11-01T09:00:00Z',
    storageUsedGb: 18.5,
    activeUsersCount: 48,
    brandCount: 3,
    branchCount: 12,
    warehouseCount: 5,
    monthlyTransactions: 48900,
    notes: 'Enterprise account with custom white label and API integration.'
  },
  {
    id: 'comp-4',
    name: 'Es Boba Viral Bali',
    ownerName: 'I Made Suardana',
    ownerEmail: 'made@bobaviral.id',
    phone: '0857-1122-3344',
    subdomain: 'bobaviral.bos.id',
    planId: 'plan-free',
    planName: 'Free Tier',
    status: 'trial',
    createdAt: '2026-07-20T14:15:00Z',
    expiredAt: '2026-08-03T14:15:00Z',
    storageUsedGb: 0.3,
    activeUsersCount: 2,
    brandCount: 1,
    branchCount: 1,
    warehouseCount: 0,
    monthlyTransactions: 450,
    notes: 'Trial account in onboarding phase.'
  },
  {
    id: 'comp-5',
    name: 'Kopi Janji Manis',
    ownerName: 'Hendrik Wijaya',
    ownerEmail: 'hendrik@janjimanis.com',
    phone: '0878-9900-1122',
    subdomain: 'janjimanis.bos.id',
    planId: 'plan-starter',
    planName: 'Starter Tier',
    status: 'suspended',
    createdAt: '2025-03-01T11:00:00Z',
    expiredAt: '2026-03-01T11:00:00Z',
    storageUsedGb: 0.9,
    activeUsersCount: 3,
    brandCount: 1,
    branchCount: 1,
    warehouseCount: 1,
    monthlyTransactions: 0,
    notes: 'Suspended due to overdue billing invoice.'
  }
];

export const INITIAL_SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'plan-free',
    name: 'Free Tier',
    description: 'Cocok untuk kedai minuman perorangan atau uji coba awal.',
    priceMonthly: 0,
    priceYearly: 0,
    badge: 'Uji Coba Gratis',
    isPopular: false,
    status: 'active',
    limits: {
      maxBrands: 1,
      maxBranches: 1,
      maxWarehouses: 0,
      maxEmployees: 3,
      storageLimitGb: 1,
      maxMonthlyTransactions: 1000,
      qrOrdering: true,
      biAnalytics: false,
      advancedPayroll: false,
      customReceipt: false,
      multiWarehouse: false,
      apiAccess: false,
      whiteLabeling: false
    }
  },
  {
    id: 'plan-starter',
    name: 'Starter Tier',
    description: 'Solusi tepat untuk bisnis minuman dengan 1-2 cabang.',
    priceMonthly: 299000,
    priceYearly: 2990000,
    badge: 'UMKM Favorite',
    isPopular: false,
    status: 'active',
    limits: {
      maxBrands: 1,
      maxBranches: 2,
      maxWarehouses: 1,
      maxEmployees: 10,
      storageLimitGb: 5,
      maxMonthlyTransactions: 10000,
      qrOrdering: true,
      biAnalytics: true,
      advancedPayroll: true,
      customReceipt: true,
      multiWarehouse: false,
      apiAccess: false,
      whiteLabeling: false
    }
  },
  {
    id: 'plan-pro',
    name: 'Pro Tier',
    description: 'Untuk franchise & multi-cabang dengan gudang logistik pusat.',
    priceMonthly: 699000,
    priceYearly: 6990000,
    badge: 'Paling Populer',
    isPopular: true,
    status: 'active',
    limits: {
      maxBrands: 3,
      maxBranches: 10,
      maxWarehouses: 5,
      maxEmployees: 50,
      storageLimitGb: 25,
      maxMonthlyTransactions: 50000,
      qrOrdering: true,
      biAnalytics: true,
      advancedPayroll: true,
      customReceipt: true,
      multiWarehouse: true,
      apiAccess: true,
      whiteLabeling: false
    }
  },
  {
    id: 'plan-enterprise',
    name: 'Enterprise Custom',
    description: 'Akses tanpa batas, Dedicated SLA, Custom API & White-Label.',
    priceMonthly: 1899000,
    priceYearly: 18990000,
    badge: 'Enterprise SLA',
    isPopular: false,
    status: 'active',
    limits: {
      maxBrands: 99,
      maxBranches: 99,
      maxWarehouses: 99,
      maxEmployees: 999,
      storageLimitGb: 500,
      maxMonthlyTransactions: 999999,
      qrOrdering: true,
      biAnalytics: true,
      advancedPayroll: true,
      customReceipt: true,
      multiWarehouse: true,
      apiAccess: true,
      whiteLabeling: true
    }
  }
];

export const INITIAL_BILLING_INVOICES: BillingInvoice[] = [
  {
    id: 'inv-1001',
    invoiceNumber: 'INV-2026-07-001',
    tenantId: 'comp-1',
    tenantName: 'Waktunya Jeruk Group',
    planName: 'Pro Tier (Tahunan)',
    amount: 6990000,
    billingCycle: 'yearly',
    status: 'paid',
    invoiceDate: '2026-07-01T08:00:00Z',
    dueDate: '2026-07-14T08:00:00Z',
    paidDate: '2026-07-02T10:20:00Z',
    paymentMethod: 'bank_transfer'
  },
  {
    id: 'inv-1002',
    invoiceNumber: 'INV-2026-07-002',
    tenantId: 'comp-3',
    tenantName: 'Kopi Kenangan Sultan',
    planName: 'Enterprise Custom (Bulanan)',
    amount: 1899000,
    billingCycle: 'monthly',
    status: 'paid',
    invoiceDate: '2026-07-10T09:00:00Z',
    dueDate: '2026-07-24T09:00:00Z',
    paidDate: '2026-07-10T09:15:00Z',
    paymentMethod: 'qris_enterprise'
  },
  {
    id: 'inv-1003',
    invoiceNumber: 'INV-2026-07-003',
    tenantId: 'comp-2',
    tenantName: 'Teh Nusantara Ritel',
    planName: 'Starter Tier (Bulanan)',
    amount: 299000,
    billingCycle: 'monthly',
    status: 'paid',
    invoiceDate: '2026-07-15T11:00:00Z',
    dueDate: '2026-07-29T11:00:00Z',
    paidDate: '2026-07-16T14:30:00Z',
    paymentMethod: 'credit_card'
  },
  {
    id: 'inv-1004',
    invoiceNumber: 'INV-2026-07-004',
    tenantId: 'comp-5',
    tenantName: 'Kopi Janji Manis',
    planName: 'Starter Tier (Bulanan)',
    amount: 299000,
    billingCycle: 'monthly',
    status: 'overdue',
    invoiceDate: '2026-06-01T10:00:00Z',
    dueDate: '2026-06-15T10:00:00Z',
    paymentMethod: 'manual'
  }
];

export const INITIAL_SUPPORT_CHANNELS: SupportChannel[] = [
  {
    id: 'chan-wa',
    channelName: 'WhatsApp Official Care',
    type: 'whatsapp',
    contactUrl: 'https://wa.me/6281234567890?text=Halo%20Tim%20Support%20BOS%20Minuman',
    icon: 'MessageCircle',
    displayOrder: 1,
    isActive: true,
    description: 'Dukungan cepat 24/7 via WhatsApp Resmi BOS Platform.',
    businessHours: 'Senin - Minggu: 24 Jam',
    responseTimeEstimate: 'Instan (< 5 Menit)'
  },
  {
    id: 'chan-zalo',
    channelName: 'Zalo Helpdesk Direct',
    type: 'zalo',
    contactUrl: 'https://zalo.me/081234567890',
    icon: 'MessageSquare',
    displayOrder: 2,
    isActive: true,
    description: 'Saluran bantuan Zalo resmi untuk mitra usaha regional.',
    businessHours: 'Senin - Sabtu: 08:00 - 22:00 WITA',
    responseTimeEstimate: '5 - 15 Menit'
  },
  {
    id: 'chan-tg',
    channelName: 'Telegram Priority Bot',
    type: 'telegram',
    contactUrl: 'https://t.me/BOSMinumanSupportBot',
    icon: 'Send',
    displayOrder: 3,
    isActive: true,
    description: 'Kirim tangkapan layar dan log POS langsung ke Telegram Bot.',
    businessHours: 'Senin - Minggu: 24 Jam',
    responseTimeEstimate: '< 10 Menit'
  },
  {
    id: 'chan-email',
    channelName: 'Email Desk Ticket',
    type: 'email',
    contactUrl: 'mailto:support@bosplatform.com?subject=Bantuan%20Sistem%20POS%20BOS',
    icon: 'Mail',
    displayOrder: 4,
    isActive: true,
    description: 'Email penanganan kendala teknis mendalam dan pertanyaan tagihan.',
    businessHours: 'Senin - Jumat: 08:00 - 18:00 WIB',
    responseTimeEstimate: '1x24 Jam'
  },
  {
    id: 'chan-phone',
    channelName: 'Hotline Bebas Pulsa',
    type: 'phone',
    contactUrl: 'tel:+628001402200',
    icon: 'PhoneCall',
    displayOrder: 5,
    isActive: true,
    description: 'Panggilan langsung untuk kendala darurat kasir macet.',
    businessHours: 'Senin - Minggu: 08:00 - 22:00 WITA',
    responseTimeEstimate: 'Panggilan Langsung'
  }
];

export const INITIAL_FAQS: FAQItem[] = [
  {
    id: 'faq-1',
    category: 'POS Kasir',
    question: 'Bagaimana jika koneksi internet di outlet terputus saat transaksi kasir?',
    answer: 'Aplikasi BOS Minuman memiliki teknologi Offline-First Auto-Sync. Transaksi tetap dapat diproses dan dicetak struknya secara lokal. Saat koneksi terhubung kembali, seluruh data transaksi akan tersinkronisasi otomatis ke server master tanpa kehilangan data.'
  },
  {
    id: 'faq-2',
    category: 'Hardware & Printer',
    question: 'Tipe thermal printer apa saja yang didukung oleh sistem BOS Minuman?',
    answer: 'Seluruh thermal printer Bluetooth, USB, maupun Ethernet dengan standar ESC/POS 58mm & 80mm didukung penuh (seperti Sunmi, EPPOS, Kassen, Panda, Eppos, dll).'
  },
  {
    id: 'faq-3',
    category: 'Billing & Paket',
    question: 'Bagaimana cara menambah jumlah outlet/cabang atau gudang baru?',
    answer: 'Pemilik tenant (Owner) dapat langsung memperbarui paket langganan di menu SaaS Subscription atau menghubungi Super Admin untuk upgrade kuota cabang secara custom.'
  },
  {
    id: 'faq-4',
    category: 'Akun & Keamanan',
    question: 'Bagaimana cara membatasi hak akses Kasir agar tidak bisa melihat laporan laba rugi?',
    answer: 'Secara default, akun peran Kasir dan Staf Gudang hanya memiliki akses ke modul kerja masing-masing. Laporan keuangan, HPP, dan margin usaha hanya dapat diakses oleh akun Owner dan Manager.'
  }
];

export const INITIAL_TROUBLESHOOTING_GUIDES: TroubleshootingGuideItem[] = [
  {
    id: 'ts-1',
    title: 'Printer Thermal Struk Tidak Mencetak',
    category: 'Hardware & Bluetooth',
    steps: [
      'Pastikan printer thermal dalam keadaan ON dan kertas struk terpasang dengan benar (isi tidak terbalik).',
      'Periksa apakah Bluetooth atau kabel USB sudah terhubung dengan perangkat kasir.',
      'Buka Pengaturan POS di aplikasi BOS Minuman, klik "Uji Cetak Test Page".',
      'Jika cetakan tidak keluar, coba restart printer dan muat ulang halaman browser.'
    ],
    recommendedSolution: 'Gunakan fitur Cetak Ulang Struk dari Riwayat Transaksi jika cetakan terpotong.'
  },
  {
    id: 'ts-2',
    title: 'Pembayaran QRIS Status Pending / Belum Masuk',
    category: 'Transaksi & QRIS',
    steps: [
      'Minta pelanggan menunjukkan bukti sukses pembayaran dari aplikasi m-Banking atau E-Wallet.',
      'Klik tombol "Verifikasi Ulang Status QRIS" pada layar kasir.',
      'Jika sinyal pelanggan lemah, masukkan ID Referensi Transaksi secara manual.'
    ],
    recommendedSolution: 'Status transaksi dapat dikonfirmasi manual oleh Manager jika bukti transfer valid.'
  },
  {
    id: 'ts-3',
    title: 'Stok Bahan Baku Tidak Berkurang Setelah Transaksi',
    category: 'Inventory & Resep',
    steps: [
      'Pastikan produk minuman sudah ditautkan dengan Komposisi Resep pada Master Produk.',
      'Periksa apakah bahan baku dikurangi dari cabang yang sesuai dengan outlet kasir.',
      'Pastikan opsi "Potong Stok Otomatis saat Kasir Transaksi" di Pengaturan POS posisi Aktif.'
    ],
    recommendedSolution: 'Jalankan fitur "Sinkronkan Ulang Stok Master" dari modul Persediaan.'
  }
];

export const INITIAL_SUPPORT_TICKETS: SupportTicket[] = [
  {
    id: 'tick-501',
    ticketNumber: 'TICK-8901',
    tenantId: 'comp-1',
    tenantName: 'Waktunya Jeruk Group',
    requesterName: 'Wibawa Nugraha',
    requesterEmail: 'wibawa081@gmail.com',
    requesterPhone: '0812-3456-7890',
    requesterRole: 'Owner',
    subject: 'Permintaan Integrasi Printer Thermal Bluetooth Sunmi di Cabang 2',
    priority: 'medium',
    status: 'in_progress',
    category: 'hardware',
    assignedAgent: 'Rian (Senior L2 Tech Support)',
    createdAt: '2026-07-25T14:30:00Z',
    updatedAt: '2026-07-26T09:15:00Z',
    deviceInfo: {
      browser: 'Chrome 126.0 (Android 14)',
      os: 'Android Sunmi POS Terminal',
      screenResolution: '1280x720',
      appVersion: 'v2.4.0-Enterprise',
      tenantId: 'comp-1'
    },
    messages: [
      {
        id: 'msg-1',
        sender: 'tenant',
        senderName: 'Wibawa Nugraha',
        senderRole: 'Owner',
        senderAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100',
        text: 'Halo Tim Super Admin, kami menambah 2 unit thermal printer bluetooth Merk Sunmi V2 Pro di Cabang 2 Dangin Carik. Apakah ada driver khusus untuk cetak struk otomatis dari Cashier Dashboard?',
        timestamp: '2026-07-25T14:30:00Z',
        attachments: [
          {
            id: 'att-1',
            name: 'foto_printer_sunmi.png',
            url: 'https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?w=600',
            type: 'image',
            size: '1.2 MB'
          }
        ]
      },
      {
        id: 'msg-2',
        sender: 'superadmin',
        senderName: 'Rian Tech Support',
        senderRole: 'L2 Support Lead',
        senderAvatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100',
        text: 'Halo Pak Wibawa, aplikasi BOS Minuman sudah mendukung Web ESC/POS Direct Printing. Bapak bisa langsung melakukan pairing Bluetooth Sunmi V2 Pro ke Android, lalu mengaktifkan toggle "Direct ESC/POS Print" di Pengaturan POS.',
        timestamp: '2026-07-26T09:15:00Z'
      },
      {
        id: 'msg-3',
        sender: 'superadmin',
        senderName: 'Rian Tech Support',
        senderRole: 'L2 Support Lead',
        isInternalNote: true,
        text: 'Catatan internal: Sudah diverifikasi Sunmi SDK via Web Bluetooth API. Konfigurasi tenant comp-1 disesuaikan ke baud rate 115200.',
        timestamp: '2026-07-26T09:20:00Z'
      }
    ],
    history: [
      {
        id: 'hist-1',
        timestamp: '2026-07-25T14:30:00Z',
        actorName: 'Wibawa Nugraha',
        action: 'TIKET_DIBUAT',
        details: 'Tiket baru dibuat dari Customer Support Center'
      },
      {
        id: 'hist-2',
        timestamp: '2026-07-26T09:00:00Z',
        actorName: 'Super Admin',
        action: 'AGENT_ASSIGNED',
        details: 'Menugaskan tiket ke Rian (Senior L2 Tech Support)'
      },
      {
        id: 'hist-3',
        timestamp: '2026-07-26T09:15:00Z',
        actorName: 'Rian Tech Support',
        action: 'STATUS_UPDATED',
        details: 'Mengubah status dari Open menjadi In Progress'
      }
    ]
  },
  {
    id: 'tick-502',
    ticketNumber: 'TICK-8902',
    tenantId: 'comp-3',
    tenantName: 'Kopi Kenangan Sultan',
    requesterName: 'Bambang Trihatmodjo',
    requesterEmail: 'bambang@kopisultan.com',
    requesterPhone: '0811-2233-4455',
    requesterRole: 'Owner',
    subject: 'Konfigurasi Custom White Label Domain app.kopisultan.com & SSL Certificate',
    priority: 'high',
    status: 'open',
    category: 'technical',
    assignedAgent: 'DevOps Automated Systems',
    createdAt: '2026-07-27T11:00:00Z',
    updatedAt: '2026-07-27T11:00:00Z',
    deviceInfo: {
      browser: 'Safari 17.4 (macOS Sonoma)',
      os: 'macOS 14.5',
      screenResolution: '2560x1440',
      appVersion: 'v2.4.0-Enterprise',
      tenantId: 'comp-3'
    },
    messages: [
      {
        id: 'msg-4',
        sender: 'tenant',
        senderName: 'Bambang Trihatmodjo',
        senderRole: 'Owner',
        text: 'Kami sudah mengarahkan CNAME record app.kopisultan.com ke cname.bos.id. Mohon bantu verifikasi SSL certificate Let\'s Encrypt agar portal custom domain aktif.',
        timestamp: '2026-07-27T11:00:00Z',
        attachments: [
          {
            id: 'att-2',
            name: 'cname_dns_record.png',
            url: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600',
            type: 'image',
            size: '850 KB'
          }
        ]
      }
    ],
    history: [
      {
        id: 'hist-4',
        timestamp: '2026-07-27T11:00:00Z',
        actorName: 'Bambang Trihatmodjo',
        action: 'TIKET_DIBUAT',
        details: 'Tiket dibuat dari Customer Support Center'
      }
    ]
  },
  {
    id: 'tick-503',
    ticketNumber: 'TICK-8903',
    tenantId: 'comp-2',
    tenantName: 'Teh Nusantara Ritel',
    requesterName: 'Siti Rahmawati',
    requesterEmail: 'owner@tehnusantara.co.id',
    requesterPhone: '0813-9876-1234',
    requesterRole: 'Owner',
    subject: 'Pertanyaan Penyesuaian Faktur PPN 11% pada Laporan Tagihan',
    priority: 'low',
    status: 'resolved',
    category: 'billing',
    assignedAgent: 'Budi (Billing Specialist)',
    createdAt: '2026-07-22T08:10:00Z',
    updatedAt: '2026-07-23T10:00:00Z',
    deviceInfo: {
      browser: 'Edge 125 (Windows 11)',
      os: 'Windows 11 Pro',
      screenResolution: '1920x1080',
      appVersion: 'v2.4.0-Enterprise',
      tenantId: 'comp-2'
    },
    messages: [
      {
        id: 'msg-5',
        sender: 'tenant',
        senderName: 'Siti Rahmawati',
        senderRole: 'Owner',
        text: 'Apakah faktur pembayaran berlangganan Starter Tier bulan ini sudah termasuk PPN 11%? Kami membutuhkan faktur pajak untuk keperluan akuntansi.',
        timestamp: '2026-07-22T08:10:00Z'
      },
      {
        id: 'msg-6',
        sender: 'superadmin',
        senderName: 'Budi Billing',
        senderRole: 'Billing Lead',
        text: 'Halo Ibu Siti, betul tagihan sudah termasuk PPN 11%. E-Faktur resmi telah kami terbitkan dan dilampirkan dalam PDF berikut.',
        timestamp: '2026-07-23T10:00:00Z',
        attachments: [
          {
            id: 'att-3',
            name: 'Faktur_Pajak_INV-2026-07-003.pdf',
            url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
            type: 'pdf',
            size: '240 KB'
          }
        ]
      }
    ],
    history: [
      {
        id: 'hist-5',
        timestamp: '2026-07-22T08:10:00Z',
        actorName: 'Siti Rahmawati',
        action: 'TIKET_DIBUAT',
        details: 'Tiket dibuat dari Customer Support Center'
      },
      {
        id: 'hist-6',
        timestamp: '2026-07-23T10:00:00Z',
        actorName: 'Budi Billing',
        action: 'STATUS_UPDATED',
        details: 'Status diubah ke Resolved'
      }
    ]
  }
];

export const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann-1',
    title: 'Pembaruan Fitur Voice-to-Text Order V2.5',
    content: 'Fitur pemesanan berbasis suara (Voice-to-Text) kini dapat mengenali nama variasi topping dan request gula/es secara otomatis dengan tingkat akurasi 98%.',
    targetAudience: 'all',
    targetRoles: ['superadmin', 'owner', 'manager'],
    bannerType: 'feature_update',
    status: 'published',
    publishedAt: '2026-07-20T08:00:00Z',
    createdByName: 'Super Admin Engine'
  },
  {
    id: 'ann-2',
    title: 'Pemeliharaan Rutin Server Data Center Singapore',
    content: 'Akan dilakukan pemeliharaan infrastruktur rutin pada hari Minggu, 2 Agustus 2026 pukul 02:00 - 04:00 WITA. Layanan offline queue POS tetap dapat digunakan.',
    targetAudience: 'all',
    targetRoles: ['superadmin', 'owner', 'manager', 'cashier', 'warehouse'],
    bannerType: 'maintenance',
    priority: 'critical',
    status: 'published',
    publishedAt: '2026-07-24T10:00:00Z',
    createdByName: 'Super Admin DevOps'
  }
];

export const INITIAL_AUDIT_LOGS: SuperAdminAuditLog[] = [
  {
    id: 'audit-101',
    timestamp: '2026-07-29T08:30:15Z',
    adminName: 'Super Admin Platform',
    adminEmail: 'admin@bosplatform.com',
    adminRole: 'Principal Administrator',
    action: 'IMPERSONATION_STARTED',
    target: 'Waktunya Jeruk Group',
    tenantName: 'Waktunya Jeruk Group',
    tenantId: 'comp-1',
    entityType: 'Tenant',
    entityId: 'comp-1',
    ipAddress: '180.252.88.12',
    details: 'Super Admin menginisiasi sesi impersonasi ke tenant Waktunya Jeruk Group untuk memverifikasi kendala printer thermal.',
    severity: 'info',
    status: 'success',
    requestId: 'req-89a12b4c-9f11',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    browser: 'Chrome 126.0',
    os: 'macOS Sonoma',
    location: 'Jakarta, Indonesia (ID)',
    apiEndpoint: 'POST /api/v1/superadmin/impersonate',
    sessionId: 'sess-usr-admin-882190',
    beforeValue: { isImpersonating: false, activeTenantId: null },
    afterValue: { isImpersonating: true, activeTenantId: 'comp-1', impersonatedBy: 'admin@bosplatform.com' },
    timeline: [
      { time: '2026-07-29T08:30:12Z', event: '2FA Auth Verified', status: 'success', note: 'Hardware Key Auth Pass' },
      { time: '2026-07-29T08:30:14Z', event: 'Session Token Issued', status: 'success', note: 'Scoped Impersonation JWT generated' },
      { time: '2026-07-29T08:30:15Z', event: 'Impersonation Active', status: 'info', note: 'Audit log committed to immutable vault' }
    ]
  },
  {
    id: 'audit-102',
    timestamp: '2026-07-29T07:15:40Z',
    adminName: 'Security Sentinel Bot',
    adminEmail: 'security-bot@bosplatform.com',
    adminRole: 'Automated Security Service',
    action: 'UNAUTHORIZED_API_ACCESS',
    target: 'REST API /api/v1/internal/master-keys',
    tenantName: 'System-Wide',
    tenantId: 'system',
    entityType: 'Security',
    entityId: 'sec-rule-401',
    ipAddress: '103.28.12.99',
    details: 'Mendeteksi 15x percobaan request tanpa token bearer valid dari IP luar kawasan. Rate limiter memblokir IP secara otomatis.',
    severity: 'critical',
    status: 'unauthorized',
    requestId: 'req-77f09a12-8800',
    userAgent: 'Python-urllib/3.10 requests/2.31.0',
    browser: 'Automated Bot / Python Script',
    os: 'Linux x86_64',
    location: 'Frankfurt, Germany (DE)',
    apiEndpoint: 'GET /api/v1/internal/master-keys',
    sessionId: 'anon-unauth-attempt-001',
    beforeValue: { ipBlocked: false, failureCount: 14 },
    afterValue: { ipBlocked: true, blockDurationHours: 24, failureCount: 15 },
    timeline: [
      { time: '2026-07-29T07:15:30Z', event: 'Threshold Exceeded', status: 'warning', note: '10 unauthorized requests in 5 seconds' },
      { time: '2026-07-29T07:15:40Z', event: 'IP Blacklisted', status: 'failed', note: 'Added to Cloudflare Edge WAF Block' }
    ]
  },
  {
    id: 'audit-103',
    timestamp: '2026-07-29T05:42:00Z',
    adminName: 'Billing Lead Budi',
    adminEmail: 'budi.billing@bosplatform.com',
    adminRole: 'Billing Specialist',
    action: 'INVOICE_GENERATED',
    target: 'Kopi Kenangan Sultan',
    tenantName: 'Kopi Kenangan Sultan',
    tenantId: 'comp-3',
    entityType: 'Billing',
    entityId: 'inv-2026-08-001',
    ipAddress: '180.252.90.45',
    details: 'Penerbitan faktur berlangganan bulanan Enterprise Custom Paket (Rp 1.899.000 + PPN 11%).',
    severity: 'info',
    status: 'success',
    requestId: 'req-inv-330192',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edge/126.0.0.0',
    browser: 'Edge 126.0',
    os: 'Windows 11 Pro',
    location: 'Surabaya, Indonesia (ID)',
    apiEndpoint: 'POST /api/v1/billing/invoices/generate',
    sessionId: 'sess-usr-budi-99120',
    beforeValue: { invoiceStatus: 'draft', totalAmount: 0 },
    afterValue: { invoiceStatus: 'issued', totalAmount: 2107890, pdfGenerated: true },
    timeline: [
      { time: '2026-07-29T05:41:50Z', event: 'Usage Calculation', status: 'success', note: '48 Users, 12 Branches calculated' },
      { time: '2026-07-29T05:42:00Z', event: 'E-Faktur Dispatch', status: 'success', note: 'Emailed to bambang@kopisultan.com' }
    ]
  },
  {
    id: 'audit-104',
    timestamp: '2026-07-28T22:10:05Z',
    adminName: 'DevOps Automated Systems',
    adminEmail: 'devops-auto@bosplatform.com',
    adminRole: 'CI/CD Automated Deployment',
    action: 'DATABASE_MIGRATION',
    target: 'Multi-Tenant Master DB Schema V2.5',
    tenantName: 'System-Wide',
    tenantId: 'system',
    entityType: 'Database',
    entityId: 'db-mig-20260728',
    ipAddress: '10.0.4.12',
    details: 'Migrasi otomatis skema database PostgreSQL V2.5: Menambahkan indeks performa pada tabel tenant_announcement_reads.',
    severity: 'info',
    status: 'success',
    requestId: 'req-devops-mig-88',
    userAgent: 'Go-http-client/1.1 (CloudRun Runner)',
    browser: 'Go Runtime',
    os: 'Linux Alpine',
    location: 'Singapore (SG)',
    apiEndpoint: 'INTERNAL /db/migrate/execute',
    sessionId: 'sess-runner-00912',
    beforeValue: { schemaVersion: '2.4.9', indicesCount: 142 },
    afterValue: { schemaVersion: '2.5.0', indicesCount: 145 },
    timeline: [
      { time: '2026-07-28T22:09:50Z', event: 'Pre-flight Snapshot', status: 'success', note: 'Automated DB backup created' },
      { time: '2026-07-28T22:10:05Z', event: 'DDL Migration Applied', status: 'success', note: 'Executed in 450ms without lock' }
    ]
  },
  {
    id: 'audit-105',
    timestamp: '2026-07-28T16:20:00Z',
    adminName: 'Super Admin Platform',
    adminEmail: 'admin@bosplatform.com',
    adminRole: 'Principal Administrator',
    action: 'TENANT_STATUS_SUSPENDED',
    target: 'Kopi Janji Manis',
    tenantName: 'Kopi Janji Manis',
    tenantId: 'comp-5',
    entityType: 'Tenant',
    entityId: 'comp-5',
    ipAddress: '180.252.88.12',
    details: 'Status tenant Kopi Janji Manis diubah menjadi Suspended karena tagihan pembayaran jatuh tempo melebihi 30 hari.',
    severity: 'warning',
    status: 'success',
    requestId: 'req-susp-9921',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    browser: 'Chrome 126.0',
    os: 'macOS Sonoma',
    location: 'Jakarta, Indonesia (ID)',
    apiEndpoint: 'PATCH /api/v1/superadmin/tenants/comp-5/status',
    sessionId: 'sess-usr-admin-882190',
    beforeValue: { status: 'active', loginAllowed: true },
    afterValue: { status: 'suspended', loginAllowed: false, reason: 'Overdue Invoice > 30 days' },
    timeline: [
      { time: '2026-07-28T16:19:30Z', event: 'Automated Warning Sent', status: 'warning', note: 'Final notice email delivered' },
      { time: '2026-07-28T16:20:00Z', event: 'Tenant Suspended', status: 'success', note: 'API tokens invalidated' }
    ]
  },
  {
    id: 'audit-106',
    timestamp: '2026-07-28T14:05:22Z',
    adminName: 'Super Admin Platform',
    adminEmail: 'admin@bosplatform.com',
    adminRole: 'Principal Administrator',
    action: 'LOGIN_FAILED',
    target: 'Super Admin Portal Auth',
    tenantName: 'System-Wide',
    tenantId: 'system',
    entityType: 'Auth',
    entityId: 'auth-err-401',
    ipAddress: '180.252.88.12',
    details: 'Percobaan login Super Admin gagal karena salah memasukkan kode 2FA Authenticator.',
    severity: 'warning',
    status: 'failed',
    requestId: 'req-auth-err-01',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    browser: 'Chrome 126.0',
    os: 'macOS Sonoma',
    location: 'Jakarta, Indonesia (ID)',
    apiEndpoint: 'POST /api/v1/auth/superadmin/login',
    sessionId: 'sess-attempt-failed-12',
    beforeValue: { failedAttempts: 0 },
    afterValue: { failedAttempts: 1, lastAttemptIp: '180.252.88.12' },
    timeline: [
      { time: '2026-07-28T14:05:20Z', event: 'Password Valid', status: 'success', note: 'Primary credential match' },
      { time: '2026-07-28T14:05:22Z', event: 'TOTP Token Mismatch', status: 'failed', note: '2FA code expired or invalid' }
    ]
  },
  {
    id: 'audit-107',
    timestamp: '2026-07-27T19:30:00Z',
    adminName: 'Super Admin Platform',
    adminEmail: 'admin@bosplatform.com',
    adminRole: 'Principal Administrator',
    action: 'ANNOUNCEMENT_BROADCAST',
    target: 'Seluruh Tenant (All Tiers)',
    tenantName: 'All Tenants',
    tenantId: 'all',
    entityType: 'SystemSettings',
    entityId: 'ann-2',
    ipAddress: '180.252.88.12',
    details: 'Menyiarkan pengumuman pemeliharaan rutin server Data Center Singapore ke seluruh banner tenant POS.',
    severity: 'info',
    status: 'success',
    requestId: 'req-ann-broad-09',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    browser: 'Chrome 126.0',
    os: 'macOS Sonoma',
    location: 'Jakarta, Indonesia (ID)',
    apiEndpoint: 'POST /api/v1/superadmin/announcements/broadcast',
    sessionId: 'sess-usr-admin-882190',
    beforeValue: { announcementStatus: 'draft' },
    afterValue: { announcementStatus: 'published', recipientsCount: 5 },
    timeline: [
      { time: '2026-07-27T19:29:50Z', event: 'Audience Filtered', status: 'info', note: 'Targeting 5 tenant companies' },
      { time: '2026-07-27T19:30:00Z', event: 'Push Notification Sent', status: 'success', note: 'Broadcast delivered to POS clients' }
    ]
  },
  {
    id: 'audit-108',
    timestamp: '2026-07-26T10:15:00Z',
    adminName: 'Super Admin Platform',
    adminEmail: 'admin@bosplatform.com',
    adminRole: 'Principal Administrator',
    action: 'PLAN_LIMITS_MODIFIED',
    target: 'Subscription Plan: Pro Tier',
    tenantName: 'Pro Tier Tenants',
    tenantId: 'plan-pro',
    entityType: 'SubscriptionPlan',
    entityId: 'plan-pro',
    ipAddress: '180.252.88.12',
    details: 'Memperbarui batas kuota cabang maksimum untuk paket Pro Tier dari 8 menjadi 10 cabang per perusahaan.',
    severity: 'info',
    status: 'success',
    requestId: 'req-plan-mod-12',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    browser: 'Chrome 126.0',
    os: 'macOS Sonoma',
    location: 'Jakarta, Indonesia (ID)',
    apiEndpoint: 'PUT /api/v1/superadmin/plans/plan-pro',
    sessionId: 'sess-usr-admin-882190',
    beforeValue: { maxBranches: 8, maxWarehouses: 3 },
    afterValue: { maxBranches: 10, maxWarehouses: 5 },
    timeline: [
      { time: '2026-07-26T10:14:55Z', event: 'Plan Configuration Updated', status: 'success', note: 'Database rule saved' },
      { time: '2026-07-26T10:15:00Z', event: 'Tenant Enforcers Refreshed', status: 'success', note: 'Cache invalidation pushed' }
    ]
  },
  {
    id: 'audit-109',
    timestamp: '2026-07-25T11:45:10Z',
    adminName: 'Security Sentinel Bot',
    adminEmail: 'security-bot@bosplatform.com',
    adminRole: 'Automated Security Service',
    action: 'API_KEY_REVOKED',
    target: 'Old Third-Party Integration Gateway Key',
    tenantName: 'System-Wide',
    tenantId: 'system',
    entityType: 'API',
    entityId: 'key-old-xnd-7712',
    ipAddress: '127.0.0.1',
    details: 'Pencabutan otomatis API key Xendit staging tua yang sudah kedaluwarsa sesuai kebijakan rotasi kunci 90 hari.',
    severity: 'info',
    status: 'success',
    requestId: 'req-sec-rot-90',
    userAgent: 'BOS-Security-Engine/2.4',
    browser: 'Cron System Daemon',
    os: 'Linux CloudRun',
    location: 'Singapore (SG)',
    apiEndpoint: 'INTERNAL /security/keys/rotate',
    sessionId: 'sess-cron-keyrot-01',
    beforeValue: { keyStatus: 'active', keyAgeDays: 91 },
    afterValue: { keyStatus: 'revoked', keyAgeDays: 91 },
    timeline: [
      { time: '2026-07-25T11:45:00Z', event: 'Age Check Triggered', status: 'info', note: 'Key exceeded 90-day validity' },
      { time: '2026-07-25T11:45:10Z', event: 'Key Revoked', status: 'success', note: 'Replaced with production secret' }
    ]
  },
  {
    id: 'audit-110',
    timestamp: '2026-07-24T09:20:00Z',
    adminName: 'Super Admin Platform',
    adminEmail: 'admin@bosplatform.com',
    adminRole: 'Principal Administrator',
    action: 'WHITE_LABEL_APPLIED',
    target: 'Global White Label Branding',
    tenantName: 'System-Wide',
    tenantId: 'system',
    entityType: 'SystemSettings',
    entityId: 'whitelabel-global',
    ipAddress: '180.252.88.12',
    details: 'Pengaturan warna aksen SaaS diubah dari kustom menjadi Emerald #10B981 untuk standar UI V2.5.',
    severity: 'info',
    status: 'success',
    requestId: 'req-wl-upd-44',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    browser: 'Chrome 126.0',
    os: 'macOS Sonoma',
    location: 'Jakarta, Indonesia (ID)',
    apiEndpoint: 'PUT /api/v1/superadmin/whitelabel',
    sessionId: 'sess-usr-admin-882190',
    beforeValue: { accentColor: '#3B82F6', appName: 'BOS Minuman' },
    afterValue: { accentColor: '#10B981', appName: 'BOS Minuman' },
    timeline: [
      { time: '2026-07-24T09:19:50Z', event: 'Theme Asset Compiled', status: 'success', note: 'CSS variables generated' },
      { time: '2026-07-24T09:20:00Z', event: 'Theme Deployed', status: 'success', note: 'Client assets revalidated' }
    ]
  },
  {
    id: 'audit-111',
    timestamp: '2026-07-23T15:10:00Z',
    adminName: 'Billing Lead Budi',
    adminEmail: 'budi.billing@bosplatform.com',
    adminRole: 'Billing Specialist',
    action: 'PAYMENT_GATEWAY_WEBHOOK_FAILED',
    target: 'Xendit Webhook Endpoint',
    tenantName: 'Es Boba Viral Bali',
    tenantId: 'comp-4',
    entityType: 'Billing',
    entityId: 'wh-err-9921',
    ipAddress: '103.10.22.4',
    details: 'Gagal memproses webhook konfirmasi pembayaran invoice due to signature hash mismatch.',
    severity: 'warning',
    status: 'failed',
    requestId: 'req-wh-err-882',
    userAgent: 'Xendit-Webhook-Agent/1.0',
    browser: 'Webhook Runner',
    os: 'Linux Cloud',
    location: 'Jakarta, Indonesia (ID)',
    apiEndpoint: 'POST /api/v1/webhooks/xendit',
    sessionId: 'sess-wh-fail-001',
    beforeValue: { webhookProcessed: false },
    afterValue: { webhookProcessed: false, errorReason: 'Invalid Hashing Signature' },
    timeline: [
      { time: '2026-07-23T15:09:58Z', event: 'Payload Received', status: 'info', note: 'Payload size 1.2KB' },
      { time: '2026-07-23T15:10:00Z', event: 'Signature Verification Failed', status: 'failed', note: 'HMAC-SHA256 signature mismatch' }
    ]
  },
  {
    id: 'audit-112',
    timestamp: '2026-07-22T13:40:00Z',
    adminName: 'Super Admin Platform',
    adminEmail: 'admin@bosplatform.com',
    adminRole: 'Principal Administrator',
    action: 'TENANT_CREATED',
    target: 'Es Boba Viral Bali',
    tenantName: 'Es Boba Viral Bali',
    tenantId: 'comp-4',
    entityType: 'Tenant',
    entityId: 'comp-4',
    ipAddress: '180.252.88.12',
    details: 'Mendaftarkan tenant baru Es Boba Viral Bali dengan paket Free Tier uji coba 14 hari.',
    severity: 'info',
    status: 'success',
    requestId: 'req-tenant-add-04',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    browser: 'Chrome 126.0',
    os: 'macOS Sonoma',
    location: 'Jakarta, Indonesia (ID)',
    apiEndpoint: 'POST /api/v1/superadmin/tenants',
    sessionId: 'sess-usr-admin-882190',
    beforeValue: { totalTenants: 4 },
    afterValue: { totalTenants: 5, newTenantId: 'comp-4', subdomain: 'bobaviral.bos.id' },
    timeline: [
      { time: '2026-07-22T13:39:50Z', event: 'Subdomain Reserved', status: 'success', note: 'bobaviral.bos.id mapped' },
      { time: '2026-07-22T13:40:00Z', event: 'Owner Welcome Email Sent', status: 'success', note: 'Sent to made@bobaviral.id' }
    ]
  }
];

export const INITIAL_SYSTEM_SETTINGS: SystemSettings = {
  platformName: 'BOS Minuman SaaS Enterprise Platform',
  companyLegalName: 'PT Teknologi Ritel Indonesia Multi-Tenant',
  supportEmail: 'support@bosplatform.com',
  maintenanceMode: false,
  allowNewSignups: true,
  smtpHost: 'mail.bosplatform.com',
  smtpPort: 587,
  smtpUser: 'noreply@bosplatform.com',
  storageProvider: 's3',
  storageBucketName: 'bos-multi-tenant-prod-storage',
  paymentGatewayKey: 'xnd_production_892374982374',
  defaultTrialDays: 14,
  autoBackupIntervalHours: 6
};

export const INITIAL_WHITE_LABEL_CONFIG: WhiteLabelConfig = {
  appName: 'BOS Minuman',
  companyTitle: 'Business Operating System Minuman Indonesia',
  logoUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=100&auto=format&fit=crop&q=80',
  faviconUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=32&auto=format&fit=crop&q=80',
  primaryColor: '#000000',
  secondaryColor: '#171717',
  accentColor: '#10B981',
  customCss: '/* Custom Global SaaS Theme Overrides */',
  supportPortalUrl: 'https://help.bosplatform.com',
  loginBgUrl: '',
  emailHeaderBanner: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&auto=format&fit=crop&q=80'
};

export const INITIAL_SECURITY_CONFIG: SecurityConfig = {
  requireMfaForAdmins: true,
  ipWhitelist: ['180.252.88.12', '103.14.22.100', '127.0.0.1'],
  maxFailedLoginAttempts: 5,
  sessionTimeoutMinutes: 120,
  activeAdminSessions: [
    {
      id: 'sess-1',
      adminName: 'Super Admin Platform',
      ip: '180.252.88.12',
      device: 'Chrome 126 / macOS Sonoma',
      location: 'Jakarta, Indonesia',
      lastActive: 'Aktif Sekarang (WITA)'
    },
    {
      id: 'sess-2',
      adminName: 'Super Admin DevOps',
      ip: '103.14.22.100',
      device: 'Safari 17 / Mac Studio',
      location: 'Denpasar, Indonesia',
      lastActive: '15 Menit lalu'
    }
  ]
};

export const INITIAL_SUPER_ADMIN_ACCOUNTS: SuperAdminAccount[] = [
  {
    id: 'sa-1',
    name: 'Super Admin Platform',
    email: 'admin@bosplatform.com',
    password: 'superadmin',
    phone: '0812-9988-7766',
    roleTitle: 'Primary Platform Administrator',
    permissions: [
      'billing_management',
      'customer_support',
      'subscription_management',
      'broadcast_management',
      'platform_analytics',
      'system_configuration'
    ],
    status: 'active',
    isPrimarySuperAdmin: true,
    createdAt: '2025-01-01T00:00:00Z',
    lastLoginAt: '2026-08-01T00:00:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'
  },
  {
    id: 'sa-2',
    name: 'Budi Support Lead',
    email: 'budi.support@bosplatform.com',
    password: 'budisu2026',
    phone: '0813-1122-3344',
    roleTitle: 'Customer Success & Support Specialist',
    permissions: ['customer_support', 'subscription_management'],
    status: 'active',
    isPrimarySuperAdmin: false,
    createdAt: '2026-02-15T09:00:00Z',
    lastLoginAt: '2026-07-30T14:20:00Z'
  },
  {
    id: 'sa-3',
    name: 'Siti Finance Officer',
    email: 'siti.billing@bosplatform.com',
    password: 'siti2026',
    phone: '0815-5566-7788',
    roleTitle: 'Billing & Financial Analyst',
    permissions: ['billing_management', 'platform_analytics'],
    status: 'active',
    isPrimarySuperAdmin: false,
    createdAt: '2026-03-01T10:00:00Z',
    lastLoginAt: '2026-07-28T11:15:00Z'
  }
];

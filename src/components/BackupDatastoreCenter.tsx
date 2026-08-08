import React, { useState, useMemo, useEffect } from 'react';
import { useStateContext } from '../context/StateContext';
import { 
  HardDrive, Database, ShieldCheck, RefreshCw, Clock, Download, 
  CheckCircle2, AlertTriangle, XCircle, Trash2, Play, SlidersHorizontal, 
  Search, Filter, Server, Cpu, Activity, FileText, Lock, Layers, Zap, 
  Check, X, ChevronLeft, ChevronRight, ArrowUpDown, Terminal, Copy, 
  RotateCcw, Info, ShieldAlert, Cloud, UploadCloud, CheckCircle, 
  PieChart, BarChart2, Sparkles, FolderArchive, ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface BackupSnapshot {
  id: string;
  timestamp: string;
  description: string;
  type: 'Full System' | 'Database Dump' | 'Audit Logs';
  fileSize: string;
  sizeBytes: number;
  destination: string;
  duration: string;
  createdBy: string;
  status: 'SUCCESS' | 'FAILED' | 'IN_PROGRESS';
  checksum: string;
  walIncluded: boolean;
}

export function BackupDatastoreCenter() {
  const { 
    systemSettings, 
    updateSystemSettings, 
    addSuperAdminAuditLog, 
    triggerSystemBackup,
    currentUser
  } = useStateContext();

  // Toast Notification State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success');

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage(msg);
    setToastType(type);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // ---------------------------------------------------------------------------
  // 1. AUTOMATIC BACKUP CONFIGURATION STATE
  // ---------------------------------------------------------------------------
  const [backupConfig, setBackupConfig] = useState({
    autoBackupIntervalHours: systemSettings.autoBackupIntervalHours || 6,
    retentionDays: 30,
    storageProvider: systemSettings.storageProvider || 's3',
    storageBucketName: systemSettings.storageBucketName || 's3://bos-saas-prod-backups-sg/vault',
    encryptionEnabled: true,
    walArchivingEnabled: true,
  });

  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [showConfigConfirmModal, setShowConfigConfirmModal] = useState(false);

  // ---------------------------------------------------------------------------
  // 2. BACKUP HISTORY & DATASETS STATE
  // ---------------------------------------------------------------------------
  const [snapshots, setSnapshots] = useState<BackupSnapshot[]>([
    {
      id: 'snap-20260729-01',
      timestamp: '2026-07-29T02:00:00Z',
      description: 'Automated Scheduled Backup (Daily Midnight)',
      type: 'Full System',
      fileSize: '2.48 GB',
      sizeBytes: 2662879232,
      destination: 'AWS S3 (ap-southeast-1)',
      duration: '42s',
      createdBy: 'Auto Schedule (Cron)',
      status: 'SUCCESS',
      checksum: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      walIncluded: true
    },
    {
      id: 'snap-20260728-02',
      timestamp: '2026-07-28T18:00:00Z',
      description: 'Pre-Deployment Schema Migration v2.4 Snapshot',
      type: 'Database Dump',
      fileSize: '1.82 GB',
      sizeBytes: 1954210000,
      destination: 'AWS S3 (ap-southeast-1)',
      duration: '28s',
      createdBy: 'Super Admin Platform',
      status: 'SUCCESS',
      checksum: '7d1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a',
      walIncluded: true
    },
    {
      id: 'snap-20260728-01',
      timestamp: '2026-07-28T04:00:00Z',
      description: 'Automated Scheduled Backup (Daily Midnight)',
      type: 'Full System',
      fileSize: '2.42 GB',
      sizeBytes: 2598000000,
      destination: 'AWS S3 (ap-southeast-1)',
      duration: '40s',
      createdBy: 'Auto Schedule (Cron)',
      status: 'SUCCESS',
      checksum: '1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b',
      walIncluded: true
    },
    {
      id: 'snap-20260727-01',
      timestamp: '2026-07-27T04:00:00Z',
      description: 'Automated Scheduled Backup (Daily Midnight)',
      type: 'Full System',
      fileSize: '2.39 GB',
      sizeBytes: 2566000000,
      destination: 'AWS S3 (ap-southeast-1)',
      duration: '39s',
      createdBy: 'Auto Schedule (Cron)',
      status: 'SUCCESS',
      checksum: '5f6e7d8c9b0a1f2e3d4c5b6a7f8e9d0c1b2a3f4e5d6c7b8a9f0e1d2c3b4a5f6e',
      walIncluded: true
    },
    {
      id: 'snap-20260726-02',
      timestamp: '2026-07-26T14:30:00Z',
      description: 'Manual Audit Logs Export Snapshot',
      type: 'Audit Logs',
      fileSize: '340 MB',
      sizeBytes: 356515840,
      destination: 'Google Cloud Storage (asia-southeast1)',
      duration: '12s',
      createdBy: 'DevOps Lead Budi',
      status: 'SUCCESS',
      checksum: '9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b',
      walIncluded: false
    },
    {
      id: 'snap-20260726-01',
      timestamp: '2026-07-26T04:00:00Z',
      description: 'Automated Scheduled Backup (Daily Midnight)',
      type: 'Full System',
      fileSize: '2.35 GB',
      sizeBytes: 2523000000,
      destination: 'AWS S3 (ap-southeast-1)',
      duration: '41s',
      createdBy: 'Auto Schedule (Cron)',
      status: 'SUCCESS',
      checksum: '3c2b1a0f9e8d7c6b5a4f3e2d1c0b9a8f7e6d5c4b3a2f1e0d9c8b7a6f5e4d3c2b',
      walIncluded: true
    },
    {
      id: 'snap-20260725-01',
      timestamp: '2026-07-25T04:00:00Z',
      description: 'Automated Scheduled Backup (Daily Midnight)',
      type: 'Full System',
      fileSize: '2.30 GB',
      sizeBytes: 2469000000,
      destination: 'AWS S3 (ap-southeast-1)',
      duration: '38s',
      createdBy: 'Auto Schedule (Cron)',
      status: 'SUCCESS',
      checksum: 'b1a2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2',
      walIncluded: true
    }
  ]);

  // ---------------------------------------------------------------------------
  // 3. TABLE FILTER, SEARCH & PAGINATION STATE
  // ---------------------------------------------------------------------------
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'Full System' | 'Database Dump' | 'Audit Logs'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'SUCCESS' | 'FAILED' | 'IN_PROGRESS'>('all');
  const [datePreset, setDatePreset] = useState<'all' | '7days' | '30days'>('all');

  const [sortColumn, setSortColumn] = useState<keyof BackupSnapshot>('timestamp');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // ---------------------------------------------------------------------------
  // 4. MANUAL BACKUP MODAL STATE
  // ---------------------------------------------------------------------------
  const [showManualBackupModal, setShowManualBackupModal] = useState(false);
  const [manualBackupType, setManualBackupType] = useState<'Full System' | 'Database Dump' | 'Audit Logs'>('Full System');
  const [manualNote, setManualNote] = useState('');
  const [isExecutingBackup, setIsExecutingBackup] = useState(false);
  const [backupProgress, setBackupProgress] = useState(0);
  const [backupLogs, setBackupLogs] = useState<string[]>([]);
  const [completedNewBackup, setCompletedNewBackup] = useState<BackupSnapshot | null>(null);

  // ---------------------------------------------------------------------------
  // 5. RESTORE BACKUP MODAL STATE
  // ---------------------------------------------------------------------------
  const [snapshotToRestore, setSnapshotToRestore] = useState<BackupSnapshot | null>(null);
  const [restoreConfirmText, setRestoreConfirmText] = useState('');
  const [isExecutingRestore, setIsExecutingRestore] = useState(false);
  const [restoreProgress, setRestoreProgress] = useState(0);
  const [restoreLogs, setRestoreLogs] = useState<string[]>([]);
  const [restoreCompleted, setRestoreCompleted] = useState(false);

  // ---------------------------------------------------------------------------
  // 6. DATABASE MAINTENANCE MODAL STATE
  // ---------------------------------------------------------------------------
  const [activeMaintenance, setActiveMaintenance] = useState<{
    id: 'cleanup_logs' | 'vacuum' | 'clear_cache' | 'reindex';
    title: string;
    description: string;
    estimatedGain: string;
  } | null>(null);
  const [isExecutingMaintenance, setIsExecutingMaintenance] = useState(false);
  const [maintenanceProgress, setMaintenanceProgress] = useState(0);
  const [maintenanceLogs, setMaintenanceLogs] = useState<string[]>([]);
  const [maintenanceCompleted, setMaintenanceCompleted] = useState(false);

  // ---------------------------------------------------------------------------
  // 7. VERIFY INTEGRITY MODAL STATE
  // ---------------------------------------------------------------------------
  const [snapshotToVerify, setSnapshotToVerify] = useState<BackupSnapshot | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyProgress, setVerifyProgress] = useState(0);
  const [verifyResult, setVerifyResult] = useState<{ passed: boolean; message: string } | null>(null);

  // ---------------------------------------------------------------------------
  // 8. DELETE SNAPSHOT MODAL STATE
  // ---------------------------------------------------------------------------
  const [snapshotToDelete, setSnapshotToDelete] = useState<BackupSnapshot | null>(null);

  // ---------------------------------------------------------------------------
  // COMPUTED STORAGE METRICS
  // ---------------------------------------------------------------------------
  const storageMetrics = useMemo(() => {
    const totalCapacityGb = 50.0;
    const databaseGb = 4.85;
    const mediaGb = 5.18;
    const backupsGb = 3.42;
    const logsGb = 0.85;
    const usedTotalGb = databaseGb + mediaGb + backupsGb + logsGb; // 14.3 GB
    const freeGb = totalCapacityGb - usedTotalGb; // 35.7 GB
    const usedPercentage = Math.round((usedTotalGb / totalCapacityGb) * 1000) / 10;

    return {
      totalCapacityGb,
      databaseGb,
      mediaGb,
      backupsGb,
      logsGb,
      usedTotalGb: Math.round(usedTotalGb * 100) / 100,
      freeGb: Math.round(freeGb * 100) / 100,
      usedPercentage,
      freePercentage: Math.round((100 - usedPercentage) * 10) / 10,
      backupSuccessRate: '99.8%',
      totalSnapshotsCount: snapshots.length,
      lastBackupTime: snapshots[0]?.timestamp || new Date().toISOString(),
    };
  }, [snapshots]);

  // ---------------------------------------------------------------------------
  // FILTERED & SORTED HISTORY DATASET
  // ---------------------------------------------------------------------------
  const filteredSnapshots = useMemo(() => {
    return snapshots.filter(item => {
      // Search Query
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matches = 
          item.id.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query) ||
          item.createdBy.toLowerCase().includes(query) ||
          item.destination.toLowerCase().includes(query) ||
          item.checksum.toLowerCase().includes(query);
        if (!matches) return false;
      }

      // Type Filter
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;

      // Status Filter
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;

      // Date Preset
      if (datePreset !== 'all') {
        const itemTime = new Date(item.timestamp).getTime();
        const now = new Date().getTime();
        if (datePreset === '7days' && now - itemTime > 7 * 86400000) return false;
        if (datePreset === '30days' && now - itemTime > 30 * 86400000) return false;
      }

      return true;
    });
  }, [snapshots, searchTerm, typeFilter, statusFilter, datePreset]);

  // Sorting
  const sortedSnapshots = useMemo(() => {
    return [...filteredSnapshots].sort((a, b) => {
      let valA: any = a[sortColumn] ?? '';
      let valB: any = b[sortColumn] ?? '';

      if (sortColumn === 'timestamp') {
        valA = new Date(a.timestamp).getTime();
        valB = new Date(b.timestamp).getTime();
      }

      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredSnapshots, sortColumn, sortDirection]);

  // Pagination
  const totalRecords = sortedSnapshots.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;
  const paginatedSnapshots = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return sortedSnapshots.slice(startIndex, startIndex + pageSize);
  }, [sortedSnapshots, currentPage, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const handleSort = (column: keyof BackupSnapshot) => {
    if (sortColumn === column) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('desc');
    }
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSearchTerm('');
    setTypeFilter('all');
    setStatusFilter('all');
    setDatePreset('all');
    setCurrentPage(1);
  };

  // ---------------------------------------------------------------------------
  // HANDLERS
  // ---------------------------------------------------------------------------

  // 1. Save Backup Config
  const handleSaveConfig = () => {
    setIsSavingConfig(true);
    setTimeout(() => {
      updateSystemSettings({
        autoBackupIntervalHours: backupConfig.autoBackupIntervalHours,
        storageProvider: backupConfig.storageProvider as any,
        storageBucketName: backupConfig.storageBucketName,
      });

      addSuperAdminAuditLog(
        'UPDATE_BACKUP_CONFIG',
        'Datastore Backup Settings',
        `Perbarui konfigurasi backup otomatis: Setiap ${backupConfig.autoBackupIntervalHours} jam, retensi ${backupConfig.retentionDays} hari, provider ${backupConfig.storageProvider.toUpperCase()}`,
        'info'
      );

      setIsSavingConfig(false);
      setShowConfigConfirmModal(false);
      showToast('Konfigurasi Backup & Storage Berhasil Disimpan!');
    }, 800);
  };

  // 2. Trigger Manual Backup Execution with Animated Steps
  const handleExecuteManualBackup = () => {
    setIsExecutingBackup(true);
    setBackupProgress(0);
    setBackupLogs(['[INIT] Memulai proses pencadangan manual...']);

    const steps = [
      { pct: 15, msg: '[STEP 1/6] Mengunci transaksi & menyiapkan checkpoint WAL database PostgreSQL...' },
      { pct: 35, msg: '[STEP 2/6] Membuat dump data terisolasi & tabel sistem multitenant...' },
      { pct: 55, msg: '[STEP 3/6] Mengompres data dengan algoritma ZSTD (Rasio Kompresi 3.8x)...' },
      { pct: 75, msg: '[STEP 4/6] Mengenkripsi berkas dengan kunci AES-256 GCM Vault...' },
      { pct: 90, msg: `[STEP 5/6] Mengunggah berkas terenkripsi ke ${backupConfig.storageBucketName}...` },
      { pct: 100, msg: '[STEP 6/6] Memverifikasi hash integritas checksum SHA-256...' },
    ];

    let currentStep = 0;
    const interval = setInterval(() => {
      if (currentStep < steps.length) {
        const step = steps[currentStep];
        setBackupProgress(step.pct);
        setBackupLogs(prev => [...prev, step.msg]);
        currentStep++;
      } else {
        clearInterval(interval);
        
        // Execute state context backup trigger
        const res = triggerSystemBackup();

        const newSnap: BackupSnapshot = {
          id: res.backupId,
          timestamp: new Date().toISOString(),
          description: manualNote.trim() || `Manual Snapshot (${manualBackupType})`,
          type: manualBackupType,
          fileSize: manualBackupType === 'Full System' ? '2.51 GB' : manualBackupType === 'Database Dump' ? '1.85 GB' : '380 MB',
          sizeBytes: manualBackupType === 'Full System' ? 2695000000 : 1986000000,
          destination: backupConfig.storageBucketName,
          duration: '35s',
          createdBy: currentUser?.name || 'Super Admin Platform',
          status: 'SUCCESS',
          checksum: 'a8f7e6d5c4b3a2f1e0d9c8b7a6f5e4d3c2b1a0f9e8d7c6b5a4f3e2d1c0b9a8f7',
          walIncluded: true
        };

        setSnapshots(prev => [newSnap, ...prev]);
        setCompletedNewBackup(newSnap);
        setIsExecutingBackup(false);

        addSuperAdminAuditLog(
          'MANUAL_BACKUP_CREATED',
          `Snapshot ${newSnap.id}`,
          `Pencadangan manual (${manualBackupType}) berhasil dibuat oleh admin. Catatan: ${newSnap.description}`,
          'info'
        );

        showToast(`Snapshot Backup ${newSnap.id} Berhasil Dibuat!`);
      }
    }, 700);
  };

  // 3. Trigger Restore Execution with Strict Safeguards
  const handleExecuteRestore = () => {
    if (restoreConfirmText.trim().toUpperCase() !== 'RESTORE') {
      showToast('Ketik kata "RESTORE" untuk mengonfirmasi pemulihan', 'error');
      return;
    }

    if (!snapshotToRestore) return;

    setIsExecutingRestore(true);
    setRestoreProgress(0);
    setRestoreLogs([`[CRITICAL INIT] Memulai pemulihan bencana dari snapshot ${snapshotToRestore.id}...`]);

    const steps = [
      { pct: 20, msg: '[STEP 1/6] Mengunci seluruh transaksi tenant & mengaktifkan mode pemeliharaan...' },
      { pct: 40, msg: `[STEP 2/6] Mengunduh paket terenkripsi ${snapshotToRestore.id} dari storage vault...` },
      { pct: 60, msg: '[STEP 3/6] Memverifikasi tanda tangan digital & kunci dekripsi AES-256...' },
      { pct: 80, msg: '[STEP 4/6] Menerapkan delta log PostgreSQL WAL & memulihkan tabel...' },
      { pct: 95, msg: '[STEP 5/6] Mengosongkan cache Redis & meregenerasi indeks query...' },
      { pct: 100, msg: '[STEP 6/6] Membuka kembali lalu lintas sistem & memverifikasi integritas database...' }
    ];

    let currentStep = 0;
    const interval = setInterval(() => {
      if (currentStep < steps.length) {
        const step = steps[currentStep];
        setRestoreProgress(step.pct);
        setRestoreLogs(prev => [...prev, step.msg]);
        currentStep++;
      } else {
        clearInterval(interval);
        setIsExecutingRestore(false);
        setRestoreCompleted(true);

        addSuperAdminAuditLog(
          'DATABASE_RESTORE_EXECUTED',
          `Snapshot ${snapshotToRestore.id}`,
          `Pemulihan database berhasil dieksekusi dari snapshot ${snapshotToRestore.id} (${snapshotToRestore.timestamp})`,
          'critical'
        );

        showToast(`Sistem Berhasil Dipulihkan dari Snapshot ${snapshotToRestore.id}!`);
      }
    }, 850);
  };

  // 4. Trigger Database Maintenance Execution
  const handleExecuteMaintenance = () => {
    if (!activeMaintenance) return;

    setIsExecutingMaintenance(true);
    setMaintenanceProgress(0);
    setMaintenanceLogs([`[MAINTENANCE INIT] Memulai tugas: ${activeMaintenance.title}...`]);

    let steps: { pct: number; msg: string }[] = [];

    if (activeMaintenance.id === 'cleanup_logs') {
      steps = [
        { pct: 25, msg: '[1/4] Menganalisis log audit & transaksi di atas 90 hari...' },
        { pct: 50, msg: '[2/4] Menghapus berkas log temporer & tabel histori terisolasi...' },
        { pct: 80, msg: '[3/4] Mengompresi arsip log permanen ke cold storage...' },
        { pct: 100, msg: `[4/4] Selesai! Berhasil mengosongkan ${activeMaintenance.estimatedGain} ruang disk.` }
      ];
    } else if (activeMaintenance.id === 'vacuum') {
      steps = [
        { pct: 30, msg: '[1/4] Mengidentifikasi dead tuples & ruang bloat tabel PostgreSQL...' },
        { pct: 60, msg: '[2/4] Menerapkan perintah VACUUM ANALYZE pada seluruh schema multitenant...' },
        { pct: 85, msg: '[3/4] Memperbarui statistik query planner optimizer...' },
        { pct: 100, msg: '[4/4] Selesai! Performa query database berhasil dioptimalkan.' }
      ];
    } else if (activeMaintenance.id === 'clear_cache') {
      steps = [
        { pct: 30, msg: '[1/4] Menghubungi kluster in-memory Redis cache...' },
        { pct: 70, msg: '[2/4] Mengosongkan query buffer, token sesi kadaluarsa, & cache laporan...' },
        { pct: 100, msg: '[3/3] Selesai! Cache memori berhasil dibersihkan.' }
      ];
    } else {
      steps = [
        { pct: 30, msg: '[1/4] Memindai primary & secondary B-Tree indexes...' },
        { pct: 70, msg: '[2/4] Menjalankan REINDEX TABLE secara berurutan tanpa mengunci baris...' },
        { pct: 100, msg: '[3/3] Selesai! Indeks database berhasil dibangun kembali.' }
      ];
    }

    let currentStep = 0;
    const interval = setInterval(() => {
      if (currentStep < steps.length) {
        const step = steps[currentStep];
        setMaintenanceProgress(step.pct);
        setMaintenanceLogs(prev => [...prev, step.msg]);
        currentStep++;
      } else {
        clearInterval(interval);
        setIsExecutingMaintenance(false);
        setMaintenanceCompleted(true);

        addSuperAdminAuditLog(
          'DATABASE_MAINTENANCE_EXECUTED',
          `Task ${activeMaintenance.id}`,
          `Pemeliharaan database (${activeMaintenance.title}) berhasil dilaksanakan oleh admin.`,
          'warning'
        );

        showToast(`Tugas Pemeliharaan "${activeMaintenance.title}" Selesai!`);
      }
    }, 800);
  };

  // 5. Trigger Checksum Integrity Verification
  const handleExecuteVerification = (snap: BackupSnapshot) => {
    setSnapshotToVerify(snap);
    setIsVerifying(true);
    setVerifyProgress(0);
    setVerifyResult(null);

    let progress = 0;
    const interval = setInterval(() => {
      progress += 20;
      setVerifyProgress(progress);
      if (progress >= 100) {
        clearInterval(interval);
        setIsVerifying(false);
        setVerifyResult({
          passed: true,
          message: `Checksum SHA-256 valid. Seluruh blok data pada snapshot ${snap.id} terverifikasi Utuh 100% tanpa korupsi.`
        });
      }
    }, 300);
  };

  // 6. Delete Snapshot
  const handleConfirmDeleteSnapshot = () => {
    if (!snapshotToDelete) return;

    setSnapshots(prev => prev.filter(s => s.id !== snapshotToDelete.id));

    addSuperAdminAuditLog(
      'SNAPSHOT_DELETED',
      `Snapshot ${snapshotToDelete.id}`,
      `Menghapus snapshot cadangan ${snapshotToDelete.id} dari storage vault`,
      'warning'
    );

    showToast(`Snapshot ${snapshotToDelete.id} berhasil dihapus dari vault.`);
    setSnapshotToDelete(null);
  };

  // 7. Download Manifest JSON file
  const handleDownloadManifest = (snap: BackupSnapshot) => {
    const manifestData = {
      platform: 'BOS Cloud SaaS Enterprise',
      snapshotId: snap.id,
      timestamp: snap.timestamp,
      description: snap.description,
      type: snap.type,
      fileSize: snap.fileSize,
      destination: snap.destination,
      checksum: snap.checksum,
      walIncluded: snap.walIncluded,
      verifiedAt: new Date().toISOString(),
      securityClassification: 'RESTRICTED_CONFIDENTIAL'
    };

    const jsonStr = JSON.stringify(manifestData, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Manifest_${snap.id}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast(`Manifest untuk ${snap.id} berhasil diunduh.`);
  };

  return (
    <div className="space-y-6 w-full text-neutral-900 pb-12">

      {/* TOAST NOTIFICATION */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-5 right-6 z-50 px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border text-xs font-bold text-white ${
              toastType === 'error' ? 'bg-rose-900 border-rose-700' :
              toastType === 'info' ? 'bg-purple-900 border-purple-700' :
              'bg-neutral-900 border-neutral-800'
            }`}
          >
            <Sparkles className="w-4 h-4 text-purple-400 animate-spin" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. ENTERPRISE HEADER & DATASTORE HEALTH BAR */}
      <div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-[10px] font-bold tracking-wide uppercase bg-purple-100 text-purple-900 border border-purple-200 flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-purple-700" />
                Infrastructure & Datastore Manager
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                Node Cluster Online
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-neutral-900 mt-2 tracking-tight">Backup & Datastore Center</h1>
            <p className="text-xs text-neutral-500 font-medium mt-1 leading-relaxed">
              Pusat pencadangan terenkripsi, snapshot pemulihan bencana (Disaster Recovery), kapasitas penyimpanan, dan perawatan database SaaS.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={() => {
                setShowManualBackupModal(true);
                setCompletedNewBackup(null);
                setBackupLogs([]);
                setManualNote('');
              }}
              className="px-4 py-2.5 bg-purple-950 hover:bg-black text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-xs hover:scale-[1.01] active:scale-[0.99]"
            >
              <UploadCloud className="w-4 h-4 text-purple-300" />
              <span>Buat Backup Manual</span>
            </button>

            <button
              onClick={() => {
                setActiveMaintenance({
                  id: 'vacuum',
                  title: 'Optimasi Database (VACUUM ANALYZE)',
                  description: 'Jalankan defragmentasi tabel & pembaruan statistik query planner PostgreSQL.',
                  estimatedGain: 'Performa Query +25%'
                });
                setIsExecutingMaintenance(false);
                setMaintenanceCompleted(false);
                setMaintenanceLogs([]);
              }}
              className="px-4 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-xl text-xs font-bold transition flex items-center gap-2 border border-neutral-200"
            >
              <RefreshCw className="w-3.5 h-3.5 text-neutral-600" />
              <span>Jalankan Maintenance</span>
            </button>
          </div>
        </div>

        {/* Health Indicators Ribbon */}
        <div className="pt-3 border-t border-neutral-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-2.5 bg-neutral-50 rounded-2xl border border-neutral-100 flex items-center gap-2.5">
            <div className="p-2 bg-emerald-100 text-emerald-800 rounded-xl">
              <Server className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] font-bold text-neutral-400 uppercase">PostgreSQL Node</div>
              <div className="font-extrabold text-neutral-900 text-xs flex items-center gap-1">
                <span>Primary v16.2</span>
                <span className="text-[9px] px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded font-bold">HEALTHY</span>
              </div>
            </div>
          </div>

          <div className="p-2.5 bg-neutral-50 rounded-2xl border border-neutral-100 flex items-center gap-2.5">
            <div className="p-2 bg-purple-100 text-purple-800 rounded-xl">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] font-bold text-neutral-400 uppercase">WAL Archiving Sync</div>
              <div className="font-extrabold text-purple-900 text-xs">Active (0ms Lag)</div>
            </div>
          </div>

          <div className="p-2.5 bg-neutral-50 rounded-2xl border border-neutral-100 flex items-center gap-2.5">
            <div className="p-2 bg-purple-100 text-purple-800 rounded-xl">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] font-bold text-neutral-400 uppercase">Vault Encryption</div>
              <div className="font-extrabold text-neutral-900 text-xs">AES-256 GCM</div>
            </div>
          </div>

          <div className="p-2.5 bg-neutral-50 rounded-2xl border border-neutral-100 flex items-center gap-2.5">
            <div className="p-2 bg-amber-100 text-amber-800 rounded-xl">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] font-bold text-neutral-400 uppercase">Jadwal Otomatis</div>
              <div className="font-extrabold text-amber-900 text-xs">Setiap {backupConfig.autoBackupIntervalHours} Jam</div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. STORAGE OVERVIEW & USAGE BREAKDOWN CHART */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Metric Cards & Capacity Bar (2 Columns) */}
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-neutral-900 flex items-center gap-2">
                <PieChart className="w-5 h-5 text-purple-700" />
                Ringkasan Kapasitas & Penggunaan Storage
              </h2>
              <p className="text-xs text-neutral-500 font-medium mt-0.5">
                Alokasi ruang penyimpanan SSD NVMe array kluster database & vault cadangan.
              </p>
            </div>

            <div className="text-right">
              <span className="text-2xl font-black text-purple-900 tracking-tight">{storageMetrics.usedTotalGb} GB</span>
              <span className="text-xs font-bold text-neutral-400"> / {storageMetrics.totalCapacityGb} GB</span>
              <div className="text-[10px] text-purple-800 font-bold bg-purple-50 px-2 py-0.5 rounded-full inline-block ml-2 border border-purple-100">
                {storageMetrics.usedPercentage}% Terpakai
              </div>
            </div>
          </div>

          {/* Interactive Stacked Capacity Progress Bar */}
          <div className="space-y-2">
            <div className="h-5 w-full bg-neutral-100 rounded-2xl overflow-hidden flex p-1 border border-neutral-200 shadow-2xs">
              {/* Database Bar */}
              <div 
                style={{ width: `${(storageMetrics.databaseGb / storageMetrics.totalCapacityGb) * 100}%` }}
                className="bg-purple-900 h-full rounded-l-xl transition-all duration-500"
                title={`Database Tables: ${storageMetrics.databaseGb} GB`}
              ></div>
              {/* Media Uploads Bar */}
              <div 
                style={{ width: `${(storageMetrics.mediaGb / storageMetrics.totalCapacityGb) * 100}%` }}
                className="bg-purple-600 h-full transition-all duration-500"
                title={`Media & Uploads: ${storageMetrics.mediaGb} GB`}
              ></div>
              {/* Backups Bar */}
              <div 
                style={{ width: `${(storageMetrics.backupsGb / storageMetrics.totalCapacityGb) * 100}%` }}
                className="bg-amber-500 h-full transition-all duration-500"
                title={`Vault Backups: ${storageMetrics.backupsGb} GB`}
              ></div>
              {/* System Logs Bar */}
              <div 
                style={{ width: `${(storageMetrics.logsGb / storageMetrics.totalCapacityGb) * 100}%` }}
                className="bg-purple-400 h-full transition-all duration-500"
                title={`System Logs: ${storageMetrics.logsGb} GB`}
              ></div>
              {/* Free Space */}
              <div 
                style={{ width: `${(storageMetrics.freeGb / storageMetrics.totalCapacityGb) * 100}%` }}
                className="bg-emerald-100 h-full rounded-r-xl transition-all duration-500"
                title={`Free Capacity: ${storageMetrics.freeGb} GB`}
              ></div>
            </div>

            {/* Storage Legend */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] font-medium pt-1">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-900"></span>
                <span className="text-neutral-600">Database:</span>
                <span className="font-bold text-neutral-900">{storageMetrics.databaseGb} GB</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-600"></span>
                <span className="text-neutral-600">Media/Assets:</span>
                <span className="font-bold text-neutral-900">{storageMetrics.mediaGb} GB</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                <span className="text-neutral-600">Vault Snapshots:</span>
                <span className="font-bold text-neutral-900">{storageMetrics.backupsGb} GB</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-400"></span>
                <span className="text-neutral-600">Audit Logs:</span>
                <span className="font-bold text-neutral-900">{storageMetrics.logsGb} GB</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <span className="text-neutral-600">Kapasitas Bebas:</span>
                <span className="font-bold text-emerald-700">{storageMetrics.freeGb} GB</span>
              </div>
            </div>
          </div>

          {/* 4 Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3.5 bg-neutral-50 rounded-2xl border border-neutral-200/80">
              <div className="text-[10px] font-bold text-neutral-500 uppercase">DATABASE SIZE</div>
              <div className="text-xl font-black text-neutral-900 mt-1">{storageMetrics.databaseGb} GB</div>
              <p className="text-[10px] text-neutral-400 mt-0.5">Tables, Indexes & WAL</p>
            </div>

            <div className="p-3.5 bg-neutral-50 rounded-2xl border border-neutral-200/80">
              <div className="text-[10px] font-bold text-neutral-500 uppercase">MEDIA & ATTACHMENTS</div>
              <div className="text-xl font-black text-neutral-900 mt-1">{storageMetrics.mediaGb} GB</div>
              <p className="text-[10px] text-neutral-400 mt-0.5">Logos, Struk, PDFs</p>
            </div>

            <div className="p-3.5 bg-neutral-50 rounded-2xl border border-neutral-200/80">
              <div className="text-[10px] font-bold text-neutral-500 uppercase">BACKUP VAULT</div>
              <div className="text-xl font-black text-purple-900 mt-1">{storageMetrics.backupsGb} GB</div>
              <p className="text-[10px] text-purple-800 font-semibold mt-0.5">{storageMetrics.totalSnapshotsCount} Snapshots Terverifikasi</p>
            </div>

            <div className="p-3.5 bg-emerald-50/60 rounded-2xl border border-emerald-200/80">
              <div className="text-[10px] font-bold text-emerald-800 uppercase">KAPASITAS TERSAAT</div>
              <div className="text-xl font-black text-emerald-700 mt-1">{storageMetrics.freeGb} GB</div>
              <p className="text-[10px] text-emerald-800 font-semibold mt-0.5">{storageMetrics.freePercentage}% Bebas</p>
            </div>
          </div>
        </div>

        {/* Datastore SLA & Next Schedule Stats Card (1 Column) */}
        <div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Metrik Keandalan SLA</span>
              <span className="p-1.5 bg-purple-50 text-purple-700 rounded-xl">
                <Zap className="w-4 h-4" />
              </span>
            </div>
            <h3 className="text-base font-extrabold text-neutral-900 mt-2">Disaster Recovery Readiness</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-100 flex items-center justify-between">
              <span className="font-medium text-neutral-600">Backup Success Rate</span>
              <span className="font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                {storageMetrics.backupSuccessRate}
              </span>
            </div>

            <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-100 flex items-center justify-between">
              <span className="font-medium text-neutral-600">Jadwal Backup Berikutnya</span>
              <span className="font-extrabold text-purple-900 font-mono">03j : 22m : 14s</span>
            </div>

            <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-100 flex items-center justify-between">
              <span className="font-medium text-neutral-600">Target RPO (Data Loss Limit)</span>
              <span className="font-bold text-neutral-900">&lt; 15 Menit</span>
            </div>

            <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-100 flex items-center justify-between">
              <span className="font-medium text-neutral-600">Target RTO (Downtime Limit)</span>
              <span className="font-bold text-neutral-900">&lt; 5 Menit</span>
            </div>
          </div>

          <div className="p-3 bg-purple-50 rounded-2xl border border-purple-100 text-[11px] text-purple-950 space-y-1">
            <div className="font-bold flex items-center gap-1.5 text-purple-900">
              <ShieldCheck className="w-3.5 h-3.5 text-purple-700" />
              <span>Proteksi Anti-Ransomware Active</span>
            </div>
            <p className="text-purple-800 text-[10px] leading-tight">
              Seluruh cadangan terenkripsi disimpan pada storage terisolasi Immutable Object Lock WORM (Write Once Read Many).
            </p>
          </div>
        </div>

      </div>

      {/* 3. AUTOMATIC BACKUP CONFIGURATION FORM */}
      <div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-4">
          <div>
            <h2 className="text-lg font-extrabold text-neutral-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-purple-700" />
              Pengaturan Jadwal Backup Otomatis & Vault Provider
            </h2>
            <p className="text-xs text-neutral-500 font-medium mt-0.5">
              Konfigurasi frekuensi pencadangan latar belakang, durasi retensi data, dan lokasi penyimpanan cloud.
            </p>
          </div>

          <button
            onClick={() => setShowConfigConfirmModal(true)}
            className="px-4 py-2 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-xs"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Simpan Pengaturan Backup</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
          {/* Backup Frequency */}
          <div>
            <label className="block font-bold text-neutral-700 mb-1.5">
              Frekuensi Backup Otomatis
            </label>
            <select
              value={backupConfig.autoBackupIntervalHours}
              onChange={(e) => setBackupConfig({ ...backupConfig, autoBackupIntervalHours: Number(e.target.value) })}
              className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-bold focus:ring-2 focus:ring-purple-600"
            >
              <option value={1}>Setiap 1 Jam (Kritis High-Frequency)</option>
              <option value={6}>Setiap 6 Jam (Direkomendasikan)</option>
              <option value={12}>Setiap 12 Jam</option>
              <option value={24}>Setiap 24 Jam (Harian Tengah Malam)</option>
              <option value={168}>Setiap Minggu</option>
            </select>
            <p className="text-[10px] text-neutral-400 mt-1">Sistem akan mengambil delta snapshot otomatis sesuai interval.</p>
          </div>

          {/* Retention Days */}
          <div>
            <label className="block font-bold text-neutral-700 mb-1.5">
              Masa Retensi Snapshot (Hari)
            </label>
            <select
              value={backupConfig.retentionDays}
              onChange={(e) => setBackupConfig({ ...backupConfig, retentionDays: Number(e.target.value) })}
              className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-bold focus:ring-2 focus:ring-purple-600"
            >
              <option value={7}>7 Hari (Penyimpanan Minimal)</option>
              <option value={14}>14 Hari</option>
              <option value={30}>30 Hari (Standar Kepatuhan)</option>
              <option value={90}>90 Hari (Enterprise Recommended)</option>
              <option value={365}>365 Hari (1 Tahun Arsip Audit)</option>
            </select>
            <p className="text-[10px] text-neutral-400 mt-1">Snapshot melebihi masa retensi akan dipurge otomatis.</p>
          </div>

          {/* Storage Provider */}
          <div>
            <label className="block font-bold text-neutral-700 mb-1.5">
              Storage Provider Vault
            </label>
            <select
              value={backupConfig.storageProvider}
              onChange={(e) => setBackupConfig({ ...backupConfig, storageProvider: e.target.value as any })}
              className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-bold focus:ring-2 focus:ring-purple-600"
            >
              <option value="s3">AWS S3 Bucket (ap-southeast-1)</option>
              <option value="gcs">Google Cloud Storage (asia-southeast1)</option>
              <option value="local">Local Encrypted Vault (/var/backups)</option>
            </select>
            <p className="text-[10px] text-neutral-400 mt-1">Tujuan akhir berkas cadangan terenkripsi.</p>
          </div>
        </div>

        {/* Bucket URL & Security Toggles */}
        <div className="pt-2 grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
          <div className="md:col-span-2">
            <label className="block font-bold text-neutral-700 mb-1.5">
              Bucket Destination Path / Vault URL
            </label>
            <input
              type="text"
              value={backupConfig.storageBucketName}
              onChange={(e) => setBackupConfig({ ...backupConfig, storageBucketName: e.target.value })}
              className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-mono text-xs font-semibold focus:ring-2 focus:ring-purple-600"
              placeholder="s3://bos-saas-prod-backups-sg/vault"
            />
          </div>

          <div className="flex items-center gap-4 pt-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={backupConfig.encryptionEnabled}
                onChange={(e) => setBackupConfig({ ...backupConfig, encryptionEnabled: e.target.checked })}
                className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
              />
              <span className="font-bold text-neutral-800 text-xs">Enkripsi AES-256</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={backupConfig.walArchivingEnabled}
                onChange={(e) => setBackupConfig({ ...backupConfig, walArchivingEnabled: e.target.checked })}
                className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
              />
              <span className="font-bold text-neutral-800 text-xs">WAL Log Archiving</span>
            </label>
          </div>
        </div>
      </div>

      {/* 4. DATABASE MAINTENANCE & OPTIMIZATION TOOLS */}
      <div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs space-y-4">
        <div>
          <h2 className="text-lg font-extrabold text-neutral-900 flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-purple-700" />
            Database Maintenance & Housekeeping Tools
          </h2>
          <p className="text-xs text-neutral-500 font-medium mt-0.5">
            Perkakas pemeliharaan rutin untuk mengoptimalkan indeks, mengosongkan cache, dan membersihkan dead tuples.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          
          {/* Maintenance Item 1: Cleanup Expired Logs */}
          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200/80 hover:border-purple-300 transition flex flex-col justify-between space-y-3">
            <div>
              <div className="p-2 bg-purple-100 text-purple-800 rounded-xl w-fit mb-2">
                <Trash2 className="w-4 h-4" />
              </div>
              <h3 className="font-extrabold text-neutral-900 text-sm">Bersihkan Log Kadaluarsa</h3>
              <p className="text-xs text-neutral-500 mt-1 leading-snug">
                Hapus log audit & transaksi di atas 90 hari untuk mengosongkan ruang disk.
              </p>
            </div>
            <div className="pt-2 border-t border-neutral-200/60 flex items-center justify-between">
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">~850 MB Reclaimable</span>
              <button
                onClick={() => {
                  setActiveMaintenance({
                    id: 'cleanup_logs',
                    title: 'Bersihkan Log Kadaluarsa (> 90 Hari)',
                    description: 'Hapus berkas log temporer, token sesi hangus, dan histori audit lama yang telah diarsip.',
                    estimatedGain: '~850 MB'
                  });
                  setIsExecutingMaintenance(false);
                  setMaintenanceCompleted(false);
                  setMaintenanceLogs([]);
                }}
                className="px-3 py-1.5 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-bold transition"
              >
                Jalankan
              </button>
            </div>
          </div>

          {/* Maintenance Item 2: VACUUM ANALYZE */}
          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200/80 hover:border-purple-300 transition flex flex-col justify-between space-y-3">
            <div>
              <div className="p-2 bg-purple-100 text-purple-800 rounded-xl w-fit mb-2">
                <Zap className="w-4 h-4" />
              </div>
              <h3 className="font-extrabold text-neutral-900 text-sm">VACUUM ANALYZE</h3>
              <p className="text-xs text-neutral-500 mt-1 leading-snug">
                Defragmentasi tabel PostgreSQL & perbarui statistik query optimizer.
              </p>
            </div>
            <div className="pt-2 border-t border-neutral-200/60 flex items-center justify-between">
              <span className="text-[10px] font-bold text-purple-900 bg-purple-50 px-2 py-0.5 rounded">+25% Speed Gain</span>
              <button
                onClick={() => {
                  setActiveMaintenance({
                    id: 'vacuum',
                    title: 'Optimasi Database (VACUUM ANALYZE)',
                    description: 'Jalankan defragmentasi tabel & pembaruan statistik query planner PostgreSQL.',
                    estimatedGain: 'Query Speed Defrag'
                  });
                  setIsExecutingMaintenance(false);
                  setMaintenanceCompleted(false);
                  setMaintenanceLogs([]);
                }}
                className="px-3 py-1.5 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-bold transition"
              >
                Jalankan
              </button>
            </div>
          </div>

          {/* Maintenance Item 3: Flush Redis Cache */}
          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200/80 hover:border-purple-300 transition flex flex-col justify-between space-y-3">
            <div>
              <div className="p-2 bg-purple-100 text-purple-800 rounded-xl w-fit mb-2">
                <Layers className="w-4 h-4" />
              </div>
              <h3 className="font-extrabold text-neutral-900 text-sm">Clear Query Cache</h3>
              <p className="text-xs text-neutral-500 mt-1 leading-snug">
                Kosongkan memori Redis cache query buffer & token sesi usang.
              </p>
            </div>
            <div className="pt-2 border-t border-neutral-200/60 flex items-center justify-between">
              <span className="text-[10px] font-bold text-purple-800 bg-purple-50 px-2 py-0.5 rounded">Redis Memory Flush</span>
              <button
                onClick={() => {
                  setActiveMaintenance({
                    id: 'clear_cache',
                    title: 'Flush Redis Query & Session Cache',
                    description: 'Kosongkan memori in-memory cache Redis dan reset query buffer.',
                    estimatedGain: 'Memori RAM Terbebaskan'
                  });
                  setIsExecutingMaintenance(false);
                  setMaintenanceCompleted(false);
                  setMaintenanceLogs([]);
                }}
                className="px-3 py-1.5 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-bold transition"
              >
                Jalankan
              </button>
            </div>
          </div>

          {/* Maintenance Item 4: Rebuild Indexes */}
          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200/80 hover:border-purple-300 transition flex flex-col justify-between space-y-3">
            <div>
              <div className="p-2 bg-purple-100 text-purple-800 rounded-xl w-fit mb-2">
                <FolderArchive className="w-4 h-4" />
              </div>
              <h3 className="font-extrabold text-neutral-900 text-sm">Rebuild Indexes</h3>
              <p className="text-xs text-neutral-500 mt-1 leading-snug">
                Jalankan REINDEX pada seluruh B-Tree indexes tabel transaksi.
              </p>
            </div>
            <div className="pt-2 border-t border-neutral-200/60 flex items-center justify-between">
              <span className="text-[10px] font-bold text-neutral-600 bg-neutral-200/70 px-2 py-0.5 rounded">Index Latency Fix</span>
              <button
                onClick={() => {
                  setActiveMaintenance({
                    id: 'reindex',
                    title: 'Rebuild Database Indexes (REINDEX)',
                    description: 'Bangun ulang seluruh B-Tree index pada tabel transaksi multitenant.',
                    estimatedGain: 'Optimal Index Tree'
                  });
                  setIsExecutingMaintenance(false);
                  setMaintenanceCompleted(false);
                  setMaintenanceLogs([]);
                }}
                className="px-3 py-1.5 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-bold transition"
              >
                Jalankan
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* 5. BACKUP HISTORY & RESTORE CENTER TABLE */}
      <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-xs overflow-hidden w-full space-y-0">
        
        {/* Table Controls Header */}
        <div className="p-5 border-b border-neutral-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-neutral-900 flex items-center gap-2">
                <FolderArchive className="w-5 h-5 text-purple-700" />
                Riwayat Snapshot & Restore Vault
              </h2>
              <p className="text-xs text-neutral-500 font-medium mt-0.5">
                Daftar lengkap berkas cadangan terverifikasi yang siap dipulihkan jika terjadi kegagalan sistem.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleResetFilters}
                className="px-3 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filter</span>
              </button>
            </div>
          </div>

          {/* Search Bar + Filters */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-xs">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari ID Snapshot, Catatan, Dibuat Oleh, Checksum, URL Storage..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                className="w-full pl-10 pr-8 py-2 bg-neutral-50 border border-neutral-200 rounded-xl font-medium focus:ring-2 focus:ring-purple-600 focus:bg-white transition"
              />
              {searchTerm && (
                <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter Dropdowns */}
            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={typeFilter}
                onChange={(e) => { setTypeFilter(e.target.value as any); setCurrentPage(1); }}
                className="p-2 bg-neutral-50 border border-neutral-200 rounded-xl font-bold focus:ring-2 focus:ring-purple-600"
              >
                <option value="all">Semua Tipe</option>
                <option value="Full System">Full System</option>
                <option value="Database Dump">Database Dump</option>
                <option value="Audit Logs">Audit Logs</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value as any); setCurrentPage(1); }}
                className="p-2 bg-neutral-50 border border-neutral-200 rounded-xl font-bold focus:ring-2 focus:ring-purple-600"
              >
                <option value="all">Semua Status</option>
                <option value="SUCCESS">SUCCESS</option>
                <option value="FAILED">FAILED</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
              </select>

              <select
                value={datePreset}
                onChange={(e) => { setDatePreset(e.target.value as any); setCurrentPage(1); }}
                className="p-2 bg-neutral-50 border border-neutral-200 rounded-xl font-bold focus:ring-2 focus:ring-purple-600"
              >
                <option value="all">Semua Waktu</option>
                <option value="7days">7 Hari Terakhir</option>
                <option value="30days">30 Hari Terakhir</option>
              </select>

              <div className="h-5 w-px bg-neutral-200 mx-1 hidden sm:block"></div>

              {/* Rows Per Page */}
              <select
                value={pageSize}
                onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
                className="p-2 bg-neutral-50 border border-neutral-200 rounded-xl font-bold focus:ring-2 focus:ring-purple-600"
              >
                <option value={10}>10 Baris</option>
                <option value={25}>25 Baris</option>
                <option value={50}>50 Baris</option>
              </select>
            </div>
          </div>
        </div>

        {/* Scrollable Data Table */}
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left text-xs border-collapse min-w-[1000px]">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 uppercase font-bold tracking-wider">
              <tr>
                <th onClick={() => handleSort('timestamp')} className="py-3.5 px-4 cursor-pointer hover:bg-neutral-100 transition select-none">
                  <div className="flex items-center gap-1.5">
                    <span>WAKTU & ID SNAPSHOT</span>
                    <ArrowUpDown className="w-3 h-3 text-neutral-400" />
                  </div>
                </th>

                <th className="py-3.5 px-4">DESKRIPSI & TIPE</th>

                <th onClick={() => handleSort('fileSize')} className="py-3.5 px-4 cursor-pointer hover:bg-neutral-100 transition select-none">
                  <div className="flex items-center gap-1.5">
                    <span>UKURAN</span>
                    <ArrowUpDown className="w-3 h-3 text-neutral-400" />
                  </div>
                </th>

                <th className="py-3.5 px-4">STORAGE DESTINATION</th>
                <th className="py-3.5 px-4">DIBUAT OLEH</th>
                <th className="py-3.5 px-4">STATUS</th>
                <th className="py-3.5 px-4 text-center">TINDAKAN VAULT</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-neutral-100 font-medium">
              {paginatedSnapshots.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-neutral-400 space-y-2">
                    <Database className="w-10 h-10 mx-auto text-neutral-300 stroke-1" />
                    <p className="font-bold text-neutral-700 text-sm">Tidak Ada Snapshot Backup yang Cocok</p>
                    <p className="text-xs text-neutral-400">Sesuaikan kata kunci pencarian atau reset filter aktif Anda.</p>
                  </td>
                </tr>
              ) : (
                paginatedSnapshots.map(snap => (
                  <tr key={snap.id} className="hover:bg-purple-50/40 transition group">
                    
                    {/* Timestamp & ID */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-mono text-xs font-bold text-purple-900 flex items-center gap-1.5">
                        <Database className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                        <span>{snap.id}</span>
                      </div>
                      <div className="text-[10px] font-mono text-neutral-500 mt-0.5">
                        {new Date(snap.timestamp).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                      </div>
                    </td>

                    {/* Description & Type */}
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-neutral-900 leading-snug">{snap.description}</div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                          snap.type === 'Full System' ? 'bg-purple-100 text-purple-900 border border-purple-200' :
                          snap.type === 'Database Dump' ? 'bg-purple-100 text-purple-800 border border-purple-200' :
                          'bg-neutral-100 text-neutral-700 border border-neutral-200'
                        }`}>
                          {snap.type}
                        </span>
                        {snap.walIncluded && (
                          <span className="text-[9px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded">
                            + WAL Included
                          </span>
                        )}
                      </div>
                    </td>

                    {/* File Size & Duration */}
                    <td className="py-3.5 px-4 whitespace-nowrap font-mono">
                      <div className="font-bold text-neutral-900 text-xs">{snap.fileSize}</div>
                      <div className="text-[10px] text-neutral-400">Durasi: {snap.duration}</div>
                    </td>

                    {/* Destination */}
                    <td className="py-3.5 px-4 text-xs font-medium text-neutral-700 truncate max-w-[180px]" title={snap.destination}>
                      <div className="flex items-center gap-1">
                        <Cloud className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                        <span className="truncate font-mono text-[11px]">{snap.destination}</span>
                      </div>
                    </td>

                    {/* Created By */}
                    <td className="py-3.5 px-4 text-xs font-semibold text-neutral-800 whitespace-nowrap">
                      {snap.createdBy}
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {snap.status === 'SUCCESS' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>SUCCESS</span>
                        </span>
                      ) : snap.status === 'FAILED' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                          <XCircle className="w-3 h-3 text-rose-600" />
                          <span>FAILED</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                          <RefreshCw className="w-3 h-3 text-amber-600 animate-spin" />
                          <span>IN PROGRESS</span>
                        </span>
                      )}
                    </td>

                    {/* Action Buttons */}
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        
                        {/* Restore Button */}
                        <button
                          onClick={() => {
                            setSnapshotToRestore(snap);
                            setRestoreConfirmText('');
                            setIsExecutingRestore(false);
                            setRestoreCompleted(false);
                            setRestoreLogs([]);
                          }}
                          className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white rounded-xl text-xs font-bold transition flex items-center gap-1 border border-rose-200"
                          title="Restore Database ke Snapshot Ini"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Restore</span>
                        </button>

                        {/* Download Manifest */}
                        <button
                          onClick={() => handleDownloadManifest(snap)}
                          className="p-1.5 bg-neutral-100 hover:bg-purple-950 hover:text-white text-neutral-700 rounded-xl transition"
                          title="Unduh Manifest JSON"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>

                        {/* Verify Checksum */}
                        <button
                          onClick={() => handleExecuteVerification(snap)}
                          className="p-1.5 bg-neutral-100 hover:bg-purple-950 hover:text-white text-neutral-700 rounded-xl transition"
                          title="Verifikasi Checksum SHA-256 Integritas Data"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete */}
                        <button
                          onClick={() => setSnapshotToDelete(snap)}
                          className="p-1.5 bg-neutral-100 hover:bg-rose-100 hover:text-rose-700 text-neutral-500 rounded-xl transition"
                          title="Hapus Snapshot dari Vault"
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

        {/* Table Bottom Pagination Bar */}
        <div className="p-4 bg-neutral-50/80 border-t border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-medium text-neutral-600">
          <div>
            Menampilkan <span className="font-extrabold text-neutral-900">{totalRecords === 0 ? 0 : (currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, totalRecords)}</span> dari <span className="font-extrabold text-neutral-900">{totalRecords}</span> snapshot backup
          </div>

          <div className="flex items-center gap-2">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              className="px-3 py-1.5 bg-white border border-neutral-200 rounded-xl font-bold disabled:opacity-40 hover:bg-neutral-100 transition flex items-center gap-1 shadow-2xs"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Sebelumnya</span>
            </button>

            <span className="font-bold text-neutral-800 px-2">
              Halaman {currentPage} dari {totalPages}
            </span>

            <button
              disabled={currentPage === totalPages || totalPages === 0}
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              className="px-3 py-1.5 bg-white border border-neutral-200 rounded-xl font-bold disabled:opacity-40 hover:bg-neutral-100 transition flex items-center gap-1 shadow-2xs"
            >
              <span>Selanjutnya</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: MANUAL BACKUP CREATION & PROGRESS MODAL */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {showManualBackupModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-xl shadow-2xl space-y-6 border border-neutral-200"
            >
              <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 bg-purple-100 text-purple-900 rounded-2xl">
                    <UploadCloud className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold text-neutral-900">Buat Snapshot Backup Manual</h3>
                    <p className="text-xs text-neutral-500 font-medium">Eksekusi pencadangan instan dengan log pemeriksaan terenkripsi.</p>
                  </div>
                </div>
                {!isExecutingBackup && (
                  <button onClick={() => setShowManualBackupModal(false)} className="p-2 text-neutral-400 hover:text-neutral-700 rounded-xl">
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>

              {!isExecutingBackup && !completedNewBackup ? (
                <div className="space-y-4 text-xs">
                  {/* Backup Type Selection */}
                  <div>
                    <label className="block font-bold text-neutral-700 mb-1">Pilih Tipe Backup</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'Full System', label: 'Full System', desc: 'DB + Storage Files' },
                        { id: 'Database Dump', label: 'Database Only', desc: 'PostgreSQL Dump' },
                        { id: 'Audit Logs', label: 'Audit Logs', desc: 'CSV/JSON Logs' },
                      ].map(t => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setManualBackupType(t.id as any)}
                          className={`p-3 rounded-2xl border text-left transition ${
                            manualBackupType === t.id
                              ? 'bg-purple-50 border-purple-600 text-purple-950 font-extrabold shadow-2xs'
                              : 'bg-neutral-50 border-neutral-200 hover:bg-neutral-100 text-neutral-700 font-medium'
                          }`}
                        >
                          <div className="text-xs font-bold">{t.label}</div>
                          <div className="text-[10px] text-neutral-400 mt-0.5">{t.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Note Input */}
                  <div>
                    <label className="block font-bold text-neutral-700 mb-1">Catatan / Deskripsi Backup (Opsional)</label>
                    <input
                      type="text"
                      placeholder="Contoh: Pre-update v2.4 schema migration snapshot"
                      value={manualNote}
                      onChange={(e) => setManualNote(e.target.value)}
                      className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-medium focus:ring-2 focus:ring-purple-600"
                    />
                  </div>

                  <div className="p-3 bg-purple-50 rounded-2xl border border-purple-100 text-[11px] text-purple-950 flex items-center gap-2">
                    <Info className="w-4 h-4 text-purple-700 shrink-0" />
                    <span>Pencadangan dilakukan secara online tanpa menghentikan lalu lintas transaksi kasir/tenant.</span>
                  </div>

                  <div className="pt-3 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowManualBackupModal(false)}
                      className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl font-bold"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleExecuteManualBackup}
                      className="px-5 py-2 bg-purple-950 hover:bg-black text-white rounded-xl font-bold flex items-center gap-2 shadow-xs"
                    >
                      <Play className="w-4 h-4 fill-current text-purple-300" />
                      <span>Jalankan Snapshot Sekarang</span>
                    </button>
                  </div>
                </div>
              ) : isExecutingBackup ? (
                /* Animated Execution Progress */
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-extrabold text-neutral-900">
                      <span>Proses Pencadangan Sedang Berjalan...</span>
                      <span className="font-mono text-purple-700">{backupProgress}%</span>
                    </div>
                    <div className="h-3 w-full bg-neutral-100 rounded-full overflow-hidden p-0.5 border border-neutral-200">
                      <motion.div
                        className="h-full bg-purple-900 rounded-full"
                        animate={{ width: `${backupProgress}%` }}
                        transition={{ duration: 0.3 }}
                      ></motion.div>
                    </div>
                  </div>

                  {/* Real-time Terminal Execution Stream */}
                  <div className="bg-neutral-900 text-emerald-400 p-4 rounded-2xl font-mono text-[11px] h-44 overflow-y-auto space-y-1.5 shadow-inner">
                    {backupLogs.map((log, idx) => (
                      <div key={idx} className="leading-tight flex items-start gap-1.5">
                        <Terminal className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />
                        <span>{log}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                /* Completed Success State */
                <div className="space-y-4 text-center py-2">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div>
                    <h4 className="text-base font-extrabold text-neutral-900">Snapshot Backup Berhasil Dibuat!</h4>
                    <p className="text-xs text-neutral-500 mt-1">Snapshot telah disegel secara kriptografis & disimpan pada vault.</p>
                  </div>

                  {completedNewBackup && (
                    <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200 text-xs font-mono text-left space-y-1">
                      <div className="text-purple-900 font-bold">ID: {completedNewBackup.id}</div>
                      <div className="text-neutral-600">Size: {completedNewBackup.fileSize} • Duration: {completedNewBackup.duration}</div>
                      <div className="text-[10px] text-neutral-400 truncate">Hash: {completedNewBackup.checksum}</div>
                    </div>
                  )}

                  <button
                    onClick={() => setShowManualBackupModal(false)}
                    className="w-full py-2.5 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-bold transition"
                  >
                    Tutup & Kembali ke Dashboard
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* MODAL 2: RESTORE DATABASE CONFIRMATION & EXECUTION MODAL */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {snapshotToRestore && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-xl shadow-2xl space-y-6 border border-neutral-200"
            >
              <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 bg-rose-100 text-rose-800 rounded-2xl">
                    <RotateCcw className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold text-neutral-900">Pemulihan Bencana (Database Restore)</h3>
                    <p className="text-xs text-neutral-500 font-medium">Pulihkan seluruh database ke kondisi tanggal snapshot terverifikasi.</p>
                  </div>
                </div>
                {!isExecutingRestore && (
                  <button onClick={() => setSnapshotToRestore(null)} className="p-2 text-neutral-400 hover:text-neutral-700 rounded-xl">
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>

              {!isExecutingRestore && !restoreCompleted ? (
                <div className="space-y-4 text-xs">
                  
                  {/* Critical Warning Box */}
                  <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-950 space-y-2">
                    <div className="font-extrabold text-rose-800 flex items-center gap-1.5 text-xs">
                      <ShieldAlert className="w-4 h-4 text-rose-600" />
                      <span>PERINGATAN KRITIS OPERASIONAL DATABASE</span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-rose-900">
                      Proses ini akan mengembalikan seluruh data platform ke snapshot <strong className="font-mono">{snapshotToRestore.id}</strong> ({new Date(snapshotToRestore.timestamp).toLocaleString('id-ID')}).
                      Seluruh transaksi yang terjadi setelah titik tanggal ini akan ditimpa.
                    </p>
                  </div>

                  {/* Target Snapshot Details */}
                  <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200 space-y-1 font-mono text-xs">
                    <div className="text-purple-900 font-bold">Snapshot Target: {snapshotToRestore.id}</div>
                    <div className="text-neutral-600">Tipe: {snapshotToRestore.type} • Size: {snapshotToRestore.fileSize}</div>
                    <div className="text-neutral-500 text-[10px]">Vault Path: {snapshotToRestore.destination}</div>
                  </div>

                  {/* Strict Safeguard Text Field */}
                  <div>
                    <label className="block font-bold text-neutral-800 mb-1">
                      Ketik kata <span className="text-rose-600 font-extrabold">"RESTORE"</span> untuk mengonfirmasi:
                    </label>
                    <input
                      type="text"
                      placeholder='Ketik "RESTORE"'
                      value={restoreConfirmText}
                      onChange={(e) => setRestoreConfirmText(e.target.value)}
                      className="w-full p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl font-bold font-mono focus:ring-2 focus:ring-rose-600 uppercase"
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setSnapshotToRestore(null)}
                      className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl font-bold"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={restoreConfirmText.trim().toUpperCase() !== 'RESTORE'}
                      onClick={handleExecuteRestore}
                      className="px-5 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white rounded-xl font-bold flex items-center gap-2 shadow-xs transition"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Eksekusi Restore Database</span>
                    </button>
                  </div>

                </div>
              ) : isExecutingRestore ? (
                /* Animated Execution Progress */
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-extrabold text-neutral-900">
                      <span>Proses Restore Database Sedang Berjalan...</span>
                      <span className="font-mono text-rose-600">{restoreProgress}%</span>
                    </div>
                    <div className="h-3 w-full bg-neutral-100 rounded-full overflow-hidden p-0.5 border border-neutral-200">
                      <motion.div
                        className="h-full bg-rose-600 rounded-full"
                        animate={{ width: `${restoreProgress}%` }}
                        transition={{ duration: 0.3 }}
                      ></motion.div>
                    </div>
                  </div>

                  {/* Real-time Terminal Execution Stream */}
                  <div className="bg-neutral-900 text-rose-300 p-4 rounded-2xl font-mono text-[11px] h-48 overflow-y-auto space-y-1.5 shadow-inner">
                    {restoreLogs.map((log, idx) => (
                      <div key={idx} className="leading-tight flex items-start gap-1.5">
                        <Terminal className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                        <span>{log}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                /* Completed State */
                <div className="space-y-4 text-center py-2">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div>
                    <h4 className="text-base font-extrabold text-neutral-900">Database Berhasil Dipulihkan!</h4>
                    <p className="text-xs text-neutral-500 mt-1">Sistem telah berhasil di-rollback ke kondisi snapshot {snapshotToRestore.id}.</p>
                  </div>

                  <button
                    onClick={() => setSnapshotToRestore(null)}
                    className="w-full py-2.5 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-bold transition"
                  >
                    Tutup & Muat Ulang
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* MODAL 3: DATABASE MAINTENANCE EXECUTION MODAL */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {activeMaintenance && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-xl shadow-2xl space-y-6 border border-neutral-200"
            >
              <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 bg-purple-100 text-purple-900 rounded-2xl">
                    <SlidersHorizontal className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold text-neutral-900">{activeMaintenance.title}</h3>
                    <p className="text-xs text-neutral-500 font-medium">Tugas pemeliharaan rutin database & cache storage.</p>
                  </div>
                </div>
                {!isExecutingMaintenance && (
                  <button onClick={() => setActiveMaintenance(null)} className="p-2 text-neutral-400 hover:text-neutral-700 rounded-xl">
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>

              {!isExecutingMaintenance && !maintenanceCompleted ? (
                <div className="space-y-4 text-xs">
                  <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200 space-y-1">
                    <div className="font-bold text-neutral-900">{activeMaintenance.description}</div>
                    <div className="text-[11px] text-purple-800 font-bold">Estimasi Manfaat: {activeMaintenance.estimatedGain}</div>
                  </div>

                  <div className="p-3 bg-purple-50 rounded-2xl border border-purple-100 text-[11px] text-purple-900 flex items-center gap-2">
                    <Info className="w-4 h-4 text-purple-700 shrink-0" />
                    <span>Tugas pemeliharaan berjalan secara non-blocking tanpa downtime sistem.</span>
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveMaintenance(null)}
                      className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl font-bold"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleExecuteMaintenance}
                      className="px-5 py-2 bg-purple-950 hover:bg-black text-white rounded-xl font-bold flex items-center gap-2 shadow-xs transition"
                    >
                      <Play className="w-4 h-4 fill-current text-purple-300" />
                      <span>Jalankan Pemeliharaan</span>
                    </button>
                  </div>
                </div>
              ) : isExecutingMaintenance ? (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-extrabold text-neutral-900">
                      <span>Proses Pemeliharaan Database Sedang Berjalan...</span>
                      <span className="font-mono text-purple-700">{maintenanceProgress}%</span>
                    </div>
                    <div className="h-3 w-full bg-neutral-100 rounded-full overflow-hidden p-0.5 border border-neutral-200">
                      <motion.div
                        className="h-full bg-purple-900 rounded-full"
                        animate={{ width: `${maintenanceProgress}%` }}
                        transition={{ duration: 0.3 }}
                      ></motion.div>
                    </div>
                  </div>

                  <div className="bg-neutral-900 text-emerald-400 p-4 rounded-2xl font-mono text-[11px] h-44 overflow-y-auto space-y-1.5 shadow-inner">
                    {maintenanceLogs.map((log, idx) => (
                      <div key={idx} className="leading-tight flex items-start gap-1.5">
                        <Terminal className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />
                        <span>{log}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4 text-center py-2">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div>
                    <h4 className="text-base font-extrabold text-neutral-900">Pemeliharaan Selesai!</h4>
                    <p className="text-xs text-neutral-500 mt-1">Tugas {activeMaintenance.title} berhasil dilaksanakan.</p>
                  </div>

                  <button
                    onClick={() => setActiveMaintenance(null)}
                    className="w-full py-2.5 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-bold transition"
                  >
                    Tutup
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* MODAL 4: VERIFY INTEGRITY CHECKSUM MODAL */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {snapshotToVerify && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl space-y-5 border border-neutral-200 text-xs"
            >
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-purple-700" />
                  <h3 className="text-base font-extrabold text-neutral-900">Verifikasi Integritas Checksum SHA-256</h3>
                </div>
                {!isVerifying && (
                  <button onClick={() => setSnapshotToVerify(null)} className="text-neutral-400 hover:text-neutral-700">
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>

              <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200 font-mono space-y-1">
                <div className="text-purple-900 font-bold">Snapshot ID: {snapshotToVerify.id}</div>
                <div className="text-[10px] text-neutral-500 truncate">Hash: {snapshotToVerify.checksum}</div>
              </div>

              {isVerifying ? (
                <div className="space-y-3 text-center py-4">
                  <RefreshCw className="w-8 h-8 text-purple-700 animate-spin mx-auto" />
                  <div className="font-bold text-neutral-800">Memindai Blok Data Vault... ({verifyProgress}%)</div>
                </div>
              ) : verifyResult ? (
                <div className="space-y-4">
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-900 flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-extrabold text-emerald-800">CHECKSUM VERIFIED (PASSED)</div>
                      <p className="text-[11px] text-emerald-700 mt-0.5 leading-snug">{verifyResult.message}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => setSnapshotToVerify(null)}
                    className="w-full py-2 bg-neutral-900 hover:bg-black text-white rounded-xl font-bold"
                  >
                    Tutup
                  </button>
                </div>
              ) : null}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* MODAL 5: DELETE SNAPSHOT CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {snapshotToDelete && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl space-y-5 border border-neutral-200 text-xs"
            >
              <div className="flex items-center gap-3">
                <div className="p-3 bg-rose-100 text-rose-700 rounded-2xl">
                  <Trash2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-neutral-900">Konfirmasi Hapus Snapshot</h3>
                  <p className="text-xs text-neutral-500">Tindakan ini tidak dapat dibatalkan.</p>
                </div>
              </div>

              <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200 font-mono space-y-1">
                <div className="text-purple-900 font-bold">ID: {snapshotToDelete.id}</div>
                <div className="text-neutral-600 text-[11px]">{snapshotToDelete.description} ({snapshotToDelete.fileSize})</div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setSnapshotToDelete(null)}
                  className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl font-bold"
                >
                  Batal
                </button>
                <button
                  onClick={handleConfirmDeleteSnapshot}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold shadow-xs transition"
                >
                  Hapus Permanen
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* MODAL 6: SAVE CONFIGURATION CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {showConfigConfirmModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl space-y-5 border border-neutral-200 text-xs"
            >
              <div className="flex items-center gap-3">
                <div className="p-3 bg-purple-100 text-purple-900 rounded-2xl">
                  <Clock className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-neutral-900">Simpan Konfigurasi Backup</h3>
                  <p className="text-xs text-neutral-500">Perbarui parameter jadwal & penyimpanan cadangan.</p>
                </div>
              </div>

              <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200 space-y-1 font-medium">
                <div>- Interval: Setiap {backupConfig.autoBackupIntervalHours} Jam</div>
                <div>- Retensi: {backupConfig.retentionDays} Hari</div>
                <div>- Provider: {backupConfig.storageProvider.toUpperCase()} ({backupConfig.storageBucketName})</div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setShowConfigConfirmModal(false)}
                  className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl font-bold"
                >
                  Batal
                </button>
                <button
                  disabled={isSavingConfig}
                  onClick={handleSaveConfig}
                  className="px-5 py-2 bg-purple-950 hover:bg-black text-white rounded-xl font-bold shadow-xs transition flex items-center gap-2"
                >
                  {isSavingConfig ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>{isSavingConfig ? 'Menyimpan...' : 'Konfirmasi Simpan'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

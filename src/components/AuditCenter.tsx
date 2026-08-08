import React, { useState, useMemo } from 'react';
import { 
  Search, Calendar, Filter, RotateCcw, Download, Printer, FileSpreadsheet,
  ShieldAlert, AlertTriangle, Info, CheckCircle2, XCircle, Lock, Clock,
  Eye, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ArrowUpDown,
  User, Server, Laptop, Globe, Terminal, FileCode, Check, Copy, X, Activity,
  SlidersHorizontal, Database, Hash, ShieldCheck, Cpu, KeyRound, RefreshCw, Layers
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SuperAdminAuditLog } from '../types';
import { useStateContext } from '../context/StateContext';

interface AuditCenterProps {
  logs: SuperAdminAuditLog[];
}

export function AuditCenter({ logs }: AuditCenterProps) {
  const { workingDate } = useStateContext();
  // State for Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDatePreset, setSelectedDatePreset] = useState<'all' | 'today' | 'yesterday' | '7days' | '30days' | 'custom'>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [selectedAdmin, setSelectedAdmin] = useState<string>('all');
  const [selectedAction, setSelectedAction] = useState<string>('all');
  const [selectedTenant, setSelectedTenant] = useState<string>('all');
  const [selectedEntity, setSelectedEntity] = useState<string>('all');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [showSimulatedHighVolume, setShowSimulatedHighVolume] = useState(false);

  // Pagination State
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Sorting State
  const [sortColumn, setSortColumn] = useState<keyof SuperAdminAuditLog>('timestamp');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Detail Drawer State
  const [selectedLogForDetails, setSelectedLogForDetails] = useState<SuperAdminAuditLog | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);

  // Expand Filter Panel Toggle
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Full dataset (optionally merged with high-volume simulated data if toggled)
  const fullLogsDataset = useMemo(() => {
    if (!showSimulatedHighVolume) return logs;
    
    // Generate 1,000 additional realistic synthetic records for high-volume performance testing
    const syntheticLogs: SuperAdminAuditLog[] = [];
    const actions = [
      'IMPERSONATION_STARTED', 'TENANT_STATUS_UPDATED', 'PLAN_LIMITS_MODIFIED', 
      'LOGIN_SUCCESS', 'LOGIN_FAILED', 'UNAUTHORIZED_API_ACCESS', 'INVOICE_GENERATED',
      'DATABASE_MIGRATION', 'API_KEY_REVOKED', 'ANNOUNCEMENT_BROADCAST', 'PASSWORD_RESET'
    ];
    const admins = [
      { name: 'Super Admin Platform', email: 'admin@bosplatform.com', role: 'Principal Administrator' },
      { name: 'Security Sentinel Bot', email: 'security-bot@bosplatform.com', role: 'Automated Security Service' },
      { name: 'Billing Lead Budi', email: 'budi.billing@bosplatform.com', role: 'Billing Specialist' },
      { name: 'DevOps Automated Systems', email: 'devops-auto@bosplatform.com', role: 'CI/CD Automated Deployment' }
    ];
    const tenants = [
      { name: 'Waktunya Jeruk Group', id: 'comp-1' },
      { name: 'Teh Nusantara Ritel', id: 'comp-2' },
      { name: 'Kopi Kenangan Sultan', id: 'comp-3' },
      { name: 'Es Boba Viral Bali', id: 'comp-4' },
      { name: 'Kopi Janji Manis', id: 'comp-5' },
      { name: 'System-Wide', id: 'system' }
    ];
    const severities: ('info' | 'warning' | 'danger' | 'critical')[] = ['info', 'warning', 'critical'];
    const statuses: ('success' | 'failed' | 'pending' | 'unauthorized')[] = ['success', 'failed', 'unauthorized'];

    const now = new Date().getTime();

    for (let i = 1; i <= 988; i++) {
      const act = actions[i % actions.length];
      const adm = admins[i % admins.length];
      const ten = tenants[i % tenants.length];
      const sev = severities[i % severities.length];
      const st = statuses[i % statuses.length];
      const timeMs = now - (i * 180000); // spread over recent days

      syntheticLogs.push({
        id: `audit-sim-${2000 + i}`,
        timestamp: new Date(timeMs).toISOString(),
        adminName: adm.name,
        adminEmail: adm.email,
        adminRole: adm.role,
        action: act,
        target: ten.name,
        tenantName: ten.name,
        tenantId: ten.id,
        entityType: 'Tenant',
        entityId: ten.id,
        ipAddress: `180.252.${(i % 100)}.${(i % 250)}`,
        details: `Tindakan otomatis sistem log #${i}: Audit sinkronisasi data master dan penyesuaian hak akses.`,
        severity: sev,
        status: st,
        requestId: `req-sim-${1000 + i}`,
        userAgent: 'BOS-HighVolume-Auditor/2.5',
        browser: 'Chrome 126.0',
        os: 'macOS Sonoma',
        location: 'Jakarta, Indonesia (ID)',
        apiEndpoint: `/api/v1/superadmin/logs/sim-${i}`,
        sessionId: `sess-sim-${i}`
      });
    }

    return [...logs, ...syntheticLogs];
  }, [logs, showSimulatedHighVolume]);

  // Extract unique Filter options
  const uniqueAdmins = useMemo(() => {
    const set = new Set<string>();
    fullLogsDataset.forEach(l => {
      if (l.adminName) set.add(l.adminName);
    });
    return Array.from(set).sort();
  }, [fullLogsDataset]);

  const uniqueActions = useMemo(() => {
    const set = new Set<string>();
    fullLogsDataset.forEach(l => {
      if (l.action) set.add(l.action);
    });
    return Array.from(set).sort();
  }, [fullLogsDataset]);

  const uniqueTenants = useMemo(() => {
    const set = new Set<string>();
    fullLogsDataset.forEach(l => {
      if (l.tenantName) set.add(l.tenantName);
      else if (l.target) set.add(l.target);
    });
    return Array.from(set).sort();
  }, [fullLogsDataset]);

  const uniqueEntities = useMemo(() => {
    const set = new Set<string>();
    fullLogsDataset.forEach(l => {
      if (l.entityType) set.add(l.entityType);
    });
    return Array.from(set).sort();
  }, [fullLogsDataset]);

  // Summary Metrics Calculation
  const summaryMetrics = useMemo(() => {
    const todayStr = workingDate;
    
    let totalToday = 0;
    let criticalEvents = 0;
    let failedActions = 0;
    let loginActivities = 0;
    const activeAdminSet = new Set<string>();

    fullLogsDataset.forEach(log => {
      const logDate = new Date(log.timestamp).toISOString().split('T')[0];
      if (logDate === todayStr) {
        totalToday++;
      }

      if (log.severity === 'critical' || log.severity === 'danger') {
        criticalEvents++;
      }

      if (log.status === 'failed' || log.status === 'unauthorized') {
        failedActions++;
      }

      if (log.action.includes('LOGIN') || log.action.includes('AUTH') || log.action.includes('IMPERSONATION')) {
        loginActivities++;
      }

      if (log.adminEmail) {
        activeAdminSet.add(log.adminEmail);
      }
    });

    return {
      totalToday,
      criticalEvents,
      failedActions,
      loginActivities,
      activeAdminSessions: activeAdminSet.size
    };
  }, [fullLogsDataset]);

  // Filtered dataset
  const filteredLogs = useMemo(() => {
    return fullLogsDataset.filter(log => {
      // 1. Search Query
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchesSearch = 
          log.id.toLowerCase().includes(query) ||
          log.adminName.toLowerCase().includes(query) ||
          log.adminEmail.toLowerCase().includes(query) ||
          log.action.toLowerCase().includes(query) ||
          log.target.toLowerCase().includes(query) ||
          log.details.toLowerCase().includes(query) ||
          log.ipAddress.toLowerCase().includes(query) ||
          (log.tenantName && log.tenantName.toLowerCase().includes(query)) ||
          (log.requestId && log.requestId.toLowerCase().includes(query)) ||
          (log.location && log.location.toLowerCase().includes(query));

        if (!matchesSearch) return false;
      }

      // 2. Date Range
      const logTime = new Date(log.timestamp).getTime();
      const now = new Date().getTime();

      if (selectedDatePreset === 'today') {
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        if (logTime < startOfToday.getTime()) return false;
      } else if (selectedDatePreset === 'yesterday') {
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        const startOfYesterday = new Date(startOfToday.getTime() - 86400000);
        if (logTime < startOfYesterday.getTime() || logTime >= startOfToday.getTime()) return false;
      } else if (selectedDatePreset === '7days') {
        const sevenDaysAgo = now - (7 * 86400000);
        if (logTime < sevenDaysAgo) return false;
      } else if (selectedDatePreset === '30days') {
        const thirtyDaysAgo = now - (30 * 86400000);
        if (logTime < thirtyDaysAgo) return false;
      } else if (selectedDatePreset === 'custom') {
        if (customStartDate) {
          const startMs = new Date(customStartDate).getTime();
          if (logTime < startMs) return false;
        }
        if (customEndDate) {
          const endMs = new Date(customEndDate).setHours(23, 59, 59, 999);
          if (logTime > endMs) return false;
        }
      }

      // 3. Admin User
      if (selectedAdmin !== 'all' && log.adminName !== selectedAdmin) return false;

      // 4. Action Type
      if (selectedAction !== 'all' && log.action !== selectedAction) return false;

      // 5. Tenant Filter
      if (selectedTenant !== 'all') {
        const nameMatch = log.tenantName === selectedTenant || log.target === selectedTenant;
        if (!nameMatch) return false;
      }

      // 6. Entity Filter
      if (selectedEntity !== 'all' && log.entityType !== selectedEntity) return false;

      // 7. Severity Filter
      if (selectedSeverity !== 'all') {
        if (selectedSeverity === 'critical' && log.severity !== 'critical' && log.severity !== 'danger') return false;
        if (selectedSeverity !== 'critical' && log.severity !== selectedSeverity) return false;
      }

      // 8. Status Filter
      if (selectedStatus !== 'all' && log.status !== selectedStatus) return false;

      return true;
    });
  }, [
    fullLogsDataset, searchTerm, selectedDatePreset, customStartDate, customEndDate,
    selectedAdmin, selectedAction, selectedTenant, selectedEntity, selectedSeverity, selectedStatus
  ]);

  // Active filters count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (searchTerm.trim()) count++;
    if (selectedDatePreset !== 'all') count++;
    if (selectedAdmin !== 'all') count++;
    if (selectedAction !== 'all') count++;
    if (selectedTenant !== 'all') count++;
    if (selectedEntity !== 'all') count++;
    if (selectedSeverity !== 'all') count++;
    if (selectedStatus !== 'all') count++;
    return count;
  }, [
    searchTerm, selectedDatePreset, selectedAdmin, selectedAction,
    selectedTenant, selectedEntity, selectedSeverity, selectedStatus
  ]);

  // Reset all filters
  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedDatePreset('all');
    setCustomStartDate('');
    setCustomEndDate('');
    setSelectedAdmin('all');
    setSelectedAction('all');
    setSelectedTenant('all');
    setSelectedEntity('all');
    setSelectedSeverity('all');
    setSelectedStatus('all');
    setCurrentPage(1);
  };

  // Sorting Handler
  const handleSort = (column: keyof SuperAdminAuditLog) => {
    if (sortColumn === column) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('desc');
    }
  };

  // Sorted Filtered Dataset
  const sortedLogs = useMemo(() => {
    return [...filteredLogs].sort((a, b) => {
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
  }, [filteredLogs, sortColumn, sortDirection]);

  // Paginated Dataset
  const totalRecords = sortedLogs.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;
  const paginatedLogs = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return sortedLogs.slice(startIndex, startIndex + pageSize);
  }, [sortedLogs, currentPage, pageSize]);

  // Ensure current page is valid when dataset changes
  React.useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  // Helper for Severity Badge Styling
  const renderSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical':
      case 'danger':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <ShieldAlert className="w-3 h-3 text-rose-600" />
            <span>CRITICAL</span>
          </span>
        );
      case 'warning':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <AlertTriangle className="w-3 h-3 text-amber-600" />
            <span>WARNING</span>
          </span>
        );
      case 'info':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-purple-100 text-purple-900 border border-purple-200">
            <Info className="w-3 h-3 text-purple-700" />
            <span>INFO</span>
          </span>
        );
    }
  };

  // Helper for Status Badge Styling
  const renderStatusBadge = (status?: string) => {
    switch (status) {
      case 'success':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>Success</span>
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
            <XCircle className="w-3 h-3 text-red-600" />
            <span>Failed</span>
          </span>
        );
      case 'unauthorized':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
            <Lock className="w-3 h-3 text-purple-600" />
            <span>Unauthorized</span>
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3 h-3 text-amber-600" />
            <span>Pending</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-neutral-100 text-neutral-600 border border-neutral-200">
            <CheckCircle2 className="w-3 h-3 text-neutral-500" />
            <span>Recorded</span>
          </span>
        );
    }
  };

  // Export Data to CSV
  const handleExportCSV = () => {
    const headers = ['Log ID', 'Timestamp', 'Admin Name', 'Admin Email', 'Action', 'Severity', 'Status', 'Target / Tenant', 'IP Address', 'Location', 'Details', 'Request ID'];
    const rows = filteredLogs.map(l => [
      `"${l.id}"`,
      `"${l.timestamp}"`,
      `"${l.adminName.replace(/"/g, '""')}"`,
      `"${l.adminEmail.replace(/"/g, '""')}"`,
      `"${l.action}"`,
      `"${l.severity}"`,
      `"${l.status || 'success'}"`,
      `"${(l.tenantName || l.target || '').replace(/"/g, '""')}"`,
      `"${l.ipAddress}"`,
      `"${(l.location || '-').replace(/"/g, '""')}"`,
      `"${(l.details || '').replace(/"/g, '""')}"`,
      `"${l.requestId || '-'}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `BOS_Audit_Center_Export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export Data to Excel (CSV with BOM)
  const handleExportExcel = () => {
    const headers = ['Log ID', 'Timestamp', 'Admin Name', 'Admin Email', 'Action', 'Severity', 'Status', 'Target / Tenant', 'IP Address', 'Location', 'Details', 'Request ID'];
    const rows = filteredLogs.map(l => [
      `"${l.id}"`,
      `"${l.timestamp}"`,
      `"${l.adminName.replace(/"/g, '""')}"`,
      `"${l.adminEmail.replace(/"/g, '""')}"`,
      `"${l.action}"`,
      `"${l.severity}"`,
      `"${l.status || 'success'}"`,
      `"${(l.tenantName || l.target || '').replace(/"/g, '""')}"`,
      `"${l.ipAddress}"`,
      `"${(l.location || '-').replace(/"/g, '""')}"`,
      `"${(l.details || '').replace(/"/g, '""')}"`,
      `"${l.requestId || '-'}"`
    ]);

    const csvContent = '\uFEFF' + [headers.join('\t'), ...rows.map(e => e.join('\t'))].join('\n');
    const blob = new Blob([csvContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `BOS_Audit_Center_Export_${new Date().toISOString().split('T')[0]}.xls`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export / Print PDF Report
  const handlePrintPDF = () => {
    window.print();
  };

  // Copy JSON log details
  const handleCopyLogJson = (log: SuperAdminAuditLog) => {
    navigator.clipboard.writeText(JSON.stringify(log, null, 2));
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  return (
    <div className="space-y-6 w-full text-neutral-900 pb-12">
      {/* 1. ENTERPRISE HEADER & IMMUTABILITY AUDIT BANNER */}
      <div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-[10px] font-bold tracking-wide uppercase bg-purple-100 text-purple-900 border border-purple-200 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-purple-700" />
                Enterprise Compliance Vault
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-neutral-100 text-neutral-600 border border-neutral-200 font-mono">
                Immutable Records
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-neutral-900 mt-2 tracking-tight">Audit Logs & Security Center</h1>
            <p className="text-xs text-neutral-500 font-medium mt-1 leading-relaxed">
              Pusat log transparansi, jejak digital impersonasi, aktivitas keamanan admin, serta pemeriksaan kepatuhan operasional platform SaaS.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={() => setShowSimulatedHighVolume(!showSimulatedHighVolume)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 border ${
                showSimulatedHighVolume 
                  ? 'bg-purple-900 text-white border-purple-950 shadow-xs' 
                  : 'bg-neutral-50 hover:bg-neutral-100 text-neutral-700 border-neutral-200'
              }`}
              title="Simulasikan 1.000+ data log untuk menguji performa tabel & filter"
            >
              <Activity className="w-4 h-4 text-purple-400" />
              <span>{showSimulatedHighVolume ? 'Mode 1.000+ Log Aktif' : 'Simulasi High-Volume'}</span>
            </button>

            <div className="h-6 w-px bg-neutral-200 hidden sm:block"></div>

            {/* Export Buttons */}
            <button
              onClick={handleExportCSV}
              className="px-3.5 py-2 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-xs"
            >
              <Download className="w-3.5 h-3.5 text-purple-300" />
              <span>CSV</span>
            </button>

            <button
              onClick={handleExportExcel}
              className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-200" />
              <span>Excel</span>
            </button>

            <button
              onClick={handlePrintPDF}
              className="px-3.5 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-xl text-xs font-bold transition flex items-center gap-2 border border-neutral-200"
            >
              <Printer className="w-3.5 h-3.5 text-neutral-600" />
              <span>Cetak PDF</span>
            </button>
          </div>
        </div>

        {/* Security Immutability Guarantee Notice */}
        <div className="p-3 bg-purple-50/60 rounded-2xl border border-purple-100 text-xs flex items-center gap-3">
          <div className="p-2 bg-purple-100 rounded-xl text-purple-800 shrink-0">
            <Lock className="w-4 h-4" />
          </div>
          <div className="text-[11px] leading-tight text-purple-950">
            <span className="font-bold">Prinsip Imutabilitas Audit: </span>
            Seluruh catatan log peristiwa disegel secara kriptografis dan disimpan pada vault terisolasi append-only.
            <span className="font-semibold text-purple-800"> Modifikasi dan penghapusan data log dilarang keras oleh protokol sistem.</span>
          </div>
        </div>
      </div>

      {/* 2. DASHBOARD SUMMARY CARDS (TOP METRICS) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Metric 1: Total Logs Today */}
        <div className="bg-white p-4 rounded-2xl border border-neutral-200/80 shadow-xs flex flex-col justify-between space-y-2">
          <div className="flex justify-between items-center text-neutral-500 text-xs font-bold">
            <span>LOG HARI INI</span>
            <div className="p-2 bg-purple-50 text-purple-700 rounded-xl">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-neutral-900 tracking-tight">{summaryMetrics.totalToday}</div>
            <p className="text-[10px] text-neutral-500 font-medium mt-0.5">Tercatat dalam 24 jam</p>
          </div>
        </div>

        {/* Metric 2: Critical Events */}
        <div className="bg-white p-4 rounded-2xl border border-neutral-200/80 shadow-xs flex flex-col justify-between space-y-2">
          <div className="flex justify-between items-center text-neutral-500 text-xs font-bold">
            <span>EVENT KRITIS</span>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-rose-600 tracking-tight">{summaryMetrics.criticalEvents}</div>
            <p className="text-[10px] text-rose-700 font-semibold mt-0.5">Membutuhkan atensi</p>
          </div>
        </div>

        {/* Metric 3: Failed Actions */}
        <div className="bg-white p-4 rounded-2xl border border-neutral-200/80 shadow-xs flex flex-col justify-between space-y-2">
          <div className="flex justify-between items-center text-neutral-500 text-xs font-bold">
            <span>TINDAKAN GAGAL</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-amber-700 tracking-tight">{summaryMetrics.failedActions}</div>
            <p className="text-[10px] text-amber-800 font-medium mt-0.5">Auth / API Failure</p>
          </div>
        </div>

        {/* Metric 4: Login & Auth Activities */}
        <div className="bg-white p-4 rounded-2xl border border-neutral-200/80 shadow-xs flex flex-col justify-between space-y-2">
          <div className="flex justify-between items-center text-neutral-500 text-xs font-bold">
            <span>AUTENTIKASI & LOGIN</span>
            <div className="p-2 bg-purple-50 text-purple-700 rounded-xl">
              <KeyRound className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-neutral-900 tracking-tight">{summaryMetrics.loginActivities}</div>
            <p className="text-[10px] text-purple-800 font-medium mt-0.5">Sesi & Impersonasi</p>
          </div>
        </div>

        {/* Metric 5: Active Admin Users */}
        <div className="bg-white p-4 rounded-2xl border border-neutral-200/80 shadow-xs flex flex-col justify-between space-y-2">
          <div className="flex justify-between items-center text-neutral-500 text-xs font-bold">
            <span>ADMIN AKTIF</span>
            <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl">
              <User className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-neutral-900 tracking-tight">{summaryMetrics.activeAdminSessions}</div>
            <p className="text-[10px] text-emerald-700 font-medium mt-0.5">Aktor unik tercatat</p>
          </div>
        </div>
      </div>

      {/* 3. POWERFUL FILTER & SEARCH TOOLBAR */}
      <div className="bg-white p-5 rounded-3xl border border-neutral-200/80 shadow-xs space-y-4">
        {/* Primary Row: Global Search + Preset Dates + Advanced Toggle */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Global Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari ID Log, Admin, Email, Tindakan, Tenant, IP Address, Request ID..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="w-full pl-10 pr-4 py-2.5 bg-neutral-50 border border-neutral-200 rounded-2xl text-xs font-medium focus:ring-2 focus:ring-purple-600 focus:bg-white transition"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 text-xs"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Quick Date Presets */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {[
              { id: 'all', label: 'Semua Waktu' },
              { id: 'today', label: 'Hari Ini' },
              { id: 'yesterday', label: 'Kemarin' },
              { id: '7days', label: '7 Hari' },
              { id: '30days', label: '30 Hari' },
              { id: 'custom', label: 'Kustom' },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => { setSelectedDatePreset(p.id as any); setCurrentPage(1); }}
                className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  selectedDatePreset === p.id 
                    ? 'bg-purple-950 text-white shadow-xs' 
                    : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700'
                }`}
              >
                {p.label}
              </button>
            ))}

            <button
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border ${
                showAdvancedFilters || activeFiltersCount > 0
                  ? 'bg-purple-50 text-purple-900 border-purple-200'
                  : 'bg-neutral-50 hover:bg-neutral-100 text-neutral-700 border-neutral-200'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-purple-700" />
              <span>Filter</span>
              {activeFiltersCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-purple-700 text-white text-[10px] flex items-center justify-center font-bold">
                  {activeFiltersCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Custom Date Picker Inputs (if 'custom' preset selected) */}
        {selectedDatePreset === 'custom' && (
          <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200 flex flex-wrap items-center gap-3 text-xs">
            <span className="font-bold text-neutral-700 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-purple-700" />
              Rentang Tanggal Kustom:
            </span>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => { setCustomStartDate(e.target.value); setCurrentPage(1); }}
                className="p-1.5 bg-white border border-neutral-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-purple-600"
              />
              <span className="text-neutral-400">s/d</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => { setCustomEndDate(e.target.value); setCurrentPage(1); }}
                className="p-1.5 bg-white border border-neutral-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-purple-600"
              />
            </div>
          </motion.div>
        )}

        {/* Expanded Multi-Field Filters Panel */}
        <AnimatePresence>
          {showAdvancedFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden pt-3 border-t border-neutral-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs"
            >
              {/* Admin Filter */}
              <div>
                <label className="block font-bold text-neutral-600 mb-1">Admin User</label>
                <select
                  value={selectedAdmin}
                  onChange={(e) => { setSelectedAdmin(e.target.value); setCurrentPage(1); }}
                  className="w-full p-2 bg-neutral-50 border border-neutral-200 rounded-xl font-medium focus:ring-2 focus:ring-purple-600"
                >
                  <option value="all">Semua Admin</option>
                  {uniqueAdmins.map(a => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>

              {/* Action Filter */}
              <div>
                <label className="block font-bold text-neutral-600 mb-1">Tipe Tindakan</label>
                <select
                  value={selectedAction}
                  onChange={(e) => { setSelectedAction(e.target.value); setCurrentPage(1); }}
                  className="w-full p-2 bg-neutral-50 border border-neutral-200 rounded-xl font-medium focus:ring-2 focus:ring-purple-600 font-mono text-[11px]"
                >
                  <option value="all">Semua Tindakan</option>
                  {uniqueActions.map(act => (
                    <option key={act} value={act}>{act}</option>
                  ))}
                </select>
              </div>

              {/* Tenant Filter */}
              <div>
                <label className="block font-bold text-neutral-600 mb-1">Tenant Target</label>
                <select
                  value={selectedTenant}
                  onChange={(e) => { setSelectedTenant(e.target.value); setCurrentPage(1); }}
                  className="w-full p-2 bg-neutral-50 border border-neutral-200 rounded-xl font-medium focus:ring-2 focus:ring-purple-600"
                >
                  <option value="all">Semua Tenant</option>
                  {uniqueTenants.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              {/* Entity Filter */}
              <div>
                <label className="block font-bold text-neutral-600 mb-1">Tipe Entity</label>
                <select
                  value={selectedEntity}
                  onChange={(e) => { setSelectedEntity(e.target.value); setCurrentPage(1); }}
                  className="w-full p-2 bg-neutral-50 border border-neutral-200 rounded-xl font-medium focus:ring-2 focus:ring-purple-600"
                >
                  <option value="all">Semua Entitas</option>
                  {uniqueEntities.map(ent => (
                    <option key={ent} value={ent}>{ent}</option>
                  ))}
                </select>
              </div>

              {/* Severity Filter */}
              <div>
                <label className="block font-bold text-neutral-600 mb-1">Tingkat Keparahan</label>
                <select
                  value={selectedSeverity}
                  onChange={(e) => { setSelectedSeverity(e.target.value); setCurrentPage(1); }}
                  className="w-full p-2 bg-neutral-50 border border-neutral-200 rounded-xl font-medium focus:ring-2 focus:ring-purple-600"
                >
                  <option value="all">Semua Severity</option>
                  <option value="info">Info</option>
                  <option value="warning">Warning</option>
                  <option value="critical font-bold text-red-600">Critical / Danger</option>
                </select>
              </div>

              {/* Status Filter */}
              <div>
                <label className="block font-bold text-neutral-600 mb-1">Status Eksekusi</label>
                <select
                  value={selectedStatus}
                  onChange={(e) => { setSelectedStatus(e.target.value); setCurrentPage(1); }}
                  className="w-full p-2 bg-neutral-50 border border-neutral-200 rounded-xl font-medium focus:ring-2 focus:ring-purple-600"
                >
                  <option value="all">Semua Status</option>
                  <option value="success">Success</option>
                  <option value="failed">Failed</option>
                  <option value="unauthorized">Unauthorized</option>
                  <option value="pending">Pending</option>
                </select>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Active Filter Chips & Reset Bar */}
        {activeFiltersCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-100 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-neutral-500 font-bold mr-1">Filter Aktif:</span>
              {searchTerm && (
                <span className="px-2.5 py-1 bg-purple-50 text-purple-900 rounded-lg text-[11px] font-semibold border border-purple-200 flex items-center gap-1">
                  Cari: "{searchTerm}"
                  <button onClick={() => setSearchTerm('')} className="hover:text-purple-600"><X className="w-3 h-3" /></button>
                </span>
              )}
              {selectedAdmin !== 'all' && (
                <span className="px-2.5 py-1 bg-purple-50 text-purple-900 rounded-lg text-[11px] font-semibold border border-purple-200 flex items-center gap-1">
                  Admin: {selectedAdmin}
                  <button onClick={() => setSelectedAdmin('all')} className="hover:text-purple-600"><X className="w-3 h-3" /></button>
                </span>
              )}
              {selectedAction !== 'all' && (
                <span className="px-2.5 py-1 bg-purple-50 text-purple-900 rounded-lg text-[11px] font-semibold border border-purple-200 flex items-center gap-1 font-mono">
                  {selectedAction}
                  <button onClick={() => setSelectedAction('all')} className="hover:text-purple-600"><X className="w-3 h-3" /></button>
                </span>
              )}
              {selectedTenant !== 'all' && (
                <span className="px-2.5 py-1 bg-purple-50 text-purple-900 rounded-lg text-[11px] font-semibold border border-purple-200 flex items-center gap-1">
                  Tenant: {selectedTenant}
                  <button onClick={() => setSelectedTenant('all')} className="hover:text-purple-600"><X className="w-3 h-3" /></button>
                </span>
              )}
              {selectedSeverity !== 'all' && (
                <span className="px-2.5 py-1 bg-purple-50 text-purple-900 rounded-lg text-[11px] font-semibold border border-purple-200 flex items-center gap-1">
                  Severity: {selectedSeverity.toUpperCase()}
                  <button onClick={() => setSelectedSeverity('all')} className="hover:text-purple-600"><X className="w-3 h-3" /></button>
                </span>
              )}
            </div>

            <button
              onClick={handleResetFilters}
              className="text-neutral-500 hover:text-red-600 font-bold text-xs flex items-center gap-1 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Semua Filter</span>
            </button>
          </div>
        )}
      </div>

      {/* 4. ENTERPRISE DATA TABLE WITH STICKY HEADER & PAGINATION */}
      <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-xs overflow-hidden w-full space-y-0">
        {/* Table Top Controls Bar (Record Counts & Rows Per Page) */}
        <div className="p-4 bg-neutral-50/70 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 font-medium text-neutral-600">
            <span>Menampilkan</span>
            <span className="font-extrabold text-neutral-900">
              {totalRecords === 0 ? 0 : (currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, totalRecords)}
            </span>
            <span>dari</span>
            <span className="font-extrabold text-neutral-900">{totalRecords.toLocaleString('id-ID')}</span>
            <span>catatan log audit</span>
            {totalRecords !== fullLogsDataset.length && (
              <span className="text-[11px] text-purple-800 font-bold bg-purple-50 px-2 py-0.5 rounded-md">
                (Diterapkan filter dari total {fullLogsDataset.length.toLocaleString('id-ID')} data)
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-neutral-500 font-bold">Baris per halaman:</span>
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
              className="p-1.5 bg-white border border-neutral-200 rounded-xl font-bold text-xs focus:ring-2 focus:ring-purple-600 shadow-2xs"
            >
              <option value={10}>10 Baris</option>
              <option value={25}>25 Baris</option>
              <option value={50}>50 Baris</option>
              <option value={100}>100 Baris</option>
            </select>
          </div>
        </div>

        {/* Scrollable Table Area with Sticky Header */}
        <div className="overflow-x-auto w-full max-h-[620px]">
          <table className="w-full text-left text-xs border-collapse min-w-[1000px]">
            <thead className="sticky top-0 bg-neutral-50/95 backdrop-blur-xs z-10 border-b border-neutral-200">
              <tr className="text-neutral-500 uppercase tracking-wider font-bold">
                <th onClick={() => handleSort('timestamp')} className="py-3.5 px-4 cursor-pointer hover:bg-neutral-100 transition select-none">
                  <div className="flex items-center gap-1.5">
                    <span>WAKTU & IP</span>
                    <ArrowUpDown className="w-3 h-3 text-neutral-400" />
                  </div>
                </th>

                <th onClick={() => handleSort('adminName')} className="py-3.5 px-4 cursor-pointer hover:bg-neutral-100 transition select-none">
                  <div className="flex items-center gap-1.5">
                    <span>ADMIN AKTOR</span>
                    <ArrowUpDown className="w-3 h-3 text-neutral-400" />
                  </div>
                </th>

                <th onClick={() => handleSort('action')} className="py-3.5 px-4 cursor-pointer hover:bg-neutral-100 transition select-none">
                  <div className="flex items-center gap-1.5">
                    <span>TINDAKAN</span>
                    <ArrowUpDown className="w-3 h-3 text-neutral-400" />
                  </div>
                </th>

                <th onClick={() => handleSort('tenantName')} className="py-3.5 px-4 cursor-pointer hover:bg-neutral-100 transition select-none">
                  <div className="flex items-center gap-1.5">
                    <span>TARGET / TENANT</span>
                    <ArrowUpDown className="w-3 h-3 text-neutral-400" />
                  </div>
                </th>

                <th onClick={() => handleSort('severity')} className="py-3.5 px-4 cursor-pointer hover:bg-neutral-100 transition select-none">
                  <div className="flex items-center gap-1.5">
                    <span>SEVERITY</span>
                    <ArrowUpDown className="w-3 h-3 text-neutral-400" />
                  </div>
                </th>

                <th onClick={() => handleSort('status')} className="py-3.5 px-4 cursor-pointer hover:bg-neutral-100 transition select-none">
                  <div className="flex items-center gap-1.5">
                    <span>STATUS</span>
                    <ArrowUpDown className="w-3 h-3 text-neutral-400" />
                  </div>
                </th>

                <th className="py-3.5 px-4">RINGKASAN KEJADIAN</th>
                <th className="py-3.5 px-4 text-center">INSPEKSI</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-neutral-100 font-medium">
              {paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-neutral-400 space-y-3">
                    <Database className="w-10 h-10 mx-auto text-neutral-300 stroke-1" />
                    <p className="font-bold text-neutral-700 text-sm">Tidak Ada Log Audit yang Sesuai Filter</p>
                    <p className="text-xs text-neutral-400 max-w-sm mx-auto">
                      Coba sesuaikan kata kunci pencarian, rentang tanggal, atau hapus filter aktif Anda.
                    </p>
                    <button
                      onClick={handleResetFilters}
                      className="px-4 py-2 bg-purple-950 text-white rounded-xl text-xs font-bold hover:bg-black transition mt-2 inline-flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Filter</span>
                    </button>
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((log) => (
                  <tr
                    key={log.id}
                    onClick={() => setSelectedLogForDetails(log)}
                    className="hover:bg-purple-50/40 transition cursor-pointer group"
                  >
                    {/* Timestamp & IP */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-mono text-[11px] font-bold text-neutral-900">
                        {new Date(log.timestamp).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </div>
                      <div className="font-mono text-[10px] text-neutral-500">
                        {new Date(log.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </div>
                      <div className="font-mono text-[10px] text-purple-700 font-bold mt-0.5 flex items-center gap-1">
                        <span>IP: {log.ipAddress}</span>
                        {log.location && <span className="text-[9px] text-neutral-400">({log.location.split(',')[0]})</span>}
                      </div>
                    </td>

                    {/* Admin User */}
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-neutral-900 leading-tight">{log.adminName}</div>
                      <div className="text-[11px] text-neutral-500">{log.adminEmail}</div>
                      {log.adminRole && (
                        <span className="text-[9px] font-bold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-100 inline-block mt-0.5">
                          {log.adminRole}
                        </span>
                      )}
                    </td>

                    {/* Action Code */}
                    <td className="py-3.5 px-4">
                      <span className="font-mono text-[11px] font-bold px-2 py-1 bg-neutral-100 text-neutral-800 rounded-md border border-neutral-200 group-hover:border-purple-300 group-hover:bg-purple-100 transition inline-block">
                        {log.action}
                      </span>
                    </td>

                    {/* Target / Tenant */}
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-neutral-900">{log.tenantName || log.target}</div>
                      {log.entityType && (
                        <div className="text-[10px] font-mono text-neutral-400 mt-0.5">
                          Entity: {log.entityType} {log.entityId ? `(${log.entityId})` : ''}
                        </div>
                      )}
                    </td>

                    {/* Severity Badge */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {renderSeverityBadge(log.severity)}
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {renderStatusBadge(log.status)}
                    </td>

                    {/* Details Summary */}
                    <td className="py-3.5 px-4 text-neutral-600 max-w-xs truncate leading-snug">
                      {log.details}
                    </td>

                    {/* Actions / Inspect Button */}
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLogForDetails(log);
                        }}
                        className="p-2 bg-neutral-100 group-hover:bg-purple-950 group-hover:text-white text-neutral-700 rounded-xl transition shadow-2xs inline-flex items-center gap-1 text-xs font-bold"
                        title="Lihat Rincian Audit Lengkap"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span className="hidden xl:inline">Detail</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 bg-neutral-50/80 border-t border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-medium">
          <div className="text-neutral-500">
            Halaman <span className="font-bold text-neutral-900">{currentPage}</span> dari <span className="font-bold text-neutral-900">{totalPages}</span>
          </div>

          <div className="flex items-center gap-1.5">
            {/* First Page */}
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="p-2 rounded-xl bg-white border border-neutral-200 text-neutral-600 disabled:opacity-40 disabled:hover:bg-white hover:bg-neutral-100 transition"
              title="Halaman Pertama"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>

            {/* Prev Page */}
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-3 py-2 rounded-xl bg-white border border-neutral-200 text-neutral-700 disabled:opacity-40 disabled:hover:bg-white hover:bg-neutral-100 transition font-bold flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Sebelumnya</span>
            </button>

            {/* Page Numbers */}
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum = currentPage;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }

                return (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`w-8 h-8 rounded-xl font-bold transition text-xs ${
                      currentPage === pageNum
                        ? 'bg-purple-950 text-white shadow-xs'
                        : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>

            {/* Next Page */}
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-3 py-2 rounded-xl bg-white border border-neutral-200 text-neutral-700 disabled:opacity-40 disabled:hover:bg-white hover:bg-neutral-100 transition font-bold flex items-center gap-1"
            >
              <span>Selanjutnya</span>
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Last Page */}
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
              className="p-2 rounded-xl bg-white border border-neutral-200 text-neutral-600 disabled:opacity-40 disabled:hover:bg-white hover:bg-neutral-100 transition"
              title="Halaman Terakhir"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 5. RIGHT-SIDE DETAIL DRAWER (SLIDE-OVER INSPECTION PANEL) */}
      <AnimatePresence>
        {selectedLogForDetails && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end">
            {/* Click outside backdrop to close */}
            <div className="absolute inset-0" onClick={() => setSelectedLogForDetails(null)}></div>

            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative z-10 w-full max-w-2xl bg-white h-full shadow-2xl overflow-y-auto flex flex-col border-l border-neutral-200"
            >
              {/* Drawer Sticky Header */}
              <div className="sticky top-0 bg-white/95 backdrop-blur-md p-6 border-b border-neutral-200 flex items-center justify-between z-10">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded border border-purple-200">
                      ID: {selectedLogForDetails.id}
                    </span>
                    {renderSeverityBadge(selectedLogForDetails.severity)}
                    {renderStatusBadge(selectedLogForDetails.status)}
                  </div>
                  <h3 className="text-lg font-extrabold text-neutral-900 mt-1 font-mono">
                    {selectedLogForDetails.action}
                  </h3>
                </div>

                <button
                  onClick={() => setSelectedLogForDetails(null)}
                  className="p-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-600 rounded-xl transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Content Body */}
              <div className="p-6 space-y-6 flex-1 text-xs">
                {/* Event Full Narrative Description */}
                <div className="p-4 bg-purple-50/50 rounded-2xl border border-purple-100 space-y-1">
                  <span className="font-bold text-purple-900 text-[10px] uppercase tracking-wider block">
                    Narasinya / Ringkasan Peristiwa
                  </span>
                  <p className="text-neutral-800 font-medium text-sm leading-relaxed">
                    {selectedLogForDetails.details}
                  </p>
                </div>

                {/* Grid Section 1: Admin & Origin Context */}
                <div className="space-y-3">
                  <h4 className="font-extrabold text-neutral-900 text-xs uppercase tracking-wider text-purple-800 flex items-center gap-1.5">
                    <User className="w-4 h-4 text-purple-700" />
                    Detail Aktor Admin & Lokasi Asal
                  </h4>

                  <div className="grid grid-cols-2 gap-3 bg-neutral-50 p-4 rounded-2xl border border-neutral-200/80">
                    <div>
                      <span className="text-neutral-400 font-bold block mb-0.5">NAMA ADMIN</span>
                      <p className="font-bold text-neutral-900 text-sm">{selectedLogForDetails.adminName}</p>
                      <p className="text-neutral-500">{selectedLogForDetails.adminEmail}</p>
                      {selectedLogForDetails.adminRole && (
                        <p className="text-purple-700 font-bold mt-1">{selectedLogForDetails.adminRole}</p>
                      )}
                    </div>

                    <div>
                      <span className="text-neutral-400 font-bold block mb-0.5">IP ADDRESS & LOKASI</span>
                      <p className="font-mono font-bold text-neutral-900 text-sm">{selectedLogForDetails.ipAddress}</p>
                      <p className="text-neutral-600 mt-0.5">{selectedLogForDetails.location || 'Lokasi Terdaftar: Indonesia (ID)'}</p>
                      {selectedLogForDetails.sessionId && (
                        <p className="font-mono text-[10px] text-neutral-400 mt-1 truncate">Session: {selectedLogForDetails.sessionId}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Grid Section 2: Technical & Client Context */}
                <div className="space-y-3">
                  <h4 className="font-extrabold text-neutral-900 text-xs uppercase tracking-wider text-purple-800 flex items-center gap-1.5">
                    <Server className="w-4 h-4 text-purple-700" />
                    Konteks Perangkat & Infrastruktur
                  </h4>

                  <div className="grid grid-cols-2 gap-3 bg-neutral-50 p-4 rounded-2xl border border-neutral-200/80 font-mono text-[11px]">
                    <div>
                      <span className="text-neutral-400 font-bold block mb-0.5 font-sans">REQUEST ID</span>
                      <p className="font-bold text-purple-800 truncate">{selectedLogForDetails.requestId || 'req-standard-system'}</p>
                    </div>

                    <div>
                      <span className="text-neutral-400 font-bold block mb-0.5 font-sans">API ENDPOINT</span>
                      <p className="font-bold text-neutral-800 truncate">{selectedLogForDetails.apiEndpoint || 'N/A Internal Operation'}</p>
                    </div>

                    <div>
                      <span className="text-neutral-400 font-bold block mb-0.5 font-sans">BROWSER / CLIENT</span>
                      <p className="text-neutral-700">{selectedLogForDetails.browser || 'Chrome 126.0 Enterprise'}</p>
                    </div>

                    <div>
                      <span className="text-neutral-400 font-bold block mb-0.5 font-sans">SYSTEM OPERATING SYSTEM</span>
                      <p className="text-neutral-700">{selectedLogForDetails.os || 'macOS / Linux Container'}</p>
                    </div>
                  </div>
                </div>

                {/* Section 3: Before / After Diff Viewer */}
                {(selectedLogForDetails.beforeValue || selectedLogForDetails.afterValue) && (
                  <div className="space-y-3">
                    <h4 className="font-extrabold text-neutral-900 text-xs uppercase tracking-wider text-purple-800 flex items-center gap-1.5">
                      <FileCode className="w-4 h-4 text-purple-700" />
                      Komparasi Perubahan Perubahan State (Before vs After Diff)
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-[11px]">
                      {/* Before State */}
                      <div className="p-3 bg-red-50/60 rounded-2xl border border-red-200">
                        <span className="font-bold text-red-800 block mb-1 font-sans">STATE SEBELUMNYA (BEFORE)</span>
                        <pre className="whitespace-pre-wrap text-red-900 overflow-x-auto">
                          {typeof selectedLogForDetails.beforeValue === 'object' 
                            ? JSON.stringify(selectedLogForDetails.beforeValue, null, 2)
                            : String(selectedLogForDetails.beforeValue || '{}')}
                        </pre>
                      </div>

                      {/* After State */}
                      <div className="p-3 bg-emerald-50/60 rounded-2xl border border-emerald-200">
                        <span className="font-bold text-emerald-800 block mb-1 font-sans">STATE SESUDAHNYA (AFTER)</span>
                        <pre className="whitespace-pre-wrap text-emerald-900 overflow-x-auto">
                          {typeof selectedLogForDetails.afterValue === 'object'
                            ? JSON.stringify(selectedLogForDetails.afterValue, null, 2)
                            : String(selectedLogForDetails.afterValue || '{}')}
                        </pre>
                      </div>
                    </div>
                  </div>
                )}

                {/* Section 4: Full Lifecycle Event Timeline */}
                <div className="space-y-3">
                  <h4 className="font-extrabold text-neutral-900 text-xs uppercase tracking-wider text-purple-800 flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-purple-700" />
                    Timeline Siklus Kejadian Peristiwa
                  </h4>

                  <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200/80 space-y-3">
                    {(selectedLogForDetails.timeline && selectedLogForDetails.timeline.length > 0) ? (
                      selectedLogForDetails.timeline.map((item, idx) => (
                        <div key={idx} className="flex items-start gap-3 relative pb-2 last:pb-0">
                          {idx < (selectedLogForDetails.timeline?.length || 0) - 1 && (
                            <div className="absolute left-[11px] top-5 bottom-0 w-0.5 bg-neutral-200"></div>
                          )}
                          <div className={`p-1 rounded-full shrink-0 mt-0.5 ${
                            item.status === 'failed' ? 'bg-red-500 text-white' :
                            item.status === 'warning' ? 'bg-amber-500 text-white' :
                            'bg-purple-900 text-white'
                          }`}>
                            <Check className="w-3 h-3" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-neutral-900 text-xs">{item.event}</span>
                              <span className="font-mono text-[10px] text-neutral-400">
                                {new Date(item.time).toLocaleTimeString('id-ID')}
                              </span>
                            </div>
                            {item.note && <p className="text-neutral-500 text-[11px] mt-0.5">{item.note}</p>}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-start gap-3">
                          <div className="p-1 rounded-full bg-purple-900 text-white shrink-0 mt-0.5">
                            <Check className="w-3 h-3" />
                          </div>
                          <div>
                            <span className="font-bold text-neutral-900">Request Diterima & Divalidasi</span>
                            <p className="text-neutral-500 text-[11px]">Sesi auth divalidasi oleh API Gateway</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <div className="p-1 rounded-full bg-purple-900 text-white shrink-0 mt-0.5">
                            <Check className="w-3 h-3" />
                          </div>
                          <div>
                            <span className="font-bold text-neutral-900">Eksekusi Tindakan Audit & Komit</span>
                            <p className="text-neutral-500 text-[11px]">Database state diperbarui dan log dikirim ke immutable vault</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Drawer Footer Utility Bar */}
              <div className="p-4 bg-neutral-50 border-t border-neutral-200 flex items-center justify-between gap-3">
                <button
                  onClick={() => handleCopyLogJson(selectedLogForDetails)}
                  className="px-4 py-2 bg-white border border-neutral-200 hover:bg-neutral-100 text-neutral-800 rounded-xl font-bold text-xs transition flex items-center gap-1.5 shadow-2xs"
                >
                  {copySuccess ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-purple-700" />}
                  <span>{copySuccess ? 'Tercopy ke Clipboard' : 'Salin JSON Record'}</span>
                </button>

                <button
                  onClick={() => setSelectedLogForDetails(null)}
                  className="px-5 py-2 bg-purple-950 hover:bg-black text-white rounded-xl text-xs font-bold transition shadow-xs"
                >
                  Tutup Drawer
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

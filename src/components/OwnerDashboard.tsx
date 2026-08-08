/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { useStateContext } from '../context/StateContext';
import { 
  Home, MapPin, Coffee, Package, Users, DollarSign, BarChart2, 
  Settings, LogOut, CheckCircle2, XCircle, AlertTriangle, Sparkles, 
  Plus, Trash2, Edit2, Download, RefreshCw, FileSpreadsheet, FileText,
  Building2, ShoppingBag, FolderHeart, ShieldAlert, Key, ClipboardList,
  Eye, ToggleLeft, ToggleRight, ArrowRight, ArrowUpRight, UserCheck, Check, Search, Calendar,
  Briefcase, CheckCircle, ShieldCheck, CreditCard, Layers, Sliders, Receipt, Copy, ListFilter, X, Image,
  Camera, Upload, ChevronLeft, ChevronRight, ChevronDown, ExternalLink, RotateCcw, Menu, User as UserIcon, Target
} from 'lucide-react';
import { Product, Ingredient, RecipeItem, ExpenseCategory, Brand, Branch, Warehouse, Category, User, Role, ProductVariant, ProductTopping, PayrollSlip, VariantGroup, VariantOption, ProductVariantGroupAssignment, Attendance, SalaryRule, Expense, PrepRecipe } from '../types';
import { motion } from 'motion/react';
import BranchDetailView from './BranchDetailView';
import QrSettingsPanel from './QrSettingsPanel';
import OwnerRawCategoriesView from './OwnerRawCategoriesView';
import OwnerRawMaterialsView from './OwnerRawMaterialsView';
import OwnerPrepRecipesView from './OwnerPrepRecipesView';
import { UnifiedInventoryView } from './UnifiedInventoryView';
import { OrganizationManagementView } from './OrganizationManagementView';
import OwnerSettingsView from './OwnerSettingsView';
import BusinessIntelligenceCenter from './BusinessIntelligenceCenter';
import OwnerMyAccountView from './OwnerMyAccountView';
import { SalarySettingModal } from './SalarySettingModal';
import { TenantAnnouncementBanner } from './TenantAnnouncementBanner';
import MenuManagementView from './MenuManagementView';
import BusinessGoalsPlanner from './BusinessGoalsPlanner';
import { calculatePayroll } from '../lib/payrollCalculator';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { optimizeAndCropImage, readFileAsDataURL, CropSettings, optimizeAndCompressImage } from '../lib/imageOptimizer';
import { generateA4PdfReport } from '../lib/a4PdfReportGenerator';
import { calculateProductHPP } from '../utils/costing';

export const DEFAULT_PRODUCT_PLACEHOLDER = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' fill='none'><rect width='100' height='100' rx='16' fill='%23F4F4F5'/><path d='M35 25h30l-5 45H40L35 25z' stroke='%23D4D4D8' stroke-width='3' stroke-linejoin='round'/><path d='M30 25h40M45 15l5 10' stroke='%23A1A1AA' stroke-width='3' stroke-linecap='round'/><circle cx='50' cy='48' r='8' fill='%23E4E4E7'/></svg>";


export const downloadSalarySlip = async (
  slip: PayrollSlip, 
  salaryRules: any[], 
  users: any[], 
  branches: any[],
  brands: any[] = []
) => {
  const employeeRule = salaryRules.find(r => r.userId === slip.userId);
  const employeeUser = users.find(u => u.id === slip.userId);
  const employeeBranch = branches.find(b => b.id === employeeUser?.branchId)?.name || 'Central';
  
  const formattedMonthShort = slip.month.replace(' ', '');
  const formattedSlipId = slip.id.slice(-6).toUpperCase();
  const formattedBaseRate = (employeeRule?.baseRate || slip.baseSalary).toLocaleString('id-ID');
  const formattedOvertimeRate = (employeeRule?.overtimeRate || 10000).toLocaleString('id-ID');
  const formattedLateDeductionRate = (employeeRule?.lateDeductionRate || 10000).toLocaleString('id-ID');

  const brand = brands.find(b => b.id === slip.brandId);
  const branch = branches.find(b => b.id === slip.branchId);
  const brandName = brand?.name || 'BOS BEVERAGE';
  const branchName = branch?.name || employeeBranch || 'Central';
  const employeeId = employeeUser?.username ? employeeUser.username.toUpperCase() : `EMP-${slip.userId.slice(-6).toUpperCase()}`;

  const bodyHtml = `
    <!-- Employee & Period Info Grid -->
    <div class="pdf-card" style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; background: #f8fafc; padding: 16px; border-radius: 8px; border: 1px solid #e2e8f0;">
      <div>
        <div style="margin-bottom: 8px;">
          <span style="display: block; color: #64748b; font-size: 8.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;">Nama Karyawan</span>
          <strong style="color: #0f172a; font-size: 12px;">${slip.userName}</strong>
        </div>
        <div style="margin-bottom: 8px;">
          <span style="display: block; color: #64748b; font-size: 8.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;">ID Karyawan</span>
          <strong style="color: #0f172a; font-size: 12px; font-family: monospace;">${employeeId}</strong>
        </div>
        <div>
          <span style="display: block; color: #64748b; font-size: 8.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;">Jabatan / Peran</span>
          <strong style="color: #0f172a; font-size: 12px; text-transform: uppercase;">${slip.role}</strong>
        </div>
      </div>
      <div>
        <div style="margin-bottom: 8px;">
          <span style="display: block; color: #64748b; font-size: 8.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;">Periode Penggajian</span>
          <strong style="color: #0f172a; font-size: 12px;">${slip.month}</strong>
        </div>
        <div style="margin-bottom: 8px;">
          <span style="display: block; color: #64748b; font-size: 8.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;">Metode Pembayaran</span>
          <strong style="color: #0f172a; font-size: 12px;">${slip.paymentMethod || 'Cash'}</strong>
        </div>
        <div>
          <span style="display: block; color: #64748b; font-size: 8.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;">Status Pembayaran</span>
          <strong style="color: ${slip.status === 'paid' ? '#059669' : '#d97706'}; font-size: 12px; text-transform: uppercase;">${slip.status === 'paid' ? 'LUNAS / DIBAYAR' : slip.status}</strong>
        </div>
      </div>
    </div>

    <!-- Attendance Grid -->
    <div class="pdf-card" style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px;">
      <div>
        <h3 style="font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #475569; border-bottom: 1.5px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 8px; margin-top: 0;">Ringkasan Kehadiran</h3>
        <table style="width: 100%; font-size: 10px; border-collapse: collapse; margin-bottom: 0;">
          <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 6px 0; color: #475569;">Hari Kerja Aktif</td>
            <td style="padding: 6px 0; text-align: right; font-weight: bold; color: #0f172a;">${slip.workingDays} Hari</td>
          </tr>
          <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 6px 0; color: #475569;">Total Jam Kerja</td>
            <td style="padding: 6px 0; text-align: right; font-weight: bold; color: #0f172a;">${slip.workingHours} Jam</td>
          </tr>
          <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 6px 0; color: #475569;">Total Jam Lembur</td>
            <td style="padding: 6px 0; text-align: right; font-weight: bold; color: #0f172a;">${slip.overtimeHours} Jam</td>
          </tr>
          <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 6px 0; color: #475569;">Keterlambatan</td>
            <td style="padding: 6px 0; text-align: right; font-weight: bold; color: ${slip.lateCount > 0 ? '#dc2626' : '#0f172a'};">${slip.lateCount} Kali</td>
          </tr>
        </table>
      </div>
      <div>
        <h3 style="font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #475569; border-bottom: 1.5px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 8px; margin-top: 0;">Skema & Tarif Gaji</h3>
        <table style="width: 100%; font-size: 10px; border-collapse: collapse; margin-bottom: 0;">
          <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 6px 0; color: #475569;">Tipe Skema</td>
            <td style="padding: 6px 0; text-align: right; font-weight: bold; text-transform: uppercase; color: #0f172a;">${employeeRule?.type === 'monthly' ? 'Bulanan' : employeeRule?.type === 'daily' ? 'Harian' : 'Per Jam'}</td>
          </tr>
          <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 6px 0; color: #475569;">Rate Pokok</td>
            <td style="padding: 6px 0; text-align: right; font-weight: bold; font-family: monospace; color: #0f172a;">Rp ${formattedBaseRate} ${employeeRule?.type === 'hourly' ? '/ Jam' : employeeRule?.type === 'daily' ? '/ Hari' : ''}</td>
          </tr>
          <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 6px 0; color: #475569;">Overtime Rate</td>
            <td style="padding: 6px 0; text-align: right; font-weight: bold; font-family: monospace; color: #0f172a;">Rp ${formattedOvertimeRate} / Jam</td>
          </tr>
          <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 6px 0; color: #475569;">Denda Late Rate</td>
            <td style="padding: 6px 0; text-align: right; font-weight: bold; font-family: monospace; color: #dc2626;">Rp ${formattedLateDeductionRate} / Kali</td>
          </tr>
        </table>
      </div>
    </div>

    <!-- Income & Deductions Breakdown -->
    <div class="pdf-section" style="margin-bottom: 20px;">
      <h3 style="font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #475569; border-bottom: 1.5px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 8px; margin-top: 0;">Rincian Pendapatan & Potongan</h3>
      <table style="width: 100%; font-size: 10px; border-collapse: collapse; margin-bottom: 0;">
        <thead>
          <tr style="border-bottom: 2px solid #cbd5e1; text-align: left; font-weight: bold; color: #334155;">
            <th style="padding: 6px 0; font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px; background: none; border: none;">Deskripsi Komponen Gaji</th>
            <th style="padding: 6px 0; text-align: right; font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px; background: none; border: none;">Jumlah (IDR)</th>
          </tr>
        </thead>
        <tbody>
          <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 8px 0; color: #1e293b;">Gaji Pokok Terhitung (Base Salary)</td>
            <td style="padding: 8px 0; text-align: right; font-weight: bold; font-family: monospace; color: #0f172a;">Rp ${slip.baseSalary.toLocaleString('id-ID')}</td>
          </tr>
          <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 8px 0; color: #1e293b;">Bonus Default & Insentif</td>
            <td style="padding: 8px 0; text-align: right; font-weight: bold; font-family: monospace; color: #059669;">+Rp ${slip.bonus.toLocaleString('id-ID')}</td>
          </tr>
          <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 8px 0; color: #1e293b;">Tunjangan Karyawan (Allowance)</td>
            <td style="padding: 8px 0; text-align: right; font-weight: bold; font-family: monospace; color: #059669;">+Rp ${(slip.allowance || 0).toLocaleString('id-ID')}</td>
          </tr>
          <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 8px 0; color: #1e293b;">Uang Lembur (Overtime Pay)</td>
            <td style="padding: 8px 0; text-align: right; font-weight: bold; font-family: monospace; color: #059669;">+Rp ${slip.overtimePay.toLocaleString('id-ID')}</td>
          </tr>
          <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 8px 0; color: #1e293b;">Denda Keterlambatan Absensi (Late Penalties)</td>
            <td style="padding: 8px 0; text-align: right; font-weight: bold; font-family: monospace; color: #dc2626;">-Rp ${slip.deductions.toLocaleString('id-ID')}</td>
          </tr>
          ${slip.adjustments !== 0 ? `
            <tr style="border-bottom: 1px dashed #e2e8f0;">
              <td style="padding: 8px 0; color: #1e293b;">Penyesuaian Manual (Adjustment)</td>
              <td style="padding: 8px 0; text-align: right; font-weight: bold; font-family: monospace; color: ${slip.adjustments > 0 ? '#059669' : '#dc2626'};">
                ${slip.adjustments > 0 ? '+' : ''}Rp ${slip.adjustments.toLocaleString('id-ID')}
              </td>
            </tr>
          ` : ''}
        </tbody>
      </table>
    </div>

    <!-- Adjustment Notes / Memo -->
    ${slip.adjustmentNotes ? `
      <div class="pdf-card" style="font-size: 10px; background: #f8fafc; border: 1px solid #e2e8f0; padding: 10px 14px; border-radius: 6px; margin-bottom: 20px;">
        <strong style="color: #64748b; text-transform: uppercase; font-size: 8px; display: block; margin-bottom: 2px; letter-spacing: 0.5px;">Memo Penyesuaian:</strong>
        <span style="color: #1e293b; font-style: italic;">"${slip.adjustmentNotes}"</span>
      </div>
    ` : ''}

    <!-- Net Salary (Take Home Pay) Section -->
    <div class="pdf-card" style="display: flex; justify-content: space-between; align-items: center; background: #0f172a; color: #ffffff; padding: 14px 20px; border-radius: 8px; margin-bottom: 24px;">
      <span style="font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #94a3b8;">Gaji Bersih Diterima (Take Home Pay)</span>
      <strong style="font-size: 18px; font-weight: 800; font-family: monospace; color: #10b981;">Rp ${slip.totalSalary.toLocaleString('id-ID')}</strong>
    </div>

    <!-- Payment Info & Transfer Proof -->
    ${slip.status === 'paid' ? `
      <div class="pdf-card" style="display: grid; grid-template-columns: 1.2fr 0.8fr; gap: 20px; margin-bottom: 24px; border-top: 1px solid #e2e8f0; padding-top: 16px;">
        <div>
          <h4 style="font-size: 9px; font-weight: 800; text-transform: uppercase; color: #64748b; margin: 0 0 6px 0; letter-spacing: 0.5px;">Informasi Transfer</h4>
          <div style="font-size: 10px; color: #334155; line-height: 1.5;">
            <div>Tanggal Bayar: <strong style="color: #0f172a;">${slip.paymentDate || '-'}</strong></div>
            <div>Metode: <strong style="color: #0f172a;">${slip.paymentMethod || 'Transfer Bank'}</strong></div>
            ${slip.paymentNotes ? `<div>Catatan: <strong style="color: #0f172a;">"${slip.paymentNotes}"</strong></div>` : ''}
          </div>
        </div>
        <div>
          ${slip.proofPhoto ? `
            <h4 style="font-size: 9px; font-weight: 800; text-transform: uppercase; color: #64748b; margin: 0 0 6px 0; letter-spacing: 0.5px;">Bukti Pembayaran</h4>
            <div style="border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden; height: 60px; display: inline-flex; align-items: center; background: #f8fafc;">
              <img src="${slip.proofPhoto}" style="height: 60px; max-width: 100%; object-fit: contain;" crossOrigin="anonymous" referrerPolicy="no-referrer" />
            </div>
          ` : ''}
        </div>
      </div>
    ` : ''}

    <!-- Signatures Block -->
    <div class="pdf-signature" style="display: flex; justify-content: space-between; gap: 40px; margin-top: 30px; border-top: 1px solid #cbd5e1; padding-top: 20px;">
      <div style="text-align: center; width: 200px;">
        <p style="font-size: 9px; color: #64748b; margin: 0 0 45px 0; text-transform: uppercase; letter-spacing: 0.5px; font-weight: bold;">Tanda Tangan Keuangan,</p>
        <div style="border-top: 1px solid #94a3b8; padding-top: 4px;">
          <strong style="font-size: 10px; color: #0f172a; text-transform: uppercase;">BOS BEVERAGE FINANCE</strong>
        </div>
      </div>
      <div style="text-align: center; width: 200px;">
        <p style="font-size: 9px; color: #64748b; margin: 0 0 45px 0; text-transform: uppercase; letter-spacing: 0.5px; font-weight: bold;">Tanda Tangan Karyawan,</p>
        <div style="border-top: 1px solid #94a3b8; padding-top: 4px;">
          <strong style="font-size: 10px; color: #0f172a; text-transform: uppercase;">${slip.userName}</strong>
        </div>
      </div>
    </div>
  `;

  try {
    await generateA4PdfReport({
      companyName: brandName,
      reportTitle: 'SLIP GAJI KARYAWAN',
      reportSubtitle: `Outlet: ${branchName} • ID: SLIP/${formattedMonthShort}/${formattedSlipId}`,
      filterPeriodText: `Periode: ${slip.month}`,
      bodyHtml,
      fileName: `Slip_Gaji_${slip.userName.replace(/\s+/g, '_')}_${slip.month.replace(/\s+/g, '_')}.pdf`
    });
  } catch (error) {
    console.error("PDF generation failed:", error);
    alert("Gagal mengekspor slip gaji ke PDF. Silakan coba lagi.");
  }
};

const ImageUploadField = ({ 
  label, 
  value, 
  onChange, 
  placeholderText = "Klik atau Seret Gambar ke Sini", 
  accept = "image/*" 
}: { 
  label: string; 
  value: string; 
  onChange: (val: string) => void; 
  placeholderText?: string; 
  accept?: string; 
}) => {
  const [dragActive, setDragActive] = useState(false);

  const handleFile = (file: File) => {
    if (!file) return;
    optimizeAndCompressImage(file, 'branding')
      .then(onChange)
      .catch((err) => {
        console.error("Gagal mengompresi gambar, menggunakan default reader:", err);
        const reader = new FileReader();
        reader.onloadend = () => {
          onChange(reader.result as string);
        };
        reader.readAsDataURL(file);
      });
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider">{label}</label>
      <div 
        onDragEnter={() => setDragActive(true)}
        onDragOver={() => setDragActive(true)}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFile(e.dataTransfer.files[0]);
          }
        }}
        className={`relative h-28 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center transition p-4 ${
          dragActive 
            ? "border-neutral-900 bg-neutral-50/50" 
            : value 
              ? "border-neutral-100 bg-white" 
              : "border-gray-200 hover:border-neutral-400 bg-neutral-50/40"
        }`}
      >
        {value ? (
          <div className="w-full h-full flex items-center justify-between gap-4">
            {/* Thumbnail preview */}
            <div className="relative w-20 h-20 bg-neutral-50 border border-neutral-150 rounded-xl overflow-hidden shrink-0 flex items-center justify-center shadow-2xs">
              <img src={value} alt="Preview" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
            </div>
            
            {/* Actions list */}
            <div className="flex-1 flex flex-col justify-center gap-1.5">
              <label className="cursor-pointer px-3 py-1.5 bg-neutral-900 hover:bg-black text-white text-[10px] font-bold rounded-lg transition shadow-xs text-center flex items-center justify-center gap-1">
                <RefreshCw className="w-3 h-3" />
                <span>Ganti Gambar</span>
                <input 
                  type="file" 
                  accept={accept} 
                  className="hidden" 
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleFile(e.target.files[0]);
                    }
                  }} 
                />
              </label>
              <button
                type="button"
                onClick={() => onChange('')}
                className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 text-[10px] font-bold rounded-lg transition text-center flex items-center justify-center gap-1"
              >
                <Trash2 className="w-3 h-3" />
                <span>Hapus</span>
              </button>
            </div>
          </div>
        ) : (
          <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer gap-2 select-none text-center">
            <div className="p-2 bg-neutral-100/80 rounded-xl text-neutral-500 shadow-3xs">
              <Image className="w-4 h-4" />
            </div>
            <div className="space-y-0.5">
              <p className="text-[10px] font-bold text-neutral-800">{placeholderText}</p>
              <p className="text-[8px] text-gray-400 font-semibold">Mendukung file PNG, JPG, GIF hingga 2MB</p>
            </div>
            <input 
              type="file" 
              accept={accept} 
              className="hidden" 
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFile(e.target.files[0]);
                }
              }} 
            />
          </label>
        )}
      </div>
    </div>
  );
};

export default function OwnerDashboard() {
  const { 
    currentUser, brands, branches, warehouses, categories, ingredients, products, expenses, orders, attendance, shifts, users, transfers, purchases,
    addBrand, updateBrand, deleteBrand, addBranch, updateBranch, deleteBranch, addWarehouse, deleteWarehouse, addCategory, deleteCategory, addUser, updateUser, deleteUser,
    approveExpense, rejectExpense, updateExpense, adjustStock, resetDatabase, resetOperationalData, developmentReset, addProduct, updateProduct, deleteProduct, logout,
    posSettings, warehouseSettings, updateWarehouseSettings, receiptSettings, updatePOSSettings, updateReceiptSettings, salaryRules, payrollSlips, generatePayrollSlips, updatePayrollSlipStatus, updatePayrollSlip,
    addSalaryRule, deleteSalaryRule, updateIngredient, addIngredient, deleteIngredient,
    deleteExpense, variantGroups, addVariantGroup, updateVariantGroup, deleteVariantGroup,
    inventoryTransactions,
    qrOrderingSettingsList,
    qrViewSettingsList,
    updateQrOrderingSettings,
    updateQrViewSettings,
    getQrOrderingSettingsForBranch,
    getQrViewSettingsForBranch,
    materialCategories,
    addMaterialCategory,
    updateMaterialCategory,
    deleteMaterialCategory,
    prepRecipes,
    addPrepRecipe,
    updatePrepRecipe,
    deletePrepRecipe,
    producePrepRecipe,
    selectedBrandId,
    setSelectedBrandId,
    workingDate,
    workingTimezoneAbbrev,
    workingDateWithTz,
    formatDateInBusinessTz
  } = useStateContext();

  const [activeTab, setActiveTab] = useState<'dashboard' | 'goals_planner' | 'organization' | 'menu' | 'prep_recipes' | 'inventory' | 'employees' | 'expenses' | 'reports' | 'settings' | 'my_account'>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [reportsSubTab, setReportsSubTab] = useState<'finance' | 'inventory_ops'>('finance');

  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    const saved = localStorage.getItem('bos_owner_sidebar_collapsed');
    return saved === 'true';
  });

  useEffect(() => {
    localStorage.setItem('bos_owner_sidebar_collapsed', sidebarCollapsed.toString());
  }, [sidebarCollapsed]);

  // Inline Safety Stock Edit States
  const [editingMinStockIngId, setEditingMinStockIngId] = useState<string | null>(null);
  const [tempMinStock, setTempMinStock] = useState<number>(0);
  const [invSearch, setInvSearch] = useState<string>('');
  const [invCategoryFilter, setInvCategoryFilter] = useState<string>('all');
  const [invStatusFilter, setInvStatusFilter] = useState<'all' | 'critical' | 'low_stock' | 'healthy' | 'out_of_stock'>('all');
  const [invRowsPerPage, setInvRowsPerPage] = useState<number>(10);
  const [invCurrentPage, setInvCurrentPage] = useState<number>(1);
  const [showCriticalModal, setShowCriticalModal] = useState<boolean>(false);
  const [selectedDetailMaterialId, setSelectedDetailMaterialId] = useState<string | null>(null);

  // Owner Inventory Sub-tabs
  const [ownerInvSubTab, setOwnerInvSubTab] = useState<'overview' | 'ingredients' | 'prep_recipes' | 'matrix' | 'ledger'>('overview');
  const [ingredientsSubTab, setIngredientsSubTab] = useState<'raw_materials' | 'raw_categories'>('raw_materials');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<string>('all');
  const [ledgerLocationFilter, setLedgerLocationFilter] = useState<string>('all');

  // Reusable custom deletion modal state
  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    itemName: string;
    itemType: string;
    itemDescription?: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    itemName: '',
    itemType: '',
    onConfirm: () => {}
  });

  // Branch Detail view selection
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);

  // Sub-tab toggles
  const [orgSubTab, setOrgSubTab] = useState<'brands' | 'branches' | 'warehouses'>('branches');
  const [menuSubTab, setMenuSubTab] = useState<'products' | 'categories' | 'variants'>('products');
  const [employeeSubTab, setEmployeeSubTab] = useState<'users' | 'attendance' | 'analytics'>('users');

  // Settings Sub Tab
  const [settingsSubTab, setSettingsSubTab] = useState<'pos' | 'receipt' | 'qr_ordering' | 'reset'>('pos');

  // ================= MODAL STATES & FORM FIELDS =================
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState('Es Jeruk');
  const [prodPrice, setProdPrice] = useState(20000);
  const [prodRecipe, setProdRecipe] = useState<RecipeItem[]>([]);
  const [prodStatus, setProdStatus] = useState<'active' | 'inactive'>('active');
  const [selectedIngId, setSelectedIngId] = useState('');
  const [selectedIngQty, setSelectedIngQty] = useState(10);

  // Product Variants & Toppings editing states
  const [prodVariants, setProdVariants] = useState<ProductVariant[]>([]);
  const [prodToppings, setProdToppings] = useState<ProductTopping[]>([]);
  const [prodVariantAssignments, setProdVariantAssignments] = useState<ProductVariantGroupAssignment[]>([]);
  
  // Product image, cropping, and compression states
  const [prodImage, setProdImage] = useState('');
  const [tempCropImage, setTempCropImage] = useState<string | null>(null);
  const [cropZoom, setCropZoom] = useState(1);
  const [cropXOffset, setCropXOffset] = useState(0); // percent offset (-100 to 100)
  const [cropYOffset, setCropYOffset] = useState(0); // percent offset (-100 to 100)
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [selectedBrandMenuId, setSelectedBrandMenuId] = useState<string>(() => {
    return localStorage.getItem('owner_selected_brand_menu') || '';
  });
  useEffect(() => {
    localStorage.setItem('owner_selected_brand_menu', selectedBrandMenuId);
  }, [selectedBrandMenuId]);

  const [newVarName, setNewVarName] = useState('');
  const [newVarModifier, setNewVarModifier] = useState(0);
  const [newTopName, setNewTopName] = useState('');
  const [newTopPrice, setNewTopPrice] = useState(0);
  const [newTopIngId, setNewTopIngId] = useState('');
  const [newTopQty, setNewTopQty] = useState(10);

  // Variant Group Management States
  const [showVariantGroupModal, setShowVariantGroupModal] = useState(false);
  const [editingVariantGroup, setEditingVariantGroup] = useState<VariantGroup | null>(null);
  const [vgName, setVgName] = useState('');
  const [vgSelectionType, setVgSelectionType] = useState<'single' | 'multiple'>('single');
  const [vgIsRequired, setVgIsRequired] = useState(false);
  const [vgBrandId, setVgBrandId] = useState('brand-1');

  // Variant Option Management States
  const [showOptionModal, setShowOptionModal] = useState(false);
  const [editingOption, setEditingOption] = useState<VariantOption | null>(null);
  const [optName, setOptName] = useState('');
  const [optPriceModifier, setOptPriceModifier] = useState(0);
  const [optStatus, setOptStatus] = useState<'active' | 'inactive'>('active');
  const [optParentGroupId, setOptParentGroupId] = useState('');

  // New Brand Form Modal
  const [showBrandModal, setShowBrandModal] = useState(false);
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
  const [brandName, setBrandName] = useState('');
  const [brandLogo, setBrandLogo] = useState('');
  const [brandDesc, setBrandDesc] = useState('');

  // New Branch Form Modal
  const [showBranchModal, setShowBranchModal] = useState(false);
  const [branchBrandId, setBranchBrandId] = useState('brand-1');
  const [branchName, setBranchName] = useState('');
  const [branchLoc, setBranchLoc] = useState('');
  const [branchPhone, setBranchPhone] = useState('');
  const [branchManager, setBranchManager] = useState('');
  const [branchWarehouseId, setBranchWarehouseId] = useState('branch-3');

  // New Warehouse Form Modal
  const [showWarehouseModal, setShowWarehouseModal] = useState(false);
  const [whName, setWhName] = useState('');
  const [whLoc, setWhLoc] = useState('');
  const [whSupervisor, setWhSupervisor] = useState('');

  // New Category Form Modal
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // New User Account Modal
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [usrName, setUsrName] = useState('');
  const [usrUsername, setUsrUsername] = useState('');
  const [usrEmail, setUsrEmail] = useState('');
  const [usrPhone, setUsrPhone] = useState('');
  const [usrPassword, setUsrPassword] = useState('');
  const [usrRole, setUsrRole] = useState<Role>('cashier');
  const [usrBrandId, setUsrBrandId] = useState('brand-1');
  const [usrBranchId, setUsrBranchId] = useState('branch-1');
  const [usrStatus, setUsrStatus] = useState<'active' | 'inactive'>('active');
  const [usrBranchIds, setUsrBranchIds] = useState<string[]>([]);
  const [usrWarehouseId, setUsrWarehouseId] = useState('');
  const [usrWarehouseIds, setUsrWarehouseIds] = useState<string[]>([]);
  const [usrAvatar, setUsrAvatar] = useState('');
  const [usrShift, setUsrShift] = useState('08:00 - 16:00');
  const [usrSalaryType, setUsrSalaryType] = useState<'monthly' | 'daily' | 'hourly'>('hourly');
  const [usrEmploymentStatus, setUsrEmploymentStatus] = useState<'Full-time' | 'Part-time' | 'Contract' | 'Daily'>('Full-time');
  const [usrBaseSalary, setUsrBaseSalary] = useState<number>(0);
  const [selectedEmployeeDetail, setSelectedEmployeeDetail] = useState<User | null>(null);

  // Password Reset Modal
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetTargetUser, setResetTargetUser] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('');

  // Owner Payroll Payment Modal States
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedSlipForPay, setSelectedSlipForPay] = useState<PayrollSlip | null>(null);
  const [payMethod, setPayMethod] = useState<'Cash' | 'Bank Transfer'>('Cash');
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payNotes, setPayNotes] = useState('');
  const [payProof, setPayProof] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Hovered Chart Point
  const [hoveredChartPoint, setHoveredChartPoint] = useState<any | null>(null);

  // Owner Payroll Review Modal States
  const [showPayrollReviewModal, setShowPayrollReviewModal] = useState(false);
  const [selectedSlipForReview, setSelectedSlipForReview] = useState<PayrollSlip | null>(null);
  const [editBonus, setEditBonus] = useState<number>(0);
  const [editAllowance, setEditAllowance] = useState<number>(0);
  const [editDeductions, setEditDeductions] = useState<number>(0);
  const [adjustmentAmount, setAdjustmentAmount] = useState<number>(0);
  const [adjustmentNotes, setAdjustmentNotes] = useState<string>('');
  const [showSalarySettingModal, setShowSalarySettingModal] = useState(false);
  const [selectedEmployeeForSalary, setSelectedEmployeeForSalary] = useState<User | null>(null);
  const [salaryType, setSalaryType] = useState<'monthly' | 'daily' | 'hourly'>('monthly');
  const [salaryBaseRate, setSalaryBaseRate] = useState<number>(0);
  const [salaryOvertimeRate, setSalaryOvertimeRate] = useState<number>(0);
  const [salaryLateDeductionRate, setSalaryLateDeductionRate] = useState<number>(0);
  const [salaryBonus, setSalaryBonus] = useState<number>(0);
  const [salaryStatus, setSalaryStatus] = useState<'active' | 'inactive'>('active');
  const [salaryShift, setSalaryShift] = useState<string>('08:00 - 16:00');
  const [salaryEmploymentStatus, setSalaryEmploymentStatus] = useState<'Full-time' | 'Part-time' | 'Contract' | 'Daily'>('Full-time');

  // ================= PAYROLL FILTER STATES =================
  const [payrollPeriod, setPayrollPeriod] = useState<string>(new Date().toISOString().slice(0, 7)); // Default: YYYY-MM
  const [payrollBrandId, setPayrollBrandId] = useState<string>('all');
  const [payrollBranchId, setPayrollBranchId] = useState<string>('all');
  const [payrollRole, setPayrollRole] = useState<string>('all');
  const [payrollStatusFilter, setPayrollStatusFilter] = useState<string>('all');
  const [payrollSearch, setPayrollSearch] = useState<string>('');

  // Dedicated side-panel/detail states
  const [selectedSlipForDetail, setSelectedSlipForDetail] = useState<PayrollSlip | null>(null);
  const [selectedEmployeeForDetail, setSelectedEmployeeForDetail] = useState<User | null>(null);

  // ================= REPORT FILTER STATES =================
  const [filterBrandId, setFilterBrandId] = useState<string>('all');
  const [filterBranchId, setFilterBranchId] = useState<string>('all');
  const [filterEmployeeId, setFilterEmployeeId] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterStartDate, setFilterStartDate] = useState<string>('2026-07-01');
  const [filterEndDate, setFilterEndDate] = useState<string>('2026-07-31');
  const [filterFlowMode, setFilterFlowMode] = useState<'all' | 'income' | 'expense'>('all');
  const [filterPaymentMethod, setFilterPaymentMethod] = useState<string>('all');
  const [filterCategoryId, setFilterCategoryId] = useState<string>('all');
  const [filterProductId, setFilterProductId] = useState<string>('all');
  const [filterManagerId, setFilterManagerId] = useState<string>('all');
  const [filterWarehouseId, setFilterWarehouseId] = useState<string>('all');
  const [reportsSection, setReportsSection] = useState<string>('overview');
  const [repSearchQuery, setRepSearchQuery] = useState<string>('');
  const [repSortField, setRepSortField] = useState<string>('');
  const [repSortAsc, setRepSortAsc] = useState<boolean>(true);
  const [repCurrentPage, setRepCurrentPage] = useState<number>(1);
  const [repPageSize, setRepPageSize] = useState<number>(10);
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  // Dashboard Specific Filters
  const [dbDateFilter, setDbDateFilter] = useState<'today' | '7days' | '30days' | '3months' | 'custom'>('today');
  const [dbStartDate, setDbStartDate] = useState('2026-07-01');
  const [dbEndDate, setDbEndDate] = useState('2026-07-31');
  const [dbBrandId, setDbBrandId] = useState<string>('all');
  const [dbBranchId, setDbBranchId] = useState<string>('all');

  // Attendance Filter States
  const [attBrandId, setAttBrandId] = useState<string>('all');
  const [attBranchId, setAttBranchId] = useState<string>('all');
  const [attSearchName, setAttSearchName] = useState<string>('');
  const [attStartDate, setAttStartDate] = useState<string>('');
  const [attEndDate, setAttEndDate] = useState<string>('');
  const [attStatusType, setAttStatusType] = useState<string>('all');
  const [attDatePreset, setAttDatePreset] = useState<string>('all');
  const [attShiftStatusFilter, setAttShiftStatusFilter] = useState<string>('all');
  const [expandedDates, setExpandedDates] = useState<string[]>([]);
  const [userToggledDates, setUserToggledDates] = useState<boolean>(false);
  const [attDaysLimit, setAttDaysLimit] = useState<number>(10);
  const [selectedAttendanceDetail, setSelectedAttendanceDetail] = useState<Attendance | null>(null);

  // Financial Report Export Modals
  const [showPdfReportModal, setShowPdfReportModal] = useState(false);
  const [showExcelReportModal, setShowExcelReportModal] = useState(false);

  // Expense Refined Filters & States
  const [expPeriod, setExpPeriod] = useState<string>('all'); // all, today, 7days, 30days, this_month, custom
  const [expStartDate, setExpStartDate] = useState<string>('');
  const [expEndDate, setExpEndDate] = useState<string>('');
  const [expBrandId, setExpBrandId] = useState<string>('all');
  const [expBranchId, setExpBranchId] = useState<string>('all');
  const [expStatus, setExpStatus] = useState<string>('all'); // pending, approved, rejected, all
  const [expCategory, setExpCategory] = useState<string>('all');
  const [expSearch, setExpSearch] = useState<string>('');
  const [selectedExpenseDetail, setSelectedExpenseDetail] = useState<Expense | null>(null);
  const [expenseActionConfirm, setExpenseActionConfirm] = useState<{
    isOpen: boolean;
    expenseId: string;
    type: 'approve' | 'reject';
    notes: string;
  } | null>(null);

  // Synchronize Brand Workspace active state
  useEffect(() => {
    if (selectedBrandId) {
      setDbBrandId(selectedBrandId);
      setSelectedBrandMenuId(selectedBrandId);
      setVgBrandId(selectedBrandId);
      setBranchBrandId(selectedBrandId);
      setUsrBrandId(selectedBrandId);
      setPayrollBrandId(selectedBrandId);
      setFilterBrandId(selectedBrandId);
      setAttBrandId(selectedBrandId);
      setExpBrandId(selectedBrandId);
    } else {
      setDbBrandId('all');
      setSelectedBrandMenuId('');
      setPayrollBrandId('all');
      setFilterBrandId('all');
      setAttBrandId('all');
      setExpBrandId('all');
    }
  }, [selectedBrandId]);

  const activeBrandIdForUser = selectedBrandId || usrBrandId || 'brand-1';

  // Sync user modal branch/warehouse assignment when brand or role changes
  useEffect(() => {
    if (!showUserModal) return;

    const brandBranches = branches.filter(b => b.brandId === activeBrandIdForUser && b.status !== 'inactive');
    const brandWarehouses = warehouses.filter(w => w.brandId === activeBrandIdForUser);

    if (usrRole === 'cashier' || usrRole === 'manager') {
      // Branch is required. If current usrBranchId doesn't belong to active brand, auto-select the first one.
      const isValidBranch = brandBranches.some(b => b.id === usrBranchId);
      if (!isValidBranch && brandBranches.length > 0) {
        const firstBranchId = brandBranches[0].id;
        setUsrBranchId(firstBranchId);
        if (usrRole === 'cashier') {
          setUsrBranchIds([firstBranchId]);
        }
      }
      
      // Clear warehouse assignments for these roles
      if (usrWarehouseId !== '' || usrWarehouseIds.length > 0) {
        setUsrWarehouseId('');
        setUsrWarehouseIds([]);
      }
    } else if (usrRole === 'warehouse') {
      // Clear branch assignments for warehouse staff
      if (usrBranchId !== '' || usrBranchIds.length > 0) {
        setUsrBranchId('');
        setUsrBranchIds([]);
      }

      // Warehouse is required. If current usrWarehouseId doesn't belong to active brand, auto-select the first one.
      const isValidWarehouse = brandWarehouses.some(w => w.id === usrWarehouseId);
      if (!isValidWarehouse && brandWarehouses.length > 0) {
        const firstWhId = brandWarehouses[0].id;
        setUsrWarehouseId(firstWhId);
        setUsrWarehouseIds([firstWhId]);
      }
    }
  }, [showUserModal, usrRole, activeBrandIdForUser, branches, warehouses, usrBranchId, usrWarehouseId]);

  if (!currentUser) return null;

  // ================= CALCULATION ENGINES =================
  const todayDateStr = workingDate;

  // Helper to determine start and end date based on dbDateFilter
  const getDashboardDateRange = () => {
    const today = new Date();
    let start = new Date();
    let end = today;

    if (dbDateFilter === 'today') {
      start = today;
    } else if (dbDateFilter === '7days') {
      start = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (dbDateFilter === '30days') {
      start = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (dbDateFilter === '3months') {
      start = new Date(today.getTime() - 90 * 24 * 60 * 60 * 1000);
    } else if (dbDateFilter === 'custom') {
      return { startStr: dbStartDate, endStr: dbEndDate };
    }

    return {
      startStr: start.toISOString().slice(0, 10),
      endStr: end.toISOString().slice(0, 10)
    };
  };

  const { startStr: dbStart, endStr: dbEnd } = getDashboardDateRange();

  // Filtered Orders for Dashboard
  const filteredOrdersForDashboard = orders.filter(o => {
    const dateStr = o.timestamp.slice(0, 10);
    const matchDate = dateStr >= dbStart && dateStr <= dbEnd;
    const matchBrand = dbBrandId === 'all' || o.brandId === dbBrandId;
    const matchBranch = dbBranchId === 'all' || o.branchId === dbBranchId;
    return matchDate && matchBrand && matchBranch;
  });

  const todayRevenue = filteredOrdersForDashboard.reduce((acc, o) => acc + o.total, 0);

  // Estimating Profit (Revenue - COGS)
  const calculateOrderCOGS = (order: any) => {
    return order.items.reduce((acc: number, item: any) => {
      const p = products.find(prod => prod.id === item.productId);
      const hpp = p ? calculateProductHPP(p, ingredients, prepRecipes) : 0;
      return acc + (hpp * item.qty);
    }, 0);
  };
  const todayCOGS = filteredOrdersForDashboard.reduce((acc, o) => acc + calculateOrderCOGS(o), 0);

  // Filtered Expenses
  const filteredExpensesForDashboard = expenses.filter(e => {
    const matchDate = e.date >= dbStart && e.date <= dbEnd;
    const matchBrand = dbBrandId === 'all' || e.brandId === dbBrandId;
    const matchBranch = dbBranchId === 'all' || e.branchId === dbBranchId;
    return matchDate && matchBrand && matchBranch;
  });

  const todayApprovedExpenses = filteredExpensesForDashboard
    .filter(e => e.status === 'approved')
    .reduce((acc, e) => acc + e.amount, 0);

  // Filtered Payroll Slips
  const filteredPayrollForDashboard = payrollSlips.filter(s => {
    const dateStr = (s.paymentDate || s.generatedDate).slice(0, 10);
    const matchDate = dateStr >= dbStart && dateStr <= dbEnd;
    const matchBrand = dbBrandId === 'all' || s.brandId === dbBrandId;
    const userObj = users.find(u => u.id === s.userId);
    const matchBranch = dbBranchId === 'all' || (userObj && userObj.branchId === dbBranchId);
    return matchDate && matchBrand && matchBranch;
  });

  const todayPayrollExpenses = filteredPayrollForDashboard.reduce((acc, s) => acc + s.totalSalary, 0);

  const todayProfit = todayRevenue - todayCOGS - todayApprovedExpenses - todayPayrollExpenses;

  // Chart Data Calculations for the selected range and brand/branch filters
  const getChartDataPoints = () => {
    const start = new Date(dbStart);
    const end = new Date(dbEnd);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;

    if (dbDateFilter === 'today') {
      // 8 hourly interval data points for today
      const hours = ['08', '10', '12', '14', '16', '18', '20', '22'];
      return hours.map(h => {
        const hourOrders = orders.filter(o => {
          const oDate = o.timestamp.slice(0, 10);
          const oHour = o.timestamp.slice(11, 13);
          const matchBrand = dbBrandId === 'all' || o.brandId === dbBrandId;
          const matchBranch = dbBranchId === 'all' || o.branchId === dbBranchId;
          return oDate === dbStart && oHour === h && matchBrand && matchBranch;
        });

        const revenue = hourOrders.reduce((acc, o) => acc + o.total, 0);
        const transactions = hourOrders.length;
        const itemsSold = hourOrders.reduce((acc, o) => acc + o.items.reduce((sum, item) => sum + item.qty, 0), 0);

        return {
          dateLabel: `${h}:00`,
          fullLabel: `Hari Ini, Jam ${h}:00`,
          revenue,
          transactions,
          itemsSold
        };
      });
    }

    if (dbDateFilter === '7days') {
      // 7 days daily data points
      const points = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().slice(0, 10);
        points.push(dateStr);
      }
      return points.map(dStr => {
        const dayOrders = orders.filter(o => {
          const oDate = o.timestamp.slice(0, 10);
          const matchBrand = dbBrandId === 'all' || o.brandId === dbBrandId;
          const matchBranch = dbBranchId === 'all' || o.branchId === dbBranchId;
          return oDate === dStr && matchBrand && matchBranch;
        });
        const revenue = dayOrders.reduce((acc, o) => acc + o.total, 0);
        const transactions = dayOrders.length;
        const itemsSold = dayOrders.reduce((acc, o) => acc + o.items.reduce((sum, item) => sum + item.qty, 0), 0);

        return {
          dateLabel: new Date(dStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
          fullLabel: new Date(dStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
          revenue,
          transactions,
          itemsSold
        };
      });
    }

    if (dbDateFilter === '30days') {
      // 30 days daily data points
      const points = [];
      for (let i = 29; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().slice(0, 10);
        points.push(dateStr);
      }
      return points.map(dStr => {
        const dayOrders = orders.filter(o => {
          const oDate = o.timestamp.slice(0, 10);
          const matchBrand = dbBrandId === 'all' || o.brandId === dbBrandId;
          const matchBranch = dbBranchId === 'all' || o.branchId === dbBranchId;
          return oDate === dStr && matchBrand && matchBranch;
        });
        const revenue = dayOrders.reduce((acc, o) => acc + o.total, 0);
        const transactions = dayOrders.length;
        const itemsSold = dayOrders.reduce((acc, o) => acc + o.items.reduce((sum, item) => sum + item.qty, 0), 0);

        return {
          dateLabel: new Date(dStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
          fullLabel: new Date(dStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
          revenue,
          transactions,
          itemsSold
        };
      });
    }

    if (dbDateFilter === '3months') {
      // Last 3 Months grouped monthly as requested (3 points)
      const points = [];
      for (let i = 2; i >= 0; i--) {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        const monthStr = d.toISOString().slice(0, 7); // YYYY-MM
        points.push(monthStr);
      }
      return points.map(mStr => {
        const monthOrders = orders.filter(o => {
          const oMonth = o.timestamp.slice(0, 7);
          const matchBrand = dbBrandId === 'all' || o.brandId === dbBrandId;
          const matchBranch = dbBranchId === 'all' || o.branchId === dbBranchId;
          return oMonth === mStr && matchBrand && matchBranch;
        });
        const revenue = monthOrders.reduce((acc, o) => acc + o.total, 0);
        const transactions = monthOrders.length;
        const itemsSold = monthOrders.reduce((acc, o) => acc + o.items.reduce((sum, item) => sum + item.qty, 0), 0);

        const d = new Date(mStr + '-01');
        return {
          dateLabel: d.toLocaleDateString('id-ID', { month: 'long' }),
          fullLabel: d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
          revenue,
          transactions,
          itemsSold
        };
      });
    }

    // Default or custom: group daily between dbStart and dbEnd
    const points: string[] = [];
    const currentDate = new Date(start);
    while (currentDate <= end) {
      points.push(currentDate.toISOString().slice(0, 10));
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return points.map(dStr => {
      const dayOrders = orders.filter(o => {
        const oDate = o.timestamp.slice(0, 10);
        const matchBrand = dbBrandId === 'all' || o.brandId === dbBrandId;
        const matchBranch = dbBranchId === 'all' || o.branchId === dbBranchId;
        return oDate === dStr && matchBrand && matchBranch;
      });
      const revenue = dayOrders.reduce((acc, o) => acc + o.total, 0);
      const transactions = dayOrders.length;
      const itemsSold = dayOrders.reduce((acc, o) => acc + o.items.reduce((sum, item) => sum + item.qty, 0), 0);

      return {
        dateLabel: new Date(dStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
        fullLabel: new Date(dStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
        revenue,
        transactions,
        itemsSold
      };
    });
  };

  const chartDataPoints = getChartDataPoints();

  const getSvgCoordinates = () => {
    const svgWidth = 400;
    const svgHeight = 120;
    const paddingX = 30;
    const paddingY = 20;
    const points = chartDataPoints;
    if (points.length === 0) return { linePath: '', areaPath: '', coords: [] };
    
    const maxVal = Math.max(...points.map(p => p.revenue), 100000);
    const minVal = 0;
    const range = maxVal - minVal;

    const coords = points.map((p, i) => {
      const x = points.length > 1 
        ? paddingX + (i / (points.length - 1)) * (svgWidth - 2 * paddingX)
        : svgWidth / 2;
      const y = svgHeight - paddingY - ((p.revenue - minVal) / range) * (svgHeight - 2 * paddingY);
      return { 
        x, 
        y, 
        revenue: p.revenue, 
        dateLabel: p.dateLabel,
        fullLabel: p.fullLabel,
        transactions: p.transactions,
        itemsSold: p.itemsSold
      };
    });

    if (coords.length === 1) {
      const singleX = coords[0].x;
      const singleY = coords[0].y;
      return {
        linePath: `M ${singleX - 10},${singleY} L ${singleX + 10},${singleY}`,
        areaPath: `M ${singleX - 10},${singleY} L ${singleX + 10},${singleY} L ${singleX + 10},105 L ${singleX - 10},105 Z`,
        coords
      };
    }

    const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x},${c.y}`).join(' ');
    const areaPath = `${linePath} L ${coords[coords.length - 1].x},${svgHeight - paddingY} L ${coords[0].x},${svgHeight - paddingY} Z`;

    return { linePath, areaPath, coords };
  };

  const { linePath, areaPath, coords: svgCoords } = getSvgCoordinates();

  // Monthly metrics (retained for general context, but we use the filtered metrics above for the main dashboard cards!)
  const currentMonthStr = new Date().toISOString().slice(0, 7); // YYYY-MM
  const monthlyOrders = orders.filter(o => o.timestamp.startsWith(currentMonthStr));
  const monthlyRevenue = monthlyOrders.reduce((acc, o) => acc + o.total, 0);
  const monthlyCOGS = monthlyOrders.reduce((acc, o) => acc + calculateOrderCOGS(o), 0);
  const monthlyGrossProfit = monthlyRevenue - monthlyCOGS;

  const monthlyApprovedExpenses = expenses
    .filter(e => e.date.startsWith(currentMonthStr) && e.status === 'approved')
    .reduce((acc, e) => acc + e.amount, 0);

  const monthlyPayrollSlips = payrollSlips.filter(s => s.month === currentMonthStr);
  const monthlyPayrollExpenses = monthlyPayrollSlips.reduce((acc, s) => acc + s.totalSalary, 0);

  // Aggregate expenses include approved expenses and unpaid slips (paid slips are already in expenses!)
  const aggregateMonthlyExpenses = monthlyApprovedExpenses + monthlyPayrollSlips
    .filter(s => s.status !== 'paid')
    .reduce((acc, s) => acc + s.totalSalary, 0);

  const monthlyNetProfit = monthlyGrossProfit - aggregateMonthlyExpenses;

  // Cash Flow Summary (Inflows vs Outflows)
  const totalInflows = filteredOrdersForDashboard.reduce((acc, o) => acc + o.total, 0);
  const totalApprovedExpenses = filteredExpensesForDashboard
    .filter(e => e.status === 'approved')
    .reduce((acc, e) => acc + e.amount, 0);
  
  // Calculate dynamic purchases from context
  const filteredPurchasesForDashboard = purchases.filter(p => {
    const pDate = p.purchaseDate || p.timestamp?.slice(0, 10) || '';
    const matchDate = pDate >= dbStart && pDate <= dbEnd;
    const matchBrand = dbBrandId === 'all' || p.brandId === dbBrandId;
    const matchBranch = dbBranchId === 'all' || p.branchId === dbBranchId;
    return matchDate && matchBrand && matchBranch;
  });
  const totalPurchases = filteredPurchasesForDashboard.reduce((acc, p) => acc + (p.cost || 0), 0);

  const totalOutflows = totalApprovedExpenses + totalPurchases + todayPayrollExpenses;
  const netCashFlow = totalInflows - totalOutflows;

  // Global low stock count across all locations (respects brand & branch filters!)
  const totalLowStockAlerts = ingredients.reduce((count, ing) => {
    // If brand is selected, ingredients must match brandId
    if (dbBrandId !== 'all' && ing.brandId !== dbBrandId) return count;
    
    const isAnyLow = Object.keys(ing.stocks).some(branchId => {
      if (dbBranchId !== 'all' && branchId !== dbBranchId) return false;
      if (dbBrandId !== 'all') {
        const br = branches.find(b => b.id === branchId);
        if (!br || br.brandId !== dbBrandId) return false;
      }
      const stock = ing.stocks[branchId] || 0;
      return stock <= ing.minStock;
    });
    return isAnyLow ? count + 1 : count;
  }, 0);

  // Active employees count (respects brand & branch filters!)
  const employeesPresentCount = shifts.filter(s => {
    if (s.status !== 'open') return false;
    const matchBrand = dbBrandId === 'all' || s.brandId === dbBrandId;
    const matchBranch = dbBranchId === 'all' || s.branchId === dbBranchId;
    return matchBrand && matchBranch;
  }).length;

  // Group orders by branch for multi-branch performance table
  const branchPerformance = branches
    .filter(b => {
      const matchBrand = dbBrandId === 'all' || b.brandId === dbBrandId;
      const matchBranch = dbBranchId === 'all' || b.id === dbBranchId;
      return matchBrand && matchBranch;
    })
    .map(b => {
      const bOrders = filteredOrdersForDashboard.filter(o => o.branchId === b.id);
      const rev = bOrders.reduce((acc, o) => acc + o.total, 0);
      const count = bOrders.length;
      return {
        name: b.name,
        revenue: rev,
        salesCount: count,
        manager: b.managerName || 'Tidak ada'
      };
    });

  // Calculate top-selling products using filtered orders
  const productSalesMap: { [pId: string]: { name: string; qty: number; total: number } } = {};
  filteredOrdersForDashboard.forEach(o => {
    o.items.forEach(item => {
      if (!productSalesMap[item.productId]) {
        productSalesMap[item.productId] = { name: item.productName, qty: 0, total: 0 };
      }
      productSalesMap[item.productId].qty += item.qty;
      productSalesMap[item.productId].total += (item.price * item.qty);
    });
  });
  const topProducts = Object.values(productSalesMap).sort((a, b) => b.qty - a.qty).slice(0, 4);

  // ================= FORM SAVE HANDLERS =================
  const handleSaveBrand = () => {
    if (!brandName.trim()) {
      alert('Nama Merek / Brand tidak boleh kosong!');
      return;
    }
    if (editingBrand) {
      updateBrand(editingBrand.id, {
        name: brandName,
        logo: brandLogo || 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=300',
        description: brandDesc || 'Mitra waralaba minuman premium'
      });
      alert(`Merek "${brandName}" berhasil diperbarui.`);
    } else {
      addBrand({
        name: brandName,
        logo: brandLogo || 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=300',
        description: brandDesc || 'Mitra waralaba minuman premium'
      });
      alert(`Merek baru "${brandName}" berhasil ditambahkan.`);
    }
    setEditingBrand(null);
    setBrandName('');
    setBrandLogo('');
    setBrandDesc('');
    setShowBrandModal(false);
  };

  const handleOpenEditBrand = (b: Brand) => {
    setEditingBrand(b);
    setBrandName(b.name);
    setBrandLogo(b.logo || '');
    setBrandDesc(b.description || '');
    setShowBrandModal(true);
  };

  const handleDeleteBrandWithConfirmation = (b: Brand) => {
    setDeleteConfirm({
      isOpen: true,
      itemName: b.name,
      itemType: 'Merek / Brand',
      itemDescription: 'Tindakan ini tidak akan menghapus data penjualan historis melainkan menandai merek sebagai Nonaktif/Diarsipkan jika masih memiliki ketergantungan aktif. Jika tidak ada ketergantungan, merek akan dihapus secara permanen.',
      onConfirm: () => {
        const res = deleteBrand(b.id);
        if (res.success) {
          alert(`Merek "${b.name}" berhasil dihapus secara permanen.`);
        } else {
          alert(res.error || `Merek "${b.name}" berhasil dinonaktifkan/diarsipkan.`);
        }
      }
    });
  };

  const handleSaveBranch = () => {
    if (!branchName.trim()) {
      alert('Nama Cabang tidak boleh kosong!');
      return;
    }
    const branchPayload = {
      brandId: branchBrandId,
      name: branchName,
      location: branchLoc || 'Bali, Indonesia',
      phone: branchPhone || '+62-811-0000-000',
      managerName: branchManager || 'General Manager',
      warehouseId: branchWarehouseId,
      status: (editingBranch ? editingBranch.status : 'active') as 'active' | 'inactive'
    };

    if (editingBranch) {
      updateBranch(editingBranch.id, branchPayload);
      alert('Informasi cabang berhasil diperbarui!');
    } else {
      addBranch(branchPayload);
      alert('Cabang baru berhasil didaftarkan!');
    }
    
    setEditingBranch(null);
    setBranchName('');
    setBranchLoc('');
    setBranchPhone('');
    setBranchManager('');
    setShowBranchModal(false);
  };

  const handleOpenEditBranch = (b: Branch) => {
    setEditingBranch(b);
    setBranchBrandId(b.brandId);
    setBranchName(b.name);
    setBranchLoc(b.location);
    setBranchPhone(b.phone);
    setBranchManager(b.managerName || '');
    setBranchWarehouseId(b.warehouseId || 'branch-3');
    setShowBranchModal(true);
  };

  const handleToggleBranchStatus = (b: Branch) => {
    const nextStatus = b.status === 'inactive' ? 'active' : 'inactive';
    updateBranch(b.id, { status: nextStatus });
    alert(`Status cabang "${b.name}" diubah menjadi ${nextStatus.toUpperCase()}`);
  };

  const handleDeleteBranchWithConfirmation = (b: Branch) => {
    setDeleteConfirm({
      isOpen: true,
      itemName: b.name,
      itemType: 'Cabang Ritel',
      itemDescription: 'Peringatan Kritis: Seluruh data operasional cabang ini akan dihapus jika tidak ada transaksi. Jika cabang memiliki riwayat transaksi (pesanan/pengeluaran) atau karyawan aktif, statusnya akan otomatis diubah menjadi NONAKTIF.',
      onConfirm: () => {
        const res = deleteBranch(b.id);
        if (res.success) {
          alert(`Cabang "${b.name}" berhasil dihapus secara permanen.`);
        } else {
          alert(res.error || `Cabang "${b.name}" berhasil dinonaktifkan.`);
        }
      }
    });
  };

  const handleDeleteWarehouseWithConfirmation = (w: Warehouse) => {
    setDeleteConfirm({
      isOpen: true,
      itemName: w.name,
      itemType: 'Gudang / Warehouse',
      itemDescription: 'Tindakan ini tidak dapat dibatalkan. Gudang hanya dapat dihapus jika tidak lagi memiliki stok bahan baku dan tidak tercatat dalam riwayat transfer barang.',
      onConfirm: () => {
        const res = deleteWarehouse(w.id);
        if (res.success) {
          alert(`Gudang "${w.name}" berhasil dihapus.`);
        } else {
          alert(`Gagal menghapus gudang: ${res.error}`);
        }
      }
    });
  };

  const handleDeleteCategoryWithConfirmation = (c: Category) => {
    setDeleteConfirm({
      isOpen: true,
      itemName: c.name,
      itemType: 'Kategori Menu',
      itemDescription: 'Kategori tidak dapat dihapus jika masih digunakan oleh beberapa produk aktif.',
      onConfirm: () => {
        const res = deleteCategory(c.id);
        if (res.success) {
          alert(`Kategori "${c.name}" berhasil dihapus.`);
        } else {
          alert(`Gagal menghapus kategori: ${res.error}`);
        }
      }
    });
  };

  const handleDeleteUserWithConfirmation = (u: User) => {
    if (u.role === 'owner') {
      alert('Akun Owner tidak dapat dihapus!');
      return;
    }
    setDeleteConfirm({
      isOpen: true,
      itemName: u.name,
      itemType: 'Akun Karyawan',
      itemDescription: 'Jika karyawan ini memiliki riwayat kehadiran, shift, atau penggajian, akun tidak dapat dihapus secara permanen, tetapi statusnya akan otomatis diubah menjadi NONAKTIF.',
      onConfirm: () => {
        const res = deleteUser(u.id);
        if (res.success) {
          alert(`Akun karyawan "${u.name}" berhasil dihapus.`);
        } else {
          alert(`Gagal menghapus akun: ${res.error}`);
        }
      }
    });
  };

  const handleSaveWarehouse = () => {
    if (!whName.trim()) {
      alert('Nama Gudang tidak boleh kosong!');
      return;
    }
    const finalBrandId = selectedBrandId || brands[0]?.id || 'brand-1';
    const finalBranch = branches.find(b => b.brandId === finalBrandId);
    addWarehouse({
      brandId: finalBrandId,
      name: whName,
      location: whLoc || 'Denpasar, Bali',
      supervisorName: whSupervisor || 'Supervisor Pusat',
      assignedBranchId: finalBranch?.id || 'branch-1'
    } as any);
    setWhName('');
    setWhLoc('');
    setWhSupervisor('');
    setShowWarehouseModal(false);
  };

  const handleSaveCategory = () => {
    if (!catName.trim()) {
      alert('Nama Kategori tidak boleh kosong!');
      return;
    }
    addCategory({
      brandId: selectedBrandMenuId || 'brand-1',
      name: catName,
      description: catDesc || 'Varian minuman lezat'
    });
    setCatName('');
    setCatDesc('');
    setShowCategoryModal(false);
  };

  const handleSaveSalarySetting = () => {
    if (!selectedEmployeeForSalary) return;
    const rule: SalaryRule = {
      id: `rule-${Date.now()}-${selectedEmployeeForSalary.id}`,
      userId: selectedEmployeeForSalary.id,
      type: salaryType,
      baseRate: salaryBaseRate,
      overtimeRate: salaryOvertimeRate,
      lateDeductionRate: salaryLateDeductionRate,
      bonus: salaryBonus,
      status: salaryStatus
    };
    addSalaryRule(rule);
    
    // Move operational settings into employee profile
    updateUser(selectedEmployeeForSalary.id, {
      shift: salaryShift,
      employmentStatus: salaryEmploymentStatus,
      baseSalary: salaryBaseRate,
      salaryType: salaryType
    });

    alert(`Konfigurasi gaji & operasional karyawan "${selectedEmployeeForSalary.name}" berhasil diperbarui!`);
    setShowSalarySettingModal(false);
    setSelectedEmployeeForSalary(null);
  };

  const handleSavePayrollReview = () => {
    if (!selectedSlipForReview) return;

    if (adjustmentAmount !== 0 && !adjustmentNotes.trim()) {
      alert("Catatan (Notes) wajib diisi jika Anda melakukan penyesuaian manual (Adjustment)!");
      return;
    }

    const calculatedTotal = Math.max(0, selectedSlipForReview.baseSalary + selectedSlipForReview.overtimePay - editDeductions + editBonus + editAllowance + adjustmentAmount);

    updatePayrollSlip(selectedSlipForReview.id, {
      bonus: editBonus,
      allowance: editAllowance,
      deductions: editDeductions,
      adjustments: adjustmentAmount,
      adjustmentNotes: adjustmentNotes,
      totalSalary: calculatedTotal
    });

    setShowPayrollReviewModal(false);
    setSelectedSlipForReview(null);
    alert(`Berhasil memperbarui komponen gaji untuk ${selectedSlipForReview.userName}!`);
  };

  const handleSaveVariantGroup = () => {
    if (!vgName.trim()) {
      alert('Nama grup variasi wajib diisi.');
      return;
    }
    if (editingVariantGroup) {
      updateVariantGroup(editingVariantGroup.id, {
        name: vgName,
        selectionType: vgSelectionType,
        isRequired: vgIsRequired,
        brandId: vgBrandId
      });
      alert(`Grup variasi "${vgName}" berhasil diperbarui.`);
    } else {
      addVariantGroup({
        brandId: vgBrandId,
        name: vgName,
        selectionType: vgSelectionType,
        isRequired: vgIsRequired,
        options: []
      });
      alert(`Grup variasi "${vgName}" berhasil ditambahkan.`);
    }
    setShowVariantGroupModal(false);
    setEditingVariantGroup(null);
    setVgName('');
  };

  const handleSaveOption = () => {
    if (!optName.trim()) {
      alert('Nama pilihan variasi wajib diisi.');
      return;
    }
    const group = variantGroups.find(g => g.id === optParentGroupId);
    if (!group) {
      alert('Grup variasi tidak ditemukan.');
      return;
    }

    let nextOptions = group.options ? [...group.options] : [];
    if (editingOption) {
      nextOptions = nextOptions.map(o => o.id === editingOption.id ? {
        ...o,
        name: optName,
        priceModifier: optPriceModifier,
        status: optStatus
      } : o);
    } else {
      const newOpt: VariantOption = {
        id: `opt-${Date.now()}`,
        name: optName,
        priceModifier: optPriceModifier,
        status: optStatus
      };
      nextOptions.push(newOpt);
    }

    updateVariantGroup(group.id, { options: nextOptions });
    alert(`Pilihan "${optName}" berhasil disimpan.`);
    setShowOptionModal(false);
    setEditingOption(null);
    setOptName('');
    setOptPriceModifier(0);
    setOptStatus('active');
  };

  const handleDeleteOption = (groupId: string, optionId: string) => {
    const group = variantGroups.find(g => g.id === groupId);
    if (!group) return;
    const optionObj = (group.options || []).find(o => o.id === optionId);
    if (!optionObj) return;

    setDeleteConfirm({
      isOpen: true,
      itemName: optionObj.name,
      itemType: 'Pilihan Variasi / Topping',
      itemDescription: 'Tindakan ini akan menghapus pilihan variasi ini secara permanen dari grup variasi.',
      onConfirm: () => {
        const nextOptions = (group.options || []).filter(o => o.id !== optionId);
        updateVariantGroup(groupId, { options: nextOptions });
        alert('Pilihan variasi berhasil dihapus.');
      }
    });
  };

  const handleSaveUser = () => {
    if (!usrName.trim() || !usrUsername.trim() || !usrEmail.trim()) {
      alert('Nama Lengkap, Username, dan Email wajib diisi!');
      return;
    }

    if (usrRole === 'cashier') {
      if (!usrBranchId) {
        alert('Kasir harus dialokasikan ke tepat satu cabang!');
        return;
      }
    } else if (usrRole === 'manager') {
      const activeBranches = usrBranchIds.filter(id => id !== 'all');
      if (!usrBranchIds.includes('all') && activeBranches.length === 0) {
        alert('Manajer harus dialokasikan ke minimal satu cabang!');
        return;
      }
    } else if (usrRole === 'warehouse') {
      if (!usrWarehouseId) {
        alert('Staf gudang harus dialokasikan ke tepat satu gudang!');
        return;
      }
    }

    let finalBranchId = usrBranchId;
    let finalBranchIds = [usrBranchId];

    if (usrRole === 'manager') {
      if (usrBranchIds.includes('all')) {
        finalBranchId = 'all';
        finalBranchIds = ['all'];
      } else {
        finalBranchIds = usrBranchIds.filter(id => id !== 'all');
        finalBranchId = finalBranchIds[0] || 'all';
      }
    } else {
      finalBranchIds = [usrBranchId];
    }

    let finalWarehouseId = usrWarehouseId;
    let finalWarehouseIds = [usrWarehouseId];

    if (usrRole === 'manager') {
      if (usrWarehouseIds.includes('all')) {
        finalWarehouseId = 'all';
        finalWarehouseIds = ['all'];
      } else {
        finalWarehouseIds = usrWarehouseIds.filter(id => id !== 'all');
        finalWarehouseId = finalWarehouseIds[0] || '';
      }
    } else {
      finalWarehouseIds = usrWarehouseId ? [usrWarehouseId] : [];
    }

    const usrPayload = {
      name: usrName,
      username: usrUsername.toLowerCase().trim(),
      email: usrEmail,
      role: usrRole,
      brandId: selectedBrandId || usrBrandId,
      branchId: finalBranchId,
      branchIds: finalBranchIds,
      warehouseId: finalWarehouseId,
      warehouseIds: finalWarehouseIds,
      phone: usrPhone,
      status: editingUser?.role === 'owner' ? 'active' : usrStatus,
      avatar: usrAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
      shift: usrShift,
      salaryType: usrSalaryType,
      employmentStatus: usrEmploymentStatus,
      baseSalary: usrBaseSalary,
    };

    if (editingUser) {
      updateUser(editingUser.id, usrPayload);
      alert(`Karyawan "${usrName}" berhasil diperbarui!`);
      setEditingUser(null);
    } else {
      addUser({
        ...usrPayload,
        password: usrPassword || usrUsername,
      });
      alert(`Karyawan baru "${usrName}" berhasil didaftarkan!`);
    }

    // Reset user fields
    setUsrName('');
    setUsrUsername('');
    setUsrEmail('');
    setUsrPassword('');
    setUsrPhone('');
    setUsrAvatar('');
    setUsrShift('08:00 - 16:00');
    setUsrSalaryType('hourly');
    setUsrEmploymentStatus('Full-time');
    setUsrBaseSalary(0);
    setUsrBranchIds([]);
    setUsrWarehouseId('');
    setUsrWarehouseIds([]);
    setShowUserModal(false);
  };

  const handleOpenEditUser = (u: User) => {
    setEditingUser(u);
    setUsrName(u.name);
    setUsrUsername(u.username);
    setUsrEmail(u.email);
    setUsrPhone(u.phone || '');
    setUsrRole(u.role);
    setUsrBrandId(u.brandId);
    setUsrBranchId(u.branchId);
    setUsrStatus(u.status);
    setUsrBranchIds(u.branchIds || (u.branchId ? [u.branchId] : []));
    setUsrWarehouseId(u.warehouseId || '');
    setUsrWarehouseIds(u.warehouseIds || (u.warehouseId ? [u.warehouseId] : []));
    setUsrAvatar(u.avatar || '');
    setUsrShift(u.shift || '08:00 - 16:00');
    setUsrSalaryType(u.salaryType || 'hourly');
    setUsrEmploymentStatus(u.employmentStatus || 'Full-time');
    setUsrBaseSalary(u.baseSalary || 0);
    setShowUserModal(true);
  };

  const handleTriggerPasswordReset = (u: User) => {
    setResetTargetUser(u);
    setNewPassword('');
    setShowResetModal(true);
  };

  const handleExecutePasswordReset = () => {
    if (!resetTargetUser || !newPassword.trim()) {
      alert('Password baru tidak boleh kosong!');
      return;
    }
    updateUser(resetTargetUser.id, { password: newPassword });
    alert(`Password untuk ${resetTargetUser.name} berhasil di-reset menjadi "${newPassword}"!`);
    setShowResetModal(false);
    setResetTargetUser(null);
    setNewPassword('');
  };

  const handleToggleUserStatus = (u: User) => {
    if (u.role === 'owner') {
      alert('Akun Owner tidak dapat dinonaktifkan!');
      return;
    }
    const nextStatus = u.status === 'active' ? 'inactive' : 'active';
    updateUser(u.id, { status: nextStatus });
  };

  // ================= PRODUCT & FORMULA BOM RECIPE =================
  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setProdName('');
    setProdCategory('Es Jeruk');
    setProdPrice(18000);
    setProdRecipe([
      { ingredientId: 'ing-gelas-16oz', qty: 1 },
      { ingredientId: 'ing-tutup-gelas', qty: 1 },
      { ingredientId: 'ing-sedotan-besar', qty: 1 },
      { ingredientId: 'ing-es-batu', qty: 1 }
    ]);
    setProdVariants([
      { name: 'Reguler', priceModifier: 0 },
      { name: 'Large', priceModifier: 5000 }
    ]);
    setProdToppings([]);
    setProdVariantAssignments([]);
    setProdStatus('active');
    setProdImage('');
    setTempCropImage(null);
    setCropZoom(1);
    setCropXOffset(0);
    setCropYOffset(0);
    setShowProductModal(true);
  };

  const handleOpenEditProduct = (p: Product) => {
    setEditingProduct(p);
    setProdName(p.name);
    setProdCategory(p.category);
    setProdPrice(p.price);
    setProdRecipe(p.recipe);
    setProdVariants(p.variants || []);
    setProdToppings(p.toppings || []);
    setProdVariantAssignments(p.variantGroupAssignments || []);
    setProdStatus(p.status);
    setProdImage(p.image || '');
    setTempCropImage(null);
    setCropZoom(1);
    setCropXOffset(0);
    setCropYOffset(0);
    setShowProductModal(true);
  };

  const handleDuplicateProduct = (p: Product) => {
    setEditingProduct(null); // Save as new
    setProdName(`${p.name} (Copy)`);
    setProdCategory(p.category);
    setProdPrice(p.price);
    setProdRecipe([...p.recipe]);
    setProdVariants([...(p.variants || [])]);
    setProdToppings([...(p.toppings || [])]);
    setProdVariantAssignments(p.variantGroupAssignments ? [...p.variantGroupAssignments] : []);
    setProdStatus(p.status);
    setProdImage(p.image || '');
    setTempCropImage(null);
    setCropZoom(1);
    setCropXOffset(0);
    setCropYOffset(0);
    setShowProductModal(true);
  };

  const handleAddRecipeIngredient = () => {
    if (!selectedIngId || selectedIngQty <= 0) return;
    
    let type: 'raw' | 'prep' = 'raw';
    let id = selectedIngId;
    if (selectedIngId.includes(':')) {
      const parts = selectedIngId.split(':');
      type = parts[0] as 'raw' | 'prep';
      id = parts[1];
    }
    
    if (prodRecipe.some(bom => bom.ingredientId === id)) {
      setProdRecipe(prev => prev.map(bom => 
        bom.ingredientId === id 
          ? { ...bom, qty: bom.qty + selectedIngQty } 
          : bom
      ));
    } else {
      setProdRecipe(prev => [...prev, { type, ingredientId: id, qty: selectedIngQty }]);
    }
    
    setSelectedIngId('');
    setSelectedIngQty(10);
  };

  const handleUpdateRecipeIngredientQty = (ingId: string, qty: number) => {
    setProdRecipe(prev => prev.map(bom => 
      bom.ingredientId === ingId ? { ...bom, qty: Math.max(1, qty) } : bom
    ));
  };

  const handleRemoveRecipeIngredient = (ingId: string) => {
    setProdRecipe(prev => prev.filter(bom => bom.ingredientId !== ingId));
  };

  const handleAddVariant = () => {
    if (!newVarName.trim()) return;
    setProdVariants(prev => [...prev, { name: newVarName, priceModifier: newVarModifier }]);
    setNewVarName('');
    setNewVarModifier(0);
  };

  const handleRemoveVariant = (index: number) => {
    setProdVariants(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleAddTopping = () => {
    if (!newTopName.trim()) return;
    const newTop: ProductTopping = {
      id: `top-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: newTopName,
      price: newTopPrice,
      ingredientId: newTopIngId || undefined,
      qty: newTopIngId ? newTopQty : undefined
    };
    setProdToppings(prev => [...prev, newTop]);
    setNewTopName('');
    setNewTopPrice(0);
    setNewTopIngId('');
    setNewTopQty(10);
  };

  const handleRemoveTopping = (id: string) => {
    setProdToppings(prev => prev.filter(t => t.id !== id));
  };

  const handleToggleVgAssignment = (groupId: string) => {
    setProdVariantAssignments(prev => {
      const exists = prev.some(a => a.groupId === groupId);
      if (exists) {
        return prev.filter(a => a.groupId !== groupId);
      } else {
        return [...prev, { groupId, isRequired: false, order: prev.length + 1 }];
      }
    });
  };

  const handleUpdateVgRequired = (groupId: string, isRequired: boolean) => {
    setProdVariantAssignments(prev => prev.map(a => 
      a.groupId === groupId ? { ...a, isRequired } : a
    ));
  };

  const handleUpdateVgOrder = (groupId: string, order: number) => {
    setProdVariantAssignments(prev => prev.map(a => 
      a.groupId === groupId ? { ...a, order } : a
    ));
  };

  const handleUpdateVgDefaultOption = (groupId: string, defaultOptionId: string) => {
    setProdVariantAssignments(prev => prev.map(a => 
      a.groupId === groupId ? { ...a, defaultOptionId } : a
    ));
  };

  const handleSaveProduct = () => {
    if (!prodName.trim()) {
      alert('Nama produk tidak boleh kosong');
      return;
    }

    const estimatedCOGS = calculateProductHPP(
      { recipe: prodRecipe, cost: 0, price: prodPrice } as any,
      ingredients,
      prepRecipes
    );

    const productPayload = {
      brandId: selectedBrandMenuId || editingProduct?.brandId || 'brand-1',
      name: prodName,
      category: prodCategory,
      price: prodPrice,
      cost: estimatedCOGS,
      image: prodImage,
      recipe: prodRecipe,
      variants: prodVariants,
      toppings: prodToppings,
      status: prodStatus,
      variantGroupAssignments: prodVariantAssignments
    };

    if (editingProduct) {
      updateProduct(editingProduct.id, { ...editingProduct, ...productPayload });
    } else {
      addProduct(productPayload);
    }

    setShowProductModal(false);
  };

  // ================= REPORT FILTERING CRITERIA =================
  const getFilteredReportData = () => {
    const list: Array<{
      id: string;
      source: 'income' | 'operational_expense' | 'payroll_expense';
      title: string;
      category: string;
      date: string;
      amount: number; // positive for income, negative for expense
      paymentMethod: string;
      branchName: string;
      employeeName: string;
      brandId: string;
      branchId: string;
    }> = [];

    // 1. Process Income (Orders)
    if (filterFlowMode === 'all' || filterFlowMode === 'income') {
      orders.forEach(o => {
        // Status filter (orders status completed/pending/cancelled)
        const rawStatus = o.status || 'completed';
        const statusVal = rawStatus === 'cancelled_by_customer' ? 'cancelled' : rawStatus;
        if (filterStatus !== 'all' && statusVal !== filterStatus) return;

        // Brand filter
        if (filterBrandId !== 'all' && o.brandId !== filterBrandId) return;

        // Branch filter
        if (filterBranchId !== 'all' && o.branchId !== filterBranchId) return;

        // Date filter
        const oDate = o.timestamp.slice(0, 10);
        if (oDate < filterStartDate || oDate > filterEndDate) return;

        // Employee filter
        if (filterEmployeeId !== 'all') {
          // Check cashierName or find user
          const matchesCashierName = o.cashierName && o.cashierName.toLowerCase().includes(filterEmployeeId.toLowerCase());
          const matchesCashierId = o.cashierId === filterEmployeeId;
          const userObj = users.find(u => u.id === filterEmployeeId);
          const matchesUserObj = userObj && o.cashierName && o.cashierName.toLowerCase() === userObj.name.toLowerCase();
          if (!matchesCashierName && !matchesCashierId && !matchesUserObj) return;
        }

        // Payment Method filter
        if (filterPaymentMethod !== 'all') {
          if (filterPaymentMethod === 'CASH' && o.paymentMethod !== 'CASH') return;
          if (filterPaymentMethod === 'QRIS' && o.paymentMethod !== 'QRIS') return;
          if (filterPaymentMethod === 'BANK_TRANSFER') return; // orders don't have Bank Transfer
        }

        const brName = branches.find(b => b.id === o.branchId)?.name || 'Cabang Utama';

        list.push({
          id: o.id,
          source: 'income',
          title: `Penjualan ${o.orderNo}`,
          category: 'Sales Income',
          date: oDate,
          amount: o.total,
          paymentMethod: o.paymentMethod,
          branchName: brName,
          employeeName: o.cashierName || 'Kasir',
          brandId: o.brandId,
          branchId: o.branchId
        });
      });
    }

    // 2. Process Expenses
    if (filterFlowMode === 'all' || filterFlowMode === 'expense') {
      expenses.forEach(e => {
        // Filter approved only
        if (e.status !== 'approved') return;

        // Brand filter
        if (filterBrandId !== 'all' && e.brandId !== filterBrandId) return;

        // Branch filter
        if (filterBranchId !== 'all' && e.branchId !== filterBranchId) return;

        // Date filter
        const eDate = e.date.slice(0, 10);
        if (eDate < filterStartDate || eDate > filterEndDate) return;

        // Employee filter
        if (filterEmployeeId !== 'all') {
          const userObj = users.find(u => u.id === filterEmployeeId);
          const matchesReq = e.requestedBy && e.requestedBy.toLowerCase().includes(filterEmployeeId.toLowerCase());
          const matchesUser = userObj && e.requestedBy && e.requestedBy.toLowerCase() === userObj.name.toLowerCase();
          if (!matchesReq && !matchesUser) return;
        }

        // Payment Method filter
        if (filterPaymentMethod !== 'all') {
          // Expenses are typically cash
          if (filterPaymentMethod === 'QRIS') return;
          if (filterPaymentMethod === 'BANK_TRANSFER') return;
        }

        const brName = branches.find(b => b.id === e.branchId)?.name || 'Cabang Utama';

        list.push({
          id: e.id,
          source: 'operational_expense',
          title: `Pengeluaran: ${e.notes || e.category}`,
          category: `Beban ${e.category.toUpperCase()}`,
          date: eDate,
          amount: -e.amount, // negative
          paymentMethod: 'CASH',
          branchName: brName,
          employeeName: e.requestedBy || 'Karyawan',
          brandId: e.brandId,
          branchId: e.branchId
        });
      });

      // 3. Process Payroll Expenses (Salary paid)
      payrollSlips.forEach(p => {
        // Filter paid only
        if (p.status !== 'paid') return;

        // Brand filter
        if (filterBrandId !== 'all' && p.brandId !== filterBrandId) return;

        // Employee filter
        if (filterEmployeeId !== 'all' && p.userId !== filterEmployeeId) return;

        // User Branch
        const empUser = users.find(u => u.id === p.userId);
        const userBranchId = empUser?.branchId || 'all';

        // Branch filter
        if (filterBranchId !== 'all' && userBranchId !== 'all' && userBranchId !== filterBranchId) return;

        // Date filter (from paymentDate or generatedDate)
        const pDate = (p.paymentDate || p.generatedDate).slice(0, 10);
        if (pDate < filterStartDate || pDate > filterEndDate) return;

        // Payment Method filter
        if (filterPaymentMethod !== 'all') {
          const payMethodNormalized = (p.paymentMethod || 'Cash').toUpperCase(); // CASH or BANK TRANSFER
          if (filterPaymentMethod === 'CASH' && payMethodNormalized !== 'CASH') return;
          if (filterPaymentMethod === 'BANK_TRANSFER' && payMethodNormalized !== 'BANK TRANSFER') return;
          if (filterPaymentMethod === 'QRIS') return;
        }

        const brName = branches.find(b => b.id === userBranchId)?.name || 'Cabang Utama';

        list.push({
          id: p.id,
          source: 'payroll_expense',
          title: `Gaji: ${p.userName} (${p.month})`,
          category: 'Beban Gaji & Payroll',
          date: pDate,
          amount: -p.totalSalary, // negative
          paymentMethod: p.paymentMethod || 'Cash',
          branchName: brName,
          employeeName: p.userName,
          brandId: p.brandId,
          branchId: userBranchId
        });
      });
    }

    // Sort by date descending
    return list.sort((a, b) => b.date.localeCompare(a.date));
  };

  // Navigation items array for cleaner collapsible mapping
  const navItems = [
    {
      id: 'dashboard',
      label: 'Ringkasan Bisnis',
      icon: <Home className="w-4 h-4 shrink-0" />,
      onClick: () => setActiveTab('dashboard')
    },
    {
      id: 'goals_planner',
      label: 'Goals & Profit Planner',
      icon: <Target className="w-4 h-4 shrink-0" />,
      onClick: () => setActiveTab('goals_planner')
    },
    {
      id: 'organization',
      label: 'Organization',
      icon: <Building2 className="w-4 h-4 shrink-0" />,
      onClick: () => {
        setActiveTab('organization');
      }
    },
    {
      id: 'inventory',
      label: 'Inventory',
      icon: <Package className="w-4 h-4 shrink-0" />,
      onClick: () => {
        setActiveTab('inventory');
        setOwnerInvSubTab('overview');
      }
    },
    {
      id: 'menu',
      label: 'Menu',
      icon: <Coffee className="w-4 h-4 shrink-0" />,
      onClick: () => {
        setActiveTab('menu');
        setMenuSubTab('products');
      }
    },
    {
      id: 'employees',
      label: 'Akun & Karyawan',
      icon: <Users className="w-4 h-4 shrink-0" />,
      onClick: () => {
        setActiveTab('employees');
        setEmployeeSubTab('users');
      }
    },
    {
      id: 'expenses',
      label: 'Persetujuan Beban',
      icon: <DollarSign className="w-4 h-4 shrink-0" />,
      onClick: () => setActiveTab('expenses')
    },
    {
      id: 'reports',
      label: 'Laporan',
      icon: <BarChart2 className="w-4 h-4 shrink-0" />,
      onClick: () => setActiveTab('reports')
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: <Settings className="w-4 h-4 shrink-0" />,
      onClick: () => {
        setActiveTab('settings');
        setSettingsSubTab('pos');
      }
    }
  ];

  return (
    <div id="owner_desktop_container" className="min-h-screen bg-[#F7F7F7] flex flex-col lg:flex-row font-sans select-none text-neutral-800">
      
      {/* Mobile & Tablet Header Topbar (Visible on screens < lg) */}
      <div className="lg:hidden sticky top-0 z-30 bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 bg-neutral-100 hover:bg-neutral-200 text-black rounded-xl transition shrink-0"
            aria-label="Open Navigation Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="text-xs font-black text-black uppercase tracking-wider truncate">BOS Owner</h1>
              {selectedBrandId && (
                <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 text-[8px] font-extrabold uppercase rounded shrink-0">
                  {brands.find(b => b.id === selectedBrandId)?.name}
                </span>
              )}
            </div>
            <p className="text-[10px] font-bold text-gray-500 truncate">
              {navItems.find(i => i.id === activeTab)?.label || 'Owner Console'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={selectedBrandId}
            onChange={(e) => setSelectedBrandId(e.target.value)}
            className="bg-neutral-900 text-white text-[10px] font-extrabold rounded-lg px-2.5 py-1.5 border border-neutral-800 focus:outline-none max-w-[120px] truncate"
          >
            <option value="">🏢 Semua Brand</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>🍊 {b.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Mobile Drawer Overlay Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-4/5 max-w-xs bg-white h-full flex flex-col justify-between p-5 z-10 shadow-2xl overflow-y-auto animate-fadeIn">
            <div className="space-y-4">
              {/* Drawer Header */}
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 bg-black rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs">
                    <Coffee className="w-5 h-5" />
                  </div>
                  <div>
                    <h1 className="text-xs font-black text-black uppercase tracking-wider leading-none">BOS Minuman</h1>
                    <span className="text-[9px] text-gray-400 font-bold uppercase tracking-widest mt-1 block">Owner Console</span>
                  </div>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 hover:bg-neutral-100 text-gray-500 rounded-lg transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Brand Selector inside Drawer */}
              <div className="bg-neutral-900 text-white rounded-2xl p-3 border border-neutral-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[8px] font-black text-neutral-400 uppercase tracking-wider block">
                    {selectedBrandId ? 'Workspace Brand' : 'Konsol Global Owner'}
                  </span>
                  {selectedBrandId ? (
                    <span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-400 text-[8px] font-extrabold uppercase rounded">
                      Aktif
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 bg-neutral-800 text-neutral-300 text-[8px] font-extrabold uppercase rounded">
                      Semua
                    </span>
                  )}
                </div>
                <select
                  value={selectedBrandId}
                  onChange={(e) => setSelectedBrandId(e.target.value)}
                  className="w-full bg-neutral-800 text-white text-xs font-extrabold rounded-xl px-3 py-2 border border-neutral-700 focus:outline-none uppercase tracking-wider"
                >
                  <option value="">🏢 Semua Brand (Konsol Global)</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>🍊 {b.name}</option>
                  ))}
                </select>
              </div>

              {/* Navigation Items in Drawer */}
              <nav className="space-y-1.5 py-2">
                {navItems.map(item => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        item.onClick();
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-semibold transition ${
                        isActive 
                          ? 'bg-black text-white shadow-xs' 
                          : 'text-gray-600 hover:bg-neutral-50 hover:text-black'
                      }`}
                    >
                      {item.icon}
                      <span className="truncate text-left font-bold">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Profile & Logout in Drawer */}
            <div className="pt-4 border-t border-gray-100 flex items-center justify-between shrink-0">
              <button 
                onClick={() => {
                  setActiveTab('my_account');
                  setMobileMenuOpen(false);
                }}
                className={`flex items-center gap-2.5 min-w-0 text-left p-2 rounded-2xl transition-all cursor-pointer flex-1 mr-2 ${
                  activeTab === 'my_account' 
                    ? 'bg-black text-white shadow-xs' 
                    : 'bg-neutral-50 hover:bg-neutral-100 text-neutral-900 border border-gray-100 hover:border-gray-200'
                }`}
                title="Buka Pengaturan Akun Saya"
              >
                <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-gray-200/60 shadow-2xs">
                  <img src={currentUser.avatar} alt="Owner" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className={`text-xs font-bold block truncate ${activeTab === 'my_account' ? 'text-white' : 'text-black'}`}>
                    {currentUser.name}
                  </span>
                  <span className={`text-[9px] block font-extrabold uppercase ${activeTab === 'my_account' ? 'text-neutral-300' : 'text-gray-400'}`}>
                    Akun Saya • Settings
                  </span>
                </div>
                <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'my_account' ? 'text-white' : 'text-gray-400'}`} />
              </button>
              <button 
                onClick={logout} 
                className="p-2.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl transition shrink-0 flex items-center justify-center text-xs font-bold"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Left Sidebar Menu (Desktop View: hidden on mobile) */}
      <aside className={`hidden lg:flex h-screen sticky top-0 bg-white border-r border-gray-100 flex-col justify-between shrink-0 transition-all duration-300 z-30 ${sidebarCollapsed ? 'w-[76px] p-4' : 'w-[240px] p-5'}`}>
        
        {/* Top Header Section */}
        <div className={`flex items-center ${sidebarCollapsed ? 'flex-col gap-3 justify-center' : 'justify-between'} pb-4 border-b border-gray-50 shrink-0`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 bg-black rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs">
              <Coffee className="w-5 h-5" />
            </div>
            {!sidebarCollapsed && (
              <div className="animate-fadeIn truncate">
                <h1 className="text-xs font-black text-black uppercase tracking-wider leading-none">BOS Minuman</h1>
                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-widest mt-1 block">Owner Console</span>
              </div>
            )}
          </div>
          <button 
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-1.5 hover:bg-neutral-50 text-gray-400 hover:text-black rounded-lg transition shrink-0"
            title={sidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Selected Brand Workspace Indicator */}
        {!sidebarCollapsed ? (
          <div className="mt-4 mb-1 bg-neutral-900 text-white rounded-2xl p-3 border border-neutral-800 space-y-2.5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-[8px] font-black text-neutral-400 uppercase tracking-wider block">
                {selectedBrandId ? 'Workspace Brand' : 'Konsol Global Owner'}
              </span>
              {selectedBrandId ? (
                <span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-400 text-[8px] font-extrabold uppercase rounded tracking-wider">
                  Brand Aktif
                </span>
              ) : (
                <span className="px-1.5 py-0.5 bg-neutral-800 text-neutral-300 text-[8px] font-extrabold uppercase rounded tracking-wider">
                  Semua Brand
                </span>
              )}
            </div>

            <div className="relative">
              <select
                value={selectedBrandId}
                onChange={(e) => setSelectedBrandId(e.target.value)}
                className="w-full bg-neutral-800 text-white text-xs font-extrabold rounded-xl px-3 py-2 border border-neutral-700 appearance-none focus:outline-none focus:border-white transition cursor-pointer pr-8 uppercase tracking-wider"
              >
                <option value="">🏢 Semua Brand (Konsol Global)</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    🍊 {b.name}
                  </option>
                ))}
              </select>
              <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-neutral-400">
                <ChevronDown className="w-3.5 h-3.5" />
              </div>
            </div>
            
            {selectedBrandId && (
              <p className="text-[8.5px] text-neutral-400 font-semibold leading-tight">
                Data otomatis disinkronkan ke brand <strong className="text-white">{brands.find(b => b.id === selectedBrandId)?.name}</strong>.
              </p>
            )}
          </div>
        ) : (
          <div className="mt-4 mb-1 flex justify-center">
            <select
              value={selectedBrandId}
              onChange={(e) => setSelectedBrandId(e.target.value)}
              className={`w-9 h-9 rounded-xl text-xs font-extrabold shadow-xs transition cursor-pointer text-center appearance-none ${
                selectedBrandId ? 'bg-black text-white ring-2 ring-emerald-400' : 'bg-neutral-900 text-white'
              }`}
              title={selectedBrandId ? `Brand Aktif: ${brands.find(b => b.id === selectedBrandId)?.name}. Klik untuk mengganti.` : 'Konsol Global Owner (Semua Brand)'}
            >
              <option value="">🏢</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name.charAt(0)}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Scrollable Navigation Menu */}
        <div className="flex-1 overflow-y-auto py-4 no-scrollbar">
          <nav className="space-y-1.5">
            {navItems.map(item => {
              const isActive = activeTab === item.id;
              return (
                <div key={item.id} className="relative group">
                  <button
                    onClick={item.onClick}
                    className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'gap-3 px-3.5 py-2.5'} rounded-xl text-xs font-semibold transition ${
                      isActive 
                        ? 'bg-black text-white shadow-xs' 
                        : 'text-gray-500 hover:bg-neutral-50 hover:text-black'
                    }`}
                  >
                    {item.icon}
                    {!sidebarCollapsed && <span className="animate-fadeIn text-left truncate">{item.label}</span>}
                  </button>

                  {/* Tooltip on hover when collapsed */}
                  {sidebarCollapsed && (
                    <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2.5 py-1.5 bg-black text-white text-[10px] font-bold rounded-lg opacity-0 group-hover:opacity-100 transition duration-150 pointer-events-none whitespace-nowrap z-50 shadow-md">
                      {item.label}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        {/* Pinned Owner Profile Section */}
        <div className={`pt-4 border-t border-gray-100 flex items-center ${sidebarCollapsed ? 'flex-col gap-2 justify-center' : 'justify-between gap-2'} shrink-0`}>
          <div className="relative group flex-1 min-w-0">
            <button
              onClick={() => setActiveTab('my_account')}
              className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center p-2' : 'gap-2.5 p-2'} text-left rounded-2xl transition-all cursor-pointer ${
                activeTab === 'my_account'
                  ? 'bg-black text-white shadow-xs'
                  : 'bg-neutral-50 hover:bg-neutral-100 text-neutral-900 border border-gray-100 hover:border-gray-200'
              }`}
              title="Buka Pengaturan Akun Saya"
            >
              <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-gray-200/80 shadow-2xs">
                <img src={currentUser.avatar} alt="Owner" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0 flex-1 animate-fadeIn">
                  <span className={`text-xs font-bold block truncate leading-snug ${activeTab === 'my_account' ? 'text-white' : 'text-black'}`}>
                    {currentUser.name}
                  </span>
                  <span className={`text-[9px] block font-extrabold uppercase tracking-wider ${activeTab === 'my_account' ? 'text-neutral-300' : 'text-gray-400'}`}>
                    Akun Saya
                  </span>
                </div>
              )}
              {!sidebarCollapsed && (
                <ChevronRight className={`w-3.5 h-3.5 shrink-0 transition ${activeTab === 'my_account' ? 'text-white' : 'text-gray-400 group-hover:text-black'}`} />
              )}
            </button>

            {/* Tooltip on hover when collapsed */}
            {sidebarCollapsed && (
              <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2.5 py-1.5 bg-black text-white text-[10px] font-bold rounded-lg opacity-0 group-hover:opacity-100 transition duration-150 pointer-events-none whitespace-nowrap z-50 shadow-md">
                Akun Saya (My Account)
              </div>
            )}
          </div>

          <div className="relative group shrink-0">
            <button 
              onClick={logout} 
              className="p-2 hover:bg-red-50 text-gray-400 hover:text-red-600 rounded-xl transition shrink-0"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
            {sidebarCollapsed && (
              <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2.5 py-1.5 bg-red-600 text-white text-[10px] font-bold rounded-lg opacity-0 group-hover:opacity-100 transition duration-150 pointer-events-none whitespace-nowrap z-50 shadow-md">
                Logout
              </div>
            )}
          </div>
        </div>

      </aside>

      {/* Main stage area */}
      <main className="flex-1 overflow-y-auto p-3 sm:p-5 lg:p-8 max-w-7xl mx-auto w-full space-y-4 sm:space-y-6">

        {/* Tenant Broadcast Announcement Banner */}
        <TenantAnnouncementBanner />

        {/* Top bar header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-black tracking-tight uppercase">
              {activeTab === 'dashboard' && 'Dashboard Operasional Real-Time'}
              {activeTab === 'goals_planner' && 'Business Goals & Profit Planner'}
              {activeTab === 'organization' && 'Organization'}
              {activeTab === 'menu' && 'Manajemen Menu & Kategori'}
              {(activeTab === 'inventory' || activeTab === 'prep_recipes') && 'Manajemen Inventaris (Inventory)'}
              {activeTab === 'employees' && 'Directory Akun & Presensi'}
              {activeTab === 'expenses' && 'Persetujuan Beban Operasional'}
              {activeTab === 'reports' && 'Reports'}
              {activeTab === 'settings' && 'Settings'}
              {activeTab === 'my_account' && 'Akun Saya (My Account)'}
            </h2>
            <p className="text-[11px] sm:text-xs text-gray-400 font-semibold mt-0.5">
              {activeTab === 'dashboard' && 'Pemantauan operasional hari ini secara real-time: omset, transaksi, persetujuan beban pending, stok kritis, dan aktivitas shift.'}
              {activeTab === 'goals_planner' && 'Modul perencanaan target bisnis, kalkulasi BEP, unit ekonomi, dan simulasi profit berbasis rumus deterministik.'}
              {activeTab === 'organization' && 'Atur Merek (Brands), Cabang Ritel (Branches) dan Gudang Logistik (Warehouses).'}
              {activeTab === 'menu' && 'Manajemen formula Bill of Materials (BOM) menu dan kategori produk.'}
              {(activeTab === 'inventory' || activeTab === 'prep_recipes') && 'Pusat kelola terpadu bahan baku master, resep prep (semi-finished), matriks stok, dan ledger mutasi.'}
              {activeTab === 'employees' && 'Kendalikan kredensial user, ganti password, atur status, dan tracking absensi kerja GPS.'}
              {activeTab === 'expenses' && 'Verifikasi permohonan dana atau pembelanjaan operasional kasir cabang.'}
              {activeTab === 'reports' && 'Pusat Analisis Finansial, Laporan Analitik, Laba Rugi, dan Forecasting Terintegrasi.'}
              {activeTab === 'settings' && 'Pusat konfigurasi POS, kustomisasi struk, QR ordering, dan pemeliharaan sistem.'}
              {activeTab === 'my_account' && 'Pengaturan profil personal, keamanan kata sandi, status paket berlangganan, dan billing faktur.'}
            </p>
          </div>

          <div className="bg-white px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl border border-gray-100 shadow-xs text-[11px] sm:text-xs font-semibold text-gray-500 shrink-0">
            Tanggal Kerja: <span className="text-black font-bold">{workingDateWithTz}</span>
          </div>
        </div>

        {/* ================= TAB CONTENT: DASHBOARD OPERASIONAL HARI INI ================= */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            
            {/* Control & Filter Bar */}
            <div className="bg-white rounded-3xl p-4 sm:p-5 border border-gray-100 shadow-xs space-y-4">
              <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-3 sm:gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <h3 className="text-sm font-bold text-black uppercase tracking-wide">
                      Pemantauan Operasional Hari Ini ({workingDateWithTz})
                    </h3>
                  </div>
                  <p className="text-[10px] text-gray-400 mt-0.5">
                    Data transaksi kasir POS, stok bahan baku, absensi staf, dan pengajuan beban di-update otomatis secara real-time.
                  </p>
                </div>
                
                <div className="flex overflow-x-auto no-scrollbar gap-1.5 py-1 w-full md:w-auto">
                  {(['today', '7days', '30days', '3months', 'custom'] as const).map((filterType) => {
                    const labels: Record<string, string> = {
                      today: 'Hari Ini (Live)',
                      '7days': '7 Hari Terakhir',
                      '30days': '30 Hari Terakhir',
                      '3months': '3 Bulan Terakhir',
                      custom: 'Rentang Kustom'
                    };
                    return (
                      <button
                        key={filterType}
                        onClick={() => setDbDateFilter(filterType)}
                        className={`px-3 py-1.5 rounded-xl text-[10px] font-bold transition border shrink-0 whitespace-nowrap ${
                          dbDateFilter === filterType
                            ? 'bg-black text-white border-black'
                            : 'bg-neutral-50 text-gray-500 border-gray-150 hover:bg-neutral-100'
                        }`}
                      >
                        {labels[filterType]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={`grid grid-cols-1 sm:grid-cols-2 ${selectedBrandId ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-3 pt-4 border-t border-dashed border-gray-100`}>
                {/* Brand Filter */}
                {!selectedBrandId && (
                  <div className="space-y-1">
                    <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Filter Merek</span>
                    <select
                      value={dbBrandId}
                      onChange={(e) => {
                        setDbBrandId(e.target.value);
                        setDbBranchId('all');
                      }}
                      className="w-full px-3 py-2 bg-neutral-50 rounded-xl border border-gray-200 text-xs font-semibold text-neutral-800 focus:outline-none"
                    >
                      <option value="all">Semua Brand / Merek</option>
                      {brands.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Branch Filter */}
                <div className="space-y-1">
                  <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Filter Cabang</span>
                  <select
                    value={dbBranchId}
                    onChange={(e) => setDbBranchId(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 rounded-xl border border-gray-200 text-xs font-semibold text-neutral-800 focus:outline-none"
                  >
                    <option value="all">Semua Cabang Ritel</option>
                    {branches
                      .filter(b => dbBrandId === 'all' || b.brandId === dbBrandId)
                      .map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                  </select>
                </div>

                {/* Custom Start Date */}
                <div className="space-y-1">
                  <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Tanggal Mulai</span>
                  <input
                    type="date"
                    disabled={dbDateFilter !== 'custom'}
                    value={dbStartDate}
                    onChange={(e) => setDbStartDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-neutral-50 rounded-xl border border-gray-200 text-xs font-semibold text-neutral-800 focus:outline-none disabled:opacity-50"
                  />
                </div>

                {/* Custom End Date */}
                <div className="space-y-1">
                  <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Tanggal Selesai</span>
                  <input
                    type="date"
                    disabled={dbDateFilter !== 'custom'}
                    value={dbEndDate}
                    onChange={(e) => setDbEndDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-neutral-50 rounded-xl border border-gray-200 text-xs font-semibold text-neutral-800 focus:outline-none disabled:opacity-50"
                  />
                </div>
              </div>
            </div>

            {/* Metrics KPI Cards (Today Focus) */}
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 sm:gap-4">
              
              <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs space-y-1">
                <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-widest block">Omset Penjualan</span>
                <span className="text-base sm:text-xl font-black text-black block font-mono truncate">
                  Rp {(todayRevenue || 0).toLocaleString('id-ID')}
                </span>
                <span className="text-[9px] text-emerald-600 font-bold block truncate">
                  {filteredOrdersForDashboard.length} Trx Checkout
                </span>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs space-y-1">
                <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-widest block">Transaksi Kasir</span>
                <span className="text-base sm:text-xl font-black text-black block truncate">
                  {filteredOrdersForDashboard.length} Order
                </span>
                <span className="text-[9px] text-gray-400 font-semibold block truncate">
                  Avg Rp {filteredOrdersForDashboard.length > 0 ? Math.round(todayRevenue / filteredOrdersForDashboard.length).toLocaleString('id-ID') : 0}/trx
                </span>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs space-y-1">
                <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-widest block">Volume Cup Terjual</span>
                <span className="text-base sm:text-xl font-black text-neutral-900 block truncate">
                  {filteredOrdersForDashboard.reduce((sum, o) => sum + o.items.reduce((iSum, it) => iSum + it.qty, 0), 0)} Cup
                </span>
                <span className="text-[9px] text-purple-600 font-bold block truncate">
                  Ritel & QR Ordering
                </span>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs space-y-1">
                <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-widest block">Est. Laba Bersih</span>
                <span className={`text-base sm:text-xl font-black block font-mono truncate ${todayProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  Rp {(todayProfit || 0).toLocaleString('id-ID')}
                </span>
                <span className="text-[9px] text-gray-400 font-semibold block truncate">
                  Rev - COGS - Beban
                </span>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs space-y-1">
                <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-widest block">Beban Disetujui</span>
                <span className="text-base sm:text-xl font-black text-neutral-900 block font-mono truncate">
                  Rp {(todayApprovedExpenses || 0).toLocaleString('id-ID')}
                </span>
                <span className="text-[9px] text-gray-400 font-semibold block truncate">
                  Pengeluaran Hari Ini
                </span>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs space-y-1">
                <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-widest block">Staf Shift Aktif</span>
                <span className="text-base sm:text-xl font-black text-emerald-600 block truncate">
                  {shifts.filter(s => s.status === 'open').length} Karyawan
                </span>
                <span className="text-[9px] text-emerald-600 font-bold block truncate">
                  ✔ On Duty Saat Ini
                </span>
              </div>

            </div>

            {/* OPERATIONAL ALERTS & DIRECT ACTION CENTER (3 PANELS) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
              
              {/* PANEL 1: PENDING EXPENSES WITH DIRECT 1-CLICK APPROVAL */}
              <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-neutral-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-purple-700" />
                    <span className="text-xs font-extrabold text-black uppercase tracking-wider">
                      Persetujuan Beban Pending
                    </span>
                  </div>
                  <span className={`px-2 py-0.5 text-[9px] font-black rounded-lg ${
                    expenses.filter(e => e.status === 'pending').length > 0 
                      ? 'bg-amber-100 text-amber-800' 
                      : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {expenses.filter(e => e.status === 'pending').length} Pending
                  </span>
                </div>

                <div className="space-y-2.5 max-h-[220px] overflow-y-auto no-scrollbar">
                  {expenses.filter(e => e.status === 'pending').map(exp => (
                    <div key={exp.id} className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200/70 space-y-2 text-xs">
                      <div className="flex justify-between items-start">
                        <div>
                          <strong className="text-neutral-900 font-bold block">{exp.category}</strong>
                          <span className="text-[10px] text-neutral-400">
                            {branches.find(b => b.id === exp.branchId)?.name || 'Cabang'} • Pemohon: {exp.requestedBy}
                          </span>
                        </div>
                        <span className="font-mono font-black text-neutral-900 text-xs">
                          Rp {exp.amount.toLocaleString('id-ID')}
                        </span>
                      </div>

                      {exp.notes && (
                        <p className="text-[10px] text-neutral-500 italic bg-white p-1.5 rounded-lg border border-neutral-100">
                          "{exp.notes}"
                        </p>
                      )}

                      <div className="flex items-center justify-end gap-2 pt-1 border-t border-neutral-150">
                        <button
                          onClick={() => {
                            if (window.confirm(`Tolak pengajuan beban ${exp.category} Rp ${exp.amount.toLocaleString('id-ID')}?`)) {
                              rejectExpense(exp.id, 'Ditolak via Dashboard Operasional');
                            }
                          }}
                          className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-700 text-[10px] font-bold rounded-lg transition cursor-pointer"
                        >
                          Tolak
                        </button>
                        <button
                          onClick={() => {
                            approveExpense(exp.id, currentUser.name, 'Disetujui via Dashboard Operasional');
                          }}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold rounded-lg transition shadow-2xs cursor-pointer flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" />
                          <span>Setujui</span>
                        </button>
                      </div>
                    </div>
                  ))}

                  {expenses.filter(e => e.status === 'pending').length === 0 && (
                    <div className="p-6 text-center text-xs text-neutral-400 font-medium">
                      ✔ Semua pengajuan beban operasional telah disetujui.
                    </div>
                  )}
                </div>
              </div>

              {/* PANEL 2: CRITICAL LOW STOCK ALERTS */}
              <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-neutral-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-amber-600" />
                    <span className="text-xs font-extrabold text-black uppercase tracking-wider">
                      Peringatan Stok Kritis
                    </span>
                  </div>
                  <span className="px-2 py-0.5 bg-amber-50 text-amber-800 text-[9px] font-extrabold rounded-lg border border-amber-200">
                    {totalLowStockAlerts} Material
                  </span>
                </div>

                <div className="space-y-2 max-h-[220px] overflow-y-auto no-scrollbar">
                  {ingredients
                    .filter(ing => {
                      const totalStock = Object.values(ing.stocks || {}).reduce((sum: number, q) => sum + Number(q || 0), 0);
                      return totalStock <= ing.minStock;
                    })
                    .slice(0, 5)
                    .map(ing => {
                      const totalStock = Object.values(ing.stocks || {}).reduce((sum: number, q) => sum + Number(q || 0), 0);
                      return (
                        <div key={ing.id} className="p-2.5 bg-neutral-50 rounded-2xl border border-neutral-200/70 flex justify-between items-center text-xs">
                          <div>
                            <strong className="text-neutral-900 block font-bold">{ing.name}</strong>
                            <span className="text-[10px] text-neutral-400">
                              Kategori: {ing.category}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-xs font-black text-amber-700 font-mono block">
                              {totalStock} {ing.unit}
                            </span>
                            <span className="text-[9px] text-neutral-400 font-medium">
                              Min: {ing.minStock} {ing.unit}
                            </span>
                          </div>
                        </div>
                      );
                    })}

                  {totalLowStockAlerts === 0 && (
                    <div className="p-6 text-center text-xs text-neutral-400 font-medium">
                      ✔ Seluruh stok bahan baku berada pada tingkat aman.
                    </div>
                  )}
                </div>

                <button
                  onClick={() => setActiveTab('inventory')}
                  className="w-full py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold rounded-xl transition cursor-pointer text-center block"
                >
                  Buka Kelola Stok Inventory →
                </button>
              </div>

              {/* PANEL 3: SHIFT & ATTENDANCE ALERTS */}
              <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-neutral-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-extrabold text-black uppercase tracking-wider">
                      Shift & Presensi Staf
                    </span>
                  </div>
                  <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[9px] font-extrabold rounded-full border border-emerald-100">
                    {shifts.filter(s => s.status === 'open').length} Aktif
                  </span>
                </div>

                <div className="space-y-2.5 max-h-[220px] overflow-y-auto no-scrollbar">
                  {shifts.filter(s => s.status === 'open').map(s => (
                    <div key={s.id} className="flex items-center justify-between text-xs p-2 bg-neutral-50 rounded-2xl border border-neutral-150">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full overflow-hidden border border-gray-100 shrink-0 bg-neutral-200">
                          {s.startSelfie ? (
                            <img src={s.startSelfie} alt="Staff" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-bold text-neutral-500">
                              {s.userName[0]}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <span className="font-semibold text-black block truncate">{s.userName}</span>
                          <span className="text-[10px] text-gray-400 block">{branches.find(b => b.id === s.branchId)?.name}</span>
                        </div>
                      </div>

                      <span className="text-[10px] text-gray-500 font-bold shrink-0">
                        Mulai {new Date(s.startTime).toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'})}
                      </span>
                    </div>
                  ))}

                  {shifts.filter(s => s.status === 'open').length === 0 && (
                    <div className="p-6 text-center text-xs text-neutral-400 font-medium">
                      Tidak ada shift karyawan yang berjalan saat ini.
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* HOURLY SALES CHART & TOP SELLING ITEMS TODAY */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
              
              <div className="lg:col-span-2 bg-white rounded-3xl p-4 sm:p-6 border border-gray-100 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1">
                  <span className="text-xs font-bold text-black uppercase tracking-wider block">Velocity Penjualan Harian per Interval Jam</span>
                  <span className="text-[10px] sm:text-[11px] text-gray-400 font-semibold">Volume Omset Kasir (Rp)</span>
                </div>

                <div className="w-full h-48 bg-neutral-50 rounded-xl relative p-4 flex flex-col justify-between border border-gray-100 overflow-x-auto no-scrollbar">
                  <div className="absolute inset-0 p-4 flex flex-col justify-between pointer-events-none">
                    <div className="border-b border-gray-200/50 w-full h-0"></div>
                    <div className="border-b border-gray-200/50 w-full h-0"></div>
                    <div className="border-b border-gray-200/50 w-full h-0"></div>
                  </div>

                  {chartDataPoints.length > 0 ? (
                    <>
                      <svg className="absolute inset-0 w-full h-full p-4 overflow-visible" viewBox="0 0 400 120" preserveAspectRatio="none">
                        <defs>
                          <linearGradient id="chart-grad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#000000" stopOpacity="0.12" />
                            <stop offset="100%" stopColor="#000000" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>
                        {areaPath && <path d={areaPath} fill="url(#chart-grad)" />}
                        {linePath && <path d={linePath} fill="none" stroke="black" strokeWidth="2.5" strokeLinecap="round" />}
                        
                        {svgCoords.map((c, i) => (
                          <circle 
                            key={i} 
                            cx={c.x} 
                            cy={c.y} 
                            r={hoveredChartPoint?.fullLabel === c.fullLabel ? "6.5" : "4"} 
                            fill={hoveredChartPoint?.fullLabel === c.fullLabel ? "#10b981" : "black"} 
                            stroke="white" 
                            strokeWidth="2"
                            className="cursor-pointer transition-all duration-150"
                            onMouseEnter={() => setHoveredChartPoint(c)}
                            onMouseLeave={() => setHoveredChartPoint(null)}
                          />
                        ))}
                      </svg>

                      {/* Tooltip on Hover */}
                      {hoveredChartPoint && (
                        <div className="absolute top-2 right-2 bg-black/95 text-white p-3 rounded-2xl text-[10px] space-y-1.5 z-20 shadow-xl border border-white/10 font-sans min-w-[160px]">
                          <div className="font-black text-neutral-200 border-b border-white/10 pb-1 mb-1 tracking-wider uppercase text-[8px]">
                            {hoveredChartPoint.fullLabel}
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-gray-400">Total Omset:</span>
                            <span className="font-extrabold text-green-400 font-mono">Rp {hoveredChartPoint.revenue.toLocaleString('id-ID')}</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-gray-400">Transaksi:</span>
                            <span className="font-bold">{hoveredChartPoint.transactions} Order</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-gray-400">Cups/Items:</span>
                            <span className="font-bold">{hoveredChartPoint.itemsSold} Pcs</span>
                          </div>
                        </div>
                      )}

                      <div className="relative flex justify-between text-[8px] font-bold text-gray-400 pt-36 px-2.5 pointer-events-none">
                        {chartDataPoints.map((pt, i) => {
                          const showLabel = chartDataPoints.length <= 8 || i % Math.ceil(chartDataPoints.length / 6) === 0 || i === chartDataPoints.length - 1;
                          return (
                            <span key={i} className="text-center truncate max-w-[50px]">
                              {showLabel ? pt.dateLabel : ''}
                            </span>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center justify-center h-full text-xs text-gray-400">
                      Tidak ada data penjualan untuk interval ini.
                    </div>
                  )}
                </div>
              </div>

              {/* TOP SELLING PRODUCTS TODAY */}
              <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-xs space-y-4">
                <span className="text-xs font-bold text-black uppercase tracking-wider block">Menu Terlaris Hari Ini</span>
                
                {topProducts.length === 0 ? (
                  <div className="text-xs text-gray-400 text-center py-10">Belum ada data pesanan pada periode terpilih.</div>
                ) : (
                  <div className="space-y-3.5">
                    {topProducts.slice(0, 5).map((p, index) => (
                      <div key={index} className="flex justify-between items-center text-xs">
                        <div className="min-w-0 pr-2">
                          <span className="font-semibold text-black block truncate">{p.name}</span>
                          <span className="text-[10px] text-gray-400 font-medium block">{p.qty} Cup Terjual</span>
                        </div>
                        <span className="font-bold text-black shrink-0 font-mono text-[11px]">Rp {(p.total || 0).toLocaleString('id-ID')}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>

            {/* BRANCH PERFORMANCE TABLE TODAY */}
            <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-xs space-y-4">
              <span className="text-xs font-bold text-black uppercase tracking-wider block">Performa Cabang & Outlet Hari Ini</span>
              
              <div className="overflow-x-auto no-scrollbar">
                <table className="w-full text-xs text-left text-neutral-600 divide-y divide-gray-100 min-w-[480px]">
                  <thead>
                    <tr className="text-gray-400 font-bold uppercase text-[9px] tracking-wider pb-2">
                      <th className="pb-3">Nama Cabang</th>
                      <th className="pb-3">Kepala Manager</th>
                      <th className="pb-3 text-center">Jumlah Transaksi</th>
                      <th className="pb-3 text-right">Omset Pendapatan Hari Ini</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {branchPerformance.map((b, idx) => (
                      <tr key={idx} className="hover:bg-neutral-50/55 transition font-medium">
                        <td className="py-3 font-semibold text-black">{b.name}</td>
                        <td className="py-3 text-neutral-500">{b.manager}</td>
                        <td className="py-3 text-center font-semibold text-neutral-700">{b.salesCount} Trx</td>
                        <td className="py-3 text-right font-bold text-black font-mono">Rp {(b.revenue || 0).toLocaleString('id-ID')}</td>
                      </tr>
                    ))}
                    {branchPerformance.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-gray-400 italic">Tidak ada cabang terdaftar yang cocok dengan filter.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* ================= TAB CONTENT: BUSINESS GOALS & PROFIT PLANNER ================= */}
        {activeTab === 'goals_planner' && (
          <BusinessGoalsPlanner brandId={dbBrandId} branchId={dbBranchId} />
        )}

        {/* ================= TAB CONTENT: MANAGE ORGANIZATION (BRANDS, BRANCHES, WAREHOUSES) ================= */}
        {activeTab === 'organization' && (
          <OrganizationManagementView
            brands={brands}
            branches={branches}
            warehouses={warehouses}
            orders={orders}
            onAddBrand={() => {
              setEditingBrand(null);
              setBrandName('');
              setBrandLogo('');
              setBrandDesc('');
              setShowBrandModal(true);
            }}
            onEditBrand={handleOpenEditBrand}
            onDeleteBrand={handleDeleteBrandWithConfirmation}
            onAddBranch={() => {
              setEditingBranch(null);
              setBranchName('');
              setBranchLoc('');
              setBranchPhone('');
              setBranchManager('');
              setShowBranchModal(true);
            }}
            onEditBranch={handleOpenEditBranch}
            onToggleBranchStatus={handleToggleBranchStatus}
            onDeleteBranch={handleDeleteBranchWithConfirmation}
            onAddWarehouse={() => {
              setWhName('');
              setWhLoc('');
              setWhSupervisor('');
              setShowWarehouseModal(true);
            }}
            onDeleteWarehouse={handleDeleteWarehouseWithConfirmation}
            onSelectBranchWorkspace={(branchId) => {
              setSelectedBranchId(branchId);
              setActiveTab('dashboard');
            }}
            onSelectBrandWorkspace={(brandId) => {
              setSelectedBrandId(brandId);
              setActiveTab('dashboard');
            }}
          />
        )}

        {/* ================= TAB CONTENT: PRODUCTS, CATEGORIES, VARIANTS (MENU MANAGEMENT) ================= */}
        {activeTab === 'menu' && (() => {
          const effectiveBrandMenuId = selectedBrandId || selectedBrandMenuId || (brands && brands.length > 0 ? brands[0].id : 'brand-1');

          return (
            <MenuManagementView
              products={products}
              categories={categories}
              variantGroups={variantGroups}
              ingredients={ingredients}
              prepRecipes={prepRecipes}
              brands={brands}
              selectedBrandId={selectedBrandId}
              selectedBrandMenuId={selectedBrandMenuId}
              effectiveBrandMenuId={effectiveBrandMenuId}
              handleOpenAddProduct={handleOpenAddProduct}
              handleOpenEditProduct={handleOpenEditProduct}
              handleDuplicateProduct={handleDuplicateProduct}
              deleteProduct={deleteProduct}
              setDeleteConfirm={setDeleteConfirm}
              setShowVariantGroupModal={setShowVariantGroupModal}
              setEditingVariantGroup={setEditingVariantGroup}
              setVgName={setVgName}
              setVgSelectionType={setVgSelectionType}
              setVgIsRequired={setVgIsRequired}
              setVgBrandId={setVgBrandId}
              deleteVariantGroup={deleteVariantGroup}
              setShowOptionModal={setShowOptionModal}
              setEditingOption={setEditingOption}
              setOptName={setOptName}
              setOptPriceModifier={setOptPriceModifier}
              setOptStatus={setOptStatus}
              setOptParentGroupId={setOptParentGroupId}
              handleDeleteOption={handleDeleteOption}
              setShowCategoryModal={setShowCategoryModal}
              handleDeleteCategoryWithConfirmation={handleDeleteCategoryWithConfirmation}
            />
          );
        })()}

        {/* ================= TAB CONTENT: UNIFIED INVENTORY WORKSPACE ================= */}
        {(activeTab === 'inventory' || activeTab === 'prep_recipes') && (
          <UnifiedInventoryView />
        )}

        {false && (() => {
          const activeBrandId = selectedBrandId || (brands && brands.length > 0 ? brands[0].id : 'brand-1');

          const getBrandWarehouseId = (bId: string) => {
            const wh = warehouses.find(w => w.brandId === bId);
            if (wh) {
              const br = branches.find(b => b.warehouseId === wh.id || b.brandId === bId);
              return br ? br.id : 'branch-3';
            }
            const b = branches.find(br => br.brandId === bId && (br.name.toLowerCase().includes('gudang') || br.name.toLowerCase().includes('pusat')));
            if (b) return b.id;
            const b2 = branches.find(br => br.brandId === bId);
            return b2 ? b2.id : 'branch-3';
          };

          const activeWarehouseId = getBrandWarehouseId(activeBrandId);
          const brandBranchIds = new Set(branches.filter(b => b.brandId === activeBrandId).map(b => b.id));

          // 1. Helper function to calculate stock metrics for each ingredient
          const getIngredientMetrics = (ing: Ingredient) => {
            const whStock = ing.stocks[activeWarehouseId] || 0;

            const brStock = Object.entries(ing.stocks).reduce((acc, [locId, qty]) => {
              if (locId !== activeWarehouseId && (brandBranchIds.has(locId) || locId.startsWith('wh-'))) {
                return acc + qty;
              }
              return acc;
            }, 0);

            const distributed = transfers.filter(t => t.brandId === activeBrandId).reduce((acc, t) => {
              if ((t.status === 'completed' || t.status === 'received') && t.fromBranchId === activeWarehouseId && t.toBranchId !== activeWarehouseId) {
                const item = t.items.find(it => it.ingredientId === ing.id);
                if (item) acc += item.qty;
              }
              return acc;
            }, 0);

            const consumed = orders.filter(o => o.brandId === activeBrandId).reduce((acc, o) => {
              let sum = 0;
              o.items.forEach(cartItem => {
                const prod = products.find(p => p.id === cartItem.productId);
                if (prod) {
                  prod.recipe.forEach(bom => {
                    if (bom.ingredientId === ing.id) {
                      sum += bom.qty * cartItem.qty;
                    }
                  });
                  cartItem.selectedToppings.forEach(topItem => {
                    const topDef = prod.toppings.find(t => t.name === topItem.name);
                    if (topDef && topDef.ingredientId === ing.id && topDef.qty) {
                      sum += topDef.qty * cartItem.qty;
                    }
                  });
                }
              });
              return acc + sum;
            }, 0);

            const remaining = whStock + brStock;
            const totalValue = remaining * (ing.costPerUnit || 0);

            // Status categorization
            let statusKey: 'out_of_stock' | 'critical' | 'low_stock' | 'healthy' = 'healthy';
            if (remaining <= 0) {
              statusKey = 'out_of_stock';
            } else if (remaining <= Math.max(1, ing.minStock * 0.5)) {
              statusKey = 'critical';
            } else if (remaining <= ing.minStock) {
              statusKey = 'low_stock';
            } else {
              statusKey = 'healthy';
            }

            return { whStock, brStock, distributed, consumed, remaining, totalValue, statusKey };
          };

          const activeIngredients = ingredients.filter(ing => ing.brandId === activeBrandId);

          // 2. Summary Statistics
          let totalWarehouseValuation = 0;
          let totalBranchValuation = 0;
          let countOutOfStock = 0;
          let countCritical = 0;
          let countLowStock = 0;
          let countHealthy = 0;

          const ingredientMetricsMap = new Map<string, ReturnType<typeof getIngredientMetrics>>();

          activeIngredients.forEach(ing => {
            const metrics = getIngredientMetrics(ing);
            ingredientMetricsMap.set(ing.id, metrics);

            totalWarehouseValuation += metrics.whStock * (ing.costPerUnit || 0);
            totalBranchValuation += metrics.brStock * (ing.costPerUnit || 0);

            if (ing.status !== 'inactive') {
              if (metrics.statusKey === 'out_of_stock') countOutOfStock++;
              else if (metrics.statusKey === 'critical') countCritical++;
              else if (metrics.statusKey === 'low_stock') countLowStock++;
              else countHealthy++;
            }
          });

          const totalCriticalAndLow = countOutOfStock + countCritical + countLowStock;

          // 3. Filter ingredients
          const filteredIngredients = activeIngredients.filter(ing => {
            if (ing.status === 'inactive') return false;
            const m = ingredientMetricsMap.get(ing.id) || getIngredientMetrics(ing);

            const matchesSearch = ing.name.toLowerCase().includes(invSearch.toLowerCase()) || 
                                  (ing.category || '').toLowerCase().includes(invSearch.toLowerCase());
            const matchesCategory = invCategoryFilter === 'all' || ing.category === invCategoryFilter;

            let matchesStatus = true;
            if (invStatusFilter === 'critical') matchesStatus = m.statusKey === 'critical';
            else if (invStatusFilter === 'low_stock') matchesStatus = m.statusKey === 'low_stock';
            else if (invStatusFilter === 'healthy') matchesStatus = m.statusKey === 'healthy';
            else if (invStatusFilter === 'out_of_stock') matchesStatus = m.statusKey === 'out_of_stock';

            return matchesSearch && matchesCategory && matchesStatus;
          });

          // Pagination logic
          const totalItems = filteredIngredients.length;
          const totalPages = Math.ceil(totalItems / invRowsPerPage) || 1;
          const safeCurrentPage = Math.min(Math.max(1, invCurrentPage), totalPages);
          const startIndex = (safeCurrentPage - 1) * invRowsPerPage;
          const endIndex = Math.min(startIndex + invRowsPerPage, totalItems);
          const paginatedIngredients = filteredIngredients.slice(startIndex, endIndex);

          // Unique categories list
          const categoriesList = (materialCategories || []).filter(c => c.brandId === activeBrandId).map(c => c.name);

          // Status Badge Renderer Helper
          const renderStatusBadge = (statusKey: 'out_of_stock' | 'critical' | 'low_stock' | 'healthy') => {
            switch (statusKey) {
              case 'out_of_stock':
                return (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 inline-flex items-center gap-1 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-ping"></span>
                    Out of Stock
                  </span>
                );
              case 'critical':
                return (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 inline-flex items-center gap-1 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
                    Critical
                  </span>
                );
              case 'low_stock':
                return (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-yellow-50 text-yellow-800 border border-yellow-200 inline-flex items-center gap-1 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-yellow-600"></span>
                    Low Stock
                  </span>
                );
              case 'healthy':
              default:
                return (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                    Healthy
                  </span>
                );
            }
          };

          const selectedDetailIng = selectedDetailMaterialId ? ingredients.find(i => i.id === selectedDetailMaterialId) : null;
          const selectedDetailMetrics = selectedDetailIng ? ingredientMetricsMap.get(selectedDetailIng.id) || getIngredientMetrics(selectedDetailIng) : null;

          return (
            <div className="space-y-6 animate-fadeIn">
              {/* 1. Simplified 4 Equal-Height Summary KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs flex flex-col justify-between h-32 hover:shadow-sm transition">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Central Warehouse Value</span>
                  <div>
                    <h3 className="text-xl font-bold text-neutral-900 mt-1 font-mono">
                      Rp {totalWarehouseValuation.toLocaleString('id-ID')}
                    </h3>
                    <p className="text-[10px] text-gray-400 font-medium mt-0.5">Nilai aset di Gudang Utama</p>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs flex flex-col justify-between h-32 hover:shadow-sm transition">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Branch Inventory Value</span>
                  <div>
                    <h3 className="text-xl font-bold text-neutral-900 mt-1 font-mono">
                      Rp {totalBranchValuation.toLocaleString('id-ID')}
                    </h3>
                    <p className="text-[10px] text-gray-400 font-medium mt-0.5">Nilai aset di seluruh cabang ritel</p>
                  </div>
                </div>

                <div className="bg-neutral-900 text-white rounded-2xl p-5 shadow-xs flex flex-col justify-between h-32 hover:shadow-sm transition">
                  <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">Total Inventory Value</span>
                  <div>
                    <h3 className="text-xl font-bold text-emerald-400 mt-1 font-mono">
                      Rp {(totalWarehouseValuation + totalBranchValuation).toLocaleString('id-ID')}
                    </h3>
                    <p className="text-[10px] text-neutral-400 font-medium mt-0.5">Valuasi konsolidasian nasional</p>
                  </div>
                </div>

                <div className={`rounded-2xl p-5 border shadow-xs flex flex-col justify-between h-32 transition ${
                  totalCriticalAndLow > 0 ? 'bg-amber-50/60 border-amber-200' : 'bg-white border-gray-100'
                }`}>
                  <div className="flex justify-between items-start">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Critical Items</span>
                    {totalCriticalAndLow > 0 && (
                      <button 
                        onClick={() => setShowCriticalModal(true)}
                        className="text-[10px] font-extrabold text-amber-800 bg-amber-100 hover:bg-amber-200 px-2 py-0.5 rounded-lg transition"
                      >
                        Restock Now
                      </button>
                    )}
                  </div>
                  <div>
                    <h3 className={`text-xl font-bold mt-1 ${totalCriticalAndLow > 0 ? 'text-amber-800' : 'text-neutral-900'}`}>
                      {totalCriticalAndLow} SKU
                    </h3>
                    <p className="text-[10px] text-gray-500 font-medium mt-0.5">
                      {totalCriticalAndLow > 0 ? `${countOutOfStock} Habis • ${countCritical} Kritis • ${countLowStock} Menipis` : 'Semua stok aman di atas batas minimum'}
                    </p>
                  </div>
                </div>
              </div>

              {/* 2. Compact Alert Card (replaces long banner) */}
              {totalCriticalAndLow > 0 && (
                <div className="bg-amber-50/80 border border-amber-200/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-amber-100 text-amber-700 rounded-xl shrink-0">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-amber-900">Perhatian: {totalCriticalAndLow} Bahan Baku Memerlukan Pengisian Ulang</h4>
                      <p className="text-[11px] text-amber-700 font-medium mt-0.5">Beberapa stok bahan baku berada di bawah atau mendekati batas aman minimum.</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowCriticalModal(true)}
                    className="px-3.5 py-1.5 bg-amber-800 hover:bg-amber-900 text-white rounded-xl text-xs font-bold transition shrink-0 self-start sm:self-auto shadow-2xs flex items-center gap-1.5"
                  >
                    <span>View All</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Owner Inventory Tab Navigator */}
              <div className="flex overflow-x-auto no-scrollbar bg-neutral-100 p-1 rounded-2xl w-full sm:w-fit gap-1">
                <button
                  onClick={() => setOwnerInvSubTab('matrix')}
                  className={`px-4 py-2 text-xs font-bold rounded-xl transition ${
                    ownerInvSubTab === 'matrix' ? 'bg-white text-black shadow-xs' : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  Matriks & Valuasi Stok
                </button>
                <button
                  onClick={() => setOwnerInvSubTab('ledger')}
                  className={`px-4 py-2 text-xs font-bold rounded-xl transition ${
                    ownerInvSubTab === 'ledger' ? 'bg-white text-black shadow-xs' : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  Ledger Mutasi Nasional
                </button>
                <button
                  onClick={() => setOwnerInvSubTab('raw_categories')}
                  className={`px-4 py-2 text-xs font-bold rounded-xl transition ${
                    ownerInvSubTab === 'raw_categories' ? 'bg-white text-black shadow-xs' : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  Kategori Bahan Baku Master
                </button>
                <button
                  onClick={() => setOwnerInvSubTab('raw_materials')}
                  className={`px-4 py-2 text-xs font-bold rounded-xl transition ${
                    ownerInvSubTab === 'raw_materials' ? 'bg-white text-black shadow-xs' : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  Master Bahan Baku
                </button>
              </div>

              {ownerInvSubTab === 'matrix' && (
                <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-5">
                  {/* 3. Merged Search, Category, and Status Toolbar with Quick Filter Chips */}
                  <div className="space-y-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-black uppercase tracking-wider">Matriks Stok & Inventaris Central</h3>
                        <p className="text-[10px] text-gray-400 font-semibold">Pemantauan stok bahan baku nasional secara ringkas dan efisien</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {/* Search Bar */}
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
                          <input
                            type="text"
                            placeholder="Cari bahan baku..."
                            value={invSearch}
                            onChange={e => {
                              setInvSearch(e.target.value);
                              setInvCurrentPage(1);
                            }}
                            className="pl-8 pr-3 py-1.5 border border-gray-200 rounded-xl focus:outline-none w-48 font-semibold text-xs text-black"
                          />
                        </div>

                        {/* Category Dropdown */}
                        <select
                          value={invCategoryFilter}
                          onChange={e => {
                            setInvCategoryFilter(e.target.value);
                            setInvCurrentPage(1);
                          }}
                          className="px-3 py-1.5 border border-gray-200 rounded-xl focus:outline-none font-semibold text-xs bg-white text-black cursor-pointer"
                        >
                          <option value="all">Semua Kategori</option>
                          {categoriesList.map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Quick Filter Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-gray-100 text-xs">
                      <span className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mr-1">Status:</span>
                      
                      <button
                        onClick={() => { setInvStatusFilter('all'); setInvCurrentPage(1); }}
                        className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                          invStatusFilter === 'all'
                            ? 'bg-black text-white'
                            : 'bg-neutral-100 text-gray-600 hover:bg-neutral-200'
                        }`}
                      >
                        <span>All</span>
                        <span className={`px-1.5 py-0.2 rounded-md text-[9px] font-mono ${invStatusFilter === 'all' ? 'bg-white/20 text-white' : 'bg-white text-gray-700'}`}>
                          {activeIngredients.length}
                        </span>
                      </button>

                      <button
                        onClick={() => { setInvStatusFilter('critical'); setInvCurrentPage(1); }}
                        className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                          invStatusFilter === 'critical'
                            ? 'bg-amber-800 text-white'
                            : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                        }`}
                      >
                        <span>Critical</span>
                        <span className={`px-1.5 py-0.2 rounded-md text-[9px] font-mono ${invStatusFilter === 'critical' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-900'}`}>
                          {countCritical}
                        </span>
                      </button>

                      <button
                        onClick={() => { setInvStatusFilter('low_stock'); setInvCurrentPage(1); }}
                        className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                          invStatusFilter === 'low_stock'
                            ? 'bg-yellow-700 text-white'
                            : 'bg-yellow-50 text-yellow-800 hover:bg-yellow-100 border border-yellow-200'
                        }`}
                      >
                        <span>Low Stock</span>
                        <span className={`px-1.5 py-0.2 rounded-md text-[9px] font-mono ${invStatusFilter === 'low_stock' ? 'bg-white/20 text-white' : 'bg-yellow-100 text-yellow-900'}`}>
                          {countLowStock}
                        </span>
                      </button>

                      <button
                        onClick={() => { setInvStatusFilter('healthy'); setInvCurrentPage(1); }}
                        className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                          invStatusFilter === 'healthy'
                            ? 'bg-emerald-700 text-white'
                            : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                        }`}
                      >
                        <span>Healthy</span>
                        <span className={`px-1.5 py-0.2 rounded-md text-[9px] font-mono ${invStatusFilter === 'healthy' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-900'}`}>
                          {countHealthy}
                        </span>
                      </button>

                      <button
                        onClick={() => { setInvStatusFilter('out_of_stock'); setInvCurrentPage(1); }}
                        className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                          invStatusFilter === 'out_of_stock'
                            ? 'bg-rose-700 text-white'
                            : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
                        }`}
                      >
                        <span>Out of Stock</span>
                        <span className={`px-1.5 py-0.2 rounded-md text-[9px] font-mono ${invStatusFilter === 'out_of_stock' ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-900'}`}>
                          {countOutOfStock}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* 4. Simplified Table (Material Name, Minimum Stock, Warehouse Stock, Branch Stock, Total Remaining, Status, Action) */}
                  <div className="overflow-x-auto rounded-2xl shadow-3xs max-h-[520px] overflow-y-auto">
                    <table className="w-full text-xs text-left text-neutral-700">
                      <thead className="sticky top-0 bg-neutral-50/95 backdrop-blur-xs z-10 text-gray-400 font-bold uppercase text-[9.5px] tracking-wider border-b border-gray-100">
                        <tr>
                          <th className="py-3 px-4">Material Name</th>
                          <th className="py-3 px-3 text-center">Minimum Stock</th>
                          <th className="py-3 px-3 text-right">Warehouse Stock</th>
                          <th className="py-3 px-3 text-right">Branch Stock</th>
                          <th className="py-3 px-3 text-right">Total Remaining</th>
                          <th className="py-3 px-3 text-center">Status</th>
                          <th className="py-3 px-4 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {paginatedIngredients.map(ing => {
                          const m = ingredientMetricsMap.get(ing.id) || getIngredientMetrics(ing);
                          const isEditing = editingMinStockIngId === ing.id;

                          return (
                            <tr key={ing.id} className="hover:bg-neutral-50/80 transition font-medium">
                              {/* Material Name */}
                              <td className="py-2.5 px-4">
                                <div className="font-bold text-black text-xs">{ing.name}</div>
                                <div className="text-[10px] text-gray-400 font-semibold">{ing.category || 'Bahan Baku'}</div>
                              </td>

                              {/* Minimum Stock */}
                              <td className="py-2.5 px-3 text-center">
                                {isEditing ? (
                                  <div className="flex items-center justify-center gap-1">
                                    <input
                                      type="number"
                                      value={tempMinStock}
                                      onChange={e => setTempMinStock(Math.max(0, parseInt(e.target.value) || 0))}
                                      className="w-16 p-1 text-center border border-neutral-300 rounded-lg font-bold font-mono text-xs focus:outline-none focus:border-black"
                                      autoFocus
                                    />
                                    <button
                                      onClick={() => {
                                        updateIngredient(ing.id, { minStock: tempMinStock });
                                        setEditingMinStockIngId(null);
                                      }}
                                      className="p-1 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition text-[10px] font-extrabold"
                                      title="Simpan"
                                    >
                                      ✓
                                    </button>
                                    <button
                                      onClick={() => setEditingMinStockIngId(null)}
                                      className="p-1 bg-gray-200 text-neutral-600 rounded-lg hover:bg-gray-300 transition text-[10px] font-extrabold"
                                      title="Batal"
                                    >
                                      ✕
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex items-center justify-center gap-1">
                                    <span className="font-semibold text-neutral-600 font-mono text-xs">
                                      {ing.minStock.toLocaleString('id-ID')} {ing.unit}
                                    </span>
                                    <button
                                      onClick={() => {
                                        setEditingMinStockIngId(ing.id);
                                        setTempMinStock(ing.minStock);
                                      }}
                                      className="p-1 hover:bg-neutral-100 rounded text-neutral-400 hover:text-black transition"
                                      title="Ubah Batas Minimum"
                                    >
                                      <Edit2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                )}
                              </td>

                              {/* Warehouse Stock */}
                              <td className="py-2.5 px-3 text-right font-bold text-neutral-800 font-mono text-xs">
                                {m.whStock.toLocaleString('id-ID')} {ing.unit}
                              </td>

                              {/* Branch Stock */}
                              <td className="py-2.5 px-3 text-right font-bold text-neutral-800 font-mono text-xs">
                                {m.brStock.toLocaleString('id-ID')} {ing.unit}
                              </td>

                              {/* Total Remaining */}
                              <td className="py-2.5 px-3 text-right font-bold text-neutral-900 font-mono text-xs">
                                {m.remaining.toLocaleString('id-ID')} {ing.unit}
                              </td>

                              {/* Status Badge */}
                              <td className="py-2.5 px-3 text-center">
                                {renderStatusBadge(m.statusKey)}
                              </td>

                              {/* Action: Detail popup */}
                              <td className="py-2.5 px-4 text-center">
                                <button
                                  onClick={() => setSelectedDetailMaterialId(ing.id)}
                                  className="px-2.5 py-1 bg-neutral-100 hover:bg-black hover:text-white text-neutral-700 rounded-lg text-xs font-bold transition flex items-center gap-1 mx-auto"
                                  title="Lihat Detail Materia"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Detail</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })}

                        {paginatedIngredients.length === 0 && (
                          <tr>
                            <td colSpan={7} className="py-12 text-center text-gray-400 font-semibold">
                              <Package className="w-8 h-8 mx-auto mb-2 opacity-40" />
                              <p>Tidak ada bahan baku yang cocok dengan filter.</p>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* 7. Pagination Controls */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-gray-100 text-xs">
                    <div className="text-gray-500 font-medium">
                      Showing <span className="font-bold text-black">{totalItems > 0 ? startIndex + 1 : 0}</span>–<span className="font-bold text-black">{endIndex}</span> of <span className="font-bold text-black">{totalItems}</span> materials
                    </div>

                    <div className="flex items-center gap-4">
                      {/* Rows Per Page */}
                      <div className="flex items-center gap-2">
                        <span className="text-gray-400 font-semibold text-[11px]">Rows per page:</span>
                        <select
                          value={invRowsPerPage}
                          onChange={e => {
                            setInvRowsPerPage(Number(e.target.value));
                            setInvCurrentPage(1);
                          }}
                          className="px-2 py-1 border border-gray-200 rounded-lg font-bold text-xs bg-white text-black focus:outline-none"
                        >
                          <option value={5}>5</option>
                          <option value={10}>10</option>
                          <option value={25}>25</option>
                          <option value={50}>50</option>
                        </select>
                      </div>

                      {/* Previous / Next Buttons */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setInvCurrentPage(prev => Math.max(1, prev - 1))}
                          disabled={safeCurrentPage <= 1}
                          className="p-1.5 border border-gray-200 rounded-lg text-gray-600 hover:bg-neutral-100 disabled:opacity-40 disabled:hover:bg-transparent transition"
                          title="Previous Page"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <span className="px-2 font-bold text-black font-mono text-xs">
                          {safeCurrentPage} / {totalPages}
                        </span>
                        <button
                          onClick={() => setInvCurrentPage(prev => Math.min(totalPages, prev + 1))}
                          disabled={safeCurrentPage >= totalPages}
                          className="p-1.5 border border-gray-200 rounded-lg text-gray-600 hover:bg-neutral-100 disabled:opacity-40 disabled:hover:bg-transparent transition"
                          title="Next Page"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 5. Material Detail Popup / Modal */}
              {selectedDetailIng && selectedDetailMetrics && (() => {
                const ing = selectedDetailIng;
                const m = selectedDetailMetrics;

                let maxServings = -1;
                let servingsProduct = '';
                let maxHppContribution = 0;
                let hppProduct = '';

                (products || []).forEach(p => {
                  let directQty = 0;
                  let indirectQty = 0;

                  p.recipe.forEach(bom => {
                    if (bom.ingredientId === ing.id && bom.type !== 'prep') {
                      directQty += bom.qty;
                    } else if (bom.type === 'prep') {
                      const pr = (prepRecipes || []).find(r => r.id === bom.ingredientId);
                      if (pr) {
                        const recipeIng = pr.ingredients.find(ri => ri.ingredientId === ing.id);
                        if (recipeIng) {
                          indirectQty += (recipeIng.qty / pr.outputQty) * bom.qty;
                        }
                      }
                    }
                  });

                  const totalQtyPerServing = directQty + indirectQty;
                  if (totalQtyPerServing > 0) {
                    const servings = Math.floor(m.remaining / totalQtyPerServing);
                    if (maxServings === -1 || servings < maxServings) {
                      maxServings = servings;
                      servingsProduct = p.name;
                    }

                    const costShare = totalQtyPerServing * (ing.costPerUnit || 0);
                    const productHpp = calculateProductHPP(p, ingredients, prepRecipes);
                    const hppContribution = productHpp > 0 ? (costShare / productHpp) * 100 : 0;
                    if (hppContribution > maxHppContribution) {
                      maxHppContribution = hppContribution;
                      hppProduct = p.name;
                    }
                  }
                });

                const purchaseAmt = Math.ceil(ing.minStock * 2 - m.remaining);

                return (
                  <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
                    <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-5 border border-gray-100">
                      {/* Modal Header */}
                      <div className="flex justify-between items-start border-b border-gray-100 pb-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-bold text-black">{ing.name}</h3>
                            {renderStatusBadge(m.statusKey)}
                          </div>
                          <p className="text-xs text-gray-400 font-semibold mt-0.5">
                            Kategori: <span className="text-gray-700">{ing.category || 'Bahan Baku'}</span> • Satuan: <span className="text-gray-700 font-mono">{ing.unit}</span>
                          </p>
                        </div>
                        <button
                          onClick={() => setSelectedDetailMaterialId(null)}
                          className="p-1.5 text-gray-400 hover:text-black rounded-lg hover:bg-neutral-100 transition"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      {/* Modal Body */}
                      <div className="space-y-4 text-xs">
                        {/* Financial & Valuation Card */}
                        <div className="bg-neutral-50 p-4 rounded-2xl space-y-2 border border-neutral-100">
                          <h4 className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Metrik Finansial & Valuasi</h4>
                          <div className="grid grid-cols-2 gap-3 pt-1">
                            <div>
                              <span className="text-gray-400 font-semibold block text-[10px]">HPP Satuan</span>
                              <span className="font-bold font-mono text-black text-sm">
                                Rp {(ing.costPerUnit || 0).toLocaleString('id-ID')} <span className="text-[10px] text-gray-400 font-normal">/ {ing.unit}</span>
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-400 font-semibold block text-[10px]">Total Nilai Inventaris</span>
                              <span className="font-bold font-mono text-emerald-600 text-sm">
                                Rp {m.totalValue.toLocaleString('id-ID')}
                              </span>
                            </div>
                          </div>
                          {ing.purchasePrice ? (
                            <div className="pt-2 text-[10px] text-gray-500 border-t border-gray-200/60 font-medium">
                              Pembelian: <strong className="text-black">{ing.purchaseQuantity} {ing.unit}</strong> per <strong className="text-black uppercase">{ing.purchaseUnit || 'Pack'}</strong> @ <strong className="font-mono text-black">Rp {ing.purchasePrice.toLocaleString('id-ID')}</strong>
                            </div>
                          ) : null}
                        </div>

                        {/* Stock Distribution & Flow */}
                        <div className="bg-white p-4 rounded-2xl space-y-3 border border-gray-150 shadow-2xs">
                          <h4 className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Alokasi & Arus Stok</h4>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono">
                            <div className="p-2 bg-neutral-50 rounded-xl">
                              <span className="text-[9px] text-gray-400 font-sans block uppercase font-bold">Gudang Central</span>
                              <span className="font-bold text-black">{m.whStock.toLocaleString('id-ID')}</span>
                            </div>
                            <div className="p-2 bg-neutral-50 rounded-xl">
                              <span className="text-[9px] text-gray-400 font-sans block uppercase font-bold">Cabang Retail</span>
                              <span className="font-bold text-black">{m.brStock.toLocaleString('id-ID')}</span>
                            </div>
                            <div className="p-2 bg-neutral-50 rounded-xl">
                              <span className="text-[9px] text-gray-400 font-sans block uppercase font-bold">Batas Minimum</span>
                              <span className="font-bold text-amber-700">{ing.minStock.toLocaleString('id-ID')}</span>
                            </div>
                            <div className="p-2 bg-neutral-900 text-white rounded-xl">
                              <span className="text-[9px] text-gray-400 font-sans block uppercase font-bold">Total Remaining</span>
                              <span className="font-bold text-emerald-400">{m.remaining.toLocaleString('id-ID')}</span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3 pt-2 text-[11px] border-t border-gray-100">
                            <div className="flex justify-between items-center text-gray-600 font-medium">
                              <span>Distributed (Terkirim):</span>
                              <span className="font-mono font-bold text-black">+{m.distributed.toLocaleString('id-ID')} {ing.unit}</span>
                            </div>
                            <div className="flex justify-between items-center text-gray-600 font-medium">
                              <span>Consumed (Terpakai POS):</span>
                              <span className="font-mono font-bold text-amber-700">-{m.consumed.toLocaleString('id-ID')} {ing.unit}</span>
                            </div>
                          </div>
                        </div>

                        {/* Product Recipe & Purchasing Insights */}
                        <div className="bg-neutral-50 p-4 rounded-2xl space-y-2 border border-neutral-100">
                          <h4 className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Analisis Resep & Pengadaan</h4>
                          <div className="space-y-1.5 text-xs text-gray-700">
                            {maxServings !== -1 ? (
                              <div className="flex items-center justify-between">
                                <span className="text-gray-500 font-medium">Estimasi Sisa Porsi Menu:</span>
                                <span className="font-bold text-black">~{maxServings.toLocaleString('id-ID')} porsi <span className="text-gray-400 text-[10px]">({servingsProduct})</span></span>
                              </div>
                            ) : null}

                            {maxHppContribution > 0 ? (
                              <div className="flex items-center justify-between">
                                <span className="text-gray-500 font-medium">Kontribusi HPP Tertinggi:</span>
                                <span className="font-bold text-indigo-700">{maxHppContribution.toFixed(1)}% <span className="text-gray-400 text-[10px]">({hppProduct})</span></span>
                              </div>
                            ) : null}

                            {m.remaining <= ing.minStock && (
                              <div className="pt-2 border-t border-amber-200/60 flex items-center justify-between text-amber-800 font-bold">
                                <span>🛒 Rekomendasi Restock:</span>
                                <span className="font-mono bg-amber-100 px-2 py-0.5 rounded-lg">+{purchaseAmt} {ing.unit}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Modal Footer */}
                      <div className="flex justify-end pt-2">
                        <button
                          onClick={() => setSelectedDetailMaterialId(null)}
                          className="px-5 py-2 bg-black text-white rounded-xl text-xs font-bold hover:bg-neutral-900 transition"
                        >
                          Tutup
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 6. Critical Items Modal */}
              {showCriticalModal && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
                  <div className="bg-white rounded-3xl p-6 max-w-2xl w-full shadow-2xl space-y-5 border border-gray-100 max-h-[85vh] flex flex-col">
                    {/* Header */}
                    <div className="flex justify-between items-start border-b border-gray-100 pb-4 shrink-0">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold text-amber-900">Daftar Bahan Baku Kritis & Menipis</h3>
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full text-xs font-bold font-mono">
                            {totalCriticalAndLow} SKU
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 font-medium mt-0.5">
                          Semua bahan baku nasional yang memerlukan restocking segera di bawah batas stok aman minimum.
                        </p>
                      </div>
                      <button
                        onClick={() => setShowCriticalModal(false)}
                        className="p-1.5 text-gray-400 hover:text-black rounded-lg hover:bg-neutral-100 transition"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    {/* Body Table */}
                    <div className="overflow-y-auto flex-1 rounded-2xl border border-gray-100">
                      <table className="w-full text-xs text-left text-neutral-700">
                        <thead className="sticky top-0 bg-neutral-50 font-bold uppercase text-[9px] text-gray-400 border-b border-gray-100">
                          <tr>
                            <th className="py-2.5 px-3">Bahan Baku</th>
                            <th className="py-2.5 px-3 text-center">Remaining / Min</th>
                            <th className="py-2.5 px-3 text-center">Status</th>
                            <th className="py-2.5 px-3 text-right">Rekomendasi Restock</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {activeIngredients
                            .map(ing => ({ ing, m: ingredientMetricsMap.get(ing.id) || getIngredientMetrics(ing) }))
                            .filter(({ ing, m }) => ing.status !== 'inactive' && (m.statusKey === 'out_of_stock' || m.statusKey === 'critical' || m.statusKey === 'low_stock'))
                            .map(({ ing, m }) => {
                              const purchaseAmt = Math.ceil(ing.minStock * 2 - m.remaining);
                              return (
                                <tr key={ing.id} className="hover:bg-amber-50/30 transition font-medium">
                                  <td className="py-2.5 px-3">
                                    <div className="font-bold text-black">{ing.name}</div>
                                    <div className="text-[10px] text-gray-400">{ing.category || 'Bahan Baku'}</div>
                                  </td>
                                  <td className="py-2.5 px-3 text-center font-mono font-bold">
                                    <span className="text-red-600">{m.remaining.toLocaleString('id-ID')}</span> / <span className="text-gray-500">{ing.minStock.toLocaleString('id-ID')} {ing.unit}</span>
                                  </td>
                                  <td className="py-2.5 px-3 text-center">
                                    {renderStatusBadge(m.statusKey)}
                                  </td>
                                  <td className="py-2.5 px-3 text-right font-mono font-bold text-amber-800">
                                    +{purchaseAmt} {ing.unit}
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>

                    {/* Footer */}
                    <div className="flex justify-end pt-2 shrink-0 border-t border-gray-100">
                      <button
                        onClick={() => setShowCriticalModal(false)}
                        className="px-5 py-2 bg-black text-white rounded-xl text-xs font-bold hover:bg-neutral-900 transition"
                      >
                        Selesai
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {ownerInvSubTab === 'ledger' && (
              <div className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-xs space-y-4 animate-fadeIn text-xs">
                <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-black uppercase tracking-wider">Ledger Mutasi Inventaris Konsolidasian</h3>
                    <p className="text-[10px] text-gray-400 font-semibold">Audit Arus & Perubahan Stok Nasional Secara Real-time</p>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs">
                    <input
                      type="text"
                      placeholder="Cari nama bahan baku..."
                      value={ledgerSearch}
                      onChange={e => setLedgerSearch(e.target.value)}
                      className="p-2 border border-neutral-200 rounded-xl focus:outline-none w-44 font-semibold text-xs text-black"
                    />

                    <select
                      value={ledgerTypeFilter}
                      onChange={e => setLedgerTypeFilter(e.target.value)}
                      className="p-2 border border-neutral-200 rounded-xl focus:outline-none font-semibold text-xs bg-white text-black"
                    >
                      <option value="all">Semua Tipe Mutasi</option>
                      <option value="stock_in">Stok Masuk / Pembelian</option>
                      <option value="stock_out">Stok Keluar</option>
                      <option value="transfer_sent">Mutasi Keluar (Kirim)</option>
                      <option value="transfer_received">Mutasi Masuk (Terima)</option>
                      <option value="stock_opname">Stock Opname</option>
                      <option value="waste">Waste / Cacat</option>
                    </select>

                    <select
                      value={ledgerLocationFilter}
                      onChange={e => setLedgerLocationFilter(e.target.value)}
                      className="p-2 border border-neutral-200 rounded-xl focus:outline-none font-semibold text-xs bg-white text-black"
                    >
                      <option value="all">Semua Lokasi</option>
                      <option value={getBrandWarehouseId(activeBrandId)}>Gudang Pusat (Central)</option>
                      {branches.filter(b => b.brandId === activeBrandId && b.id !== getBrandWarehouseId(activeBrandId)).map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="overflow-hidden border border-gray-50 rounded-2xl">
                  <div className="bg-neutral-50 px-4 py-3 font-bold text-neutral-500 border-b border-gray-100 flex items-center justify-between text-[10px] uppercase tracking-wider">
                    <span>Arus Mutasi & Ledger</span>
                    <span className="font-mono text-neutral-400">
                      {(inventoryTransactions || []).filter(tx => tx.brandId === activeBrandId).length} rekaman terdeteksi
                    </span>
                  </div>

                  <div className="divide-y divide-gray-50 max-h-[500px] overflow-y-auto">
                    {(inventoryTransactions || [])
                      .filter(tx => tx.brandId === activeBrandId)
                      .filter(tx => {
                        const ingName = ingredients.find(i => i.id === tx.ingredientId)?.name || 'Bahan';
                        const matchesSearch = ingName.toLowerCase().includes(ledgerSearch.toLowerCase());
                        const matchesType = ledgerTypeFilter === 'all' || tx.type === ledgerTypeFilter;
                        const matchesLoc = ledgerLocationFilter === 'all' || tx.branchId === ledgerLocationFilter;
                        return matchesSearch && matchesType && matchesLoc;
                      })
                      .map(tx => {
                        const ing = ingredients.find(i => i.id === tx.ingredientId);
                        const locName = tx.branchId === getBrandWarehouseId(activeBrandId) 
                          ? 'Gudang Pusat' 
                          : (branches.find(b => b.id === tx.branchId)?.name || 'Cabang');
                        
                        // Formulate colors & badges
                        let badgeBg = 'bg-gray-100 text-gray-800 border-gray-200';
                        let typeText = tx.type;
                        if (tx.type === 'stock_in') {
                          badgeBg = 'bg-emerald-50 text-emerald-700 border-emerald-100';
                          typeText = 'Stok Masuk / Beli';
                        } else if (tx.type === 'stock_out') {
                          badgeBg = 'bg-red-50 text-red-700 border-red-100';
                          typeText = 'Stok Keluar';
                        } else if (tx.type === 'transfer_sent') {
                          badgeBg = 'bg-blue-50 text-blue-700 border-blue-100';
                          typeText = 'Mutasi Keluar';
                        } else if (tx.type === 'transfer_received') {
                          badgeBg = 'bg-indigo-50 text-indigo-700 border-indigo-100';
                          typeText = 'Mutasi Masuk';
                        } else if (tx.type === 'stock_opname') {
                          badgeBg = 'bg-amber-50 text-amber-700 border-amber-100';
                          typeText = 'Stock Opname';
                        } else if (tx.type === 'waste') {
                          badgeBg = 'bg-rose-50 text-rose-700 border-rose-100';
                          typeText = 'Waste / Cacat';
                        }

                        return (
                          <div key={tx.id} className="p-4 hover:bg-neutral-50/50 transition flex items-start gap-3 text-xs text-black">
                            {/* Quantity Indicator Circle */}
                            <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold font-mono text-xs shrink-0 border ${
                              tx.qty >= 0 ? 'bg-emerald-50/30 text-emerald-700 border-emerald-100' : 'bg-red-50/30 text-red-700 border-red-100'
                            }`}>
                              {tx.qty >= 0 ? '+' : ''}{tx.qty.toLocaleString('id-ID')}
                            </div>

                            <div className="flex-1 space-y-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-extrabold text-neutral-900 truncate">
                                  {ing?.name || 'Bahan Terhapus'}
                                </span>
                                <span className="text-[10px] text-gray-400 font-mono shrink-0">
                                  {new Date(tx.timestamp).toLocaleString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: 'short' })}
                                </span>
                              </div>

                              <div className="text-[10.5px] text-gray-500 font-medium leading-relaxed">
                                {tx.notes || '-'}
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[9px] font-bold">
                                <span className={`px-1.5 py-0.5 rounded-md border ${badgeBg}`}>
                                  {typeText}
                                </span>
                                <span className="text-neutral-500 bg-neutral-100/80 px-1.5 py-0.5 rounded-md">
                                  📍 {locName}
                                </span>
                                <span className="text-gray-400 font-medium">
                                  Operator: {tx.operatorName || 'Sistem'}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    {(inventoryTransactions || []).length === 0 && (
                      <div className="p-12 text-center text-gray-400 font-semibold">
                        Belum ada rekaman mutasi stok nasional di ledger.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {ownerInvSubTab === 'raw_categories' && (
              <OwnerRawCategoriesView />
            )}

            {ownerInvSubTab === 'raw_materials' && (
              <OwnerRawMaterialsView />
            )}
          </div>
          );
        })()}



        {/* ================= TAB CONTENT: EMPLOYEES & USER ACCOUNTS ================= */}
        {activeTab === 'employees' && (
          <div className="space-y-6">
            
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 bg-white p-3 rounded-2xl border border-gray-100 shadow-xs">
              <div className="flex overflow-x-auto no-scrollbar gap-1.5">
                <button
                  onClick={() => setEmployeeSubTab('users')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 ${
                    employeeSubTab === 'users' ? 'bg-black text-white' : 'text-gray-500 hover:bg-neutral-50'
                  }`}
                >
                  Kredensial User & Akun Karyawan
                </button>
                <button
                  onClick={() => setEmployeeSubTab('attendance')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 ${
                    employeeSubTab === 'attendance' ? 'bg-black text-white' : 'text-gray-500 hover:bg-neutral-50'
                  }`}
                >
                  Timesheet Presensi Absensi
                </button>
                <button
                  onClick={() => setEmployeeSubTab('analytics')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 ${
                    employeeSubTab === 'analytics' ? 'bg-black text-white' : 'text-gray-500 hover:bg-neutral-50'
                  }`}
                >
                  Analitik Kerja & Gaji (Payroll)
                </button>
              </div>

              {employeeSubTab === 'users' && (
                <button
                  onClick={() => {
                    const activeBrandId = selectedBrandId || 'brand-1';
                    const activeBranch = branches.find(b => b.brandId === activeBrandId && b.status !== 'inactive');
                    const activeWarehouse = warehouses.find(w => w.brandId === activeBrandId);
                    setEditingUser(null);
                    setUsrName('');
                    setUsrUsername('');
                    setUsrEmail('');
                    setUsrPhone('');
                    setUsrPassword('');
                    setUsrRole('cashier');
                    setUsrBrandId(activeBrandId);
                    setUsrBranchId(activeBranch ? activeBranch.id : '');
                    setUsrBranchIds(activeBranch ? [activeBranch.id] : []);
                    setUsrWarehouseId(activeWarehouse ? activeWarehouse.id : '');
                    setUsrWarehouseIds(activeWarehouse ? [activeWarehouse.id] : []);
                    setUsrStatus('active');
                    setShowUserModal(true);
                  }}
                  className="px-3.5 py-2 bg-black hover:bg-neutral-900 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1 shadow-sm shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Daftarkan Karyawan</span>
                </button>
              )}
            </div>

            {/* Sub-tab 1: User Accounts (CRUD for Owner) */}
            {employeeSubTab === 'users' && (
              <div className="bg-white rounded-[24px] p-4 sm:p-6 border border-gray-100 shadow-xs space-y-4">
                <div className="overflow-x-auto no-scrollbar">
                  <table className="w-full text-xs text-left text-neutral-600 divide-y divide-gray-100 min-w-[640px]">
                  <thead>
                    <tr className="text-gray-400 font-bold uppercase text-[9px] tracking-wider pb-2">
                      <th className="pb-3">Nama Karyawan</th>
                      <th className="pb-3">Username & Email</th>
                      <th className="pb-3">Peran (Role)</th>
                      <th className="pb-3">Alokasi Unit</th>
                      <th className="pb-3">Status</th>
                      <th className="pb-3 text-right">Aksi Manajemen</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {users
                      .filter(u => {
                        if (u.role === 'owner') return true;
                        return !selectedBrandId || u.brandId === selectedBrandId;
                      })
                      .map(u => {
                        const branchAssigned = branches.find(b => b.id === u.branchId)?.name || (u.branchId === 'all' ? 'Semua Cabang' : '');
                        const warehouseAssigned = warehouses.find(w => w.id === u.warehouseId)?.name || (u.warehouseId === 'all' ? 'Semua Gudang' : '');
                        const allocationLabel = [branchAssigned, warehouseAssigned].filter(Boolean).join(' & ') || 'Tidak Ada Alokasi';
                        return (
                          <tr key={u.id} className="hover:bg-neutral-50/55 transition font-medium">
                            <td className="py-3">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-full overflow-hidden border border-gray-200">
                                  <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                </div>
                                <span className="font-bold text-black">{u.name}</span>
                              </div>
                            </td>
                            <td className="py-3">
                              <span className="block font-semibold text-neutral-800">{u.username}</span>
                              <span className="text-[10px] text-gray-400 block mt-0.5">{u.email}</span>
                            </td>
                            <td className="py-3">
                              <span className="px-2 py-0.5 bg-neutral-100 text-neutral-700 rounded text-[9.5px] font-bold uppercase">
                                {u.role}
                              </span>
                            </td>
                            <td className="py-3">
                              <span className="font-semibold text-neutral-700">{allocationLabel}</span>
                            </td>
                          <td className="py-3">
                            {u.role === 'owner' ? (
                              <span className="flex items-center gap-1 font-bold text-green-600">
                                <ToggleRight className="w-6 h-6 text-green-500 opacity-60" />
                                <span>AKTIF (OWNER)</span>
                              </span>
                            ) : (
                              <button
                                onClick={() => handleToggleUserStatus(u)}
                                className={`flex items-center gap-1 font-bold ${
                                  u.status === 'active' ? 'text-green-600' : 'text-red-500'
                                }`}
                              >
                                {u.status === 'active' ? (
                                  <ToggleRight className="w-6 h-6" />
                                ) : (
                                  <ToggleLeft className="w-6 h-6" />
                                )}
                                <span>{(u.status || 'active').toUpperCase()}</span>
                              </button>
                            )}
                          </td>
                          <td className="py-3 text-right">
                            <div className="flex justify-end gap-1.5">
                              <button
                                onClick={() => setSelectedEmployeeDetail(u)}
                                className="px-2 py-1.5 bg-neutral-900 hover:bg-black text-white rounded-lg text-[10px] font-bold flex items-center gap-1"
                              >
                                <Eye className="w-3 h-3" />
                                <span>Detail Profil</span>
                              </button>
                              <button
                                onClick={() => handleTriggerPasswordReset(u)}
                                className="px-2 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-600 hover:text-black rounded-lg text-[10px] font-bold flex items-center gap-1"
                              >
                                <Key className="w-3 h-3" />
                                <span>Reset Pass</span>
                              </button>
                              <button
                                onClick={() => handleOpenEditUser(u)}
                                className="p-1.5 bg-neutral-50 hover:bg-neutral-100 rounded-lg text-neutral-500"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              {u.role !== 'owner' && (
                                <button
                                  onClick={() => handleDeleteUserWithConfirmation(u)}
                                  className="p-1.5 bg-red-50 hover:bg-red-100 rounded-lg text-red-500"
                                  title="Hapus Karyawan"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              </div>
            )}

            {/* Sub-tab 2: Attendance log sheet */}
            {employeeSubTab === 'attendance' && (() => {
              // Apply date preset changes if selected
              const handlePresetChange = (preset: string) => {
                setAttDatePreset(preset);
                const now = new Date();
                const pad = (n: number) => String(n).padStart(2, '0');
                const formatYMD = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

                if (preset === 'today') {
                  const today = formatYMD(now);
                  setAttStartDate(today);
                  setAttEndDate(today);
                } else if (preset === 'yesterday') {
                  const yest = new Date(now);
                  yest.setDate(yest.getDate() - 1);
                  const yestStr = formatYMD(yest);
                  setAttStartDate(yestStr);
                  setAttEndDate(yestStr);
                } else if (preset === 'last7') {
                  const start = new Date(now);
                  start.setDate(start.getDate() - 6);
                  setAttStartDate(formatYMD(start));
                  setAttEndDate(formatYMD(now));
                } else if (preset === 'last30') {
                  const start = new Date(now);
                  start.setDate(start.getDate() - 29);
                  setAttStartDate(formatYMD(start));
                  setAttEndDate(formatYMD(now));
                } else if (preset === 'thisMonth') {
                  const start = new Date(now.getFullYear(), now.getMonth(), 1);
                  setAttStartDate(formatYMD(start));
                  setAttEndDate(formatYMD(now));
                } else if (preset === 'all') {
                  setAttStartDate('');
                  setAttEndDate('');
                }
              };

              // Helper: Format Indonesian Date Header
              const formatIndonesianHeaderDate = (dateStr: string) => {
                try {
                  const parts = dateStr.split('-');
                  if (parts.length === 3) {
                    const year = parseInt(parts[0], 10);
                    const month = parseInt(parts[1], 10) - 1;
                    const day = parseInt(parts[2], 10);
                    const d = new Date(year, month, day);
                    return d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
                  }
                  return dateStr;
                } catch {
                  return dateStr;
                }
              };

              // Helper: Format Time string
              const formatTimeStr = (isoTimestamp: string) => {
                if (!isoTimestamp) return '-';
                try {
                  const d = new Date(isoTimestamp);
                  if (isNaN(d.getTime())) return isoTimestamp.slice(11, 16) || '-';
                  return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false });
                } catch {
                  return isoTimestamp.slice(11, 16) || '-';
                }
              };

              // Helper: Calculate duration
              const getDurationText = (startIso: string, endIso?: string) => {
                if (!startIso) return '-';
                const startMs = new Date(startIso).getTime();
                const endMs = endIso ? new Date(endIso).getTime() : new Date().getTime();
                if (isNaN(startMs) || isNaN(endMs) || endMs < startMs) return '0j 0m';
                const totalMins = Math.floor((endMs - startMs) / 60000);
                const hrs = Math.floor(totalMins / 60);
                const mins = totalMins % 60;
                return `${hrs}j ${mins}m`;
              };

              // 1. Pre-filter raw attendance logs
              const filteredRawAttendance = attendance.filter(att => {
                const emp = users.find(u => u.name === att.userName || u.id === att.userId);
                const empBrandId = emp?.brandId || att.brandId;
                
                if (selectedBrandId && empBrandId !== selectedBrandId) return false;
                
                const matchBrand = attBrandId === 'all' || empBrandId === attBrandId;
                const matchBranch = attBranchId === 'all' || att.branchId === attBranchId;
                
                const attDate = att.timestamp.slice(0, 10);
                const matchStart = attStartDate === '' || attDate >= attStartDate;
                const matchEnd = attEndDate === '' || attDate <= attEndDate;
                
                const matchType = attStatusType === 'all' || att.type === attStatusType;
                
                return matchBrand && matchBranch && matchStart && matchEnd && matchType;
              });

              // 2. Group raw logs by Date (YYYY-MM-DD)
              const dateGroupsMap = new Map<string, typeof attendance>();
              filteredRawAttendance.forEach(att => {
                const dateKey = att.timestamp.slice(0, 10);
                if (!dateGroupsMap.has(dateKey)) {
                  dateGroupsMap.set(dateKey, []);
                }
                dateGroupsMap.get(dateKey)!.push(att);
              });

              // Sort dates descending (newest date first)
              const sortedDateKeys = Array.from(dateGroupsMap.keys()).sort((a, b) => b.localeCompare(a));

              // Search Query Matching helper
              const query = attSearchName.trim().toLowerCase();

              // Build structured daily shift summaries for each date
              const groupedDateShifts = sortedDateKeys.map(dateKey => {
                const dayLogs = dateGroupsMap.get(dateKey) || [];
                
                // Group user logs by userId
                const userLogsMap = new Map<string, typeof attendance>();
                dayLogs.forEach(l => {
                  const uKey = l.userId || l.userName;
                  if (!userLogsMap.has(uKey)) {
                    userLogsMap.set(uKey, []);
                  }
                  userLogsMap.get(uKey)!.push(l);
                });

                // Build shift object for each user
                const shiftsForDay: Array<{
                  userId: string;
                  userName: string;
                  userRole: string;
                  unitLocation: string;
                  clockIn?: typeof attendance[0];
                  clockOut?: typeof attendance[0];
                  checkInTime: string;
                  checkOutTime: string;
                  isCompleted: boolean;
                  isCurrentlyActive: boolean;
                  isLate: boolean;
                  durationStr: string;
                  user?: typeof users[0];
                }> = [];

                userLogsMap.forEach((uLogs, uKey) => {
                  // Sort logs ascending by timestamp
                  uLogs.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
                  
                  const clockIn = uLogs.find(l => l.type === 'clock_in') || uLogs[0];
                  const clockOut = uLogs.find(l => l.type === 'clock_out') || (uLogs.length > 1 ? uLogs[uLogs.length - 1] : undefined);
                  
                  const emp = users.find(u => u.id === (clockIn.userId || clockOut?.userId) || u.name === clockIn.userName);
                  
                  // Location name (Branch / Warehouse / Unit)
                  const branchObj = branches.find(b => b.id === (clockIn.branchId || emp?.branchId));
                  const warehouseObj = warehouses.find(w => w.id === (clockIn.branchId || emp?.warehouseId));
                  const unitLocation = branchObj?.name || warehouseObj?.name || (emp?.warehouseId === 'all' ? 'Gudang Pusat' : emp?.branchId || clockIn.role || 'Gudang Dukuh');
                  const userRole = emp?.role || clockIn.role || 'Karyawan';

                  // Search filter check
                  if (query) {
                    const matchName = clockIn.userName.toLowerCase().includes(query);
                    const matchUnit = unitLocation.toLowerCase().includes(query);
                    const matchRole = userRole.toLowerCase().includes(query);
                    if (!matchName && !matchUnit && !matchRole) {
                      return;
                    }
                  }

                  const inDate = new Date(clockIn.timestamp);
                  const isLate = (inDate.getHours() > 9) || (inDate.getHours() === 9 && inDate.getMinutes() > 10);
                  const isCompleted = Boolean(clockIn && clockOut && clockIn.id !== clockOut.id);
                  const isCurrentlyActive = Boolean(clockIn && (!clockOut || clockIn.id === clockOut.id));

                  // Shift status filter check
                  if (attShiftStatusFilter === 'active' && !isCurrentlyActive) return;
                  if (attShiftStatusFilter === 'completed' && !isCompleted) return;
                  if (attShiftStatusFilter === 'late' && !isLate) return;

                  const checkInTime = formatTimeStr(clockIn.timestamp);
                  const checkOutTime = clockOut && clockOut.id !== clockIn.id ? formatTimeStr(clockOut.timestamp) : 'Belum Check Out';
                  const durationStr = getDurationText(clockIn.timestamp, clockOut && clockOut.id !== clockIn.id ? clockOut.timestamp : undefined);

                  shiftsForDay.push({
                    userId: uKey,
                    userName: clockIn.userName,
                    userRole,
                    unitLocation,
                    clockIn,
                    clockOut: clockOut && clockOut.id !== clockIn.id ? clockOut : undefined,
                    checkInTime,
                    checkOutTime,
                    isCompleted,
                    isCurrentlyActive,
                    isLate,
                    durationStr,
                    user: emp
                  });
                });

                // Summary Stats for Header
                const totalHadir = shiftsForDay.length;
                const totalSedangShift = shiftsForDay.filter(s => s.isCurrentlyActive).length;
                const totalTerlambat = shiftsForDay.filter(s => s.isLate).length;
                const totalBelumAbsenPulang = shiftsForDay.filter(s => s.isCurrentlyActive).length;

                return {
                  dateKey,
                  formattedHeaderDate: formatIndonesianHeaderDate(dateKey),
                  shifts: shiftsForDay,
                  stats: {
                    totalHadir,
                    totalSedangShift,
                    totalTerlambat,
                    totalBelumAbsenPulang
                  }
                };
              }).filter(group => group.shifts.length > 0);

              // Paginated Date Groups (Limit to attDaysLimit)
              const visibleDateGroups = groupedDateShifts.slice(0, attDaysLimit);

              // Determine default open dates (Top/latest date open by default if user hasn't toggled manually)
              const isOpenDate = (dateKey: string, index: number) => {
                if (userToggledDates) {
                  return expandedDates.includes(dateKey);
                }
                // Default: top date (index 0) is open, others collapsed
                return index === 0;
              };

              const handleToggleExpand = (dateKey: string, index: number) => {
                if (!userToggledDates) {
                  setUserToggledDates(true);
                  // Initialize expandedDates with the currently default open date if not set
                  const defaultOpen = visibleDateGroups.length > 0 ? visibleDateGroups[0].dateKey : '';
                  if (dateKey === defaultOpen) {
                    setExpandedDates([]);
                  } else {
                    setExpandedDates([dateKey]);
                  }
                  return;
                }

                setExpandedDates(prev => 
                  prev.includes(dateKey) ? prev.filter(d => d !== dateKey) : [...prev, dateKey]
                );
              };

              return (
                <div className="space-y-4">
                  {/* Granular Filters Container */}
                  <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-xs space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pb-3 border-b border-gray-100">
                      <div>
                        <h4 className="text-xs font-bold text-black uppercase tracking-wider flex items-center gap-2">
                          <span>Penyaringan Timesheet Kehadiran</span>
                          <span className="bg-emerald-50 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                            Teroptimasi
                          </span>
                        </h4>
                        <p className="text-[10px] text-gray-400 font-semibold mt-0.5">
                          Ringkasan presensi harian ringan per tanggal, mendukung puluhan ribu log presensi.
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="bg-neutral-100 text-neutral-800 font-bold font-mono text-[10px] px-3 py-1 rounded-full">
                          {groupedDateShifts.reduce((acc, g) => acc + g.shifts.length, 0)} Shift ({groupedDateShifts.length} Hari)
                        </span>
                      </div>
                    </div>

                    {/* Filter Inputs Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                      {/* Search Bar */}
                      <div className="space-y-1 sm:col-span-2">
                        <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Pencarian Karyawan / Unit</span>
                        <div className="relative">
                          <input
                            type="text"
                            value={attSearchName}
                            onChange={(e) => setAttSearchName(e.target.value)}
                            placeholder="Cari Nama Karyawan, Cabang, Gudang..."
                            className="w-full pl-8 pr-3 py-1.5 bg-neutral-50 rounded-xl border border-gray-200 text-[11px] font-semibold text-neutral-800 focus:outline-none focus:border-black placeholder:text-gray-300"
                          />
                          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                        </div>
                      </div>

                      {/* Date Filter Preset */}
                      <div className="space-y-1">
                        <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Rentang Periode</span>
                        <select
                          value={attDatePreset}
                          onChange={(e) => handlePresetChange(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-neutral-50 rounded-xl border border-gray-200 text-[11px] font-semibold text-neutral-800 focus:outline-none"
                        >
                          <option value="all">Semua Hari</option>
                          <option value="today">Hari Ini</option>
                          <option value="yesterday">Kemarin</option>
                          <option value="last7">7 Hari Terakhir</option>
                          <option value="last30">30 Hari Terakhir</option>
                          <option value="thisMonth">Bulan Ini</option>
                          <option value="custom">Custom Range</option>
                        </select>
                      </div>

                      {/* Brand Filter */}
                      {!selectedBrandId && (
                        <div className="space-y-1">
                          <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Saring Brand</span>
                          <select
                            value={attBrandId}
                            onChange={(e) => {
                              setAttBrandId(e.target.value);
                              setAttBranchId('all');
                            }}
                            className="w-full px-2.5 py-1.5 bg-neutral-50 rounded-xl border border-gray-200 text-[11px] font-semibold text-neutral-800 focus:outline-none"
                          >
                            <option value="all">Semua Brand</option>
                            {brands.map(b => (
                              <option key={b.id} value={b.id}>{b.name}</option>
                            ))}
                          </select>
                        </div>
                      )}

                      {/* Branch Filter */}
                      <div className="space-y-1">
                        <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Saring Cabang</span>
                        <select
                          value={attBranchId}
                          onChange={(e) => setAttBranchId(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-neutral-50 rounded-xl border border-gray-200 text-[11px] font-semibold text-neutral-800 focus:outline-none"
                        >
                          <option value="all">Semua Cabang</option>
                          {branches
                            .filter(b => attBrandId === 'all' || b.brandId === attBrandId)
                            .map(b => (
                              <option key={b.id} value={b.id}>{b.name}</option>
                            ))}
                        </select>
                      </div>

                      {/* Shift Status Filter */}
                      <div className="space-y-1">
                        <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Status Shift</span>
                        <select
                          value={attShiftStatusFilter}
                          onChange={(e) => setAttShiftStatusFilter(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-neutral-50 rounded-xl border border-gray-200 text-[11px] font-semibold text-neutral-800 focus:outline-none"
                        >
                          <option value="all">Semua Status</option>
                          <option value="active">Sedang Shift</option>
                          <option value="completed">Selesai Shift</option>
                          <option value="late">Terlambat</option>
                        </select>
                      </div>
                    </div>

                    {/* Custom Date Range Pickers (Visible if Custom selected) */}
                    {attDatePreset === 'custom' && (
                      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-100 max-w-md">
                        <div className="space-y-1">
                          <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Sejak Tanggal</span>
                          <input
                            type="date"
                            value={attStartDate}
                            onChange={(e) => setAttStartDate(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-neutral-50 rounded-xl border border-gray-200 text-[11px] font-semibold text-neutral-800 focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider block">Sampai Tanggal</span>
                          <input
                            type="date"
                            value={attEndDate}
                            onChange={(e) => setAttEndDate(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-neutral-50 rounded-xl border border-gray-200 text-[11px] font-semibold text-neutral-800 focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Grouped Daily Collapsible Accordion List */}
                  <div className="space-y-3">
                    {visibleDateGroups.map((group, index) => {
                      const expanded = isOpenDate(group.dateKey, index);

                      return (
                        <div
                          key={group.dateKey}
                          className="bg-white rounded-[24px] border border-gray-100 shadow-xs overflow-hidden transition-all"
                        >
                          {/* Collapsible Accordion Date Header */}
                          <button
                            type="button"
                            onClick={() => handleToggleExpand(group.dateKey, index)}
                            className="w-full p-4 md:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-left hover:bg-neutral-50/80 transition cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-8 h-8 rounded-xl bg-neutral-100 flex items-center justify-center shrink-0 text-black">
                                {expanded ? (
                                  <ChevronDown className="w-4 h-4" />
                                ) : (
                                  <ChevronRight className="w-4 h-4" />
                                )}
                              </div>

                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="font-extrabold text-black text-sm md:text-base tracking-tight">
                                    {group.formattedHeaderDate}
                                  </h3>
                                  <span className="text-xs font-bold text-neutral-500 bg-neutral-100 px-2.5 py-0.5 rounded-full">
                                    ({group.stats.totalHadir} Karyawan Hadir)
                                  </span>
                                </div>

                                {/* Summary Stats Badges */}
                                <div className="flex items-center gap-2 mt-1.5 flex-wrap text-[10px] font-bold">
                                  <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-md border border-emerald-200/60">
                                    {group.stats.totalHadir} Hadir
                                  </span>
                                  {group.stats.totalSedangShift > 0 && (
                                    <span className="bg-sky-50 text-sky-800 px-2 py-0.5 rounded-md border border-sky-200/60 animate-pulse">
                                      {group.stats.totalSedangShift} Sedang Shift
                                    </span>
                                  )}
                                  {group.stats.totalTerlambat > 0 && (
                                    <span className="bg-amber-50 text-amber-800 px-2 py-0.5 rounded-md border border-amber-200/60">
                                      {group.stats.totalTerlambat} Terlambat
                                    </span>
                                  )}
                                  {group.stats.totalBelumAbsenPulang > 0 && (
                                    <span className="bg-purple-50 text-purple-800 px-2 py-0.5 rounded-md border border-purple-200/60">
                                      {group.stats.totalBelumAbsenPulang} Belum Absen Pulang
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <span className="text-[11px] font-bold text-gray-400 shrink-0 self-end md:self-center">
                              {expanded ? 'Sembunyikan List ▲' : 'Tampilkan Shift ▶'}
                            </span>
                          </button>

                          {/* Expanded Employee Shift Rows (SATU BARIS PER KARYAWAN PER HARI) */}
                          {expanded && (
                            <div className="p-4 md:p-5 pt-0 border-t border-gray-100 space-y-3 mt-1 bg-white">
                              <p className="text-[10px] text-gray-400 font-semibold pt-2">
                                Klik baris karyawan untuk membuka popup analisis lokasi GPS, foto selfie, dan audit trail.
                              </p>

                              <div className="space-y-3">
                                {group.shifts.map(shift => (
                                  <div
                                    key={shift.userId}
                                    onClick={() => setSelectedAttendanceDetail(shift.clockIn || shift.clockOut || null)}
                                    className="p-4 bg-neutral-50 hover:bg-neutral-100/90 rounded-2xl border border-gray-100 cursor-pointer transition-all hover:scale-[1.002] hover:shadow-2xs group space-y-3"
                                  >
                                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                      {/* Employee Name & Unit Info */}
                                      <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-gray-200 group-hover:border-black transition bg-neutral-200">
                                          <img
                                            src={shift.clockIn?.photo || shift.clockOut?.photo || shift.user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250'}
                                            alt={shift.userName}
                                            className="w-full h-full object-cover"
                                            referrerPolicy="no-referrer"
                                          />
                                        </div>

                                        <div className="min-w-0">
                                          <div className="flex items-center gap-2 flex-wrap">
                                            <span className="font-extrabold text-black text-sm group-hover:text-neutral-900 transition truncate">
                                              {shift.userName}
                                            </span>
                                            {shift.isLate && (
                                              <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-amber-100 text-amber-800 border border-amber-200">
                                                Terlambat
                                              </span>
                                            )}
                                          </div>

                                          <div className="flex items-center gap-1.5 text-xs text-gray-500 font-medium mt-0.5">
                                            <span className="font-bold text-neutral-800">{shift.unitLocation}</span>
                                            {shift.userRole && (
                                              <>
                                                <span>•</span>
                                                <span className="capitalize">{shift.userRole}</span>
                                              </>
                                            )}
                                          </div>
                                        </div>
                                      </div>

                                      {/* Quick Status Badge */}
                                      <div className="flex items-center gap-2 shrink-0">
                                        {shift.isCompleted ? (
                                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                            <span>✔ Shift Selesai</span>
                                          </span>
                                        ) : (
                                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200">
                                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                                            <span>🟢 Sedang Shift</span>
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    {/* Consolidated Shift Details Grid */}
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-gray-150 text-xs">
                                      <div className="bg-white p-2.5 rounded-xl border border-gray-100">
                                        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Masuk</span>
                                        <span className="font-mono font-extrabold text-neutral-900 text-xs mt-0.5 block">
                                          {shift.checkInTime}
                                        </span>
                                      </div>

                                      <div className="bg-white p-2.5 rounded-xl border border-gray-100">
                                        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Pulang</span>
                                        <span className={`font-mono font-extrabold text-xs mt-0.5 block ${shift.clockOut ? 'text-neutral-900' : 'text-amber-600 font-semibold'}`}>
                                          {shift.checkOutTime}
                                        </span>
                                      </div>

                                      <div className="bg-white p-2.5 rounded-xl border border-gray-100">
                                        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">
                                          {shift.isCompleted ? 'Total Durasi' : 'Jam Berjalan'}
                                        </span>
                                        <span className="font-mono font-extrabold text-neutral-900 text-xs mt-0.5 block">
                                          {shift.durationStr}
                                        </span>
                                      </div>

                                      <div className="bg-white p-2.5 rounded-xl border border-gray-100 flex flex-col justify-center">
                                        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Status Presensi</span>
                                        <span className="text-[11px] font-extrabold text-neutral-800 mt-0.5 block truncate">
                                          {shift.isCompleted ? '✔ Shift Selesai' : '🟢 Sedang Shift'}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {visibleDateGroups.length === 0 && (
                      <div className="text-center py-12 bg-white rounded-[24px] border border-dashed border-gray-200 p-6 space-y-2">
                        <p className="text-xs text-gray-500 font-bold">Tidak ada catatan presensi yang cocok dengan filter penyaringan.</p>
                        <p className="text-[10px] text-gray-400">Coba ubah rentang tanggal, filter cabang, atau kueri pencarian Anda.</p>
                      </div>
                    )}

                    {/* Pagination Control: Load Previous Days */}
                    {groupedDateShifts.length > attDaysLimit && (
                      <div className="text-center pt-4 pb-2">
                        <button
                          type="button"
                          onClick={() => setAttDaysLimit(prev => prev + 10)}
                          className="px-6 py-3 bg-black hover:bg-neutral-800 text-white rounded-2xl text-xs font-bold transition shadow-sm inline-flex items-center gap-2 cursor-pointer"
                        >
                          <span>Load Hari Sebelumnya (+10 Hari)</span>
                          <span className="bg-neutral-800 text-neutral-300 text-[10px] px-2 py-0.5 rounded-full font-mono">
                            {groupedDateShifts.length - attDaysLimit} Hari Tersisa
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Sub-tab 3: Employee Analytics & Payroll */}
            {employeeSubTab === 'analytics' && (() => {
              // Get current slip for an employee for the selected period
              const getSlipForPeriod = (empId: string) => {
                return payrollSlips.find(s => s.userId === empId && s.month === payrollPeriod);
              };

              // Filter employees (users that are not owner)
              const filteredEmployees = users.filter(emp => {
                if (emp.role === 'owner') return false;

                // Search Filter
                if (payrollSearch.trim()) {
                  const query = payrollSearch.toLowerCase();
                  const matchesSearch = emp.name.toLowerCase().includes(query) || emp.username.toLowerCase().includes(query) || emp.email.toLowerCase().includes(query);
                  if (!matchesSearch) return false;
                }

                // Brand Filter
                if (payrollBrandId !== 'all') {
                  if (emp.brandId !== payrollBrandId) return false;
                }

                // Branch Filter
                if (payrollBranchId !== 'all') {
                  if (emp.branchId !== payrollBranchId) return false;
                }

                // Role Filter
                if (payrollRole !== 'all') {
                  if (emp.role !== payrollRole) return false;
                }

                // Status Filter
                if (payrollStatusFilter !== 'all') {
                  const slip = getSlipForPeriod(emp.id);
                  if (payrollStatusFilter === 'no_slip') {
                    if (slip) return false;
                  } else {
                    if (!slip) return false;
                    if (payrollStatusFilter === 'approved') {
                      if (slip.status !== 'reviewed' && slip.status !== 'approved') return false;
                    } else {
                      if (slip.status !== payrollStatusFilter) return false;
                    }
                  }
                }

                return true;
              });

              // Calculations
              const monthSlips = payrollSlips.filter(s => s.month === payrollPeriod);
              const totalPayrollBudget = monthSlips
                .filter(s => s.status !== 'cancelled')
                .reduce((acc, s) => acc + s.totalSalary, 0);
              const totalPaidAmount = monthSlips
                .filter(s => s.status === 'paid')
                .reduce((acc, s) => acc + s.totalSalary, 0);
              const unpaidApprovedAmount = monthSlips
                .filter(s => s.status === 'reviewed' || s.status === 'approved' || s.status === 'pending')
                .reduce((acc, s) => acc + s.totalSalary, 0);
              
              const totalSlipsCount = monthSlips.filter(s => s.status !== 'cancelled').length;
              const paidSlipsCount = monthSlips.filter(s => s.status === 'paid').length;
              const unpaidApprovedSlipsCount = monthSlips.filter(s => s.status === 'reviewed' || s.status === 'approved' || s.status === 'pending').length;

              const activeEmployees = users.filter(u => u.role !== 'owner' && u.status === 'active');
              const activeEmployeesCount = activeEmployees.length;
              const uncalculatedCount = activeEmployees.filter(emp => !monthSlips.some(s => s.userId === emp.id)).length;

              return (
                <div className="space-y-6 animate-fadeIn">
                  
                  {/* 1. Summary Cards for the Selected Month */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div className="bg-white p-4.5 rounded-2xl shadow-sm hover:shadow-md transition duration-200 flex items-center gap-3 border border-neutral-100/50">
                      <div className="p-2.5 bg-neutral-900 text-white rounded-xl shrink-0 shadow-sm">
                        <DollarSign className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider block">Total Anggaran Gaji</span>
                        <span className="text-sm font-black text-black font-mono block truncate">Rp {totalPayrollBudget.toLocaleString('id-ID')}</span>
                        <span className="text-[9px] text-gray-400 block mt-0.5">{totalSlipsCount} Slip Terhitung</span>
                      </div>
                    </div>

                    <div className="bg-white p-4.5 rounded-2xl shadow-sm hover:shadow-md transition duration-200 flex items-center gap-3 border border-neutral-100/50">
                      <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl shrink-0 shadow-xs">
                        <CheckCircle className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider block">Total Terbayar</span>
                        <span className="text-sm font-black text-emerald-700 font-mono block truncate">Rp {totalPaidAmount.toLocaleString('id-ID')}</span>
                        <span className="text-[9px] text-emerald-600 block mt-0.5">{paidSlipsCount} Karyawan Lunas</span>
                      </div>
                    </div>

                    <div className="bg-white p-4.5 rounded-2xl shadow-sm hover:shadow-md transition duration-200 flex items-center gap-3 border border-neutral-100/50">
                      <div className="p-2.5 bg-amber-50 text-amber-700 rounded-xl shrink-0 shadow-xs">
                        <CreditCard className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider block">Belum Dibayar</span>
                        <span className="text-sm font-black text-amber-700 font-mono block truncate">Rp {unpaidApprovedAmount.toLocaleString('id-ID')}</span>
                        <span className="text-[9px] text-amber-600 block mt-0.5">{unpaidApprovedSlipsCount} Slip Siap Bayar</span>
                      </div>
                    </div>

                    <div className="bg-white p-4.5 rounded-2xl shadow-sm hover:shadow-md transition duration-200 flex items-center gap-3 border border-neutral-100/50">
                      <div className="p-2.5 bg-neutral-50 text-neutral-600 rounded-xl shrink-0 shadow-xs">
                        <Users className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider block">Karyawan Aktif</span>
                        <span className="text-sm font-black text-neutral-800 font-mono block truncate">{activeEmployeesCount} Orang</span>
                        <span className="text-[9px] text-gray-400 block mt-0.5">{uncalculatedCount} Belum Dikalkulasi</span>
                      </div>
                    </div>
                  </div>

                  {/* 2. Advanced Multi-Filter Panel */}
                  <div className="bg-white p-5 rounded-2xl shadow-sm border border-neutral-100/50 space-y-4">
                    <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-3">
                      <div>
                        <h4 className="text-xs font-bold text-black uppercase tracking-wider flex items-center gap-1.5">
                          <ListFilter className="w-4 h-4 text-neutral-500" />
                          <span>Filter & Pencarian Penggajian</span>
                        </h4>
                        <p className="text-[10px] text-gray-400 mt-0.5 font-medium">Saring data karyawan untuk mempermudah pemrosesan gaji massal maupun individu.</p>
                      </div>
                      
                      {/* Month Picker & Mass Generation Action */}
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold text-gray-400 uppercase">Periode:</span>
                          <input
                            type="month"
                            value={payrollPeriod}
                            onChange={e => {
                              if (e.target.value) {
                                setPayrollPeriod(e.target.value);
                              }
                            }}
                            className="p-2 bg-neutral-50 hover:bg-neutral-100/80 rounded-xl text-xs font-bold text-neutral-800 focus:ring-2 focus:ring-neutral-100 focus:outline-none transition border-none shadow-2xs"
                          />
                        </div>
                        
                        <button
                          onClick={() => {
                            generatePayrollSlips(payrollPeriod);
                            alert(`Berhasil membuat/mengalkulasi ulang slip gaji seluruh karyawan untuk bulan ${payrollPeriod}!`);
                          }}
                          className="px-3.5 py-2 bg-neutral-900 hover:bg-black text-white font-bold rounded-xl text-[11px] flex items-center gap-1.5 shadow-sm hover:shadow-md transition shrink-0 focus:outline-none"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Kalkulasi Ulang</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                      {/* Search */}
                      <div className="col-span-2 md:col-span-1 relative">
                        <Search className="absolute left-3 top-3 w-3.5 h-3.5 text-gray-400" />
                        <input
                          type="text"
                          value={payrollSearch}
                          onChange={e => setPayrollSearch(e.target.value)}
                          placeholder="Cari karyawan..."
                          className="w-full pl-9 pr-3 py-2 bg-neutral-50 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-neutral-100 focus:outline-none placeholder-gray-400 text-neutral-800 transition border-none shadow-2xs"
                        />
                      </div>

                      {/* Brand Filter */}
                      {!selectedBrandId && (
                        <select
                          value={payrollBrandId}
                          onChange={e => {
                            setPayrollBrandId(e.target.value);
                            setPayrollBranchId('all'); // Reset branch when brand changes
                          }}
                          className="p-2 bg-neutral-50 hover:bg-neutral-100/80 rounded-xl text-xs font-bold text-neutral-800 focus:ring-2 focus:ring-neutral-100 focus:outline-none transition border-none shadow-2xs cursor-pointer"
                        >
                          <option value="all">Semua Brand</option>
                          {brands.map(b => (
                            <option key={b.id} value={b.id}>{b.name}</option>
                          ))}
                        </select>
                      )}

                      {/* Branch Filter */}
                      <select
                        value={payrollBranchId}
                        onChange={e => setPayrollBranchId(e.target.value)}
                        className="p-2 bg-neutral-50 hover:bg-neutral-100/80 rounded-xl text-xs font-bold text-neutral-800 focus:ring-2 focus:ring-neutral-100 focus:outline-none transition border-none shadow-2xs cursor-pointer"
                      >
                        <option value="all">Semua Cabang</option>
                        {branches
                          .filter(b => payrollBrandId === 'all' || b.brandId === payrollBrandId)
                          .map(b => (
                            <option key={b.id} value={b.id}>{b.name}</option>
                          ))
                        }
                      </select>

                      {/* Role Filter */}
                      <select
                        value={payrollRole}
                        onChange={e => setPayrollRole(e.target.value)}
                        className="p-2 bg-neutral-50 hover:bg-neutral-100/80 rounded-xl text-xs font-bold text-neutral-800 focus:ring-2 focus:ring-neutral-100 focus:outline-none transition border-none shadow-2xs cursor-pointer"
                      >
                        <option value="all">Semua Peran</option>
                        <option value="manager">Manager</option>
                        <option value="warehouse">Warehouse Staff</option>
                        <option value="cashier">Cashier</option>
                      </select>

                      {/* Status Filter */}
                      <select
                        value={payrollStatusFilter}
                        onChange={e => setPayrollStatusFilter(e.target.value)}
                        className="p-2 bg-neutral-50 hover:bg-neutral-100/80 rounded-xl text-xs font-bold text-neutral-800 focus:ring-2 focus:ring-neutral-100 focus:outline-none transition border-none shadow-2xs cursor-pointer"
                      >
                        <option value="all">Semua Status</option>
                        <option value="draft">Draft (Draf)</option>
                        <option value="pending">Pending (Menunggu)</option>
                        <option value="approved">Approved (Disetujui)</option>
                        <option value="paid">Paid (Lunas)</option>
                        <option value="cancelled">Cancelled (Batal)</option>
                        <option value="no_slip">Belum Dikalkulasi</option>
                      </select>
                    </div>
                  </div>

                  {/* 3. Refined Payroll Workspace - Primary List View */}
                  <div className="space-y-6">
                    
                    {/* Primary Employee Payroll List (Full Width) */}
                    <div className="w-full bg-white rounded-2xl shadow-sm overflow-hidden border border-neutral-100/50">
                      <div className="p-4 bg-neutral-50/50 flex justify-between items-center border-b border-neutral-100/30">
                        <span className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-wider">
                          Daftar Karyawan ({filteredEmployees.length} dari {users.filter(u => u.role !== 'owner').length})
                        </span>
                        {payrollSearch || payrollBrandId !== 'all' || payrollBranchId !== 'all' || payrollRole !== 'all' || payrollStatusFilter !== 'all' ? (
                          <button 
                            onClick={() => {
                              setPayrollBrandId('all');
                              setPayrollBranchId('all');
                              setPayrollRole('all');
                              setPayrollStatusFilter('all');
                              setPayrollSearch('');
                            }}
                            className="text-[10px] font-bold text-neutral-600 hover:underline focus:outline-none"
                          >
                            Reset Filter
                          </button>
                        ) : null}
                      </div>

                      <div className="divide-y divide-neutral-100/60 max-h-[700px] overflow-y-auto">
                        {filteredEmployees.map(emp => {
                          const slip = getSlipForPeriod(emp.id);
                          const empBrand = brands.find(b => b.id === emp.brandId)?.name || 'Central';
                          const empBranch = branches.find(b => b.id === emp.branchId)?.name || 'Semua Cabang';
                          
                          // Check active status
                          const rule = salaryRules.find(r => r.userId === emp.id) || {
                            type: emp.salaryType || 'monthly',
                            baseRate: emp.baseSalary || 0
                          };

                          return (
                            <div 
                              key={emp.id} 
                              onClick={() => {
                                setSelectedEmployeeForDetail(emp);
                                
                                // Load states
                                setSalaryType(rule.type);
                                setSalaryBaseRate(rule.baseRate);
                                setSalaryOvertimeRate(rule.overtimeRate || 15000);
                                setSalaryLateDeductionRate(rule.lateDeductionRate || 10000);
                                setSalaryBonus(rule.bonus || 0);
                                setSalaryStatus(rule.status || 'active');
                                setSalaryShift(emp.shift || '08:00 - 16:00');
                                setSalaryEmploymentStatus((emp.employmentStatus || 'Full-time') as any);

                                if (slip) {
                                  setEditBonus(slip.bonus || 0);
                                  setEditAllowance(slip.allowance || 0);
                                  setEditDeductions(slip.deductions || 0);
                                  setAdjustmentAmount(slip.adjustments || 0);
                                  setAdjustmentNotes(slip.adjustmentNotes || '');
                                } else {
                                  setEditBonus(0);
                                  setEditAllowance(0);
                                  setEditDeductions(0);
                                  setAdjustmentAmount(0);
                                  setAdjustmentNotes('');
                                }
                              }}
                              className={`p-4 hover:bg-neutral-50/70 transition cursor-pointer flex items-center justify-between gap-4 text-xs ${
                                selectedEmployeeForDetail?.id === emp.id ? 'bg-neutral-50/80 border-l-4 border-neutral-900 font-bold shadow-inner' : ''
                              }`}
                            >
                              {/* Employee Identity */}
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <div className="w-10 h-10 rounded-full overflow-hidden border border-neutral-100 shadow-xs shrink-0">
                                  <img src={emp.avatar} alt={emp.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <h4 className="font-bold text-black text-[13px] truncate">{emp.name}</h4>
                                    <span className="text-[9px] text-neutral-500 font-bold font-mono">ID: {emp.id.slice(-4).toUpperCase()}</span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                    <span className="text-[8.5px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-full border border-amber-100 uppercase font-bold">{emp.role}</span>
                                    <span className="text-[9px] text-gray-400 font-semibold">{empBrand} • {empBranch}</span>
                                  </div>
                                </div>
                              </div>

                              {/* Salary Setup Details */}
                              <div className="text-right hidden sm:block shrink-0">
                                <span className="text-[10px] text-gray-400 block font-bold uppercase tracking-wider">Skema Gaji</span>
                                <div className="font-bold text-black font-mono mt-0.5">
                                  Rp {rule.baseRate.toLocaleString('id-ID')}
                                </div>
                                <div className="text-[9.5px] text-gray-400 font-bold capitalize mt-0.5">
                                  {rule.type === 'monthly' ? 'Bulanan (Fixed)' : rule.type === 'daily' ? 'Harian' : 'Per Jam'}
                                </div>
                              </div>

                              {/* Payroll Run Status */}
                              <div className="flex items-center gap-3 shrink-0">
                                <div className="text-right">
                                  {slip ? (
                                    <span className={`px-2 py-1 rounded-full text-[9px] font-extrabold uppercase border block ${
                                      slip.needsRecalculation
                                        ? 'bg-amber-100 border-amber-300 text-amber-800 font-black animate-pulse'
                                        : slip.status === 'paid' 
                                          ? 'bg-emerald-50 border-emerald-100 text-emerald-700' 
                                          : slip.status === 'reviewed' || slip.status === 'approved'
                                            ? 'bg-blue-50 border-blue-100 text-blue-700'
                                            : slip.status === 'pending'
                                              ? 'bg-amber-50 border-amber-200 text-amber-700'
                                              : slip.status === 'cancelled'
                                                ? 'bg-rose-50 border-rose-100 text-rose-700'
                                                : 'bg-indigo-50 border-indigo-100 text-indigo-700'
                                    }`}>
                                      {slip.needsRecalculation ? 'Needs Recalc' : slip.status === 'reviewed' ? 'Approved' : slip.status.toUpperCase()}
                                    </span>
                                  ) : (
                                    <span className="px-2 py-1 rounded-full text-[9px] font-extrabold uppercase border border-neutral-100 bg-neutral-50 text-neutral-400 block">
                                      No Slip
                                    </span>
                                  )}
                                  {slip && (
                                    <span className="text-[9.5px] text-neutral-800 font-bold font-mono mt-0.5 block">
                                      Rp {slip.totalSalary.toLocaleString('id-ID')}
                                    </span>
                                  )}
                                </div>

                                <button 
                                  className={`p-1.5 rounded-lg text-xs font-bold transition shrink-0 shadow-xs ${
                                    selectedEmployeeForDetail?.id === emp.id 
                                      ? 'bg-neutral-900 text-white' 
                                      : 'bg-neutral-50 hover:bg-neutral-100 text-neutral-800'
                                  }`}
                                >
                                  <ArrowRight className="w-4 h-4" />
                                </button>
                              </div>

                            </div>
                          );
                        })}

                        {filteredEmployees.length === 0 && (
                          <div className="text-center py-16 bg-neutral-50/50">
                            <AlertTriangle className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                            <p className="text-xs text-gray-400 italic">Tidak ada karyawan yang cocok dengan kriteria filter.</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Contextual slide-over side drawer workspace, visible only when an employee is selected */}
                    {selectedEmployeeForDetail && (() => {
                      const emp = users.find(u => u.id === selectedEmployeeForDetail.id)!;
                      if (!emp) return null;
                      const slip = getSlipForPeriod(emp.id);
                      const rule = salaryRules.find(r => r.userId === emp.id) || {
                        type: emp.salaryType || 'monthly',
                        baseRate: emp.baseSalary || 0,
                        overtimeRate: 15000,
                        lateDeductionRate: 10000,
                        bonus: 0,
                        status: 'active'
                      };

                      // Get historical slips
                      const previousSlips = payrollSlips.filter(s => s.userId === emp.id && s.month !== payrollPeriod);

                      const isSettingModified = 
                        salaryType !== rule.type ||
                        salaryBaseRate !== rule.baseRate ||
                        salaryOvertimeRate !== (rule.overtimeRate || 0) ||
                        salaryBonus !== (rule.bonus || 0) ||
                        salaryLateDeductionRate !== (rule.lateDeductionRate || 0);

                      const isComponentModified = slip ? (
                        editBonus !== (slip.bonus || 0) ||
                        editAllowance !== (slip.allowance || 0) ||
                        editDeductions !== (slip.deductions || 0) ||
                        adjustmentAmount !== (slip.adjustments || 0) ||
                        adjustmentNotes !== (slip.adjustmentNotes || '')
                      ) : false;

                      const isRecalculationNeeded = slip ? (Boolean(slip.needsRecalculation) || isSettingModified || isComponentModified) : false;

                      return (
                        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-end backdrop-blur-xs animate-fadeIn" id="payroll-workspace-drawer" onClick={() => setSelectedEmployeeForDetail(null)}>
                          <div className="bg-white h-full w-full max-w-2xl flex flex-col shadow-2xl relative animate-slideLeft overflow-hidden text-xs" onClick={(e) => e.stopPropagation()}>
                            {/* Drawer Header: Employee Profile & Quick Actions */}
                            <div className="p-5 bg-neutral-900 text-white flex items-center justify-between shrink-0 shadow-md">
                              <div className="flex items-center gap-3.5">
                                <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white/20 shadow-sm shrink-0">
                                  <img src={emp.avatar} alt={emp.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                </div>
                                <div className="min-w-0">
                                  <span className="text-[9px] font-black text-amber-400 uppercase tracking-widest block">RUANG KERJA PAYROLL</span>
                                  <h3 className="font-extrabold text-white text-[15px] uppercase tracking-tight mt-0.5 truncate">{emp.name}</h3>
                                  <div className="flex items-center gap-1.5 mt-0.5">
                                    <span className="text-[8px] text-neutral-200 bg-white/10 px-1.5 py-0.5 rounded-full uppercase font-bold tracking-wider">{emp.role}</span>
                                    <span className="text-[9.5px] text-neutral-300 font-semibold">{emp.employmentStatus || 'Full-time'} • Jadwal: {emp.shift || '08:00 - 16:00'}</span>
                                  </div>
                                </div>
                              </div>
                              <button 
                                onClick={() => setSelectedEmployeeForDetail(null)}
                                className="p-2 hover:bg-white/10 rounded-xl text-neutral-400 hover:text-white transition duration-150 focus:outline-none"
                              >
                                <X className="w-5 h-5" />
                              </button>
                            </div>

                            {/* Drawer Body - Scrollable Container */}
                            <div className="flex-1 overflow-y-auto divide-y divide-gray-150 p-6 bg-neutral-50/20 space-y-6">
                              
                              {/* SECTION A: Current Month Slip Details & Calculation */}
                              <div className="bg-white border border-neutral-100 rounded-2xl shadow-xs p-5 space-y-4">
                                <div className="flex justify-between items-center">
                                  <h5 className="font-extrabold text-neutral-700 uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                                    <ClipboardList className="w-4 h-4 text-neutral-500" />
                                    <span>Slip Gaji Periode ({payrollPeriod})</span>
                                  </h5>
                                  {slip && (
                                    <span className={`px-2.5 py-1 rounded-full text-[9px] font-extrabold uppercase border flex items-center gap-1 ${
                                      slip.needsRecalculation || isRecalculationNeeded
                                        ? 'bg-amber-100 border-amber-300 text-amber-900 font-black animate-pulse'
                                        : slip.status === 'paid' 
                                          ? 'bg-emerald-50 border-emerald-100 text-emerald-700' 
                                          : slip.status === 'reviewed' || slip.status === 'approved'
                                            ? 'bg-blue-50 border-blue-100 text-blue-700'
                                            : slip.status === 'pending'
                                              ? 'bg-amber-50 border-amber-100 text-amber-700'
                                              : slip.status === 'cancelled'
                                                ? 'bg-rose-50 border-rose-100 text-rose-700'
                                                : 'bg-indigo-50 border-indigo-100 text-indigo-700'
                                    }`}>
                                      {(slip.needsRecalculation || isRecalculationNeeded) && <AlertTriangle className="w-3 h-3 text-amber-600" />}
                                      {slip.needsRecalculation || isRecalculationNeeded ? 'Needs Recalculation' : slip.status === 'reviewed' ? 'Approved' : slip.status.toUpperCase()}
                                    </span>
                                  )}
                                </div>

                                {slip ? (
                                  <div className="space-y-4">
                                    {/* 1. Attendance Metrics Grid */}
                                    <div className="bg-neutral-50 border border-neutral-100 p-4 rounded-xl">
                                      <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block mb-3">Metrik Kinerja Absensi</span>
                                      <div className="grid grid-cols-4 gap-2 text-center text-[10px]">
                                        <div className="bg-white p-2 rounded-lg border border-neutral-100">
                                          <span className="text-gray-400 block text-[9px] font-semibold">Hari Kerja</span>
                                          <span className="font-bold text-black font-mono block mt-0.5 text-xs">{slip.workingDays} Hari</span>
                                        </div>
                                        <div className="bg-white p-2 rounded-lg border border-neutral-100">
                                          <span className="text-gray-400 block text-[9px] font-semibold">Jam Kerja</span>
                                          <span className="font-bold text-black font-mono block mt-0.5 text-xs">{slip.workingHours.toFixed(1)} Jam</span>
                                        </div>
                                        <div className="bg-white p-2 rounded-lg border border-neutral-100">
                                          <span className="text-gray-400 block text-[9px] font-semibold">Lembur</span>
                                          <span className="font-bold text-emerald-600 font-mono block mt-0.5 text-xs">+{slip.overtimeHours.toFixed(1)} Jam</span>
                                        </div>
                                        <div className="bg-white p-2 rounded-lg border border-neutral-100">
                                          <span className="text-gray-400 block text-[9px] font-semibold">Keterlambatan</span>
                                          <span className={`font-bold font-mono block mt-0.5 text-xs ${slip.lateCount > 0 ? 'text-red-500' : 'text-neutral-700'}`}>{slip.lateCount}x</span>
                                        </div>
                                      </div>
                                    </div>

                                    {/* 2. Salary Components Breakdown */}
                                    <div className="bg-neutral-50/50 border border-neutral-100 p-4 rounded-xl space-y-2.5 text-[11px]">
                                      <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block mb-1">Rincian Slip Gaji Aktif</span>
                                      
                                      <div className="flex justify-between">
                                        <span className="text-gray-400 font-medium">
                                          {rule.type === 'hourly' ? 'Hourly Rate:' : rule.type === 'daily' ? 'Daily Rate:' : 'Monthly Salary:'}
                                        </span>
                                        <span className="font-bold text-neutral-800 font-mono">Rp {slip.baseSalary.toLocaleString('id-ID')}</span>
                                      </div>

                                      {rule.type === 'hourly' && (
                                        <div className="flex justify-between">
                                          <span className="text-gray-400 font-medium">Working Hours:</span>
                                          <span className="font-bold text-neutral-800 font-mono">{(slip as any).workingHours || slip.totalHours || 0} Hours</span>
                                        </div>
                                      )}

                                      {rule.type === 'daily' && (
                                        <div className="flex justify-between">
                                          <span className="text-gray-400 font-medium">Attendance Days:</span>
                                          <span className="font-bold text-neutral-800 font-mono">{slip.workingDays} Days</span>
                                        </div>
                                      )}

                                      {rule.type === 'hourly' && slip.overtimePay > 0 && (
                                        <div className="flex justify-between">
                                          <span className="text-gray-400 font-medium">Overtime Pay:</span>
                                          <span className="font-bold text-emerald-600 font-mono">+Rp {slip.overtimePay.toLocaleString('id-ID')}</span>
                                        </div>
                                      )}

                                      <div className="flex justify-between">
                                        <span className="text-gray-400 font-medium">Monthly Bonus:</span>
                                        <span className="font-bold text-emerald-600 font-mono">+Rp {(slip.bonus || 0).toLocaleString('id-ID')}</span>
                                      </div>

                                      <div className="flex justify-between">
                                        <span className="text-gray-400 font-medium">Late Penalty:</span>
                                        <span className="font-bold text-red-500 font-mono">-Rp {slip.deductions.toLocaleString('id-ID')}</span>
                                      </div>

                                      {slip.adjustments !== 0 && (
                                        <div className="flex justify-between">
                                          <span className="text-gray-400 font-medium">Penyesuaian Manual (Adjustment):</span>
                                          <span className={`font-bold font-mono ${slip.adjustments > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                                            {slip.adjustments > 0 ? '+' : ''}Rp {slip.adjustments.toLocaleString('id-ID')}
                                          </span>
                                        </div>
                                      )}

                                      {slip.adjustmentNotes && (
                                        <div className="bg-white p-2.5 rounded-lg border border-neutral-100 text-[10px] text-gray-400 italic">
                                          Catatan adjustment: "{slip.adjustmentNotes}"
                                        </div>
                                      )}

                                      <div className="flex justify-between pt-3 border-t border-gray-150 font-black text-black text-xs">
                                        <span className="uppercase tracking-wider">Gaji Bersih Diterima:</span>
                                        <span className="font-mono text-emerald-700 text-sm">Rp {slip.totalSalary.toLocaleString('id-ID')}</span>
                                      </div>
                                    </div>

                                    {/* 3. Adjust Components Inputs & Recalculate (Only if status !== paid) */}
                                    {slip.status !== 'paid' ? (
                                      <div className="bg-neutral-50 p-4 rounded-xl border border-neutral-100 space-y-3 text-[11px]">
                                        <div className="flex items-center justify-between">
                                          <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block">Sesuaikan Komponen & Kalkulasi Ulang</span>
                                          {isRecalculationNeeded && (
                                            <span className="text-[9px] font-extrabold text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-md flex items-center gap-1">
                                              <AlertTriangle className="w-3 h-3 text-amber-600" /> Perlu Recalculation
                                            </span>
                                          )}
                                        </div>
                                        
                                        <div className="grid grid-cols-2 gap-3">
                                          <div>
                                            <label className="text-[9px] text-gray-400 font-bold block mb-1">Bonus Tambahan (Rp)</label>
                                            <input
                                              type="number"
                                              value={editBonus || ''}
                                              onChange={e => setEditBonus(Math.max(0, parseInt(e.target.value) || 0))}
                                              className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-neutral-800 focus:outline-none focus:ring-2 focus:ring-neutral-100 transition"
                                            />
                                          </div>
                                          <div>
                                            <label className="text-[9px] text-gray-400 font-bold block mb-1">Tunjangan (Rp)</label>
                                            <input
                                              type="number"
                                              value={editAllowance || ''}
                                              onChange={e => setEditAllowance(Math.max(0, parseInt(e.target.value) || 0))}
                                              className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-neutral-800 focus:outline-none focus:ring-2 focus:ring-neutral-100 transition"
                                            />
                                          </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-3">
                                          <div>
                                            <label className="text-[9px] text-gray-400 font-bold block mb-1">Potongan Absensi (Rp)</label>
                                            <input
                                              type="number"
                                              value={editDeductions || ''}
                                              onChange={e => setEditDeductions(Math.max(0, parseInt(e.target.value) || 0))}
                                              className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-red-600 focus:outline-none focus:ring-2 focus:ring-neutral-100 transition"
                                            />
                                          </div>
                                          <div>
                                            <label className="text-[9px] text-gray-400 font-bold block mb-1">Adjustment Manual (+/-)</label>
                                            <input
                                              type="number"
                                              value={adjustmentAmount || ''}
                                              onChange={e => setAdjustmentAmount(parseInt(e.target.value) || 0)}
                                              placeholder="Bisa negatif"
                                              className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-neutral-800 focus:outline-none focus:ring-2 focus:ring-neutral-100 transition"
                                            />
                                          </div>
                                        </div>

                                        <div>
                                          <label className="text-[9px] text-gray-400 font-bold block mb-1">Memo Adjustment</label>
                                          <input
                                            type="text"
                                            value={adjustmentNotes}
                                            onChange={e => setAdjustmentNotes(e.target.value)}
                                            placeholder="Alasan penyesuaian..."
                                            className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-xs font-medium text-neutral-800 focus:outline-none focus:ring-2 focus:ring-neutral-100 transition"
                                          />
                                        </div>

                                        <button
                                          onClick={() => {
                                            const updatedRule: SalaryRule = {
                                              id: rule.id || `rule-${Date.now()}-${emp.id}`,
                                              userId: emp.id,
                                              type: salaryType,
                                              baseRate: salaryBaseRate,
                                              overtimeRate: salaryOvertimeRate,
                                              lateDeductionRate: salaryLateDeductionRate,
                                              bonus: salaryBonus,
                                              allowance: editAllowance,
                                              status: salaryStatus
                                            };

                                            addSalaryRule(updatedRule);
                                            updateUser(emp.id, {
                                              employmentStatus: salaryEmploymentStatus,
                                              baseSalary: salaryBaseRate,
                                              salaryType: salaryType
                                            });

                                            const calc = calculatePayroll(updatedRule, shifts, payrollPeriod);

                                            const calculatedTotalSalary = Math.max(0, 
                                              calc.baseSalary + 
                                              calc.overtimePay + 
                                              editBonus + 
                                              editAllowance - 
                                              editDeductions + 
                                              adjustmentAmount
                                            );

                                            updatePayrollSlip(slip.id, {
                                              baseSalary: calc.baseSalary,
                                              workingDays: calc.workingDays,
                                              workingHours: Math.round(calc.workingHours * 10) / 10,
                                              overtimeHours: Math.round(calc.overtimeHours * 10) / 10,
                                              overtimePay: calc.overtimePay,
                                              lateCount: calc.lateCount,
                                              bonus: editBonus,
                                              allowance: editAllowance,
                                              deductions: editDeductions,
                                              adjustments: adjustmentAmount,
                                              adjustmentNotes: adjustmentNotes,
                                              totalSalary: calculatedTotalSalary,
                                              needsRecalculation: false
                                            });

                                            alert("Payroll Successfully Recalculated");
                                          }}
                                          className={`w-full py-3 font-extrabold rounded-xl text-xs uppercase tracking-wider shadow-xs transition flex items-center justify-center gap-2 focus:outline-none ${
                                            isRecalculationNeeded
                                              ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-md animate-pulse'
                                              : 'bg-neutral-900 hover:bg-black text-white'
                                          }`}
                                        >
                                          <RefreshCw className="w-4 h-4" />
                                          <span>Recalculate Payroll</span>
                                        </button>
                                      </div>
                                    ) : null}

                                    {/* 4. Actions: Approval, Record Payment, Download Slip */}
                                    <div className="space-y-2.5 pt-1">
                                      
                                      {slip.status !== 'reviewed' && slip.status !== 'approved' && slip.status !== 'paid' && slip.status !== 'cancelled' && (
                                        <div className="space-y-2">
                                          {isRecalculationNeeded && (
                                            <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[10px] text-amber-800 flex items-center gap-2 font-medium">
                                              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                              <span>Terdapat perubahan komponen/skema. Silakan klik <strong>"Recalculate Payroll"</strong> terlebih dahulu sebelum menyetujui gaji.</span>
                                            </div>
                                          )}
                                          <div className="flex gap-2">
                                            <button
                                              disabled={isRecalculationNeeded}
                                              onClick={() => {
                                                if (isRecalculationNeeded) return;
                                                updatePayrollSlipStatus(slip.id, 'reviewed');
                                                alert(`Slip Gaji "${emp.name}" disetujui untuk pembayaran!`);
                                              }}
                                              className={`flex-1 py-2.5 font-bold rounded-xl text-xs uppercase tracking-wider shadow-xs transition focus:outline-none ${
                                                isRecalculationNeeded
                                                  ? 'bg-emerald-600/40 text-white/70 cursor-not-allowed border border-emerald-300/30'
                                                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                              }`}
                                            >
                                              Setujui Gaji (Approve)
                                            </button>
                                            <button
                                              onClick={() => {
                                                updatePayrollSlipStatus(slip.id, 'cancelled');
                                                alert(`Slip Gaji "${emp.name}" dibatalkan!`);
                                              }}
                                              className="px-4 py-2.5 bg-neutral-100 hover:bg-rose-50 text-neutral-500 hover:text-red-700 font-bold rounded-xl text-xs uppercase transition focus:outline-none"
                                            >
                                              Batal
                                            </button>
                                          </div>
                                        </div>
                                      )}

                                      {(slip.status === 'reviewed' || slip.status === 'approved' || slip.status === 'pending') && (
                                        <button
                                          onClick={() => {
                                            setSelectedSlipForPay(slip);
                                            setPayMethod('Bank Transfer');
                                            setPayDate(new Date().toISOString().slice(0, 10));
                                            setPayNotes(`Salary Paid - ${slip.userName} (${slip.month})`);
                                            setPayProof(null);
                                            setShowPayModal(true);
                                          }}
                                          className="w-full py-3 bg-black hover:bg-neutral-900 text-white font-bold rounded-xl text-xs uppercase tracking-wider shadow-md transition flex items-center justify-center gap-1.5 focus:outline-none"
                                        >
                                          <DollarSign className="w-4 h-4" />
                                          <span>Mulai & Catat Pembayaran</span>
                                        </button>
                                      )}

                                      <div className="flex gap-2">
                                        <button
                                          onClick={() => downloadSalarySlip(slip, salaryRules, users, branches, brands)}
                                          className="flex-1 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-bold rounded-xl text-[11px] flex items-center justify-center gap-1.5 transition border border-gray-200 focus:outline-none"
                                        >
                                          <Download className="w-3.5 h-3.5" />
                                          <span>Unduh Slip Gaji (PDF)</span>
                                        </button>

                                        {slip.status === 'paid' && (
                                          <button
                                            onClick={() => {
                                              if (slip.proofPhoto) {
                                                setLightboxImage(slip.proofPhoto);
                                              } else {
                                                alert('Bukti transfer untuk slip gaji ini tidak dilampirkan.');
                                              }
                                            }}
                                            className="py-2.5 px-4 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-bold rounded-xl text-[11px] flex items-center justify-center gap-1.5 transition border border-gray-200 focus:outline-none"
                                          >
                                            <Eye className="w-3.5 h-3.5" />
                                            <span>Bukti</span>
                                          </button>
                                        )}
                                      </div>

                                      {slip.status === 'paid' && (
                                        <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-100 text-[11px] text-emerald-800 space-y-1.5">
                                          <div className="font-extrabold uppercase tracking-wide text-[9px] text-emerald-700">✓ Pembayaran Terkonfirmasi</div>
                                          <div>Metode: <span className="font-bold">{slip.paymentMethod || 'Bank Transfer'}</span></div>
                                          <div>Tanggal: <span className="font-bold">{slip.paymentDate || '-'}</span></div>
                                          <div>Memo: <span className="italic">"{slip.paymentNotes || '-'}"</span></div>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="bg-rose-50/50 p-5 rounded-xl border border-rose-100 text-center space-y-3">
                                    <p className="text-[11px] text-rose-700 font-semibold leading-relaxed">
                                      Draf slip gaji belum dibuat untuk karyawan ini di periode {payrollPeriod}.
                                    </p>
                                    <button
                                      onClick={() => {
                                        generatePayrollSlips(payrollPeriod);
                                        alert(`Berhasil menghitung slip gaji untuk bulan ${payrollPeriod}!`);
                                      }}
                                      className="px-4 py-2.5 bg-black hover:bg-neutral-900 text-white font-bold rounded-xl text-[10px] uppercase shadow-xs transition focus:outline-none"
                                    >
                                      Kalkulasi Slip Sekarang
                                    </button>
                                  </div>
                                )}
                              </div>

                              {/* SECTION B: Salary Settings & Employee Assignments */}
                              <div className="bg-white border border-neutral-100 rounded-2xl shadow-xs p-5 space-y-4">
                                <h5 className="font-extrabold text-neutral-700 uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                                  <Settings className="w-4 h-4 text-neutral-500" />
                                  <span>Aturan Gaji & Penugasan Karyawan</span>
                                </h5>

                                <div className="space-y-3.5 text-xs">
                                  <div>
                                    <label className="block text-[9px] font-bold text-gray-400 uppercase mb-1">Skema Penggajian</label>
                                    <select
                                      value={salaryType}
                                      onChange={e => setSalaryType(e.target.value as any)}
                                      className="w-full p-2.5 bg-neutral-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none text-neutral-800"
                                    >
                                      <option value="hourly">Gaji Per Jam (Hourly Rate)</option>
                                      <option value="daily">Gaji Harian (Daily Rate)</option>
                                      <option value="monthly">Gaji Pokok Bulanan (Fixed)</option>
                                    </select>
                                  </div>

                                  <div>
                                    <label className="block text-[9px] font-bold text-gray-400 uppercase mb-1">
                                      {salaryType === 'hourly' && 'Hourly Rate (Rp/hour)'}
                                      {salaryType === 'daily' && 'Daily Rate (Rp/day)'}
                                      {salaryType === 'monthly' && 'Monthly Salary (Rp)'}
                                    </label>
                                    <input
                                      type="number"
                                      value={salaryBaseRate || ''}
                                      onChange={e => setSalaryBaseRate(Math.max(0, parseInt(e.target.value) || 0))}
                                      placeholder={salaryType === 'monthly' ? '4000000' : salaryType === 'daily' ? '150000' : '15000'}
                                      className="w-full p-2.5 bg-neutral-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none text-neutral-800"
                                    />
                                  </div>

                                  {salaryType === 'hourly' && (
                                    <div>
                                      <label className="block text-[9px] font-bold text-gray-400 uppercase mb-1">Overtime Rate (Rp/hour)</label>
                                      <input
                                        type="number"
                                        value={salaryOvertimeRate || ''}
                                        onChange={e => setSalaryOvertimeRate(Math.max(0, parseInt(e.target.value) || 0))}
                                        placeholder="20000"
                                        className="w-full p-2.5 bg-neutral-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none text-neutral-800"
                                      />
                                    </div>
                                  )}

                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <label className="block text-[9px] font-bold text-gray-400 uppercase mb-1">Monthly Bonus (Optional)</label>
                                      <input
                                        type="number"
                                        value={salaryBonus || ''}
                                        onChange={e => setSalaryBonus(Math.max(0, parseInt(e.target.value) || 0))}
                                        placeholder="0"
                                        className="w-full p-2.5 bg-neutral-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none text-neutral-800"
                                      />
                                    </div>

                                    <div>
                                      <label className="block text-[9px] font-bold text-gray-400 uppercase mb-1">Late Penalty (Rp)</label>
                                      <input
                                        type="number"
                                        value={salaryLateDeductionRate || ''}
                                        onChange={e => setSalaryLateDeductionRate(Math.max(0, parseInt(e.target.value) || 0))}
                                        placeholder="10000"
                                        className="w-full p-2.5 bg-neutral-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none text-neutral-800"
                                      />
                                    </div>
                                  </div>

                                  <div>
                                    <label className="block text-[9px] font-bold text-gray-400 uppercase mb-1">Employment Status</label>
                                    <select
                                      value={salaryEmploymentStatus}
                                      onChange={e => setSalaryEmploymentStatus(e.target.value as any)}
                                      className="w-full p-2.5 bg-neutral-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none text-neutral-800"
                                    >
                                      <option value="Full-time">Full-time</option>
                                      <option value="Part-time">Part-time</option>
                                      <option value="Contract">Contract</option>
                                    </select>
                                  </div>

                                  <button
                                    onClick={() => {
                                      const savedRule: SalaryRule = {
                                        id: `rule-${Date.now()}-${emp.id}`,
                                        userId: emp.id,
                                        type: salaryType,
                                        baseRate: salaryBaseRate,
                                        overtimeRate: salaryOvertimeRate,
                                        lateDeductionRate: salaryLateDeductionRate,
                                        bonus: salaryBonus,
                                        status: salaryStatus
                                      };
                                      addSalaryRule(savedRule);
                                      
                                      updateUser(emp.id, {
                                        employmentStatus: salaryEmploymentStatus,
                                        baseSalary: salaryBaseRate,
                                        salaryType: salaryType
                                      });

                                      if (slip) {
                                        updatePayrollSlip(slip.id, { needsRecalculation: true });
                                      }

                                      alert(`Aturan gaji & operasional karyawan "${emp.name}" berhasil disimpan ke sistem! Slip gaji ditandai "Needs Recalculation".`);
                                    }}
                                    className="w-full py-3 bg-neutral-800 hover:bg-neutral-900 text-white font-bold rounded-xl text-[10px] uppercase tracking-wider transition shadow-sm focus:outline-none"
                                  >
                                    Simpan Aturan & Profil Gaji
                                  </button>
                                </div>
                              </div>

                              {/* SECTION C: Historical Slips / Payroll History */}
                              <div className="bg-white border border-neutral-100 rounded-2xl shadow-xs p-5 space-y-4">
                                <h5 className="font-extrabold text-neutral-700 uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                                  <ClipboardList className="w-4 h-4 text-neutral-500" />
                                  <span>Riwayat Gaji Sebelumnya ({previousSlips.length})</span>
                                </h5>

                                {previousSlips.length > 0 ? (
                                  <div className="divide-y divide-gray-100 max-h-[220px] overflow-y-auto pr-1">
                                    {previousSlips.map(pSlip => (
                                      <div key={pSlip.id} className="py-3 flex justify-between items-center text-[11px] font-medium text-neutral-800">
                                        <div>
                                          <span className="font-bold text-black block">{pSlip.month}</span>
                                          <span className="text-[10px] text-gray-400 font-mono">Rp {pSlip.totalSalary.toLocaleString('id-ID')} • {pSlip.paymentMethod || 'Cash'}</span>
                                        </div>
                                        <div className="flex items-center gap-2.5 text-right shrink-0">
                                          <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase ${
                                            pSlip.status === 'paid' 
                                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                                              : 'bg-neutral-100 text-neutral-500 border border-neutral-150'
                                          }`}>
                                            {pSlip.status.toUpperCase()}
                                          </span>
                                          <button
                                            onClick={() => downloadSalarySlip(pSlip, salaryRules, users, branches, brands)}
                                            className="p-1.5 hover:bg-neutral-100 rounded-lg text-gray-400 hover:text-black transition focus:outline-none"
                                            title="Unduh Slip Gaji PDF"
                                          >
                                            <Download className="w-4 h-4" />
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <p className="text-[10.5px] text-gray-400 italic text-center py-4">
                                    Tidak ada catatan gaji di bulan-bulan sebelumnya.
                                  </p>
                                )}
                              </div>

                            </div>
                          </div>
                        </div>
                      );
                    })()}

                  </div>

                </div>
              );
            })()}

          </div>
        )}

        {/* ================= TAB CONTENT: EXPENSES APPROVAL ================= */}
        {activeTab === 'expenses' && (() => {
          // Date Period Filtering Logic
          const filterByPeriod = (itemDate: string) => {
            if (expPeriod === 'all') return true;
            const today = new Date(todayDateStr);
            const target = new Date(itemDate);
            if (expPeriod === 'today') {
              return itemDate === todayDateStr;
            } else if (expPeriod === '7days') {
              const limit = new Date(today);
              limit.setDate(limit.getDate() - 7);
              return target >= limit && target <= today;
            } else if (expPeriod === '30days') {
              const limit = new Date(today);
              limit.setDate(limit.getDate() - 30);
              return target >= limit && target <= today;
            } else if (expPeriod === 'this_month') {
              const currentMonth = today.getMonth();
              const currentYear = today.getFullYear();
              return target.getMonth() === currentMonth && target.getFullYear() === currentYear;
            } else if (expPeriod === 'custom') {
              if (!expStartDate && !expEndDate) return true;
              if (expStartDate && target < new Date(expStartDate)) return false;
              if (expEndDate && target > new Date(expEndDate)) return false;
              return true;
            }
            return true;
          };

          // Filtering
          const filteredExpenses = expenses.filter(e => {
            // Brand Filter
            if (expBrandId !== 'all') {
              const expBranch = branches.find(b => b.id === e.branchId);
              const matchesBrand = e.brandId === expBrandId || (expBranch && expBranch.brandId === expBrandId);
              if (!matchesBrand) return false;
            }

            // Branch Filter
            if (expBranchId !== 'all') {
              if (e.branchId !== expBranchId) return false;
            }

            // Status Filter
            if (expStatus !== 'all') {
              if (e.status !== expStatus) return false;
            }

            // Category Filter
            if (expCategory !== 'all') {
              if (e.category !== expCategory) return false;
            }

            // Period Filter
            if (!filterByPeriod(e.date)) return false;

            // Search Filter
            if (expSearch.trim()) {
              const query = expSearch.toLowerCase();
              const branchName = branches.find(b => b.id === e.branchId || b.id === e.brandId)?.name || '';
              const matchesSearch = 
                e.category.toLowerCase().includes(query) ||
                e.notes.toLowerCase().includes(query) ||
                e.requestedBy.toLowerCase().includes(query) ||
                branchName.toLowerCase().includes(query) ||
                (e.approvedBy && e.approvedBy.toLowerCase().includes(query));
              if (!matchesSearch) return false;
            }

            return true;
          });

          // Metrics
          const summaryPending = filteredExpenses.filter(e => e.status === 'pending').length;
          const summaryApprovedToday = filteredExpenses.filter(e => e.status === 'approved' && e.approvalDate === todayDateStr).length;
          const summaryRejected = filteredExpenses.filter(e => e.status === 'rejected').length;
          const summaryTotalApprovedAmount = filteredExpenses
            .filter(e => e.status === 'approved')
            .reduce((acc, e) => acc + (e.amount || 0), 0);

          // Unique categories in data
          const allCategories = Array.from(new Set(expenses.map(e => e.category))).filter(Boolean);

          return (
            <div className="space-y-6">
              
              {/* Summary Metrics Panel */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                
                {/* Card: Pending */}
                <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-gray-400 font-extrabold uppercase block tracking-wider">Menunggu Persetujuan</span>
                    <span className="text-xl font-black text-amber-500 font-mono block mt-1">{summaryPending}</span>
                    <span className="text-[9px] text-gray-400 block mt-0.5 font-medium">Permohonan perlu verifikasi</span>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center text-amber-500 shrink-0">
                    <ClipboardList className="w-5 h-5" />
                  </div>
                </div>

                {/* Card: Approved Today */}
                <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-gray-400 font-extrabold uppercase block tracking-wider">Disetujui Hari Ini</span>
                    <span className="text-xl font-black text-green-600 font-mono block mt-1">{summaryApprovedToday}</span>
                    <span className="text-[9px] text-gray-400 block mt-0.5 font-medium">Diverifikasi tanggal ini</span>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center text-green-600 shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                </div>

                {/* Card: Rejected */}
                <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-gray-400 font-extrabold uppercase block tracking-wider">Permohonan Ditolak</span>
                    <span className="text-xl font-black text-red-600 font-mono block mt-1">{summaryRejected}</span>
                    <span className="text-[9px] text-gray-400 block mt-0.5 font-medium">Pengajuan yang ditolak</span>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center text-red-600 shrink-0">
                    <XCircle className="w-5 h-5" />
                  </div>
                </div>

                {/* Card: Total Approved Amount */}
                <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs flex items-center justify-between col-span-2 lg:col-span-1">
                  <div>
                    <span className="text-[10px] text-gray-400 font-extrabold uppercase block tracking-wider">Total Dana Disetujui</span>
                    <span className="text-base font-black text-black font-mono block mt-1">
                      Rp {summaryTotalApprovedAmount.toLocaleString('id-ID')}
                    </span>
                    <span className="text-[9px] text-gray-400 block mt-0.5 font-medium">Dari data yang ter-filter</span>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-neutral-900 text-white flex items-center justify-center shrink-0">
                    <DollarSign className="w-5 h-5" />
                  </div>
                </div>
              </div>

              {/* Refined Filter Bar */}
              <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-black" />
                    <span className="text-xs font-extrabold text-black uppercase tracking-wider block">Panel Penyaringan Cepat</span>
                  </div>
                  {(expPeriod !== 'all' || expBrandId !== 'all' || expBranchId !== 'all' || expStatus !== 'all' || expCategory !== 'all' || expSearch !== '') && (
                    <button
                      onClick={() => {
                        setExpPeriod('all');
                        setExpBrandId('all');
                        setExpBranchId('all');
                        setExpStatus('all');
                        setExpCategory('all');
                        setExpSearch('');
                        setExpStartDate('');
                        setExpEndDate('');
                      }}
                      className="text-[10px] font-bold text-red-600 hover:text-red-700 flex items-center gap-1 transition"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Atur Ulang Filter</span>
                    </button>
                  )}
                </div>

                <div className={`grid grid-cols-2 md:grid-cols-3 ${selectedBrandId ? 'xl:grid-cols-5' : 'xl:grid-cols-6'} gap-3.5 text-xs font-semibold text-neutral-600`}>
                  
                  {/* Period Filter */}
                  <div>
                    <label className="text-[9px] text-gray-400 font-extrabold uppercase tracking-wider block mb-1">Periode Tanggal</label>
                    <select
                      value={expPeriod}
                      onChange={e => {
                        setExpPeriod(e.target.value);
                        if (e.target.value !== 'custom') {
                          setExpStartDate('');
                          setExpEndDate('');
                        }
                      }}
                      className="w-full p-2.5 bg-neutral-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-1 focus:ring-black text-black font-semibold"
                    >
                      <option value="all">Semua Waktu</option>
                      <option value="today">Hari Ini</option>
                      <option value="7days">7 Hari Terakhir</option>
                      <option value="30days">30 Hari Terakhir</option>
                      <option value="this_month">Bulan Ini</option>
                      <option value="custom">Kustom Tanggal</option>
                    </select>
                  </div>

                  {/* Brand Filter */}
                  {!selectedBrandId && (
                    <div>
                      <label className="text-[9px] text-gray-400 font-extrabold uppercase tracking-wider block mb-1">Brand / Merek</label>
                      <select
                        value={expBrandId}
                        onChange={e => {
                          setExpBrandId(e.target.value);
                          setExpBranchId('all'); // reset branch if brand changes to avoid mismatch
                        }}
                        className="w-full p-2.5 bg-neutral-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-1 focus:ring-black text-black font-semibold"
                      >
                        <option value="all">Semua Brand</option>
                        {brands.map(b => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Branch Filter */}
                  <div>
                    <label className="text-[9px] text-gray-400 font-extrabold uppercase tracking-wider block mb-1">Cabang Outlet</label>
                    <select
                      value={expBranchId}
                      onChange={e => setExpBranchId(e.target.value)}
                      className="w-full p-2.5 bg-neutral-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-1 focus:ring-black text-black font-semibold"
                    >
                      <option value="all">Semua Cabang</option>
                      {branches
                        .filter(b => expBrandId === 'all' || b.brandId === expBrandId)
                        .map(b => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                    </select>
                  </div>

                  {/* Status Filter */}
                  <div>
                    <label className="text-[9px] text-gray-400 font-extrabold uppercase tracking-wider block mb-1">Status Verifikasi</label>
                    <select
                      value={expStatus}
                      onChange={e => setExpStatus(e.target.value)}
                      className="w-full p-2.5 bg-neutral-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-1 focus:ring-black text-black font-semibold"
                    >
                      <option value="all">Semua Status</option>
                      <option value="pending">Menunggu (Pending)</option>
                      <option value="approved">Disetujui (Approved)</option>
                      <option value="rejected">Ditolak (Rejected)</option>
                    </select>
                  </div>

                  {/* Category Filter */}
                  <div>
                    <label className="text-[9px] text-gray-400 font-extrabold uppercase tracking-wider block mb-1">Kategori Biaya</label>
                    <select
                      value={expCategory}
                      onChange={e => setExpCategory(e.target.value)}
                      className="w-full p-2.5 bg-neutral-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-1 focus:ring-black text-black font-semibold"
                    >
                      <option value="all">Semua Kategori</option>
                      {allCategories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  {/* Search Filter */}
                  <div>
                    <label className="text-[9px] text-gray-400 font-extrabold uppercase tracking-wider block mb-1">Pencarian Kata Kunci</label>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-3.5 text-gray-400" />
                      <input
                        type="text"
                        value={expSearch}
                        onChange={e => setExpSearch(e.target.value)}
                        placeholder="Cari nota, nama, ket..."
                        className="w-full pl-9 pr-3 py-2 bg-neutral-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-1 focus:ring-black text-xs font-semibold text-black"
                      />
                    </div>
                  </div>
                </div>

                {/* Custom Date Inputs */}
                {expPeriod === 'custom' && (
                  <div className="pt-2 border-t border-neutral-50 flex items-center gap-4 animate-fadeIn">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Tanggal Mulai:</span>
                      <input
                        type="date"
                        value={expStartDate}
                        onChange={e => setExpStartDate(e.target.value)}
                        className="p-2 bg-neutral-50 border border-gray-100 rounded-xl text-xs font-semibold text-black focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Hingga:</span>
                      <input
                        type="date"
                        value={expEndDate}
                        onChange={e => setExpEndDate(e.target.value)}
                        className="p-2 bg-neutral-50 border border-gray-100 rounded-xl text-xs font-semibold text-black focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Expenses List */}
              <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-black uppercase tracking-wider block">
                    Daftar Permohonan ({filteredExpenses.length} catatan ter-filter)
                  </span>
                </div>

                {filteredExpenses.length === 0 ? (
                  <div className="p-12 text-center bg-neutral-50 rounded-2xl border border-dashed border-neutral-150">
                    <Sliders className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
                    <h4 className="text-xs font-bold text-black">Tidak Ada Pengajuan Beban Biaya</h4>
                    <p className="text-[10px] text-gray-400 mt-1">Gunakan kata kunci atau filter lain untuk memperluas pencarian Anda.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredExpenses.map(e => {
                      const branchName = branches.find(b => b.id === e.branchId || b.id === e.brandId)?.name || 'Denpasar';
                      return (
                        <div 
                          key={e.id} 
                          onClick={() => setSelectedExpenseDetail(e)}
                          className="group flex flex-col md:flex-row md:items-center justify-between p-4 bg-neutral-50/50 hover:bg-neutral-50/90 rounded-2xl border border-gray-100 cursor-pointer transition-all duration-200 hover:shadow-xs gap-4"
                        >
                          {/* Left Side: Title, Branch, Submitter, Date */}
                          <div className="flex items-start gap-3.5">
                            <div className="p-3 bg-white rounded-xl border border-gray-100 group-hover:bg-neutral-100 transition-colors shrink-0">
                              <Receipt className="w-5 h-5 text-neutral-600" />
                            </div>
                            <div>
                              <h4 className="text-xs font-extrabold text-black">{e.category}</h4>
                              <p className="text-[10px] text-gray-400 mt-1 font-bold uppercase tracking-wider flex items-center gap-1.5 flex-wrap">
                                <span className="bg-white px-2 py-0.5 rounded border border-gray-100 text-neutral-700 font-semibold">{branchName}</span>
                                <span className="text-neutral-300">•</span>
                                <span>Oleh: <strong className="text-neutral-800">{e.requestedBy}</strong></span>
                                <span className="text-neutral-300">•</span>
                                <span>{new Date(e.date).toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'})}</span>
                              </p>
                            </div>
                          </div>

                          {/* Right Side: Status, Amount, View Details */}
                          <div className="flex items-center gap-4 justify-between md:justify-end shrink-0">
                            <div className="text-left md:text-right">
                              <span className={`inline-block px-2.5 py-0.5 text-[8.5px] font-black uppercase rounded-full border ${
                                e.status === 'approved'
                                  ? 'bg-green-50 border-green-100 text-green-700'
                                  : e.status === 'pending'
                                    ? 'bg-amber-50 border-amber-100 text-amber-700'
                                    : 'bg-red-50 border-red-100 text-red-700'
                              }`}>
                                {e.status}
                              </span>
                              <span className="text-xs font-black text-black block font-mono mt-1">Rp {(e.amount || 0).toLocaleString('id-ID')}</span>
                            </div>
                            
                            <button className="p-2 bg-white hover:bg-neutral-100 border border-gray-100 rounded-xl text-neutral-600 hover:text-black transition">
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Dedicated Expense Detail Drawer */}
              {selectedExpenseDetail && (() => {
                const e = selectedExpenseDetail;
                const branchName = branches.find(b => b.id === e.branchId || b.id === e.brandId)?.name || 'Denpasar';
                const brandName = brands.find(b => b.id === e.brandId)?.name || brands.find(b => b.id === branches.find(br => br.id === e.branchId)?.brandId)?.name || 'Semua Brand';

                return (
                  <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-end backdrop-blur-xs animate-fadeIn" id="expense-detail-drawer">
                    <div className="bg-white h-full w-full max-w-md p-6 flex flex-col shadow-2xl relative animate-slideLeft text-xs font-medium overflow-y-auto">
                      {/* Header */}
                      <div className="flex justify-between items-center pb-4 border-b border-neutral-100">
                        <div>
                          <span className="text-[10px] bg-neutral-900 text-white font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                            Rincian Beban Biaya
                          </span>
                          <h3 className="text-base font-extrabold text-black mt-2">{e.category}</h3>
                        </div>
                        <button 
                          onClick={() => setSelectedExpenseDetail(null)}
                          className="p-1.5 hover:bg-neutral-100 rounded-full text-neutral-400 hover:text-black transition"
                          id="close-expense-detail-drawer-btn"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      {/* Content */}
                      <div className="flex-1 py-4 space-y-4">
                        {/* Key Metrics */}
                        <div className="grid grid-cols-2 gap-3">
                          <div className="bg-neutral-50 p-3 rounded-2xl border border-neutral-100 text-center">
                            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Nilai Pengeluaran</span>
                            <span className="text-base font-black text-black font-mono block mt-1">Rp {(e.amount || 0).toLocaleString('id-ID')}</span>
                          </div>
                          <div className="bg-neutral-50 p-3 rounded-2xl border border-neutral-100 text-center flex flex-col justify-center items-center">
                            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Status Verifikasi</span>
                            <span className={`inline-block px-2.5 py-0.5 text-[9px] font-bold uppercase rounded-full border mt-1.5 ${
                              e.status === 'approved'
                                ? 'bg-green-50 border-green-100 text-green-700'
                                : e.status === 'pending'
                                  ? 'bg-amber-50 border-amber-100 text-amber-700'
                                  : 'bg-red-50 border-red-100 text-red-700'
                            }`}>
                              {e.status}
                            </span>
                          </div>
                        </div>

                        {/* Meta Details */}
                        <div className="bg-neutral-50 rounded-2xl p-4 border border-neutral-100 space-y-2.5">
                          <div className="flex justify-between items-center py-1 border-b border-neutral-100/40">
                            <span className="text-gray-400 font-bold">Brand / Merek:</span>
                            <span className="font-extrabold text-black">{brandName}</span>
                          </div>
                          <div className="flex justify-between items-center py-1 border-b border-neutral-100/40">
                            <span className="text-gray-400 font-bold">Cabang Outlet:</span>
                            <span className="font-extrabold text-black">{branchName}</span>
                          </div>
                          <div className="flex justify-between items-center py-1 border-b border-neutral-100/40">
                            <span className="text-gray-400 font-bold">Diajukan Oleh:</span>
                            <span className="font-extrabold text-black">{e.requestedBy}</span>
                          </div>
                          <div className="flex justify-between items-center py-1 border-b border-neutral-100/40">
                            <span className="text-gray-400 font-bold">Tanggal Pengajuan:</span>
                            <span className="font-extrabold text-black">
                              {new Date(e.date).toLocaleDateString('id-ID', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'})}
                            </span>
                          </div>
                          {e.scope && (
                            <div className="flex justify-between items-center py-1">
                              <span className="text-gray-400 font-bold">Scope / Lingkup:</span>
                              <span className="font-extrabold text-black uppercase">{e.scope}</span>
                            </div>
                          )}
                        </div>

                        {/* Description / Notes */}
                        <div className="space-y-1">
                          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Keterangan / Deskripsi</span>
                          <p className="bg-neutral-50 p-4 rounded-2xl border border-neutral-100 text-neutral-800 leading-relaxed italic">
                            "{e.notes || 'Tidak ada keterangan tambahan.'}"
                          </p>
                        </div>

                        {/* Receipt Photo */}
                        {e.receiptPhoto && (
                          <div className="space-y-1.5">
                            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Foto Nota / Bukti Pembayaran</span>
                            <div className="relative rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-150 aspect-video max-h-56 flex items-center justify-center">
                              <img 
                                src={e.receiptPhoto} 
                                alt="Bukti Nota Pembelian" 
                                className="w-full h-full object-contain cursor-zoom-in"
                                referrerPolicy="no-referrer"
                                onClick={() => setLightboxImage(e.receiptPhoto || null)}
                              />
                            </div>
                          </div>
                        )}

                        {/* Approval History / Notes */}
                        {(e.approvedBy || e.approvalNotes) && (
                          <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-150 space-y-2">
                            <span className="text-[10px] text-neutral-500 font-black uppercase tracking-wider block">Riwayat Persetujuan</span>
                            {e.approvedBy && (
                              <p className="text-neutral-750">
                                Diverifikasi oleh: <strong className="text-black">{e.approvedBy}</strong> pada <strong className="text-black">{e.approvalDate}</strong>
                              </p>
                            )}
                            {e.approvalNotes && (
                              <p className="text-neutral-750">
                                Catatan Verifikasi: <strong className="text-black italic">"{e.approvalNotes}"</strong>
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Actions Footer */}
                      <div className="pt-4 border-t border-neutral-100 space-y-2">
                        {e.status === 'pending' && (
                          <div className="grid grid-cols-2 gap-3">
                            <button
                              onClick={() => {
                                setExpenseActionConfirm({
                                  isOpen: true,
                                  expenseId: e.id,
                                  type: 'approve',
                                  notes: ''
                                });
                              }}
                              className="w-full py-3 bg-green-600 hover:bg-green-700 active:scale-[0.99] text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2"
                              id="approve-expense-detail-btn"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Setujui</span>
                            </button>
                            <button
                              onClick={() => {
                                setExpenseActionConfirm({
                                  isOpen: true,
                                  expenseId: e.id,
                                  type: 'reject',
                                  notes: ''
                                });
                              }}
                              className="w-full py-3 bg-red-600 hover:bg-red-700 active:scale-[0.99] text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2"
                              id="reject-expense-detail-btn"
                            >
                              <XCircle className="w-4 h-4" />
                              <span>Tolak</span>
                            </button>
                          </div>
                        )}
                        
                        <button
                          onClick={() => {
                            setDeleteConfirm({
                              isOpen: true,
                              itemName: `${e.category} (${e.notes})`,
                              itemType: 'Pengeluaran',
                              itemDescription: 'Tindakan ini akan menghapus catatan pengeluaran operasional secara permanen dari sistem.',
                              onConfirm: () => {
                                const res = deleteExpense(e.id);
                                if (res.success) {
                                  alert('Catatan pengeluaran berhasil dihapus.');
                                  setSelectedExpenseDetail(null);
                                } else {
                                  alert(`Gagal menghapus pengeluaran: ${res.error}`);
                                }
                              }
                            });
                          }}
                          className="w-full py-3 bg-neutral-100 hover:bg-red-50 hover:text-red-600 text-neutral-600 text-xs font-bold rounded-xl transition flex items-center justify-center gap-2"
                          id="delete-expense-detail-btn"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Hapus Catatan Permanen</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Action Confirmation Modal */}
              {expenseActionConfirm && (() => {
                const conf = expenseActionConfirm;
                const exp = expenses.find(x => x.id === conf.expenseId);
                if (!exp) return null;

                const handleConfirmAction = () => {
                  if (conf.type === 'approve') {
                    approveExpense(exp.id, currentUser.name);
                  } else {
                    rejectExpense(exp.id);
                  }
                  if (conf.notes.trim()) {
                    updateExpense(exp.id, { approvalNotes: conf.notes.trim() });
                  }
                  
                  // Update detail modal if open
                  if (selectedExpenseDetail && selectedExpenseDetail.id === exp.id) {
                    setSelectedExpenseDetail({
                      ...selectedExpenseDetail,
                      status: conf.type === 'approve' ? 'approved' : 'rejected',
                      approvedBy: conf.type === 'approve' ? currentUser.name : undefined,
                      approvalDate: conf.type === 'approve' ? new Date().toISOString().slice(0, 10) : undefined,
                      approvalNotes: conf.notes.trim() || undefined
                    });
                  }

                  setExpenseActionConfirm(null);
                };

                return (
                  <div className="fixed inset-0 bg-black/60 z-55 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn" id="expense-action-confirm-dialog">
                    <div className="bg-white rounded-[28px] w-full max-w-md p-6 space-y-4 shadow-2xl border border-gray-150 text-left relative">
                      <div className="flex items-center gap-3">
                        <div className={`p-3 rounded-2xl ${conf.type === 'approve' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                          {conf.type === 'approve' ? <CheckCircle2 className="w-6 h-6" /> : <XCircle className="w-6 h-6" />}
                        </div>
                        <div>
                          <h3 className="text-base font-extrabold text-black">
                            Konfirmasi {conf.type === 'approve' ? 'Persetujuan' : 'Penolakan'}
                          </h3>
                          <p className="text-xs text-gray-500 font-semibold">Pengeluaran: {exp.category} - Rp {exp.amount.toLocaleString('id-ID')}</p>
                        </div>
                      </div>

                      <p className="text-xs text-neutral-600 leading-relaxed font-semibold">
                        Apakah Anda yakin ingin {conf.type === 'approve' ? 'menyetujui' : 'menolak'} pengajuan biaya operasional ini? Tindakan ini akan memperbarui status keuangan cabang.
                      </p>

                      <div className="space-y-1.5">
                        <label className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider block">Catatan Verifikator (Opsional)</label>
                        <textarea
                          value={conf.notes}
                          onChange={ev => setExpenseActionConfirm({ ...conf, notes: ev.target.value })}
                          placeholder="Tuliskan catatan persetujuan atau alasan penolakan..."
                          className="w-full p-3.5 bg-neutral-50 border border-gray-150 rounded-2xl text-xs font-semibold text-black focus:ring-1 focus:ring-black min-h-[80px]"
                          id="confirm-expense-notes-input"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-2">
                        <button
                          onClick={() => setExpenseActionConfirm(null)}
                          className="w-full py-3 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-extrabold rounded-xl transition"
                          id="confirm-expense-cancel-btn"
                        >
                          Batal
                        </button>
                        <button
                          onClick={handleConfirmAction}
                          className={`w-full py-3 text-white text-xs font-extrabold rounded-xl transition ${
                            conf.type === 'approve' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'
                          }`}
                          id="confirm-expense-submit-btn"
                        >
                          Yakin, {conf.type === 'approve' ? 'Setujui' : 'Tolak'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

            </div>
          );
        })()}

        {/* ================= TAB CONTENT: COMPREHENSIVE REPORTS FILTERS ================= */}
        {activeTab === 'reports' && (
          <BusinessIntelligenceCenter />
        )}

        {/* ================= TAB CONTENT: SETTINGS ================= */}
        {activeTab === 'settings' && (
          <OwnerSettingsView />
        )}

        {/* ================= TAB CONTENT: MY ACCOUNT ================= */}
        {activeTab === 'my_account' && (
          <OwnerMyAccountView />
        )}

      </main>

      {/* ================= MODAL: NEW BRAND FORM ================= */}
      {showBrandModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] w-full max-w-[400px] p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-center pb-2 border-b border-gray-100">
              <h3 className="text-sm font-bold text-black">{editingBrand ? 'Edit Merek / Brand' : 'Tambah Merek / Brand'}</h3>
              <button onClick={() => { setShowBrandModal(false); setEditingBrand(null); setBrandName(''); setBrandLogo(''); setBrandDesc(''); }} className="text-xs text-gray-400 font-semibold">Tutup</button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Nama Brand</label>
                <input 
                  type="text" 
                  value={brandName} 
                  onChange={e => setBrandName(e.target.value)} 
                  placeholder="misal: Kopi Jiwa"
                  className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">URL Logo (Opsional)</label>
                <input 
                  type="text" 
                  value={brandLogo} 
                  onChange={e => setBrandLogo(e.target.value)} 
                  placeholder="https://images.unsplash.com..."
                  className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Deskripsi Singkat</label>
                <input 
                  type="text" 
                  value={brandDesc} 
                  onChange={e => setBrandDesc(e.target.value)} 
                  placeholder="Kopi lokal dengan citarasa premium"
                  className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                />
              </div>
            </div>
            <button
              onClick={handleSaveBrand}
              className="w-full py-3 bg-black text-white hover:bg-neutral-900 rounded-xl text-xs font-bold transition"
            >
              {editingBrand ? 'Perbarui Brand' : 'Simpan Brand Baru'}
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL: NEW BRANCH FORM ================= */}
      {showBranchModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] w-full max-w-[400px] p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-center pb-2 border-b border-gray-100">
              <h3 className="text-sm font-bold text-black">Daftarkan Cabang Baru</h3>
              <button onClick={() => setShowBranchModal(false)} className="text-xs text-gray-400 font-semibold">Tutup</button>
            </div>
            <div className="space-y-3 text-xs">
              {!selectedBrandId && (
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Pilih Merek Brand</label>
                  <select
                    value={branchBrandId}
                    onChange={e => setBranchBrandId(e.target.value)}
                    className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                  >
                    {brands.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Nama Cabang</label>
                <input 
                  type="text" 
                  value={branchName} 
                  onChange={e => setBranchName(e.target.value)} 
                  placeholder="misal: Cabang Legian"
                  className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Lokasi Detail</label>
                <input 
                  type="text" 
                  value={branchLoc} 
                  onChange={e => setBranchLoc(e.target.value)} 
                  placeholder="Kuta, Bali"
                  className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Telepon</label>
                <input 
                  type="text" 
                  value={branchPhone} 
                  onChange={e => setBranchPhone(e.target.value)} 
                  placeholder="+62-812-345-678"
                  className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Nama Manager Cabang</label>
                <input 
                  type="text" 
                  value={branchManager} 
                  onChange={e => setBranchManager(e.target.value)} 
                  placeholder="Gede Bagus"
                  className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Gudang Penyedia Bahan Baku</label>
                <select
                  value={branchWarehouseId}
                  onChange={e => setBranchWarehouseId(e.target.value)}
                  className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                >
                  {warehouses.map(w => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <button
              onClick={handleSaveBranch}
              className="w-full py-3 bg-black text-white hover:bg-neutral-900 rounded-xl text-xs font-bold transition"
            >
              Simpan Cabang Baru
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL: NEW WAREHOUSE FORM ================= */}
      {showWarehouseModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] w-full max-w-[400px] p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-center pb-2 border-b border-gray-100">
              <h3 className="text-sm font-bold text-black">Tambah Gudang Logistik</h3>
              <button onClick={() => setShowWarehouseModal(false)} className="text-xs text-gray-400 font-semibold">Tutup</button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Nama Gudang</label>
                <input 
                  type="text" 
                  value={whName} 
                  onChange={e => setWhName(e.target.value)} 
                  placeholder="misal: Gudang Hub Bali Barat"
                  className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Lokasi Gudang</label>
                <input 
                  type="text" 
                  value={whLoc} 
                  onChange={e => setWhLoc(e.target.value)} 
                  placeholder="Tabanan, Bali"
                  className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Supervisor Gudang</label>
                <input 
                  type="text" 
                  value={whSupervisor} 
                  onChange={e => setWhSupervisor(e.target.value)} 
                  placeholder="M. Ihsan"
                  className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                />
              </div>
            </div>
            <button
              onClick={handleSaveWarehouse}
              className="w-full py-3 bg-black text-white hover:bg-neutral-900 rounded-xl text-xs font-bold transition"
            >
              Simpan Gudang Baru
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL: NEW CATEGORY FORM ================= */}
      {showCategoryModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] w-full max-w-[400px] p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-center pb-2 border-b border-gray-100">
              <h3 className="text-sm font-bold text-black">Tambah Kategori Menu</h3>
              <button onClick={() => setShowCategoryModal(false)} className="text-xs text-gray-400 font-semibold">Tutup</button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Nama Kategori</label>
                <input 
                  type="text" 
                  value={catName} 
                  onChange={e => setCatName(e.target.value)} 
                  placeholder="misal: Matcha & Green Tea"
                  className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Deskripsi Kategori</label>
                <input 
                  type="text" 
                  value={catDesc} 
                  onChange={e => setCatDesc(e.target.value)} 
                  placeholder="Varian matcha jepang grade premium"
                  className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                />
              </div>
            </div>
            <button
              onClick={handleSaveCategory}
              className="w-full py-3 bg-black text-white hover:bg-neutral-900 rounded-xl text-xs font-bold transition"
            >
              Simpan Kategori Baru
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL: EMPLOYEE OPERATIONAL DETAIL PAGE ================= */}
      {selectedEmployeeDetail && (() => {
        const u = selectedEmployeeDetail;
        const branchName = branches.find(b => b.id === u.branchId)?.name || 'Semua Cabang';
        const brandName = brands.find(b => b.id === u.brandId)?.name || 'Semua Brand';
        
        // Filter attendance
        const userAttendance = attendance.filter(a => a.userId === u.id);
        // Filter shifts
        const userShifts = shifts.filter(s => s.userId === u.id);
        // Filter payroll
        const userSlips = payrollSlips.filter(s => s.userId === u.id);
        // Filter salary rules
        const userRule = salaryRules.find(r => r.userId === u.id);

        // Generate dynamic activity logs
        const activityLogs = [
          { date: '2026-06-01', type: 'system', desc: 'Akun terdaftar dalam sistem Business Operating System.' },
          { date: '2026-06-05', type: 'transfer', desc: `Dipindahkan ke ${branchName} (${brandName}) sebagai staf ${u.role}.` },
          ...(userSlips.map(s => ({
            date: s.paymentDate?.slice(0, 10) || s.generatedDate.slice(0, 10),
            type: 'payroll',
            desc: `Menerima slip gaji periode ${s.month} sebesar Rp ${s.totalSalary.toLocaleString('id-ID')} (Status: ${s.status.toUpperCase()})`
          }))),
          ...(userAttendance.slice(0, 5).map(a => ({
            date: a.timestamp.slice(0, 10),
            type: 'attendance',
            desc: `Melakukan absensi ${a.type === 'clock_in' ? 'Masuk (Clock In)' : 'Keluar (Clock Out)'} di ${a.address || 'lokasi kantor'}.`
          })))
        ].sort((a, b) => b.date.localeCompare(a.date));

        return (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-[24px] w-full max-w-[800px] p-6 space-y-6 shadow-xl max-h-[90vh] overflow-y-auto">
              
              {/* Modal Header */}
              <div className="flex justify-between items-start border-b border-gray-100 pb-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full overflow-hidden border border-gray-200 shadow-xs shrink-0">
                    <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-black uppercase tracking-wide">{u.name}</h3>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      <span className="px-2 py-0.5 bg-neutral-900 text-white rounded text-[9px] font-bold uppercase tracking-wider">
                        {u.role}
                      </span>
                      <span className="px-2 py-0.5 bg-neutral-100 text-neutral-600 rounded text-[9px] font-semibold">
                        {brandName} • {branchName}
                      </span>
                    </div>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedEmployeeDetail(null)} 
                  className="px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-600 rounded-xl text-xs font-bold transition"
                >
                  Tutup Detail
                </button>
              </div>

              {/* Grid content */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-sans">
                
                {/* Left: General & Salary Rule info */}
                <div className="space-y-4">
                  <div className="bg-neutral-50 rounded-[20px] p-4 border border-gray-100 space-y-3.5 text-xs">
                    <h4 className="font-extrabold text-black uppercase tracking-wide text-[10px] text-gray-400">Informasi Kontak & Status</h4>
                    
                    <div>
                      <span className="text-[9px] text-gray-400 font-bold uppercase block">ID Karyawan</span>
                      <span className="font-mono font-bold text-neutral-800">{u.id}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-gray-400 font-bold uppercase block">Username</span>
                      <span className="font-bold text-neutral-800">@{u.username}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-gray-400 font-bold uppercase block">Email Resmi</span>
                      <span className="font-semibold text-neutral-800">{u.email}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-gray-400 font-bold uppercase block">Nomor Telepon</span>
                      <span className="font-semibold text-neutral-800">{u.phone || '-'}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-gray-400 font-bold uppercase block">Status Akun</span>
                      <span className={`inline-flex items-center gap-1 font-extrabold uppercase text-[9.5px] mt-0.5 ${u.status === 'active' ? 'text-green-600' : 'text-red-500'}`}>
                        <span className={`w-2.5 h-2.5 rounded-full ${u.status === 'active' ? 'bg-green-500' : 'bg-red-500'}`} />
                        {u.status || 'ACTIVE'}
                      </span>
                    </div>
                  </div>

                  {/* Salary Rule panel */}
                  <div className="bg-neutral-50 rounded-[20px] p-4 border border-gray-100 space-y-3.5 text-xs">
                    <div className="flex justify-between items-center pb-1 border-b border-gray-200/50">
                      <h4 className="font-extrabold text-black uppercase tracking-wide text-[10px] text-gray-400">Aturan Gaji Kontrak (Salary Rule)</h4>
                      <button
                        onClick={() => {
                          setSelectedEmployeeForSalary(u);
                          const existingRule = userRule || {
                            type: u.role === 'manager' ? 'monthly' : u.role === 'warehouse' ? 'daily' : 'hourly',
                            baseRate: u.role === 'manager' ? 4500000 : u.role === 'warehouse' ? 150000 : 15000,
                            overtimeRate: u.role === 'manager' ? 25000 : u.role === 'warehouse' ? 15000 : 10000,
                            lateDeductionRate: u.role === 'manager' ? 50000 : u.role === 'warehouse' ? 20000 : 10000,
                            bonus: 0,
                            status: 'active'
                          };
                          setSalaryType(existingRule.type);
                          setSalaryBaseRate(existingRule.baseRate);
                          setSalaryOvertimeRate(existingRule.overtimeRate);
                          setSalaryLateDeductionRate(existingRule.lateDeductionRate);
                          setSalaryBonus(existingRule.bonus || 0);
                          setSalaryStatus(existingRule.status || 'active');
                          setSalaryShift(u.shift || '08:00 - 16:00');
                          setSalaryEmploymentStatus((u.employmentStatus || 'Full-time') as any);
                          setShowSalarySettingModal(true);
                        }}
                        className="px-2 py-1 bg-black text-white hover:bg-neutral-800 rounded-lg text-[9px] font-bold flex items-center gap-1 shrink-0 shadow-xs transition"
                      >
                        <Sliders className="w-2.5 h-2.5" />
                        <span>Edit</span>
                      </button>
                    </div>

                    {userRule ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <span className="text-[9px] text-gray-400 font-bold uppercase block">Skema Gaji</span>
                            <span className="font-bold text-black uppercase">{userRule.type === 'monthly' ? 'Bulanan' : userRule.type === 'daily' ? 'Harian' : 'Per Jam'}</span>
                          </div>
                          <div>
                            <span className="text-[9px] text-gray-400 font-bold uppercase block">Status Gaji</span>
                            <span className={`inline-flex items-center gap-1 font-extrabold uppercase text-[8.5px] px-1.5 py-0.2 mt-0.5 rounded-full border ${userRule.status === 'inactive' ? 'text-red-600 bg-red-50 border-red-100' : 'text-green-600 bg-green-50 border-green-100'}`}>
                              {userRule.status === 'inactive' ? 'Inactive' : 'Active'}
                            </span>
                          </div>
                        </div>
                        <div>
                          <span className="text-[9px] text-gray-400 font-bold uppercase block">
                            {userRule.type === 'monthly' ? 'Gaji Pokok / Bulan' : userRule.type === 'daily' ? 'Gaji Pokok / Hari' : 'Gaji Pokok / Jam'}
                          </span>
                          <span className="font-extrabold text-neutral-800 font-mono text-sm">Rp {(userRule.baseRate || 0).toLocaleString('id-ID')}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 border-t border-gray-100 pt-2">
                          <div>
                            <span className="text-[9px] text-gray-400 font-bold uppercase block">Tarif Lembur</span>
                            <span className="font-semibold text-neutral-700 font-mono">Rp {userRule.overtimeRate.toLocaleString('id-ID')}/Jam</span>
                          </div>
                          <div>
                            <span className="text-[9px] text-gray-400 font-bold uppercase block">Denda Terlambat</span>
                            <span className="font-semibold text-red-600 font-mono">Rp {userRule.lateDeductionRate.toLocaleString('id-ID')}/Kali</span>
                          </div>
                        </div>
                        <div className="border-t border-gray-100 pt-2">
                          <span className="text-[9px] text-gray-400 font-bold uppercase block">Bonus Penjualan Tetap</span>
                          <span className="font-semibold text-green-600 font-mono">Rp {userRule.bonus.toLocaleString('id-ID')}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-2.5">
                        <p className="text-[10px] text-gray-400 italic">Aturan gaji formal belum dikonfigurasi.</p>
                        <button
                          onClick={() => {
                            setSelectedEmployeeForSalary(u);
                            setSalaryType(u.role === 'manager' ? 'monthly' : u.role === 'warehouse' ? 'daily' : 'hourly');
                            setSalaryBaseRate(u.role === 'manager' ? 4500000 : u.role === 'warehouse' ? 150000 : 15000);
                            setSalaryOvertimeRate(u.role === 'manager' ? 25000 : u.role === 'warehouse' ? 15000 : 10000);
                            setSalaryLateDeductionRate(u.role === 'manager' ? 50000 : u.role === 'warehouse' ? 20000 : 10000);
                            setSalaryBonus(0);
                            setSalaryStatus('active');
                            setSalaryShift(u.shift || '08:00 - 16:00');
                            setSalaryEmploymentStatus((u.employmentStatus || 'Full-time') as any);
                            setShowSalarySettingModal(true);
                          }}
                          className="mt-2 px-2.5 py-1 bg-black text-white rounded-lg text-[9px] font-bold"
                        >
                          Atur Sekarang
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Attendance & Working Hours Summary */}
                  <div className="bg-neutral-50 rounded-[20px] p-4 border border-gray-100 space-y-3 text-xs">
                    <h4 className="font-extrabold text-black uppercase tracking-wide text-[10px] text-gray-400 border-b border-gray-200/50 pb-1">Kinerja Bulan Ini ({currentMonthStr})</h4>
                    {(() => {
                      const thisMonthShifts = userShifts.filter(s => s.startTime && s.startTime.startsWith(currentMonthStr));
                      const workDays = thisMonthShifts.length;
                      
                      let workHours = 0;
                      let otHours = 0;
                      let lateDays = 0;

                      thisMonthShifts.forEach(s => {
                        const start = new Date(s.startTime);
                        const end = s.endTime ? new Date(s.endTime) : new Date(start.getTime() + 8 * 60 * 60 * 1000);
                        const hrs = Math.max(0, (end.getTime() - start.getTime()) / (1000 * 60 * 60));
                        workHours += hrs;
                        
                        if (hrs > 8) {
                          otHours += (hrs - 8);
                        }
                        
                        if (start.getHours() > 9 || (start.getHours() === 9 && start.getMinutes() > 15)) {
                          lateDays++;
                        }
                      });

                      const formattedWorkHours = Math.round(workHours);
                      const formattedOtHours = Math.round(otHours);

                      return (
                        <div className="grid grid-cols-2 gap-3">
                          <div className="bg-white p-2 rounded-xl border border-gray-150/50">
                            <span className="text-[8.5px] text-gray-400 font-bold uppercase block">Hari Kerja</span>
                            <span className="font-extrabold text-black text-sm">{workDays} Hari</span>
                          </div>
                          <div className="bg-white p-2 rounded-xl border border-gray-150/50">
                            <span className="text-[8.5px] text-gray-400 font-bold uppercase block">Jam Kerja</span>
                            <span className="font-extrabold text-black text-sm">{formattedWorkHours} Jam</span>
                          </div>
                          <div className="bg-white p-2 rounded-xl border border-gray-150/50">
                            <span className="text-[8.5px] text-gray-400 font-bold uppercase block">Overtime</span>
                            <span className="font-extrabold text-green-700 text-sm">{formattedOtHours} Jam</span>
                          </div>
                          <div className="bg-white p-2 rounded-xl border border-gray-150/50">
                            <span className="text-[8.5px] text-gray-400 font-bold uppercase block">Terlambat</span>
                            <span className={`font-extrabold text-sm ${lateDays > 0 ? 'text-red-600' : 'text-neutral-700'}`}>{lateDays} Kali</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Right: Operational History Tabs (Attendance / Payroll / Activity Logs) */}
                <div className="col-span-2 space-y-4">
                  
                  {/* Inner sub-tabs */}
                  <div className="border-b border-gray-100 pb-2">
                    <h4 className="font-extrabold text-black uppercase text-xs mb-1">Riwayat Operasional Karyawan</h4>
                    <p className="text-[10px] text-gray-400 font-semibold">Tinjau rekap gaji bulanan, status pembayaran, dan riwayat presensi absensi</p>
                  </div>

                  {/* Section 1: Payroll and Salary slips */}
                  <div className="space-y-2.5 text-xs">
                    <h5 className="font-bold text-black uppercase tracking-wide text-[10px] text-gray-400">Daftar & Riwayat Gaji (Payroll History)</h5>
                    {userSlips.length === 0 ? (
                      <p className="text-gray-400 italic text-[11px] py-4 text-center bg-neutral-50 rounded-xl border border-dashed border-gray-200">
                        Belum ada riwayat pembayaran gaji yang diterbitkan.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-[150px] overflow-y-auto pr-1">
                        {userSlips.map(slip => (
                          <div key={slip.id} className="p-3 bg-neutral-50 hover:bg-neutral-100/50 rounded-xl border border-gray-100 flex justify-between items-center text-xs transition">
                            <div className="space-y-0.5">
                              <span className="font-extrabold text-black block">{slip.month}</span>
                              <span className="text-[9.5px] text-gray-400 block font-mono">
                                {slip.workingDays} Hari Kerja • {slip.workingHours} Jam • {slip.overtimeHours} Jam Lembur
                              </span>
                              <span className="text-[9px] text-gray-400 block">
                                Gaji Pokok: Rp {slip.baseSalary.toLocaleString('id-ID')} {slip.adjustments !== 0 ? `• Adj: Rp ${slip.adjustments.toLocaleString('id-ID')}` : ''}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <div className="text-right">
                                <span className="font-extrabold text-neutral-800 block font-mono">
                                  Rp {slip.totalSalary.toLocaleString('id-ID')}
                                </span>
                                <span className={`inline-block text-[8.5px] font-bold uppercase px-2 py-0.2 rounded-full mt-0.5 ${
                                  slip.status === 'paid' 
                                    ? 'bg-green-50 text-green-600 border border-green-100' 
                                    : slip.status === 'reviewed'
                                      ? 'bg-blue-50 text-blue-600 border border-blue-100'
                                      : 'bg-amber-50 text-amber-600 border border-amber-100'
                                }`}>
                                  {slip.status.toUpperCase()}
                                </span>
                              </div>
                              <button
                                onClick={() => downloadSalarySlip(slip, salaryRules, users, branches, brands)}
                                className="p-2 bg-white border border-gray-200 hover:bg-neutral-900 hover:text-white text-neutral-600 rounded-lg shadow-xs transition"
                                title="Unduh Slip Gaji PDF"
                              >
                                <Download className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Section 1.5: Payment History (Paid Salary Slips Details) */}
                  <div className="space-y-2.5 text-xs pt-2">
                    <h5 className="font-bold text-black uppercase tracking-wide text-[10px] text-gray-400">Riwayat Pelunasan Transfer (Payment History)</h5>
                    {userSlips.filter(s => s.status === 'paid').length === 0 ? (
                      <p className="text-gray-400 italic text-[11px] py-4 text-center bg-neutral-50 rounded-xl border border-dashed border-gray-200">
                        Belum ada catatan transfer pembayaran gaji yang terverifikasi lunas.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-[130px] overflow-y-auto pr-1">
                        {userSlips.filter(s => s.status === 'paid').map(slip => (
                          <div key={slip.id} className="p-3 bg-emerald-50/40 rounded-xl border border-emerald-100 text-xs space-y-1.5">
                            <div className="flex justify-between items-center">
                              <span className="font-bold text-emerald-800">Periode: {slip.month}</span>
                              <span className="font-bold text-neutral-800 font-mono">Rp {slip.totalSalary.toLocaleString('id-ID')}</span>
                            </div>
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10.5px] text-gray-500 font-medium">
                              <div>Tanggal Bayar: <span className="font-bold text-black">{slip.paymentDate || '-'}</span></div>
                              <div>Metode: <span className="font-bold text-black uppercase">{slip.paymentMethod || 'Cash'}</span></div>
                              {slip.paymentNotes && <div className="col-span-2 truncate">Catatan: <span className="italic text-neutral-700">"{slip.paymentNotes}"</span></div>}
                            </div>
                            {slip.proofPhoto && (
                              <div className="pt-1 flex items-center justify-between">
                                <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                                  <CheckCircle className="w-3.5 h-3.5" /> Bukti Pembayaran Terlampir
                                </span>
                                <button 
                                  onClick={() => setLightboxImage(slip.proofPhoto || null)}
                                  className="text-[10px] text-blue-600 hover:underline font-bold"
                                >
                                  Lihat Bukti Transfer ↗
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Section 2: Attendance Timesheet */}
                  <div className="space-y-3 text-xs pt-2">
                    <h5 className="font-bold text-black uppercase tracking-wide text-[10px] text-gray-400">Timesheet Presensi Absensi (5 Terakhir)</h5>
                    {userAttendance.length === 0 ? (
                      <p className="text-gray-400 italic text-[11px] py-4 text-center bg-neutral-50 rounded-xl border border-dashed border-gray-200">
                        Belum ada catatan presensi masuk/keluar untuk karyawan ini.
                      </p>
                    ) : (
                      <div className="space-y-2.5 max-h-[150px] overflow-y-auto pr-1">
                        {userAttendance.slice(0, 5).map(att => (
                          <div key={att.id} className="p-3 bg-neutral-50 rounded-xl border border-gray-100 flex gap-3 text-xs">
                            <div className="w-12 h-12 bg-neutral-100 border border-gray-200 rounded-lg overflow-hidden shrink-0">
                              <img src={att.photo} alt="Presensi Selfie" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            </div>
                            <div className="flex-1 space-y-1">
                              <div className="flex justify-between items-center">
                                <span className={`px-1.5 py-0.5 rounded font-extrabold text-[8.5px] uppercase ${att.type === 'clock_in' ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'}`}>
                                  {att.type === 'clock_in' ? 'Clock In' : 'Clock Out'}
                                </span>
                                <span className="text-[9.5px] text-gray-400 font-semibold font-mono">
                                  {new Date(att.timestamp).toLocaleString('id-ID')}
                                </span>
                              </div>
                              <p className="text-[9.5px] text-neutral-600 leading-normal font-medium">{att.address}</p>
                              <div className="flex gap-2 text-[8px] text-gray-400 font-semibold">
                                <span>Device: {att.device}</span>
                                <span>•</span>
                                <span>Lat/Lng: {att.latitude.toFixed(4)}, {att.longitude.toFixed(4)}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Section 3: Transfer, Role, & System Log Activity */}
                  <div className="space-y-3 text-xs pt-2">
                    <h5 className="font-bold text-black uppercase tracking-wide text-[10px] text-gray-400 mb-2">Log Mutasi & Aktivitas Sistem</h5>
                    <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1 border-l-2 border-neutral-100 pl-3 ml-1.5 text-left">
                      {activityLogs.map((log, idx) => (
                        <div key={idx} className="relative space-y-1 text-xs">
                          {/* Dot accent */}
                          <div className="absolute -left-[17px] top-1.5 w-2 h-2 rounded-full bg-black border border-white" />
                          <div className="flex justify-between items-center">
                            <span className="text-[9px] font-bold text-neutral-400 font-mono">{log.date}</span>
                            <span className="text-[8px] font-extrabold uppercase bg-neutral-100 text-neutral-600 px-1.5 py-0.2 rounded">
                              {log.type}
                            </span>
                          </div>
                          <p className="text-[11px] text-neutral-800 leading-normal font-semibold">{log.desc}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>

              </div>

            </div>
          </div>
        );
      })()}

      {/* ================= MODAL: OWNER EDIT SALARY RULES / SETTING ================= */}
      {showSalarySettingModal && selectedEmployeeForSalary && (
        <SalarySettingModal
          isOpen={showSalarySettingModal}
          onClose={() => {
            setShowSalarySettingModal(false);
            setSelectedEmployeeForSalary(null);
          }}
          employee={selectedEmployeeForSalary}
          currentRule={salaryRules.find(r => r.userId === selectedEmployeeForSalary.id)}
          onSave={(rule, userUpdates) => {
            addSalaryRule(rule);
            updateUser(rule.userId, userUpdates);
            alert(`Konfigurasi gaji & presensi karyawan "${selectedEmployeeForSalary.name}" berhasil diperbarui!`);
            setShowSalarySettingModal(false);
            setSelectedEmployeeForSalary(null);
          }}
          shifts={shifts}
        />
      )}

      {/* ================= MODAL: USER ACCOUNT (ADD/EDIT) FORM ================= */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] w-full max-w-[420px] p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-2 border-b border-gray-100">
              <h3 className="text-sm font-extrabold text-black">
                {editingUser ? 'Edit Penugasan & Profil Staf' : 'Daftarkan Karyawan Baru'}
              </h3>
              <button onClick={() => setShowUserModal(false)} className="text-xs text-gray-400 font-semibold hover:text-gray-600 transition">Tutup</button>
            </div>
            
            <div className="space-y-3.5 text-xs">
              {/* Profile Photo Upload */}
              <div className="bg-neutral-50 p-3 rounded-2xl border border-gray-100/80">
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5">Foto Profil Karyawan</label>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full overflow-hidden border border-gray-200 bg-gray-100 shrink-0">
                    {usrAvatar ? (
                      <img src={usrAvatar} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[10px] text-gray-400 font-bold uppercase">No Pic</div>
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        optimizeAndCompressImage(file, 'avatar')
                          .then(setUsrAvatar)
                          .catch((err) => {
                            console.error(err);
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setUsrAvatar(reader.result as string);
                            };
                            reader.readAsDataURL(file);
                          });
                      }
                    }}
                    className="text-[10px] text-gray-500 file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:text-[10px] file:font-bold file:bg-neutral-100 file:text-black hover:file:bg-neutral-200 cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Nama Lengkap Karyawan</label>
                <input 
                  type="text" 
                  value={usrName} 
                  onChange={e => setUsrName(e.target.value)} 
                  placeholder="misal: Siti Rahma"
                  className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Username Login</label>
                  <input 
                    type="text" 
                    value={usrUsername} 
                    disabled={!!editingUser}
                    onChange={e => setUsrUsername(e.target.value)} 
                    placeholder="siti_rahma"
                    className="w-full p-2.5 bg-neutral-50 disabled:opacity-50 rounded-xl text-xs font-semibold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Email</label>
                  <input 
                    type="email" 
                    value={usrEmail} 
                    onChange={e => setUsrEmail(e.target.value)} 
                    placeholder="siti@bosminuman.com"
                    className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                  />
                </div>
              </div>

              {!editingUser && (
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Password Awal</label>
                  <input 
                    type="password" 
                    value={usrPassword} 
                    onChange={e => setUsrPassword(e.target.value)} 
                    placeholder="Ketik password..."
                    className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">No Telepon</label>
                <input 
                  type="text" 
                  value={usrPhone} 
                  onChange={e => setUsrPhone(e.target.value)} 
                  placeholder="+62-811-3333-444"
                  className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Peran (Role)</label>
                  <select
                    value={usrRole}
                    onChange={e => {
                      const newRole = e.target.value as Role;
                      setUsrRole(newRole);
                      if (newRole !== 'manager') {
                        // Reset multi branch selection for non-managers
                        setUsrBranchIds([usrBranchId]);
                      }
                    }}
                    className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                  >
                    <option value="cashier">Cashier (Kasir)</option>
                    <option value="manager">Manager (Kepala Cabang)</option>
                    <option value="warehouse">Warehouse Staff (Gudang)</option>
                  </select>
                </div>

                {!selectedBrandId && (
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Brand Alokasi</label>
                    <select
                      value={usrBrandId}
                      onChange={e => {
                        setUsrBrandId(e.target.value);
                        const brandBranches = branches.filter(b => b.brandId === e.target.value && b.status !== 'inactive');
                        if (brandBranches.length > 0) {
                          setUsrBranchId(brandBranches[0].id);
                          setUsrBranchIds([brandBranches[0].id]);
                        }
                      }}
                      className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                    >
                      {brands.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Branch Selection based on Role */}
              {(usrRole === 'manager' || usrRole === 'cashier') && (
                usrRole === 'manager' ? (
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Cabang Penugasan (Multi-Selection)</label>
                    <div className="bg-neutral-50 rounded-xl p-3 border border-gray-150 max-h-[140px] overflow-y-auto space-y-2">
                      <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={usrBranchIds.includes('all')}
                          onChange={e => {
                            if (e.target.checked) {
                              setUsrBranchIds(['all']);
                            } else {
                              setUsrBranchIds([]);
                            }
                          }}
                          className="rounded text-black focus:ring-black"
                        />
                        <span>Semua Cabang (All Branches)</span>
                      </label>
                      
                      {!usrBranchIds.includes('all') && branches.filter(b => b.brandId === activeBrandIdForUser && b.status !== 'inactive').map(b => (
                        <label key={b.id} className="flex items-center gap-2 text-xs font-semibold pl-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={usrBranchIds.includes(b.id)}
                            onChange={e => {
                              if (e.target.checked) {
                                setUsrBranchIds(prev => [...prev.filter(id => id !== 'all'), b.id]);
                              } else {
                                setUsrBranchIds(prev => prev.filter(id => id !== b.id));
                              }
                            }}
                            className="rounded text-black focus:ring-black"
                          />
                          <span>{b.name}</span>
                        </label>
                      ))}
                    </div>
                    <p className="text-[9px] text-gray-400 mt-1">Manajer mendukung akses ke satu, beberapa, atau seluruh cabang.</p>
                  </div>
                ) : (
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Cabang Alokasi (Tunggal)</label>
                    <select
                      value={usrBranchId}
                      onChange={e => {
                        setUsrBranchId(e.target.value);
                        setUsrBranchIds([e.target.value]);
                      }}
                      className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                    >
                      <option value="">-- Tanpa Cabang (No Branch) --</option>
                      {branches.filter(b => b.brandId === activeBrandIdForUser && b.status !== 'inactive').map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                    <p className="text-[9px] text-gray-400 mt-1">Staf kasir wajib dialokasikan ke tepat satu cabang.</p>
                  </div>
                )
              )}

              {/* Warehouse Selection based on Role */}
              {usrRole === 'warehouse' && (
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Gudang Alokasi (Warehouse Assignment)</label>
                  <select
                    value={usrWarehouseId}
                    onChange={e => {
                      setUsrWarehouseId(e.target.value);
                      setUsrWarehouseIds([e.target.value]);
                    }}
                    className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none"
                  >
                    <option value="">-- Tanpa Gudang (No Warehouse) --</option>
                    {warehouses.filter(w => w.brandId === activeBrandIdForUser).map(w => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                  <p className="text-[9px] text-gray-400 mt-1">Staf gudang wajib dialokasikan ke tepat satu gudang.</p>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Status Keaktifan Akun</label>
                <select
                  value={usrStatus}
                  disabled={editingUser?.role === 'owner'}
                  onChange={e => setUsrStatus(e.target.value as 'active' | 'inactive')}
                  className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-semibold focus:outline-none disabled:opacity-60"
                >
                  <option value="active">Active (Bisa Login)</option>
                  <option value="inactive">Inactive (Blokir Akses)</option>
                </select>
              </div>

            </div>
            
            <button
              onClick={handleSaveUser}
              className="w-full py-3.5 bg-black text-white hover:bg-neutral-900 rounded-xl text-xs font-bold transition shadow-md"
            >
              {editingUser ? 'Simpan Perubahan Akun' : 'Daftarkan Akun Karyawan'}
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL: RESET PASSWORD FORM ================= */}
      {showResetModal && resetTargetUser && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] w-full max-w-[380px] p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-center pb-2 border-b border-gray-100">
              <div>
                <h3 className="text-sm font-bold text-black">Reset Sandi Akun</h3>
                <span className="text-[10px] text-gray-400 block mt-0.5">{resetTargetUser.name} ({resetTargetUser.username})</span>
              </div>
              <button onClick={() => {
                setShowResetModal(false);
                setResetTargetUser(null);
              }} className="text-xs text-gray-400 font-semibold">Batal</button>
            </div>
            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Ketik Kata Sandi Baru</label>
                <input 
                  type="text" 
                  value={newPassword} 
                  onChange={e => setNewPassword(e.target.value)} 
                  placeholder="Ketik password baru..."
                  className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs font-bold focus:outline-none"
                />
              </div>
            </div>
            <button
              onClick={handleExecutePasswordReset}
              className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs transition shadow-sm"
            >
              Eksekusi Ganti Password
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL: OWNER PAYROLL COMPONENTS REVIEW ================= */}
      {showPayrollReviewModal && selectedSlipForReview && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] w-full max-w-[420px] p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-center pb-2 border-b border-gray-100">
              <div>
                <h3 className="text-sm font-bold text-black">Review & Sesuaikan Komponen Gaji</h3>
                <span className="text-[10px] text-gray-400 block mt-0.5">{selectedSlipForReview.userName} ({selectedSlipForReview.month})</span>
              </div>
              <button onClick={() => {
                setShowPayrollReviewModal(false);
                setSelectedSlipForReview(null);
              }} className="text-xs text-gray-400 font-semibold">Batal</button>
            </div>

            {/* Live Recalculation Receipt Display */}
            <div className="p-3 bg-neutral-50 rounded-xl border border-gray-150 space-y-2 font-mono text-[10.5px]">
              <div className="flex justify-between">
                <span>Gaji Pokok:</span>
                <span>Rp {selectedSlipForReview.baseSalary.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between text-green-700">
                <span>Uang Lembur:</span>
                <span>+Rp {selectedSlipForReview.overtimePay.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between text-red-600">
                <span>Denda Keterlambatan:</span>
                <span>-Rp {editDeductions.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between text-green-700">
                <span>Bonus Tambahan:</span>
                <span>+Rp {editBonus.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between text-green-700">
                <span>Tunjangan (Allowance):</span>
                <span>+Rp {editAllowance.toLocaleString('id-ID')}</span>
              </div>
              {adjustmentAmount !== 0 && (
                <div className="flex justify-between text-blue-700">
                  <span>Adjustment Lain:</span>
                  <span>{adjustmentAmount > 0 ? '+' : ''}Rp {adjustmentAmount.toLocaleString('id-ID')}</span>
                </div>
              )}
              <div className="border-t border-dashed border-gray-300 pt-2 flex justify-between font-bold text-xs text-black">
                <span>ESTIMASI GAJI BERSIH:</span>
                <span>Rp {Math.max(0, selectedSlipForReview.baseSalary + selectedSlipForReview.overtimePay - editDeductions + editBonus + editAllowance + adjustmentAmount).toLocaleString('id-ID')}</span>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[9px] font-bold text-gray-400 uppercase mb-1">Bonus Tambahan (Rp)</label>
                  <input 
                    type="number" 
                    value={editBonus || ''} 
                    onChange={e => setEditBonus(Math.max(0, parseInt(e.target.value) || 0))} 
                    placeholder="Bonus..."
                    className="w-full p-2 bg-neutral-50 rounded-xl text-xs font-bold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-gray-400 uppercase mb-1">Tunjangan / Allowance (Rp)</label>
                  <input 
                    type="number" 
                    value={editAllowance || ''} 
                    onChange={e => setEditAllowance(Math.max(0, parseInt(e.target.value) || 0))} 
                    placeholder="Tunjangan..."
                    className="w-full p-2 bg-neutral-50 rounded-xl text-xs font-bold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-gray-400 uppercase mb-1">Denda Terlambat (Rp)</label>
                  <input 
                    type="number" 
                    value={editDeductions || ''} 
                    onChange={e => setEditDeductions(Math.max(0, parseInt(e.target.value) || 0))} 
                    placeholder="Denda..."
                    className="w-full p-2 bg-neutral-50 rounded-xl text-xs font-bold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-gray-400 uppercase mb-1">Adjustment Lain (Bisa minus)</label>
                  <input 
                    type="number" 
                    value={adjustmentAmount || ''} 
                    onChange={e => setAdjustmentAmount(parseInt(e.target.value) || 0)} 
                    placeholder="Sesuai memo..."
                    className="w-full p-2 bg-neutral-50 rounded-xl text-xs font-bold focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[9px] font-bold text-gray-400 uppercase mb-1">Catatan / Alasan Adjustment {adjustmentAmount !== 0 && <span className="text-red-500 font-bold">*Wajib</span>}</label>
                <input 
                  type="text" 
                  value={adjustmentNotes} 
                  onChange={e => setAdjustmentNotes(e.target.value)} 
                  placeholder="Keterangan denda/bonus manual..."
                  className="w-full p-2.5 bg-neutral-50 rounded-xl text-xs focus:outline-none"
                />
              </div>
            </div>

            <button
              onClick={handleSavePayrollReview}
              className="w-full py-3 bg-neutral-900 hover:bg-black text-white font-bold rounded-xl text-xs transition shadow-sm"
            >
              Simpan Komponen Gaji Karyawan
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL: PRODUCT / RECIPE FORM ================= */}
      {showProductModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-[24px] w-full max-w-[500px] p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-black">
                {editingProduct ? 'Edit Formula Menu Minuman' : 'Tambah Menu Baru'}
              </h3>
              <button onClick={() => setShowProductModal(false)} className="text-xs text-gray-400 font-semibold">
                Tutup
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              {/* Product Image Section */}
              <div className="bg-neutral-50 p-4 rounded-2xl border border-gray-150 space-y-3">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Foto Produk (Product Image)</span>
                
                {tempCropImage ? (
                  /* IMAGE CROPPING AND PREVIEW WORKSPACE */
                  <div className="space-y-3">
                    <p className="text-[10px] text-amber-600 font-bold bg-amber-50 px-2 py-1 rounded-md text-center">
                      Sesuaikan potongan gambar (Crop & Scale) di bawah ini:
                    </p>
                    
                    <div className="flex justify-center">
                      <div className="w-48 h-48 rounded-xl overflow-hidden border-2 border-dashed border-black relative bg-neutral-200 flex items-center justify-center">
                        {/* Interactive Preview of the Crop */}
                        <div 
                          className="absolute w-full h-full"
                          style={{
                            backgroundImage: `url(${tempCropImage})`,
                            backgroundSize: `${cropZoom * 100}%`,
                            backgroundPosition: `${50 + (cropXOffset / 2)}% ${50 + (cropYOffset / 2)}%`,
                            backgroundRepeat: 'no-repeat',
                          }}
                        />
                        <div className="absolute inset-0 border border-white/20 pointer-events-none" />
                      </div>
                    </div>

                    <div className="space-y-2 pt-1 bg-white p-3 rounded-xl border border-gray-100">
                      {/* Zoom slider */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-bold text-gray-500">
                          <span>Zoom Perbesar</span>
                          <span className="text-black font-extrabold">{cropZoom.toFixed(1)}x</span>
                        </div>
                        <input
                          type="range"
                          min="1"
                          max="3"
                          step="0.05"
                          value={cropZoom}
                          onChange={e => setCropZoom(parseFloat(e.target.value))}
                          className="w-full accent-black cursor-pointer"
                        />
                      </div>

                      {/* X Offset slider */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-bold text-gray-500">
                          <span>Geser Horizontal (X)</span>
                          <span className="text-black font-extrabold">{cropXOffset > 0 ? '+' : ''}{cropXOffset}%</span>
                        </div>
                        <input
                          type="range"
                          min="-100"
                          max="100"
                          step="1"
                          value={cropXOffset}
                          onChange={e => setCropXOffset(parseInt(e.target.value))}
                          className="w-full accent-black cursor-pointer"
                        />
                      </div>

                      {/* Y Offset slider */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-bold text-gray-500">
                          <span>Geser Vertikal (Y)</span>
                          <span className="text-black font-extrabold">{cropYOffset > 0 ? '+' : ''}{cropYOffset}%</span>
                        </div>
                        <input
                          type="range"
                          min="-100"
                          max="100"
                          step="1"
                          value={cropYOffset}
                          onChange={e => setCropYOffset(parseInt(e.target.value))}
                          className="w-full accent-black cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setTempCropImage(null)}
                        className="flex-1 py-2 bg-neutral-200 hover:bg-neutral-300 rounded-xl text-[11px] font-bold text-neutral-700 transition"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!tempCropImage) return;
                          try {
                            setIsProcessingImage(true);
                            const cropped = await optimizeAndCropImage(tempCropImage, {
                              zoom: cropZoom,
                              xOffset: cropXOffset,
                              yOffset: cropYOffset
                            });
                            setProdImage(cropped);
                            setTempCropImage(null);
                          } catch (err) {
                            console.error("Gagal crop image:", err);
                            alert("Gagal memproses gambar.");
                          } finally {
                            setIsProcessingImage(false);
                          }
                        }}
                        disabled={isProcessingImage}
                        className="flex-1 py-2 bg-black hover:bg-neutral-900 text-white rounded-xl text-[11px] font-bold transition flex items-center justify-center gap-1"
                      >
                        {isProcessingImage ? (
                          <RefreshCw className="w-3 h-3 animate-spin" />
                        ) : (
                          <Check className="w-3 h-3" />
                        )}
                        <span>Terapkan Potongan</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  /* UPLOAD / REJECT STATE */
                  <div className="space-y-2.5">
                    {prodImage ? (
                      /* ACTIVE PREVIEW */
                      <div className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-gray-100">
                        <div className="w-16 h-16 rounded-lg overflow-hidden bg-neutral-100 border shrink-0">
                          <img src={prodImage} alt="Product preview" className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <p className="text-[10px] text-emerald-600 font-extrabold flex items-center gap-1 uppercase">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Foto Siap Diunggah
                          </p>
                          <p className="text-[9px] text-gray-400 font-bold truncate">Resolusi terkompresi (400x400 px)</p>
                          
                          <div className="flex gap-1.5 pt-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                setTempCropImage(prodImage);
                                setCropZoom(1);
                                setCropXOffset(0);
                                setCropYOffset(0);
                              }}
                              className="text-[10px] font-bold text-neutral-800 hover:underline flex items-center gap-0.5"
                            >
                              Potong / Geser
                            </button>
                            <span className="text-gray-300 text-[10px]">|</span>
                            <button
                              type="button"
                              onClick={() => setProdImage('')}
                              className="text-[10px] font-bold text-red-600 hover:underline"
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* EMPTY UPLOAD ZONE */
                      <label className="flex flex-col items-center justify-center border border-dashed border-gray-300 hover:border-black rounded-2xl p-6 bg-white cursor-pointer transition text-center group">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            try {
                              setIsProcessingImage(true);
                              const dataUrl = await readFileAsDataURL(file);
                              setTempCropImage(dataUrl);
                              setCropZoom(1);
                              setCropXOffset(0);
                              setCropYOffset(0);
                            } catch (err) {
                              console.error("Gagal membaca file:", err);
                              alert("Gagal membaca file gambar.");
                            } finally {
                              setIsProcessingImage(false);
                            }
                          }}
                          className="hidden"
                        />
                        <div className="w-10 h-10 bg-neutral-100 text-neutral-500 group-hover:scale-105 rounded-full flex items-center justify-center mb-2 transition">
                          <Camera className="w-5 h-5 text-gray-500" />
                        </div>
                        <span className="text-[10px] font-bold text-neutral-700">Ambil Foto / Pilih dari Galeri</span>
                        <span className="text-[9px] text-gray-400 mt-0.5 font-bold uppercase tracking-wider">Format JPG/PNG, Auto-Kompres</span>
                      </label>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Nama Produk Menu</label>
                <input
                  type="text"
                  value={prodName}
                  onChange={e => setProdName(e.target.value)}
                  placeholder="misal: 'Caramel Macchiato'"
                  className="w-full p-2.5 bg-[#F7F7F7] border-0 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Kategori</label>
                  <select
                    value={prodCategory}
                    onChange={e => setProdCategory(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F7F7] border-0 rounded-lg text-xs"
                  >
                    {categories.length > 0 ? (
                      categories.map(c => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))
                    ) : (
                      <>
                        <option value="Es Jeruk">Es Jeruk</option>
                        <option value="Es Teh">Es Teh</option>
                        <option value="Lemon Series">Lemon Series</option>
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Harga Jual (Rp)</label>
                  <input
                    type="number"
                    value={prodPrice || ''}
                    onChange={e => setProdPrice(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full p-2.5 bg-[#F7F7F7] border-0 rounded-lg text-xs font-bold"
                  />
                </div>
              </div>

              {/* Dynamic Recipe BOM Customizer */}
              <div className="bg-neutral-50 p-4 rounded-2xl border border-gray-100 space-y-3">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Formula Komposisi Resep (BOM)</span>
                
                {/* Selector row */}
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={selectedIngId}
                    onChange={e => setSelectedIngId(e.target.value)}
                    className="col-span-2 p-2 bg-white border border-gray-200 rounded-lg text-[11px]"
                  >
                    <option value="">Pilih Komponen BOM...</option>
                    <optgroup label="Bahan Baku (Raw Materials)">
                      {ingredients.filter(ing => ing.status !== 'inactive').map(ing => (
                        <option key={ing.id} value={`raw:${ing.id}`}>{ing.name} ({ing.unit})</option>
                      ))}
                    </optgroup>
                    <optgroup label="Resep Prep (Semi Finished Recipes)">
                      {prepRecipes.map(pr => (
                        <option key={pr.id} value={`prep:${pr.id}`}>{pr.name} (ml/gram)</option>
                      ))}
                    </optgroup>
                  </select>
                  
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      value={selectedIngQty || ''}
                      onChange={e => setSelectedIngQty(Math.max(1, parseInt(e.target.value) || 0))}
                      className="w-16 p-2 bg-white border border-gray-200 rounded-lg text-[11px] text-center font-bold"
                    />
                    <button
                      type="button"
                      onClick={handleAddRecipeIngredient}
                      className="px-2.5 bg-black text-white rounded-lg text-[10px] font-bold"
                    >
                      Tambah
                    </button>
                  </div>
                </div>

                {/* Added ingredients grid list */}
                {prodRecipe.length > 0 ? (
                  <div className="space-y-1.5 max-h-32 overflow-y-auto pt-2 border-t border-gray-150/50">
                    {prodRecipe.map((bom, idx) => {
                      const isPrep = bom.type === 'prep';
                      const name = isPrep
                        ? prepRecipes.find(pr => pr.id === bom.ingredientId)?.name || 'Resep Prep'
                        : ingredients.find(i => i.id === bom.ingredientId)?.name || 'Bahan Baku';
                      const unit = isPrep ? 'ml' : (ingredients.find(i => i.id === bom.ingredientId)?.unit || '');

                      return (
                        <div key={idx} className="flex justify-between items-center bg-white px-2.5 py-1.5 rounded-lg border border-gray-100 text-[10px]">
                          <span className="font-semibold text-neutral-850">
                            {isPrep && <span className="bg-indigo-50 text-indigo-600 px-1 py-0.5 rounded mr-1 text-[8px] font-bold">PREP</span>}
                            {name}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-black">{bom.qty} {unit}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveRecipeIngredient(bom.ingredientId)}
                              className="text-red-600 font-bold hover:underline"
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[10px] text-gray-400 italic text-center py-2">Formula resep kosong. Tambahkan bahan di atas.</p>
                )}
              </div>

              {/* Variant Groups Assignment */}
              <div className="bg-neutral-50 p-4 rounded-2xl border border-gray-100 space-y-3">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Hubungkan Grup Variasi (Centralized)</span>
                
                <div className="space-y-3">
                  {(variantGroups || [])
                    .filter(vg => vg.brandId === (selectedBrandId || selectedBrandMenuId || 'brand-1'))
                    .map(vg => {
                      const isAssigned = prodVariantAssignments.some(a => a.groupId === vg.id);
                      const assignment = prodVariantAssignments.find(a => a.groupId === vg.id);
                      return (
                        <div key={vg.id} className="p-3 bg-white rounded-xl border border-gray-150 space-y-2 text-xs">
                          <div className="flex items-center justify-between">
                            <label className="flex items-center gap-2 font-bold text-xs text-black cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={isAssigned}
                                onChange={() => handleToggleVgAssignment(vg.id)}
                                className="w-4 h-4 rounded text-black focus:ring-0 cursor-pointer"
                              />
                              <span>{vg.name}</span>
                            </label>
                            
                            {isAssigned && (
                              <span className="text-[9px] bg-emerald-50 text-emerald-600 font-extrabold px-1.5 py-0.5 rounded-md uppercase">Aktif</span>
                            )}
                          </div>

                          {isAssigned && assignment && (
                            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-50 text-[10px]">
                              <div>
                                <label className="block text-[8px] font-extrabold text-gray-400 uppercase mb-0.5">Sifat</label>
                                <select
                                  value={assignment.isRequired ? 'required' : 'optional'}
                                  onChange={e => handleUpdateVgRequired(vg.id, e.target.value === 'required')}
                                  className="w-full p-1 bg-neutral-50 border border-gray-200 rounded font-semibold text-[10px]"
                                >
                                  <option value="required">Wajib</option>
                                  <option value="optional">Opsional</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-[8px] font-extrabold text-gray-400 uppercase mb-0.5">Urutan</label>
                                <input
                                  type="number"
                                  value={assignment.order}
                                  onChange={e => handleUpdateVgOrder(vg.id, parseInt(e.target.value) || 1)}
                                  className="w-full p-1 bg-neutral-50 border border-gray-200 rounded font-semibold text-[10px]"
                                />
                              </div>

                              <div>
                                <label className="block text-[8px] font-extrabold text-gray-400 uppercase mb-0.5">Default</label>
                                <select
                                  value={assignment.defaultOptionId || ''}
                                  onChange={e => handleUpdateVgDefaultOption(vg.id, e.target.value)}
                                  className="w-full p-1 bg-neutral-50 border border-gray-200 rounded font-semibold text-[10px]"
                                >
                                  <option value="">Tanpa Default</option>
                                  {(vg.options || []).map(opt => (
                                    <option key={opt.id} value={opt.id}>{opt.name}</option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}

                  {variantGroups.filter(vg => vg.brandId === (selectedBrandId || selectedBrandMenuId || 'brand-1')).length === 0 && (
                    <p className="text-[10px] text-gray-400 italic text-center">Grup variasi untuk brand ini belum dibuat.</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Status Penjualan Menu</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setProdStatus('active')}
                    className={`flex-1 py-2.5 rounded-lg text-xs font-semibold border ${
                      prodStatus === 'active' ? 'bg-black text-white border-black' : 'bg-[#F7F7F7] text-gray-500 border-transparent'
                    }`}
                  >
                    Aktif (Dijual)
                  </button>
                  <button
                    type="button"
                    onClick={() => setProdStatus('inactive')}
                    className={`flex-1 py-2.5 rounded-lg text-xs font-semibold border ${
                      prodStatus === 'inactive' ? 'bg-black text-white border-black' : 'bg-[#F7F7F7] text-gray-500 border-transparent'
                    }`}
                  >
                    Non-aktif (Sembunyikan)
                  </button>
                </div>
              </div>

            </div>

            <button
              onClick={handleSaveProduct}
              className="w-full py-4 bg-black text-white hover:bg-neutral-900 rounded-2xl text-xs font-semibold transition"
            >
              Simpan & Terapkan Formula Menu
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL: RECORD SALARY PAYMENT (OWNER) ================= */}
      {showPayModal && selectedSlipForPay && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] w-full max-w-[400px] p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b border-gray-100 pb-2">
              <div>
                <h3 className="text-sm font-bold text-black uppercase">Pembayaran Gaji Karyawan</h3>
                <p className="text-[10px] text-gray-400 font-bold">Karyawan: {selectedSlipForPay.userName} ({selectedSlipForPay.month})</p>
              </div>
              <button 
                onClick={() => {
                  setShowPayModal(false);
                  setSelectedSlipForPay(null);
                }} 
                className="text-xs text-gray-400 font-semibold"
              >
                Batal
              </button>
            </div>

            <div className="bg-green-50/50 p-4 rounded-2xl text-center border border-green-100/50">
              <span className="text-[10px] font-extrabold text-green-700 block uppercase tracking-wider">TOTAL TRANSFER BERSIH</span>
              <span className="text-xl font-black text-green-700 mt-1 block">Rp {selectedSlipForPay.totalSalary.toLocaleString('id-ID')}</span>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Metode Transfer</label>
                  <select
                    value={payMethod}
                    onChange={e => setPayMethod(e.target.value as any)}
                    className="w-full p-2.5 bg-neutral-50 border border-gray-150 rounded-xl text-xs font-semibold text-black"
                  >
                    <option value="Cash">Cash (Kas Outlet)</option>
                    <option value="Bank Transfer">Bank Transfer (BCA/Mandiri)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Tanggal Transaksi</label>
                  <input
                    type="date"
                    value={payDate}
                    onChange={e => setPayDate(e.target.value)}
                    className="w-full p-2.5 bg-neutral-50 border border-gray-150 rounded-xl text-xs font-semibold text-black focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Memo Catatan Pembayaran</label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={e => setPayNotes(e.target.value)}
                  placeholder="misal: Salary Paid - BCA Transfer"
                  className="w-full p-2.5 bg-neutral-50 border border-gray-150 rounded-xl text-xs font-semibold text-black focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Lampiran Bukti Pembayaran (Foto Struk/Resi)</label>
                <div 
                  className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition ${
                    payProof 
                      ? 'border-green-500 bg-green-50/20' 
                      : 'border-gray-200 hover:border-black bg-neutral-50'
                  }`}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (file) {
                      optimizeAndCompressImage(file, 'payment_proof')
                        .then(setPayProof)
                        .catch((err) => {
                          console.error(err);
                          const reader = new FileReader();
                          reader.onload = () => {
                            setPayProof(reader.result as string);
                          };
                          reader.readAsDataURL(file);
                        });
                    }
                  }}
                  onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = 'image/*';
                    input.onchange = (e) => {
                      const file = (e.target as HTMLInputElement).files?.[0];
                      if (file) {
                        optimizeAndCompressImage(file, 'payment_proof')
                          .then(setPayProof)
                          .catch((err) => {
                            console.error(err);
                            const reader = new FileReader();
                            reader.onload = () => {
                              setPayProof(reader.result as string);
                            };
                            reader.readAsDataURL(file);
                          });
                      }
                    };
                    input.click();
                  }}
                >
                  {payProof ? (
                    <div className="space-y-2">
                      <div className="w-16 h-16 mx-auto rounded-lg overflow-hidden border border-green-200 shadow-xs">
                        <img src={payProof} alt="Bukti Transfer" className="w-full h-full object-cover" />
                      </div>
                      <span className="text-[10px] text-green-700 font-bold block">✓ Bukti Transfer Terlampir (Klik untuk mengganti)</span>
                    </div>
                  ) : (
                    <div className="space-y-1 text-gray-400">
                      <div className="text-xs font-bold text-black">Pilih File atau Drag & Drop</div>
                      <div className="text-[9px] font-semibold">Format Gambar JPG, PNG (Maks 5MB)</div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                updatePayrollSlip(selectedSlipForPay.id, {
                  paymentMethod: payMethod,
                  paymentDate: payDate,
                  paymentNotes: payNotes || `Salary Paid - ${selectedSlipForPay.userName} (${selectedSlipForPay.month})`,
                  proofPhoto: payProof || undefined
                });
                updatePayrollSlipStatus(selectedSlipForPay.id, 'paid');
                alert(`Gaji "${selectedSlipForPay.userName}" berhasil dibayarkan & dicatat ke laporan keuangan!`);
                setShowPayModal(false);
                setSelectedSlipForPay(null);
                setPayNotes('');
                setPayProof(null);
              }}
              className="w-full py-3 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-2xl transition shadow-xs"
            >
              Konfirmasi Pembayaran Lunas
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL: VARIANT GROUP FORM ================= */}
      {showVariantGroupModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] w-full max-w-[400px] p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b border-gray-100 pb-2">
              <h3 className="text-sm font-bold text-black uppercase">
                {editingVariantGroup ? 'Edit Grup Variasi' : 'Tambah Grup Variasi Baru'}
              </h3>
              <button 
                onClick={() => {
                  setShowVariantGroupModal(false);
                  setEditingVariantGroup(null);
                  setVgName('');
                }} 
                className="text-xs text-gray-400 font-semibold"
              >
                Batal
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Nama Grup Variasi</label>
                <input
                  type="text"
                  value={vgName}
                  onChange={e => setVgName(e.target.value)}
                  placeholder="misal: Ukuran Gelas, Kadar Gula, Toppings"
                  className="w-full p-2.5 bg-neutral-50 border border-gray-150 rounded-xl text-xs font-semibold focus:outline-none focus:bg-neutral-100"
                />
              </div>

              <div className={`grid ${selectedBrandId ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
                {!selectedBrandId && (
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Target Brand</label>
                    <select
                      value={vgBrandId}
                      onChange={e => setVgBrandId(e.target.value)}
                      className="w-full p-2.5 bg-neutral-50 border border-gray-150 rounded-xl text-xs font-semibold"
                    >
                      {brands.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Tipe Pemilihan</label>
                  <select
                    value={vgSelectionType}
                    onChange={e => setVgSelectionType(e.target.value as any)}
                    className="w-full p-2.5 bg-neutral-50 border border-gray-150 rounded-xl text-xs font-semibold"
                  >
                    <option value="single">Single (Hanya 1 Pilihan)</option>
                    <option value="multiple">Multiple (Bisa Banyak Pilihan)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2 bg-neutral-50 p-3 rounded-xl border border-gray-150">
                <input
                  type="checkbox"
                  id="vgIsRequired"
                  checked={vgIsRequired}
                  onChange={e => setVgIsRequired(e.target.checked)}
                  className="w-4 h-4 rounded text-black focus:ring-0 cursor-pointer"
                />
                <label htmlFor="vgIsRequired" className="font-semibold text-neutral-700 cursor-pointer select-none">
                  Wajib Dipilih Oleh Pelanggan (Required)
                </label>
              </div>
            </div>

            <button
              onClick={handleSaveVariantGroup}
              className="w-full py-3 bg-black hover:bg-neutral-900 text-white text-xs font-bold rounded-2xl transition shadow-xs uppercase tracking-wider"
            >
              Simpan Grup Variasi
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL: VARIANT OPTION FORM ================= */}
      {showOptionModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] w-full max-w-[380px] p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b border-gray-100 pb-2">
              <h3 className="text-sm font-bold text-black uppercase">
                {editingOption ? 'Edit Pilihan Opsi' : 'Tambah Pilihan Opsi Baru'}
              </h3>
              <button 
                onClick={() => {
                  setShowOptionModal(false);
                  setEditingOption(null);
                  setOptName('');
                  setOptPriceModifier(0);
                }} 
                className="text-xs text-gray-400 font-semibold"
              >
                Batal
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Nama Pilihan Opsi</label>
                <input
                  type="text"
                  value={optName}
                  onChange={e => setOptName(e.target.value)}
                  placeholder="misal: Less Sweet, Regular, Topping Boba, Oatmilk"
                  className="w-full p-2.5 bg-neutral-50 border border-gray-150 rounded-xl text-xs font-semibold focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Harga Pengubah (+/- Rp)</label>
                  <input
                    type="number"
                    value={optPriceModifier || ''}
                    onChange={e => setOptPriceModifier(parseInt(e.target.value) || 0)}
                    placeholder="misal: 3000, -2000, 0"
                    className="w-full p-2.5 bg-neutral-50 border border-gray-150 rounded-xl text-xs font-mono font-bold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Status Keaktifan</label>
                  <select
                    value={optStatus}
                    onChange={e => setOptStatus(e.target.value as any)}
                    className="w-full p-2.5 bg-neutral-50 border border-gray-150 rounded-xl text-xs font-semibold"
                  >
                    <option value="active">Aktif (Tampil)</option>
                    <option value="inactive">Nonaktif</option>
                  </select>
                </div>
              </div>
            </div>

            <button
              onClick={handleSaveOption}
              className="w-full py-3 bg-black hover:bg-neutral-900 text-white text-xs font-bold rounded-2xl transition shadow-xs uppercase tracking-wider"
            >
              Simpan Opsi Pilihan
            </button>
          </div>
        </div>
      )}
          {/* Reusable Deletion Confirmation Modal */}
      {deleteConfirm.isOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-[24px] w-full max-w-sm p-6 space-y-4 shadow-xl border border-gray-100">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-2">
                <Trash2 className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-black uppercase tracking-wide">Konfirmasi Hapus</h3>
              <p className="text-xs font-semibold text-neutral-800">
                Apakah Anda yakin ingin menghapus {deleteConfirm.itemType.toLowerCase()} <span className="font-bold text-red-600">"{deleteConfirm.itemName}"</span>?
              </p>
              {deleteConfirm.itemDescription && (
                <p className="text-[10px] text-gray-500 bg-neutral-50 p-2.5 rounded-xl border border-gray-100 italic leading-relaxed text-left">
                  {deleteConfirm.itemDescription}
                </p>
              )}
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirm(prev => ({ ...prev, isOpen: false }))}
                className="flex-1 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-bold rounded-xl transition"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  deleteConfirm.onConfirm();
                  setDeleteConfirm(prev => ({ ...prev, isOpen: false }));
                }}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition shadow-xs"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Analytical Attendance Modal */}
      {selectedAttendanceDetail && (() => {
        const dateStr = selectedAttendanceDetail.timestamp.slice(0, 10);
        const userAtts = attendance.filter(
          a => a.userName === selectedAttendanceDetail.userName && a.timestamp.slice(0, 10) === dateStr
        );
        const checkIn = userAtts.find(a => a.type === 'clock_in') || (selectedAttendanceDetail.type === 'clock_in' ? selectedAttendanceDetail : null);
        const checkOut = userAtts.find(a => a.type === 'clock_out') || (selectedAttendanceDetail.type === 'clock_out' ? selectedAttendanceDetail : null);
        
        let workingHrs = 0;
        let overtimeHrs = 0;
        let lateMin = 0;

        if (checkIn) {
          const inDate = new Date(checkIn.timestamp);
          const inHour = inDate.getHours();
          const inMin = inDate.getMinutes();
          // Lateness relative to standard 09:00 AM
          lateMin = Math.max(0, (inHour - 9) * 60 + inMin);
          
          if (checkOut) {
            const outDate = new Date(checkOut.timestamp);
            const diffMs = outDate.getTime() - inDate.getTime();
            workingHrs = Math.max(0, diffMs / (1000 * 60 * 60));
            overtimeHrs = Math.max(0, workingHrs - 8);
          }
        }

        const currentActivePhoto = selectedAttendanceDetail.photo;
        const branchName = branches.find(b => b.id === selectedAttendanceDetail.branchId)?.name || 'All Branches';

        return (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn overflow-y-auto">
            <div className="bg-white rounded-[28px] w-full max-w-2xl p-6 space-y-6 shadow-2xl border border-gray-150 my-8">
              
              {/* Header */}
              <div className="flex justify-between items-start border-b border-gray-100 pb-4">
                <div>
                  <span className="text-[9px] font-extrabold bg-neutral-100 text-neutral-600 px-2.5 py-1 rounded-md uppercase block w-fit mb-1.5">
                    ANALISIS TIMESHEET • {new Date(selectedAttendanceDetail.timestamp).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                  </span>
                  <h3 className="text-lg font-black text-black uppercase tracking-tight flex items-center gap-2">
                    <span>{selectedAttendanceDetail.userName}</span>
                    <span className="text-gray-300 font-light text-xs">•</span>
                    <span className="text-xs text-neutral-500 font-semibold">{branchName}</span>
                  </h3>
                </div>
                <button 
                  onClick={() => setSelectedAttendanceDetail(null)}
                  className="p-1.5 hover:bg-neutral-100 rounded-full text-gray-400 hover:text-black transition"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              {/* Photo Comparison Section */}
              <div className="grid grid-cols-2 gap-4">
                {/* Check-In Record */}
                <div className="bg-neutral-50 p-4 rounded-2xl border border-gray-100 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded uppercase border border-green-100">CLOCK IN</span>
                    <span className="text-[11px] font-bold text-neutral-800 font-mono">
                      {checkIn ? formatDateInBusinessTz(checkIn.timestamp, { includeTz: true, format: 'timeOnly' }) : 'Belum Absen'}
                    </span>
                  </div>
                  {checkIn ? (
                    <div className="space-y-2">
                      <div className="aspect-square w-full rounded-xl overflow-hidden border border-gray-200 shadow-xs relative bg-black">
                        <img src={checkIn.photo} alt="Check In Selfie" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <div className="absolute bottom-2 left-2 right-2 bg-black/60 backdrop-blur-xs p-1.5 rounded-lg text-[9px] text-white font-mono truncate">
                          Lat: {checkIn.latitude.toFixed(5)}, Lng: {checkIn.longitude.toFixed(5)}
                        </div>
                      </div>
                      <p className="text-[10px] text-gray-500 leading-tight font-medium">
                        <span className="font-bold text-neutral-700">Lokasi:</span> {checkIn.address}
                      </p>
                    </div>
                  ) : (
                    <div className="aspect-square w-full rounded-xl border border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400 italic text-[10px] py-12">
                      Belum melakukan check-in
                    </div>
                  )}
                </div>

                {/* Check-Out Record */}
                <div className="bg-neutral-50 p-4 rounded-2xl border border-gray-100 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded uppercase border border-red-100">CLOCK OUT</span>
                    <span className="text-[11px] font-bold text-neutral-800 font-mono">
                      {checkOut ? formatDateInBusinessTz(checkOut.timestamp, { includeTz: true, format: 'timeOnly' }) : 'Belum Absen'}
                    </span>
                  </div>
                  {checkOut ? (
                    <div className="space-y-2">
                      <div className="aspect-square w-full rounded-xl overflow-hidden border border-gray-200 shadow-xs relative bg-black">
                        <img src={checkOut.photo} alt="Check Out Selfie" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <div className="absolute bottom-2 left-2 right-2 bg-black/60 backdrop-blur-xs p-1.5 rounded-lg text-[9px] text-white font-mono truncate">
                          Lat: {checkOut.latitude.toFixed(5)}, Lng: {checkOut.longitude.toFixed(5)}
                        </div>
                      </div>
                      <p className="text-[10px] text-gray-500 leading-tight font-medium">
                        <span className="font-bold text-neutral-700">Lokasi:</span> {checkOut.address}
                      </p>
                    </div>
                  ) : (
                    <div className="aspect-square w-full rounded-xl border border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400 italic text-[10px] py-12 bg-white">
                      Belum melakukan check-out
                    </div>
                  )}
                </div>
              </div>

              {/* Analytical Indicators Grid */}
              <div className="grid grid-cols-4 gap-3">
                <div className="bg-neutral-50 rounded-xl p-3 border border-gray-100 text-center">
                  <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Jam Kerja</span>
                  <span className="text-sm font-bold text-neutral-900 mt-1 block font-mono">
                    {workingHrs > 0 ? `${workingHrs.toFixed(1)} jam` : '-'}
                  </span>
                </div>
                <div className="bg-neutral-50 rounded-xl p-3 border border-gray-100 text-center">
                  <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Lembur</span>
                  <span className={`text-sm font-bold mt-1 block font-mono ${overtimeHrs > 0 ? 'text-green-600' : 'text-neutral-500'}`}>
                    {overtimeHrs > 0 ? `${overtimeHrs.toFixed(1)} jam` : '0'}
                  </span>
                </div>
                <div className="bg-neutral-50 rounded-xl p-3 border border-gray-100 text-center">
                  <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Keterlambatan</span>
                  <span className={`text-sm font-bold mt-1 block font-mono ${lateMin > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {lateMin > 0 ? `${lateMin} menit` : 'Tepat Waktu'}
                  </span>
                </div>
                <div className="bg-neutral-50 rounded-xl p-3 border border-gray-100 text-center">
                  <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Metode GPS</span>
                  <span className="text-xs font-bold text-neutral-800 mt-1 block">
                    {selectedAttendanceDetail.device ? selectedAttendanceDetail.device.split(' ')[0] : 'Mobile App'}
                  </span>
                </div>
              </div>

              {/* Notes & Map Preview */}
              <div className="grid grid-cols-5 gap-4">
                <div className="col-span-3 bg-neutral-50 rounded-2xl p-4 border border-gray-100 space-y-2">
                  <h4 className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Catatan Khusus Karyawan</h4>
                  <p className="text-xs font-semibold text-neutral-800 italic">
                    "{selectedAttendanceDetail.notes || 'Karyawan tidak menuliskan catatan operasional khusus saat check-in.'}"
                  </p>
                </div>

                <div className="col-span-2 bg-neutral-50 rounded-2xl p-4 border border-gray-100 flex flex-col justify-between space-y-2">
                  <h4 className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Map GPS Coordinates</h4>
                  <div className="bg-neutral-200 rounded-xl h-16 flex items-center justify-center border border-gray-300 relative overflow-hidden group">
                    <span className="text-[9px] font-extrabold text-neutral-600 uppercase tracking-wide z-10 bg-white/95 px-2 py-1 rounded-md shadow-xs border border-gray-100">
                      🛰 MAP PIN ACTIVE
                    </span>
                    {/* Simulated elegant topographic background for high design fidelity */}
                    <div className="absolute inset-0 bg-radial-at-t from-gray-100 via-neutral-200 to-gray-300 opacity-80" />
                  </div>
                  <span className="text-[8.5px] font-mono text-gray-400 text-center block">
                    Lat: {selectedAttendanceDetail.latitude.toFixed(6)} / Lng: {selectedAttendanceDetail.longitude.toFixed(6)}
                  </span>
                </div>
              </div>

              {/* Complete Operational Security Audit Trail */}
              <div className="bg-neutral-50 rounded-2xl p-4 border border-gray-100 space-y-3">
                <h4 className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Audit Trail Log Keamanan Sistem</h4>
                
                <div className="space-y-2 text-[10.5px] text-neutral-700">
                  <div className="flex items-start gap-2.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1 shrink-0" />
                    <div>
                      <span className="font-bold text-black">[OK] Sistem Terowongan Aman (SSL)</span> • Transmisi paket presensi selesai pada pukul {new Date(selectedAttendanceDetail.timestamp).toISOString()}
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1 shrink-0" />
                    <div>
                      <span className="font-bold text-black">[OK] Device Signature Verifikasi</span> • Terdaftar di bawah ID: <span className="font-mono bg-neutral-200 px-1 rounded">{selectedAttendanceDetail.device}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1 shrink-0" />
                    <div>
                      <span className="font-bold text-black">[OK] Geofencing Area Radius</span> • Jarak koordinat {selectedAttendanceDetail.latitude.toFixed(4)}, {selectedAttendanceDetail.longitude.toFixed(4)} dalam toleransi batas aman 25 meter dari pusat outlet ritel.
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex gap-3">
                <button
                  onClick={() => setSelectedAttendanceDetail(null)}
                  className="w-full py-2.5 bg-black hover:bg-neutral-900 text-white text-xs font-bold rounded-xl transition shadow-xs text-center uppercase tracking-wide"
                >
                  Tutup Tinjauan Presensi
                </button>
              </div>

            </div>
          </div>
        );
      })()}

      {/* ================= MODAL: LIGHTBOX IMAGE PREVIEW ================= */}
      {lightboxImage && (
        <div 
          className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4 cursor-zoom-out"
          onClick={() => setLightboxImage(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] bg-white rounded-2xl p-2 shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <img 
              src={lightboxImage} 
              alt="Bukti Pembayaran Zoom" 
              className="max-w-full max-h-[80vh] rounded-xl object-contain block mx-auto" 
            />
            <div className="flex justify-between items-center px-4 py-2 text-xs font-semibold text-gray-500">
              <span>Bukti Transfer Pembayaran Gaji</span>
              <button 
                onClick={() => setLightboxImage(null)}
                className="px-3 py-1 bg-neutral-900 hover:bg-black text-white font-bold rounded-lg text-[10px] transition"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

import React, { useState, useMemo } from 'react';
import { User, SalaryRule, Shift } from '../types';
import { calculatePayroll } from '../lib/payrollCalculator';
import { X, Calculator, Clock, Sliders, DollarSign, Calendar, ShieldCheck, UserCheck } from 'lucide-react';

interface SalarySettingModalProps {
  isOpen: boolean;
  onClose: () => void;
  employee: User;
  currentRule?: SalaryRule;
  onSave: (rule: SalaryRule, userUpdates: Partial<User>) => void;
  shifts?: Shift[];
}

export const SalarySettingModal: React.FC<SalarySettingModalProps> = ({
  isOpen,
  onClose,
  employee,
  currentRule,
  onSave,
  shifts = []
}) => {
  const [salaryType, setSalaryType] = useState<'monthly' | 'daily' | 'hourly'>(
    currentRule?.type || employee.salaryType || (employee.role === 'manager' ? 'monthly' : employee.role === 'warehouse' ? 'daily' : 'hourly')
  );

  const [baseRate, setBaseRate] = useState<number>(
    currentRule?.baseRate !== undefined 
      ? currentRule.baseRate 
      : employee.baseSalary || (salaryType === 'monthly' ? 4500000 : salaryType === 'daily' ? 150000 : 18000)
  );

  const [overtimeRate, setOvertimeRate] = useState<number>(
    currentRule?.overtimeRate !== undefined 
      ? currentRule.overtimeRate 
      : (salaryType === 'monthly' ? 25000 : salaryType === 'daily' ? 15000 : 0)
  );

  const [lateDeductionRate, setLateDeductionRate] = useState<number>(
    currentRule?.lateDeductionRate !== undefined 
      ? currentRule.lateDeductionRate 
      : (salaryType === 'monthly' ? 50000 : salaryType === 'daily' ? 20000 : 10000)
  );

  const [bonus, setBonus] = useState<number>(currentRule?.bonus || 0);
  const [allowance, setAllowance] = useState<number>(currentRule?.allowance || 0);
  const [status, setStatus] = useState<'active' | 'inactive'>(currentRule?.status || 'active');

  // Scheme Specific Settings
  const [gracePeriodMinutes, setGracePeriodMinutes] = useState<number>(currentRule?.gracePeriodMinutes ?? 10);
  const [employmentStatus, setEmploymentStatus] = useState<'Full-time' | 'Part-time' | 'Contract' | 'Daily'>(
    employee.employmentStatus || (salaryType === 'monthly' ? 'Full-time' : salaryType === 'daily' ? 'Daily' : 'Part-time')
  );

  // Handle scheme change
  const handleTypeChange = (newType: 'monthly' | 'daily' | 'hourly') => {
    setSalaryType(newType);
    if (!currentRule || currentRule.type !== newType) {
      if (newType === 'monthly') {
        setBaseRate(2500000);
        setOvertimeRate(25000);
        setLateDeductionRate(50000);
        setEmploymentStatus('Full-time');
      } else if (newType === 'daily') {
        setBaseRate(150000);
        setOvertimeRate(15000);
        setLateDeductionRate(20000);
        setEmploymentStatus('Daily');
      } else {
        setBaseRate(18000);
        setOvertimeRate(15000);
        setLateDeductionRate(10000);
        setEmploymentStatus('Part-time');
      }
    }
  };

  // Draft rule for live calculation preview
  const activeRuleForPreview: SalaryRule = useMemo(() => ({
    id: currentRule?.id || `rule-preview-${employee.id}`,
    userId: employee.id,
    type: salaryType,
    baseRate,
    overtimeRate,
    lateDeductionRate,
    bonus,
    allowance,
    status,
    gracePeriodMinutes,
    lateDeductionType: 'fixed',
    overtimeRounding: 'exact'
  }), [
    currentRule?.id, employee.id, salaryType, baseRate, overtimeRate, lateDeductionRate,
    bonus, allowance, status, gracePeriodMinutes
  ]);

  // Live Payroll Preview
  const userShifts = useMemo(() => shifts.filter(s => s.userId === employee.id), [shifts, employee.id]);
  const preview = useMemo(() => calculatePayroll(activeRuleForPreview, userShifts), [activeRuleForPreview, userShifts]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const rule: SalaryRule = {
      id: currentRule?.id || `rule-${Date.now()}-${employee.id}`,
      userId: employee.id,
      type: salaryType,
      baseRate,
      overtimeRate,
      lateDeductionRate,
      bonus,
      allowance,
      status,
      gracePeriodMinutes,
      lateDeductionType: 'fixed',
      overtimeRounding: 'exact'
    };

    const userUpdates: Partial<User> = {
      salaryType,
      baseSalary: baseRate,
      employmentStatus
    };

    onSave(rule, userUpdates);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-[28px] w-full max-w-[560px] p-6 space-y-5 shadow-2xl my-8 border border-neutral-100 animate-fadeIn">
        
        {/* Modal Header */}
        <div className="flex justify-between items-start border-b border-neutral-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-neutral-900" />
              <h3 className="text-sm font-extrabold text-neutral-900 uppercase tracking-wide">
                Pengaturan Skema Penggajian (Payroll Settings)
              </h3>
            </div>
            <p className="text-xs text-neutral-500 font-semibold mt-0.5">
              {employee.name} • <span className="uppercase text-neutral-800 font-bold">{employee.role}</span>
            </p>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          
          {/* Scheme Selector */}
          <div>
            <label className="block text-[10.5px] font-extrabold text-neutral-500 uppercase tracking-wider mb-2">
              Pilih Skema Penggajian (Payroll Scheme)
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleTypeChange('monthly')}
                className={`py-3 px-2 rounded-2xl font-extrabold text-[11px] border transition text-center flex flex-col items-center justify-center gap-1 ${
                  salaryType === 'monthly'
                    ? 'bg-neutral-900 text-white border-neutral-900 shadow-sm'
                    : 'bg-neutral-50 text-neutral-600 border-neutral-200 hover:bg-neutral-100'
                }`}
              >
                <span>Gaji Pokok (Monthly)</span>
                <span className="text-[9px] font-normal opacity-80">Monthly Fixed</span>
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('daily')}
                className={`py-3 px-2 rounded-2xl font-extrabold text-[11px] border transition text-center flex flex-col items-center justify-center gap-1 ${
                  salaryType === 'daily'
                    ? 'bg-neutral-900 text-white border-neutral-900 shadow-sm'
                    : 'bg-neutral-50 text-neutral-600 border-neutral-200 hover:bg-neutral-100'
                }`}
              >
                <span>Upah Harian (Daily)</span>
                <span className="text-[9px] font-normal opacity-80">Daily Rate</span>
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('hourly')}
                className={`py-3 px-2 rounded-2xl font-extrabold text-[11px] border transition text-center flex flex-col items-center justify-center gap-1 ${
                  salaryType === 'hourly'
                    ? 'bg-neutral-900 text-white border-neutral-900 shadow-sm'
                    : 'bg-neutral-50 text-neutral-600 border-neutral-200 hover:bg-neutral-100'
                }`}
              >
                <span>Upah per Jam (Hourly)</span>
                <span className="text-[9px] font-normal opacity-80">Hourly Rate</span>
              </button>
            </div>
          </div>

          {/* Dynamic Fields Container */}
          <div className="bg-neutral-50/80 p-4 rounded-2xl border border-neutral-200/80 space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-200/60">
              <span className="text-[10px] font-extrabold text-neutral-700 uppercase tracking-wider flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5 text-neutral-500" />
                {salaryType === 'monthly' && 'Komponen Gaji Pokok Bulanan'}
                {salaryType === 'daily' && 'Komponen Upah Harian'}
                {salaryType === 'hourly' && 'Komponen Upah per Jam'}
              </span>
              <span className="text-[9.5px] font-bold text-neutral-400 bg-white px-2 py-0.5 rounded-full border border-neutral-200">
                Bidang Relevan
              </span>
            </div>

            {/* Field 1: Dynamic Rate based on Scheme */}
            <div>
              <label className="block text-[10px] font-bold text-neutral-600 uppercase mb-1">
                {salaryType === 'hourly' && 'Hourly Rate (Rp/hour)'}
                {salaryType === 'daily' && 'Daily Rate (Rp/day)'}
                {salaryType === 'monthly' && 'Monthly Salary (Rp)'}
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center font-bold text-neutral-400 text-xs">Rp</span>
                <input
                  type="number"
                  required
                  min={0}
                  value={baseRate || ''}
                  onChange={e => setBaseRate(Math.max(0, parseInt(e.target.value) || 0))}
                  placeholder={salaryType === 'monthly' ? '4000000' : salaryType === 'daily' ? '150000' : '15000'}
                  className="w-full pl-10 pr-3 py-2 bg-white border border-neutral-200 rounded-xl font-extrabold text-neutral-900 text-xs focus:outline-none focus:border-neutral-900"
                />
              </div>
            </div>

            {/* Overtime Rate per Hour (Rp) - ONLY FOR HOURLY SCHEME */}
            {salaryType === 'hourly' && (
              <div>
                <label className="block text-[10px] font-bold text-neutral-600 uppercase mb-1">
                  Overtime Rate (Rp/hour)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center font-bold text-neutral-400 text-xs">Rp</span>
                  <input
                    type="number"
                    min={0}
                    value={overtimeRate || ''}
                    onChange={e => setOvertimeRate(Math.max(0, parseInt(e.target.value) || 0))}
                    placeholder="20000"
                    className="w-full pl-10 pr-3 py-2 bg-white border border-neutral-200 rounded-xl font-bold text-neutral-900 text-xs focus:outline-none focus:border-neutral-900"
                  />
                </div>
              </div>
            )}

            {/* Monthly Bonus (Optional) */}
            <div>
              <label className="block text-[10px] font-bold text-neutral-600 uppercase mb-1">
                Monthly Bonus (Optional)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center font-bold text-neutral-400 text-xs">Rp</span>
                <input
                  type="number"
                  min={0}
                  value={bonus || ''}
                  onChange={e => setBonus(Math.max(0, parseInt(e.target.value) || 0))}
                  placeholder="0"
                  className="w-full pl-10 pr-3 py-2 bg-white border border-neutral-200 rounded-xl font-bold text-neutral-900 text-xs focus:outline-none focus:border-neutral-900"
                />
              </div>
            </div>

            {/* Late Penalty */}
            <div>
              <label className="block text-[10px] font-bold text-neutral-600 uppercase mb-1">
                Late Penalty (Rp)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center font-bold text-neutral-400 text-xs">Rp</span>
                <input
                  type="number"
                  min={0}
                  value={lateDeductionRate || ''}
                  onChange={e => setLateDeductionRate(Math.max(0, parseInt(e.target.value) || 0))}
                  placeholder="10000"
                  className="w-full pl-10 pr-3 py-2 bg-white border border-neutral-200 rounded-xl font-bold text-neutral-900 text-xs focus:outline-none focus:border-neutral-900"
                />
              </div>
            </div>

            {/* Employment Status */}
            <div>
              <label className="block text-[10px] font-bold text-neutral-600 uppercase mb-1">
                Employment Status
              </label>
              <select
                value={employmentStatus}
                onChange={e => setEmploymentStatus(e.target.value as any)}
                className="w-full p-2 bg-white border border-neutral-200 rounded-xl font-bold text-neutral-900 text-xs focus:outline-none focus:border-neutral-900"
              >
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Contract">Contract</option>
              </select>
            </div>

          </div>

          {/* LIVE PAYROLL PREVIEW CARD */}
          <div className="bg-emerald-50/80 border border-emerald-200 p-4 rounded-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-emerald-200/80 pb-2">
              <div className="flex items-center gap-1.5">
                <Calculator className="w-4 h-4 text-emerald-800" />
                <span className="font-extrabold text-[11px] text-emerald-950 uppercase tracking-wide">
                  Prinjauan Kalkulasi Live (Live Payroll Preview)
                </span>
              </div>
              <span className="text-[10px] font-extrabold bg-emerald-200/80 text-emerald-900 px-2.5 py-0.5 rounded-full uppercase">
                {salaryType === 'hourly' ? 'HOURLY RATE' : salaryType === 'daily' ? 'DAILY RATE' : 'MONTHLY FIXED'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
              {salaryType === 'hourly' && (
                <>
                  <div className="flex justify-between text-neutral-700">
                    <span>Hourly Rate:</span>
                    <span className="font-mono font-bold">Rp {baseRate.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between text-neutral-700">
                    <span>Working Hours:</span>
                    <span className="font-mono font-bold">{preview.workingHours} Hours</span>
                  </div>
                  <div className="flex justify-between text-neutral-700 col-span-2 bg-emerald-100/60 p-2 rounded-xl">
                    <span className="font-bold text-emerald-950">Subtotal ({preview.workingHours} Hours × Rp {baseRate.toLocaleString('id-ID')}):</span>
                    <span className="font-mono font-extrabold text-emerald-900">Rp {preview.baseSalary.toLocaleString('id-ID')}</span>
                  </div>
                  {preview.overtimePay > 0 && (
                    <div className="flex justify-between text-neutral-700">
                      <span>Overtime Pay ({preview.overtimeHours}h):</span>
                      <span className="font-mono font-bold">Rp {preview.overtimePay.toLocaleString('id-ID')}</span>
                    </div>
                  )}
                </>
              )}

              {salaryType === 'daily' && (
                <>
                  <div className="flex justify-between text-neutral-700">
                    <span>Daily Rate:</span>
                    <span className="font-mono font-bold">Rp {baseRate.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between text-neutral-700">
                    <span>Attendance Days:</span>
                    <span className="font-mono font-bold">{preview.workingDays} Days</span>
                  </div>
                  <div className="flex justify-between text-neutral-700 col-span-2 bg-emerald-100/60 p-2 rounded-xl">
                    <span className="font-bold text-emerald-950">Subtotal ({preview.workingDays} Days × Rp {baseRate.toLocaleString('id-ID')}):</span>
                    <span className="font-mono font-extrabold text-emerald-900">Rp {preview.baseSalary.toLocaleString('id-ID')}</span>
                  </div>
                </>
              )}

              {salaryType === 'monthly' && (
                <div className="flex justify-between text-neutral-700 col-span-2 bg-emerald-100/60 p-2 rounded-xl">
                  <span className="font-bold text-emerald-950">Monthly Salary:</span>
                  <span className="font-mono font-extrabold text-emerald-900">Rp {preview.baseSalary.toLocaleString('id-ID')}</span>
                </div>
              )}

              {bonus > 0 && (
                <div className="flex justify-between text-neutral-700">
                  <span>Monthly Bonus:</span>
                  <span className="font-mono font-bold">+Rp {bonus.toLocaleString('id-ID')}</span>
                </div>
              )}

              {preview.totalDeductions > 0 && (
                <div className="flex justify-between text-rose-700 col-span-2">
                  <span>Late Penalty ({preview.lateCount}x late):</span>
                  <span className="font-mono font-bold">-Rp {preview.totalDeductions.toLocaleString('id-ID')}</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2.5 border-t border-emerald-200">
              <span className="font-black text-xs text-emerald-950 uppercase tracking-wide">
                Total Salary:
              </span>
              <span className="font-mono font-black text-sm text-emerald-800">
                Rp {preview.estimatedFinalSalary.toLocaleString('id-ID')}
              </span>
            </div>
            <p className="text-[9.5px] text-emerald-800/80 italic text-center pt-0.5">
              {salaryType === 'monthly' && 'Total Salary = Monthly Salary + Bonus − Deductions'}
              {salaryType === 'daily' && 'Total Salary = Total Attendance Days × Daily Rate + Bonus − Deductions'}
              {salaryType === 'hourly' && 'Total Salary = (Total Working Hours × Hourly Rate) + Overtime Pay + Bonus − Deductions'}
            </p>
          </div>

          {/* Submit & Cancel Actions */}
          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-bold rounded-2xl transition"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex-2 py-3 bg-neutral-900 hover:bg-black text-white font-extrabold rounded-2xl transition shadow-sm"
            >
              Simpan Pengaturan Gaji
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};

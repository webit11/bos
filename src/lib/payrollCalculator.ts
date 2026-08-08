import { SalaryRule, Shift } from '../types';

export interface PayrollCalculationResult {
  baseSalary: number;
  workingDays: number;
  workingHours: number;
  overtimeHours: number;
  overtimePay: number;
  lateCount: number;
  lateDeductions: number;
  unpaidLeaveDeductions: number;
  totalDeductions: number;
  bonus: number;
  allowance: number;
  estimatedFinalSalary: number;
  schemeType: 'monthly' | 'daily' | 'hourly';
  ratePerUnit: number;
  calculationBreakdown: {
    formulaLabel: string;
    grossSalaryText: string;
    additionsText: string;
    deductionsText: string;
    netSalaryText: string;
  };
}

export function parseShiftHours(shiftSchedule?: string): { startHour: number; startMin: number; endHour: number; endMin: number } {
  if (!shiftSchedule) {
    return { startHour: 8, startMin: 0, endHour: 16, endMin: 0 };
  }
  
  // Try parsing time format like "09:00 - 17:00" or "08:30-17:30"
  const match = shiftSchedule.match(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/);
  if (match) {
    return {
      startHour: parseInt(match[1], 10),
      startMin: parseInt(match[2], 10),
      endHour: parseInt(match[3], 10),
      endMin: parseInt(match[4], 10),
    };
  }

  return { startHour: 8, startMin: 0, endHour: 16, endMin: 0 };
}

export function calculatePayroll(
  rule: SalaryRule,
  userShifts: Shift[] = [],
  targetMonth?: string
): PayrollCalculationResult {
  // Filter shifts by userId and targetMonth if supplied
  const rawShifts = userShifts.filter(s => {
    if (s.userId && s.userId !== rule.userId) return false;
    if (targetMonth && s.startTime && !s.startTime.startsWith(targetMonth)) return false;
    return true;
  });

  // Only count valid shifts that have BOTH Check-in (startTime) and Check-out (endTime)
  const validClosedShifts = rawShifts.filter(s => Boolean(s.startTime && s.endTime));

  const gracePeriod = rule.gracePeriodMinutes ?? 10;
  const standardDailyHours = rule.workingHoursPerDay || 8;
  const standardDays = rule.standardWorkingDays || 22;

  let totalWorkingHours = 0;
  let totalOvertimeHours = 0;
  let lateCount = 0;
  let totalLateDeduction = 0;

  validClosedShifts.forEach(shift => {
    const start = new Date(shift.startTime);
    const end = new Date(shift.endTime!);

    // Calculate actual worked duration in minutes
    const durationMins = Math.max(0, Math.floor((end.getTime() - start.getTime()) / 60000));
    
    // Fair minute rounding: < 30 minutes = round down, >= 30 minutes = round up
    const fullHours = Math.floor(durationMins / 60);
    const remMins = durationMins % 60;
    const shiftPaidHours = remMins >= 30 ? fullHours + 1 : fullHours;

    totalWorkingHours += shiftPaidHours;

    // Overtime calculation: Hours beyond standard daily hours (default 8 hours)
    if (shiftPaidHours > standardDailyHours) {
      const shiftOvertime = shiftPaidHours - standardDailyHours;
      totalOvertimeHours += shiftOvertime;
    }

    // Lateness check (Check-in past 09:00 + grace period or if marked late)
    const standardStart = new Date(start);
    standardStart.setHours(9, 0, 0, 0);
    const graceDeadline = new Date(standardStart.getTime() + gracePeriod * 60000);

    if (start > graceDeadline) {
      lateCount++;
      totalLateDeduction += (rule.lateDeductionRate || 0);
    }
  });

  // Count valid working days as distinct dates where both Check-in and Check-out exist
  const distinctDates = new Set(validClosedShifts.map(s => s.startTime.slice(0, 10)));
  let totalValidWorkingDays = distinctDates.size;

  // Fallback preview when no closed shifts recorded yet (e.g. in settings preview)
  const isPreviewFallback = validClosedShifts.length === 0;
  if (isPreviewFallback) {
    if (rule.type === 'monthly') {
      totalValidWorkingDays = standardDays;
      totalWorkingHours = standardDays * standardDailyHours;
    } else if (rule.type === 'daily') {
      totalValidWorkingDays = standardDays;
      totalWorkingHours = standardDays * standardDailyHours;
    } else if (rule.type === 'hourly') {
      totalValidWorkingDays = 20;
      totalWorkingHours = 160;
    }
  }

  // Calculate Base Salary according to scheme formula
  let baseSalary = 0;
  if (rule.type === 'monthly') {
    // Scheme C: Fixed Monthly Salary
    baseSalary = rule.baseRate;
  } else if (rule.type === 'daily') {
    // Scheme B: Daily Rate (Total Valid Working Days × Daily Wage)
    baseSalary = rule.baseRate * totalValidWorkingDays;
  } else if (rule.type === 'hourly') {
    // Scheme A: Hourly Rate (Total Working Hours × Hourly Wage with fair rounding)
    baseSalary = rule.baseRate * totalWorkingHours;
  }

  // Calculate Overtime Pay
  let overtimePay = 0;
  if ((rule.overtimeRate || 0) > 0) {
    overtimePay = Math.round(totalOvertimeHours * (rule.overtimeRate || 0));
  }

  // Unpaid Leave Deductions for Monthly
  let unpaidLeaveDeductions = 0;
  if (rule.type === 'monthly' && rule.unpaidLeaveDays && rule.unpaidLeaveDays > 0) {
    const dailyEquivalent = rule.baseRate / standardDays;
    unpaidLeaveDeductions = rule.unpaidLeaveDays * dailyEquivalent;
  }

  const bonus = rule.bonus || 0;
  const allowance = rule.allowance || 0;
  const lateDeductions = Math.round(totalLateDeduction);
  const totalDeductions = Math.round(lateDeductions + unpaidLeaveDeductions);

  // Final Net Salary Calculation: Net = Gross + Additions − Deductions
  const additions = bonus + allowance + overtimePay;
  const estimatedFinalSalary = Math.max(0, baseSalary + additions - totalDeductions);

  // Formatting strings for clear dynamic calculation breakdown
  let formulaLabel = '';
  let grossSalaryText = '';
  if (rule.type === 'monthly') {
    formulaLabel = `Gaji Pokok Bulanan (Fixed Monthly Salary)`;
    grossSalaryText = `Rp ${rule.baseRate.toLocaleString('id-ID')} (Ref: ${totalValidWorkingDays} Hari Kerja, ${totalWorkingHours} Jam)`;
  } else if (rule.type === 'daily') {
    formulaLabel = `Gaji Harian (Daily Rate)`;
    grossSalaryText = `${totalValidWorkingDays} Hari Kerja Valid × Rp ${rule.baseRate.toLocaleString('id-ID')} = Rp ${Math.round(baseSalary).toLocaleString('id-ID')}`;
  } else {
    formulaLabel = `Upah per Jam (Hourly Rate)`;
    grossSalaryText = `${totalWorkingHours} Jam Kerja (Pembulatan Menit Adil) × Rp ${rule.baseRate.toLocaleString('id-ID')} = Rp ${Math.round(baseSalary).toLocaleString('id-ID')}`;
  }

  const additionsText = `Bonus (Rp ${bonus.toLocaleString('id-ID')}) + Tunjangan (Rp ${allowance.toLocaleString('id-ID')}) + Lembur (Rp ${overtimePay.toLocaleString('id-ID')})`;
  const deductionsText = `Potongan Terlambat & Absensi (-Rp ${totalDeductions.toLocaleString('id-ID')})`;
  const netSalaryText = `Rp ${Math.round(estimatedFinalSalary).toLocaleString('id-ID')}`;

  return {
    baseSalary: Math.round(baseSalary),
    workingDays: totalValidWorkingDays,
    workingHours: totalWorkingHours,
    overtimeHours: totalOvertimeHours,
    overtimePay,
    lateCount,
    lateDeductions,
    unpaidLeaveDeductions: Math.round(unpaidLeaveDeductions),
    totalDeductions,
    bonus,
    allowance,
    estimatedFinalSalary: Math.round(estimatedFinalSalary),
    schemeType: rule.type,
    ratePerUnit: rule.baseRate,
    calculationBreakdown: {
      formulaLabel,
      grossSalaryText,
      additionsText,
      deductionsText,
      netSalaryText,
    }
  };
}


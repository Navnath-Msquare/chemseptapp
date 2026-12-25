import { Attendance } from '../models/Attendance.model.js';
import { Employee } from '../models/Employee.model.js';
import { Leave } from '../models/Leave.model.js';
import { PayrollEntry } from '../models/PayrollEntry.model.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { logAudit } from '../services/auditLog.service.js';
import {
  buildEmployeeMonthlyReport,
  isExecutiveOrHrUser,
  pad2,
  resolveEmployeeForUser,
  toIstDateString,
} from './attendance.controller.js';

const countWorkingDaysInMonth = (year, month, daysInMonth) => {
  let count = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(`${year}-${pad2(month)}-${pad2(d)}T00:00:00.000+05:30`);
    if (dt.getDay() !== 0) count += 1;
  }
  return count;
};

const computeEmployeePayroll = ({ emp, report, entries, workingDaysInMonth }) => {
  const salaryType = emp.financial?.salaryType || 'Monthly';
  const baseSalary = Number(emp.financial?.baseSalary ?? 25000);
  const { presentDays, halfDays, approvedLeaveDays, absentDays, lateDays, totalWorkingMinutes, totalWorkingHours, attendancePercentage } =
    report.summary;

  const paidDays = presentDays + halfDays * 0.5 + approvedLeaveDays;
  let earnedSalary = 0;
  if (salaryType === 'Hourly') {
    earnedSalary = Math.round((totalWorkingMinutes / 60) * baseSalary);
  } else if (salaryType === 'Daily') {
    earnedSalary = Math.round(paidDays * baseSalary);
  } else {
    earnedSalary = workingDaysInMonth > 0 ? Math.round((paidDays / workingDaysInMonth) * baseSalary) : 0;
  }

  let bonuses = 0;
  let overtimePay = 0;
  let deductions = 0;
  let advanceGiven = 0;
  let salaryPaid = 0;

  for (const entry of entries) {
    const amt = Number(entry.amount || 0);
    if (entry.entryType === 'BONUS') bonuses += amt;
    else if (entry.entryType === 'OVERTIME') overtimePay += amt;
    else if (entry.entryType === 'DEDUCTION') deductions += amt;
    else if (entry.entryType === 'ADVANCE') advanceGiven += amt;
    else if (entry.entryType === 'PAYMENT') salaryPaid += amt;
  }

  const netPayable = Math.max(0, earnedSalary + bonuses + overtimePay - deductions);
  const balance = netPayable - advanceGiven - salaryPaid;
  const balanceStatus = balance > 0 ? 'Pending' : balance < 0 ? 'Advance' : netPayable > 0 ? 'Settled' : 'Pending';

  return {
    _id: emp._id,
    displayName: emp.displayName,
    employeeCode: emp.employeeCode,
    officialEmail: emp.officialEmail,
    department: emp.departmentId?.name || 'Operations',
    designation: emp.designationId?.title || 'Staff',
    profilePhoto: emp.faceReferencePhoto || emp.profilePhoto || null,
    salaryType,
    baseSalary,
    overtimeHourlyRate: Number(emp.financial?.overtimeHourlyRate || 0),
    attendance: {
      presentDays,
      halfDays,
      approvedLeaveDays,
      absentDays,
      lateDays,
      paidDays,
      workingDaysInMonth,
      totalWorkingMinutes,
      totalWorkingHours,
      attendancePercentage,
    },
    payroll: {
      earnedSalary,
      bonuses,
      overtimePay,
      deductions,
      advanceGiven,
      salaryPaid,
      netPayable,
      balance, // +ve = Pending to pay employee, -ve = Advance taken by employee
      absBalance: Math.abs(balance),
      balanceStatus,
    },
    entries,
  };
};

export const getPayrollSummary = async (req, res) => {
  try {
    const { companyId } = req.user;
    const nowIstStr = toIstDateString(new Date());
    const [defaultYear, defaultMonth] = nowIstStr.split('-').map(Number);

    const month = Number(req.query.month || defaultMonth);
    const year = Number(req.query.year || defaultYear);
    if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year) || year < 2000 || year > 2100) {
      return ApiResponse.error(res, 'Valid month (1-12) and year are required.', [], 400);
    }

    const daysInMonth = new Date(year, month, 0).getDate();
    const workingDaysInMonth = countWorkingDaysInMonth(year, month, daysInMonth);
    const startStr = `${year}-${pad2(month)}-01`;
    const endStr = `${year}-${pad2(month)}-${pad2(daysInMonth)}`;
    const monthStart = new Date(`${startStr}T00:00:00.000+05:30`);
    const monthEnd = new Date(`${endStr}T23:59:59.999+05:30`);
    const monthLabel = new Date(`${startStr}T12:00:00.000+05:30`).toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      month: 'long',
      year: 'numeric',
    });

    const isExecOrHr = isExecutiveOrHrUser(req.user);
    let targetEmployeeId = req.query.employeeId || null;

    if (!isExecOrHr) {
      const selfEmp = await resolveEmployeeForUser(req.user);
      targetEmployeeId = selfEmp._id.toString();
    }

    const empQuery = targetEmployeeId
      ? { _id: targetEmployeeId, companyId, isDeleted: false }
      : { companyId, isDeleted: false };

    const [employees, allLogs, allLeaves, allEntries] = await Promise.all([
      Employee.find(empQuery)
        .select('+financial.baseSalary +financial.overtimeHourlyRate')
        .populate('departmentId', 'name code')
        .populate('designationId', 'title')
        .sort({ displayName: 1 }),
      Attendance.find({
        companyId,
        ...(targetEmployeeId ? { employeeId: targetEmployeeId } : {}),
        $or: [
          { dateString: { $gte: startStr, $lte: endStr } },
          { date: { $gte: monthStart, $lte: monthEnd } },
        ],
      }),
      Leave.find({
        companyId,
        ...(targetEmployeeId ? { employeeId: targetEmployeeId } : {}),
        status: 'Approved',
        startDate: { $lte: monthEnd },
        endDate: { $gte: monthStart },
      }),
      PayrollEntry.find({
        companyId,
        month,
        year,
        ...(targetEmployeeId ? { employeeId: targetEmployeeId } : {}),
      })
        .populate('createdBy', 'name')
        .sort({ date: -1, createdAt: -1 }),
    ]);

    if (targetEmployeeId && employees.length === 0) {
      return ApiResponse.error(res, 'Employee not found', [], 404);
    }

    const logsByEmp = new Map();
    for (const log of allLogs) {
      const eid = log.employeeId?.toString();
      if (!eid) continue;
      if (!logsByEmp.has(eid)) logsByEmp.set(eid, []);
      logsByEmp.get(eid).push(log);
    }

    const leavesByEmp = new Map();
    for (const lv of allLeaves) {
      const eid = lv.employeeId?.toString();
      if (!eid) continue;
      if (!leavesByEmp.has(eid)) leavesByEmp.set(eid, []);
      leavesByEmp.get(eid).push(lv);
    }

    const entriesByEmp = new Map();
    for (const en of allEntries) {
      const eid = en.employeeId?.toString();
      if (!eid) continue;
      if (!entriesByEmp.has(eid)) entriesByEmp.set(eid, []);
      entriesByEmp.get(eid).push(en);
    }

    const staffPayrolls = employees.map((emp) => {
      const eid = emp._id.toString();
      const report = buildEmployeeMonthlyReport({
        emp,
        logsForEmp: logsByEmp.get(eid) || [],
        leavesForEmp: leavesByEmp.get(eid) || [],
        year,
        month,
        daysInMonth,
        todayIstStr: nowIstStr,
      });
      return computeEmployeePayroll({
        emp,
        report,
        entries: entriesByEmp.get(eid) || [],
        workingDaysInMonth,
      });
    });

    const totalEarned = staffPayrolls.reduce((s, e) => s + e.payroll.earnedSalary + e.payroll.bonuses + e.payroll.overtimePay - e.payroll.deductions, 0);
    const totalAdvance = staffPayrolls.reduce((s, e) => s + e.payroll.advanceGiven, 0);
    const totalPaid = staffPayrolls.reduce((s, e) => s + e.payroll.salaryPaid, 0);
    const totalNetBalance = staffPayrolls.reduce((s, e) => s + e.payroll.balance, 0);
    const monthlyStaffCount = staffPayrolls.filter((e) => e.salaryType === 'Monthly').length;
    const hourlyOrDailyCount = staffPayrolls.filter((e) => e.salaryType !== 'Monthly').length;

    return ApiResponse.success(res, 'Payroll Khata summary fetched', {
      month,
      year,
      monthLabel,
      workingDaysInMonth,
      companyTotals: {
        totalEmployees: staffPayrolls.length,
        monthlyStaffCount,
        hourlyOrDailyCount,
        totalEarned,
        totalAdvance,
        totalPaid,
        totalNetBalance,
      },
      employees: staffPayrolls,
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const createPayrollEntry = async (req, res) => {
  try {
    const { companyId } = req.user;
    if (!isExecutiveOrHrUser(req.user)) {
      return ApiResponse.error(res, 'Forbidden: Only HR, Manager, or Owner can record payroll entries.', [], 403);
    }

    const { employeeId, month, year, entryType, amount, paymentMode, date, note } = req.body || {};
    const validTypes = ['ADVANCE', 'PAYMENT', 'BONUS', 'OVERTIME', 'DEDUCTION'];
    if (!employeeId || !validTypes.includes(entryType) || !Number(amount) || Number(amount) <= 0) {
      return ApiResponse.error(res, 'Valid employeeId, entryType, and positive amount are required.', [], 400);
    }

    const emp = await Employee.findOne({ _id: employeeId, companyId, isDeleted: false });
    if (!emp) {
      return ApiResponse.error(res, 'Employee not found', [], 404);
    }

    const nowIstStr = toIstDateString(new Date());
    const [defY, defM] = nowIstStr.split('-').map(Number);
    const targetMonth = Number(month || defM);
    const targetYear = Number(year || defY);

    const entry = await PayrollEntry.create({
      companyId,
      employeeId: emp._id,
      month: targetMonth,
      year: targetYear,
      entryType,
      amount: Number(amount),
      paymentMode: paymentMode || 'Bank Transfer',
      date: date ? new Date(date) : new Date(),
      note: note || '',
      createdBy: req.user.id,
    });

    await logAudit({
      companyId,
      userId: req.user.id,
      userName: req.user.name,
      action: 'CREATE',
      module: 'payroll',
      recordId: entry._id,
      newValue: { employee: emp.displayName, entryType, amount: Number(amount), month: targetMonth, year: targetYear },
      req,
    });

    return ApiResponse.success(res, `${entryType} of ₹${Number(amount)} recorded for ${emp.displayName}`, entry, null, 201);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const deletePayrollEntry = async (req, res) => {
  try {
    const { companyId } = req.user;
    if (!isExecutiveOrHrUser(req.user)) {
      return ApiResponse.error(res, 'Forbidden', [], 403);
    }
    const entry = await PayrollEntry.findOneAndDelete({ _id: req.params.id, companyId });
    if (!entry) {
      return ApiResponse.error(res, 'Payroll entry not found', [], 404);
    }
    return ApiResponse.success(res, 'Payroll entry removed');
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const updateEmployeeSalaryConfig = async (req, res) => {
  try {
    const { companyId } = req.user;
    if (!isExecutiveOrHrUser(req.user)) {
      return ApiResponse.error(res, 'Forbidden', [], 403);
    }

    const { salaryType, baseSalary, overtimeHourlyRate } = req.body || {};
    const emp = await Employee.findOne({ _id: req.params.employeeId, companyId, isDeleted: false }).select('+financial.baseSalary +financial.overtimeHourlyRate');
    if (!emp) {
      return ApiResponse.error(res, 'Employee not found', [], 404);
    }

    const existingFin = emp.financial?.toObject?.() || emp.financial || {};
    emp.financial = {
      ...existingFin,
      salaryType: ['Monthly', 'Hourly', 'Daily'].includes(salaryType) ? salaryType : (existingFin.salaryType || 'Monthly'),
      baseSalary: baseSalary !== undefined ? Math.max(0, Number(baseSalary)) : (existingFin.baseSalary ?? 25000),
      overtimeHourlyRate: overtimeHourlyRate !== undefined ? Math.max(0, Number(overtimeHourlyRate)) : (existingFin.overtimeHourlyRate ?? 0),
    };
    await emp.save();

    return ApiResponse.success(res, `Salary settings updated for ${emp.displayName}`, {
      _id: emp._id,
      salaryType: emp.financial.salaryType,
      baseSalary: emp.financial.baseSalary,
      overtimeHourlyRate: emp.financial.overtimeHourlyRate,
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

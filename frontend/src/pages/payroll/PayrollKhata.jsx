import React, { useState, useEffect } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import {
  IndianRupee,
  RefreshCw,
  Plus,
  Edit3,
  FileText,
  Trash2,
  X,
  Search,
  CheckCircle2,
  Wallet,
  TrendingUp,
  Clock,
} from 'lucide-react';
import api from '../../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { exportToCSV, exportToPDF } from '../../utils/csvExport';

const ENTRY_TYPES = [
  { value: 'ADVANCE', label: 'Advance Given', color: 'text-amber-700 bg-amber-50 border-amber-200' },
  { value: 'PAYMENT', label: 'Salary Payment', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  { value: 'BONUS', label: 'Bonus / Incentive', color: 'text-blue-700 bg-blue-50 border-blue-200' },
  { value: 'OVERTIME', label: 'Overtime Pay', color: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
  { value: 'DEDUCTION', label: 'Deduction / Fine', color: 'text-rose-700 bg-rose-50 border-rose-200' },
];

const PAYMENT_MODES = ['Bank Transfer', 'UPI', 'Cash', 'Cheque', 'Adjustment'];

const formatINR = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

export default function PayrollKhata() {
  const { roleSlug, isOwner } = useAuth();
  const isEmployee = roleSlug === 'EMPLOYEE' && !isOwner;

  const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const [initY, initM] = todayIst.split('-').map(Number);

  const [month, setMonth] = useState(initM);
  const [year, setYear] = useState(initY);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState('ALL'); // ALL | Monthly | Hourly | Pending | Advance

  // Entry Modal
  const [entryEmp, setEntryEmp] = useState(null);
  const [entryForm, setEntryForm] = useState({
    entryType: 'ADVANCE',
    amount: '',
    paymentMode: 'Bank Transfer',
    note: '',
  });
  const [savingEntry, setSavingEntry] = useState(false);

  // Salary Rate Config Modal
  const [rateEmp, setRateEmp] = useState(null);
  const [rateForm, setRateForm] = useState({ salaryType: 'Monthly', baseSalary: '25000' });
  const [savingRate, setSavingRate] = useState(false);

  // Ledger Modal
  const [ledgerEmp, setLedgerEmp] = useState(null);

  const fetchPayroll = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/payroll/summary?month=${month}&year=${year}`);
      if (res.data?.success) {
        setData(res.data.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load payroll summary');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayroll();
  }, [month, year]);

  const handleSaveEntry = async (e) => {
    e.preventDefault();
    if (!entryEmp || !Number(entryForm.amount) || Number(entryForm.amount) <= 0) {
      return toast.error('Enter a valid positive amount');
    }
    try {
      setSavingEntry(true);
      const res = await api.post('/payroll/entries', {
        employeeId: entryEmp._id,
        month,
        year,
        entryType: entryForm.entryType,
        amount: Number(entryForm.amount),
        paymentMode: entryForm.paymentMode,
        note: entryForm.note,
      });
      if (res.data?.success) {
        toast.success(res.data.message);
        setEntryEmp(null);
        setEntryForm({ entryType: 'ADVANCE', amount: '', paymentMode: 'Bank Transfer', note: '' });
        fetchPayroll();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record entry');
    } finally {
      setSavingEntry(false);
    }
  };

  const handleDeleteEntry = async (entryId) => {
    if (!window.confirm('Delete this Khata entry?')) return;
    try {
      const res = await api.delete(`/payroll/entries/${entryId}`);
      if (res.data?.success) {
        toast.success('Entry deleted');
        await fetchPayroll();
        setLedgerEmp((prev) =>
          prev ? { ...prev, entries: (prev.entries || []).filter((en) => en._id !== entryId) } : null
        );
      }
    } catch (err) {
      toast.error('Failed to delete entry');
    }
  };

  const handleSaveRate = async (e) => {
    e.preventDefault();
    if (!rateEmp) return;
    try {
      setSavingRate(true);
      const res = await api.patch(`/payroll/salary-config/${rateEmp._id}`, {
        salaryType: rateForm.salaryType,
        baseSalary: Number(rateForm.baseSalary || 0),
      });
      if (res.data?.success) {
        toast.success(res.data.message);
        setRateEmp(null);
        fetchPayroll();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed updating salary rate');
    } finally {
      setSavingRate(false);
    }
  };

  const handleDownloadPayslip = (emp) => {
    const p = emp.payroll;
    const a = emp.attendance;
    const rows = [
      { Component: 'Employee', Details: `${emp.displayName} (${emp.employeeCode})`, Amount: emp.department },
      { Component: 'Pay Period', Details: `${data?.monthLabel || `${month}/${year}`}`, Amount: `${emp.salaryType} (${formatINR(emp.baseSalary)})` },
      { Component: 'Attendance Summary', Details: `Present: ${a.presentDays} | Half: ${a.halfDays} | Leave: ${a.approvedLeaveDays} | Absent: ${a.absentDays}`, Amount: `${a.totalWorkingHours}` },
      { Component: 'Earned Base Salary', Details: `${a.paidDays} paid days / ${a.workingDaysInMonth} working days`, Amount: formatINR(p.earnedSalary) },
      { Component: 'Bonus & Overtime (+)', Details: `Bonus: ${formatINR(p.bonuses)} | OT: ${formatINR(p.overtimePay)}`, Amount: formatINR(p.bonuses + p.overtimePay) },
      { Component: 'Deductions (-)', Details: 'Fines / Deductions', Amount: formatINR(p.deductions) },
      { Component: 'Net Payable Salary', Details: 'Earned + Bonus/OT - Deductions', Amount: formatINR(p.netPayable) },
      { Component: 'Advance Taken (-)', Details: 'Total advances in month', Amount: formatINR(p.advanceGiven) },
      { Component: 'Salary Paid (-)', Details: 'Total payments settled', Amount: formatINR(p.salaryPaid) },
      { Component: `Balance (${p.balanceStatus})`, Details: p.balance < 0 ? 'Advance Recoverable' : 'Net Payable Balance', Amount: formatINR(p.absBalance) },
    ];
    exportToPDF(
      rows,
      `ChemSepT Payslip — ${emp.displayName} (${data?.monthLabel || ''})`,
      `Payslip_${emp.employeeCode}_${year}_${month}.pdf`
    );
    toast.success(`Payslip PDF downloaded for ${emp.displayName}`);
  };

  const handleExportCSV = () => {
    const list = data?.employees || [];
    if (!list.length) return toast.error('No payroll records to export');
    const rows = list.map((e) => ({
      'Code': e.employeeCode,
      'Name': e.displayName,
      'Department': e.department,
      'Type': e.salaryType,
      'Base Rate': e.baseSalary,
      'Present': e.attendance.presentDays,
      'Half Day': e.attendance.halfDays,
      'Absent': e.attendance.absentDays,
      'Hours': e.attendance.totalWorkingHours,
      'Earned': e.payroll.earnedSalary,
      'Bonus/OT': e.payroll.bonuses + e.payroll.overtimePay,
      'Deduction': e.payroll.deductions,
      'Advance': e.payroll.advanceGiven,
      'Paid': e.payroll.salaryPaid,
      'Balance': e.payroll.balance,
      'Status': e.payroll.balanceStatus,
    }));
    exportToCSV(rows, `ChemSepT_Payroll_Khata_${year}_${month}.csv`);
    toast.success('Payroll exported to CSV!');
  };

  const handleExportPDF = () => {
    const list = data?.employees || [];
    if (!list.length) return toast.error('No payroll records to export');
    const rows = list.map((e) => ({
      'Code': e.employeeCode,
      'Name': e.displayName,
      'Type': e.salaryType,
      'Rate': formatINR(e.baseSalary),
      'Attend': `${e.attendance.presentDays}P/${e.attendance.halfDays}H/${e.attendance.absentDays}A`,
      'Earned': formatINR(e.payroll.earnedSalary),
      'Adv/Paid': formatINR(e.payroll.advanceGiven + e.payroll.salaryPaid),
      'Balance': `${formatINR(e.payroll.absBalance)} (${e.payroll.balanceStatus})`,
    }));
    exportToPDF(rows, `ChemSepT Payroll & Staff Khata — ${data?.monthLabel || ''}`, `ChemSepT_Payroll_${year}_${month}.pdf`);
    toast.success('Payroll register exported to PDF!');
  };

  const totals = data?.companyTotals || {};
  const filteredEmployees = (data?.employees || []).filter((e) => {
    const q = search.trim().toLowerCase();
    const mSearch =
      !q ||
      e.displayName?.toLowerCase().includes(q) ||
      e.employeeCode?.toLowerCase().includes(q) ||
      e.department?.toLowerCase().includes(q);
    if (!mSearch) return false;
    if (filterMode === 'Monthly') return e.salaryType === 'Monthly';
    if (filterMode === 'Hourly') return e.salaryType !== 'Monthly';
    if (filterMode === 'Pending') return e.payroll.balance > 0;
    if (filterMode === 'Advance') return e.payroll.balance < 0;
    return true;
  });

  return (
    <GenericModulePage
      title={isEmployee ? 'My Salary & Khata Payslips' : 'Payroll & Staff Khata (PagarBook)'}
      category={isEmployee ? 'Employee Self-Service' : 'HR & Payroll'}
      description={
        isEmployee
          ? 'View your monthly attendance-linked salary calculation, advances, deductions, and download payslips.'
          : 'Automated monthly, daily, and hourly payroll linked directly to attendance, advances, bonuses, and payslips.'
      }
      onExportCSV={handleExportCSV}
      onExportPDF={handleExportPDF}
      showActions={true}
    >
      <Toaster position="top-right" />

      {/* Hero Summary Card */}
      <div className="bg-gradient-to-r from-[#0a192f] via-[#163B67] to-[#1e3a8a] text-white p-6 rounded-2xl shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-cyan-400 text-slate-900">
            Attendance-Linked Staff Khata
          </span>
          <h2 className="text-3xl font-black mt-2">
            {totals.totalNetBalance < 0
              ? `(-) ${formatINR(Math.abs(totals.totalNetBalance))}`
              : formatINR(totals.totalNetBalance || 0)}
          </h2>
          <p className="text-xs text-blue-200 mt-1">
            {isEmployee ? 'My Net Pending Balance' : 'Total Net Pending Payroll'} • {data?.monthLabel || ''}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:w-auto">
          <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-2.5">
            <p className="text-[10px] text-blue-200 uppercase font-bold">Total Earned</p>
            <p className="text-lg font-extrabold">{formatINR(totals.totalEarned || 0)}</p>
          </div>
          <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-2.5">
            <p className="text-[10px] text-amber-200 uppercase font-bold">Advances</p>
            <p className="text-lg font-extrabold text-amber-300">{formatINR(totals.totalAdvance || 0)}</p>
          </div>
          <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-2.5">
            <p className="text-[10px] text-emerald-200 uppercase font-bold">Salary Paid</p>
            <p className="text-lg font-extrabold text-emerald-300">{formatINR(totals.totalPaid || 0)}</p>
          </div>
          <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-2.5">
            <p className="text-[10px] text-cyan-200 uppercase font-bold">Staff Mix</p>
            <p className="text-sm font-extrabold mt-0.5">
              {totals.monthlyStaffCount || 0}M / {totals.hourlyOrDailyCount || 0}H
            </p>
          </div>
        </div>
      </div>

      {/* Month/Year + Search + Filters */}
      <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="border border-gray-200 rounded-lg px-3 py-2 text-xs font-bold bg-gray-50"
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                {new Date(2026, m - 1, 1).toLocaleDateString('en-IN', { month: 'long' })}
              </option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="border border-gray-200 rounded-lg px-3 py-2 text-xs font-bold bg-gray-50"
          >
            {[2024, 2025, 2026, 2027, 2028].map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={fetchPayroll}
            className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600 cursor-pointer"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>

          {!isEmployee &&
            ['ALL', 'Monthly', 'Hourly', 'Pending', 'Advance'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilterMode(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  filterMode === f ? 'bg-[#0a192f] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {f === 'ALL' ? 'All Staff' : f === 'Hourly' ? 'Hourly / Daily' : f}
              </button>
            ))}
        </div>

        {!isEmployee && (
          <div className="relative w-full lg:w-64">
            <Search size={15} className="absolute left-3 top-2.5 text-gray-400" />
            <input
              type="text"
              placeholder="Search staff name, code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-xs bg-gray-50 focus:bg-white focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Staff Khata Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#163B67] text-white uppercase tracking-wider font-extrabold">
              <tr>
                <th className="py-3.5 px-4">Employee</th>
                <th className="py-3.5 px-4">Salary Basis</th>
                <th className="py-3.5 px-4">Attendance</th>
                <th className="py-3.5 px-4">Earned</th>
                <th className="py-3.5 px-4">Bonus / Ded</th>
                <th className="py-3.5 px-4">Adv / Paid</th>
                <th className="py-3.5 px-4">Balance</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-10 text-center text-gray-400">
                    Calculating payroll from live MongoDB attendance...
                  </td>
                </tr>
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-10 text-center text-gray-400">
                    No matching payroll records found.
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp) => {
                  const p = emp.payroll;
                  const a = emp.attendance;
                  const isAdv = p.balance < 0;
                  const isSettled = p.balance === 0 && p.netPayable > 0;
                  return (
                    <tr key={emp._id} className="hover:bg-blue-50/30 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-gray-800">{emp.displayName}</div>
                        <div className="text-[11px] text-gray-500 font-mono">
                          {emp.employeeCode} • {emp.department}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-bold">
                          {emp.salaryType}
                        </span>
                        <div className="font-bold text-gray-700 mt-1">
                          {formatINR(emp.baseSalary)}
                          {emp.salaryType === 'Hourly' ? '/hr' : emp.salaryType === 'Daily' ? '/day' : '/mo'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-gray-800">
                          {a.presentDays}P • {a.halfDays}H • {a.absentDays}A • {a.approvedLeaveDays}L
                        </div>
                        <div className="text-[11px] text-gray-500">{a.totalWorkingHours}</div>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-gray-800">{formatINR(p.earnedSalary)}</td>
                      <td className="py-3.5 px-4">
                        <div className="text-emerald-700 font-semibold">+{formatINR(p.bonuses + p.overtimePay)}</div>
                        <div className="text-rose-600 font-semibold">-{formatINR(p.deductions)}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-amber-700 font-semibold">Adv: {formatINR(p.advanceGiven)}</div>
                        <div className="text-emerald-700 font-semibold">Paid: {formatINR(p.salaryPaid)}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div
                          className={`font-black text-sm ${
                            isAdv ? 'text-amber-600' : isSettled ? 'text-emerald-600' : 'text-blue-900'
                          }`}
                        >
                          {isAdv ? `(-) ${formatINR(p.absBalance)}` : formatINR(p.absBalance)}
                        </div>
                        <span
                          className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isAdv
                              ? 'bg-amber-100 text-amber-800'
                              : isSettled
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {p.balanceStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-center gap-1 flex-wrap">
                          {!isEmployee && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEntryEmp(emp);
                                  setEntryForm({
                                    entryType: 'ADVANCE',
                                    amount: '',
                                    paymentMode: 'Bank Transfer',
                                    note: '',
                                  });
                                }}
                                className="px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold border border-emerald-200 cursor-pointer"
                              >
                                + Entry
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRateEmp(emp);
                                  setRateForm({
                                    salaryType: emp.salaryType || 'Monthly',
                                    baseSalary: String(emp.baseSalary ?? 25000),
                                  });
                                }}
                                className="px-2 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-700 font-bold border border-amber-200 cursor-pointer"
                              >
                                Rate
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setLedgerEmp(emp)}
                            className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                          >
                            Ledger ({emp.entries?.length || 0})
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadPayslip(emp)}
                            className="px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold border border-rose-200 cursor-pointer"
                          >
                            Payslip PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Khata Entry Modal */}
      {entryEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b">
              <div>
                <h3 className="text-base font-bold text-gray-800">Add Staff Khata Entry</h3>
                <p className="text-xs text-gray-500">
                  {entryEmp.displayName} ({entryEmp.employeeCode}) • {data?.monthLabel}
                </p>
              </div>
              <button onClick={() => setEntryEmp(null)} className="p-1 text-gray-400 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveEntry} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Entry Type</label>
                <select
                  value={entryForm.entryType}
                  onChange={(e) => setEntryForm((p) => ({ ...p, entryType: e.target.value }))}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50 font-semibold"
                >
                  {ENTRY_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Amount (₹) *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={entryForm.amount}
                  onChange={(e) => setEntryForm((p) => ({ ...p, amount: e.target.value }))}
                  placeholder="e.g. 2000"
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Payment Mode</label>
                <select
                  value={entryForm.paymentMode}
                  onChange={(e) => setEntryForm((p) => ({ ...p, paymentMode: e.target.value }))}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                >
                  {PAYMENT_MODES.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Note / Remarks</label>
                <input
                  type="text"
                  value={entryForm.note}
                  onChange={(e) => setEntryForm((p) => ({ ...p, note: e.target.value }))}
                  placeholder="e.g. Diwali advance or salary settlement"
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t">
                <button type="button" onClick={() => setEntryEmp(null)} className="px-4 py-2 text-xs font-semibold text-gray-600">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEntry}
                  className="px-5 py-2 text-xs font-bold text-white bg-[#0a192f] rounded-lg cursor-pointer"
                >
                  {savingEntry ? 'Saving...' : 'Save Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Salary Rate Modal */}
      {rateEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b">
              <div>
                <h3 className="text-base font-bold text-gray-800">Configure Salary Basis</h3>
                <p className="text-xs text-gray-500">
                  {rateEmp.displayName} ({rateEmp.employeeCode})
                </p>
              </div>
              <button onClick={() => setRateEmp(null)} className="p-1 text-gray-400 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveRate} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Salary Type</label>
                <select
                  value={rateForm.salaryType}
                  onChange={(e) => setRateForm((p) => ({ ...p, salaryType: e.target.value }))}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50 font-semibold"
                >
                  <option value="Monthly">Monthly Staff (Fixed Monthly Salary)</option>
                  <option value="Daily">Daily Wage Staff (Per Day Rate)</option>
                  <option value="Hourly">Hourly Staff (Per Hour Rate)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                  {rateForm.salaryType === 'Hourly'
                    ? 'Hourly Rate (₹/hr)'
                    : rateForm.salaryType === 'Daily'
                      ? 'Daily Rate (₹/day)'
                      : 'Monthly Base Salary (₹/month)'}
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={rateForm.baseSalary}
                  onChange={(e) => setRateForm((p) => ({ ...p, baseSalary: e.target.value }))}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t">
                <button type="button" onClick={() => setRateEmp(null)} className="px-4 py-2 text-xs font-semibold text-gray-600">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRate}
                  className="px-5 py-2 text-xs font-bold text-white bg-[#0a192f] rounded-lg cursor-pointer"
                >
                  {savingRate ? 'Updating...' : 'Save Salary Config'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Khata Ledger Modal */}
      {ledgerEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b">
              <div>
                <h3 className="text-base font-bold text-gray-800">
                  Khata Ledger — {ledgerEmp.displayName}
                </h3>
                <p className="text-xs text-gray-500">{data?.monthLabel}</p>
              </div>
              <button onClick={() => setLedgerEmp(null)} className="p-1 text-gray-400 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <div className="mt-4 space-y-2">
              {!ledgerEmp.entries?.length ? (
                <p className="text-center text-xs text-gray-400 py-8">No advances, bonuses, or payments recorded this month.</p>
              ) : (
                ledgerEmp.entries.map((en) => (
                  <div key={en._id} className="flex items-center justify-between p-3 rounded-xl border border-gray-200 bg-gray-50">
                    <div>
                      <div className="text-xs font-bold text-gray-800">
                        {en.entryType} • {formatINR(en.amount)}
                      </div>
                      <div className="text-[11px] text-gray-500">
                        {new Date(en.date).toLocaleDateString('en-IN')} • {en.paymentMode}
                        {en.note ? ` • ${en.note}` : ''}
                      </div>
                    </div>
                    {!isEmployee && (
                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(en._id)}
                        className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </GenericModulePage>
  );
}

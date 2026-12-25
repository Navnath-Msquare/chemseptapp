import React, { useEffect, useState } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import api from '../../services/api';
import { 
  BarChart3, Download, FileSpreadsheet, TrendingUp, Users, Factory, 
  Package, CheckCircle2, Cpu, CalendarOff, Eye, Search, X, Printer,
  FileText, ShieldCheck, ArrowUpRight, Filter, ChevronRight, Building2,
  Clock, Sparkles, Wallet, RefreshCw
} from 'lucide-react';
import { exportToCSV, exportToPDF } from '../../utils/csvExport';
import toast, { Toaster } from 'react-hot-toast';

// Comprehensive ChemSepT Dummy Reports Dataset
const reportsList = [
  {
    id: 'rpt-attendance',
    ref: 'RPT-HR-2026-ATT01',
    title: 'Workforce Attendance & Biometric Shift Audit Report',
    desc: 'Daily shift timings, biometric in/out punch logs, overtime hours, and attendance compliance across plant shifts.',
    category: 'Human Resources',
    format: 'XLSX / CSV / PDF',
    accentColor: 'blue',
    icon: Users,
    kpis: [
      { label: 'Total Headcount', value: '14 Active Staff', change: '+2 new joinees' },
      { label: 'Punched In Today', value: '12 Employees', change: '85.7% Attendance' },
      { label: 'Overtime Logged', value: '18.5 Hours', change: 'Plant Shift A & B' },
      { label: 'Biometric Compliance', value: '98.2%', change: 'Within Grace Period' },
    ],
    headers: ['Emp Code', 'Employee Name', 'Department', 'Designation', 'Shift Time', 'Punch In', 'Punch Out', 'Status', 'Overtime'],
    data: [
      { 'Emp Code': 'EMP-001', 'Employee Name': 'Dr. Ramesh Kulkarni', 'Department': 'Chemical Process & R&D', 'Designation': 'Chief Chemical Engineer', 'Shift Time': '08:30 - 17:00', 'Punch In': '08:30 AM', 'Punch Out': '05:00 PM', 'Status': 'Present', 'Overtime': '0.0 hrs' },
      { 'Emp Code': 'EMP-002', 'Employee Name': 'Sunita Deshmukh', 'Department': 'Manufacturing & Operations', 'Designation': 'Plant Operations Supervisor', 'Shift Time': '08:30 - 17:00', 'Punch In': '08:25 AM', 'Punch Out': '05:30 PM', 'Status': 'Present', 'Overtime': '0.5 hrs' },
      { 'Emp Code': 'EMP-003', 'Employee Name': 'Amitabh Verma', 'Department': 'Quality Assurance & Regulatory', 'Designation': 'Lead QA Chemist', 'Shift Time': '08:30 - 17:00', 'Punch In': '08:45 AM', 'Punch Out': '05:15 PM', 'Status': 'Present', 'Overtime': '0.0 hrs' },
      { 'Emp Code': 'EMP-004', 'Employee Name': 'Pooja Shinde', 'Department': 'Human Resources & Corporate', 'Designation': 'HR Executive', 'Shift Time': '08:30 - 17:00', 'Punch In': '08:50 AM', 'Punch Out': '05:20 PM', 'Status': 'Present', 'Overtime': '0.0 hrs' },
      { 'Emp Code': 'EMP-005', 'Employee Name': 'Vikas Jadhav', 'Department': 'Mechanical & Plant Maintenance', 'Designation': 'Maintenance Engineer', 'Shift Time': '08:00 - 17:30', 'Punch In': '08:00 AM', 'Punch Out': '05:45 PM', 'Status': 'Present', 'Overtime': '1.0 hrs' },
      { 'Emp Code': 'EMP-006', 'Employee Name': 'Prakash Patil', 'Department': 'Supply Chain & Stores', 'Designation': 'Procurement Specialist', 'Shift Time': '08:30 - 17:00', 'Punch In': '08:35 AM', 'Punch Out': '05:00 PM', 'Status': 'Present', 'Overtime': '0.0 hrs' },
      { 'Emp Code': 'EMP-007', 'Employee Name': 'Anjali Sharma', 'Department': 'Chemical Process & R&D', 'Designation': 'Senior Process Specialist', 'Shift Time': '08:30 - 17:00', 'Punch In': '08:40 AM', 'Punch Out': '05:10 PM', 'Status': 'Present', 'Overtime': '0.0 hrs' },
      { 'Emp Code': 'EMP-008', 'Employee Name': 'Sameer Patil', 'Department': 'Manufacturing & Operations', 'Designation': 'Chemical Reactor Operator', 'Shift Time': '08:00 - 17:00', 'Punch In': '07:55 AM', 'Punch Out': '05:30 PM', 'Status': 'Present', 'Overtime': '0.5 hrs' },
      { 'Emp Code': 'EMP-009', 'Employee Name': 'Rohan Kadam', 'Department': 'Supply Chain & Stores', 'Designation': 'Stores Incharge', 'Shift Time': '08:30 - 17:00', 'Punch In': '08:32 AM', 'Punch Out': '05:05 PM', 'Status': 'Present', 'Overtime': '0.0 hrs' },
    ]
  },
  {
    id: 'rpt-production',
    ref: 'RPT-MFG-2026-BCH04',
    title: 'Chemical Manufacturing Batch Output & Yield Ratio Report',
    desc: 'Plant throughput, distillation column batch cycle times, mass transfer efficiency, and output yield percentages.',
    category: 'Manufacturing',
    format: 'XLSX / CSV / PDF',
    accentColor: 'indigo',
    icon: Factory,
    kpis: [
      { label: 'Active Batches', value: '8 Batches', change: 'In Production' },
      { label: 'Total Output Volume', value: '24,500 L / KG', change: '+12% vs Target' },
      { label: 'Average Mass Yield', value: '98.1%', change: 'High Purity Grade' },
      { label: 'Column Efficiency (OEE)', value: '94.8%', change: 'Chakan Plant Unit' },
    ],
    headers: ['Batch Code', 'Chemical Product', 'Reactor Unit', 'Target Volume', 'Actual Output', 'Yield Rate', 'Status', 'Supervisor'],
    data: [
      { 'Batch Code': 'BAT-2026-001', 'Chemical Product': 'High Purity Ethanol 99.9%', 'Reactor Unit': 'Reactor Bay R-101', 'Target Volume': '5,000 Litres', 'Actual Output': '4,920 Litres', 'Yield Rate': '98.4%', 'Status': 'Completed', 'Supervisor': 'Sunita Deshmukh' },
      { 'Batch Code': 'BAT-2026-002', 'Chemical Product': 'Distilled Hexane Solvents', 'Reactor Unit': 'Column C-201', 'Target Volume': '3,500 Litres', 'Actual Output': '3,450 Litres', 'Yield Rate': '98.5%', 'Status': 'In Progress', 'Supervisor': 'Sunita Deshmukh' },
      { 'Batch Code': 'BAT-2026-003', 'Chemical Product': 'Mass Transfer Packing Rings', 'Reactor Unit': 'Extrusion Line 1', 'Target Volume': '1,200 Sets', 'Actual Output': '1,180 Sets', 'Yield Rate': '98.3%', 'Status': 'Completed', 'Supervisor': 'Vikas Jadhav' },
      { 'Batch Code': 'BAT-2026-004', 'Chemical Product': 'Industrial Solvent A-12', 'Reactor Unit': 'Reactor Bay R-103', 'Target Volume': '8,000 Litres', 'Actual Output': '7,780 Litres', 'Yield Rate': '97.2%', 'Status': 'In Progress', 'Supervisor': 'Sunita Deshmukh' },
      { 'Batch Code': 'BAT-2026-005', 'Chemical Product': 'Acid Scrubbing Solution', 'Reactor Unit': 'Tank Bay T-302', 'Target Volume': '4,500 Litres', 'Actual Output': '4,410 Litres', 'Yield Rate': '98.0%', 'Status': 'Quality Check', 'Supervisor': 'Dr. Ramesh Kulkarni' },
      { 'Batch Code': 'BAT-2026-006', 'Chemical Product': 'Bio-Fuel Refining Solvent', 'Reactor Unit': 'Column C-202', 'Target Volume': '6,000 Litres', 'Actual Output': '5,890 Litres', 'Yield Rate': '98.1%', 'Status': 'In Progress', 'Supervisor': 'Sunita Deshmukh' },
    ]
  },
  {
    id: 'rpt-inventory',
    ref: 'RPT-SCM-2026-INV09',
    title: 'Raw Material Consumption & Inventory Valuation Ledger',
    desc: 'Stock turnover ratios, safety stock health, warehouse asset values, and reorder alerts.',
    category: 'Supply Chain',
    format: 'XLSX / CSV / PDF',
    accentColor: 'amber',
    icon: Package,
    kpis: [
      { label: 'Total Chemical SKUs', value: '38 Materials', change: 'Warehouses A & B' },
      { label: 'Total Stock Valuation', value: '₹ 68,45,000', change: 'Audited Balance' },
      { label: 'Low Stock Alerts', value: '3 Critical Items', change: 'PO Raised' },
      { label: 'Stock Turnover', value: '4.2x', change: 'Quarterly Rate' },
    ],
    headers: ['Item Code', 'Chemical Name / Description', 'Category', 'Current Stock', 'Safety Level', 'Unit Price', 'Total Valuation', 'Status'],
    data: [
      { 'Item Code': 'RM-SOLV-01', 'Chemical Name / Description': 'Industrial Methanol Tech Grade', 'Category': 'Solvents', 'Current Stock': '8,400 Litres', 'Safety Level': '2,000 L', 'Unit Price': '₹ 62 / L', 'Total Valuation': '₹ 5,20,800', 'Status': 'Optimal' },
      { 'Item Code': 'RM-SOLV-02', 'Chemical Name / Description': 'Pure Acetone HPLC Grade', 'Category': 'Solvents', 'Current Stock': '1,200 Litres', 'Safety Level': '1,500 L', 'Unit Price': '₹ 145 / L', 'Total Valuation': '₹ 1,74,000', 'Status': 'Low Stock' },
      { 'Item Code': 'RM-ACID-01', 'Chemical Name / Description': 'Concentrated Sulfuric Acid 98%', 'Category': 'Acids', 'Current Stock': '4,500 Litres', 'Safety Level': '1,000 L', 'Unit Price': '₹ 48 / L', 'Total Valuation': '₹ 2,16,000', 'Status': 'Optimal' },
      { 'Item Code': 'RM-CAT-03', 'Chemical Name / Description': 'Nickel Catalyst Pellets', 'Category': 'Catalysts', 'Current Stock': '250 KG', 'Safety Level': '50 KG', 'Unit Price': '₹ 3,200 / KG', 'Total Valuation': '₹ 8,00,000', 'Status': 'Optimal' },
      { 'Item Code': 'EQ-PACK-01', 'Chemical Name / Description': 'Structured Tower Packing SS-316', 'Category': 'Hardware', 'Current Stock': '150 Cub. M', 'Safety Level': '30 Cub. M', 'Unit Price': '₹ 18,500 / M3', 'Total Valuation': '₹ 27,75,000', 'Status': 'Optimal' },
      { 'Item Code': 'RM-CHL-05', 'Chemical Name / Description': 'Potassium Hydroxide Flakes', 'Category': 'Alkali', 'Current Stock': '800 KG', 'Safety Level': '1,000 KG', 'Unit Price': '₹ 95 / KG', 'Total Valuation': '₹ 76,000', 'Status': 'Low Stock' },
    ]
  },
  {
    id: 'rpt-quality',
    ref: 'RPT-QA-2026-QC12',
    title: 'Quality Assurance (QA) & GC Purity Inspection Log',
    desc: 'First pass yield (FPY) rates, test tolerances, gas chromatography purity assays, and regulatory signoffs.',
    category: 'Quality Control',
    format: 'PDF / Audit Ready',
    accentColor: 'emerald',
    icon: CheckCircle2,
    kpis: [
      { label: 'Inspections Completed', value: '43 Tests', change: '100% On Schedule' },
      { label: 'First Pass Yield (FPY)', value: '97.7%', change: 'Pass Rate' },
      { label: 'Critical Deviations', value: '0 Open', change: 'Zero Non-Conformity' },
      { label: 'ISO 9001 Compliance', value: 'Certified', change: 'Valid up to 2028' },
    ],
    headers: ['Inspection ID', 'Sample Material', 'Assay / Test Type', 'Tolerance Spec', 'Measured Value', 'Result', 'Testing Chemist', 'QC Clearance'],
    data: [
      { 'Inspection ID': 'QC-2026-101', 'Sample Material': 'High Purity Ethanol', 'Assay / Test Type': 'Gas Chromatography (GC)', 'Tolerance Spec': '> 99.80% Purity', 'Measured Value': '99.92%', 'Result': 'Pass', 'Testing Chemist': 'Dr. Ramesh Kulkarni', 'QC Clearance': 'Batch Released' },
      { 'Inspection ID': 'QC-2026-102', 'Sample Material': 'Distilled Hexane', 'Assay / Test Type': 'Moisture Titration', 'Tolerance Spec': '< 50 ppm H2O', 'Measured Value': '32 ppm', 'Result': 'Pass', 'Testing Chemist': 'Amitabh Verma', 'QC Clearance': 'Approved' },
      { 'Inspection ID': 'QC-2026-103', 'Sample Material': 'Industrial Solvent A-12', 'Assay / Test Type': 'Boiling Point Range', 'Tolerance Spec': '110.0 - 111.5 °C', 'Measured Value': '110.8 °C', 'Result': 'Pass', 'Testing Chemist': 'Amitabh Verma', 'QC Clearance': 'Approved' },
      { 'Inspection ID': 'QC-2026-104', 'Sample Material': 'Sulfuric Acid 98%', 'Assay / Test Type': 'Acid-Base Titration', 'Tolerance Spec': '98.0 ± 0.5%', 'Measured Value': '98.3%', 'Result': 'Pass', 'Testing Chemist': 'Dr. Ramesh Kulkarni', 'QC Clearance': 'Approved' },
      { 'Inspection ID': 'QC-2026-105', 'Sample Material': 'Reclaimed Solvent Effluent', 'Assay / Test Type': 'Chemical Oxygen Demand', 'Tolerance Spec': '< 250 mg/L', 'Measured Value': '198 mg/L', 'Result': 'Pass', 'Testing Chemist': 'Pooja Shinde', 'QC Clearance': 'Environmental Safe' },
    ]
  },
  {
    id: 'rpt-maintenance',
    ref: 'RPT-ENG-2026-MNT03',
    title: 'Plant Machinery OEE & Preventive Maintenance Report',
    desc: 'Overall Equipment Effectiveness (OEE), MTBF, motor vibration readings, and scheduled service logs.',
    category: 'Engineering',
    format: 'PDF / XLSX',
    accentColor: 'purple',
    icon: Cpu,
    kpis: [
      { label: 'Overall Plant OEE', value: '89.2%', change: 'World Class Benchmark' },
      { label: 'Active Machinery', value: '18 Units', change: 'Zero Critical Breakdown' },
      { label: 'PM Completed', value: '100%', change: 'Weekly Schedule Met' },
      { label: 'Unscheduled Downtime', value: '0.4%', change: 'Low Impact' },
    ],
    headers: ['Machine ID', 'Equipment Name', 'Location / Bay', 'OEE Rating', 'Last Service Date', 'Next Due Date', 'Service Engineer', 'Status'],
    data: [
      { 'Machine ID': 'EQ-COL-01', 'Equipment Name': 'Fractional Distillation Column C-201', 'Location / Bay': 'Bay 1 - Main Floor', 'OEE Rating': '94.2%', 'Last Service Date': '01 Nov 2026', 'Next Due Date': '15 Nov 2026', 'Service Engineer': 'Vikas Jadhav', 'Status': 'Operational' },
      { 'Machine ID': 'EQ-RCT-02', 'Equipment Name': 'Glass-Lined Reactor Bay R-102', 'Location / Bay': 'Bay 2 - Reactor Hall', 'OEE Rating': '91.5%', 'Last Service Date': '31 Oct 2026', 'Next Due Date': '14 Nov 2026', 'Service Engineer': 'Vikas Jadhav', 'Status': 'Operational' },
      { 'Machine ID': 'EQ-PMP-05', 'Equipment Name': 'High Pressure Hastelloy Pump', 'Location / Bay': 'Bay 1 - Feed Station', 'OEE Rating': '88.0%', 'Last Service Date': '28 Oct 2026', 'Next Due Date': '12 Nov 2026', 'Service Engineer': 'Vikas Jadhav', 'Status': 'Operational' },
      { 'Machine ID': 'EQ-SCR-01', 'Equipment Name': 'Multi-Stage Acid Fume Scrubber', 'Location / Bay': 'Roof Ventilation Deck', 'OEE Rating': '96.5%', 'Last Service Date': '30 Oct 2026', 'Next Due Date': '20 Nov 2026', 'Service Engineer': 'Vikas Jadhav', 'Status': 'Operational' },
      { 'Machine ID': 'EQ-BLR-01', 'Equipment Name': 'Industrial Steam Boiler 2-Ton', 'Location / Bay': 'Utility Block', 'OEE Rating': '92.0%', 'Last Service Date': '25 Oct 2026', 'Next Due Date': '25 Nov 2026', 'Service Engineer': 'External Auditor', 'Status': 'Certified' },
    ]
  },
  {
    id: 'rpt-leaves',
    ref: 'RPT-HR-2026-LV07',
    title: 'Leave Quota, Short Leaves & Absenteeism Analytics',
    desc: 'Annual paid leave accruals, casual/sick leave burn down rate by department, and gate-pass hours.',
    category: 'Human Resources',
    format: 'XLSX / PDF',
    accentColor: 'rose',
    icon: CalendarOff,
    kpis: [
      { label: 'Leaves Taken (Month)', value: '6 Days', change: 'Across All Depts' },
      { label: 'Pending Approvals', value: '2 Requests', change: 'Requires HR Review' },
      { label: 'Avg Leave Balance', value: '14.2 Days', change: 'Per Staff Member' },
      { label: 'Absenteeism Index', value: '2.1%', change: 'Healthy Threshold' },
    ],
    headers: ['Emp Code', 'Employee Name', 'Department', 'Leave Category', 'Duration', 'Applied Date', 'Approval Status', 'Remaining Balance'],
    data: [
      { 'Emp Code': 'EMP-001', 'Employee Name': 'Dr. Ramesh Kulkarni', 'Department': 'Chemical Process & R&D', 'Leave Category': 'Paid Privilege Leave', 'Duration': '2 Days', 'Applied Date': '30 Oct 2026', 'Approval Status': 'Approved', 'Remaining Balance': '16 Days' },
      { 'Emp Code': 'EMP-002', 'Employee Name': 'Sunita Deshmukh', 'Department': 'Manufacturing & Operations', 'Leave Category': 'Casual Leave', 'Duration': '1 Day', 'Applied Date': '01 Nov 2026', 'Approval Status': 'Approved', 'Remaining Balance': '11 Days' },
      { 'Emp Code': 'EMP-003', 'Employee Name': 'Amitabh Verma', 'Department': 'Quality Assurance & Regulatory', 'Leave Category': 'Medical Sick Leave', 'Duration': '1 Day', 'Applied Date': '29 Oct 2026', 'Approval Status': 'Approved', 'Remaining Balance': '12 Days' },
      { 'Emp Code': 'EMP-004', 'Employee Name': 'Pooja Shinde', 'Department': 'Human Resources & Corporate', 'Leave Category': 'Short Leave (2 Hrs)', 'Duration': '2 Hours', 'Applied Date': '02 Nov 2026', 'Approval Status': 'Approved', 'Remaining Balance': '18 Days' },
      { 'Emp Code': 'EMP-005', 'Employee Name': 'Vikas Jadhav', 'Department': 'Mechanical & Plant Maintenance', 'Leave Category': 'Emergency Leave', 'Duration': '1 Day', 'Applied Date': '02 Nov 2026', 'Approval Status': 'Pending Review', 'Remaining Balance': '9 Days' },
    ]
  },
];

const categories = ['All', 'Human Resources', 'Manufacturing', 'Supply Chain', 'Quality Control', 'Engineering'];

export default function ReportsAnalytics() {
  const [reports, setReports] = useState(reportsList);
  const [liveSyncing, setLiveSyncing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeReport, setActiveReport] = useState(null);
  const [tableSearch, setTableSearch] = useState('');

  const loadLiveHrReports = async () => {
    try {
      setLiveSyncing(true);
      const now = new Date();
      const month = now.getMonth() + 1;
      const year = now.getFullYear();

      const [dailyRes, payrollRes, leavesRes] = await Promise.allSettled([
        api.get('/attendance/daily-register'),
        api.get('/payroll/summary', { params: { month, year } }),
        api.get('/leaves'),
      ]);

      const updatedList = [...reportsList];

      // 1. Live Daily Attendance Report
      if (dailyRes.status === 'fulfilled' && dailyRes.value?.data?.success) {
        const reg = dailyRes.value.data.data;
        const staffList = reg.employees || reg.staff || [];
        const staffRows = staffList.map((s) => ({
          'Emp Code': s.employeeCode || '-',
          'Employee Name': s.displayName || '-',
          'Department': s.department || 'Operations',
          'Designation': s.designation || 'Staff',
          'Punch In': s.attendance?.checkInTime
            ? new Date(s.attendance.checkInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
            : s.punchInTime
              ? new Date(s.punchInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
              : '-',
          'Punch Out': s.attendance?.checkOutTime
            ? new Date(s.attendance.checkOutTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
            : s.punchOutTime
              ? new Date(s.punchOutTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
              : '-',
          'Hours Worked': s.attendance?.totalWorkingHours || s.workingHoursLabel || '0h 0m',
          'Status': s.status || 'Absent',
        }));

        const sums = reg.summary || {};
        const attIdx = updatedList.findIndex((r) => r.id === 'rpt-attendance');
        if (attIdx >= 0 && staffRows.length > 0) {
          updatedList[attIdx] = {
            ...updatedList[attIdx],
            isLive: true,
            kpis: [
              { label: 'Total Active Staff', value: `${sums.totalStaff || staffRows.length} Staff`, change: `Live Register (${reg.displayDate || reg.date})` },
              { label: 'Present / Late', value: `${sums.presentCount ?? sums.present ?? 0} Staff`, change: `${sums.halfDayCount ?? sums.halfDay ?? 0} Half Day` },
              { label: 'On Leave / Absent', value: `${(sums.onLeaveCount ?? sums.onLeave ?? 0) + (sums.absentCount ?? sums.absent ?? 0)} Staff`, change: `${sums.onLeaveCount ?? sums.onLeave ?? 0} Leave • ${sums.absentCount ?? sums.absent ?? 0} Absent` },
              { label: 'Attendance Source', value: 'Live MongoDB', change: 'Synced Today' },
            ],
            headers: ['Emp Code', 'Employee Name', 'Department', 'Designation', 'Punch In', 'Punch Out', 'Hours Worked', 'Status'],
            data: staffRows,
          };
        }
      }

      // 2. Live PagarBook Payroll & Staff Khata Report
      if (payrollRes.status === 'fulfilled' && payrollRes.value?.data?.success) {
        const pay = payrollRes.value.data.data;
        const payRows = (pay.employees || []).map((e) => ({
          'Emp Code': e.employeeCode || '-',
          'Employee Name': e.displayName || '-',
          'Basis': e.salaryType || 'Monthly',
          'Rate (₹)': `₹${Number(e.baseSalary || 0).toLocaleString('en-IN')}`,
          'Paid Days': `${e.attendance?.paidDays || 0}`,
          'Earned (₹)': `₹${Number(e.payroll?.earnedSalary || 0).toLocaleString('en-IN')}`,
          'Advance (₹)': `₹${Number(e.payroll?.advanceGiven || 0).toLocaleString('en-IN')}`,
          'Paid (₹)': `₹${Number(e.payroll?.salaryPaid || 0).toLocaleString('en-IN')}`,
          'Balance': `${e.payroll?.balanceStatus || 'Settled'} (₹${Number(e.payroll?.absBalance || 0).toLocaleString('en-IN')})`,
        }));
        const totals = pay.companyTotals || {};
        const payrollReport = {
          id: 'rpt-payroll',
          ref: `RPT-PAY-${year}-${String(month).padStart(2, '0')}`,
          title: `PagarBook Payroll, Staff Khata & Advance Ledger (${pay.monthLabel})`,
          desc: 'Live monthly earned wages, hourly/daily calculations, advances given, bonuses, deductions, and net pending balance.',
          category: 'Human Resources',
          format: 'XLSX / CSV / PDF',
          accentColor: 'emerald',
          icon: Wallet,
          isLive: true,
          kpis: [
            { label: 'Total Staff', value: `${totals.totalEmployees || payRows.length} Staff`, change: `${totals.monthlyStaffCount || 0} Monthly • ${totals.hourlyOrDailyCount || 0} Hourly/Daily` },
            { label: 'Total Earned Wages', value: `₹${Number(totals.totalEarned || 0).toLocaleString('en-IN')}`, change: pay.monthLabel },
            { label: 'Advances + Paid', value: `₹${Number((totals.totalAdvance || 0) + (totals.totalPaid || 0)).toLocaleString('en-IN')}`, change: 'Disbursed This Month' },
            { label: 'Net Pending Balance', value: `₹${Number(totals.totalNetBalance || 0).toLocaleString('en-IN')}`, change: 'Live Khata Total' },
          ],
          headers: ['Emp Code', 'Employee Name', 'Basis', 'Rate (₹)', 'Paid Days', 'Earned (₹)', 'Advance (₹)', 'Paid (₹)', 'Balance'],
          data: payRows,
        };
        updatedList.splice(1, 0, payrollReport);
      }

      // 3. Live Leaves & Short Leaves Report
      if (leavesRes.status === 'fulfilled' && leavesRes.value?.data?.success) {
        const leaveList = leavesRes.value.data.data || [];
        if (leaveList.length > 0) {
          const leaveRows = leaveList.map((lv) => ({
            'Emp Code': lv.employeeId?.employeeCode || '-',
            'Employee Name': lv.employeeId?.displayName || 'Employee',
            'Leave Category': lv.leaveType || 'Leave',
            'From Date': lv.startDate ? new Date(lv.startDate).toLocaleDateString('en-IN') : '-',
            'To Date': lv.endDate ? new Date(lv.endDate).toLocaleDateString('en-IN') : '-',
            'Days': `${lv.totalDays ?? 1}`,
            'Approval Status': lv.status || 'Pending',
            'Reason': lv.reason || '-',
          }));
          const pendingCnt = leaveList.filter((l) => l.status === 'Pending').length;
          const approvedCnt = leaveList.filter((l) => l.status === 'Approved').length;
          const halfDayCnt = leaveList.filter((l) => l.leaveType === 'Half Day Leave').length;
          const lvIdx = updatedList.findIndex((r) => r.id === 'rpt-leaves');
          if (lvIdx >= 0) {
            updatedList[lvIdx] = {
              ...updatedList[lvIdx],
              isLive: true,
              kpis: [
                { label: 'Total Leave Records', value: `${leaveList.length} Requests`, change: 'Live MongoDB' },
                { label: 'Pending Approvals', value: `${pendingCnt} Requests`, change: 'Requires HR Review' },
                { label: 'Approved Leaves', value: `${approvedCnt} Requests`, change: `${halfDayCnt} Half-Day Requests` },
                { label: 'Half Day & Casual', value: 'Active', change: 'Synced with Payroll' },
              ],
              headers: ['Emp Code', 'Employee Name', 'Leave Category', 'From Date', 'To Date', 'Days', 'Approval Status', 'Reason'],
              data: leaveRows,
            };
          }
        }
      }

      setReports(updatedList);
      setActiveReport((prev) => (prev ? updatedList.find((r) => r.id === prev.id) || prev : null));
    } catch (err) {
      console.warn('Live HR report sync warning:', err.message);
    } finally {
      setLiveSyncing(false);
    }
  };

  useEffect(() => {
    loadLiveHrReports();
  }, []);

  // Filter reports by category and search term
  const filteredReports = reports.filter((r) => {
    const matchesCat = selectedCategory === 'All' || r.category === selectedCategory;
    const matchesSearch = 
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.ref.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleExportCSV = (report, e) => {
    if (e) e.stopPropagation();
    try {
      exportToCSV(report.data, `${report.ref}_${report.title.replace(/[^a-zA-Z0-9]/g, '_')}.csv`);
      toast.success(`Exported ${report.title} to CSV`);
    } catch (err) {
      toast.error('Failed to export CSV: ' + err.message);
    }
  };

  const handleExportPDF = (report, e) => {
    if (e) e.stopPropagation();
    try {
      exportToPDF(report.data, report.title, `${report.ref}.pdf`);
      toast.success(`Exported ${report.title} to PDF`);
    } catch (err) {
      toast.error('Failed to export PDF: ' + err.message);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Filter table rows inside active report
  const filteredRows = activeReport
    ? activeReport.data.filter((row) => {
        if (!tableSearch) return true;
        return Object.values(row).some((val) =>
          String(val).toLowerCase().includes(tableSearch.toLowerCase())
        );
      })
    : [];

  return (
    <GenericModulePage
      title="Reports & Business Intelligence"
      category="Operations Analytics"
      description="Click on any report box to open interactive datasets, audited logs, and export to CSV or PDF."
      showActions={false}
    >
      <Toaster position="top-right" />

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Categories Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#163B67] text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
          <button
            type="button"
            onClick={loadLiveHrReports}
            disabled={liveSyncing}
            className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={12} className={liveSyncing ? 'animate-spin' : ''} />
            <span>{liveSyncing ? 'Syncing...' : 'Sync Live Data'}</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search reports or ref code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#163B67] focus:bg-white transition"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Reports Grid (Clickable Cards) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredReports.map((report) => {
          const IconComponent = report.icon;
          return (
            <div
              key={report.id}
              onClick={() => {
                setActiveReport(report);
                setTableSearch('');
              }}
              className="group bg-white rounded-2xl border border-slate-200/90 hover:border-[#163B67] shadow-sm hover:shadow-xl transition-all duration-300 p-5 flex flex-col justify-between cursor-pointer relative overflow-hidden"
            >
              {/* Top Accent Line */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#163B67] to-cyan-500 opacity-80 group-hover:opacity-100 transition" />

              <div>
                {/* Header: Category Badge & Ref Code */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-100">
                    <IconComponent size={12} className="text-blue-600" />
                    <span>{report.category}</span>
                    {report.isLive && (
                      <span className="ml-1 px-1.5 py-0.2 bg-emerald-600 text-white rounded text-[9px]">LIVE</span>
                    )}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                    {report.ref}
                  </span>
                </div>

                {/* Report Title */}
                <h3 className="font-bold text-slate-900 text-sm group-hover:text-[#163B67] transition line-clamp-2 leading-snug mb-1.5">
                  {report.title}
                </h3>

                {/* Description */}
                <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed">
                  {report.desc}
                </p>

                {/* Mini KPI Preview Row */}
                <div className="grid grid-cols-2 gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-100 mb-4">
                  <div>
                    <span className="block text-[10px] text-slate-400 uppercase font-semibold">
                      {report.kpis[0].label}
                    </span>
                    <span className="text-xs font-bold text-slate-800">
                      {report.kpis[0].value}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 uppercase font-semibold">
                      {report.kpis[1].label}
                    </span>
                    <span className="text-xs font-bold text-slate-800">
                      {report.kpis[1].value}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Footer: Click prompt and Quick Export */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="inline-flex items-center space-x-1 font-bold text-blue-700 group-hover:translate-x-1 transition-transform">
                  <Eye size={13} />
                  <span>Click to View Report</span>
                </span>

                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={(e) => handleExportCSV(report, e)}
                    className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
                    title="Export CSV"
                  >
                    <Download size={14} />
                  </button>
                  <button
                    onClick={(e) => handleExportPDF(report, e)}
                    className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition"
                    title="Export PDF"
                  >
                    <FileText size={14} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredReports.length === 0 && (
        <div className="py-16 text-center bg-white rounded-2xl border border-dashed border-slate-300">
          <FileText size={36} className="mx-auto text-slate-300 mb-2" />
          <h4 className="text-sm font-bold text-slate-700">No reports found</h4>
          <p className="text-xs text-slate-400">Try adjusting your category filter or search query.</p>
        </div>
      )}

      {/* ============================================================== */}
      {/* DETAILED REPORT VIEWER MODAL (When Card is Clicked) */}
      {/* ============================================================== */}
      {activeReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden">
            
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-gradient-to-r from-[#0a192f] via-[#163B67] to-[#1e3a8a] text-white flex items-start justify-between gap-4 shrink-0">
              <div>
                <div className="flex items-center space-x-2 text-xs text-cyan-300 font-semibold mb-1">
                  <span className="px-2 py-0.5 rounded-full bg-cyan-400/20 text-cyan-200 border border-cyan-400/30 text-[10px] uppercase tracking-wider font-extrabold">
                    {activeReport.category}
                  </span>
                  <span>Ref: {activeReport.ref}</span>
                  <span>•</span>
                  <span>Audited Database Record</span>
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold text-white leading-tight">
                  {activeReport.title}
                </h2>
                <p className="text-xs text-blue-100 mt-1 max-w-3xl">
                  {activeReport.desc}
                </p>
              </div>

              {/* Close Button */}
              <button
                onClick={() => setActiveReport(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition shrink-0"
                title="Close Report"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Subheader & Actions */}
            <div className="p-4 sm:px-6 bg-slate-50 border-b border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
              {/* Search Inside Table */}
              <div className="relative w-full sm:w-72">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter records inside report..."
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#163B67]"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
                <button
                  onClick={() => handleExportCSV(activeReport)}
                  className="flex items-center space-x-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-xs transition"
                >
                  <Download size={13} />
                  <span>Download Excel (CSV)</span>
                </button>
                <button
                  onClick={() => handleExportPDF(activeReport)}
                  className="flex items-center space-x-1 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg shadow-xs transition"
                >
                  <FileText size={13} />
                  <span>Download PDF</span>
                </button>
                <button
                  onClick={handlePrint}
                  className="hidden sm:flex items-center space-x-1 px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold rounded-lg transition"
                >
                  <Printer size={13} />
                  <span>Print</span>
                </button>
              </div>
            </div>

            {/* Modal Body: KPIs & Full Data Table */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
              {/* KPI Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {activeReport.kpis.map((kpi, idx) => (
                  <div key={idx} className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl">
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      {kpi.label}
                    </span>
                    <span className="block text-base font-extrabold text-slate-900 mt-0.5">
                      {kpi.value}
                    </span>
                    <span className="block text-[10px] font-semibold text-emerald-600 mt-0.5">
                      {kpi.change}
                    </span>
                  </div>
                ))}
              </div>

              {/* Report Data Table */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead className="bg-[#163B67] text-white uppercase text-[10px] tracking-wider font-extrabold">
                      <tr>
                        {activeReport.headers.map((h, i) => (
                          <th key={i} className="py-3 px-4 whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {filteredRows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-blue-50/50 transition">
                          {activeReport.headers.map((h, cIdx) => {
                            const val = row[h];
                            const isStatus = h.toLowerCase().includes('status') || h.toLowerCase().includes('result') || h.toLowerCase().includes('clearance');
                            
                            let badgeClass = 'text-slate-800';
                            if (isStatus) {
                              if (val === 'Present' || val === 'Completed' || val === 'Pass' || val === 'Approved' || val === 'Optimal' || val === 'Operational' || val === 'Certified' || val === 'Batch Released' || val === 'Environmental Safe') {
                                badgeClass = 'bg-emerald-100 text-emerald-800 border border-emerald-200';
                              } else if (val === 'In Progress' || val === 'Quality Check' || val === 'Pending Review' || val === 'Low Stock') {
                                badgeClass = 'bg-amber-100 text-amber-800 border border-amber-200';
                              } else {
                                badgeClass = 'bg-rose-100 text-rose-800 border border-rose-200';
                              }
                            }

                            return (
                              <td key={cIdx} className="py-3 px-4 whitespace-nowrap text-slate-700">
                                {isStatus ? (
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${badgeClass}`}>
                                    {val}
                                  </span>
                                ) : (
                                  <span className={cIdx === 0 ? 'font-mono font-semibold text-blue-900' : ''}>
                                    {val}
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredRows.length === 0 && (
                  <div className="py-8 text-center text-xs text-slate-400">
                    No matching records found for "{tableSearch}"
                  </div>
                )}
              </div>

              {/* ChemSepT Official Footer Stamp */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-2">
                <div className="flex items-center space-x-2">
                  <ShieldCheck size={16} className="text-emerald-600" />
                  <span className="font-semibold text-slate-700">
                    ChemSepT Engineering Solutions Pvt. Ltd. • ISO 9001:2015 Operations Audit
                  </span>
                </div>
                <span>Showing {filteredRows.length} of {activeReport.data.length} Total Records</span>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-between shrink-0">
              <span className="text-xs text-slate-400">
                Generated from MongoDB Plant Datasets
              </span>
              <button
                onClick={() => setActiveReport(null)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-xl transition"
              >
                Close Report
              </button>
            </div>

          </div>
        </div>
      )}

    </GenericModulePage>
  );
}

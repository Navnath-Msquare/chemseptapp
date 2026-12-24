import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Users, 
  UserCheck, 
  UserX, 
  CalendarOff, 
  Clock, 
  FileCheck, 
  Network, 
  TrendingUp, 
  AlertCircle,
  Package,
  Layers,
  RefreshCw,
  Calendar,
  Sun,
  Zap,
  CheckCircle2,
  X,
  Search,
  Download,
  ArrowUpRight,
  ExternalLink,
  Phone,
  Mail,
  MapPin,
  Building2,
  AlertTriangle,
  Clock4,
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell
} from 'recharts';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { exportToCSV } from '../../utils/csvExport';

const CustomAttendanceTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const isSunday = data.isSunday;
    const isSundayWorked = data.isSundayWorked || (isSunday && data.present > 0);

    return (
      <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-xl border border-gray-200 shadow-xl text-xs space-y-1.5 min-w-[210px]">
        <div className="flex items-center justify-between border-b border-gray-100 pb-1.5 font-bold text-gray-800">
          <span>{data.fullDay || label} ({data.date})</span>
          {isSunday && (
            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
              isSundayWorked 
                ? 'bg-amber-100 text-amber-800 border border-amber-300' 
                : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
            }`}>
              {isSundayWorked ? '⚡ Sunday Duty' : '🏖️ Weekly Off'}
            </span>
          )}
        </div>

        {isSunday ? (
          isSundayWorked ? (
            <div className="space-y-1 text-gray-700">
              <div className="flex items-center justify-between text-amber-700 font-bold">
                <span>Sunday Work Shift:</span>
                <span className="text-sm bg-amber-100 px-1.5 py-0.5 rounded">{data.present} Staff Present</span>
              </div>
              {data.workerNames && (
                <p className="text-[11px] text-gray-700 bg-amber-50 p-2 rounded-lg border border-amber-200 leading-tight">
                  <span className="font-semibold text-gray-900">On Duty: </span>{data.workerNames}
                </p>
              )}
              <p className="text-[10px] text-gray-500 italic">Scheduled off-day with authorized emergency/maintenance work.</p>
            </div>
          ) : (
            <div className="py-1 text-gray-600 space-y-1">
              <p className="font-semibold text-emerald-700 flex items-center space-x-1">
                <span>🏖️ Official Weekly Off</span>
              </p>
              <p className="text-[11px] text-gray-500 leading-tight">
                0 Staff worked. Regular weekly holiday (No absence marked for employees).
              </p>
            </div>
          )
        ) : (
          <div className="space-y-1 pt-0.5">
            <div className="flex items-center justify-between text-[#163B67] font-semibold">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#163B67]"/> Present:</span>
              <span className="font-bold">{data.present}</span>
            </div>
            <div className="flex items-center justify-between text-rose-600 font-semibold">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-rose-500"/> Absent:</span>
              <span className="font-bold">{data.absent}</span>
            </div>
            <div className="flex items-center justify-between text-amber-600 font-semibold">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500"/> On Leave:</span>
              <span className="font-bold">{data.leave}</span>
            </div>
            {data.workerNames && (
              <p className="text-[10px] text-gray-500 pt-1 border-t border-gray-50 truncate max-w-[220px]">
                {data.workerNames}
              </p>
            )}
          </div>
        )}
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [selectedWeek, setSelectedWeek] = useState('current');
  const [togglingSunday, setTogglingSunday] = useState(false);
  const [activeModal, setActiveModal] = useState(null);
  const [modalSearch, setModalSearch] = useState('');

  const [statsData, setStatsData] = useState({
    totalEmployees: 6,
    activeEmployees: 6,
    presentToday: 5,
    absentToday: 1,
    employeesOnLeave: 0,
    pendingLeaveRequests: 2,
    pendingTaskSheets: 1,
    totalDepartments: 6,
    activeBatches: 1,
    lowStockCount: 2,
  });

  const [drilldowns, setDrilldowns] = useState({
    totalEmployees: [],
    presentToday: [],
    absentToday: [],
    onLeave: [],
    pendingTasks: [],
    activeBatches: [],
    departments: [],
    lowStock: [],
  });

  const [chartsData, setChartsData] = useState({
    attendanceTrends: [],
    deptDistribution: [],
    productionTrends: [],
  });

  const [recentActivities, setRecentActivities] = useState([]);

  const fetchDashboardData = async (week = selectedWeek) => {
    try {
      setLoading(true);
      const res = await api.get('/dashboard/stats', { params: { week } });
      if (res.data?.success && res.data.data) {
        const { statistics, charts, recentActivities: acts, drilldowns: dls } = res.data.data;
        if (statistics) setStatsData(statistics);
        if (charts) setChartsData(charts);
        if (acts) setRecentActivities(acts);
        if (dls) setDrilldowns(dls);
      }
    } catch (err) {
      console.warn('Dashboard API fallback used:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleWeekChange = (week) => {
    setSelectedWeek(week);
    fetchDashboardData(week);
  };

  const handleToggleSundayDuty = async () => {
    try {
      setTogglingSunday(true);
      const res = await api.post('/attendance/toggle-sunday-duty');
      toast.success(res.data.message || 'Sunday attendance updated in database!');
      await fetchDashboardData(selectedWeek);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to toggle Sunday shift');
    } finally {
      setTogglingSunday(false);
    }
  };

  useEffect(() => {
    fetchDashboardData(selectedWeek);
  }, []);

  const sundayRecord = chartsData.attendanceTrends?.find(item => item.isSunday || item.day === 'Sun');
  const hasSundayWork = sundayRecord && sundayRecord.present > 0;

  const stats = [
    { 
      id: 'totalEmployees',
      title: 'Total Employees', 
      value: statsData.totalEmployees, 
      icon: Users, 
      change: 'Active staff count', 
      color: 'bg-blue-50 text-blue-700',
      badge: 'View All Staff',
      route: '/employees',
    },
    { 
      id: 'presentToday',
      title: 'Present Today', 
      value: statsData.presentToday, 
      icon: UserCheck, 
      change: 'Biometric punches', 
      color: 'bg-green-50 text-green-700',
      badge: 'View Present',
      route: '/attendance',
    },
    { 
      id: 'absentToday',
      title: 'Absent Today', 
      value: statsData.absentToday, 
      icon: UserX, 
      change: 'Unaccounted staff', 
      color: 'bg-red-50 text-red-700',
      badge: 'View Absent',
      route: '/attendance',
    },
    { 
      id: 'onLeave',
      title: 'On Leave', 
      value: statsData.employeesOnLeave, 
      icon: CalendarOff, 
      change: `${statsData.pendingLeaveRequests} Pending Requests`, 
      color: 'bg-amber-50 text-amber-700',
      badge: 'View Leaves',
      route: '/leaves',
    },
    { 
      id: 'pendingTasks',
      title: 'Pending Tasks', 
      value: statsData.pendingTaskSheets, 
      icon: Clock, 
      change: 'Sheets to review', 
      color: 'bg-purple-50 text-purple-700',
      badge: 'Review Tasks',
      route: '/tasks',
    },
    { 
      id: 'activeBatches',
      title: 'Active Batches', 
      value: statsData.activeBatches, 
      icon: Layers, 
      change: 'Shop floor orders', 
      color: 'bg-indigo-50 text-indigo-700',
      badge: 'View Batches',
      route: '/production',
    },
    { 
      id: 'totalDepartments',
      title: 'Total Departments', 
      value: statsData.totalDepartments, 
      icon: Network, 
      change: 'Active divisions', 
      color: 'bg-sky-50 text-sky-700',
      badge: 'View Depts',
      route: '/departments',
    },
    { 
      id: 'lowStock',
      title: 'Inventory Alerts', 
      value: statsData.lowStockCount, 
      icon: AlertCircle, 
      change: 'Low / Critical Stock', 
      color: 'bg-rose-50 text-rose-700',
      badge: 'View Alerts',
      route: '/inventory',
    },
  ];

  const renderDrilldownModal = () => {
    if (!activeModal) return null;

    let title = '';
    let description = '';
    let icon = null;
    let tableHeaders = [];
    let items = [];
    let route = '';

    const q = modalSearch.toLowerCase().trim();

    switch (activeModal) {
      case 'totalEmployees':
        title = 'All Registered Employees';
        description = 'Complete enterprise and shop floor workforce records from MongoDB';
        icon = <Users className="text-blue-600" size={22} />;
        route = '/employees';
        tableHeaders = ['Code', 'Employee', 'Department', 'Designation', 'Official Email', 'Contact', 'Status'];
        items = (drilldowns.totalEmployees || []).filter((emp) =>
          !q ||
          emp.displayName?.toLowerCase().includes(q) ||
          emp.employeeCode?.toLowerCase().includes(q) ||
          emp.departmentId?.name?.toLowerCase().includes(q) ||
          emp.officialEmail?.toLowerCase().includes(q)
        );
        break;

      case 'presentToday':
        title = 'Present Workforce Today';
        description = 'Employees who checked in today via turnstile / biometric punches';
        icon = <UserCheck className="text-green-600" size={22} />;
        route = '/attendance';
        tableHeaders = ['Employee', 'Department & Role', 'Check-In Time', 'Punctuality', 'Turnstile Gate', 'Status'];
        items = (drilldowns.presentToday || []).filter((att) =>
          !q ||
          att.employeeId?.displayName?.toLowerCase().includes(q) ||
          att.employeeId?.employeeCode?.toLowerCase().includes(q) ||
          att.employeeId?.departmentId?.name?.toLowerCase().includes(q)
        );
        break;

      case 'absentToday':
        title = 'Absent Workforce Today';
        description = 'Active personnel with no biometric punch or approved leave on record today';
        icon = <UserX className="text-rose-600" size={22} />;
        route = '/attendance';
        tableHeaders = ['Employee', 'Code', 'Department', 'Designation', 'Official Email', 'Contact Phone', 'Status'];
        items = (drilldowns.absentToday || []).filter((emp) =>
          !q ||
          emp.displayName?.toLowerCase().includes(q) ||
          emp.employeeCode?.toLowerCase().includes(q) ||
          emp.departmentId?.name?.toLowerCase().includes(q) ||
          emp.officialEmail?.toLowerCase().includes(q)
        );
        break;

      case 'onLeave':
        title = 'Staff Leaves & Applications';
        description = 'Active approved leave applications and pending requests';
        icon = <CalendarOff className="text-amber-600" size={22} />;
        route = '/leaves';
        tableHeaders = ['Employee', 'Leave Type', 'Duration', 'Dates', 'Reason', 'Approval Status'];
        items = (drilldowns.onLeave || []).filter((l) =>
          !q ||
          l.employeeId?.displayName?.toLowerCase().includes(q) ||
          l.leaveType?.toLowerCase().includes(q) ||
          l.reason?.toLowerCase().includes(q)
        );
        break;

      case 'pendingTasks':
        title = 'Submitted Daily Task Sheets';
        description = 'Work logs submitted by staff awaiting manager / admin review';
        icon = <Clock className="text-purple-600" size={22} />;
        route = '/tasks';
        tableHeaders = ['Employee', 'Project', 'Task Title & Scope', 'Hours', 'Blockers', 'Status'];
        items = (drilldowns.pendingTasks || []).filter((t) =>
          !q ||
          t.employeeId?.displayName?.toLowerCase().includes(q) ||
          t.projectName?.toLowerCase().includes(q) ||
          t.taskTitle?.toLowerCase().includes(q)
        );
        break;

      case 'activeBatches':
        title = 'Active Production Batches';
        description = 'Active chemical & separation equipment manufacturing orders';
        icon = <Layers className="text-indigo-600" size={22} />;
        route = '/production';
        tableHeaders = ['Batch Code', 'Product Name', 'Target Qty', 'Completed Qty', 'Progress', 'Status'];
        items = (drilldowns.activeBatches || []).filter((b) =>
          !q ||
          b.batchCode?.toLowerCase().includes(q) ||
          b.productName?.toLowerCase().includes(q) ||
          b.productId?.name?.toLowerCase().includes(q)
        );
        break;

      case 'totalDepartments':
        title = 'Departments & Operating Units';
        description = 'Operational divisions and active staff allocations';
        icon = <Network className="text-sky-600" size={22} />;
        route = '/departments';
        tableHeaders = ['Code', 'Department Name', 'Department Head', 'Operating Budget', 'Staff Headcount'];
        items = (drilldowns.departments || []).filter((d) =>
          !q ||
          d.code?.toLowerCase().includes(q) ||
          d.name?.toLowerCase().includes(q) ||
          d.managerName?.toLowerCase().includes(q)
        );
        break;

      case 'lowStock':
        title = 'Inventory Low & Critical Stock Alerts';
        description = 'Items and raw materials reaching or below reorder threshold';
        icon = <AlertCircle className="text-rose-600" size={22} />;
        route = '/inventory';
        tableHeaders = ['Item Code', 'Material Name', 'Category', 'Current Stock', 'Min Level', 'Unit', 'Alert Level'];
        items = (drilldowns.lowStock || []).filter((i) =>
          !q ||
          i.itemCode?.toLowerCase().includes(q) ||
          i.name?.toLowerCase().includes(q) ||
          i.category?.toLowerCase().includes(q)
        );
        break;

      default:
        return null;
    }

    const handleExportModalData = () => {
      exportToCSV(items, `${activeModal}_report.csv`);
      toast.success('CSV downloaded successfully!');
    };

    return (
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in">
        <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-gray-100 overflow-hidden my-auto flex flex-col max-h-[90vh]">
          {/* Modal Header */}
          <div className="bg-gradient-to-r from-[#0a192f] via-[#0f294a] to-[#163B67] p-5 text-white flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/20">
                {icon}
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-base sm:text-lg font-black tracking-wide text-white">{title}</h3>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-cyan-400/20 text-cyan-200 border border-cyan-400/30">
                    {items.length} records
                  </span>
                </div>
                <p className="text-xs text-blue-100 font-medium">{description}</p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={handleExportModalData}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-semibold transition border border-white/20"
                title="Export CSV"
              >
                <Download size={13} />
                <span className="hidden sm:inline">Export CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Search Bar inside Modal */}
          <div className="p-4 bg-gray-50 border-b border-gray-100 flex items-center justify-between gap-3 shrink-0">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={modalSearch}
                onChange={(e) => setModalSearch(e.target.value)}
                placeholder="Search across records..."
                className="w-full pl-9 pr-4 py-2 text-xs bg-white rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#163B67] transition"
              />
            </div>
            {modalSearch && (
              <button
                onClick={() => setModalSearch('')}
                className="text-xs text-gray-500 hover:text-gray-800 underline shrink-0 font-medium"
              >
                Clear
              </button>
            )}
          </div>

          {/* Modal Table Content */}
          <div className="p-4 overflow-y-auto flex-1">
            {items.length === 0 ? (
              <div className="py-12 text-center text-gray-500 text-xs">
                <AlertTriangle size={32} className="mx-auto text-amber-500 mb-2 opacity-80" />
                <p className="font-semibold text-gray-700">No records found</p>
                <p className="text-gray-400 mt-0.5">Try refining your search keyword or check data synchronization.</p>
              </div>
            ) : (
              <div className="border border-gray-100 rounded-xl overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-100/80 text-gray-700 uppercase font-bold text-[10px] tracking-wider border-b border-gray-200">
                    <tr>
                      {tableHeaders.map((head, i) => (
                        <th key={i} className="py-3 px-3.5">{head}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                    {activeModal === 'presentToday' && items.map((att, i) => (
                      <tr key={i} className="hover:bg-blue-50/50 transition">
                        <td className="py-3 px-3.5 font-bold text-gray-900 flex items-center space-x-2">
                          <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs shrink-0">
                            {(att.employeeId?.displayName || 'E')[0]}
                          </div>
                          <div>
                            <div>{att.employeeId?.displayName || 'Staff Member'}</div>
                            <div className="text-[10px] text-gray-400 font-mono">{att.employeeId?.employeeCode || 'EMP-00' + (i + 1)}</div>
                          </div>
                        </td>
                        <td className="py-3 px-3.5">
                          <div className="text-gray-800">{att.employeeId?.departmentId?.name || 'Plant Operations'}</div>
                          <div className="text-[10px] text-gray-400">{att.employeeId?.designationId?.title || 'Engineer'}</div>
                        </td>
                        <td className="py-3 px-3.5 font-mono text-gray-800">
                          {att.checkInTime ? new Date(att.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }) : '-'}
                        </td>
                        <td className="py-3 px-3.5">
                          {att.isLate ? (
                            <span className="text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200 text-[10px]">
                              Late ({att.lateMinutes}m)
                            </span>
                          ) : (
                            <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[10px]">
                              On Time
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3.5 text-gray-500 text-[11px] truncate max-w-[180px]">
                          {att.checkInLocation?.address || 'Chakan Plant Turnstile Gate'}
                        </td>
                        <td className="py-3 px-3.5">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            Present
                          </span>
                        </td>
                      </tr>
                    ))}

                    {activeModal === 'absentToday' && items.map((emp, i) => (
                      <tr key={i} className="hover:bg-rose-50/40 transition">
                        <td className="py-3 px-3.5 font-bold text-gray-900 flex items-center space-x-2">
                          <div className="w-7 h-7 rounded-full bg-rose-100 text-rose-800 flex items-center justify-center font-bold text-xs shrink-0">
                            {(emp.displayName || 'E')[0]}
                          </div>
                          <div>
                            <div>{emp.displayName}</div>
                            <div className="text-[10px] text-gray-400 font-mono">{emp.employeeCode || '—'}</div>
                          </div>
                        </td>
                        <td className="py-3 px-3.5 font-mono text-gray-600">{emp.employeeCode || '—'}</td>
                        <td className="py-3 px-3.5 font-semibold text-gray-800">{emp.departmentId?.name || 'Department'}</td>
                        <td className="py-3 px-3.5 text-gray-600">{emp.designationId?.title || 'Staff'}</td>
                        <td className="py-3 px-3.5 font-mono text-gray-600">{emp.officialEmail || '—'}</td>
                        <td className="py-3 px-3.5 font-mono text-gray-800">{emp.personal?.personalMobile || emp.personalMobile || emp.mobile || '—'}</td>
                        <td className="py-3 px-3.5">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                            Absent (No Punch)
                          </span>
                        </td>
                      </tr>
                    ))}

                    {activeModal === 'totalEmployees' && items.map((emp, i) => (
                      <tr key={i} className="hover:bg-blue-50/40 transition">
                        <td className="py-3 px-3.5 font-mono font-bold text-gray-700">{emp.employeeCode || '—'}</td>
                        <td className="py-3 px-3.5 font-bold text-gray-900">{emp.displayName}</td>
                        <td className="py-3 px-3.5">{emp.departmentId?.name || 'Department'}</td>
                        <td className="py-3 px-3.5 text-gray-600">{emp.designationId?.title || 'Staff'}</td>
                        <td className="py-3 px-3.5 font-mono text-gray-600">{emp.officialEmail || '—'}</td>
                        <td className="py-3 px-3.5 font-mono">{emp.personal?.personalMobile || emp.personalMobile || emp.mobile || '—'}</td>
                        <td className="py-3 px-3.5">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                            {emp.status || 'Active'}
                          </span>
                        </td>
                      </tr>
                    ))}

                    {activeModal === 'onLeave' && items.map((l, i) => (
                      <tr key={i} className="hover:bg-amber-50/40 transition">
                        <td className="py-3 px-3.5 font-bold text-gray-900">{l.employeeId?.displayName || 'Employee'}</td>
                        <td className="py-3 px-3.5 font-semibold text-gray-800">{l.leaveType || l.type || 'Casual Leave'}</td>
                        <td className="py-3 px-3.5 font-mono">{l.totalDays || l.days || 1} Day(s)</td>
                        <td className="py-3 px-3.5 text-gray-600">
                          {new Date(l.startDate || l.start).toLocaleDateString('en-IN')} - {new Date(l.endDate || l.end).toLocaleDateString('en-IN')}
                        </td>
                        <td className="py-3 px-3.5 text-gray-600 max-w-[200px] truncate">{l.reason}</td>
                        <td className="py-3 px-3.5">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            l.status === 'Approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {l.status}
                          </span>
                        </td>
                      </tr>
                    ))}

                    {activeModal === 'pendingTasks' && items.map((t, i) => (
                      <tr key={i} className="hover:bg-purple-50/40 transition">
                        <td className="py-3 px-3.5 font-bold text-gray-900">{t.employeeId?.displayName || 'Engineer'}</td>
                        <td className="py-3 px-3.5 font-semibold text-[#163B67]">{t.projectName}</td>
                        <td className="py-3 px-3.5">
                          <div className="font-semibold text-gray-800">{t.taskTitle}</div>
                          <div className="text-[10px] text-gray-400 truncate max-w-[220px]">{t.description}</div>
                        </td>
                        <td className="py-3 px-3.5 font-mono font-bold text-purple-700">{t.totalHours} hrs</td>
                        <td className="py-3 px-3.5 text-gray-500 text-[11px]">{t.blockers || 'None'}</td>
                        <td className="py-3 px-3.5">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                            {t.status}
                          </span>
                        </td>
                      </tr>
                    ))}

                    {activeModal === 'activeBatches' && items.map((b, i) => (
                      <tr key={i} className="hover:bg-indigo-50/40 transition">
                        <td className="py-3 px-3.5 font-mono font-bold text-indigo-700">{b.batchCode}</td>
                        <td className="py-3 px-3.5 font-bold text-gray-900">{b.productName || b.productId?.name || 'Equipment'}</td>
                        <td className="py-3 px-3.5 font-mono">{b.targetQuantity} units</td>
                        <td className="py-3 px-3.5 font-mono font-bold text-emerald-700">{b.completedQuantity} units</td>
                        <td className="py-3 px-3.5">
                          <div className="w-24 bg-gray-200 rounded-full h-2 overflow-hidden">
                            <div
                              className="bg-indigo-600 h-2 rounded-full"
                              style={{ width: `${Math.min(100, Math.round(((b.completedQuantity || 0) / (b.targetQuantity || 1)) * 100))}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3 px-3.5">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                            {b.status}
                          </span>
                        </td>
                      </tr>
                    ))}

                    {activeModal === 'totalDepartments' && items.map((d, i) => (
                      <tr key={i} className="hover:bg-sky-50/40 transition">
                        <td className="py-3 px-3.5 font-mono font-bold text-sky-700">{d.code}</td>
                        <td className="py-3 px-3.5 font-bold text-gray-900">{d.name}</td>
                        <td className="py-3 px-3.5 font-semibold text-gray-700">{d.managerName || 'Plant Operations Head'}</td>
                        <td className="py-3 px-3.5 font-mono text-gray-600">{d.budget || '₹ 45,00,000'}</td>
                        <td className="py-3 px-3.5">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800">
                            {d.headcount || 1} staff
                          </span>
                        </td>
                      </tr>
                    ))}

                    {activeModal === 'lowStock' && items.map((item, i) => (
                      <tr key={i} className="hover:bg-rose-50/40 transition">
                        <td className="py-3 px-3.5 font-mono font-bold text-gray-700">{item.itemCode || item.code}</td>
                        <td className="py-3 px-3.5 font-bold text-gray-900">{item.name}</td>
                        <td className="py-3 px-3.5 text-gray-600">{item.category}</td>
                        <td className="py-3 px-3.5 font-mono font-bold text-rose-700">{item.currentStock} {item.unit}</td>
                        <td className="py-3 px-3.5 font-mono text-gray-600">{item.minStockLevel || 10} {item.unit}</td>
                        <td className="py-3 px-3.5 text-gray-500 uppercase text-[10px] font-mono">{item.unit}</td>
                        <td className="py-3 px-3.5">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                            {item.status || 'Low Stock'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="p-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                const target = route;
                setActiveModal(null);
                if (target) navigate(target);
              }}
              className="flex items-center space-x-1.5 text-xs font-bold text-[#163B67] hover:underline"
            >
              <span>Go to Full Module Page</span>
              <ExternalLink size={13} />
            </button>

            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="px-5 py-2 bg-[#0a192f] hover:bg-[#163B67] text-white text-xs font-bold rounded-xl transition shadow-md"
            >
              Close Window
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <Toaster position="top-right" />
      {/* Top Banner / Welcome */}
      <div className="bg-gradient-to-r from-[#163B67] to-[#1e4d85] rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {user?.name ? `Welcome, ${user.name}` : 'ChemSepT Operations Control Center'}
          </h2>
          <p className="text-blue-100 text-sm mt-1 max-w-xl">
            Live database synchronisation active across plant operations, workforce attendance, quality management, and administrative workflows.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchDashboardData}
            className="flex items-center space-x-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-medium text-xs rounded-lg transition border border-white/20"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Sync MongoDB</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Cards (Clickable Drilldowns) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div
              key={idx}
              onClick={() => {
                setActiveModal(stat.id);
                setModalSearch('');
              }}
              className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm hover:shadow-lg hover:border-blue-400 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group relative overflow-hidden"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider group-hover:text-[#163B67] transition">
                  {stat.title}
                </span>
                <div className={`p-2 rounded-lg ${stat.color} group-hover:scale-110 transition`}>
                  <Icon size={20} />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-3xl font-extrabold text-gray-800 tracking-tight">
                  {stat.value}
                </span>
                <span className="text-xs font-semibold text-gray-500 flex items-center gap-1 group-hover:text-blue-600 transition">
                  {stat.change}
                  <ArrowUpRight size={13} className="opacity-0 group-hover:opacity-100 transition" />
                </span>
              </div>
              <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-[11px] font-semibold text-blue-600">
                <span className="flex items-center gap-1">
                  <span>Click for details</span>
                  <ArrowUpRight size={12} />
                </span>
                <span className="px-1.5 py-0.5 bg-blue-50 text-blue-800 rounded text-[10px] font-bold uppercase">
                  {stat.badge}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Attendance Trends (Monday to Sunday) */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="font-bold text-gray-800 text-base">Weekly Workforce Attendance</h3>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-[#163B67] border border-blue-200">
                    Mon - Sun Cycle
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">
                  Monday to Sunday attendance. Sunday is weekly off (Holiday); Sunday duty is automatically shown when worked.
                </p>
              </div>

              <div className="flex items-center space-x-2 flex-wrap">
                {/* Week Selector */}
                <div className="bg-gray-100 p-0.5 rounded-lg flex text-xs">
                  <button
                    type="button"
                    onClick={() => handleWeekChange('current')}
                    className={`px-2.5 py-1 rounded-md font-semibold transition ${
                      selectedWeek === 'current'
                        ? 'bg-white text-[#163B67] shadow-sm'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    This Week
                  </button>
                  <button
                    type="button"
                    onClick={() => handleWeekChange('previous')}
                    className={`px-2.5 py-1 rounded-md font-semibold transition ${
                      selectedWeek === 'previous'
                        ? 'bg-white text-[#163B67] shadow-sm'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    Previous Week
                  </button>
                </div>

                {/* Simulate / Toggle Sunday Work */}
                <button
                  type="button"
                  onClick={handleToggleSundayDuty}
                  disabled={togglingSunday}
                  title="Test Sunday shift logic: toggles between 0 attendees (Weekly Off) and active emergency workers"
                  className={`flex items-center space-x-1.5 px-3 py-1 rounded-lg text-xs font-bold transition border ${
                    hasSundayWork
                      ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-300'
                  }`}
                >
                  <Sun size={13} className={hasSundayWork ? 'text-amber-600' : 'text-emerald-600'} />
                  <span>{hasSundayWork ? 'Reset Sunday Off' : 'Test Sunday Work'}</span>
                </button>
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartsData.attendanceTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="presentGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#163B67" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#163B67" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis 
                    dataKey="day" 
                    stroke="#64748B" 
                    fontSize={12} 
                    fontWeight={600}
                    tickLine={false} 
                    tickFormatter={(val) => val === 'Sun' ? 'Sun (Off)' : val}
                  />
                  <YAxis stroke="#9CA3AF" fontSize={12} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomAttendanceTooltip />} />
                  <Area type="monotone" dataKey="present" stroke="#163B67" strokeWidth={2.5} fillOpacity={1} fill="url(#presentGrad)" name="Present" />
                  <Area type="monotone" dataKey="absent" stroke="#EF4444" strokeWidth={1.5} fill="#FEE2E2" name="Absent" />
                  <Area type="monotone" dataKey="leave" stroke="#F59E0B" strokeWidth={1.5} fill="#FEF3C7" name="On Leave" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Bottom Informative Status Strip */}
          <div className="mt-4 pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-1.5 text-gray-700">
                <span className="w-2.5 h-2.5 rounded-full bg-[#163B67]" />
                <span className="font-semibold">Present</span>
              </div>
              <div className="flex items-center space-x-1.5 text-gray-700">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                <span className="font-semibold">Absent</span>
              </div>
              <div className="flex items-center space-x-1.5 text-gray-700">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <span className="font-semibold">Approved Leave</span>
              </div>
            </div>

            <div>
              {hasSundayWork ? (
                <span className="inline-flex items-center space-x-1.5 text-amber-900 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200 font-semibold text-[11px]">
                  <Zap size={13} className="text-amber-600" />
                  <span>Sunday Shift Active: {sundayRecord.present} employees on duty ({sundayRecord.workerNames})</span>
                </span>
              ) : (
                <span className="inline-flex items-center space-x-1.5 text-emerald-900 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200 font-medium text-[11px]">
                  <CheckCircle2 size={13} className="text-emerald-600" />
                  <span>Sunday: Official Weekly Off (0 Worked, Standard Holiday)</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Department Distribution */}
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col">
          <h3 className="font-bold text-gray-800 text-base mb-1">Department Headcount</h3>
          <p className="text-xs text-gray-400 mb-4">Live distribution by division</p>
          <div className="h-60 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartsData.deptDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {chartsData.deptDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color || '#163B67'} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-auto space-y-2 pt-2 border-t border-gray-100 max-h-36 overflow-y-auto">
            {chartsData.deptDistribution.map((item, i) => (
              <div key={i} className="flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2 truncate">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-gray-600 font-medium truncate">{item.name}</span>
                </div>
                <span className="font-bold text-gray-800 shrink-0 ml-2">{item.value} staff</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Production & Activities Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Production Trends */}
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-gray-800 text-base">Shop Floor Production Orders</h3>
              <p className="text-xs text-gray-400">Batch Target vs Completed Quantity</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartsData.productionTrends}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis dataKey="name" stroke="#9CA3AF" fontSize={11} tickLine={false} />
                <YAxis stroke="#9CA3AF" fontSize={12} tickLine={false} />
                <Tooltip />
                <Bar dataKey="target" fill="#93C5FD" radius={[4, 4, 0, 0]} name="Target Qty" />
                <Bar dataKey="actual" fill="#163B67" radius={[4, 4, 0, 0]} name="Completed Qty" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Live Audit & Activity Log */}
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-gray-800 text-base">Live Audit Activity Stream</h3>
              <p className="text-xs text-gray-400">Directly streamed from MongoDB Audit Logs</p>
            </div>
            <span className="text-xs text-green-600 font-semibold bg-green-50 px-2 py-0.5 rounded-full">Connected</span>
          </div>
          <div className="space-y-3">
            {recentActivities.length === 0 ? (
              <div className="py-8 text-center text-xs text-gray-400">
                No recent audit log activities recorded in MongoDB yet.
              </div>
            ) : (
              recentActivities.map((activity, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 border border-gray-50 transition">
                <div className="flex items-center space-x-3">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-50 text-[#163B67]">
                    {activity.module}
                  </span>
                  <div>
                    <span className="text-xs font-semibold text-gray-800 block">
                      {activity.userName} performed {activity.action}
                    </span>
                    <span className="text-[11px] text-gray-400 font-mono">Record: {activity.recordId}</span>
                  </div>
                </div>
                <span className="text-[11px] text-gray-400 shrink-0">
                  {activity.createdAt ? new Date(activity.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Today'}
                </span>
              </div>
            )))}
          </div>
        </div>
      </div>

      {/* Interactive Drilldown Modal for Clicked Box Cards */}
      {renderDrilldownModal()}
    </div>
  );
}

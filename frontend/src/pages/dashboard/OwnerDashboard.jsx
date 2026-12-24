import React, { useState, useEffect } from 'react';
import { 
  Users, UserCheck, UserX, Clock, CalendarCheck, CalendarOff,
  Factory, Warehouse, ShoppingCart, CheckCircle2, AlertTriangle,
  Megaphone, RefreshCw, ArrowUpRight, TrendingUp, ShieldAlert,
  Download, FileSpreadsheet, Layers, Globe, ExternalLink
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  CartesianGrid, LineChart, Line, PieChart, Pie, Cell 
} from 'recharts';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const COLORS = ['#163B67', '#0284c7', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function OwnerDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const navigate = useNavigate();

  const fetchDashboard = async () => {
    try {
      const res = await api.get('/owner/dashboard');
      if (res.data?.success) {
        setData(res.data.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to fetch Owner executive dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDashboard();
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 border-4 border-[#163B67] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-gray-600">Loading ChemSepT Executive Analytics...</p>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const weeklyAttendance = data?.weeklyAttendance || [];

  return (
    <div className="space-y-6">
      {/* Executive Welcome & Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-gradient-to-r from-[#0a192f] via-[#163B67] to-[#1e3a8a] text-white p-6 rounded-2xl shadow-xl">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-400 text-slate-900">
              Company Owner & Managing Director
            </span>
            <span className="text-xs text-blue-200">Full Plant Authorization</span>
          </div>
          <h1 className="text-2xl font-bold mt-1 text-white">
            Welcome, {user?.name || data?.user?.name || 'Company Owner'}
          </h1>
          <p className="text-xs text-blue-100 mt-0.5">
            Real-time operations summary for ChemSepT Engineering Solutions Pvt. Ltd.
          </p>
        </div>

        <div className="mt-4 md:mt-0 flex flex-wrap items-center gap-2.5">
          <a
            href="https://www.chemsept.in"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-white/15 hover:bg-white/25 text-white rounded-xl text-xs font-semibold border border-white/20 transition shadow-xs"
            title="Open ChemSepT Official Website"
          >
            <Globe size={14} className="text-cyan-300" />
            <span>www.chemsept.in</span>
            <ExternalLink size={12} className="opacity-80" />
          </a>
          <button
            onClick={() => navigate('/notices')}
            className="flex items-center space-x-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md transition"
          >
            <Megaphone size={14} />
            <span>Publish Notice</span>
          </button>
          <button
            onClick={handleRefresh}
            className="flex items-center space-x-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-medium border border-white/20 transition"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Cards - Section 4 Requirement */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* Total Employees */}
        <div
          onClick={() => navigate('/employees')}
          className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-blue-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Total Staff</span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Users size={16} /></div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <div className="text-2xl font-bold text-gray-900">{kpis.totalEmployees ?? 0}</div>
            <span className="text-[10px] text-green-600 font-bold">{kpis.activeEmployees ?? 0} Active</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-1">Company Workforce</p>
        </div>

        {/* Present Today */}
        <div
          onClick={() => navigate('/attendance')}
          className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-emerald-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Present Today</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg"><UserCheck size={16} /></div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <div className="text-2xl font-bold text-emerald-600">{kpis.presentToday ?? 0}</div>
            <span className="text-[10px] text-gray-400">Punched in</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-1">Biometric Attendance</p>
        </div>

        {/* Absent Today */}
        <div
          onClick={() => navigate('/attendance')}
          className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-rose-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Absent Today</span>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-lg"><UserX size={16} /></div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <div className="text-2xl font-bold text-rose-600">{kpis.absentToday ?? 0}</div>
            <span className="text-[10px] text-amber-600 font-bold">{kpis.onLeave ?? 0} On Leave</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-1">Daily Absences</p>
        </div>

        {/* Pending Requests */}
        <div
          onClick={() => navigate('/leaves')}
          className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-amber-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Pending Leaves</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg"><CalendarOff size={16} /></div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <div className="text-2xl font-bold text-amber-600">{kpis.pendingLeaves ?? 0}</div>
            <span className="text-[10px] text-gray-500 font-semibold">{kpis.pendingShortLeaves ?? 0} Short</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-1">Requires Approval</p>
        </div>

        {/* Manufacturing Batches */}
        <div
          onClick={() => navigate('/production')}
          className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-indigo-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Plant Batches</span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg"><Factory size={16} /></div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <div className="text-2xl font-bold text-indigo-600">{kpis.activeBatches ?? 0}</div>
            <span className="text-[10px] text-indigo-500 font-bold">On Floor</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-1">Chemical Equipment</p>
        </div>

        {/* Inventory Critical Alerts */}
        <div
          onClick={() => navigate('/inventory')}
          className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-red-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Low Stock</span>
            <div className="p-2 bg-red-50 text-red-600 rounded-lg"><AlertTriangle size={16} /></div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <div className="text-2xl font-bold text-red-600">{kpis.lowStockItems ?? 0}</div>
            <span className="text-[10px] text-red-500 font-bold">Alerts</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-1">Reorder Thresholds</p>
        </div>
      </div>

      {/* Main Charts: 7-Day Attendance (Monday to Sunday) & Plant Operations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Attendance Flow (Monday - Sunday) */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-gray-800">7-Day Attendance Trend</h2>
              <p className="text-xs text-gray-400">Weekly Staff Attendance (Monday to Sunday)</p>
            </div>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg">
              Live Biometrics
            </span>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyAttendance} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="present" fill="#163B67" radius={[6, 6, 0, 0]} name="Present" />
                <Bar dataKey="absent" fill="#ef4444" radius={[6, 6, 0, 0]} name="Absent" />
                <Bar dataKey="onLeave" fill="#f59e0b" radius={[6, 6, 0, 0]} name="On Leave" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Manufacturing & Plant Status */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-800 mb-1">Plant Production Status</h2>
            <p className="text-xs text-gray-400 mb-4">Chemical mass transfer fabrication pipeline</p>

            <div className="space-y-4">
              <div className="p-3 bg-slate-50 rounded-xl flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-blue-600"></div>
                  <span className="text-xs font-semibold text-gray-700">Active Shop Floor Batches</span>
                </div>
                <span className="text-sm font-bold text-gray-900">{data?.production?.activeBatches ?? 1}</span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-600"></div>
                  <span className="text-xs font-semibold text-gray-700">Completed Orders (Month)</span>
                </div>
                <span className="text-sm font-bold text-emerald-600">{data?.production?.completedBatches ?? 0}</span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-500"></div>
                  <span className="text-xs font-semibold text-gray-700">Quality Inspection (QA)</span>
                </div>
                <span className="text-sm font-bold text-amber-600">{data?.production?.inQualityReview ?? 0}</span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-indigo-600"></div>
                  <span className="text-xs font-semibold text-gray-700">Total Plant Departments</span>
                </div>
                <span className="text-sm font-bold text-indigo-600">{kpis.totalDepartments ?? 6}</span>
              </div>
            </div>
          </div>

          <button
            onClick={() => navigate('/production')}
            className="w-full mt-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition flex items-center justify-center space-x-1"
          >
            <span>Open Manufacturing Control</span>
            <ArrowUpRight size={14} />
          </button>
        </div>
      </div>

      {/* Recent Notices & Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Published Company Notices */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Megaphone className="w-5 h-5 text-blue-600" />
              <h2 className="text-base font-bold text-gray-800">Active Company Notices</h2>
            </div>
            <button
              onClick={() => navigate('/notices')}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Manage Notices
            </button>
          </div>

          {data?.recentNotices?.length > 0 ? (
            <div className="space-y-3">
              {data.recentNotices.map((n) => (
                <div key={n._id} className="p-3.5 rounded-xl border border-gray-100 bg-slate-50/60 hover:bg-slate-50 transition">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-800">{n.title}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800 uppercase">
                      {n.category || 'General'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mt-1 line-clamp-2">{n.content}</p>
                  <div className="mt-2 text-[10px] text-gray-400">
                    Published by {n.publishedBy?.name || 'Owner'} • {new Date(n.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400 text-xs">No active notices found.</div>
          )}
        </div>

        {/* Security & Audit Logs */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <ShieldAlert className="w-5 h-5 text-indigo-600" />
              <h2 className="text-base font-bold text-gray-800">Security & Plant Audit Trail</h2>
            </div>
            <button
              onClick={() => navigate('/audit-logs')}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              View Full Logs
            </button>
          </div>

          {data?.recentAuditLogs?.length > 0 ? (
            <div className="space-y-2.5">
              {data.recentAuditLogs.map((log) => (
                <div key={log._id} className="flex items-start space-x-3 p-2.5 rounded-lg hover:bg-gray-50 transition text-xs">
                  <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 shrink-0"></div>
                  <div className="flex-1 truncate">
                    <span className="font-semibold text-gray-800">{log.action}</span>
                    <p className="text-[11px] text-gray-500 truncate">{log.details || log.module}</p>
                  </div>
                  <span className="text-[10px] text-gray-400 shrink-0">
                    {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400 text-xs">Audit logging active. System records healthy.</div>
          )}
        </div>
      </div>
    </div>
  );
}


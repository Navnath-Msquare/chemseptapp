import React, { useState, useEffect } from 'react';
import { 
  Users, UserCheck, UserX, Clock, CalendarCheck, CalendarOff,
  Factory, Warehouse, ShoppingCart, CheckCircle2, AlertTriangle,
  Megaphone, RefreshCw, ArrowUpRight, ClipboardList, Layers, Globe, ExternalLink
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid 
} from 'recharts';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ManagerDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const navigate = useNavigate();

  const fetchDashboard = async () => {
    try {
      const res = await api.get('/manager/dashboard');
      if (res.data?.success) {
        setData(res.data.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to fetch Manager dashboard');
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
        <div className="w-10 h-10 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-gray-600">Loading Plant Manager Dashboard...</p>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const weeklyAttendance = data?.weeklyAttendance || [];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-gradient-to-r from-[#111e38] via-[#241a4a] to-[#3b1d60] text-white p-6 rounded-2xl shadow-xl">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-purple-400 text-slate-900">
              Operations & Plant Manager
            </span>
            <span className="text-xs text-purple-200">Shop Floor & Staff Management</span>
          </div>
          <h1 className="text-2xl font-bold mt-1 text-white">
            Welcome, {user?.name || data?.user?.name || 'Plant Manager'}
          </h1>
          <p className="text-xs text-purple-100 mt-0.5">
            Operational and manufacturing supervision for ChemSepT plant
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
            className="flex items-center space-x-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-semibold shadow-md transition"
          >
            <Megaphone size={14} />
            <span>Manage Notices</span>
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

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div
          onClick={() => navigate('/employees')}
          className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-purple-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Staff</span>
            <div className="p-2 bg-purple-50 text-purple-600 rounded-lg"><Users size={16} /></div>
          </div>
          <div className="mt-2 text-2xl font-bold text-gray-900">{kpis.totalEmployees ?? 0}</div>
          <p className="text-[11px] text-green-600 font-semibold mt-1">{kpis.activeEmployees ?? 0} Active Staff</p>
        </div>

        <div
          onClick={() => navigate('/attendance')}
          className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-emerald-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Present</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg"><UserCheck size={16} /></div>
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600">{kpis.presentToday ?? 0}</div>
          <p className="text-[11px] text-gray-400 mt-1">Biometric In</p>
        </div>

        <div
          onClick={() => navigate('/attendance')}
          className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-rose-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Absent</span>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-lg"><UserX size={16} /></div>
          </div>
          <div className="mt-2 text-2xl font-bold text-rose-600">{kpis.absentToday ?? 0}</div>
          <p className="text-[11px] text-amber-600 font-semibold mt-1">{kpis.onLeave ?? 0} Approved Leave</p>
        </div>

        <div
          onClick={() => navigate('/tasks')}
          className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-blue-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Pending Tasks</span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><ClipboardList size={16} /></div>
          </div>
          <div className="mt-2 text-2xl font-bold text-blue-600">{kpis.pendingTasks ?? 0}</div>
          <p className="text-[11px] text-gray-400 mt-1">Task Sheets to Review</p>
        </div>

        <div
          onClick={() => navigate('/production')}
          className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-indigo-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Active Batches</span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg"><Factory size={16} /></div>
          </div>
          <div className="mt-2 text-2xl font-bold text-indigo-600">{kpis.activeBatches ?? 0}</div>
          <p className="text-[11px] text-gray-400 mt-1">Fabrication Orders</p>
        </div>

        <div
          onClick={() => navigate('/inventory')}
          className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-red-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Low Stock</span>
            <div className="p-2 bg-red-50 text-red-600 rounded-lg"><AlertTriangle size={16} /></div>
          </div>
          <div className="mt-2 text-2xl font-bold text-red-600">{kpis.lowStockItems ?? 0}</div>
          <p className="text-[11px] text-gray-400 mt-1">Items Below Min Level</p>
        </div>
      </div>

      {/* Main Grid: Weekly Chart & Operations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-gray-800">Weekly Attendance Overview</h2>
              <p className="text-xs text-gray-400">Monday through Sunday Staff Attendance</p>
            </div>
            <span className="text-xs font-bold text-purple-600 bg-purple-50 px-2.5 py-1 rounded-lg">
              Plant Shift Logs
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
                <Bar dataKey="present" fill="#3b1d60" radius={[6, 6, 0, 0]} name="Present" />
                <Bar dataKey="absent" fill="#ef4444" radius={[6, 6, 0, 0]} name="Absent" />
                <Bar dataKey="onLeave" fill="#f59e0b" radius={[6, 6, 0, 0]} name="On Leave" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-800 mb-1">Inventory Reorder Alerts</h2>
            <p className="text-xs text-gray-400 mb-4">Items requiring replenishment</p>

            {data?.lowStockList?.length > 0 ? (
              <div className="space-y-3">
                {data.lowStockList.map((item) => (
                  <div key={item._id} className="p-3 bg-red-50/50 border border-red-100 rounded-xl flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-gray-900">{item.name}</div>
                      <div className="text-[10px] text-gray-500">Current: {item.quantity} {item.unit || 'units'}</div>
                    </div>
                    <span className="text-xs font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded">
                      Min: {item.reorderLevel}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-400 text-xs">All inventory levels above threshold.</div>
            )}
          </div>

          <button
            onClick={() => navigate('/inventory')}
            className="w-full mt-4 py-2.5 bg-purple-900 hover:bg-purple-800 text-white text-xs font-bold rounded-xl transition flex items-center justify-center space-x-1"
          >
            <span>Open Inventory Control</span>
            <ArrowUpRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}


import React, { useState, useEffect } from 'react';
import { 
  Users, UserCheck, UserX, Clock, CalendarCheck, CalendarOff,
  ClipboardList, Network, ArrowUpRight, RefreshCw, FileText,
  CheckCircle, AlertCircle, Globe, ExternalLink
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid 
} from 'recharts';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function HrDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const navigate = useNavigate();

  const fetchDashboard = async () => {
    try {
      const res = await api.get('/hr/dashboard');
      if (res.data?.success) {
        setData(res.data.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to fetch HR Administrator dashboard');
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
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-gray-600">Loading ChemSepT Human Resources Console...</p>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const weeklyAttendance = data?.weeklyAttendance || [];

  return (
    <div className="space-y-6">
      {/* HR Executive Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-gradient-to-r from-[#064e3b] via-[#047857] to-[#0f766e] text-white p-6 rounded-2xl shadow-xl">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-300 text-emerald-950">
              HR Administration Console
            </span>
            <span className="text-xs text-emerald-100">Workforce & Compliance Control</span>
          </div>
          <h1 className="text-2xl font-bold mt-1 text-white">
            Welcome, {user?.name || data?.user?.name || 'Chemsept HR Admin'}
          </h1>
          <p className="text-xs text-emerald-100 mt-0.5">
            Personnel attendance, leaves, compliance & records management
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
            onClick={() => navigate('/documents')}
            className="flex items-center space-x-1.5 px-4 py-2 bg-white text-emerald-900 hover:bg-emerald-50 rounded-xl text-xs font-bold shadow-md transition"
          >
            <FileText size={14} />
            <span>Upload Policy Doc</span>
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

      {/* Strict HR KPI Cards - Zero Manufacturing */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
        {/* Total Staff */}
        <div
          onClick={() => navigate('/employees')}
          className="bg-white p-3.5 rounded-xl border border-gray-100 shadow-sm hover:border-emerald-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-[10px] font-bold uppercase">Total Staff</span>
            <Users size={14} className="text-emerald-600" />
          </div>
          <div className="mt-1 text-xl font-bold text-gray-900">{kpis.totalEmployees ?? 0}</div>
          <p className="text-[10px] text-gray-400 mt-0.5">Enrolled</p>
        </div>

        {/* Active Staff */}
        <div
          onClick={() => navigate('/employees')}
          className="bg-white p-3.5 rounded-xl border border-gray-100 shadow-sm hover:border-emerald-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-[10px] font-bold uppercase">Active</span>
            <UserCheck size={14} className="text-emerald-600" />
          </div>
          <div className="mt-1 text-xl font-bold text-emerald-600">{kpis.activeEmployees ?? 0}</div>
          <p className="text-[10px] text-gray-400 mt-0.5">On Duty</p>
        </div>

        {/* Present Today */}
        <div
          onClick={() => navigate('/attendance')}
          className="bg-white p-3.5 rounded-xl border border-gray-100 shadow-sm hover:border-emerald-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-[10px] font-bold uppercase">Present Today</span>
            <CalendarCheck size={14} className="text-green-600" />
          </div>
          <div className="mt-1 text-xl font-bold text-green-700">{kpis.presentToday ?? 0}</div>
          <p className="text-[10px] text-gray-400 mt-0.5">Biometric</p>
        </div>

        {/* Absent Today */}
        <div
          onClick={() => navigate('/attendance')}
          className="bg-white p-3.5 rounded-xl border border-gray-100 shadow-sm hover:border-rose-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-[10px] font-bold uppercase">Absent Today</span>
            <UserX size={14} className="text-rose-600" />
          </div>
          <div className="mt-1 text-xl font-bold text-rose-600">{kpis.absentToday ?? 0}</div>
          <p className="text-[10px] text-gray-400 mt-0.5">Unexcused</p>
        </div>

        {/* On Leave */}
        <div
          onClick={() => navigate('/leaves')}
          className="bg-white p-3.5 rounded-xl border border-gray-100 shadow-sm hover:border-amber-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-[10px] font-bold uppercase">On Leave</span>
            <CalendarOff size={14} className="text-amber-600" />
          </div>
          <div className="mt-1 text-xl font-bold text-amber-600">{kpis.onLeave ?? 0}</div>
          <p className="text-[10px] text-gray-400 mt-0.5">Approved</p>
        </div>

        {/* Pending Leaves */}
        <div
          onClick={() => navigate('/leaves')}
          className="bg-white p-3.5 rounded-xl border border-gray-100 shadow-sm hover:border-amber-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-[10px] font-bold uppercase">Pending Leaves</span>
            <Clock size={14} className="text-amber-600" />
          </div>
          <div className="mt-1 text-xl font-bold text-amber-700">{kpis.pendingLeaves ?? 0}</div>
          <p className="text-[10px] text-gray-400 mt-0.5">Needs Action</p>
        </div>

        {/* Pending Short Leaves */}
        <div
          onClick={() => navigate('/short-leaves')}
          className="bg-white p-3.5 rounded-xl border border-gray-100 shadow-sm hover:border-blue-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-[10px] font-bold uppercase">Short Leaves</span>
            <Clock size={14} className="text-blue-600" />
          </div>
          <div className="mt-1 text-xl font-bold text-blue-600">{kpis.pendingShortLeaves ?? 0}</div>
          <p className="text-[10px] text-gray-400 mt-0.5">1-2 hr requests</p>
        </div>

        {/* Pending Tasks */}
        <div
          onClick={() => navigate('/tasks')}
          className="bg-white p-3.5 rounded-xl border border-gray-100 shadow-sm hover:border-indigo-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-[10px] font-bold uppercase">Pending Tasks</span>
            <ClipboardList size={14} className="text-indigo-600" />
          </div>
          <div className="mt-1 text-xl font-bold text-indigo-600">{kpis.pendingTasks ?? 0}</div>
          <p className="text-[10px] text-gray-400 mt-0.5">To review</p>
        </div>
      </div>

      {/* Main Charts & Approval Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Attendance Breakdown (Monday to Sunday) */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-gray-800">Weekly Attendance Dynamics</h2>
              <p className="text-xs text-gray-400">Monday to Sunday Employee Punch Metrics</p>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
              HR Biometric Feed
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
                <Bar dataKey="present" fill="#047857" radius={[6, 6, 0, 0]} name="Present" />
                <Bar dataKey="absent" fill="#ef4444" radius={[6, 6, 0, 0]} name="Absent" />
                <Bar dataKey="onLeave" fill="#f59e0b" radius={[6, 6, 0, 0]} name="On Leave" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pending Leave Requests Queue */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-base font-bold text-gray-800">Leave Approvals</h2>
              <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                {kpis.pendingLeaves ?? 0} Pending
              </span>
            </div>
            <p className="text-xs text-gray-400 mb-4">Recent employee leave applications</p>

            {data?.leaveRequests?.length > 0 ? (
              <div className="space-y-3">
                {data.leaveRequests.map((leave) => (
                  <div key={leave._id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-800">
                        {leave.employee?.name || 'Staff Member'}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 uppercase">
                        {leave.leaveType || 'Casual'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1 line-clamp-1">{leave.reason || 'Personal reasons'}</p>
                    <div className="text-[10px] text-gray-400 mt-1.5 flex justify-between">
                      <span>{new Date(leave.startDate).toLocaleDateString()} - {new Date(leave.endDate).toLocaleDateString()}</span>
                      <span className="font-semibold text-amber-600">{leave.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 text-gray-400 text-xs">No pending leave applications.</div>
            )}
          </div>

          <button
            onClick={() => navigate('/leaves')}
            className="w-full mt-4 py-2.5 bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition flex items-center justify-center space-x-1"
          >
            <span>Review All Leaves</span>
            <ArrowUpRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}


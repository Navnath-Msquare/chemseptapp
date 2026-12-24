import React, { useState, useEffect } from 'react';
import { 
  CalendarCheck, CalendarOff, Clock, FileCheck2, 
  Megaphone, FileText, Download, CheckCircle2, AlertCircle,
  RefreshCw, ArrowUpRight, LogIn, LogOut, Globe, ExternalLink
} from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

export default function EmployeeDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const navigate = useNavigate();

  const fetchDashboard = async () => {
    try {
      const res = await api.get('/employee/dashboard');
      if (res.data?.success) {
        setData(res.data.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to fetch Employee portal data');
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

  const handlePunch = () => {
    toast('Please verify your Face ID on the Attendance page.');
    navigate('/attendance');
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-gray-600">Loading your ChemSepT Employee Desk...</p>
      </div>
    );
  }

  const user = data?.user || {};
  const monthly = data?.monthlySummary || {};
  const attendanceToday = data?.myAttendanceToday;

  const getAvatarUrl = (photo) => {
    if (!photo) return null;
    if (photo.startsWith('data:') || photo.startsWith('http://') || photo.startsWith('https://')) {
      return photo;
    }
    const baseUrl = import.meta.env.VITE_API_BASE_URL?.replace('/api/v1', '') || 'http://localhost:5000';
    return `${baseUrl}${photo.startsWith('/') ? '' : '/'}${photo}`;
  };

  const userPhoto = getAvatarUrl(user.profilePicture || user.profilePhoto);

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-gradient-to-r from-[#0a2540] via-[#1e3a8a] to-[#2563eb] text-white p-6 rounded-2xl shadow-xl">
        <div className="flex items-center space-x-4">
          {userPhoto ? (
            <img
              src={userPhoto}
              alt={user.name}
              className="w-16 h-16 rounded-2xl object-cover border-2 border-white/30 shadow-md shrink-0"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/20 text-white flex items-center justify-center font-bold text-2xl shrink-0 shadow-md">
              {user.name?.[0] || 'E'}
            </div>
          )}
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-blue-300 text-blue-950">
                Employee Workspace
              </span>
              <span className="text-xs text-blue-200">
                {user.department || 'Operations'} • {user.designation || 'Staff'}
              </span>
            </div>
            <h1 className="text-2xl font-bold mt-1 text-white">
              Welcome back, {user.name}!
            </h1>
            <p className="text-xs text-blue-100 mt-0.5">
              Emp ID: {user.employeeCode || user.employeeId || 'Staff Member'} • Log daily attendance & tasks below
            </p>
          </div>
        </div>

        <div className="mt-4 md:mt-0 flex flex-wrap items-center gap-2.5">
          <a
            href="https://www.chemsept.in"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center space-x-1.5 px-3 py-2 bg-white/15 hover:bg-white/25 text-white rounded-xl text-xs font-semibold border border-white/20 transition shadow-xs"
            title="Open ChemSepT Official Website"
          >
            <Globe size={14} className="text-cyan-300" />
            <span>www.chemsept.in</span>
            <ExternalLink size={12} className="opacity-80" />
          </a>
          <button
            onClick={() => navigate('/tasks')}
            className="flex items-center space-x-1.5 px-4 py-2 bg-white text-blue-900 hover:bg-blue-50 rounded-xl text-xs font-bold shadow-md transition"
          >
            <FileCheck2 size={14} />
            <span>Submit Task Sheet</span>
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

      {/* Monthly Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Days Present */}
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-xs font-bold uppercase">Days Present</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg"><CalendarCheck size={16} /></div>
          </div>
          <div className="mt-2 text-2xl font-bold text-gray-900">{monthly.daysPresent ?? 0}</div>
          <p className="text-[11px] text-gray-400 mt-1">This month</p>
        </div>

        {/* Leaves Taken */}
        <div
          onClick={() => navigate('/leaves')}
          className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:border-amber-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-xs font-bold uppercase">Leaves Taken</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg"><CalendarOff size={16} /></div>
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-600">{monthly.leavesTaken ?? 0}</div>
          <p className="text-[11px] text-gray-400 mt-1">Approved days</p>
        </div>

        {/* Short Leaves */}
        <div
          onClick={() => navigate('/short-leaves')}
          className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:border-blue-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-xs font-bold uppercase">Short Leaves</span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Clock size={16} /></div>
          </div>
          <div className="mt-2 text-2xl font-bold text-blue-600">{monthly.shortLeavesCount ?? 0}</div>
          <p className="text-[11px] text-gray-400 mt-1">This month</p>
        </div>

        {/* Task Sheets Submitted */}
        <div
          onClick={() => navigate('/tasks')}
          className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:border-indigo-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-xs font-bold uppercase">Task Sheets</span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg"><FileCheck2 size={16} /></div>
          </div>
          <div className="mt-2 text-2xl font-bold text-indigo-600">{monthly.taskSheetsSubmitted ?? 0}</div>
          <p className="text-[11px] text-gray-400 mt-1">Submitted logs</p>
        </div>
      </div>

      {/* Today's Attendance Punch Box (Indian Standard Time) */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-base font-bold text-gray-800">Today's Attendance Status</h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800">
                Live IST (UTC+05:30)
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              {new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} • Biometric Gateway Stamped
            </p>
          </div>

          <div className="mt-4 md:mt-0 flex items-center space-x-3">
            <button
              onClick={() => handlePunch('IN')}
              disabled={Boolean(attendanceToday?.punchIn)}
              className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-bold shadow-md transition ${
                attendanceToday?.punchIn
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
              }`}
              title={attendanceToday?.punchIn ? 'Already punched in today' : 'Record Punch-In at current Indian time'}
            >
              <LogIn size={15} />
              <span>{attendanceToday?.punchIn ? 'Checked In' : 'Punch In'}</span>
            </button>
            <button
              onClick={() => handlePunch('OUT')}
              disabled={!attendanceToday?.punchIn || Boolean(attendanceToday?.punchOut)}
              className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-bold shadow-md transition ${
                !attendanceToday?.punchIn || attendanceToday?.punchOut
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200'
                  : 'bg-rose-600 hover:bg-rose-700 text-white cursor-pointer'
              }`}
              title={
                !attendanceToday?.punchIn
                  ? 'Punch in first'
                  : attendanceToday?.punchOut
                    ? 'Already punched out today'
                    : 'Record Punch-Out at current Indian time'
              }
            >
              <LogOut size={15} />
              <span>{attendanceToday?.punchOut ? 'Checked Out' : 'Punch Out'}</span>
            </button>
          </div>
        </div>

        <div className="mt-4 p-4 bg-slate-50 rounded-xl grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <span className="text-gray-400 font-semibold block uppercase text-[10px]">Current Status</span>
            <span className="font-bold text-gray-800 text-sm">
              {attendanceToday?.status ? (
                <span className="text-emerald-600">● {attendanceToday.status}</span>
              ) : (
                <span className="text-gray-500">Not Punched Today</span>
              )}
            </span>
          </div>
          <div>
            <span className="text-gray-400 font-semibold block uppercase text-[10px]">First Punch In (IST)</span>
            <span className="font-semibold text-gray-700">
              {attendanceToday?.punchIn
                ? new Date(attendanceToday.punchIn).toLocaleTimeString('en-IN', {
                    timeZone: 'Asia/Kolkata',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true,
                  })
                : '--:--'}
            </span>
          </div>
          <div>
            <span className="text-gray-400 font-semibold block uppercase text-[10px]">Last Punch Out (IST)</span>
            <span className="font-semibold text-gray-700">
              {attendanceToday?.punchOut
                ? new Date(attendanceToday.punchOut).toLocaleTimeString('en-IN', {
                    timeZone: 'Asia/Kolkata',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true,
                  })
                : '--:--'}
            </span>
          </div>
        </div>
      </div>

      {/* Notices & Documents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Published Company Notices */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Megaphone className="w-5 h-5 text-blue-600" />
              <h2 className="text-base font-bold text-gray-800">Official Company Notices</h2>
            </div>
            <button
              onClick={() => navigate('/notices')}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              View All
            </button>
          </div>

          {data?.companyNotices?.length > 0 ? (
            <div className="space-y-3">
              {data.companyNotices.map((n) => (
                <div key={n._id} className="p-3.5 bg-slate-50/70 border border-slate-100 rounded-xl hover:bg-slate-50 transition">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-800">{n.title}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800 uppercase">
                      {n.category || 'General'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mt-1 line-clamp-2">{n.content}</p>
                  <div className="mt-2 text-[10px] text-gray-400">
                    Published: {new Date(n.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400 text-xs">No active notices.</div>
          )}
        </div>

        {/* Company Documents & Policies */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <FileText className="w-5 h-5 text-indigo-600" />
              <h2 className="text-base font-bold text-gray-800">Company Documents & Handbooks</h2>
            </div>
            <button
              onClick={() => navigate('/documents')}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              View All Docs
            </button>
          </div>

          {data?.companyDocuments?.length > 0 ? (
            <div className="space-y-3">
              {data.companyDocuments.map((doc) => (
                <div key={doc._id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between">
                  <div className="truncate mr-3">
                    <div className="text-xs font-bold text-gray-800 truncate">{doc.title}</div>
                    <div className="text-[10px] text-gray-400">{doc.category || 'Handbook'}</div>
                  </div>
                  <button
                    onClick={() => {
                      const url = `${api.defaults.baseURL}/documents/${doc._id}/download`;
                      window.open(url, '_blank');
                    }}
                    className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                    title="Download Document"
                  >
                    <Download size={16} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400 text-xs">No public company documents yet.</div>
          )}
        </div>
      </div>
    </div>
  );
}


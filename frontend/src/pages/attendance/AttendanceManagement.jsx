import React, { useState, useEffect, useRef } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { 
  Calendar, Clock, CheckCircle2, AlertTriangle, RefreshCw, LogIn, LogOut, 
  ShieldCheck, Lock, Sparkles, Building2, Camera, X, UserCheck, Fingerprint,
  ChevronLeft, ChevronRight, Search, ArrowLeft, Download, Users
} from 'lucide-react';
import api from '../../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { exportToCSV, exportToPDF } from '../../utils/csvExport';

export default function AttendanceManagement() {
  const { user, roleSlug, isOwner } = useAuth();
  const isEmployee = roleSlug === 'EMPLOYEE' && !isOwner;

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [punchLoading, setPunchLoading] = useState(false);
  const [myStatus, setMyStatus] = useState(null);
  const [nowIST, setNowIST] = useState(new Date());
  const [selectedSelfieLog, setSelectedSelfieLog] = useState(null);
  const [punchCamMode, setPunchCamMode] = useState(null); // 'IN' | 'OUT' | null
  const [capturedBlob, setCapturedBlob] = useState(null);
  const [capturedPreview, setCapturedPreview] = useState(null);
  const punchVideoRef = useRef(null);
  const punchStreamRef = useRef(null);

  // View Switcher: 'DAILY' (HR default) | 'MONTHLY' | 'LOGS' (Employee default)
  const [activeTab, setActiveTab] = useState(isEmployee ? 'LOGS' : 'DAILY');

  // PagarBook-style Daily Staff Register state
  const todayIstStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const [registerDate, setRegisterDate] = useState(todayIstStr);
  const [dailyRegister, setDailyRegister] = useState(null);
  const [registerLoading, setRegisterLoading] = useState(false);
  const [registerSearch, setRegisterSearch] = useState('');
  const [registerStatusFilter, setRegisterStatusFilter] = useState('ALL');
  const [markingId, setMarkingId] = useState(null);

  // Monthly Attendance Report state
  const [initYear, initMonth] = todayIstStr.split('-').map(Number);
  const [reportMonth, setReportMonth] = useState(initMonth);
  const [reportYear, setReportYear] = useState(initYear);
  const [monthlyReport, setMonthlyReport] = useState(null);
  const [monthlyLoading, setMonthlyLoading] = useState(false);
  const [monthlyEmpId, setMonthlyEmpId] = useState(null);
  const [monthlySearch, setMonthlySearch] = useState('');

  const backendOrigin = (api.defaults.baseURL || 'http://localhost:5000/api/v1').replace(/\/api\/v1\/?$/, '');
  const toMediaUrl = (p) => {
    if (!p) return null;
    if (p.startsWith('http')) return p;
    return `${backendOrigin}${p.startsWith('/') ? p : `/${p}`}`;
  };

  // Live ticking clock in Indian Standard Time (IST / Asia/Kolkata)
  useEffect(() => {
    const timer = setInterval(() => {
      setNowIST(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      const [logsRes, statusRes] = await Promise.all([
        api.get('/attendance'),
        api.get('/attendance/my-status').catch(() => null),
      ]);

      if (logsRes.data?.success && logsRes.data.data) {
        setLogs(logsRes.data.data);
      }
      if (statusRes?.data?.success && statusRes.data.data) {
        setMyStatus(statusRes.data.data);
      }
    } catch (err) {
      console.warn('Attendance fetch fallback:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, []);

  const fetchDailyRegister = async (dateStr = registerDate) => {
    if (isEmployee) return;
    try {
      setRegisterLoading(true);
      const res = await api.get(`/attendance/daily-register?date=${dateStr}`);
      if (res.data?.success) {
        setDailyRegister(res.data.data);
      }
    } catch (err) {
      console.warn('Daily register fetch err:', err.message);
    } finally {
      setRegisterLoading(false);
    }
  };

  const fetchMonthlyReport = async (m = reportMonth, y = reportYear, empId = monthlyEmpId) => {
    try {
      setMonthlyLoading(true);
      const params = new URLSearchParams({ month: String(m), year: String(y) });
      if (empId) params.append('employeeId', empId);
      const res = await api.get(`/attendance/monthly?${params.toString()}`);
      if (res.data?.success) {
        setMonthlyReport(res.data.data);
      }
    } catch (err) {
      console.warn('Monthly attendance fetch err:', err.message);
    } finally {
      setMonthlyLoading(false);
    }
  };

  useEffect(() => {
    if (!isEmployee) {
      fetchDailyRegister(registerDate);
    }
  }, [registerDate, isEmployee]);

  useEffect(() => {
    if (activeTab === 'MONTHLY') {
      fetchMonthlyReport(reportMonth, reportYear, monthlyEmpId);
    }
  }, [activeTab, reportMonth, reportYear, monthlyEmpId]);

  const shiftRegisterDate = (delta) => {
    const dt = new Date(`${registerDate}T12:00:00.000+05:30`);
    dt.setDate(dt.getDate() + delta);
    setRegisterDate(dt.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }));
  };

  const handleMarkAttendance = async (employeeId, action) => {
    try {
      setMarkingId(employeeId);
      const res = await api.post('/attendance/mark', {
        employeeId,
        date: registerDate,
        action,
      });
      if (res.data?.success) {
        toast.success(res.data.message);
        await Promise.all([fetchDailyRegister(registerDate), fetchAttendance()]);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update attendance');
    } finally {
      setMarkingId(null);
    }
  };

  const stopPunchCamera = () => {
    if (punchStreamRef.current) {
      punchStreamRef.current.getTracks().forEach((t) => t.stop());
      punchStreamRef.current = null;
    }
  };

  const openPunchFaceCamera = async (mode) => {
    if (!myStatus?.faceEnrolled) {
      toast.error('Face ID not set by HR yet. Please ask HR to set your official Face ID in Employee Management.');
      return;
    }
    setCapturedBlob(null);
    setCapturedPreview(null);
    setPunchCamMode(mode);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      punchStreamRef.current = stream;
      setTimeout(() => {
        if (punchVideoRef.current) {
          punchVideoRef.current.srcObject = stream;
        }
      }, 60);
    } catch {
      toast.error('Camera permission denied or webcam unavailable. Use the Mobile App for Face Attendance.');
      setPunchCamMode(null);
    }
  };

  const closePunchFaceCamera = () => {
    stopPunchCamera();
    setPunchCamMode(null);
    setCapturedBlob(null);
    setCapturedPreview(null);
  };

  const handleCaptureWebSelfie = () => {
    const video = punchVideoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) return;
      setCapturedBlob(blob);
      setCapturedPreview(URL.createObjectURL(blob));
      stopPunchCamera();
    }, 'image/jpeg', 0.85);
  };

  const handleSubmitWebFacePunch = async () => {
    if (!capturedBlob || !punchCamMode) return;
    try {
      setPunchLoading(true);
      const endpoint = punchCamMode === 'OUT' ? '/attendance/check-out' : '/attendance/check-in';
      const fd = new FormData();
      fd.append('selfie', new File([capturedBlob], `web-face-${Date.now()}.jpg`, { type: 'image/jpeg' }));
      fd.append('verificationMethod', 'Face Capture');
      fd.append('punchSource', 'Web Portal');
      fd.append('location', 'ChemSepT Web Portal (Face Verified)');

      const res = await api.post(endpoint, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.success) {
        toast.success(res.data?.message || 'Face Attendance verified and recorded!');
        closePunchFaceCamera();
        fetchAttendance();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Face verification failed.');
    } finally {
      setPunchLoading(false);
    }
  };

  const handlePunchCheckIn = () => openPunchFaceCamera('IN');
  const handlePunchCheckOut = () => openPunchFaceCamera('OUT');

  // Indian Standard Time Formatter Helpers
  const formatISTTime = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const formatISTDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const buildExportPayload = () => {
    if (activeTab === 'DAILY' && !isEmployee && dailyRegister?.employees?.length) {
      return {
        title: `ChemSepT Daily Staff Register (${dailyRegister.displayDate || registerDate})`,
        filenameBase: `ChemSepT_Daily_${registerDate}`,
        rows: dailyRegister.employees.map((e) => ({
          'Code': e.employeeCode || '',
          'Employee Name': e.displayName || '',
          'Department': e.department || '',
          'Status': e.status,
          'In (IST)': e.attendance?.checkInTime ? formatISTTime(e.attendance.checkInTime) : '—',
          'Out (IST)': e.attendance?.checkOutTime ? formatISTTime(e.attendance.checkOutTime) : e.attendance?.checkInTime ? 'Active' : '—',
          'Hours': e.attendance?.totalWorkingHours || '—',
          'Late': e.attendance?.isLate ? `+${e.attendance.lateMinutes}m` : 'On Time',
        })),
      };
    }

    if (activeTab === 'MONTHLY' && monthlyReport) {
      if (monthlyReport.employee && Array.isArray(monthlyReport.days)) {
        return {
          title: `${monthlyReport.employee.displayName} (${monthlyReport.employee.employeeCode}) — ${monthlyReport.monthLabel} Attendance`,
          filenameBase: `ChemSepT_${monthlyReport.employee.employeeCode}_${reportYear}_${reportMonth}`,
          rows: monthlyReport.days.map((d) => ({
            'Date': d.dateString,
            'Day': d.dayName,
            'Status': d.status,
            'In (IST)': d.checkInTime ? formatISTTime(d.checkInTime) : '—',
            'Out (IST)': d.checkOutTime ? formatISTTime(d.checkOutTime) : d.checkInTime ? 'Active' : '—',
            'Hours': d.totalWorkingHours || '—',
            'Late': d.isLate ? `+${d.lateMinutes}m` : 'On Time',
          })),
        };
      }
      if (Array.isArray(monthlyReport.employees) && monthlyReport.employees.length) {
        return {
          title: `ChemSepT Monthly Attendance Summary — ${monthlyReport.monthLabel}`,
          filenameBase: `ChemSepT_Monthly_${reportYear}_${reportMonth}`,
          rows: monthlyReport.employees.map((e) => ({
            'Code': e.employeeCode,
            'Employee Name': e.displayName,
            'Department': e.department,
            'Present': e.presentDays,
            'Absent': e.absentDays,
            'Half Day': e.halfDays,
            'Late': e.lateDays,
            'Leave': e.approvedLeaveDays,
            'Hours': e.totalWorkingHours,
            'Attend %': `${e.attendancePercentage}%`,
          })),
        };
      }
    }

    return {
      title: 'ChemSepT Biometric Attendance (Indian Standard Time)',
      filenameBase: 'ChemSepT_Attendance_IST',
      rows: logs.map((l) => ({
        'Code': l.employeeId?.employeeCode || '',
        'Name': l.employeeId?.displayName || '',
        'Date': formatISTDate(l.date),
        'In Time': formatISTTime(l.checkInTime),
        'Out Time': l.checkOutTime ? formatISTTime(l.checkOutTime) : 'In Progress',
        'Late Mark': l.isLate ? `+${l.lateMinutes}m Late` : 'On Time',
        'Status': l.status,
      })),
    };
  };

  const handleExportCSV = () => {
    const payload = buildExportPayload();
    if (!payload.rows.length) return toast.error('No attendance records to export');
    exportToCSV(payload.rows, `${payload.filenameBase}.csv`);
    toast.success('Attendance exported to CSV!');
  };

  const handleExportPDF = () => {
    const payload = buildExportPayload();
    if (!payload.rows.length) return toast.error('No attendance records to export');
    exportToPDF(payload.rows, payload.title, `${payload.filenameBase}.pdf`);
    toast.success('Attendance exported to PDF!');
  };

  const presentCount = logs.filter(l => l.status === 'Present').length;
  const lateCount = logs.filter(l => l.isLate).length;

  const punchToday = myStatus?.myPunchToday;
  const hasPunchedIn = Boolean(punchToday?.checkInTime);
  const hasPunchedOut = Boolean(punchToday?.checkOutTime);

  const istLiveTimeString = nowIST.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const istLiveDateString = nowIST.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  return (
    <GenericModulePage
      title={isEmployee ? 'My Attendance & Live Punch Logs' : 'Attendance & Live Punch-In Logs'}
      category={isEmployee ? 'Employee Self-Service' : 'Plant Operations & HR'}
      description={
        isEmployee
          ? 'Your personal biometric turnstile punch-in and check-out records synced with Indian Standard Time.'
          : 'Live biometric turnstile punch-in and check-out logs for all registered personnel in Indian Standard Time (IST).'
      }
      onExportCSV={handleExportCSV}
      onExportPDF={handleExportPDF}
      showActions={true}
    >
      <Toaster position="top-right" />

      {/* Real-time Indian Standard Time (IST) Clock & Biometric Punch Widget */}
      <div className="bg-gradient-to-r from-[#0a192f] via-[#163B67] to-[#1e3a8a] text-white p-6 rounded-2xl shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-400 text-slate-900 flex items-center space-x-1">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-900 animate-ping"></span>
              <span>Live Indian Standard Time (IST • UTC+05:30)</span>
            </span>
            <span className="text-xs text-blue-200 flex items-center space-x-1">
              <Lock size={12} className="text-cyan-300" />
              <span>Tamper-Proof Server Stamped</span>
            </span>
          </div>

          {/* Large Live Digital Clock */}
          <div className="flex items-baseline space-x-3">
            <h1 className="text-3xl sm:text-4xl font-mono font-black tracking-tight text-white drop-shadow-md">
              {istLiveTimeString}
            </h1>
            <span className="text-xs font-bold text-cyan-300 uppercase tracking-widest">IST</span>
          </div>
          <p className="text-xs text-blue-100 mt-1 font-medium">
            {istLiveDateString} • Shift Start: 09:00 AM • Grace: 15 Mins (Late after 09:15 AM)
          </p>
          <p className="text-[11px] text-cyan-200/80 mt-1 flex items-center space-x-1">
            <ShieldCheck size={13} className="text-emerald-400 shrink-0" />
            <span>Punches are strictly locked to current Indian Standard Time. Manual time tampering is prohibited.</span>
          </p>
        </div>

        {/* Live Punch Action Buttons for Current User */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto shrink-0">
          {/* Status Badge */}
          {hasPunchedIn && !hasPunchedOut && (
            <div className="px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center space-x-1.5">
              <CheckCircle2 size={16} className="text-emerald-400" />
              <span>Checked In at {formatISTTime(punchToday?.checkInTime)} IST</span>
            </div>
          )}

          {hasPunchedIn && hasPunchedOut && (
            <div className="px-3.5 py-2 rounded-xl bg-blue-500/20 border border-blue-400/40 text-blue-200 text-xs font-bold flex items-center space-x-1.5">
              <CheckCircle2 size={16} className="text-blue-400" />
              <span>Completed Today: {formatISTTime(punchToday?.checkInTime)} → {formatISTTime(punchToday?.checkOutTime)}</span>
            </div>
          )}

          {/* Punch In Button */}
          <button
            onClick={handlePunchCheckIn}
            disabled={hasPunchedIn || punchLoading}
            className={`flex items-center justify-center space-x-2 px-5 py-3 rounded-xl text-xs font-bold shadow-lg transition-all ${
              hasPunchedIn
                ? 'bg-white/10 text-slate-400 border border-white/10 cursor-not-allowed'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer hover:shadow-emerald-500/30'
            }`}
            title={hasPunchedIn ? 'You have already punched in today' : 'Record Check-In at current Indian time'}
          >
            <LogIn size={16} />
            <span>{hasPunchedIn ? 'Checked In' : 'Punch In (Current Time)'}</span>
          </button>

          {/* Punch Out Button */}
          <button
            onClick={handlePunchCheckOut}
            disabled={!hasPunchedIn || hasPunchedOut || punchLoading}
            className={`flex items-center justify-center space-x-2 px-5 py-3 rounded-xl text-xs font-bold shadow-lg transition-all ${
              !hasPunchedIn || hasPunchedOut
                ? 'bg-white/10 text-slate-400 border border-white/10 cursor-not-allowed'
                : 'bg-rose-500 hover:bg-rose-400 text-white font-black cursor-pointer hover:shadow-rose-500/30'
            }`}
            title={
              !hasPunchedIn 
                ? 'Punch in first to start shift' 
                : hasPunchedOut 
                  ? 'Already punched out for today' 
                  : 'Record Check-Out at current Indian time'
            }
          >
            <LogOut size={16} />
            <span>{hasPunchedOut ? 'Checked Out' : 'Punch Out (Current Time)'}</span>
          </button>
        </div>
      </div>

      {/* Attendance summary tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500 font-semibold uppercase">
              {isEmployee ? 'My Status Today' : 'Punched-in Today'}
            </p>
            <p className="text-2xl font-bold text-gray-800 mt-1">
              {isEmployee ? (hasPunchedIn ? 'Punched In' : 'Not Punched') : `${presentCount} Staff`}
            </p>
          </div>
          <div className="p-3 bg-green-50 text-green-600 rounded-lg">
            <CheckCircle2 size={24} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500 font-semibold uppercase">
              {isEmployee ? 'My Late Days' : 'Late Arrivals'}
            </p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{lateCount}</p>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
            <Clock size={24} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500 font-semibold uppercase">Shift Policy (IST)</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">09:00 AM</p>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
            <Calendar size={24} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500 font-semibold uppercase">Grace Period</p>
            <p className="text-2xl font-bold text-purple-600 mt-1">15 Mins</p>
          </div>
          <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
            <AlertTriangle size={24} />
          </div>
        </div>
      </div>

      {/* View Switcher Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2 rounded-2xl border border-gray-100 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          {!isEmployee && (
            <button
              type="button"
              onClick={() => setActiveTab('DAILY')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'DAILY'
                  ? 'bg-[#0a192f] text-white shadow'
                  : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
              }`}
            >
              <Users size={15} />
              <span>Daily Staff Register</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('MONTHLY')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'MONTHLY'
                ? 'bg-[#0a192f] text-white shadow'
                : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Calendar size={15} />
            <span>{isEmployee ? 'My Monthly Attendance' : 'Monthly Report & PDF'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('LOGS')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'LOGS'
                ? 'bg-[#0a192f] text-white shadow'
                : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Clock size={15} />
            <span>Live Punch Logs ({logs.length})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleExportPDF}
          className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer"
        >
          <Download size={14} />
          <span>Download PDF</span>
        </button>
      </div>

      {/* TAB 1: PAGARBOOK-STYLE DAILY STAFF REGISTER (HR / OWNER / MANAGER) */}
      {!isEmployee && activeTab === 'DAILY' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {/* Date Bar + Search */}
          <div className="p-4 border-b border-gray-100 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => shiftRegisterDate(-1)}
                className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-700 cursor-pointer"
                title="Previous Day"
              >
                <ChevronLeft size={16} />
              </button>
              <input
                type="date"
                value={registerDate}
                onChange={(e) => setRegisterDate(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-bold text-gray-800 bg-gray-50"
              />
              <button
                type="button"
                onClick={() => shiftRegisterDate(1)}
                className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-700 cursor-pointer"
                title="Next Day"
              >
                <ChevronRight size={16} />
              </button>
              {registerDate !== todayIstStr && (
                <button
                  type="button"
                  onClick={() => setRegisterDate(todayIstStr)}
                  className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100 cursor-pointer"
                >
                  Today
                </button>
              )}
              <span className="text-xs font-semibold text-gray-500 ml-1">
                {dailyRegister?.displayDate}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-64">
                <Search size={15} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search staff name, code, dept..."
                  value={registerSearch}
                  onChange={(e) => setRegisterSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 border border-gray-200 rounded-lg text-xs bg-gray-50 focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => fetchDailyRegister(registerDate)}
                className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600 cursor-pointer"
                title="Refresh Register"
              >
                <RefreshCw size={15} className={registerLoading ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>

          {/* Daily Summary Filter Strip */}
          {dailyRegister?.summary && (
            <div className="px-4 py-3 bg-slate-50 border-b border-gray-100 flex flex-wrap items-center gap-2 text-xs">
              {[
                { key: 'ALL', label: `All Staff (${dailyRegister.summary.totalStaff})`, cls: 'bg-slate-900 text-white' },
                { key: 'Present', label: `Present: ${dailyRegister.summary.presentCount}`, cls: 'bg-emerald-100 text-emerald-800' },
                { key: 'Absent', label: `Absent: ${dailyRegister.summary.absentCount}`, cls: 'bg-rose-100 text-rose-800' },
                { key: 'Half Day', label: `Half Day: ${dailyRegister.summary.halfDayCount}`, cls: 'bg-amber-100 text-amber-800' },
                { key: 'On Leave', label: `On Leave: ${dailyRegister.summary.onLeaveCount}`, cls: 'bg-purple-100 text-purple-800' },
              ].map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setRegisterStatusFilter(pill.key)}
                  className={`px-3 py-1 rounded-full font-bold transition cursor-pointer ${
                    registerStatusFilter === pill.key
                      ? 'ring-2 ring-blue-500 ' + pill.cls
                      : pill.cls + ' opacity-80 hover:opacity-100'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          )}

          {/* Register Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#163B67] text-xs text-white uppercase tracking-wider font-extrabold">
                <tr>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">In / Out (IST)</th>
                  <th className="py-3 px-4">Hours</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-center">Quick Mark / Punch</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {(dailyRegister?.employees || [])
                  .filter((e) => {
                    const q = registerSearch.trim().toLowerCase();
                    const mSearch =
                      !q ||
                      e.displayName?.toLowerCase().includes(q) ||
                      e.employeeCode?.toLowerCase().includes(q) ||
                      e.department?.toLowerCase().includes(q);
                    const mStatus = registerStatusFilter === 'ALL' || e.status === registerStatusFilter;
                    return mSearch && mStatus;
                  })
                  .map((emp) => {
                    const att = emp.attendance;
                    const hasIn = Boolean(att?.checkInTime);
                    const hasOut = Boolean(att?.checkOutTime);
                    const busy = markingId === emp._id;
                    return (
                      <tr key={emp._id} className="hover:bg-blue-50/30 transition">
                        <td className="py-3 px-4 font-mono text-xs font-bold text-blue-900">
                          {emp.employeeCode}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-gray-800">{emp.displayName}</div>
                          <div className="text-[11px] text-gray-400">{emp.designation}</div>
                        </td>
                        <td className="py-3 px-4 text-xs text-gray-600">{emp.department}</td>
                        <td className="py-3 px-4 text-xs">
                          {att?.checkInTime ? (
                            <div className="space-y-0.5">
                              <div className="font-semibold text-emerald-700">
                                In: {formatISTTime(att.checkInTime)}
                              </div>
                              <div className="font-semibold text-blue-700">
                                Out: {hasOut ? formatISTTime(att.checkOutTime) : 'Active'}
                              </div>
                            </div>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold text-gray-700">
                          {att?.totalWorkingHours || '—'}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                emp.status === 'Present'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : emp.status === 'Half Day'
                                    ? 'bg-amber-100 text-amber-800'
                                    : emp.status === 'On Leave'
                                      ? 'bg-purple-100 text-purple-800'
                                      : emp.status === 'Weekly Off'
                                        ? 'bg-slate-100 text-slate-600'
                                        : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {emp.status}
                            </span>
                            {(att?.checkInSelfie || att?.checkOutSelfie) && (
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedSelfieLog({
                                    ...att,
                                    date: registerDate,
                                    employeeId: {
                                      displayName: emp.displayName,
                                      employeeCode: emp.employeeCode,
                                      faceReferencePhoto: emp.faceReferencePhoto,
                                    },
                                  })
                                }
                                className="p-1 rounded bg-cyan-50 text-cyan-700 hover:bg-cyan-100 cursor-pointer"
                                title="Inspect Face Selfie"
                              >
                                <Camera size={13} />
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-center gap-1 flex-wrap">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleMarkAttendance(emp._id, 'PUNCH_IN')}
                              className="px-2 py-1 rounded text-[11px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 cursor-pointer disabled:opacity-50"
                            >
                              Punch In
                            </button>
                            <button
                              type="button"
                              disabled={busy || !hasIn}
                              onClick={() => handleMarkAttendance(emp._id, 'PUNCH_OUT')}
                              className="px-2 py-1 rounded text-[11px] font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 cursor-pointer disabled:opacity-40"
                            >
                              Punch Out
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleMarkAttendance(emp._id, 'Half Day')}
                              className="px-2 py-1 rounded text-[11px] font-bold bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 cursor-pointer disabled:opacity-50"
                            >
                              Half Day
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleMarkAttendance(emp._id, 'Absent')}
                              className="px-2 py-1 rounded text-[11px] font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer disabled:opacity-50"
                            >
                              Absent
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: MONTHLY REPORT & PDF */}
      {activeTab === 'MONTHLY' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {!isEmployee && monthlyEmpId && (
                <button
                  type="button"
                  onClick={() => setMonthlyEmpId(null)}
                  className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100 cursor-pointer"
                >
                  <ArrowLeft size={14} />
                  <span>All Employees</span>
                </button>
              )}
              <select
                value={reportMonth}
                onChange={(e) => setReportMonth(Number(e.target.value))}
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-bold bg-gray-50"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    {new Date(2026, m - 1, 1).toLocaleDateString('en-IN', { month: 'long' })}
                  </option>
                ))}
              </select>
              <select
                value={reportYear}
                onChange={(e) => setReportYear(Number(e.target.value))}
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-bold bg-gray-50"
              >
                {[2024, 2025, 2026, 2027, 2028].map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => fetchMonthlyReport(reportMonth, reportYear, monthlyEmpId)}
                className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600 cursor-pointer"
              >
                <RefreshCw size={15} className={monthlyLoading ? 'animate-spin' : ''} />
              </button>
            </div>

            {!monthlyEmpId && !isEmployee && (
              <div className="relative w-full md:w-64">
                <Search size={15} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search employee..."
                  value={monthlySearch}
                  onChange={(e) => setMonthlySearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 border border-gray-200 rounded-lg text-xs bg-gray-50 focus:bg-white focus:outline-none"
                />
              </div>
            )}
          </div>

          {monthlyLoading ? (
            <div className="p-10 text-center text-xs text-gray-500">Loading monthly attendance...</div>
          ) : monthlyReport?.employee && Array.isArray(monthlyReport?.days) ? (
            <div className="p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <h4 className="font-bold text-gray-800">
                    {monthlyReport.employee.displayName} ({monthlyReport.employee.employeeCode})
                  </h4>
                  <p className="text-xs text-gray-500">
                    {monthlyReport.employee.department} • {monthlyReport.employee.designation} • {monthlyReport.monthLabel}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 text-xs font-bold">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800">
                    Present: {monthlyReport.summary?.presentDays ?? 0}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800">
                    Absent: {monthlyReport.summary?.absentDays ?? 0}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800">
                    Half Day: {monthlyReport.summary?.halfDays ?? 0}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-purple-100 text-purple-800">
                    Leave: {monthlyReport.summary?.approvedLeaveDays ?? 0}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-blue-100 text-blue-800">
                    {monthlyReport.summary?.totalWorkingHours} ({monthlyReport.summary?.attendancePercentage}%)
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#163B67] text-white uppercase">
                    <tr>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Day</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">In (IST)</th>
                      <th className="py-2.5 px-3">Out (IST)</th>
                      <th className="py-2.5 px-3">Hours</th>
                      <th className="py-2.5 px-3">Late</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {monthlyReport.days.map((d) => (
                      <tr key={d.dateString} className="hover:bg-blue-50/30">
                        <td className="py-2.5 px-3 font-mono font-semibold">{d.dateString}</td>
                        <td className="py-2.5 px-3">{d.dayName}</td>
                        <td className="py-2.5 px-3 font-bold">{d.status}</td>
                        <td className="py-2.5 px-3">{d.checkInTime ? formatISTTime(d.checkInTime) : '—'}</td>
                        <td className="py-2.5 px-3">{d.checkOutTime ? formatISTTime(d.checkOutTime) : d.checkInTime ? 'Active' : '—'}</td>
                        <td className="py-2.5 px-3">{d.totalWorkingHours || '—'}</td>
                        <td className="py-2.5 px-3">{d.isLate ? `+${d.lateMinutes}m` : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#163B67] text-white uppercase">
                  <tr>
                    <th className="py-3 px-4">Code</th>
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Present</th>
                    <th className="py-3 px-4">Absent</th>
                    <th className="py-3 px-4">Half Day</th>
                    <th className="py-3 px-4">Late</th>
                    <th className="py-3 px-4">Leave</th>
                    <th className="py-3 px-4">Hours</th>
                    <th className="py-3 px-4">Attend %</th>
                    <th className="py-3 px-4 text-center">Sheet</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {(monthlyReport?.employees || [])
                    .filter((e) => {
                      const q = monthlySearch.trim().toLowerCase();
                      return !q || e.displayName?.toLowerCase().includes(q) || e.employeeCode?.toLowerCase().includes(q) || e.department?.toLowerCase().includes(q);
                    })
                    .map((emp) => (
                      <tr key={emp._id} className="hover:bg-blue-50/40">
                        <td className="py-3 px-4 font-mono font-bold text-blue-900">{emp.employeeCode}</td>
                        <td className="py-3 px-4 font-semibold text-gray-800">{emp.displayName}</td>
                        <td className="py-3 px-4 text-gray-600">{emp.department}</td>
                        <td className="py-3 px-4 font-bold text-emerald-700">{emp.presentDays}</td>
                        <td className="py-3 px-4 font-bold text-rose-700">{emp.absentDays}</td>
                        <td className="py-3 px-4 font-bold text-amber-700">{emp.halfDays}</td>
                        <td className="py-3 px-4 text-amber-600">{emp.lateDays}</td>
                        <td className="py-3 px-4 text-purple-700">{emp.approvedLeaveDays}</td>
                        <td className="py-3 px-4 font-semibold">{emp.totalWorkingHours}</td>
                        <td className="py-3 px-4 font-extrabold text-blue-700">{emp.attendancePercentage}%</td>
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => setMonthlyEmpId(emp._id)}
                            className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold cursor-pointer"
                          >
                            View Days
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LIVE BIOMETRIC PUNCH LOGS TABLE */}
      {activeTab === 'LOGS' && (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-gray-800 text-sm">
              {isEmployee ? 'My Punch-in Logs from Biometric Gateway' : 'Live Punch-in Logs from Biometric Gateway'}
            </h3>
            <p className="text-xs text-gray-400">
              {isEmployee 
                ? 'Your personal check-in & check-out entries formatted in Indian Standard Time (IST)' 
                : 'All registered personnel check-in & check-out entries formatted in Indian Standard Time (IST)'}
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={fetchAttendance}
              className="flex items-center space-x-1.5 px-3 py-1.5 text-gray-600 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg text-xs font-semibold transition"
              title="Refresh Logs from MongoDB"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#163B67] text-xs text-white uppercase tracking-wider font-extrabold">
              <tr>
                <th className="py-3.5 px-4">Employee ID</th>
                <th className="py-3.5 px-4">Employee Name</th>
                <th className="py-3.5 px-4">Date (IST)</th>
                <th className="py-3.5 px-4">Check-In Time (IST)</th>
                <th className="py-3.5 px-4">Check-Out Time (IST)</th>
                <th className="py-3.5 px-4">Late Mark</th>
                <th className="py-3.5 px-4">Face Verification</th>
                <th className="py-3.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {logs.map((row) => (
                <tr key={row._id} className="hover:bg-blue-50/40 transition">
                  <td className="py-3.5 px-4 font-mono text-xs font-bold text-blue-900">
                    {row.employeeId?.employeeCode || 'EMP'}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-gray-800">
                    {row.employeeId?.displayName || 'Staff Member'}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium text-gray-600">
                    {formatISTDate(row.date)}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold text-emerald-800">
                    {row.checkInTime ? (
                      <span className="inline-flex items-center space-x-1 bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-lg border border-emerald-200">
                        <Clock size={12} className="text-emerald-600" />
                        <span>{formatISTTime(row.checkInTime)}</span>
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold text-blue-800">
                    {row.checkOutTime ? (
                      <span className="inline-flex items-center space-x-1 bg-blue-50 text-blue-800 px-2.5 py-1 rounded-lg border border-blue-200">
                        <Clock size={12} className="text-blue-600" />
                        <span>{formatISTTime(row.checkOutTime)}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center space-x-1 bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full text-[11px] font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                        <span>In Progress</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    {row.isLate ? (
                      <span className="inline-flex items-center space-x-1 text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full text-xs font-bold">
                        <AlertTriangle size={11} className="text-amber-600" />
                        <span>+{row.lateMinutes} mins Late</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center space-x-1 text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full text-xs font-bold">
                        <CheckCircle2 size={11} className="text-emerald-600" />
                        <span>On Time</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    {row.checkInSelfie || row.checkOutSelfie ? (
                      <button
                        type="button"
                        onClick={() => setSelectedSelfieLog(row)}
                        className="inline-flex items-center space-x-2 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 px-2.5 py-1 rounded-lg transition cursor-pointer"
                        title="Click to inspect Face Attendance photos"
                      >
                        <div className="flex -space-x-1.5">
                          {row.checkInSelfie && (
                            <img
                              src={toMediaUrl(row.checkInSelfie)}
                              alt="Check-In Face"
                              className="w-7 h-7 rounded-full object-cover border-2 border-white shadow-sm"
                            />
                          )}
                          {row.checkOutSelfie && (
                            <img
                              src={toMediaUrl(row.checkOutSelfie)}
                              alt="Check-Out Face"
                              className="w-7 h-7 rounded-full object-cover border-2 border-white shadow-sm"
                            />
                          )}
                        </div>
                        <span className="text-[11px] font-bold text-cyan-800 flex items-center space-x-1">
                          <Camera size={12} />
                          <span>{row.faceMatchScore ? `${row.faceMatchScore}% Match` : 'View Face'}</span>
                        </span>
                      </button>
                    ) : row.biometricVerified ? (
                      <span className="inline-flex items-center space-x-1 text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full text-[11px] font-semibold">
                        <Fingerprint size={12} />
                        <span>Device Biometric</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center space-x-1 text-slate-500 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-full text-[11px] font-semibold">
                        <span>{row.verificationMethod || row.punchSource || 'Biometric Gate'}</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      row.status === 'Present' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}

              {logs.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-xs text-gray-400">
                    No attendance punch records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Face Attendance Photo Verification Modal */}
      {selectedSelfieLog && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedSelfieLog(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0a192f] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-300">
                  <UserCheck size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-sm">
                    Face Attendance Verification — {selectedSelfieLog.employeeId?.displayName || 'Employee'}
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    {selectedSelfieLog.employeeId?.employeeCode || 'EMP'} • {formatISTDate(selectedSelfieLog.date)} • {selectedSelfieLog.punchSource || 'Mobile App'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSelfieLog(null)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50">
              <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-col items-center">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                  Registered Face ID
                </span>
                {selectedSelfieLog.employeeId?.faceReferencePhoto ? (
                  <img
                    src={toMediaUrl(selectedSelfieLog.employeeId.faceReferencePhoto)}
                    alt="Reference Face"
                    className="w-full h-44 object-cover rounded-lg border border-slate-200"
                  />
                ) : (
                  <div className="w-full h-44 rounded-lg bg-slate-100 flex items-center justify-center text-xs text-slate-400">
                    Not Enrolled
                  </div>
                )}
              </div>

              <div className="bg-white rounded-xl border border-emerald-200 p-3 flex flex-col items-center">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 mb-2">
                  Check-In Selfie ({formatISTTime(selectedSelfieLog.checkInTime)})
                </span>
                {selectedSelfieLog.checkInSelfie ? (
                  <img
                    src={toMediaUrl(selectedSelfieLog.checkInSelfie)}
                    alt="Check-In Selfie"
                    className="w-full h-44 object-cover rounded-lg border border-emerald-200"
                  />
                ) : (
                  <div className="w-full h-44 rounded-lg bg-slate-100 flex items-center justify-center text-xs text-slate-400">
                    No Check-In Photo
                  </div>
                )}
              </div>

              <div className="bg-white rounded-xl border border-blue-200 p-3 flex flex-col items-center">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 mb-2">
                  Check-Out Selfie ({selectedSelfieLog.checkOutTime ? formatISTTime(selectedSelfieLog.checkOutTime) : 'In Progress'})
                </span>
                {selectedSelfieLog.checkOutSelfie ? (
                  <img
                    src={toMediaUrl(selectedSelfieLog.checkOutSelfie)}
                    alt="Check-Out Selfie"
                    className="w-full h-44 object-cover rounded-lg border border-blue-200"
                  />
                ) : (
                  <div className="w-full h-44 rounded-lg bg-slate-100 flex items-center justify-center text-xs text-slate-400">
                    No Check-Out Photo
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Web Face Verification Camera Modal */}
      {punchCamMode && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !punchLoading && closePunchFaceCamera()}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0a192f] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Camera size={18} className="text-cyan-400" />
                <div>
                  <h3 className="font-bold text-sm">
                    Face Verification — {punchCamMode === 'OUT' ? 'Punch Out' : 'Punch In'}
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    Matched strictly against your HR-registered Face ID
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !punchLoading && closePunchFaceCamera()}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="rounded-xl overflow-hidden bg-slate-900 border border-slate-300 aspect-video flex items-center justify-center">
                {capturedPreview ? (
                  <img src={capturedPreview} alt="Captured Selfie" className="w-full h-full object-cover" />
                ) : (
                  <video
                    ref={punchVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                )}
              </div>

              {capturedPreview ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => openPunchFaceCamera(punchCamMode)}
                    disabled={punchLoading}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
                  >
                    Retake
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmitWebFacePunch}
                    disabled={punchLoading}
                    className="flex-[2] py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold disabled:opacity-60"
                  >
                    {punchLoading ? 'Verifying Face...' : `Verify & Punch ${punchCamMode}`}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleCaptureWebSelfie}
                  className="w-full py-2.5 bg-[#0a192f] hover:bg-[#112a45] text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-2"
                >
                  <Camera size={15} />
                  <span>Capture Face Photo</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </GenericModulePage>
  );
}

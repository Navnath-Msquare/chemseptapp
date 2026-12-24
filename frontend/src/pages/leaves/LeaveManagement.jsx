import React, { useState, useEffect } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { Calendar, Check, X, Clock, AlertCircle, Save, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { exportToCSV, exportToPDF } from '../../utils/csvExport';

export default function LeaveManagement() {
  const { user, roleSlug, isOwner } = useAuth();
  const isEmployee = roleSlug === 'EMPLOYEE' && !isOwner;

  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    leaveType: 'Casual Leave',
    isHalfDay: false,
    halfDaySession: 'First Half',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    totalDays: 1,
    reason: '',
  });

  const handleLeaveTypeChange = (nextType) => {
    const isHalf = nextType === 'Half Day';
    setFormData((prev) => ({
      ...prev,
      leaveType: nextType,
      isHalfDay: isHalf,
      endDate: isHalf ? prev.startDate : prev.endDate,
      totalDays: isHalf ? 0.5 : Math.max(1, prev.totalDays < 1 ? 1 : prev.totalDays),
    }));
  };

  const handleDateChange = (field, value) => {
    setFormData((prev) => {
      const nextStart = field === 'startDate' ? value : prev.startDate;
      const nextEnd = prev.isHalfDay ? nextStart : (field === 'endDate' ? value : prev.endDate);
      let nextDays = prev.totalDays;
      if (prev.isHalfDay) {
        nextDays = 0.5;
      } else if (nextStart && nextEnd) {
        const diff = Math.round((new Date(nextEnd) - new Date(nextStart)) / 86400000) + 1;
        nextDays = diff >= 1 ? diff : 1;
      }
      return {
        ...prev,
        startDate: nextStart,
        endDate: nextEnd,
        totalDays: nextDays,
      };
    });
  };

  const fetchLeaves = async () => {
    try {
      setLoading(true);
      const res = await api.get('/leaves');
      if (res.data?.success && res.data.data) {
        setLeaves(res.data.data);
      }
    } catch (err) {
      console.warn('Leaves fetch fallback');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const handleAction = async (id, newStatus) => {
    try {
      await api.patch(`/leaves/${id}/status`, { status: newStatus });
      toast.success(`Leave request ${newStatus} successfully!`);
      fetchLeaves();
    } catch (err) {
      toast.error('Action failed');
    }
  };

  const handleApplyLeave = async (e) => {
    e.preventDefault();
    if (!formData.reason) return toast.error('Please specify leave reason');
    try {
      const res = await api.post('/leaves', formData);
      if (res.data?.success) {
        toast.success('Leave application submitted to MongoDB!');
        setIsModalOpen(false);
        const todayStr = new Date().toISOString().split('T')[0];
        setFormData({
          leaveType: 'Casual Leave',
          isHalfDay: false,
          halfDaySession: 'First Half',
          startDate: todayStr,
          endDate: todayStr,
          totalDays: 1,
          reason: '',
        });
        fetchLeaves();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error submitting leave');
    }
  };

  const handleExportCSV = () => {
    if (!leaves.length) return toast.error('No leaves to export');
    const data = leaves.map(l => ({
      'Employee': l.employeeId?.displayName || 'Staff',
      'Leave Type': l.leaveType,
      'From': new Date(l.startDate).toLocaleDateString(),
      'To': new Date(l.endDate).toLocaleDateString(),
      'Total Days': l.totalDays,
      'Reason': l.reason,
      'Status': l.status,
    }));
    exportToCSV(data, 'ChemSepT_Leaves.csv');
    toast.success('Leave records exported to CSV!');
  };

  const handleExportPDF = () => {
    if (!leaves.length) return toast.error('No leaves to export');
    const data = leaves.map(l => ({
      'Employee': l.employeeId?.displayName || 'Staff',
      'Type': l.leaveType,
      'From': new Date(l.startDate).toLocaleDateString(),
      'To': new Date(l.endDate).toLocaleDateString(),
      'Days': l.totalDays,
      'Status': l.status,
    }));
    exportToPDF(data, 'ChemSepT Leave Applications & Quota Report', 'ChemSepT_Leaves.pdf');
    toast.success('Leave records exported to PDF!');
  };

  return (
    <GenericModulePage
      title={isEmployee ? "My Leave Requests & Balance" : "Leave Sanctioning & Accruals"}
      category={isEmployee ? "Personal Work Desk" : "HR Management"}
      description={
        isEmployee
          ? "Submit and track your annual, casual, and medical leave applications and check approval status."
          : "Approve or reject employee leave quotas (Casual, Sick, Paid, Unpaid) with audit comments."
      }
      onExportCSV={handleExportCSV}
      onExportPDF={handleExportPDF}
      onAddNew={() => setIsModalOpen(true)}
      addNewLabel="+ Apply Leave"
    >
      <Toaster position="top-right" />

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="py-3 px-4">{isEmployee ? "Applicant" : "Employee"}</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Days</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">{isEmployee ? "Decision" : "Sanction Action"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {leaves.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-gray-400 text-xs">
                    {loading ? 'Loading leave applications from MongoDB...' : 'No leave records found.'}
                  </td>
                </tr>
              ) : (
                leaves.map((l) => (
                  <tr key={l._id} className="hover:bg-gray-50 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-gray-800">{l.employeeId?.displayName || user?.name || 'Staff Member'}</div>
                      <div className="text-xs text-gray-400">{l.employeeId?.officialEmail || user?.email}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                        l.leaveType === 'Half Day' || l.isHalfDay
                          ? 'bg-cyan-50 text-cyan-800 border border-cyan-200'
                          : 'bg-gray-100 text-gray-700'
                      }`}>
                        {l.leaveType}
                        {(l.leaveType === 'Half Day' || l.isHalfDay) && l.halfDaySession ? ` (${l.halfDaySession})` : ''}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-600">
                      {new Date(l.startDate).toLocaleDateString()} to {new Date(l.endDate).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-bold text-gray-700">{l.totalDays} days</td>
                    <td className="py-3.5 px-4 text-xs text-gray-500 max-w-xs">{l.reason}</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        l.status === 'Approved' ? 'bg-green-50 text-green-700' :
                        l.status === 'Pending' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'
                      }`}>
                        {l.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1">
                      {isEmployee ? (
                        <span className={`text-xs font-semibold ${
                          l.status === 'Approved' ? 'text-green-600' :
                          l.status === 'Pending' ? 'text-amber-600' : 'text-red-600'
                        }`}>
                          {l.status === 'Pending' ? 'Under Review' : l.status}
                        </span>
                      ) : (
                        l.status === 'Pending' ? (
                          <>
                            <button
                              onClick={() => handleAction(l._id, 'Approved')}
                              className="px-2.5 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-xs font-semibold cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleAction(l._id, 'Rejected')}
                              className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-semibold cursor-pointer"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <span className="text-xs text-gray-400 font-medium">Processed</span>
                        )
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Apply Leave Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b">
              <h3 className="text-base font-bold text-gray-800">+ Apply for Leave</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-gray-400 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleApplyLeave} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Leave Type</label>
                <select
                  value={formData.leaveType}
                  onChange={(e) => handleLeaveTypeChange(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                >
                  <option value="Casual Leave">Casual Leave</option>
                  <option value="Sick Leave">Sick Leave</option>
                  <option value="Paid Leave">Paid Leave</option>
                  <option value="Unpaid Leave">Unpaid Leave</option>
                  <option value="Half Day">Half Day (0.5 Day)</option>
                </select>
              </div>
              {formData.isHalfDay && (
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1.5">Half Day Session</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: 'First Half', label: 'First Half (Morning)' },
                      { value: 'Second Half', label: 'Second Half (Afternoon)' },
                    ].map((s) => (
                      <button
                        key={s.value}
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, halfDaySession: s.value }))}
                        className={`p-2 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                          formData.halfDaySession === s.value
                            ? 'bg-[#0a192f] text-white border-[#0a192f]'
                            : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                    {formData.isHalfDay ? 'Leave Date' : 'Start Date'}
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.startDate}
                    onChange={(e) => handleDateChange('startDate', e.target.value)}
                    className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">End Date</label>
                  <input
                    type="date"
                    required
                    disabled={formData.isHalfDay}
                    value={formData.endDate}
                    onChange={(e) => handleDateChange('endDate', e.target.value)}
                    className={`w-full text-xs p-2.5 border rounded-lg ${
                      formData.isHalfDay ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : 'bg-gray-50'
                    }`}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Total Days</label>
                <input
                  type="number"
                  min={formData.isHalfDay ? '0.5' : '1'}
                  step="0.5"
                  readOnly={formData.isHalfDay}
                  value={formData.totalDays}
                  onChange={(e) => setFormData({ ...formData, totalDays: Number(e.target.value) })}
                  className={`w-full text-xs p-2.5 border rounded-lg ${
                    formData.isHalfDay ? 'bg-gray-100 text-gray-700 font-semibold' : 'bg-gray-50'
                  }`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Reason for Leave *</label>
                <textarea
                  rows="3"
                  required
                  placeholder="State the reason..."
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-4 border-t">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-gray-600">
                  Cancel
                </button>
                <button type="submit" className="flex items-center space-x-1.5 px-5 py-2 text-xs font-bold text-white bg-[#0a192f] rounded-lg">
                  <Save size={14} />
                  <span>Submit Leave</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </GenericModulePage>
  );
}

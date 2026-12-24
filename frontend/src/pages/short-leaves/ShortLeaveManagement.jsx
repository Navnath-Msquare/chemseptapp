import React, { useState, useEffect } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { Clock, Check, X, AlertCircle, Save } from 'lucide-react';
import api from '../../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { exportToCSV, exportToPDF } from '../../utils/csvExport';

const SHORT_LEAVE_SLOTS = [
  { id: 'MORNING', label: '09:00 AM - 11:00 AM', sub: 'Morning Shift Slot (2 hrs)', fromTime: '09:00', toTime: '11:00', durationHours: 2 },
  { id: 'EVENING', label: '04:00 PM - 06:00 PM', sub: 'Evening Shift Slot (2 hrs)', fromTime: '16:00', toTime: '18:00', durationHours: 2 },
];

const formatSlotDisplay = (sl) => {
  if (sl.slotLabel) return sl.slotLabel;
  const match = SHORT_LEAVE_SLOTS.find((s) => s.fromTime === sl.fromTime && s.toTime === sl.toTime);
  return match ? match.label : `${sl.fromTime} - ${sl.toTime}`;
};

export default function ShortLeaveManagement() {
  const { user, roleSlug, isOwner } = useAuth();
  const isEmployee = roleSlug === 'EMPLOYEE' && !isOwner;

  const [shortLeaves, setShortLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    slotId: 'MORNING',
    fromTime: '09:00',
    toTime: '11:00',
    slotLabel: '09:00 AM - 11:00 AM',
    durationHours: 2,
    reason: '',
  });

  const fetchShortLeaves = async () => {
    try {
      setLoading(true);
      const res = await api.get('/short-leaves');
      if (res.data?.success && res.data.data) {
        setShortLeaves(res.data.data);
      }
    } catch (err) {
      console.warn('Short leaves fetch error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShortLeaves();
  }, []);

  const handleStatus = async (id, newStatus) => {
    try {
      await api.patch(`/short-leaves/${id}/status`, { status: newStatus });
      toast.success(`Gate pass marked as ${newStatus}`);
      fetchShortLeaves();
    } catch (err) {
      toast.error('Action failed');
    }
  };

  const handleApply = async (e) => {
    e.preventDefault();
    if (!formData.reason) return toast.error('Reason required');
    try {
      const res = await api.post('/short-leaves', {
        date: formData.date,
        fromTime: formData.fromTime,
        toTime: formData.toTime,
        slotLabel: formData.slotLabel,
        durationHours: formData.durationHours,
        reason: formData.reason,
      });
      if (res.data?.success) {
        toast.success('Gate pass request saved to MongoDB!');
        setIsModalOpen(false);
        setFormData({
          date: new Date().toISOString().split('T')[0],
          slotId: 'MORNING',
          fromTime: '09:00',
          toTime: '11:00',
          slotLabel: '09:00 AM - 11:00 AM',
          durationHours: 2,
          reason: '',
        });
        fetchShortLeaves();
      }
    } catch (err) {
      toast.error('Error applying gate pass');
    }
  };

  const handleExportCSV = () => {
    if (!shortLeaves.length) return toast.error('No short leaves to export');
    const data = shortLeaves.map(sl => ({
      'Employee': sl.employeeId?.displayName || 'Staff',
      'Date': new Date(sl.date).toLocaleDateString(),
      'Time Slot': formatSlotDisplay(sl),
      'Duration (Hrs)': sl.durationHours,
      'Reason': sl.reason,
      'Status': sl.status,
    }));
    exportToCSV(data, 'ChemSepT_Short_Leaves.csv');
    toast.success('Short leaves exported to CSV!');
  };

  const handleExportPDF = () => {
    if (!shortLeaves.length) return toast.error('No short leaves to export');
    const data = shortLeaves.map(sl => ({
      'Employee': sl.employeeId?.displayName || 'Staff',
      'Date': new Date(sl.date).toLocaleDateString(),
      'Time Slot': formatSlotDisplay(sl),
      'Duration': `${sl.durationHours} hrs`,
      'Status': sl.status,
    }));
    exportToPDF(data, 'ChemSepT Gate Pass & Short Leave Records', 'ChemSepT_Short_Leaves.pdf');
    toast.success('Short leaves exported to PDF!');
  };

  return (
    <GenericModulePage
      title={isEmployee ? "My Short Leave & Gate Pass Requests" : "Short Leave & Gate Pass Permissions"}
      category={isEmployee ? "Personal Work Desk" : "HR Management"}
      description={
        isEmployee
          ? "Request temporary 1 to 3 hour plant gate passes for personal, emergency, or official duties."
          : "Manage 1 to 3 hour plant gate passes, temporary work permissions, and supervisor gate authorization directly from database."
      }
      onExportCSV={handleExportCSV}
      onExportPDF={handleExportPDF}
      onAddNew={() => setIsModalOpen(true)}
      addNewLabel="+ Request Gate Pass"
    >
      <Toaster position="top-right" />
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="py-3 px-4">{isEmployee ? "Applicant" : "Employee"}</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Time Slot</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Reason / Remarks</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">{isEmployee ? "Decision" : "Gate Pass Action"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {shortLeaves.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-gray-400 text-xs">
                    {loading ? 'Loading gate passes from MongoDB...' : 'No short leave records found.'}
                  </td>
                </tr>
              ) : (
                shortLeaves.map(sl => (
                  <tr key={sl._id} className="hover:bg-gray-50 transition">
                    <td className="py-3.5 px-4 font-semibold text-gray-800">
                      {sl.employeeId?.displayName || user?.name || 'Staff Member'}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-600">
                      {new Date(sl.date).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-gray-700">{formatSlotDisplay(sl)}</td>
                    <td className="py-3.5 px-4 text-xs font-bold text-gray-800">{sl.durationHours} hrs</td>
                    <td className="py-3.5 px-4 text-xs text-gray-600 max-w-xs">{sl.reason}</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        sl.status === 'Approved' ? 'bg-green-50 text-green-700' :
                        sl.status === 'Pending' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'
                      }`}>
                        {sl.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1">
                      {isEmployee ? (
                        <span className={`text-xs font-semibold ${
                          sl.status === 'Approved' ? 'text-green-600' :
                          sl.status === 'Pending' ? 'text-amber-600' : 'text-red-600'
                        }`}>
                          {sl.status === 'Pending' ? 'Under Review' : sl.status}
                        </span>
                      ) : (
                        sl.status === 'Pending' ? (
                          <>
                            <button
                              onClick={() => handleStatus(sl._id, 'Approved')}
                              className="px-2.5 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-xs font-semibold cursor-pointer"
                            >
                              Sanction
                            </button>
                            <button
                              onClick={() => handleStatus(sl._id, 'Rejected')}
                              className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-semibold cursor-pointer"
                            >
                              Deny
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

      {/* Add Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b">
              <h3 className="text-base font-bold text-gray-800">+ Request Short Leave / Gate Pass</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-gray-400 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleApply} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Pass Date</label>
                <input
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1.5">Select Short Leave Time Slot *</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SHORT_LEAVE_SLOTS.map((slot) => {
                    const active = formData.slotId === slot.id;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() =>
                          setFormData({
                            ...formData,
                            slotId: slot.id,
                            fromTime: slot.fromTime,
                            toTime: slot.toTime,
                            slotLabel: slot.label,
                            durationHours: slot.durationHours,
                          })
                        }
                        className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                          active
                            ? 'bg-[#0a192f] text-white border-[#0a192f] shadow-sm'
                            : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                        }`}
                      >
                        <div className="flex items-center space-x-1.5 text-xs font-bold">
                          <Clock size={13} className={active ? 'text-cyan-300' : 'text-blue-600'} />
                          <span>{slot.label}</span>
                        </div>
                        <p className={`text-[10px] mt-0.5 ${active ? 'text-slate-300' : 'text-gray-500'}`}>
                          {slot.sub}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Duration (Hours)</label>
                <input
                  type="number"
                  readOnly
                  value={formData.durationHours}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-100 text-gray-700 font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Reason *</label>
                <textarea
                  rows="2"
                  required
                  placeholder="Official or urgent personal reason..."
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
                  <span>Submit Pass</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </GenericModulePage>
  );
}

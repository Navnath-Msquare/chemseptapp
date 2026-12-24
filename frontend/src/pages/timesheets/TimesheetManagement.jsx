import React, { useState, useEffect } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { Timer, Calendar, BarChart2, Plus, X, Save } from 'lucide-react';
import api from '../../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { exportToCSV, exportToPDF } from '../../utils/csvExport';

export default function TimesheetManagement() {
  const [timesheets, setTimesheets] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchTimesheets = async () => {
    try {
      setLoading(true);
      const res = await api.get('/timesheets');
      if (res.data?.success && res.data.data) {
        setTimesheets(res.data.data);
      }
    } catch (err) {
      console.warn('Timesheet fetch error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimesheets();
  }, []);

  const handleExportCSV = () => {
    if (!timesheets.length) return toast.error('No timesheets to export');
    const data = timesheets.map(ts => ({
      'Employee': ts.employeeId?.displayName || 'Engineer',
      'Project': ts.projectName,
      'Total Hours': `${ts.totalHours} hrs`,
      'Billable Hours': `${ts.billableHours} hrs`,
      'Status': ts.status,
    }));
    exportToCSV(data, 'ChemSepT_Timesheets.csv');
    toast.success('Timesheets exported to CSV!');
  };

  const handleExportPDF = () => {
    if (!timesheets.length) return toast.error('No timesheets to export');
    const data = timesheets.map(ts => ({
      'Employee': ts.employeeId?.displayName || 'Engineer',
      'Project': ts.projectName,
      'Total': `${ts.totalHours}h`,
      'Billable': `${ts.billableHours}h`,
      'Status': ts.status,
    }));
    exportToPDF(data, 'ChemSepT Project Billable Timesheets', 'ChemSepT_Timesheets.pdf');
    toast.success('Timesheets exported to PDF!');
  };

  return (
    <GenericModulePage
      title="Timesheets & Project Hours"
      category="Workforce Execution"
      description="Consolidated project-wise billable hours, weekly timesheet sign-offs, and productivity metrics directly from database."
      onExportCSV={handleExportCSV}
      onExportPDF={handleExportPDF}
      onAddNew={fetchTimesheets}
      addNewLabel="🔄 Refresh Timesheets"
    >
      <Toaster position="top-right" />
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Primary Project</th>
                <th className="py-3 px-4">Total Logged</th>
                <th className="py-3 px-4">Billable Hours</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {timesheets.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-8 text-center text-gray-400 text-xs">
                    {loading ? 'Checking timesheets in MongoDB...' : 'No timesheet cycles pending review.'}
                  </td>
                </tr>
              ) : (
                timesheets.map(ts => (
                  <tr key={ts._id} className="hover:bg-gray-50 transition">
                    <td className="py-3.5 px-4 font-semibold text-gray-800">{ts.employeeId?.displayName || 'Staff'}</td>
                    <td className="py-3.5 px-4 text-xs text-blue-950 font-medium">{ts.projectName}</td>
                    <td className="py-3.5 px-4 text-xs font-bold text-gray-800">{ts.totalHours} hrs</td>
                    <td className="py-3.5 px-4 text-xs text-green-700 font-bold">{ts.billableHours} hrs</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        ts.status === 'Approved' ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'
                      }`}>
                        {ts.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </GenericModulePage>
  );
}

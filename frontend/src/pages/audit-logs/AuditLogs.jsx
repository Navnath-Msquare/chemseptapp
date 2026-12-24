import React, { useState, useEffect } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { History, Shield, Eye, RefreshCw } from 'lucide-react';
import api from '../../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { exportToCSV, exportToPDF } from '../../utils/csvExport';

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await api.get('/audit-logs');
      if (res.data?.success && res.data.data) {
        setLogs(res.data.data);
      }
    } catch (err) {
      console.warn('Audit logs fetch error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const handleExportCSV = () => {
    if (!logs.length) return toast.error('No audit logs to export');
    const data = logs.map(l => ({
      'Operator / User': l.userName,
      'Action': l.action,
      'Module': l.module,
      'Record ID': l.recordId,
      'Previous Value': l.previousValue,
      'New Value': l.newValue,
      'Timestamp': new Date(l.createdAt).toLocaleString(),
      'IP Address': l.ipAddress || '127.0.0.1',
    }));
    exportToCSV(data, 'ChemSepT_Audit_Trail_Logs.csv');
    toast.success('Audit trail logs exported to CSV!');
  };

  const handleExportPDF = () => {
    if (!logs.length) return toast.error('No audit logs to export');
    const data = logs.map(l => ({
      'Operator': l.userName,
      'Action': l.action,
      'Module': l.module,
      'Record ID': l.recordId,
      'Timestamp': new Date(l.createdAt).toLocaleString(),
      'IP': l.ipAddress || '127.0.0.1',
    }));
    exportToPDF(data, 'ChemSepT Official Security Audit Trail & Event Logs', 'ChemSepT_Audit_Logs.pdf');
    toast.success('Audit trail logs exported to PDF!');
  };

  return (
    <GenericModulePage
      title="System Audit Trail & Security Logs"
      category="Compliance & Governance"
      description="Immutable, read-only audit log of all system state changes, approvals, user logins, and operational modifications."
      onExportCSV={handleExportCSV}
      onExportPDF={handleExportPDF}
      onAddNew={fetchLogs}
      addNewLabel="🔄 Refresh Logs"
    >
      <Toaster position="top-right" />
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="py-3 px-4">Operator / User</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Module</th>
                <th className="py-3 px-4">Record ID</th>
                <th className="py-3 px-4">Previous Value</th>
                <th className="py-3 px-4">Updated Value</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-gray-400 text-xs">
                    {loading ? 'Streaming audit records from MongoDB...' : 'No system logs recorded.'}
                  </td>
                </tr>
              ) : (
                logs.map(l => (
                  <tr key={l._id} className="hover:bg-gray-50 transition">
                    <td className="py-3.5 px-4 font-medium text-gray-800">{l.userName}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded font-mono text-[11px] font-bold bg-blue-50 text-blue-700">
                        {l.action}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-600">{l.module}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-gray-500">{l.recordId}</td>
                    <td className="py-3.5 px-4 text-xs text-gray-400 font-mono max-w-[120px] truncate">{l.previousValue}</td>
                    <td className="py-3.5 px-4 text-xs text-green-700 font-semibold font-mono max-w-[140px] truncate">{l.newValue}</td>
                    <td className="py-3.5 px-4 text-xs text-gray-500">{new Date(l.createdAt).toLocaleString()}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-gray-400">{l.ipAddress || '192.168.1.1'}</td>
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

import React, { useState, useEffect } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { Bell, CheckCircle2, AlertTriangle, Info, Plus, X, Save } from 'lucide-react';
import api from '../../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { exportToCSV, exportToPDF } from '../../utils/csvExport';

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await api.get('/notifications');
      if (res.data?.success && res.data.data) {
        setNotifications(res.data.data);
      }
    } catch (err) {
      console.warn('Notifications fetch error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleExportCSV = () => {
    if (!notifications.length) return toast.error('No alerts to export');
    const data = notifications.map(n => ({
      'Title': n.title,
      'Message': n.message,
      'Type': n.type,
      'Timestamp': new Date(n.createdAt).toLocaleString(),
    }));
    exportToCSV(data, 'ChemSepT_Alerts_Notifications.csv');
    toast.success('Alerts exported to CSV!');
  };

  const handleExportPDF = () => {
    if (!notifications.length) return toast.error('No alerts to export');
    const data = notifications.map(n => ({
      'Title': n.title,
      'Message': n.message,
      'Type': n.type,
      'Time': new Date(n.createdAt).toLocaleString(),
    }));
    exportToPDF(data, 'ChemSepT Operational Broadcasts & Alerts', 'ChemSepT_Alerts.pdf');
    toast.success('Alerts exported to PDF!');
  };

  return (
    <GenericModulePage
      title="Alerts & System Broadcasts"
      category="Communication Hub"
      description="System alerts, compliance reminders, approval alerts, and organization announcements directly streamed from database."
      onExportCSV={handleExportCSV}
      onExportPDF={handleExportPDF}
      onAddNew={fetchNotifications}
      addNewLabel="🔄 Refresh Alerts"
    >
      <Toaster position="top-right" />
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm divide-y divide-gray-100 overflow-hidden">
        {notifications.length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-xs">
            {loading ? 'Checking for broadcasts in MongoDB...' : 'No notifications in system.'}
          </div>
        ) : (
          notifications.map(n => (
            <div key={n._id} className="p-4 sm:p-5 flex items-start space-x-4 hover:bg-gray-50 transition">
              <div className={`p-2 rounded-xl shrink-0 ${
                n.type === 'warning' ? 'bg-amber-50 text-amber-600' :
                n.type === 'success' ? 'bg-green-50 text-green-600' : 'bg-blue-50 text-[#0a192f]'
              }`}>
                {n.type === 'warning' ? <AlertTriangle size={20} /> :
                 n.type === 'success' ? <CheckCircle2 size={20} /> : <Info size={20} />}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-gray-800">{n.title}</h4>
                  <span className="text-xs text-gray-400">{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <p className="text-xs text-gray-600 mt-1">{n.message}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </GenericModulePage>
  );
}

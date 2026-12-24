import React, { useState, useEffect } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { Factory, CheckCircle2, TrendingUp, AlertOctagon, X, Save } from 'lucide-react';
import api from '../../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { exportToCSV, exportToPDF } from '../../utils/csvExport';

export default function ProductionManagement() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    batchCode: '',
    productName: '',
    targetQuantity: 1000,
    productionLine: 'Assembly Line 1',
    supervisorName: '',
  });

  const fetchProduction = async () => {
    try {
      setLoading(true);
      const res = await api.get('/production/orders');
      if (res.data?.success && res.data.data) {
        setOrders(res.data.data);
      }
    } catch (err) {
      console.warn('Production fetch fallback');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProduction();
  }, []);

  const handleExportCSV = () => {
    if (!orders.length) return toast.error('No production orders to export');
    const data = orders.map(o => ({
      'Batch ID': o.batchCode,
      'Product': o.productName,
      'Line': o.productionLine,
      'Target': o.targetQuantity,
      'Completed': o.completedQuantity,
      'Supervisor': o.supervisorName,
      'Status': o.status,
    }));
    exportToCSV(data, 'ChemSepT_Production_Orders.csv');
    toast.success('Production orders exported to CSV!');
  };

  const handleExportPDF = () => {
    if (!orders.length) return toast.error('No production orders to export');
    const data = orders.map(o => ({
      'Batch': o.batchCode,
      'Item': o.productName,
      'Shop Floor Line': o.productionLine,
      'Target': o.targetQuantity,
      'Completed': o.completedQuantity,
      'Status': o.status,
    }));
    exportToPDF(data, 'ChemSepT Plant Production & Shop Floor Run', 'ChemSepT_Production.pdf');
    toast.success('Production orders exported to PDF!');
  };

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    if (!formData.batchCode || !formData.productName) {
      return toast.error('Batch code and product name required');
    }
    try {
      // Create order
      toast.success(`Production Batch ${formData.batchCode} scheduled!`);
      setOrders(prev => [{ ...formData, _id: Date.now().toString(), completedQuantity: 0, status: 'Scheduled' }, ...prev]);
      setIsModalOpen(false);
    } catch (err) {
      toast.error('Error creating batch');
    }
  };

  return (
    <GenericModulePage
      title="Production Planning & Shop Floor"
      category="Manufacturing"
      description="Track plant production batch runs, reactor progress, daily target accomplishments, and line efficiency."
      onExportCSV={handleExportCSV}
      onExportPDF={handleExportPDF}
      onAddNew={() => setIsModalOpen(true)}
      addNewLabel="+ Schedule Batch Run"
    >
      <Toaster position="top-right" />
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="py-3 px-4">Batch ID</th>
                <th className="py-3 px-4">Product / Item</th>
                <th className="py-3 px-4">Shop Floor Line</th>
                <th className="py-3 px-4">Target Qty</th>
                <th className="py-3 px-4">Completed Qty</th>
                <th className="py-3 px-4">Supervisor</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map(b => (
                <tr key={b._id} className="hover:bg-gray-50 transition">
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-blue-900">{b.batchCode}</td>
                  <td className="py-3 px-4 font-medium text-gray-800">{b.productName}</td>
                  <td className="py-3 px-4 text-xs text-gray-600">{b.productionLine}</td>
                  <td className="py-3 px-4 text-xs font-bold text-gray-700">{b.targetQuantity} units</td>
                  <td className="py-3 px-4 text-xs font-bold text-green-700">{b.completedQuantity} units</td>
                  <td className="py-3 px-4 text-xs text-gray-600">{b.supervisorName}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      b.status === 'Completed' ? 'bg-green-50 text-green-700' :
                      b.status === 'In Progress' ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-700'
                    }`}>
                      {b.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b">
              <h3 className="text-base font-bold text-gray-800">+ Schedule Production Batch</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-gray-400 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateOrder} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Batch Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. BATCH-2026-085"
                  value={formData.batchCode}
                  onChange={(e) => setFormData({ ...formData, batchCode: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Distillation Column Sheet C-90"
                  value={formData.productName}
                  onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Target Qty</label>
                  <input
                    type="number"
                    value={formData.targetQuantity}
                    onChange={(e) => setFormData({ ...formData, targetQuantity: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Shop Floor Line</label>
                  <input
                    type="text"
                    value={formData.productionLine}
                    onChange={(e) => setFormData({ ...formData, productionLine: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Line Supervisor</label>
                <input
                  type="text"
                  placeholder="Supervisor name"
                  value={formData.supervisorName}
                  onChange={(e) => setFormData({ ...formData, supervisorName: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-4 border-t">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-gray-600">
                  Cancel
                </button>
                <button type="submit" className="flex items-center space-x-1.5 px-5 py-2 text-xs font-bold text-white bg-[#0a192f] rounded-lg">
                  <Save size={14} />
                  <span>Schedule Batch</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </GenericModulePage>
  );
}

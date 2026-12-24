import React, { useState, useEffect } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { ShoppingCart, Plus, X, Save } from 'lucide-react';
import api from '../../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { exportToCSV, exportToPDF } from '../../utils/csvExport';

export default function PurchaseManagement() {
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    poNumber: '',
    supplierName: '',
    orderedItems: '',
    totalAmount: 100000,
    paymentTerms: 'Net 30 Days',
  });

  const fetchPOs = async () => {
    try {
      setLoading(true);
      const res = await api.get('/purchase/orders');
      if (res.data?.success && res.data.data) {
        setPurchaseOrders(res.data.data);
      }
    } catch (err) {
      console.warn('Purchase orders fetch error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPOs();
  }, []);

  const handleExportCSV = () => {
    if (!purchaseOrders.length) return toast.error('No purchase orders to export');
    const data = purchaseOrders.map(po => ({
      'PO Number': po.poNumber,
      'Supplier': po.supplierName,
      'Items': po.orderedItems,
      'Date': new Date(po.orderDate).toLocaleDateString(),
      'Amount (₹)': po.totalAmount,
      'Payment Terms': po.paymentTerms,
      'Status': po.status,
    }));
    exportToCSV(data, 'ChemSepT_Purchase_Orders.csv');
    toast.success('Purchase orders exported to CSV!');
  };

  const handleExportPDF = () => {
    if (!purchaseOrders.length) return toast.error('No purchase orders to export');
    const data = purchaseOrders.map(po => ({
      'PO Number': po.poNumber,
      'Supplier': po.supplierName,
      'Ordered Items': po.orderedItems,
      'Amount (₹)': po.totalAmount,
      'Status': po.status,
    }));
    exportToPDF(data, 'ChemSepT Vendor Purchase Orders', 'ChemSepT_Purchase_Orders.pdf');
    toast.success('Purchase orders exported to PDF!');
  };

  const handleCreatePO = async (e) => {
    e.preventDefault();
    if (!formData.poNumber || !formData.supplierName) return toast.error('PO and supplier required');
    try {
      toast.success(`Purchase order ${formData.poNumber} created!`);
      setPurchaseOrders(prev => [{ ...formData, _id: Date.now().toString(), orderDate: new Date(), status: 'Pending Approval' }, ...prev]);
      setIsModalOpen(false);
    } catch (err) {
      toast.error('Error creating PO');
    }
  };

  return (
    <GenericModulePage
      title="Purchase Orders & Vendor Sourcing"
      category="Manufacturing & Procurement"
      description="Manage approved vendor lists, purchase requisitions, PO lifecycle, and supplier contracts."
      onExportCSV={handleExportCSV}
      onExportPDF={handleExportPDF}
      onAddNew={() => setIsModalOpen(true)}
      addNewLabel="+ Issue Purchase Order"
    >
      <Toaster position="top-right" />
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="py-3 px-4">PO Number</th>
                <th className="py-3 px-4">Vendor / Supplier</th>
                <th className="py-3 px-4">Ordered Items</th>
                <th className="py-3 px-4">PO Date</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Terms</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {purchaseOrders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-gray-400 text-xs">
                    {loading ? 'Loading POs from MongoDB...' : 'No purchase orders found.'}
                  </td>
                </tr>
              ) : (
                purchaseOrders.map(po => (
                  <tr key={po._id} className="hover:bg-gray-50 transition">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-blue-900">{po.poNumber}</td>
                    <td className="py-3.5 px-4 font-semibold text-gray-800">{po.supplierName}</td>
                    <td className="py-3.5 px-4 text-xs text-gray-600">{po.orderedItems}</td>
                    <td className="py-3.5 px-4 text-xs text-gray-500">{new Date(po.orderDate).toLocaleDateString()}</td>
                    <td className="py-3.5 px-4 text-xs font-bold text-gray-800">₹ {po.totalAmount?.toLocaleString()}</td>
                    <td className="py-3.5 px-4 text-xs text-gray-600">{po.paymentTerms}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                        {po.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b">
              <h3 className="text-base font-bold text-gray-800">+ Issue Purchase Order</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-gray-400 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreatePO} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">PO Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. PO-2026-445"
                  value={formData.poNumber}
                  onChange={(e) => setFormData({ ...formData, poNumber: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Vendor / Supplier *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Jindal Steel Ltd"
                  value={formData.supplierName}
                  onChange={(e) => setFormData({ ...formData, supplierName: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Ordered Items *</label>
                <textarea
                  rows="2"
                  required
                  placeholder="e.g. 5 Tonnes SS 316L Plates"
                  value={formData.orderedItems}
                  onChange={(e) => setFormData({ ...formData, orderedItems: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Total Amount (₹)</label>
                <input
                  type="number"
                  value={formData.totalAmount}
                  onChange={(e) => setFormData({ ...formData, totalAmount: Number(e.target.value) })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-4 border-t">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-gray-600">
                  Cancel
                </button>
                <button type="submit" className="flex items-center space-x-1.5 px-5 py-2 text-xs font-bold text-white bg-[#0a192f] rounded-lg">
                  <Save size={14} />
                  <span>Issue PO</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </GenericModulePage>
  );
}

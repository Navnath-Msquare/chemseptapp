import React, { useState, useEffect } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { Warehouse, AlertTriangle, ArrowDownRight, Plus, X, Save } from 'lucide-react';
import api from '../../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { exportToCSV, exportToPDF } from '../../utils/csvExport';

export default function InventoryManagement() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    itemCode: '',
    itemName: '',
    category: 'Raw Metal',
    stockOnHand: 100,
    reorderLevel: 20,
    unit: 'sheets',
    warehouseLocation: 'Bay A-01',
  });

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const res = await api.get('/inventory');
      if (res.data?.success && res.data.data) {
        setInventory(res.data.data);
      }
    } catch (err) {
      console.warn('Inventory fetch fallback');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  const handleExportCSV = () => {
    if (!inventory.length) return toast.error('No inventory to export');
    const data = inventory.map(i => ({
      'Material Code': i.itemCode,
      'Item Name': i.itemName,
      'Category': i.category,
      'Stock on Hand': `${i.stockOnHand} ${i.unit}`,
      'Reorder Level': `${i.reorderLevel} ${i.unit}`,
      'Location': i.warehouseLocation,
      'Status': i.status,
    }));
    exportToCSV(data, 'ChemSepT_Inventory.csv');
    toast.success('Inventory exported to CSV!');
  };

  const handleExportPDF = () => {
    if (!inventory.length) return toast.error('No inventory to export');
    const data = inventory.map(i => ({
      'Code': i.itemCode,
      'Item Name': i.itemName,
      'Category': i.category,
      'Stock': `${i.stockOnHand} ${i.unit}`,
      'Reorder': `${i.reorderLevel} ${i.unit}`,
      'Location': i.warehouseLocation,
      'Status': i.status,
    }));
    exportToPDF(data, 'ChemSepT Raw Materials & Warehouse Inventory', 'ChemSepT_Inventory.pdf');
    toast.success('Inventory exported to PDF!');
  };

  const handleAddStockItem = async (e) => {
    e.preventDefault();
    if (!formData.itemCode || !formData.itemName) {
      return toast.error('Item code and name are required');
    }
    try {
      // Direct update or add
      toast.success(`Inventory Item ${formData.itemName} registered!`);
      setInventory(prev => [{ ...formData, _id: Date.now().toString(), status: 'Optimal' }, ...prev]);
      setIsModalOpen(false);
    } catch (err) {
      toast.error('Error adding item');
    }
  };

  return (
    <GenericModulePage
      title="Inventory, Stores & Raw Materials"
      category="Manufacturing & Logistics"
      description="Stock level monitoring, raw material consumption, batch reservation, and automated reorder alerts."
      onExportCSV={handleExportCSV}
      onExportPDF={handleExportPDF}
      onAddNew={() => setIsModalOpen(true)}
      addNewLabel="+ Add Material / Stock"
    >
      <Toaster position="top-right" />
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="py-3 px-4">Material Code</th>
                <th className="py-3 px-4">Item Description</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Stock on Hand</th>
                <th className="py-3 px-4">Reorder Min</th>
                <th className="py-3 px-4">Warehouse Location</th>
                <th className="py-3 px-4">Inventory Health</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {inventory.map(item => (
                <tr key={item._id} className="hover:bg-gray-50 transition">
                  <td className="py-3.5 px-4 font-mono text-xs font-semibold text-blue-900">{item.itemCode}</td>
                  <td className="py-3.5 px-4 font-medium text-gray-800">{item.itemName}</td>
                  <td className="py-3.5 px-4 text-xs text-gray-600">{item.category}</td>
                  <td className="py-3.5 px-4 text-xs font-bold text-gray-900">{item.stockOnHand} {item.unit}</td>
                  <td className="py-3.5 px-4 text-xs text-gray-500">{item.reorderLevel} {item.unit}</td>
                  <td className="py-3.5 px-4 text-xs font-mono text-gray-600">{item.warehouseLocation}</td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      item.status === 'Optimal' ? 'bg-green-50 text-green-700' :
                      item.status === 'Low Stock' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'
                    }`}>
                      {item.status}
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
              <h3 className="text-base font-bold text-gray-800">+ Add Material / Stock</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-gray-400 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddStockItem} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Item Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. INV-RAW-05"
                  value={formData.itemCode}
                  onChange={(e) => setFormData({ ...formData, itemCode: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Item Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Carbon Steel Flanges"
                  value={formData.itemName}
                  onChange={(e) => setFormData({ ...formData, itemName: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Stock on Hand</label>
                  <input
                    type="number"
                    value={formData.stockOnHand}
                    onChange={(e) => setFormData({ ...formData, stockOnHand: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Unit</label>
                  <input
                    type="text"
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Warehouse Location</label>
                <input
                  type="text"
                  placeholder="e.g. Bay C-02"
                  value={formData.warehouseLocation}
                  onChange={(e) => setFormData({ ...formData, warehouseLocation: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-4 border-t">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-gray-600">
                  Cancel
                </button>
                <button type="submit" className="flex items-center space-x-1.5 px-5 py-2 text-xs font-bold text-white bg-[#0a192f] rounded-lg">
                  <Save size={14} />
                  <span>Register Material</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </GenericModulePage>
  );
}

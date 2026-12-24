import React, { useState, useEffect } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { Boxes, Plus, Eye, Edit2, X, Save } from 'lucide-react';
import api from '../../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { exportToCSV, exportToPDF } from '../../utils/csvExport';

export default function ProductManagement() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    productCode: '',
    name: '',
    category: 'Mass Transfer Hardware',
    specifications: '',
    unitPrice: 0,
    status: 'Active Catalogue',
  });

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await api.get('/products');
      if (res.data?.success && res.data.data) {
        setProducts(res.data.data);
      }
    } catch (err) {
      console.warn('Products fetch fallback');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleExportCSV = () => {
    if (!products.length) return toast.error('No products to export');
    const data = products.map(p => ({
      'Product Code': p.productCode,
      'Product Name': p.name,
      'Category': p.category,
      'Unit Price (INR)': p.unitPrice,
      'Status': p.status,
    }));
    exportToCSV(data, 'ChemSepT_Products.csv');
    toast.success('Products exported to CSV!');
  };

  const handleExportPDF = () => {
    if (!products.length) return toast.error('No products to export');
    const data = products.map(p => ({
      'Code': p.productCode,
      'Name': p.name,
      'Category': p.category,
      'Price (₹)': p.unitPrice,
      'Status': p.status,
    }));
    exportToPDF(data, 'ChemSepT Engineering Product Catalogue', 'ChemSepT_Products.pdf');
    toast.success('Products exported to PDF!');
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    if (!formData.productCode || !formData.name) {
      return toast.error('Code and Name are required');
    }
    try {
      const res = await api.post('/products', formData);
      if (res.data?.success) {
        toast.success(`Product ${formData.name} added to MongoDB!`);
        setIsModalOpen(false);
        setFormData({ productCode: '', name: '', category: 'Mass Transfer Hardware', specifications: '', unitPrice: 0, status: 'Active Catalogue' });
        fetchProducts();
      }
    } catch (err) {
      toast.error('Error creating product');
    }
  };

  return (
    <GenericModulePage
      title="Engineering Product Catalogue"
      category="Manufacturing & Engineering"
      description="Manage ChemSepT manufactured equipment, mass transfer columns, specifications, and SKU catalogs."
      onExportCSV={handleExportCSV}
      onExportPDF={handleExportPDF}
      onAddNew={() => setIsModalOpen(true)}
      addNewLabel="+ Add Product"
    >
      <Toaster position="top-right" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {products.map((p) => (
          <div key={p._id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded">
                  {p.productCode}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-50 text-green-700 font-semibold">
                  {p.status}
                </span>
              </div>
              <h3 className="font-bold text-gray-800 text-sm mb-1">{p.name}</h3>
              <p className="text-xs text-blue-600 font-medium mb-3">{p.category}</p>
              <div className="bg-gray-50 p-2.5 rounded-xl text-[11px] text-gray-600 mb-4 border border-gray-100">
                <strong>Specs:</strong> {p.specifications || 'Standard specifications'}
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-gray-400">Standard Price</p>
                <p className="text-xs font-bold text-gray-800">₹ {p.unitPrice?.toLocaleString()}</p>
              </div>
              <div className="flex space-x-1">
                <button className="p-1 hover:text-[#0a192f] text-gray-400 transition" title="View details">
                  <Eye size={16} />
                </button>
                <button className="p-1 hover:text-blue-600 text-gray-400 transition" title="Edit">
                  <Edit2 size={16} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b">
              <h3 className="text-base font-bold text-gray-800">+ Add Engineering Product</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-gray-400 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateProduct} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Product Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CSP-DIST-99"
                  value={formData.productCode}
                  onChange={(e) => setFormData({ ...formData, productCode: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Packing Sheets SS 316L"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                >
                  <option value="Mass Transfer Hardware">Mass Transfer Hardware</option>
                  <option value="Environmental & Pollution Control">Environmental & Pollution Control</option>
                  <option value="Mass Transfer Trays">Mass Transfer Trays</option>
                  <option value="Thermal Systems">Thermal Systems</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Price (₹)</label>
                <input
                  type="number"
                  placeholder="Price in INR"
                  value={formData.unitPrice}
                  onChange={(e) => setFormData({ ...formData, unitPrice: Number(e.target.value) })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Technical Specs</label>
                <textarea
                  rows="2"
                  placeholder="Surface area, materials, tolerance..."
                  value={formData.specifications}
                  onChange={(e) => setFormData({ ...formData, specifications: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-4 border-t">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-gray-600">
                  Cancel
                </button>
                <button type="submit" className="flex items-center space-x-1.5 px-5 py-2 text-xs font-bold text-white bg-[#0a192f] rounded-lg">
                  <Save size={14} />
                  <span>Save Product</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </GenericModulePage>
  );
}

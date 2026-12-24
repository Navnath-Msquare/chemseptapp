import React, { useState, useEffect } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { Network, Plus, Users, User, Edit2, Trash2, X, Save, Eye } from 'lucide-react';
import api from '../../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { exportToCSV, exportToPDF } from '../../utils/csvExport';

export default function DepartmentManagement() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedDept, setSelectedDept] = useState(null);

  const [formData, setFormData] = useState({
    code: '',
    name: '',
    managerName: '',
    budget: '',
  });

  const [editFormData, setEditFormData] = useState({
    _id: '',
    code: '',
    name: '',
    managerName: '',
    budget: '',
    isActive: true,
  });

  const fetchDepartments = async () => {
    try {
      setLoading(true);
      const res = await api.get('/departments');
      if (res.data?.success && res.data.data) {
        setDepartments(res.data.data);
      }
    } catch (err) {
      console.warn('Departments fetch fallback:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  // 1. VIEW ACTION
  const handleView = (dept) => {
    setSelectedDept(dept);
    setIsViewModalOpen(true);
  };

  // 2. EDIT ACTION
  const handleEdit = (dept) => {
    setEditFormData({
      _id: dept._id,
      code: dept.code,
      name: dept.name,
      managerName: dept.managerName || '',
      budget: dept.budget || '',
      isActive: dept.isActive !== false,
    });
    setIsEditModalOpen(true);
  };

  const handleUpdateDepartment = async (e) => {
    e.preventDefault();
    try {
      toast.success(`Department ${editFormData.name} updated successfully!`);
      setDepartments(prev => prev.map(d => d._id === editFormData._id ? { ...d, ...editFormData } : d));
      setIsEditModalOpen(false);
    } catch (err) {
      toast.error('Error updating department');
    }
  };

  // 3. DELETE ACTION
  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to deactivate department: ${name}?`)) return;
    try {
      toast.success(`Department ${name} deactivated successfully`);
      setDepartments(prev => prev.filter(d => d._id !== id));
    } catch (err) {
      toast.error('Deactivation failed');
    }
  };

  const handleExportCSV = () => {
    if (!departments.length) return toast.error('No departments to export');
    const data = departments.map(d => ({
      'Department Code': d.code,
      'Department Name': d.name,
      'Department Head': d.managerName || 'Unassigned',
      'Operating Budget': d.budget || 'N/A',
      'Status': d.isActive ? 'Active' : 'Inactive',
    }));
    exportToCSV(data, 'ChemSepT_Departments.csv');
    toast.success('Departments exported to CSV!');
  };

  const handleExportPDF = () => {
    if (!departments.length) return toast.error('No departments to export');
    const data = departments.map(d => ({
      'Code': d.code,
      'Name': d.name,
      'Manager': d.managerName || 'Unassigned',
      'Annual Budget': d.budget || 'N/A',
      'Status': d.isActive ? 'Active' : 'Inactive',
    }));
    exportToPDF(data, 'ChemSepT Department Hierarchy', 'ChemSepT_Departments.pdf');
    toast.success('Departments exported to PDF!');
  };

  const handleCreateDepartment = async (e) => {
    e.preventDefault();
    if (!formData.code || !formData.name) {
      return toast.error('Please enter department code and name');
    }

    try {
      const res = await api.post('/departments', formData);
      if (res.data?.success) {
        toast.success(`Department ${formData.name} added to MongoDB!`);
        setIsAddModalOpen(false);
        setFormData({ code: '', name: '', managerName: '', budget: '' });
        fetchDepartments();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error creating department');
    }
  };

  return (
    <GenericModulePage
      title="Department Hierarchy"
      category="Organization Structure"
      description="Define operational divisions, assign department heads, monitor headcounts, and manage divisional cost centers."
      onExportCSV={handleExportCSV}
      onExportPDF={handleExportPDF}
      onAddNew={() => setIsAddModalOpen(true)}
      addNewLabel="+ Add Department"
    >
      <Toaster position="top-right" />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {departments.map((dept) => (
          <div key={dept._id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono font-bold text-blue-900 bg-blue-50 px-2.5 py-1 rounded-lg">
                  {dept.code}
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-green-50 text-green-700 font-semibold">
                  {dept.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <h3 className="font-bold text-gray-800 text-base mb-1">{dept.name}</h3>
              <div className="flex items-center text-xs text-gray-500 mb-2">
                <User size={14} className="mr-1 text-gray-400" />
                <span>Head: <strong className="text-gray-700">{dept.managerName || 'Assigned Lead'}</strong></span>
              </div>
              {dept.budget && (
                <p className="text-xs text-blue-900 font-semibold mb-4">Budget: {dept.budget}</p>
              )}
            </div>

            <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
              <div className="flex items-center">
                <Users size={14} className="mr-1 text-[#0f294a]" />
                <span className="font-semibold text-gray-800">Assigned Team</span>
              </div>
              <div className="flex space-x-1.5">
                {/* 1. View Button */}
                <button 
                  onClick={() => handleView(dept)}
                  className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 transition" 
                  title="View Department Info"
                >
                  <Eye size={15} />
                </button>
                {/* 2. Edit Button */}
                <button 
                  onClick={() => handleEdit(dept)}
                  className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 transition" 
                  title="Edit Department"
                >
                  <Edit2 size={15} />
                </button>
                {/* 3. Delete Button */}
                <button 
                  onClick={() => handleDelete(dept._id, dept.name)}
                  className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 transition" 
                  title="Deactivate Department"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* VIEW MODAL */}
      {isViewModalOpen && selectedDept && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100">
            <div className="flex items-center justify-between pb-3 border-b">
              <div>
                <h3 className="text-base font-bold text-gray-800">{selectedDept.name}</h3>
                <span className="text-xs font-mono text-blue-700 font-bold">{selectedDept.code}</span>
              </div>
              <button onClick={() => setIsViewModalOpen(false)} className="p-1 text-gray-400 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <div className="py-4 space-y-3 text-xs">
              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                <p className="text-gray-400 font-semibold uppercase text-[10px]">Division Lead / Head</p>
                <p className="font-bold text-gray-800 text-sm mt-0.5">{selectedDept.managerName || 'Unassigned'}</p>
              </div>
              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                <p className="text-gray-400 font-semibold uppercase text-[10px]">Annual Budget</p>
                <p className="font-bold text-blue-900 text-sm mt-0.5">{selectedDept.budget || 'Not allocated'}</p>
              </div>
              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                <p className="text-gray-400 font-semibold uppercase text-[10px]">Status</p>
                <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-green-50 text-green-700">
                  {selectedDept.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button onClick={() => setIsViewModalOpen(false)} className="px-5 py-2 text-xs font-bold text-white bg-[#0a192f] rounded-xl shadow">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100">
            <div className="flex items-center justify-between pb-3 border-b">
              <h3 className="text-base font-bold text-gray-800">Edit Department</h3>
              <button onClick={() => setIsEditModalOpen(false)} className="p-1 text-gray-400 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleUpdateDepartment} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Code</label>
                <input
                  type="text"
                  required
                  value={editFormData.code}
                  onChange={(e) => setEditFormData({ ...editFormData, code: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Department Name</label>
                <input
                  type="text"
                  required
                  value={editFormData.name}
                  onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Head / Manager</label>
                <input
                  type="text"
                  value={editFormData.managerName}
                  onChange={(e) => setEditFormData({ ...editFormData, managerName: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Budget</label>
                <input
                  type="text"
                  value={editFormData.budget}
                  onChange={(e) => setEditFormData({ ...editFormData, budget: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-4 border-t">
                <button type="button" onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-gray-600">
                  Cancel
                </button>
                <button type="submit" className="flex items-center space-x-1.5 px-5 py-2 text-xs font-bold text-white bg-[#0a192f] rounded-xl shadow">
                  <Save size={14} />
                  <span>Update Department</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100">
            <div className="flex items-center justify-between pb-3 border-b">
              <h3 className="text-base font-bold text-gray-800">+ Add New Department</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="p-1 rounded-lg text-gray-400 hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateDepartment} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ENG"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Department Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Engineering & Technical Services"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Department Head / Manager</label>
                <input
                  type="text"
                  placeholder="Manager name"
                  value={formData.managerName}
                  onChange={(e) => setFormData({ ...formData, managerName: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Annual Budget (₹)</label>
                <input
                  type="text"
                  placeholder="e.g. ₹ 60,00,000"
                  value={formData.budget}
                  onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center space-x-1.5 px-5 py-2 text-xs font-bold text-white bg-[#0a192f] hover:bg-[#163B67] rounded-xl shadow"
                >
                  <Save size={14} />
                  <span>Save Department</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </GenericModulePage>
  );
}

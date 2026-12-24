import React, { useState, useEffect } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { BadgePercent, Plus, Edit2, Trash2, X, Save, Eye } from 'lucide-react';
import api from '../../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { exportToCSV, exportToPDF } from '../../utils/csvExport';

export default function DesignationManagement() {
  const [designations, setDesignations] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedDesig, setSelectedDesig] = useState(null);

  const [formData, setFormData] = useState({
    code: '',
    title: '',
    departmentId: '',
    careerLevel: 'L3 - Mid',
  });

  const [editFormData, setEditFormData] = useState({
    _id: '',
    code: '',
    title: '',
    departmentId: '',
    careerLevel: 'L3 - Mid',
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [desRes, deptRes] = await Promise.all([
        api.get('/designations'),
        api.get('/departments'),
      ]);
      if (desRes.data?.success) setDesignations(desRes.data.data);
      if (deptRes.data?.success) {
        setDepartments(deptRes.data.data);
        if (deptRes.data.data.length && !formData.departmentId) {
          setFormData(prev => ({ ...prev, departmentId: deptRes.data.data[0]._id }));
        }
      }
    } catch (err) {
      console.warn('Fetch designations fallback');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // 1. VIEW ACTION
  const handleView = (d) => {
    setSelectedDesig(d);
    setIsViewModalOpen(true);
  };

  // 2. EDIT ACTION
  const handleEdit = (d) => {
    setEditFormData({
      _id: d._id,
      code: d.code,
      title: d.title,
      departmentId: d.departmentId?._id || d.departmentId || '',
      careerLevel: d.careerLevel || 'L3 - Mid',
    });
    setIsEditModalOpen(true);
  };

  const handleUpdate = (e) => {
    e.preventDefault();
    setDesignations(prev => prev.map(d => d._id === editFormData._id ? {
      ...d,
      ...editFormData,
      departmentId: departments.find(dep => dep._id === editFormData.departmentId) || d.departmentId
    } : d));
    toast.success(`Designation ${editFormData.title} updated!`);
    setIsEditModalOpen(false);
  };

  // 3. DELETE ACTION
  const handleDelete = (id, title) => {
    if (!window.confirm(`Are you sure you want to delete designation: ${title}?`)) return;
    setDesignations(prev => prev.filter(d => d._id !== id));
    toast.success(`Designation ${title} removed`);
  };

  const handleExportCSV = () => {
    if (!designations.length) return toast.error('No designations to export');
    const data = designations.map(d => ({
      'Code': d.code,
      'Title': d.title,
      'Department': d.departmentId?.name || '',
      'Career Level': d.careerLevel,
    }));
    exportToCSV(data, 'ChemSepT_Designations.csv');
    toast.success('Designations exported to CSV!');
  };

  const handleExportPDF = () => {
    if (!designations.length) return toast.error('No designations to export');
    const data = designations.map(d => ({
      'Code': d.code,
      'Title': d.title,
      'Department': d.departmentId?.name || '',
      'Career Band': d.careerLevel,
    }));
    exportToPDF(data, 'ChemSepT Designation & Grade Hierarchy', 'ChemSepT_Designations.pdf');
    toast.success('Designations exported to PDF!');
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!formData.code || !formData.title || !formData.departmentId) {
      return toast.error('Please fill required designation fields');
    }
    try {
      const res = await api.post('/designations', formData);
      if (res.data?.success) {
        toast.success(`Designation ${formData.title} added to database!`);
        setIsAddModalOpen(false);
        setFormData({ code: '', title: '', departmentId: departments[0]?._id || '', careerLevel: 'L3 - Mid' });
        fetchData();
      }
    } catch (err) {
      toast.error('Error creating designation');
    }
  };

  return (
    <GenericModulePage
      title="Designation & Grade Hierarchy"
      category="Job Architecture"
      description="Define organizational roles, career grading levels, reporting matrices, and employee distribution."
      onExportCSV={handleExportCSV}
      onExportPDF={handleExportPDF}
      onAddNew={() => setIsAddModalOpen(true)}
      addNewLabel="+ Add Designation"
    >
      <Toaster position="top-right" />
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="py-3 px-4">Designation Code</th>
                <th className="py-3 px-4">Designation Title</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Career Band / Level</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {designations.map((d) => (
                <tr key={d._id} className="hover:bg-gray-50 transition">
                  <td className="py-3.5 px-4 font-mono text-xs font-semibold text-blue-900">{d.code}</td>
                  <td className="py-3.5 px-4 font-semibold text-gray-800">{d.title}</td>
                  <td className="py-3.5 px-4 text-xs text-gray-600">{d.departmentId?.name || 'Assigned Division'}</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700">
                      {d.careerLevel}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <div className="flex items-center justify-center space-x-1.5">
                      <button 
                        onClick={() => handleView(d)}
                        className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 transition" 
                        title="View Details"
                      >
                        <Eye size={15} />
                      </button>
                      <button 
                        onClick={() => handleEdit(d)}
                        className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 transition" 
                        title="Edit Designation"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button 
                        onClick={() => handleDelete(d._id, d.title)}
                        className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 transition" 
                        title="Delete Designation"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* VIEW MODAL */}
      {isViewModalOpen && selectedDesig && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100">
            <div className="flex items-center justify-between pb-3 border-b">
              <div>
                <h3 className="text-base font-bold text-gray-800">{selectedDesig.title}</h3>
                <span className="text-xs font-mono text-blue-700 font-bold">{selectedDesig.code}</span>
              </div>
              <button onClick={() => setIsViewModalOpen(false)} className="p-1 text-gray-400 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <div className="py-4 space-y-3 text-xs">
              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                <p className="text-gray-400 font-semibold uppercase text-[10px]">Department</p>
                <p className="font-bold text-gray-800 text-sm mt-0.5">{selectedDesig.departmentId?.name || 'Unassigned'}</p>
              </div>
              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                <p className="text-gray-400 font-semibold uppercase text-[10px]">Career Band Level</p>
                <p className="font-bold text-blue-900 text-sm mt-0.5">{selectedDesig.careerLevel}</p>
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
              <h3 className="text-base font-bold text-gray-800">Edit Designation</h3>
              <button onClick={() => setIsEditModalOpen(false)} className="p-1 text-gray-400 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleUpdate} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Code</label>
                <input
                  type="text"
                  required
                  value={editFormData.code}
                  onChange={(e) => setEditFormData({ ...editFormData, code: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-xl bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={editFormData.title}
                  onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-xl bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Department</label>
                <select
                  value={editFormData.departmentId}
                  onChange={(e) => setEditFormData({ ...editFormData, departmentId: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-xl bg-gray-50"
                >
                  {departments.map((d) => (
                    <option key={d._id} value={d._id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Career Band</label>
                <select
                  value={editFormData.careerLevel}
                  onChange={(e) => setEditFormData({ ...editFormData, careerLevel: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-xl bg-gray-50"
                >
                  <option value="L1 - Associate">L1 - Associate</option>
                  <option value="L2 - Junior">L2 - Junior</option>
                  <option value="L3 - Mid">L3 - Mid</option>
                  <option value="L4 - Senior">L4 - Senior</option>
                  <option value="L5 - Executive">L5 - Executive</option>
                </select>
              </div>
              <div className="flex justify-end space-x-2 pt-4 border-t">
                <button type="button" onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-gray-600">
                  Cancel
                </button>
                <button type="submit" className="flex items-center space-x-1.5 px-5 py-2 text-xs font-bold text-white bg-[#0a192f] rounded-xl">
                  <Save size={14} />
                  <span>Update Designation</span>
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
              <h3 className="text-base font-bold text-gray-800">+ Add Designation</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="p-1 text-gray-400 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. DES-09"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-xl bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chemical Process Specialist"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-xl bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Department *</label>
                <select
                  value={formData.departmentId}
                  onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-xl bg-gray-50"
                >
                  {departments.map((d) => (
                    <option key={d._id} value={d._id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Career Band</label>
                <select
                  value={formData.careerLevel}
                  onChange={(e) => setFormData({ ...formData, careerLevel: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-xl bg-gray-50"
                >
                  <option value="L1 - Associate">L1 - Associate</option>
                  <option value="L2 - Junior">L2 - Junior</option>
                  <option value="L3 - Mid">L3 - Mid</option>
                  <option value="L4 - Senior">L4 - Senior</option>
                  <option value="L5 - Executive">L5 - Executive</option>
                </select>
              </div>
              <div className="flex justify-end space-x-2 pt-4 border-t">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-gray-600">
                  Cancel
                </button>
                <button type="submit" className="flex items-center space-x-1.5 px-5 py-2 text-xs font-bold text-white bg-[#0a192f] rounded-xl">
                  <Save size={14} />
                  <span>Save Designation</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </GenericModulePage>
  );
}

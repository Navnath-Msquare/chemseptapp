import React, { useState, useEffect } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { 
  FileText, Download, Upload, Plus, X, Save, 
  Trash2, Eye, ShieldCheck, CheckCircle2, Lock 
} from 'lucide-react';
import api from '../../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { exportToCSV, exportToPDF } from '../../utils/csvExport';
import { useAuth } from '../../context/AuthContext';

export default function DocumentManagement() {
  const { user, isOwner, isManager, isHrAdmin, isEmployee } = useAuth();
  const canUpload = isOwner || isManager || isHrAdmin;

  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [docCode, setDocCode] = useState('');
  const [category, setCategory] = useState('Company Policy');
  const [accessLevel, setAccessLevel] = useState('ALL_EMPLOYEES');
  const [file, setFile] = useState(null);

  const fetchDocs = async () => {
    try {
      setLoading(true);
      const res = await api.get('/documents');
      if (res.data?.success && res.data.data) {
        setDocs(res.data.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to fetch document repository');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!title.trim() || !file) {
      toast.error('Title and document file are required.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('docCode', docCode || `DOC-${Date.now().toString().slice(-4)}`);
      formData.append('category', category);
      formData.append('accessLevel', accessLevel);
      formData.append('document', file);

      const res = await api.post('/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success(res.data?.message || 'Document uploaded successfully!');
      setUploadModalOpen(false);
      setTitle('');
      setDocCode('');
      setFile(null);
      fetchDocs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload document');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownload = (doc) => {
    const downloadUrl = `${api.defaults.baseURL}/documents/${doc._id}/download`;
    // Open stream download
    window.open(downloadUrl, '_blank');
    toast.success(`Starting download: ${doc.title}`);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this document from the vault?')) return;
    try {
      const res = await api.delete(`/documents/${id}`);
      toast.success(res.data?.message || 'Document removed from repository');
      fetchDocs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete document');
    }
  };

  const handleExportCSV = () => {
    if (!docs.length) return toast.error('No documents to export');
    const data = docs.map(d => ({
      'Doc Code': d.docCode,
      'Title': d.title,
      'Category': d.category,
      'Size': d.fileSize,
      'Access': d.accessLevel,
    }));
    exportToCSV(data, 'ChemSepT_Document_Vault.csv');
    toast.success('Document index exported to CSV!');
  };

  const handleExportPDF = () => {
    if (!docs.length) return toast.error('No documents to export');
    const data = docs.map(d => ({
      'Code': d.docCode,
      'Title': d.title,
      'Category': d.category,
      'Access Level': d.accessLevel,
    }));
    exportToPDF(data, 'ChemSepT Corporate Document Repository Index', 'ChemSepT_Docs.pdf');
    toast.success('Document index exported to PDF!');
  };

  return (
    <GenericModulePage
      title="Corporate Document Repository"
      category="Records & Compliance"
      description="Secure multi-role vault for plant specifications, blueprints, MSDS, HR policies, ISO manuals, and employee contracts."
      onExportCSV={handleExportCSV}
      onExportPDF={handleExportPDF}
      onAddNew={canUpload ? () => setUploadModalOpen(true) : null}
      addNewLabel="+ Upload Document"
    >
      <Toaster position="top-right" />

      {/* Role Access Tag */}
      <div className="mb-4 flex items-center justify-between bg-slate-50 border border-slate-200/80 px-4 py-2.5 rounded-xl text-xs">
        <div className="flex items-center space-x-2 text-slate-700">
          <ShieldCheck size={16} className="text-blue-600" />
          <span>
            Vault Access Level: <strong>{isOwner ? 'Owner (Unrestricted)' : isManager ? 'Operations Manager' : isHrAdmin ? 'HR Administrator (Policies & Shared Docs)' : 'Staff Member (Shared Records)'}</strong>
          </span>
        </div>
        <span className="text-[11px] text-slate-500 font-medium">
          {docs.length} Documents Accessible
        </span>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="py-3 px-4">Doc Code</th>
                <th className="py-3 px-4">Document Title</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">File Size</th>
                <th className="py-3 px-4">Access Visibility</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {docs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-gray-400 text-xs">
                    {loading ? 'Checking document repository in MongoDB...' : 'No files in repository.'}
                  </td>
                </tr>
              ) : (
                docs.map((d) => (
                  <tr key={d._id} className="hover:bg-gray-50 transition">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-blue-900">{d.docCode}</td>
                    <td className="py-3.5 px-4 font-semibold text-gray-800 flex items-center">
                      <FileText size={16} className="mr-2 text-blue-600 shrink-0" />
                      <span>{d.title}</span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-600">{d.category}</td>
                    <td className="py-3.5 px-4 text-xs text-gray-500">{d.fileSize || 'Standard'}</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        d.accessLevel === 'ALL_EMPLOYEES'
                          ? 'bg-green-50 text-green-700'
                          : d.accessLevel === 'HR_ONLY'
                          ? 'bg-purple-50 text-purple-700'
                          : 'bg-blue-50 text-blue-700'
                      }`}>
                        {d.accessLevel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => handleDownload(d)}
                        className="p-1.5 hover:text-blue-600 text-gray-500 hover:bg-blue-50 rounded-lg transition"
                        title="Download Document"
                      >
                        <Download size={15} />
                      </button>
                      {(isOwner || isManager || (isHrAdmin && d.uploadedBy === user?.id)) && (
                        <button
                          onClick={() => handleDelete(d._id)}
                          className="p-1.5 hover:text-rose-600 text-gray-400 hover:bg-rose-50 rounded-lg transition"
                          title="Delete Document"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Upload Document Modal */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 relative">
            <button
              onClick={() => setUploadModalOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X size={20} />
            </button>

            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2.5 bg-blue-100 text-blue-700 rounded-xl">
                <Upload size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">Upload to Document Vault</h3>
                <p className="text-xs text-gray-500">Supported formats: PDF, PNG, JPG, JPEG (Max 10MB)</p>
              </div>
            </div>

            <form onSubmit={handleUpload} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 uppercase mb-1">Document Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Chemical Safety Policy 2026"
                  required
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 uppercase mb-1">Doc Code</label>
                  <input
                    type="text"
                    value={docCode}
                    onChange={(e) => setDocCode(e.target.value)}
                    placeholder="e.g. DOC-HR-04"
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 uppercase mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="Company Policy">Company Policy</option>
                    <option value="Standard Operating Procedure">SOP / Manual</option>
                    <option value="Safety & MSDS">Safety & MSDS</option>
                    <option value="Quality & ISO">Quality & ISO</option>
                    <option value="Legal & Compliance">Legal & Compliance</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 uppercase mb-1">Audience / Visibility</label>
                <select
                  value={accessLevel}
                  onChange={(e) => setAccessLevel(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="ALL_EMPLOYEES">All Employees (Public Notice / Policy)</option>
                  <option value="MANAGEMENT_ONLY">Management & Executive Only</option>
                  <option value="HR_ONLY">HR & Admin Only</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-gray-700 uppercase mb-1">Select File</label>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  required
                  onChange={(e) => setFile(e.target.files[0])}
                  className="w-full text-xs text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#0a192f] hover:bg-[#112a45] text-white text-xs font-bold rounded-lg shadow disabled:opacity-50"
                >
                  {submitting ? 'Uploading...' : 'Save & Secure Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </GenericModulePage>
  );
}

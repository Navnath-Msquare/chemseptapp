import React, { useState, useEffect } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { ShieldCheck, Plus, X, Save } from 'lucide-react';
import api from '../../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { exportToCSV, exportToPDF } from '../../utils/csvExport';

export default function QualityManagement() {
  const [inspections, setInspections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    inspectionCode: '',
    batchReference: '',
    productName: '',
    inspectorName: '',
    parametersChecked: '',
    certificateNumber: 'ISO-9001-COA-PENDING',
    result: 'Passed',
  });

  const fetchInspections = async () => {
    try {
      setLoading(true);
      const res = await api.get('/quality/inspections');
      if (res.data?.success && res.data.data) {
        setInspections(res.data.data);
      }
    } catch (err) {
      console.warn('Inspections fetch error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInspections();
  }, []);

  const handleExportCSV = () => {
    if (!inspections.length) return toast.error('No quality records to export');
    const data = inspections.map(q => ({
      'Inspection Code': q.inspectionCode,
      'Batch': q.batchReference,
      'Product': q.productName,
      'Inspector': q.inspectorName,
      'Parameters Checked': q.parametersChecked,
      'COA': q.certificateNumber,
      'Result': q.result,
    }));
    exportToCSV(data, 'ChemSepT_Quality_Inspections.csv');
    toast.success('Quality logs exported to CSV!');
  };

  const handleExportPDF = () => {
    if (!inspections.length) return toast.error('No quality records to export');
    const data = inspections.map(q => ({
      'Code': q.inspectionCode,
      'Batch': q.batchReference,
      'Product': q.productName,
      'Inspector': q.inspectorName,
      'COA': q.certificateNumber,
      'Result': q.result,
    }));
    exportToPDF(data, 'ChemSepT Quality Assurance & Batch COA', 'ChemSepT_QA_Logs.pdf');
    toast.success('Quality logs exported to PDF!');
  };

  const handleCreateInspection = async (e) => {
    e.preventDefault();
    if (!formData.inspectionCode || !formData.batchReference) return toast.error('Inspection code and batch required');
    try {
      toast.success(`Quality record ${formData.inspectionCode} saved!`);
      setInspections(prev => [{ ...formData, _id: Date.now().toString() }, ...prev]);
      setIsModalOpen(false);
    } catch (err) {
      toast.error('Error saving QA record');
    }
  };

  return (
    <GenericModulePage
      title="Quality Assurance & Batch Inspection"
      category="Manufacturing & Compliance"
      description="Record laboratory QA tests, weld non-destructive testing (NDT), dimensional checks, and Certificates of Analysis (COA)."
      onExportCSV={handleExportCSV}
      onExportPDF={handleExportPDF}
      onAddNew={() => setIsModalOpen(true)}
      addNewLabel="+ Log QA Inspection"
    >
      <Toaster position="top-right" />
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="py-3 px-4">Inspection ID</th>
                <th className="py-3 px-4">Batch Reference</th>
                <th className="py-3 px-4">Product Name</th>
                <th className="py-3 px-4">Lead QA Chemist</th>
                <th className="py-3 px-4">Test Parameters</th>
                <th className="py-3 px-4">COA Certificate</th>
                <th className="py-3 px-4">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {inspections.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-gray-400 text-xs">
                    {loading ? 'Loading QA logs from MongoDB...' : 'No inspections recorded.'}
                  </td>
                </tr>
              ) : (
                inspections.map(q => (
                  <tr key={q._id} className="hover:bg-gray-50 transition">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-blue-900">{q.inspectionCode}</td>
                    <td className="py-3.5 px-4 text-xs font-medium text-gray-700">{q.batchReference}</td>
                    <td className="py-3.5 px-4 font-semibold text-gray-800">{q.productName}</td>
                    <td className="py-3.5 px-4 text-xs text-gray-600">{q.inspectorName}</td>
                    <td className="py-3.5 px-4 text-xs text-gray-600 max-w-xs">{q.parametersChecked}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-blue-600 font-semibold">{q.certificateNumber}</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        q.result === 'Passed' ? 'bg-green-50 text-green-700' : 'bg-rose-50 text-rose-700'
                      }`}>
                        {q.result}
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
              <h3 className="text-base font-bold text-gray-800">+ Record QA Inspection</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-gray-400 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateInspection} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Inspection Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. QA-2026-95"
                  value={formData.inspectionCode}
                  onChange={(e) => setFormData({ ...formData, inspectionCode: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Batch Reference *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. BATCH-2026-081"
                  value={formData.batchReference}
                  onChange={(e) => setFormData({ ...formData, batchReference: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Extraction Solvent Grade B"
                  value={formData.productName}
                  onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Lead Chemist</label>
                <input
                  type="text"
                  placeholder="Chemist name"
                  value={formData.inspectorName}
                  onChange={(e) => setFormData({ ...formData, inspectorName: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Result</label>
                <select
                  value={formData.result}
                  onChange={(e) => setFormData({ ...formData, result: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50 font-semibold"
                >
                  <option value="Passed">Passed</option>
                  <option value="Re-work Needed">Re-work Needed</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
              <div className="flex justify-end space-x-2 pt-4 border-t">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-gray-600">
                  Cancel
                </button>
                <button type="submit" className="flex items-center space-x-1.5 px-5 py-2 text-xs font-bold text-white bg-[#0a192f] rounded-lg">
                  <Save size={14} />
                  <span>Save QA Record</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </GenericModulePage>
  );
}

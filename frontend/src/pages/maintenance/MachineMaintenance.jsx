import React, { useState, useEffect } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { Wrench, Plus, X, Save } from 'lucide-react';
import api from '../../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { exportToCSV, exportToPDF } from '../../utils/csvExport';

export default function MachineMaintenance() {
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    machineTag: '',
    name: '',
    location: '',
    assignedTechnician: '',
    status: 'Operational',
  });

  const fetchMachines = async () => {
    try {
      setLoading(true);
      const res = await api.get('/maintenance/machines');
      if (res.data?.success && res.data.data) {
        setMachines(res.data.data);
      }
    } catch (err) {
      console.warn('Machines fetch error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMachines();
  }, []);

  const handleExportCSV = () => {
    if (!machines.length) return toast.error('No machines to export');
    const data = machines.map(m => ({
      'Machine Tag': m.machineTag,
      'Equipment Name': m.name,
      'Plant Bay': m.location,
      'Assigned Engineer': m.assignedTechnician,
      'Condition': m.status,
    }));
    exportToCSV(data, 'ChemSepT_Plant_Machinery.csv');
    toast.success('Machine logs exported to CSV!');
  };

  const handleExportPDF = () => {
    if (!machines.length) return toast.error('No machines to export');
    const data = machines.map(m => ({
      'Tag': m.machineTag,
      'Equipment': m.name,
      'Location': m.location,
      'Technician': m.assignedTechnician,
      'Status': m.status,
    }));
    exportToPDF(data, 'ChemSepT Plant Machinery & Maintenance Master Log', 'ChemSepT_Machinery.pdf');
    toast.success('Machine logs exported to PDF!');
  };

  const handleAddMachine = async (e) => {
    e.preventDefault();
    if (!formData.machineTag || !formData.name) return toast.error('Tag and name required');
    try {
      toast.success(`Machine ${formData.name} added to plant registry!`);
      setMachines(prev => [{ ...formData, _id: Date.now().toString(), lastServiceDate: new Date(), nextServiceDate: new Date() }, ...prev]);
      setIsModalOpen(false);
    } catch (err) {
      toast.error('Error adding machine');
    }
  };

  return (
    <GenericModulePage
      title="Plant Machinery & Preventive Maintenance"
      category="Manufacturing & Plant Engineering"
      description="Schedule preventive servicing, log breakdown interventions, track calibration dates, and ensure equipment uptime."
      onExportCSV={handleExportCSV}
      onExportPDF={handleExportPDF}
      onAddNew={() => setIsModalOpen(true)}
      addNewLabel="+ Add Machine / Asset"
    >
      <Toaster position="top-right" />
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="py-3 px-4">Machine Tag</th>
                <th className="py-3 px-4">Equipment Name</th>
                <th className="py-3 px-4">Plant Bay</th>
                <th className="py-3 px-4">Last Serviced</th>
                <th className="py-3 px-4">Assigned Engineer</th>
                <th className="py-3 px-4">Condition</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {machines.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-gray-400 text-xs">
                    {loading ? 'Loading machinery from MongoDB...' : 'No plant assets registered.'}
                  </td>
                </tr>
              ) : (
                machines.map(m => (
                  <tr key={m._id} className="hover:bg-gray-50 transition">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-blue-900">{m.machineTag}</td>
                    <td className="py-3.5 px-4 font-semibold text-gray-800">{m.name}</td>
                    <td className="py-3.5 px-4 text-xs text-gray-600">{m.location}</td>
                    <td className="py-3.5 px-4 text-xs text-gray-500">
                      {m.lastServiceDate ? new Date(m.lastServiceDate).toLocaleDateString() : 'Recent'}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-600">{m.assignedTechnician}</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        m.status === 'Operational' ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'
                      }`}>
                        {m.status}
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
              <h3 className="text-base font-bold text-gray-800">+ Add Machinery Asset</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-gray-400 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddMachine} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Tag / Serial *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MCH-03"
                  value={formData.machineTag}
                  onChange={(e) => setFormData({ ...formData, machineTag: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Machine Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. High Pressure Reactor R-04"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Plant Location / Bay</label>
                <input
                  type="text"
                  placeholder="e.g. Fabrication Bay 2"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Assigned Engineer</label>
                <input
                  type="text"
                  placeholder="Technician name"
                  value={formData.assignedTechnician}
                  onChange={(e) => setFormData({ ...formData, assignedTechnician: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-lg bg-gray-50"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-4 border-t">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-gray-600">
                  Cancel
                </button>
                <button type="submit" className="flex items-center space-x-1.5 px-5 py-2 text-xs font-bold text-white bg-[#0a192f] rounded-lg">
                  <Save size={14} />
                  <span>Register Asset</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </GenericModulePage>
  );
}

import React, { useState, useEffect } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { Users, Shield, ShieldAlert, CheckCircle2, XCircle, Plus, Edit2, Lock, UserCheck } from 'lucide-react';
import api from '../../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { exportToCSV, exportToPDF } from '../../utils/csvExport';
import { useAuth } from '../../context/AuthContext';

export default function UserManagement() {
  const { user: currentUser, isOwner } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleSlug, setRoleSlug] = useState('EMPLOYEE');

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/users');
      if (res.data?.success) {
        setUsers(res.data.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to fetch user accounts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleStatus = async (user) => {
    if (user.isOwner) {
      toast.error('The Company Owner account status cannot be deactivated.');
      return;
    }

    try {
      const res = await api.patch(`/users/${user._id}/status`, {
        isActive: !user.isActive,
      });
      toast.success(res.data?.message || 'User status updated');
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to toggle user status');
    }
  };

  const handleAssignRole = async (user, newRoleSlug) => {
    if (user.isOwner && newRoleSlug !== 'OWNER') {
      toast.error('Owner account role cannot be changed.');
      return;
    }

    try {
      const res = await api.post(`/users/${user._id}/assign-role`, {
        roleSlug: newRoleSlug,
      });
      toast.success(res.data?.message || 'Role updated successfully');
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign role');
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/users', {
        name,
        email,
        password,
        roleSlug,
      });
      toast.success(res.data?.message || 'User created successfully');
      setModalOpen(false);
      setName('');
      setEmail('');
      setPassword('');
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create user');
    }
  };

  const handleExportCSV = () => {
    if (!users.length) return toast.error('No users to export');
    const data = users.map(u => ({
      'Name': u.name,
      'Email': u.email,
      'Role': u.roleSlug || u.role?.slug,
      'Status': u.isActive ? 'Active' : 'Inactive',
      'Owner': u.isOwner ? 'Yes' : 'No',
    }));
    exportToCSV(data, 'ChemSepT_Users.csv');
  };

  const handleExportPDF = () => {
    if (!users.length) return toast.error('No users to export');
    const data = users.map(u => ({
      'Name': u.name,
      'Email': u.email,
      'Role': u.roleSlug || u.role?.slug,
      'Status': u.isActive ? 'Active' : 'Inactive',
    }));
    exportToPDF(data, 'ChemSepT Authorized User Directory', 'ChemSepT_Users.pdf');
  };

  return (
    <GenericModulePage
      title="User Accounts & Access Management"
      category="Security & Roles"
      description="Supervise employee portal accounts, assign RBAC role permissions, and control login authorization."
      onExportCSV={handleExportCSV}
      onExportPDF={handleExportPDF}
      onAddNew={() => setModalOpen(true)}
      addNewLabel="+ Add New User"
    >
      <Toaster position="top-right" />

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Role Assignment</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-gray-50 transition">
                  <td className="py-3.5 px-4 font-semibold text-gray-900 flex items-center space-x-2">
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center text-xs font-bold">
                      {u.name?.charAt(0) || 'U'}
                    </div>
                    <div>
                      <div>{u.name}</div>
                      {u.isOwner && (
                        <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                          Company Owner
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono text-gray-600">{u.email}</td>
                  <td className="py-3.5 px-4">
                    {u.isOwner ? (
                      <span className="px-2.5 py-1 rounded text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                        OWNER (Fixed)
                      </span>
                    ) : (
                      <select
                        value={u.roleSlug || u.role?.slug || 'EMPLOYEE'}
                        onChange={(e) => handleAssignRole(u, e.target.value)}
                        disabled={!isOwner}
                        className="text-xs font-semibold px-2 py-1 rounded bg-slate-100 border border-slate-200 text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-60"
                      >
                        <option value="OWNER">OWNER</option>
                        <option value="MANAGER">MANAGER</option>
                        <option value="HR_ADMIN">HR_ADMIN</option>
                        <option value="EMPLOYEE">EMPLOYEE</option>
                      </select>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                      u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}>
                      {u.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {!u.isOwner && (
                      <button
                        onClick={() => handleToggleStatus(u)}
                        className={`text-xs font-semibold px-2.5 py-1 rounded transition ${
                          u.isActive
                            ? 'text-rose-600 hover:bg-rose-50'
                            : 'text-emerald-600 hover:bg-emerald-50'
                        }`}
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add User Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <h3 className="text-base font-bold text-gray-900 mb-1">Create Authorized Portal Account</h3>
            <p className="text-xs text-gray-500 mb-4">Add a new user and assign their RBAC access level.</p>

            <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 uppercase mb-1">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Employee Full Name"
                  required
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 uppercase mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@chemsept.in"
                  required
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 uppercase mb-1">Temporary Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 uppercase mb-1">Initial Role</label>
                <select
                  value={roleSlug}
                  onChange={(e) => setRoleSlug(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="EMPLOYEE">EMPLOYEE (Default)</option>
                  <option value="HR_ADMIN">HR_ADMIN (HR Modules & Documents Only)</option>
                  <option value="MANAGER">MANAGER (Operations & Plant Management)</option>
                  <option value="OWNER">OWNER (Executive & Unrestricted Access)</option>
                </select>
              </div>

              <div className="flex justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0a192f] hover:bg-[#112a45] text-white text-xs font-bold rounded-lg shadow"
                >
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </GenericModulePage>
  );
}


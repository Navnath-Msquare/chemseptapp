import React, { useState } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { Shield, Check, X, Lock } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';

const initialRoles = [
  { id: 'ROLE_SUPER_ADMIN', name: 'Super Admin', description: 'Full system authorization with unrestricted access across all modules' },
  { id: 'ROLE_ADMIN', name: 'Admin', description: 'Enterprise administrative and operational control' },
  { id: 'ROLE_HR', name: 'HR Manager', description: 'Workforce records, attendance, payroll logs, and leave sanctioning' },
  { id: 'ROLE_DEPT_MGR', name: 'Department Manager', description: 'Department approvals, shift reviews, task sheet approvals' },
  { id: 'ROLE_SUPERVISOR', name: 'Supervisor', description: 'Shop floor, production line, maintenance logs, and raw material monitoring' },
  { id: 'ROLE_EMPLOYEE', name: 'Employee', description: 'Self-service dashboard, task sheet submission, leave apply' },
];

const modules = [
  'Company Profile',
  'Employee Management',
  'Department & Designation',
  'Biometric Attendance',
  'Leave Management',
  'Daily Task Sheets',
  'Production & Shop Floor',
  'Inventory & Warehousing',
  'Quality & Inspections',
  'Audit Logs & Reports',
];

export default function RolePermissionManagement() {
  const [selectedRole, setSelectedRole] = useState(initialRoles[0]);
  const [permissions, setPermissions] = useState({
    'Company Profile': { view: true, add: true, edit: true, delete: true, approve: true, export: true },
    'Employee Management': { view: true, add: true, edit: true, delete: true, approve: true, export: true },
    'Department & Designation': { view: true, add: true, edit: true, delete: true, approve: true, export: true },
    'Biometric Attendance': { view: true, add: true, edit: true, delete: true, approve: true, export: true },
    'Leave Management': { view: true, add: true, edit: true, delete: true, approve: true, export: true },
    'Daily Task Sheets': { view: true, add: true, edit: true, delete: true, approve: true, export: true },
    'Production & Shop Floor': { view: true, add: true, edit: true, delete: true, approve: true, export: true },
    'Inventory & Warehousing': { view: true, add: true, edit: true, delete: true, approve: true, export: true },
    'Quality & Inspections': { view: true, add: true, edit: true, delete: true, approve: true, export: true },
    'Audit Logs & Reports': { view: true, add: true, edit: true, delete: true, approve: true, export: true },
  });

  const togglePerm = (mod, action) => {
    setPermissions(prev => ({
      ...prev,
      [mod]: {
        ...prev[mod],
        [action]: !prev[mod]?.[action]
      }
    }));
  };

  const handleSaveMatrix = () => {
    toast.success(`Access permissions updated for role: ${selectedRole.name}`);
  };

  return (
    <GenericModulePage
      title="Role & Granular Permission Matrix"
      category="Security & Access Control"
      description="Configure Role-Based Access Control (RBAC) privileges across modules without hardcoded barriers."
    >
      <Toaster position="top-right" />
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Roles List */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Roles</h3>
          <div className="space-y-1">
            {initialRoles.map((role) => (
              <button
                key={role.id}
                onClick={() => setSelectedRole(role)}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm transition ${
                  selectedRole.id === role.id
                    ? 'bg-[#163B67] text-white font-semibold shadow'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <div className="font-medium">{role.name}</div>
                <div className={`text-[11px] truncate ${selectedRole.id === role.id ? 'text-blue-200' : 'text-gray-400'}`}>
                  {role.id}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Permissions Grid */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-gray-100 shadow-sm p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-gray-100 mb-4">
              <div>
                <h3 className="text-base font-bold text-gray-800">
                  Permissions Matrix: <span className="text-blue-600">{selectedRole.name}</span>
                </h3>
                <p className="text-xs text-gray-400">{selectedRole.description}</p>
              </div>
              <button
                onClick={handleSaveMatrix}
                className="px-4 py-2 bg-[#163B67] hover:bg-[#0f294a] text-white text-xs font-bold rounded-lg shadow transition"
              >
                Save Role Matrix
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                  <tr>
                    <th className="py-3 px-3">Module</th>
                    <th className="py-3 px-3 text-center">View</th>
                    <th className="py-3 px-3 text-center">Add</th>
                    <th className="py-3 px-3 text-center">Edit</th>
                    <th className="py-3 px-3 text-center">Delete</th>
                    <th className="py-3 px-3 text-center">Approve</th>
                    <th className="py-3 px-3 text-center">Export</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {modules.map((mod) => (
                    <tr key={mod} className="hover:bg-gray-50/50">
                      <td className="py-3 px-3 font-medium text-gray-800 text-xs">{mod}</td>
                      {['view', 'add', 'edit', 'delete', 'approve', 'export'].map((act) => {
                        const isGranted = !!permissions[mod]?.[act];
                        return (
                          <td key={act} className="py-3 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={isGranted}
                              onChange={() => togglePerm(mod, act)}
                              className="rounded text-[#163B67] focus:ring-[#163B67] w-4 h-4 cursor-pointer"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </GenericModulePage>
  );
}


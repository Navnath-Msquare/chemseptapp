import React, { useState } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { Settings, Shield, Bell, Clock, Calendar, Save } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('general');

  const handleSave = (e) => {
    e.preventDefault();
    toast.success('System settings saved successfully!');
  };

  return (
    <GenericModulePage
      title="Global System Settings"
      category="Configuration"
      description="Manage enterprise shift rules, biometric thresholds, automated notifications, and security protocols."
    >
      <Toaster position="top-right" />
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex flex-col md:flex-row">
        {/* Settings Navigation Tabs */}
        <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-gray-100 p-4 space-y-1">
          {[
            { id: 'general', label: 'General ERP Rules', icon: Settings },
            { id: 'attendance', label: 'Shift & Attendance Rules', icon: Clock },
            { id: 'leaves', label: 'Holiday & Leave Policy', icon: Calendar },
            { id: 'security', label: 'Authentication & Session', icon: Shield },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition ${
                  activeTab === tab.id
                    ? 'bg-[#163B67] text-white shadow'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content Panel */}
        <div className="flex-1 p-6">
          <form onSubmit={handleSave} className="space-y-5">
            {activeTab === 'general' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-gray-800">Company & Currency Settings</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Fiscal Year Start</label>
                    <select className="w-full text-xs p-2.5 rounded-lg border border-gray-200 bg-gray-50">
                      <option>1st April (India Standard)</option>
                      <option>1st January (Calendar)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Operating Currency</label>
                    <input type="text" defaultValue="INR (₹) - Indian Rupee" className="w-full text-xs p-2.5 rounded-lg border border-gray-200 bg-gray-50" />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'attendance' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-gray-800">Shift & Punch-in Grace Rules</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Morning Shift Start Time</label>
                    <input type="time" defaultValue="09:00" className="w-full text-xs p-2.5 rounded-lg border border-gray-200 bg-gray-50" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Late Punch-in Grace Period (Mins)</label>
                    <input type="number" defaultValue="15" className="w-full text-xs p-2.5 rounded-lg border border-gray-200 bg-gray-50" />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'leaves' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-gray-800">Annual Quota Allocation</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Casual Leaves / Year</label>
                    <input type="number" defaultValue="12" className="w-full text-xs p-2.5 rounded-lg border border-gray-200 bg-gray-50" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Sick Leaves / Year</label>
                    <input type="number" defaultValue="10" className="w-full text-xs p-2.5 rounded-lg border border-gray-200 bg-gray-50" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Earned / Privilege Leaves</label>
                    <input type="number" defaultValue="18" className="w-full text-xs p-2.5 rounded-lg border border-gray-200 bg-gray-50" />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-gray-800">Security & Session Policies</h3>
                <div className="space-y-3">
                  <label className="flex items-center space-x-3 text-xs text-gray-700">
                    <input type="checkbox" defaultChecked className="rounded text-[#163B67] focus:ring-[#163B67] w-4 h-4" />
                    <span>Enforce Multi-Factor Authentication (MFA) for Administrative Staff</span>
                  </label>
                  <label className="flex items-center space-x-3 text-xs text-gray-700">
                    <input type="checkbox" defaultChecked className="rounded text-[#163B67] focus:ring-[#163B67] w-4 h-4" />
                    <span>Auto-expire JWT tokens after 8 hours of inactivity</span>
                  </label>
                  <label className="flex items-center space-x-3 text-xs text-gray-700">
                    <input type="checkbox" defaultChecked className="rounded text-[#163B67] focus:ring-[#163B67] w-4 h-4" />
                    <span>Log IP address and user-agent in immutable audit logs</span>
                  </label>
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-gray-100 flex justify-end">
              <button
                type="submit"
                className="flex items-center space-x-2 px-5 py-2.5 bg-[#163B67] hover:bg-[#0f294a] text-white text-xs font-bold rounded-lg shadow transition"
              >
                <Save size={15} />
                <span>Save Configuration</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </GenericModulePage>
  );
}


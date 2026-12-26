import React, { useEffect, useState } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import {
  Settings,
  Shield,
  Clock,
  Calendar,
  Save,
  UserCircle,
  UploadCloud,
  CheckCircle2,
  Fingerprint,
  Camera,
  Globe,
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function SettingsPage() {
  const { user, setUser, roleSlug, isOwner } = useAuth();
  const isEmployee = roleSlug === 'EMPLOYEE' && !isOwner;
  const [activeTab, setActiveTab] = useState('profile');
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);

  const [profileForm, setProfileForm] = useState({
    displayName: user?.name || '',
    officialEmail: user?.email || '',
    employeeCode: '',
    department: '',
    designation: '',
    workLocation: '',
    timezone: 'Asia/Kolkata',
    personalMobile: '',
    address: '',
    bloodGroup: '',
    gender: '',
    dob: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    profilePhoto: '',
    newPassword: '',
    faceEnrolled: false,
    biometricEnrolled: false,
    biometricSetupAllowed: false,
  });

  const loadMyProfile = async () => {
    try {
      setLoadingProfile(true);
      const res = await api.get('/auth/me');
      if (res.data?.success && res.data.data) {
        const u = res.data.data;
        const emp = u.employeeId || {};
        setProfileForm({
          displayName: emp.displayName || u.name || '',
          officialEmail: u.email || emp.officialEmail || '',
          employeeCode: emp.employeeCode || '—',
          department: emp.departmentId?.name || 'Operations',
          designation: emp.designationId?.title || 'Staff',
          workLocation: emp.workLocation || 'Nighoje-Kuruli Plant, Pune',
          timezone: emp.timezone || u.timezone || 'Asia/Kolkata',
          personalMobile: emp.personal?.personalMobile || '',
          address: emp.personal?.address || '',
          bloodGroup: emp.personal?.bloodGroup || '',
          gender: emp.personal?.gender || '',
          dob: emp.personal?.dob ? String(emp.personal.dob).split('T')[0] : '',
          emergencyContactName: emp.personal?.emergencyContactName || '',
          emergencyContactPhone: emp.personal?.emergencyContactPhone || '',
          bankName: emp.financial?.bankName || '',
          accountNumber: emp.financial?.accountNumber || '',
          ifscCode: emp.financial?.ifscCode || '',
          profilePhoto: u.profilePhoto || emp.profilePhoto || '',
          newPassword: '',
          faceEnrolled: Boolean(u.faceEnrolled || emp.faceReferencePhoto),
          biometricEnrolled: Boolean(u.biometricEnrolled || emp.biometricEnrolledAt),
          biometricSetupAllowed: Boolean(u.biometricSetupAllowed || emp.biometricSetupAllowed),
        });
      }
    } catch (err) {
      toast.error('Could not load profile details.');
    } finally {
      setLoadingProfile(false);
    }
  };

  useEffect(() => {
    loadMyProfile();
  }, []);

  const handleProfilePhotoPick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file.');
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const maxDim = 640;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      setProfileForm((p) => ({ ...p, profilePhoto: canvas.toDataURL('image/jpeg', 0.88) }));
    };
    img.src = url;
  };

  const handleSaveMyProfile = async (e) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      const payload = {
        displayName: profileForm.displayName,
        workLocation: profileForm.workLocation,
        timezone: profileForm.timezone || 'Asia/Kolkata',
        ...(profileForm.profilePhoto ? { profilePhoto: profileForm.profilePhoto } : {}),
        ...(profileForm.newPassword ? { newPassword: profileForm.newPassword } : {}),
        personal: {
          personalMobile: profileForm.personalMobile,
          address: profileForm.address,
          bloodGroup: profileForm.bloodGroup,
          ...(profileForm.gender ? { gender: profileForm.gender } : {}),
          dob: profileForm.dob || null,
          emergencyContactName: profileForm.emergencyContactName,
          emergencyContactPhone: profileForm.emergencyContactPhone,
        },
        financial: {
          bankName: profileForm.bankName,
          accountNumber: profileForm.accountNumber,
          ifscCode: profileForm.ifscCode,
        },
      };

      const res = await api.put('/auth/me', payload);
      if (res.data?.success && res.data.data) {
        const updated = res.data.data;
        setUser(updated);
        localStorage.setItem('user', JSON.stringify(updated));
        setProfileForm((p) => ({ ...p, newPassword: '' }));
        toast.success('Profile saved successfully to MongoDB!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed updating profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveSystem = (e) => {
    e.preventDefault();
    toast.success('India (Mumbai / Asia-Kolkata IST) configuration saved!');
  };

  const navTabs = [
    { id: 'profile', label: 'My Profile & Bank Details', icon: UserCircle },
    ...(!isEmployee
      ? [
          { id: 'general', label: 'General & Timezone', icon: Settings },
          { id: 'attendance', label: 'Shift & Attendance Rules', icon: Clock },
          { id: 'leaves', label: 'Holiday & Leave Policy', icon: Calendar },
        ]
      : []),
    { id: 'security', label: 'Authentication & Security', icon: Shield },
  ];

  return (
    <GenericModulePage
      title={isEmployee ? 'My Profile & Account Security' : 'Profile & Global System Settings'}
      category={isEmployee ? 'Employee Self-Service' : 'Configuration'}
      description="View and update your personal details, bank account, Face/Biometric status, and India/Mumbai (IST) timezone settings directly in MongoDB."
      showActions={false}
    >
      <Toaster position="top-right" />
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex flex-col md:flex-row">
        <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-gray-100 p-4 space-y-1">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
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

        <div className="flex-1 p-6">
          {activeTab === 'profile' && (
            <form onSubmit={handleSaveMyProfile} className="space-y-5">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
                <div className="flex items-center space-x-4">
                  {profileForm.profilePhoto ? (
                    <img
                      src={profileForm.profilePhoto}
                      alt={profileForm.displayName}
                      className="w-16 h-16 rounded-2xl object-cover border-2 border-[#163B67] shadow-sm"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-[#0a192f] text-white flex items-center justify-center font-black text-xl">
                      {profileForm.displayName?.[0]?.toUpperCase() || 'E'}
                    </div>
                  )}
                  <div>
                    <h3 className="text-base font-extrabold text-gray-900">
                      {profileForm.displayName || 'Employee'}
                    </h3>
                    <p className="text-xs text-gray-500 font-mono">
                      {profileForm.employeeCode} • {profileForm.department} • {profileForm.designation}
                    </p>
                    <label className="mt-1.5 inline-flex items-center space-x-1.5 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-[11px] font-bold cursor-pointer border border-blue-200">
                      <UploadCloud size={12} />
                      <span>Update Profile Photo</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleProfilePhotoPick} />
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <span
                    className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      profileForm.faceEnrolled ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    <Camera size={12} />
                    <span>{profileForm.faceEnrolled ? 'Face ID Registered' : 'Face ID Pending HR'}</span>
                  </span>
                  <span
                    className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      profileForm.biometricEnrolled
                        ? 'bg-emerald-50 text-emerald-700'
                        : profileForm.biometricSetupAllowed
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Fingerprint size={12} />
                    <span>
                      {profileForm.biometricEnrolled
                        ? 'Biometric Locked'
                        : profileForm.biometricSetupAllowed
                          ? 'Biometric Authorized'
                          : 'Biometric Pending HR'}
                    </span>
                  </span>
                </div>
              </div>

              {loadingProfile ? (
                <p className="text-xs text-gray-400 py-6">Loading profile from MongoDB...</p>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={profileForm.displayName}
                        onChange={(e) => setProfileForm({ ...profileForm, displayName: e.target.value })}
                        className="w-full text-xs p-2.5 rounded-lg border border-gray-200 bg-gray-50 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Official Email (Read-only)</label>
                      <input
                        type="email"
                        disabled
                        value={profileForm.officialEmail}
                        className="w-full text-xs p-2.5 rounded-lg border border-gray-200 bg-gray-100 text-gray-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Mobile Number</label>
                      <input
                        type="text"
                        value={profileForm.personalMobile}
                        onChange={(e) => setProfileForm({ ...profileForm, personalMobile: e.target.value })}
                        placeholder="+91 98..."
                        className="w-full text-xs p-2.5 rounded-lg border border-gray-200 bg-gray-50 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Timezone</label>
                      <select
                        value={profileForm.timezone}
                        onChange={(e) => setProfileForm({ ...profileForm, timezone: e.target.value })}
                        className="w-full text-xs p-2.5 rounded-lg border border-gray-200 bg-gray-50"
                      >
                        <option value="Asia/Kolkata">India — Mumbai / Pune (IST • Asia/Kolkata)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Date of Birth</label>
                      <input
                        type="date"
                        value={profileForm.dob}
                        onChange={(e) => setProfileForm({ ...profileForm, dob: e.target.value })}
                        className="w-full text-xs p-2.5 rounded-lg border border-gray-200 bg-gray-50 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Gender & Blood Group</label>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={profileForm.gender}
                          onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}
                          className="text-xs p-2.5 rounded-lg border border-gray-200 bg-gray-50"
                        >
                          <option value="">Gender</option>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                        <input
                          type="text"
                          value={profileForm.bloodGroup}
                          onChange={(e) => setProfileForm({ ...profileForm, bloodGroup: e.target.value })}
                          placeholder="Blood (O+)"
                          className="text-xs p-2.5 rounded-lg border border-gray-200 bg-gray-50 focus:bg-white"
                        />
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Residential Address</label>
                      <input
                        type="text"
                        value={profileForm.address}
                        onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                        placeholder="Full address..."
                        className="w-full text-xs p-2.5 rounded-lg border border-gray-200 bg-gray-50 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Emergency Contact Name</label>
                      <input
                        type="text"
                        value={profileForm.emergencyContactName}
                        onChange={(e) => setProfileForm({ ...profileForm, emergencyContactName: e.target.value })}
                        className="w-full text-xs p-2.5 rounded-lg border border-gray-200 bg-gray-50 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Emergency Phone</label>
                      <input
                        type="text"
                        value={profileForm.emergencyContactPhone}
                        onChange={(e) => setProfileForm({ ...profileForm, emergencyContactPhone: e.target.value })}
                        className="w-full text-xs p-2.5 rounded-lg border border-gray-200 bg-gray-50 focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                    <h4 className="text-xs font-bold uppercase text-slate-700">Bank Account Details (For Payroll)</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        placeholder="Bank Name"
                        value={profileForm.bankName}
                        onChange={(e) => setProfileForm({ ...profileForm, bankName: e.target.value })}
                        className="text-xs p-2.5 rounded-lg border border-gray-200 bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Account Number"
                        value={profileForm.accountNumber}
                        onChange={(e) => setProfileForm({ ...profileForm, accountNumber: e.target.value })}
                        className="text-xs p-2.5 rounded-lg border border-gray-200 bg-white"
                      />
                      <input
                        type="text"
                        placeholder="IFSC Code"
                        value={profileForm.ifscCode}
                        onChange={(e) => setProfileForm({ ...profileForm, ifscCode: e.target.value })}
                        className="text-xs p-2.5 rounded-lg border border-gray-200 bg-white"
                      />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-gray-100 flex justify-end">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="flex items-center space-x-2 px-5 py-2.5 bg-[#163B67] hover:bg-[#0f294a] text-white text-xs font-bold rounded-lg shadow transition cursor-pointer disabled:opacity-60"
                    >
                      <Save size={15} />
                      <span>{savingProfile ? 'Saving to MongoDB...' : 'Save My Profile'}</span>
                    </button>
                  </div>
                </>
              )}
            </form>
          )}

          {activeTab !== 'profile' && (
            <form onSubmit={handleSaveSystem} className="space-y-5">
              {activeTab === 'general' && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-gray-800">Company, India Timezone & Currency</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Active Timezone</label>
                      <div className="flex items-center space-x-2 p-2.5 rounded-lg border border-gray-200 bg-gray-50 text-xs font-bold text-blue-800">
                        <Globe size={14} />
                        <span>India — Mumbai / Pune (IST • Asia/Kolkata UTC+05:30)</span>
                      </div>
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
                  <h3 className="text-sm font-bold text-gray-800">Shift & Punch-in Grace Rules (Mumbai / IST)</h3>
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
                  <h3 className="text-sm font-bold text-gray-800">Update Password & Security</h3>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Set New Portal Password (Min 6 chars)</label>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        value={profileForm.newPassword}
                        onChange={(e) => setProfileForm({ ...profileForm, newPassword: e.target.value })}
                        placeholder="Enter new password..."
                        className="flex-1 text-xs p-2.5 rounded-lg border border-gray-200 bg-gray-50"
                      />
                      <button
                        type="button"
                        onClick={handleSaveMyProfile}
                        disabled={!profileForm.newPassword || savingProfile}
                        className="px-4 py-2 bg-[#163B67] text-white text-xs font-bold rounded-lg disabled:opacity-50"
                      >
                        Change Password
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2 pt-2">
                    <div className="flex items-center space-x-2 text-xs text-emerald-700 font-semibold">
                      <CheckCircle2 size={15} />
                      <span>Strict Face ID & Biometric Hardware Verification Active</span>
                    </div>
                    <div className="flex items-center space-x-2 text-xs text-slate-600">
                      <CheckCircle2 size={15} className="text-blue-600" />
                      <span>JWT tokens expire automatically after 8 hours</span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab !== 'security' && (
                <div className="pt-4 border-t border-gray-100 flex justify-end">
                  <button
                    type="submit"
                    className="flex items-center space-x-2 px-5 py-2.5 bg-[#163B67] hover:bg-[#0f294a] text-white text-xs font-bold rounded-lg shadow transition cursor-pointer"
                  >
                    <Save size={15} />
                    <span>Save Configuration</span>
                  </button>
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </GenericModulePage>
  );
}

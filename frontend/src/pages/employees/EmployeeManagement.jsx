import React, { useState, useEffect, useRef } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { 
  Search, Plus, Eye, Edit, Trash2, Mail, Phone, RefreshCw, X, Save, 
  User, Briefcase, Calendar, MapPin, ShieldCheck, AlertCircle, KeyRound, Copy, Check,
  ChevronLeft, ChevronRight, Camera, UploadCloud, Fingerprint, CheckCircle2, Lock
} from 'lucide-react';
import api from '../../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { exportToCSV, exportToPDF } from '../../utils/csvExport';

export default function EmployeeManagement() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [loading, setLoading] = useState(true);

  // Pagination State - 8 Employees per page
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // Modal State for Add Employee
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState(null);
  const [showCredentialsModal, setShowCredentialsModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const getPhotoUrl = (photo) => {
    if (!photo) return null;
    if (photo.startsWith('data:') || photo.startsWith('http://') || photo.startsWith('https://')) {
      return photo;
    }
    const baseUrl = import.meta.env.VITE_API_BASE_URL?.replace('/api/v1', '') || 'http://localhost:5000';
    return `${baseUrl}${photo.startsWith('/') ? '' : '/'}${photo}`;
  };

  // Converts browser image files (JPG, PNG, WEBP, HEIC-in-Safari, etc.) to normalized orientation JPEG
  const normalizeBrowserFileToJpeg = (file) =>
    new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 960;
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round((img.width || 640) * scale));
          canvas.height = Math.max(1, Math.round((img.height || 480) * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          URL.revokeObjectURL(url);
          canvas.toBlob(
            (blob) => {
              if (!blob) return reject(new Error('Could not convert image'));
              const normalizedFile = new File([blob], `emp-photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
              const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
              resolve({ file: normalizedFile, dataUrl });
            },
            'image/jpeg',
            0.9
          );
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Unsupported image file. Please choose a clear JPG or PNG photo.'));
      };
      img.src = url;
    });

  const handlePhotoSelect = async (e, isEdit = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file (JPG, PNG, JPEG, WEBP)');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image size must be less than 10MB');
      return;
    }

    try {
      const { dataUrl } = await normalizeBrowserFileToJpeg(file);
      if (isEdit) {
        setEditFormData((prev) => ({ ...prev, profilePhoto: dataUrl }));
      } else {
        setFormData((prev) => ({ ...prev, profilePhoto: dataUrl }));
      }
    } catch {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result;
        if (isEdit) {
          setEditFormData((prev) => ({ ...prev, profilePhoto: dataUrl }));
        } else {
          setFormData((prev) => ({ ...prev, profilePhoto: dataUrl }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const [formData, setFormData] = useState({
    employeeCode: '',
    firstName: '',
    lastName: '',
    displayName: '',
    officialEmail: '',
    personalMobile: '',
    address: '',
    bloodGroup: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    departmentId: '',
    designationId: '',
    joiningDate: new Date().toISOString().split('T')[0],
    workLocation: 'Nighoje-Kuruli Plant, Pune',
    employmentType: 'Full-Time',
    salaryType: 'Monthly',
    baseSalary: 25000,
    overtimeHourlyRate: 0,
    initialPassword: 'Chemsept@2026',
    autoGenerateCredentials: true,
    profilePhoto: '',
  });

  // Modal State for View Profile
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  // Modal State for Edit Employee
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({
    _id: '',
    employeeCode: '',
    displayName: '',
    officialEmail: '',
    personalMobile: '',
    address: '',
    bloodGroup: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    departmentId: '',
    designationId: '',
    status: 'Active',
    workLocation: '',
    salaryType: 'Monthly',
    baseSalary: 25000,
    overtimeHourlyRate: 0,
    profilePhoto: '',
  });

  // HR Face & Biometric Enrollment Modal State
  const [faceBioEmployee, setFaceBioEmployee] = useState(null);
  const [facePreviewUrl, setFacePreviewUrl] = useState(null);
  const [faceFileToUpload, setFaceFileToUpload] = useState(null);
  const [faceSaving, setFaceSaving] = useState(false);
  const [bioSaving, setBioSaving] = useState(false);
  const [webcamActive, setWebcamActive] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const stopWebcam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setWebcamActive(false);
  };

  const startWebcam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      streamRef.current = stream;
      setWebcamActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
    } catch (err) {
      toast.error('Camera access denied or unavailable in browser.');
    }
  };

  const captureFromWebcam = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], `hr-face-${Date.now()}.jpg`, { type: 'image/jpeg' });
      setFaceFileToUpload(file);
      setFacePreviewUrl(URL.createObjectURL(blob));
      stopWebcam();
    }, 'image/jpeg', 0.9);
  };

  const openFaceBioModal = (emp) => {
    stopWebcam();
    setFaceBioEmployee(emp);
    setFacePreviewUrl(emp.faceReferencePhoto ? getPhotoUrl(emp.faceReferencePhoto) : null);
    setFaceFileToUpload(null);
  };

  const closeFaceBioModal = () => {
    stopWebcam();
    setFaceBioEmployee(null);
    setFacePreviewUrl(null);
    setFaceFileToUpload(null);
  };

  const handleFaceFilePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file (JPG, PNG, WEBP).');
      return;
    }
    stopWebcam();
    try {
      const { file: jpegFile } = await normalizeBrowserFileToJpeg(file);
      setFaceFileToUpload(jpegFile);
      setFacePreviewUrl(URL.createObjectURL(jpegFile));
    } catch {
      setFaceFileToUpload(file);
      setFacePreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSaveOfficialFaceId = async () => {
    if (!faceBioEmployee || !faceFileToUpload) {
      toast.error('Please upload or capture a clear front-facing photo first.');
      return;
    }
    try {
      setFaceSaving(true);
      const fd = new FormData();
      fd.append('facePhoto', faceFileToUpload);
      const res = await api.post(`/employees/${faceBioEmployee._id}/face-enroll`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.success) {
        toast.success(res.data.message || 'Official Face ID registered!');
        setFaceFileToUpload(null);
        await fetchEmployees();
        setFaceBioEmployee((prev) =>
          prev
            ? {
                ...prev,
                faceReferencePhoto: res.data.data?.faceReferencePhoto,
                faceEnrolledAt: res.data.data?.faceEnrolledAt,
              }
            : null
        );
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Face ID enrollment failed.');
    } finally {
      setFaceSaving(false);
    }
  };

  const handleAuthorizeBiometric = async (action) => {
    if (!faceBioEmployee) return;
    try {
      setBioSaving(true);
      const res = await api.post(`/employees/${faceBioEmployee._id}/biometric-authorize`, { action });
      if (res.data?.success) {
        toast.success(res.data.message);
        await fetchEmployees();
        setFaceBioEmployee((prev) =>
          prev
            ? {
                ...prev,
                biometricEnrolledAt: null,
                biometricSetupAllowed: res.data.data?.biometricSetupAllowed,
              }
            : null
        );
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed updating biometric authorization.');
    } finally {
      setBioSaving(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const [empRes, deptRes, desigRes] = await Promise.all([
        api.get('/employees'),
        api.get('/departments'),
        api.get('/designations'),
      ]);

      if (empRes.data?.success && empRes.data.data) {
        setEmployees(empRes.data.data);
      }
      if (deptRes.data?.success && deptRes.data.data) {
        setDepartments(deptRes.data.data);
        if (deptRes.data.data.length && !formData.departmentId) {
          setFormData(prev => ({ ...prev, departmentId: deptRes.data.data[0]._id }));
        }
      }
      if (desigRes.data?.success && desigRes.data.data) {
        setDesignations(desigRes.data.data);
        if (desigRes.data.data.length && !formData.designationId) {
          setFormData(prev => ({ ...prev, designationId: desigRes.data.data[0]._id }));
        }
      }
    } catch (err) {
      console.warn('Employee fetch error:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  // 1. VIEW ACTION
  const handleView = (emp) => {
    setSelectedEmployee(emp);
    setIsViewModalOpen(true);
  };

  // 2. EDIT ACTION
  const handleEdit = (emp) => {
    setEditFormData({
      _id: emp._id,
      employeeCode: emp.employeeCode || '',
      displayName: emp.displayName || '',
      officialEmail: emp.officialEmail || '',
      personalMobile: emp.personal?.personalMobile || '',
      address: emp.personal?.address || '',
      bloodGroup: emp.personal?.bloodGroup || '',
      emergencyContactName: emp.personal?.emergencyContactName || '',
      emergencyContactPhone: emp.personal?.emergencyContactPhone || '',
      bankName: emp.financial?.bankName || '',
      accountNumber: emp.financial?.accountNumber || '',
      ifscCode: emp.financial?.ifscCode || '',
      departmentId: emp.departmentId?._id || emp.departmentId || '',
      designationId: emp.designationId?._id || emp.designationId || '',
      status: emp.status || 'Active',
      workLocation: emp.workLocation || 'Nighoje-Kuruli Plant, Pune',
      salaryType: emp.financial?.salaryType || 'Monthly',
      baseSalary: emp.financial?.baseSalary ?? 25000,
      overtimeHourlyRate: emp.financial?.overtimeHourlyRate ?? 0,
      profilePhoto: emp.profilePhoto || emp.profilePicture || '',
    });
    setIsEditModalOpen(true);
  };

  const handleUpdateEmployee = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        displayName: editFormData.displayName,
        officialEmail: editFormData.officialEmail,
        departmentId: editFormData.departmentId,
        designationId: editFormData.designationId,
        status: editFormData.status,
        workLocation: editFormData.workLocation,
        timezone: 'Asia/Kolkata',
        profilePhoto: editFormData.profilePhoto,
        profilePicture: editFormData.profilePhoto,
        personal: {
          personalMobile: editFormData.personalMobile,
          address: editFormData.address,
          bloodGroup: editFormData.bloodGroup,
          emergencyContactName: editFormData.emergencyContactName,
          emergencyContactPhone: editFormData.emergencyContactPhone,
        },
        financial: {
          salaryType: editFormData.salaryType || 'Monthly',
          baseSalary: Number(editFormData.baseSalary) || 0,
          overtimeHourlyRate: Number(editFormData.overtimeHourlyRate) || 0,
          bankName: editFormData.bankName,
          accountNumber: editFormData.accountNumber,
          ifscCode: editFormData.ifscCode,
        },
      };

      const res = await api.put(`/employees/${editFormData._id}`, payload);
      if (res.data?.success) {
        toast.success(`Employee ${editFormData.displayName} updated successfully!`);
        setIsEditModalOpen(false);
        fetchEmployees();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error updating employee');
    }
  };

  // 3. DELETE / DEACTIVATE ACTION
  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to deactivate employee: ${name}?`)) return;
    try {
      await api.delete(`/employees/${id}`);
      toast.success(`Employee ${name} deactivated successfully`);
      fetchEmployees();
    } catch (err) {
      toast.error('Deactivation failed');
    }
  };

  const handleExportCSV = () => {
    if (!employees.length) {
      toast.error('No employee records available to export');
      return;
    }
    const exportData = employees.map(emp => ({
      'Employee Code': emp.employeeCode,
      'Full Name': emp.displayName,
      'Department': emp.departmentId?.name || '',
      'Designation': emp.designationId?.title || '',
      'Email': emp.officialEmail,
      'Contact': emp.personal?.personalMobile || '',
      'Status': emp.status,
      'Joining Date': new Date(emp.joiningDate).toLocaleDateString(),
    }));
    exportToCSV(exportData, `ChemSepT_Employees_${new Date().toISOString().split('T')[0]}.csv`);
    toast.success('Employee list exported to CSV successfully!');
  };

  const handleExportPDF = () => {
    if (!employees.length) {
      toast.error('No employee records available to export');
      return;
    }
    const exportData = employees.map(emp => ({
      'Employee Code': emp.employeeCode,
      'Full Name': emp.displayName,
      'Department': emp.departmentId?.name || '',
      'Designation': emp.designationId?.title || '',
      'Email': emp.officialEmail,
      'Contact': emp.personal?.personalMobile || '',
      'Status': emp.status,
    }));
    exportToPDF(exportData, 'ChemSepT Employee Directory Master List', `ChemSepT_Employees_${new Date().toISOString().split('T')[0]}.pdf`);
    toast.success('Employee list exported to PDF successfully!');
  };

  const handleCreateEmployee = async (e) => {
    e.preventDefault();
    if (!formData.firstName || !formData.lastName || !formData.officialEmail || !formData.employeeCode) {
      toast.error('Please fill all mandatory employee fields');
      return;
    }

    try {
      const payload = {
        employeeCode: formData.employeeCode,
        firstName: formData.firstName,
        lastName: formData.lastName,
        displayName: `${formData.firstName} ${formData.lastName}`,
        officialEmail: formData.officialEmail,
        departmentId: formData.departmentId,
        designationId: formData.designationId,
        joiningDate: formData.joiningDate,
        workLocation: formData.workLocation,
        employmentType: formData.employmentType,
        initialPassword: formData.initialPassword || 'Chemsept@2026',
        roleSlug: 'EMPLOYEE',
        profilePhoto: formData.profilePhoto,
        profilePicture: formData.profilePhoto,
        personal: {
          personalMobile: formData.personalMobile,
          address: formData.address,
          bloodGroup: formData.bloodGroup,
          emergencyContactName: formData.emergencyContactName,
          emergencyContactPhone: formData.emergencyContactPhone,
        },
        financial: {
          salaryType: formData.salaryType || 'Monthly',
          baseSalary: Number(formData.baseSalary) || 0,
          overtimeHourlyRate: Number(formData.overtimeHourlyRate) || 0,
          bankName: formData.bankName,
          accountNumber: formData.accountNumber,
          ifscCode: formData.ifscCode,
        },
        timezone: 'Asia/Kolkata',
      };

      const res = await api.post('/employees', payload);
      if (res.data?.success) {
        toast.success(`Employee ${payload.displayName} registered successfully!`);
        if (res.data.data?.faceWarning) {
          toast(
            `Employee created! Face ID pending (${res.data.data.faceWarning}) — you can set Face ID via Shield button.`,
            { duration: 6000 }
          );
        }
        setIsAddModalOpen(false);

        // If credentials generated, show modal for HR Admin to copy
        if (res.data.data?.loginCredentials) {
          setCreatedCredentials({
            name: payload.displayName,
            ...res.data.data.loginCredentials
          });
          setShowCredentialsModal(true);
        }

        setFormData({
          employeeCode: '',
          firstName: '',
          lastName: '',
          displayName: '',
          officialEmail: '',
          personalMobile: '',
          address: '',
          bloodGroup: '',
          emergencyContactName: '',
          emergencyContactPhone: '',
          bankName: '',
          accountNumber: '',
          ifscCode: '',
          departmentId: departments[0]?._id || '',
          designationId: designations[0]?._id || '',
          joiningDate: new Date().toISOString().split('T')[0],
          workLocation: 'Nighoje-Kuruli Plant, Pune',
          employmentType: 'Full-Time',
          salaryType: 'Monthly',
          baseSalary: 25000,
          overtimeHourlyRate: 0,
          initialPassword: 'Chemsept@2026',
          autoGenerateCredentials: true,
          profilePhoto: '',
        });
        fetchEmployees();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error creating employee');
    }
  };

  // Reset pagination to page 1 on search or filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedDept]);

  const filtered = employees.filter(emp => {
    const matchesSearch = 
      emp.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      emp.employeeCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.officialEmail?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesDept = selectedDept === 'All' || emp.departmentId?._id === selectedDept || emp.departmentId?.name === selectedDept;
    return matchesSearch && matchesDept;
  });

  const totalPages = Math.ceil(filtered.length / pageSize) || 1;
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedEmployees = filtered.slice(startIndex, endIndex);

  return (
    <GenericModulePage
      title="Employee Directory"
      category="HR Management"
      description="Live MongoDB records of staff profiles, official emails, departments, and active employment statuses."
      onExportCSV={handleExportCSV}
      onExportPDF={handleExportPDF}
      onAddNew={() => setIsAddModalOpen(true)}
      addNewLabel="+ Add Employee"
    >
      <Toaster position="top-right" />

      {/* Filters & Actions Bar */}
      <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search size={18} className="absolute left-3 top-2.5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, ID, email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f294a]"
          />
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto">
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#0f294a]"
          >
            <option value="All">All Departments</option>
            {departments.map((dept) => (
              <option key={dept._id} value={dept._id}>
                {dept.name}
              </option>
            ))}
          </select>

          <button
            onClick={fetchEmployees}
            className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600 transition"
            title="Refresh database records"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-100 text-xs text-gray-500 font-semibold uppercase">
                <th className="py-3.5 px-4">Employee ID</th>
                <th className="py-3.5 px-4">Name & Designation</th>
                <th className="py-3.5 px-4">Department</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Joined Date</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-gray-400 text-xs">
                    {loading ? 'Loading staff from MongoDB...' : 'No employee records found.'}
                  </td>
                </tr>
              ) : (
                paginatedEmployees.map((emp) => (
                  <tr key={emp._id} className="hover:bg-blue-50/30 transition">
                    <td className="py-3.5 px-4 font-mono font-medium text-xs text-blue-900">{emp.employeeCode}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center space-x-3">
                        {emp.profilePhoto || emp.profilePicture ? (
                          <img
                            src={getPhotoUrl(emp.profilePhoto || emp.profilePicture)}
                            alt={emp.displayName}
                            className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0 shadow-xs"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-[#0a192f] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                            {emp.displayName?.[0]?.toUpperCase() || 'E'}
                          </div>
                        )}
                        <div>
                          <div className="font-semibold text-gray-800">{emp.displayName}</div>
                          <div className="text-xs text-gray-400 flex items-center gap-1.5">
                            <span>{emp.designationId?.title || 'Staff Officer'}</span>
                            {emp.faceReferencePhoto ? (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                                Face ID Set
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px] font-bold">
                                Face Pending
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">
                        {emp.departmentId?.name || 'Operations'}
                      </span>
                      <div className="mt-1 text-[10px] font-semibold text-blue-700">
                        {(emp.financial?.salaryType || 'Monthly')} • ₹{Number(emp.financial?.baseSalary ?? 25000).toLocaleString('en-IN')}
                        {emp.financial?.salaryType === 'Hourly' ? '/hr' : emp.financial?.salaryType === 'Daily' ? '/day' : '/mo'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs space-y-0.5">
                      <div className="flex items-center text-gray-600"><Mail size={12} className="mr-1 text-gray-400" /> {emp.officialEmail}</div>
                      <div className="flex items-center text-gray-600"><Phone size={12} className="mr-1 text-gray-400" /> {emp.personal?.personalMobile || '+91 98230 00000'}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                        emp.status === 'Active' ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'
                      }`}>
                        {emp.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-500">
                      {new Date(emp.joiningDate).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center space-x-1">
                        {/* Face & Biometric ID Button */}
                        <button
                          onClick={() => openFaceBioModal(emp)}
                          className="p-1.5 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-700 transition"
                          title="Set / Update Face ID & Biometric"
                        >
                          <Camera size={15} />
                        </button>

                        {/* 1. View Button */}
                        <button 
                          onClick={() => handleView(emp)}
                          className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 transition" 
                          title="View Full Profile"
                        >
                          <Eye size={15} />
                        </button>

                        {/* 2. Edit Button */}
                        <button 
                          onClick={() => handleEdit(emp)}
                          className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 transition" 
                          title="Edit Employee"
                        >
                          <Edit size={15} />
                        </button>

                        {/* 3. Delete / Deactivate Button */}
                        <button 
                          onClick={() => handleDelete(emp._id, emp.displayName)}
                          className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 transition" 
                          title="Deactivate Employee"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls Footer (8 Employees Per Page) */}
        {filtered.length > 0 && (
          <div className="px-4 py-3 bg-gray-50/70 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="text-gray-500 font-medium">
              Showing <span className="font-bold text-gray-800">{Math.min(filtered.length, startIndex + 1)}</span> to{' '}
              <span className="font-bold text-gray-800">{Math.min(filtered.length, endIndex)}</span> of{' '}
              <span className="font-bold text-gray-800">{filtered.length}</span> employees (Page {currentPage} of {totalPages})
            </div>

            <div className="flex items-center space-x-1.5">
              {/* Prev Button */}
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition font-medium cursor-pointer"
              >
                <ChevronLeft size={14} />
                <span>Prev</span>
              </button>

              {/* Page Number Buttons */}
              <div className="flex items-center space-x-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`w-7 h-7 rounded-lg text-xs font-bold transition flex items-center justify-center cursor-pointer ${
                      currentPage === page
                        ? 'bg-[#0a192f] text-white shadow-sm'
                        : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>

              {/* Next Button */}
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={currentPage >= totalPages}
                className="flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition font-medium cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: VIEW EMPLOYEE PROFILE MODAL */}
      {isViewModalOpen && selectedEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 overflow-hidden">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div className="flex items-center space-x-3">
                {selectedEmployee.profilePhoto || selectedEmployee.profilePicture ? (
                  <img
                    src={getPhotoUrl(selectedEmployee.profilePhoto || selectedEmployee.profilePicture)}
                    alt={selectedEmployee.displayName}
                    className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shadow"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-[#0a192f] text-white flex items-center justify-center font-bold text-lg shadow">
                    {selectedEmployee.displayName?.[0] || 'E'}
                  </div>
                )}
                <div>
                  <h3 className="text-base font-bold text-gray-800">{selectedEmployee.displayName}</h3>
                  <p className="text-xs font-mono text-blue-700 font-semibold">{selectedEmployee.employeeCode}</p>
                </div>
              </div>
              <button 
                onClick={() => setIsViewModalOpen(false)}
                className="p-1.5 rounded-xl text-gray-400 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="py-4 space-y-4">
              <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-2xl border border-gray-100 text-xs">
                <div>
                  <p className="text-gray-400 font-semibold uppercase text-[10px]">Department</p>
                  <p className="font-bold text-gray-800 mt-0.5">{selectedEmployee.departmentId?.name || 'Unassigned'}</p>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold uppercase text-[10px]">Designation</p>
                  <p className="font-bold text-gray-800 mt-0.5">{selectedEmployee.designationId?.title || 'Staff Officer'}</p>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold uppercase text-[10px]">Official Email</p>
                  <p className="font-medium text-gray-700 mt-0.5">{selectedEmployee.officialEmail}</p>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold uppercase text-[10px]">Mobile Contact</p>
                  <p className="font-medium text-gray-700 mt-0.5">{selectedEmployee.personal?.personalMobile || 'Not provided'}</p>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold uppercase text-[10px]">Employment Type</p>
                  <p className="font-bold text-gray-800 mt-0.5">{selectedEmployee.employmentType || 'Full-Time'}</p>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold uppercase text-[10px]">Salary Basis & Rate</p>
                  <p className="font-bold text-blue-800 mt-0.5">
                    {selectedEmployee.financial?.salaryType || 'Monthly'} • ₹{Number(selectedEmployee.financial?.baseSalary ?? 25000).toLocaleString('en-IN')}
                    {selectedEmployee.financial?.salaryType === 'Hourly' ? '/hr' : selectedEmployee.financial?.salaryType === 'Daily' ? '/day' : '/mo'}
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold uppercase text-[10px]">Work Location</p>
                  <p className="font-medium text-gray-700 mt-0.5">{selectedEmployee.workLocation || 'Plant'}</p>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold uppercase text-[10px]">Joining Date</p>
                  <p className="font-medium text-gray-700 mt-0.5">{new Date(selectedEmployee.joiningDate).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold uppercase text-[10px]">Status</p>
                  <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-green-50 text-green-700">
                    {selectedEmployee.status}
                  </span>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold uppercase text-[10px]">Blood Group</p>
                  <p className="font-medium text-gray-700 mt-0.5">{selectedEmployee.personal?.bloodGroup || '—'}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-gray-400 font-semibold uppercase text-[10px]">Residential Address</p>
                  <p className="font-medium text-gray-700 mt-0.5">{selectedEmployee.personal?.address || 'Not provided'}</p>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold uppercase text-[10px]">Emergency Contact</p>
                  <p className="font-medium text-gray-700 mt-0.5">
                    {selectedEmployee.personal?.emergencyContactName || '—'}{' '}
                    {selectedEmployee.personal?.emergencyContactPhone ? `(${selectedEmployee.personal.emergencyContactPhone})` : ''}
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold uppercase text-[10px]">Bank Details</p>
                  <p className="font-medium text-gray-700 mt-0.5">
                    {selectedEmployee.financial?.bankName ? `${selectedEmployee.financial.bankName} • ${selectedEmployee.financial.accountNumber || ''}` : 'Not added'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setIsViewModalOpen(false)}
                className="px-5 py-2 text-xs font-bold text-white bg-[#0a192f] hover:bg-[#112a45] rounded-xl shadow"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT EMPLOYEE MODAL */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-gray-100 overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-base font-bold text-gray-800">Edit Employee: {editFormData.displayName}</h3>
                <p className="text-xs text-gray-400 font-mono">Code: {editFormData.employeeCode}</p>
              </div>
              <button 
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 rounded-xl text-gray-400 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateEmployee} className="mt-4 space-y-4">
              {/* Profile Photo Edit Section */}
              <div className="flex items-center space-x-4 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                <div className="relative shrink-0">
                  {editFormData.profilePhoto ? (
                    <img
                      src={getPhotoUrl(editFormData.profilePhoto)}
                      alt="Preview"
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-amber-500 shadow-xs"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-white text-slate-400 flex flex-col items-center justify-center border-2 border-dashed border-slate-300">
                      <Camera size={22} className="text-slate-400" />
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <span className="block text-xs font-bold text-gray-700 mb-1">
                    Employee Profile Photo
                  </span>
                  <div className="flex items-center space-x-2">
                    <label className="cursor-pointer inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 rounded-xl transition border border-amber-200">
                      <UploadCloud size={14} />
                      <span>{editFormData.profilePhoto ? 'Change Photo' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handlePhotoSelect(e, true)}
                      />
                    </label>
                    {editFormData.profilePhoto && (
                      <button
                        type="button"
                        onClick={() => setEditFormData((prev) => ({ ...prev, profilePhoto: '' }))}
                        className="px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-xl transition"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1">Accepts JPG, PNG, WEBP (Max 5MB)</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Full Display Name *</label>
                  <input
                    type="text"
                    required
                    value={editFormData.displayName}
                    onChange={(e) => setEditFormData({ ...editFormData, displayName: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-[#0a192f]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Official Email *</label>
                  <input
                    type="email"
                    required
                    value={editFormData.officialEmail}
                    onChange={(e) => setEditFormData({ ...editFormData, officialEmail: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-[#0a192f]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Department</label>
                  <select
                    value={editFormData.departmentId}
                    onChange={(e) => setEditFormData({ ...editFormData, departmentId: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                  >
                    {departments.map((d) => (
                      <option key={d._id} value={d._id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Designation</label>
                  <select
                    value={editFormData.designationId}
                    onChange={(e) => setEditFormData({ ...editFormData, designationId: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                  >
                    {designations.map((des) => (
                      <option key={des._id} value={des._id}>{des.title}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Mobile Contact</label>
                  <input
                    type="text"
                    value={editFormData.personalMobile}
                    onChange={(e) => setEditFormData({ ...editFormData, personalMobile: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Status</label>
                  <select
                    value={editFormData.status}
                    onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white font-medium"
                  >
                    <option value="Active">Active</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Suspended">Suspended</option>
                    <option value="Resigned">Resigned</option>
                    <option value="Terminated">Terminated</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Work Location</label>
                <input
                  type="text"
                  value={editFormData.workLocation}
                  onChange={(e) => setEditFormData({ ...editFormData, workLocation: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-3 p-3 bg-blue-50/70 border border-blue-100 rounded-2xl">
                <div>
                  <label className="block text-[10px] font-bold text-blue-900 uppercase mb-1">Salary Basis</label>
                  <select
                    value={editFormData.salaryType}
                    onChange={(e) => setEditFormData({ ...editFormData, salaryType: e.target.value })}
                    className="w-full text-xs p-2 border rounded-xl bg-white font-semibold"
                  >
                    <option value="Monthly">Monthly Staff</option>
                    <option value="Hourly">Hourly Staff</option>
                    <option value="Daily">Daily Wage</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-blue-900 uppercase mb-1">
                    {editFormData.salaryType === 'Hourly' ? 'Rate / Hour (₹)' : editFormData.salaryType === 'Daily' ? 'Rate / Day (₹)' : 'Monthly Salary (₹)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editFormData.baseSalary}
                    onChange={(e) => setEditFormData({ ...editFormData, baseSalary: e.target.value })}
                    className="w-full text-xs p-2 border rounded-xl bg-white font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-blue-900 uppercase mb-1">OT Rate/hr (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={editFormData.overtimeHourlyRate}
                    onChange={(e) => setEditFormData({ ...editFormData, overtimeHourlyRate: e.target.value })}
                    className="w-full text-xs p-2 border rounded-xl bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Address</label>
                  <input
                    type="text"
                    value={editFormData.address}
                    onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                    placeholder="Residential address..."
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Blood Group</label>
                  <input
                    type="text"
                    value={editFormData.bloodGroup}
                    onChange={(e) => setEditFormData({ ...editFormData, bloodGroup: e.target.value })}
                    placeholder="e.g. O+"
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Emergency Contact Name</label>
                  <input
                    type="text"
                    value={editFormData.emergencyContactName}
                    onChange={(e) => setEditFormData({ ...editFormData, emergencyContactName: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Emergency Phone</label>
                  <input
                    type="text"
                    value={editFormData.emergencyContactPhone}
                    onChange={(e) => setEditFormData({ ...editFormData, emergencyContactPhone: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Bank Name</label>
                  <input
                    type="text"
                    value={editFormData.bankName}
                    onChange={(e) => setEditFormData({ ...editFormData, bankName: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Account No</label>
                  <input
                    type="text"
                    value={editFormData.accountNumber}
                    onChange={(e) => setEditFormData({ ...editFormData, accountNumber: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">IFSC Code</label>
                  <input
                    type="text"
                    value={editFormData.ifscCode}
                    onChange={(e) => setEditFormData({ ...editFormData, ifscCode: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center space-x-1.5 px-5 py-2 text-xs font-bold text-white bg-[#0a192f] hover:bg-[#112a45] rounded-xl shadow"
                >
                  <Save size={14} />
                  <span>Update in Database</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: ADD NEW EMPLOYEE MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-gray-100 overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-base font-bold text-gray-800">+ Add New Employee</h3>
                <p className="text-xs text-gray-400">Creates record directly in MongoDB Employee Collection</p>
              </div>
              <button 
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-xl text-gray-400 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateEmployee} className="mt-4 space-y-4">
              {/* Employee Photo Upload Field */}
              <div className="flex items-center space-x-4 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                <div className="relative shrink-0">
                  {formData.profilePhoto ? (
                    <img
                      src={formData.profilePhoto}
                      alt="Preview"
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-blue-500 shadow-sm"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-white text-slate-400 flex flex-col items-center justify-center border-2 border-dashed border-slate-300">
                      <Camera size={22} className="text-slate-400" />
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <span className="block text-xs font-bold text-gray-700 mb-1">
                    Employee Profile Photo
                  </span>
                  <div className="flex items-center space-x-2">
                    <label className="cursor-pointer inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl transition border border-blue-200">
                      <UploadCloud size={14} />
                      <span>{formData.profilePhoto ? 'Change Photo' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handlePhotoSelect(e, false)}
                      />
                    </label>
                    {formData.profilePhoto && (
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, profilePhoto: '' }))}
                        className="px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-xl transition"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1">Accepts JPG, PNG, WEBP (Max 5MB)</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Employee Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. EMP-007"
                    value={formData.employeeCode}
                    onChange={(e) => setFormData({ ...formData, employeeCode: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0a192f]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Official Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="user@chemsept.in"
                    value={formData.officialEmail}
                    onChange={(e) => setFormData({ ...formData, officialEmail: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0a192f]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="First name"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0a192f]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Last Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Last name"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0a192f]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Department</label>
                  <select
                    value={formData.departmentId}
                    onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                  >
                    {departments.map((d) => (
                      <option key={d._id} value={d._id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Designation</label>
                  <select
                    value={formData.designationId}
                    onChange={(e) => setFormData({ ...formData, designationId: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                  >
                    {designations.map((des) => (
                      <option key={des._id} value={des._id}>{des.title}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Mobile Number</label>
                  <input
                    type="text"
                    placeholder="+91 98..."
                    value={formData.personalMobile}
                    onChange={(e) => setFormData({ ...formData, personalMobile: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Joining Date</label>
                  <input
                    type="date"
                    value={formData.joiningDate}
                    onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 p-3 bg-emerald-50/70 border border-emerald-100 rounded-2xl">
                <div>
                  <label className="block text-[10px] font-bold text-emerald-900 uppercase mb-1">Salary Basis</label>
                  <select
                    value={formData.salaryType}
                    onChange={(e) => setFormData({ ...formData, salaryType: e.target.value })}
                    className="w-full text-xs p-2 border rounded-xl bg-white font-semibold"
                  >
                    <option value="Monthly">Monthly Staff</option>
                    <option value="Hourly">Hourly Staff</option>
                    <option value="Daily">Daily Wage</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-emerald-900 uppercase mb-1">
                    {formData.salaryType === 'Hourly' ? 'Rate / Hour (₹)' : formData.salaryType === 'Daily' ? 'Rate / Day (₹)' : 'Monthly Salary (₹)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.baseSalary}
                    onChange={(e) => setFormData({ ...formData, baseSalary: e.target.value })}
                    className="w-full text-xs p-2 border rounded-xl bg-white font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-emerald-900 uppercase mb-1">OT Rate/hr (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.overtimeHourlyRate}
                    onChange={(e) => setFormData({ ...formData, overtimeHourlyRate: e.target.value })}
                    className="w-full text-xs p-2 border rounded-xl bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Address</label>
                  <input
                    type="text"
                    placeholder="Residential address..."
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Blood Group</label>
                  <input
                    type="text"
                    placeholder="e.g. B+"
                    value={formData.bloodGroup}
                    onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">Emergency Phone</label>
                  <input
                    type="text"
                    placeholder="+91..."
                    value={formData.emergencyContactPhone}
                    onChange={(e) => setFormData({ ...formData, emergencyContactPhone: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                  />
                </div>
              </div>

              {/* Login Credentials Section */}
              <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-2xl space-y-2">
                <div className="flex items-center space-x-2 text-blue-900 font-bold text-xs">
                  <KeyRound size={15} className="text-blue-600" />
                  <span>Portal Login Account (For Employee Self-Service)</span>
                </div>
                <p className="text-[11px] text-gray-500">
                  When created, the employee can immediately log in to view their dashboard, punch attendance, and apply for leaves.
                </p>
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                    Temporary Initial Password
                  </label>
                  <input
                    type="text"
                    value={formData.initialPassword}
                    onChange={(e) => setFormData({ ...formData, initialPassword: e.target.value })}
                    placeholder="Chemsept@2026"
                    className="w-full text-xs p-2.5 border rounded-xl bg-white focus:ring-1 focus:ring-blue-600 font-mono"
                  />
                  <span className="text-[10px] text-gray-400 mt-0.5 block">
                    Employee will log in using their Official Email and this temporary password.
                  </span>
                </div>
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
                  className="flex items-center space-x-1.5 px-5 py-2 text-xs font-bold text-white bg-[#0a192f] hover:bg-[#112a45] rounded-xl shadow"
                >
                  <Save size={14} />
                  <span>Save to Database</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Generated Credentials Popup for HR Admin */}
      {showCredentialsModal && createdCredentials && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100 relative">
            <button
              onClick={() => {
                setShowCredentialsModal(false);
                setCopied(false);
              }}
              className="absolute top-4 right-4 p-1.5 text-gray-400 hover:text-gray-600 rounded-xl"
            >
              <X size={20} />
            </button>

            <div className="flex items-center space-x-3 mb-4">
              <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center shrink-0">
                <ShieldCheck size={26} />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">Portal Credentials Generated!</h3>
                <p className="text-xs text-gray-500">Share with the new joiner for portal access</p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-2.5 text-xs">
              <div>
                <span className="text-gray-400 font-medium block uppercase text-[10px]">Employee Name</span>
                <span className="font-bold text-gray-800 text-sm">{createdCredentials.name}</span>
              </div>
              <div>
                <span className="text-gray-400 font-medium block uppercase text-[10px]">Official Login Email</span>
                <span className="font-mono font-bold text-blue-700">{createdCredentials.email}</span>
              </div>
              <div>
                <span className="text-gray-400 font-medium block uppercase text-[10px]">Temporary Password</span>
                <span className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                  {createdCredentials.password}
                </span>
              </div>
              <div>
                <span className="text-gray-400 font-medium block uppercase text-[10px]">Assigned Role & Portal URL</span>
                <span className="text-gray-600 font-semibold block">{createdCredentials.role}</span>
                <span className="font-mono text-[11px] text-blue-600">{createdCredentials.portalUrl}</span>
              </div>
            </div>

            <div className="mt-5 flex space-x-2">
              <button
                type="button"
                onClick={() => {
                  const text = `ChemSepT Portal Login Credentials:\nName: ${createdCredentials.name}\nEmail: ${createdCredentials.email}\nPassword: ${createdCredentials.password}\nPortal URL: ${createdCredentials.portalUrl}`;
                  navigator.clipboard.writeText(text);
                  setCopied(true);
                  toast.success('Credentials copied to clipboard!');
                  setTimeout(() => setCopied(false), 3000);
                }}
                className="flex-1 py-2.5 bg-[#0a192f] hover:bg-[#112a45] text-white rounded-xl text-xs font-bold shadow flex items-center justify-center space-x-1.5 transition"
              >
                {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                <span>{copied ? 'Copied to Clipboard!' : 'Copy Credentials'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCredentialsModal(false)}
                className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HR Face ID & Biometric Enrollment Modal */}
      {faceBioEmployee && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeFaceBioModal}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0a192f] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-300">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-sm">
                    HR Face ID & Biometric Setup — {faceBioEmployee.displayName}
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    {faceBioEmployee.employeeCode} • Only HR/Admin can set or update this identity
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeFaceBioModal}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-5 max-h-[80vh] overflow-y-auto">
              {/* Official Face ID Section */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center space-x-1.5">
                    <Camera size={14} className="text-cyan-600" />
                    <span>Official Face ID Photo</span>
                  </h4>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      faceBioEmployee.faceReferencePhoto
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {faceBioEmployee.faceReferencePhoto ? 'Registered & Locked' : 'Not Set Yet'}
                  </span>
                </div>

                {webcamActive ? (
                  <div className="space-y-2">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-56 object-cover rounded-xl bg-slate-900 border border-slate-300"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={captureFromWebcam}
                        className="flex-1 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg text-xs font-bold"
                      >
                        Capture Face Photo
                      </button>
                      <button
                        type="button"
                        onClick={stopWebcam}
                        className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-4">
                    {facePreviewUrl ? (
                      <img
                        src={facePreviewUrl}
                        alt="Official Face ID"
                        className="w-24 h-24 rounded-xl object-cover border-2 border-cyan-500 shadow-sm shrink-0"
                      />
                    ) : (
                      <div className="w-24 h-24 rounded-xl bg-slate-200 flex items-center justify-center text-slate-400 text-xs text-center p-2 shrink-0">
                        No Face Photo
                      </div>
                    )}
                    <div className="flex-1 space-y-2">
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        Upload or capture a clear front-facing photo. Attendance will strictly reject any other person's face.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <label className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer">
                          <UploadCloud size={14} className="text-blue-600" />
                          <span>Upload Photo</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleFaceFilePick}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={startWebcam}
                          className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700"
                        >
                          <Camera size={14} className="text-cyan-600" />
                          <span>Use Webcam</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {faceFileToUpload && (
                  <button
                    type="button"
                    onClick={handleSaveOfficialFaceId}
                    disabled={faceSaving}
                    className="w-full py-2.5 bg-[#0a192f] hover:bg-[#112a45] text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition disabled:opacity-60"
                  >
                    <CheckCircle2 size={15} className="text-emerald-400" />
                    <span>{faceSaving ? 'Extracting Face Signature...' : 'Save & Lock Official Face ID'}</span>
                  </button>
                )}
              </div>

              {/* Device Biometric Authorization Section */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center space-x-1.5">
                    <Fingerprint size={14} className="text-indigo-600" />
                    <span>Mobile Biometric Device Lock</span>
                  </h4>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      faceBioEmployee.biometricEnrolledAt
                        ? 'bg-emerald-100 text-emerald-800'
                        : faceBioEmployee.biometricSetupAllowed
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {faceBioEmployee.biometricEnrolledAt
                      ? 'Device Bound & Locked'
                      : faceBioEmployee.biometricSetupAllowed
                        ? 'Ready for 1-Time Bind'
                        : 'Locked (Not Authorized)'}
                  </span>
                </div>

                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Authorize a 1-time biometric setup so the employee can bind their own Fingerprint / Face ID on their mobile device. No other phone can mark biometric attendance once locked.
                </p>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleAuthorizeBiometric('authorize')}
                    disabled={bioSaving}
                    className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition disabled:opacity-60"
                  >
                    <Fingerprint size={14} />
                    <span>
                      {faceBioEmployee.biometricEnrolledAt ? 'Reset & Re-Authorize Device' : 'Authorize Biometric Setup'}
                    </span>
                  </button>
                  {(faceBioEmployee.biometricEnrolledAt || faceBioEmployee.biometricSetupAllowed) && (
                    <button
                      type="button"
                      onClick={() => handleAuthorizeBiometric('revoke')}
                      disabled={bioSaving}
                      className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold flex items-center space-x-1 transition"
                    >
                      <Lock size={13} />
                      <span>Revoke</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </GenericModulePage>
  );
}

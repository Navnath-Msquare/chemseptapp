import React, { useState, useEffect } from 'react';
import GenericModulePage from '../../components/common/GenericModulePage';
import { 
  FileCheck, FileSpreadsheet, FileText, Check, Clock, AlertTriangle, 
  MessageSquare, X, Save, Download, Eye, Search, UploadCloud, 
  Trash2, Calendar, User, Briefcase, RefreshCw, CheckCircle2, AlertCircle
} from 'lucide-react';
import api from '../../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { exportToCSV, exportToPDF } from '../../utils/csvExport';

export default function DailyTaskSheets() {
  const { user, roleSlug, isOwner } = useAuth();
  const isManagerOrOwner = isOwner || roleSlug === 'OWNER' || roleSlug === 'MANAGER';

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedDate, setSelectedDate] = useState('');

  // Modals
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [selectedTaskDetails, setSelectedTaskDetails] = useState(null);
  const [reviewModalTask, setReviewModalTask] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('Approved');
  const [adminFeedback, setAdminFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Form State for Daily Work Sheet Submission
  const [formData, setFormData] = useState({
    employeeName: user?.name || '',
    taskDate: new Date().toISOString().split('T')[0],
    projectName: 'Plant Operations & Engineering',
    taskTitle: '',
    description: '',
    totalHours: 8,
    blockers: 'None',
    attachmentUrl: '',
    attachmentName: '',
    attachmentType: '',
    attachmentSize: '',
  });

  // Keep employee name updated if user profile loads
  useEffect(() => {
    if (user?.name && !formData.employeeName) {
      setFormData((prev) => ({ ...prev, employeeName: user.name }));
    }
  }, [user]);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const res = await api.get('/tasks');
      if (res.data?.success && res.data.data) {
        setTasks(res.data.data);
      }
    } catch (err) {
      console.warn('Task fetch error:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  // File Upload Handler (Excel: .xlsx, .xls, .csv or PDF: .pdf)
  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase();
    const validExts = ['pdf', 'xlsx', 'xls', 'csv'];

    if (!validExts.includes(ext)) {
      toast.error('Only Excel (.xlsx, .xls, .csv) or PDF (.pdf) files are allowed');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      toast.error('File size must be less than 15MB');
      return;
    }

    const fileType = ext === 'pdf' ? 'pdf' : (ext === 'csv' ? 'csv' : 'excel');
    const sizeString = file.size > 1024 * 1024 
      ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` 
      : `${Math.round(file.size / 1024)} KB`;

    const reader = new FileReader();
    reader.onload = (event) => {
      setFormData((prev) => ({
        ...prev,
        attachmentUrl: event.target.result,
        attachmentName: file.name,
        attachmentType: fileType,
        attachmentSize: sizeString,
      }));
      toast.success(`Attached ${file.name} successfully!`);
    };
    reader.readAsDataURL(file);
  };

  const removeAttachment = () => {
    setFormData((prev) => ({
      ...prev,
      attachmentUrl: '',
      attachmentName: '',
      attachmentType: '',
      attachmentSize: '',
    }));
  };

  // Submit Daily Work Sheet
  const handleSubmitTask = async (e) => {
    e.preventDefault();
    if (!formData.taskTitle.trim()) {
      return toast.error('Please enter the Task Title or Summary of work done');
    }

    try {
      setSubmitting(true);
      const payload = {
        employeeName: formData.employeeName || user?.name || 'Staff Member',
        taskDate: formData.taskDate,
        projectName: formData.projectName,
        taskTitle: formData.taskTitle,
        description: formData.description,
        totalHours: Number(formData.totalHours) || 8,
        blockers: formData.blockers || 'None',
        attachmentUrl: formData.attachmentUrl || null,
        attachmentName: formData.attachmentName || null,
        attachmentType: formData.attachmentType || null,
        attachmentSize: formData.attachmentSize || null,
      };

      const res = await api.post('/tasks', payload);
      if (res.data?.success) {
        toast.success('Daily Work Sheet & Attached Report submitted successfully!');
        setIsSubmitModalOpen(false);
        setFormData({
          employeeName: user?.name || '',
          taskDate: new Date().toISOString().split('T')[0],
          projectName: 'Plant Operations & Engineering',
          taskTitle: '',
          description: '',
          totalHours: 8,
          blockers: 'None',
          attachmentUrl: '',
          attachmentName: '',
          attachmentType: '',
          attachmentSize: '',
        });
        fetchTasks();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error submitting work sheet');
    } finally {
      setSubmitting(false);
    }
  };

  // Review & Approve / Request Revision (Manager & Owner Only)
  const handleReviewSubmit = async () => {
    if (!reviewModalTask) return;
    try {
      await api.patch(`/tasks/${reviewModalTask._id}/review`, {
        status: reviewStatus,
        adminFeedback: adminFeedback,
      });
      toast.success(`Work sheet marked as ${reviewStatus}!`);
      setReviewModalTask(null);
      setAdminFeedback('');
      fetchTasks();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update review status');
    }
  };

  // Download Attachment
  const handleDownload = (task) => {
    if (!task.attachmentUrl) {
      toast.error('No attachment available for this work sheet');
      return;
    }
    const link = document.createElement('a');
    link.href = task.attachmentUrl;
    link.download = task.attachmentName || `WorkSheet_${task.taskDate}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Downloading ${task.attachmentName || 'document'}...`);
  };

  // Filtering
  const filteredTasks = tasks.filter((t) => {
    const matchesSearch =
      (t.employeeName || t.employeeId?.displayName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.taskTitle || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.projectName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.submitterEmail || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = selectedStatus === 'All' || t.status === selectedStatus;

    let matchesDate = true;
    if (selectedDate) {
      const taskDateStr = new Date(t.taskDate).toISOString().split('T')[0];
      matchesDate = taskDateStr === selectedDate;
    }

    return matchesSearch && matchesStatus && matchesDate;
  });

  // Quick Stats
  const totalSubmitted = tasks.length;
  const pendingCount = tasks.filter((t) => t.status === 'Submitted').length;
  const approvedCount = tasks.filter((t) => t.status === 'Approved').length;
  const withAttachmentsCount = tasks.filter((t) => t.attachmentUrl).length;

  const handleExportCSV = () => {
    if (!filteredTasks.length) return toast.error('No tasks to export');
    const data = filteredTasks.map((t) => ({
      'Employee': t.employeeName || t.employeeId?.displayName || 'Staff Member',
      'Email': t.submitterEmail || t.employeeId?.officialEmail || '',
      'Date': new Date(t.taskDate).toLocaleDateString(),
      'Project': t.projectName,
      'Task Title': t.taskTitle,
      'Description': t.description || '',
      'Hours': `${t.totalHours} hrs`,
      'Blockers': t.blockers,
      'Attachment': t.attachmentName || 'None',
      'Status': t.status,
      'Manager Feedback': t.adminFeedback || '',
    }));
    exportToCSV(data, `ChemSepT_Daily_Work_Sheets_${new Date().toISOString().split('T')[0]}.csv`);
    toast.success('Task sheets exported to CSV!');
  };

  const handleExportPDF = () => {
    if (!filteredTasks.length) return toast.error('No tasks to export');
    const data = filteredTasks.map((t) => ({
      'Employee': t.employeeName || t.employeeId?.displayName || 'Staff Member',
      'Date': new Date(t.taskDate).toLocaleDateString(),
      'Project': t.projectName,
      'Task': t.taskTitle,
      'Hours': `${t.totalHours}h`,
      'Attachment': t.attachmentName || 'None',
      'Status': t.status,
    }));
    exportToPDF(
      data,
      isManagerOrOwner ? 'ChemSepT Engineering & Staff Work Management' : 'My Daily Work Summaries',
      `ChemSepT_Work_Sheets_${new Date().toISOString().split('T')[0]}.pdf`
    );
    toast.success('Task sheets exported to PDF!');
  };

  return (
    <GenericModulePage
      title={isManagerOrOwner ? "Work Management & Daily Task Sheets" : "My Daily Work Sheets"}
      category={isManagerOrOwner ? "Plant Operations & Workforce Execution" : "Personal Work Desk"}
      description={
        isManagerOrOwner
          ? "Central management review for all daily engineering work sheets, Excel & PDF activity reports submitted by plant employees and HR staff."
          : "Submit your daily engineering & operational work sheet along with your Excel (.xlsx, .xls, .csv) or PDF (.pdf) reports for Plant Manager and Owner review."
      }
      onExportCSV={handleExportCSV}
      onExportPDF={handleExportPDF}
      onAddNew={() => setIsSubmitModalOpen(true)}
      addNewLabel="+ Submit Daily Work Sheet"
    >
      <Toaster position="top-right" />

      {/* Stats Summary Cards for Manager & Owner */}
      {isManagerOrOwner && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Total Submitted</p>
              <p className="text-2xl font-extrabold text-gray-900 mt-1">{totalSubmitted}</p>
            </div>
            <div className="w-11 h-11 bg-blue-50 text-blue-700 rounded-xl flex items-center justify-center font-bold">
              <FileCheck size={22} />
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-amber-500 uppercase tracking-wider">Pending Review</p>
              <p className="text-2xl font-extrabold text-amber-600 mt-1">{pendingCount}</p>
            </div>
            <div className="w-11 h-11 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center font-bold">
              <Clock size={22} />
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-emerald-500 uppercase tracking-wider">Approved Sheets</p>
              <p className="text-2xl font-extrabold text-emerald-600 mt-1">{approvedCount}</p>
            </div>
            <div className="w-11 h-11 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center font-bold">
              <CheckCircle2 size={22} />
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-indigo-500 uppercase tracking-wider">With Excel/PDF Files</p>
              <p className="text-2xl font-extrabold text-indigo-600 mt-1">{withAttachmentsCount}</p>
            </div>
            <div className="w-11 h-11 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center font-bold">
              <FileSpreadsheet size={22} />
            </div>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3 mb-4">
        <div className="relative w-full md:w-80">
          <Search size={18} className="absolute left-3.5 top-2.5 text-gray-400" />
          <input
            type="text"
            placeholder={isManagerOrOwner ? "Search by employee, title, project..." : "Search my task sheets..."}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-xs bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0a192f]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs border border-gray-200 rounded-xl px-3 py-2 bg-gray-50 focus:bg-white focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Submitted">Pending (Submitted)</option>
            <option value="Approved">Approved</option>
            <option value="Needs Revision">Needs Revision</option>
          </select>

          {/* Date Filter */}
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="text-xs border border-gray-200 rounded-xl px-3 py-2 bg-gray-50 focus:bg-white focus:outline-none"
            title="Filter by work date"
          />

          {selectedDate && (
            <button
              onClick={() => setSelectedDate('')}
              className="px-2.5 py-1.5 text-xs text-gray-500 hover:text-red-600 border border-gray-200 rounded-xl bg-gray-50"
              title="Clear date filter"
            >
              Clear Date
            </button>
          )}

          <button
            onClick={fetchTasks}
            className="p-2 border border-gray-200 rounded-xl hover:bg-gray-100 text-gray-600 transition"
            title="Refresh database records"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-100 text-[11px] text-gray-500 font-bold uppercase tracking-wider">
                <th className="py-3.5 px-4">{isManagerOrOwner ? "Submitted By" : "Date"}</th>
                <th className="py-3.5 px-4">{isManagerOrOwner ? "Work Date" : "Project / Department"}</th>
                <th className="py-3.5 px-4">Work Deliverable & Summary</th>
                <th className="py-3.5 px-4 text-center">Hours</th>
                <th className="py-3.5 px-4">Attached Excel / PDF</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-center">
                  {isManagerOrOwner ? "Review & Action" : "Supervisor Feedback"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-gray-400">
                    <FileCheck size={36} className="mx-auto mb-2 text-gray-300" />
                    <p className="font-semibold text-sm">
                      {loading ? 'Fetching daily work sheets from MongoDB...' : 'No daily work sheets found.'}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      {isManagerOrOwner
                        ? 'When employees or HR staff submit their daily reports, they will be listed here for your review.'
                        : 'Click "+ Submit Daily Work Sheet" above to submit your daily activities and upload your report.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredTasks.map((t) => {
                  const submitterDisplayName = t.employeeName || t.employeeId?.displayName || 'Staff Member';
                  const submitterEmail = t.submitterEmail || t.employeeId?.officialEmail || '';
                  const roleTag = t.submitterRole || (t.employeeId ? 'EMPLOYEE' : 'STAFF');

                  return (
                    <tr key={t._id} className="hover:bg-blue-50/20 transition">
                      {/* Column 1: Submitter (for Manager/Owner) or Date (for Employee) */}
                      <td className="py-3.5 px-4">
                        {isManagerOrOwner ? (
                          <div className="flex items-center space-x-2.5">
                            <div className="w-8 h-8 rounded-xl bg-[#0a192f] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                              {submitterDisplayName[0]?.toUpperCase() || 'S'}
                            </div>
                            <div>
                              <div className="font-bold text-gray-900 flex items-center space-x-1.5">
                                <span>{submitterDisplayName}</span>
                                <span className={`text-[9px] px-1.5 py-0.2 rounded font-mono uppercase ${
                                  roleTag === 'HR_ADMIN' 
                                    ? 'bg-purple-100 text-purple-800' 
                                    : 'bg-blue-100 text-blue-800'
                                }`}>
                                  {roleTag === 'HR_ADMIN' ? 'HR Admin' : 'Employee'}
                                </span>
                              </div>
                              <div className="text-[11px] text-gray-400 font-mono">{submitterEmail}</div>
                            </div>
                          </div>
                        ) : (
                          <div className="font-bold text-gray-900">
                            {new Date(t.taskDate).toLocaleDateString('en-GB', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </div>
                        )}
                      </td>

                      {/* Column 2: Date (for Manager/Owner) or Project (for Employee) */}
                      <td className="py-3.5 px-4">
                        {isManagerOrOwner ? (
                          <div className="font-semibold text-gray-700">
                            {new Date(t.taskDate).toLocaleDateString('en-GB', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </div>
                        ) : (
                          <div>
                            <span className="font-semibold text-gray-800">{t.projectName}</span>
                          </div>
                        )}
                      </td>

                      {/* Column 3: Work Deliverable & Summary */}
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-bold text-gray-900 line-clamp-1">{t.taskTitle}</div>
                        {t.description && (
                          <div className="text-[11px] text-gray-500 line-clamp-1 mt-0.5">{t.description}</div>
                        )}
                        {isManagerOrOwner && (
                          <div className="text-[10px] text-blue-700 font-medium mt-0.5">{t.projectName}</div>
                        )}
                      </td>

                      {/* Column 4: Hours */}
                      <td className="py-3.5 px-4 text-center font-bold font-mono text-gray-800">
                        {t.totalHours} hrs
                      </td>

                      {/* Column 5: Attached Excel / PDF File */}
                      <td className="py-3.5 px-4">
                        {t.attachmentUrl ? (
                          <div className="inline-flex items-center space-x-1.5">
                            <button
                              type="button"
                              onClick={() => handleDownload(t)}
                              className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-xl text-xs font-semibold border transition cursor-pointer shadow-xs ${
                                t.attachmentType === 'pdf'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              }`}
                              title={`Download ${t.attachmentName}`}
                            >
                              {t.attachmentType === 'pdf' ? (
                                <FileText size={14} className="text-rose-600 shrink-0" />
                              ) : (
                                <FileSpreadsheet size={14} className="text-emerald-600 shrink-0" />
                              )}
                              <span className="max-w-[130px] truncate">{t.attachmentName || 'Report'}</span>
                              <Download size={12} className="opacity-70 ml-1" />
                            </button>
                            {t.attachmentSize && (
                              <span className="text-[10px] text-gray-400 font-mono">{t.attachmentSize}</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-400 text-[11px] italic">No file attached</span>
                        )}
                      </td>

                      {/* Column 6: Status */}
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            t.status === 'Approved'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : t.status === 'Submitted'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {t.status === 'Submitted' ? 'Pending Review' : t.status}
                        </span>
                      </td>

                      {/* Column 7: Actions */}
                      <td className="py-3.5 px-4 text-center">
                        {isManagerOrOwner ? (
                          <div className="flex items-center justify-center space-x-1.5">
                            {/* View Full Sheet Modal */}
                            <button
                              type="button"
                              onClick={() => setSelectedTaskDetails(t)}
                              className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 transition"
                              title="View Full Task Sheet"
                            >
                              <Eye size={14} />
                            </button>

                            {/* Review Button */}
                            <button
                              type="button"
                              onClick={() => {
                                setReviewModalTask(t);
                                setReviewStatus(t.status === 'Submitted' ? 'Approved' : t.status);
                                setAdminFeedback(t.adminFeedback || '');
                              }}
                              className="px-2.5 py-1 bg-[#0a192f] hover:bg-[#112a45] text-white rounded-lg font-bold text-xs shadow-xs transition"
                              title="Review / Approve Task Sheet"
                            >
                              Review
                            </button>
                          </div>
                        ) : (
                          <div className="text-center">
                            {t.adminFeedback ? (
                              <span className="text-gray-700 text-xs italic font-medium">"{t.adminFeedback}"</span>
                            ) : (
                              <span className="text-gray-400 text-[11px]">{t.status === 'Approved' ? 'Approved' : 'Awaiting review'}</span>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: SUBMIT DAILY WORK SHEET */}
      {isSubmitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-gray-100 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-base font-bold text-gray-800">+ Submit Daily Work Sheet</h3>
                <p className="text-xs text-gray-400">
                  Visible exclusively to Plant Operations Manager and Company Owner
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSubmitModalOpen(false)}
                className="p-1.5 rounded-xl text-gray-400 hover:bg-gray-100 transition"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitTask} className="mt-4 space-y-4">
              {/* Employee Name & Date */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                    Employee / Submitter Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.employeeName}
                    onChange={(e) => setFormData({ ...formData, employeeName: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-[#0a192f]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                    Work Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.taskDate}
                    onChange={(e) => setFormData({ ...formData, taskDate: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                  />
                </div>
              </div>

              {/* Project / Unit & Total Hours */}
              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                    Project / Department / Plant Unit *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Hexane Column Maintenance / MIDC Operations"
                    value={formData.projectName}
                    onChange={(e) => setFormData({ ...formData, projectName: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                    Hours Worked *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="24"
                    required
                    value={formData.totalHours}
                    onChange={(e) => setFormData({ ...formData, totalHours: e.target.value })}
                    className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white font-mono"
                  />
                </div>
              </div>

              {/* Task Title / Key Deliverable */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                  Task Title / Key Output *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chemical Process Simulation & Maintenance Verification"
                  value={formData.taskTitle}
                  onChange={(e) => setFormData({ ...formData, taskTitle: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-[#0a192f]"
                />
              </div>

              {/* Description / Summary */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                  Work Summary / Activities Completed
                </label>
                <textarea
                  rows="3"
                  placeholder="Briefly describe what was accomplished today, equipment serviced, readings logged, etc."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                ></textarea>
              </div>

              {/* Excel / PDF Attachment Upload */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-800 flex items-center space-x-1.5">
                    <UploadCloud size={16} className="text-blue-600" />
                    <span>Upload Daily Report (Excel / PDF)</span>
                  </span>
                  <span className="text-[10px] text-gray-400 font-medium">.xlsx, .xls, .csv, .pdf (Max 15MB)</span>
                </div>

                {formData.attachmentUrl ? (
                  <div className="flex items-center justify-between p-3 bg-white border border-blue-200 rounded-xl shadow-xs">
                    <div className="flex items-center space-x-2.5 overflow-hidden">
                      {formData.attachmentType === 'pdf' ? (
                        <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
                          <FileText size={18} />
                        </div>
                      ) : (
                        <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                          <FileSpreadsheet size={18} />
                        </div>
                      )}
                      <div className="truncate">
                        <p className="text-xs font-bold text-gray-800 truncate">{formData.attachmentName}</p>
                        <p className="text-[10px] text-gray-400 font-mono uppercase">
                          {formData.attachmentType} • {formData.attachmentSize}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={removeAttachment}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition"
                      title="Remove attachment"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-gray-300 hover:border-blue-500 rounded-2xl bg-white cursor-pointer transition">
                    <UploadCloud size={28} className="text-gray-400 mb-1" />
                    <span className="text-xs font-bold text-blue-700">Click to upload Excel or PDF document</span>
                    <span className="text-[10px] text-gray-400 mt-0.5">Supports spreadsheets and formal PDF work logs</span>
                    <input
                      type="file"
                      accept=".pdf,.xlsx,.xls,.csv"
                      className="hidden"
                      onChange={handleFileSelect}
                    />
                  </label>
                )}
              </div>

              {/* Blockers / Dependencies */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                  Blockers / Delays / Required Support
                </label>
                <input
                  type="text"
                  placeholder="None (or state pending spare parts, raw material shortages)"
                  value={formData.blockers}
                  onChange={(e) => setFormData({ ...formData, blockers: e.target.value })}
                  className="w-full text-xs p-2.5 border rounded-xl bg-gray-50 focus:bg-white"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsSubmitModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center space-x-1.5 px-5 py-2 text-xs font-bold text-white bg-[#0a192f] hover:bg-[#112a45] rounded-xl shadow-xs transition disabled:opacity-50"
                >
                  <Save size={14} />
                  <span>{submitting ? 'Submitting...' : 'Submit Work Sheet'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: REVIEW / APPROVE MODAL (MANAGER & OWNER) */}
      {reviewModalTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-base font-bold text-gray-800">Review Work Sheet</h3>
                <p className="text-xs text-gray-400">
                  {reviewModalTask.employeeName || reviewModalTask.employeeId?.displayName} • {new Date(reviewModalTask.taskDate).toLocaleDateString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewModalTask(null)}
                className="p-1.5 rounded-xl text-gray-400 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs">
              <div>
                <p className="text-gray-400 font-bold uppercase text-[10px]">Deliverable Title</p>
                <p className="font-bold text-gray-900 text-sm mt-0.5">{reviewModalTask.taskTitle}</p>
                <p className="text-gray-500 mt-1">{reviewModalTask.description}</p>
              </div>

              {reviewModalTask.attachmentUrl && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {reviewModalTask.attachmentType === 'pdf' ? (
                      <FileText size={16} className="text-rose-600" />
                    ) : (
                      <FileSpreadsheet size={16} className="text-emerald-600" />
                    )}
                    <span className="font-bold text-gray-800 truncate max-w-[200px]">{reviewModalTask.attachmentName}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownload(reviewModalTask)}
                    className="p-1.5 text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition"
                    title="Download attached file"
                  >
                    <Download size={14} />
                  </button>
                </div>
              )}

              <div>
                <label className="block text-gray-700 font-bold uppercase text-[10px] mb-1.5">
                  Approval Decision
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setReviewStatus('Approved')}
                    className={`py-2 px-3 rounded-xl font-bold border transition flex items-center justify-center space-x-1.5 ${
                      reviewStatus === 'Approved'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <Check size={14} />
                    <span>Approve Work</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewStatus('Needs Revision')}
                    className={`py-2 px-3 rounded-xl font-bold border transition flex items-center justify-center space-x-1.5 ${
                      reviewStatus === 'Needs Revision'
                        ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                        : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <AlertTriangle size={14} />
                    <span>Needs Revision</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-bold uppercase text-[10px] mb-1">
                  Manager Feedback / Instructions
                </label>
                <textarea
                  rows="3"
                  placeholder="Provide approval comments, adjustments, or next steps..."
                  value={adminFeedback}
                  onChange={(e) => setAdminFeedback(e.target.value)}
                  className="w-full p-2.5 border rounded-xl bg-gray-50 focus:bg-white text-xs"
                ></textarea>
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setReviewModalTask(null)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleReviewSubmit}
                  className="px-5 py-2 text-xs font-bold text-white bg-[#0a192f] hover:bg-[#112a45] rounded-xl shadow-xs transition"
                >
                  Save Decision
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: VIEW TASK SHEET DETAILS */}
      {selectedTaskDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-gray-100">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-[#0a192f] text-white flex items-center justify-center font-bold text-sm shadow-xs">
                  {(selectedTaskDetails.employeeName || selectedTaskDetails.employeeId?.displayName || 'S')[0]}
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">
                    {selectedTaskDetails.employeeName || selectedTaskDetails.employeeId?.displayName}
                  </h3>
                  <p className="text-xs text-gray-400 font-mono">
                    {selectedTaskDetails.submitterEmail || selectedTaskDetails.employeeId?.officialEmail}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTaskDetails(null)}
                className="p-1.5 rounded-xl text-gray-400 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 bg-gray-50 rounded-2xl border border-gray-100">
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400">Date</span>
                  <p className="font-bold text-gray-800 mt-0.5">
                    {new Date(selectedTaskDetails.taskDate).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400">Hours Logged</span>
                  <p className="font-bold text-gray-800 mt-0.5">{selectedTaskDetails.totalHours} hrs</p>
                </div>
                <div className="col-span-2">
                  <span className="text-[10px] uppercase font-bold text-gray-400">Project / Unit</span>
                  <p className="font-bold text-gray-800 mt-0.5">{selectedTaskDetails.projectName}</p>
                </div>
              </div>

              <div>
                <span className="text-[10px] uppercase font-bold text-gray-400">Task Title</span>
                <p className="font-bold text-gray-900 text-sm mt-0.5">{selectedTaskDetails.taskTitle}</p>
              </div>

              {selectedTaskDetails.description && (
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400">Work Description</span>
                  <p className="text-gray-700 bg-slate-50 p-3 rounded-xl border border-slate-100 mt-1 leading-relaxed whitespace-pre-wrap">
                    {selectedTaskDetails.description}
                  </p>
                </div>
              )}

              {selectedTaskDetails.attachmentUrl && (
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">Attached Report File</span>
                  <div className="flex items-center justify-between p-3 bg-blue-50/60 border border-blue-200 rounded-2xl">
                    <div className="flex items-center space-x-2.5 truncate">
                      {selectedTaskDetails.attachmentType === 'pdf' ? (
                        <FileText size={20} className="text-rose-600 shrink-0" />
                      ) : (
                        <FileSpreadsheet size={20} className="text-emerald-600 shrink-0" />
                      )}
                      <div className="truncate">
                        <p className="font-bold text-gray-900 text-xs truncate">{selectedTaskDetails.attachmentName}</p>
                        <p className="text-[10px] text-gray-500 uppercase">{selectedTaskDetails.attachmentType} • {selectedTaskDetails.attachmentSize}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownload(selectedTaskDetails)}
                      className="flex items-center space-x-1 px-3 py-1.5 bg-[#0a192f] hover:bg-[#112a45] text-white rounded-xl text-xs font-bold shadow-xs transition"
                    >
                      <Download size={13} />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              )}

              {selectedTaskDetails.blockers && selectedTaskDetails.blockers !== 'None' && (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
                  <span className="text-[10px] uppercase font-bold text-amber-800 block">Reported Blockers</span>
                  <p className="text-amber-900 font-medium mt-0.5">{selectedTaskDetails.blockers}</p>
                </div>
              )}

              {selectedTaskDetails.adminFeedback && (
                <div className="p-3 bg-blue-50 rounded-xl border border-blue-200">
                  <span className="text-[10px] uppercase font-bold text-blue-800 block">Supervisor Feedback</span>
                  <p className="text-blue-900 font-medium mt-0.5">{selectedTaskDetails.adminFeedback}</p>
                </div>
              )}

              <div className="flex justify-end pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setSelectedTaskDetails(null)}
                  className="px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100 rounded-xl"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </GenericModulePage>
  );
}

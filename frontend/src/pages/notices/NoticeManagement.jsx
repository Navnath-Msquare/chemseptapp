import React, { useState, useEffect } from 'react';
import { 
  Megaphone, Plus, Search, Filter, Calendar, 
  Trash2, Edit, CheckCircle2, XCircle, Eye, 
  FileText, Download, ShieldAlert, Paperclip, X
} from 'lucide-react';
import api from '../../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

export default function NoticeManagement() {
  const { user, isOwner, isManager, isHrAdmin, isEmployee } = useAuth();
  // Owner, Manager, and Admin HR have notice upload/management authorization
  const canManageNotices = isOwner || isManager || isHrAdmin;

  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  
  // Create / Edit modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // 'create' | 'edit'
  const [currentNotice, setCurrentNotice] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form fields
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('ANNOUNCEMENT');
  const [priority, setPriority] = useState('MEDIUM');
  const [targetAudience, setTargetAudience] = useState('ALL');
  const [publishImmediately, setPublishImmediately] = useState(true);
  const [selectedFile, setSelectedFile] = useState(null);

  const fetchNotices = async () => {
    try {
      const res = await api.get('/notices');
      if (res.data?.success) {
        setNotices(res.data.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load company notices');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotices();
  }, []);

  const openCreateModal = () => {
    setModalMode('create');
    setCurrentNotice(null);
    setTitle('');
    setContent('');
    setCategory('ANNOUNCEMENT');
    setPriority('MEDIUM');
    setTargetAudience('ALL');
    setPublishImmediately(true);
    setSelectedFile(null);
    setIsModalOpen(true);
  };

  const handleSaveNotice = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast.error('Title and content are required.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('content', content);
      formData.append('category', category);
      formData.append('priority', priority);
      formData.append('targetAudience', targetAudience);
      formData.append('publish', publishImmediately ? 'true' : 'false');
      if (selectedFile) {
        formData.append('attachment', selectedFile);
      }

      if (modalMode === 'create') {
        const res = await api.post('/notices', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success(res.data?.message || 'Notice created successfully!');
      } else {
        const res = await api.put(`/notices/${currentNotice._id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success(res.data?.message || 'Notice updated successfully!');
      }

      setIsModalOpen(false);
      fetchNotices();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save notice');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePublish = async (notice) => {
    const action = notice.isPublished ? 'unpublish' : 'publish';
    try {
      const res = await api.patch(`/notices/${notice._id}/publish`, {
        publish: !notice.isPublished,
      });
      toast.success(res.data?.message || `Notice ${action}ed`);
      fetchNotices();
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action} notice`);
    }
  };

  const handleDeleteNotice = async (id) => {
    if (!window.confirm('Are you sure you want to delete this notice?')) return;
    try {
      const res = await api.delete(`/notices/${id}`);
      toast.success(res.data?.message || 'Notice deleted');
      fetchNotices();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete notice');
    }
  };

  const filteredNotices = notices.filter((n) => {
    const matchesCategory = categoryFilter === 'ALL' || n.category === categoryFilter;
    const matchesSearch = 
      n.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.content?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <Toaster position="top-right" />

      {/* Header with Role Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Megaphone size={24} />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-gray-900">Company Notice Board</h1>
              {canManageNotices && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase">
                  Publisher Authorized
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500">
              Official circulars, plant advisories, policy updates, and corporate communications
            </p>
          </div>
        </div>

        {canManageNotices && (
          <button
            onClick={openCreateModal}
            className="mt-4 md:mt-0 flex items-center space-x-1.5 px-4 py-2.5 bg-[#0a192f] hover:bg-[#112a45] text-white text-xs font-bold rounded-xl shadow-md transition cursor-pointer"
          >
            <Plus size={16} />
            <span>Upload & Publish Notice</span>
          </button>
        )}
      </div>

      {/* Info Banner for Employees */}
      {isEmployee && (
        <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl flex items-center space-x-2.5 text-blue-900 text-xs">
          <Megaphone size={16} className="shrink-0 text-blue-600" />
          <span>
            <strong>Employee Notice Desk:</strong> All official notices and attachments published by Management (Owner, Manager, and Admin HR) are visible here for your reference.
          </span>
        </div>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
        <div className="relative w-full sm:w-80">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
            <Search size={16} />
          </span>
          <input
            type="text"
            placeholder="Search notices by keyword..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {['ALL', 'ANNOUNCEMENT', 'POLICY', 'HOLIDAY', 'URGENT', 'GENERAL'].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition shrink-0 ${
                categoryFilter === cat
                  ? 'bg-[#163B67] text-white shadow'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Notice List */}
      {loading ? (
        <div className="text-center py-12">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          <p className="text-xs text-gray-500">Loading notices...</p>
        </div>
      ) : filteredNotices.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredNotices.map((notice) => (
            <div
              key={notice._id}
              className={`bg-white rounded-2xl border p-5 shadow-sm transition hover:shadow-md flex flex-col justify-between ${
                notice.priority === 'URGENT' ? 'border-rose-200 bg-rose-50/20' : 'border-gray-100'
              }`}
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                        notice.category === 'URGENT'
                          ? 'bg-rose-100 text-rose-700'
                          : notice.category === 'POLICY'
                          ? 'bg-purple-100 text-purple-700'
                          : notice.category === 'HOLIDAY'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {notice.category}
                    </span>
                    {notice.isPublished ? (
                      <span className="text-[10px] font-bold text-emerald-600 flex items-center space-x-1">
                        <CheckCircle2 size={12} />
                        <span>Published</span>
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-gray-400 flex items-center space-x-1">
                        <XCircle size={12} />
                        <span>Draft</span>
                      </span>
                    )}
                  </div>

                  <span className="text-[10px] text-gray-400">
                    {new Date(notice.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-gray-900 mt-2">{notice.title}</h3>
                <p className="text-xs text-gray-600 mt-1 whitespace-pre-line line-clamp-4">
                  {notice.content || notice.description}
                </p>

                {(notice.attachment || notice.attachmentUrl) && (
                  <div className="mt-3">
                    <a
                      href={notice.attachmentUrl || `${api.defaults.baseURL.replace('/api/v1', '')}${notice.attachment}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
                    >
                      <Paperclip size={12} />
                      <span>{notice.fileName || notice.attachmentName || 'Download Attachment'}</span>
                      <Download size={12} className="ml-1 text-slate-400" />
                    </a>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <span className="text-[11px]">
                  Author: <strong className="text-gray-700">{notice.authorName || notice.publishedBy?.name || notice.createdBy?.name || 'ChemSepT Management'}</strong>
                </span>

                {canManageNotices && (
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleTogglePublish(notice)}
                      className={`text-[11px] font-bold px-2 py-0.5 rounded transition ${
                        notice.isPublished
                          ? 'text-amber-700 hover:bg-amber-50'
                          : 'text-emerald-700 hover:bg-emerald-50'
                      }`}
                    >
                      {notice.isPublished ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      onClick={() => handleDeleteNotice(notice._id)}
                      className="text-gray-400 hover:text-rose-600 p-1 rounded"
                      title="Delete notice"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 text-gray-400 text-xs">
          No notices found matching the selected filters.
        </div>
      )}

      {/* Create / Edit Notice Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X size={20} />
            </button>

            <h3 className="text-base font-bold text-gray-900 mb-1">
              {modalMode === 'create' ? 'Create Official Company Notice' : 'Edit Notice'}
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              Broadcast announcements to plant staff and departments.
            </p>

            <form onSubmit={handleSaveNotice} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 uppercase mb-1">Notice Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Annual Plant Maintenance Schedule"
                  required
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 uppercase mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="ANNOUNCEMENT">Announcement</option>
                    <option value="POLICY">Policy</option>
                    <option value="HOLIDAY">Holiday</option>
                    <option value="URGENT">Urgent Alert</option>
                    <option value="GENERAL">General</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 uppercase mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 uppercase mb-1">Target Audience</label>
                <select
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="ALL">All Company Employees</option>
                  <option value="MANAGEMENT_ONLY">Management Only</option>
                  <option value="SHOP_FLOOR">Shop Floor / Operations Only</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-gray-700 uppercase mb-1">Notice Body</label>
                <textarea
                  rows={4}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Provide detailed instructions, effective dates, or circular contents..."
                  required
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 uppercase mb-1">Attachment (Optional: PDF, PNG, JPG)</label>
                <input
                  type="file"
                  onChange={(e) => setSelectedFile(e.target.files[0])}
                  className="w-full text-xs text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="publishNow"
                  checked={publishImmediately}
                  onChange={(e) => setPublishImmediately(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="publishNow" className="font-semibold text-gray-700 cursor-pointer">
                  Publish notice immediately to portal & trigger notification
                </label>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#0a192f] hover:bg-[#112a45] text-white text-xs font-bold rounded-lg shadow disabled:opacity-50"
                >
                  {submitting ? 'Broadcasting...' : 'Save & Publish Notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


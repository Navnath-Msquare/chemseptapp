import { Document } from '../models/Document.model.js';
import { Notification } from '../models/Notification.model.js';
import { AuditLog } from '../models/AuditLog.model.js';
import { ApiResponse } from '../utils/apiResponse.js';

// Documents
export const getDocuments = async (req, res) => {
  try {
    const docs = await Document.find({ companyId: req.user.companyId })
      .populate('uploadedBy', 'name email');
    return ApiResponse.success(res, 'Documents fetched', docs);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const uploadDocument = async (req, res) => {
  try {
    if (!req.file) {
      return ApiResponse.error(res, 'Please attach a document file', [], 400);
    }
    const doc = await Document.create({
      companyId: req.user.companyId,
      docCode: req.body.docCode || `DOC-${Date.now().toString().slice(-4)}`,
      title: req.body.title || req.file.originalname,
      category: req.body.category || 'Certifications',
      fileName: req.file.originalname,
      filePath: req.file.path,
      fileSize: `${(req.file.size / (1024 * 1024)).toFixed(2)} MB`,
      mimeType: req.file.mimetype,
      accessLevel: req.body.accessLevel || 'All Employees',
      uploadedBy: req.user.id,
    });
    return ApiResponse.success(res, 'Document uploaded successfully', doc, null, 201);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

// Notifications
export const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({
      companyId: req.user.companyId,
      $or: [{ userId: req.user.id }, { userId: null }],
    }).sort({ createdAt: -1 });
    return ApiResponse.success(res, 'Notifications fetched', notifications);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

// Audit Logs (Immutable, Read-Only)
export const getAuditLogs = async (req, res) => {
  try {
    const logs = await AuditLog.find({ companyId: req.user.companyId })
      .sort({ createdAt: -1 })
      .limit(100);
    return ApiResponse.success(res, 'Audit logs fetched', logs);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};


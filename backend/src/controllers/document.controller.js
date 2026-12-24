import path from 'path';
import fs from 'fs';
import { Document } from '../models/Document.model.js';
import { Notification } from '../models/Notification.model.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { logAudit } from '../services/auditLog.service.js';

export const uploadDocument = async (req, res) => {
  try {
    const { companyId, id: userId, name: userName, roleSlug } = req.user;

    if (!req.file) {
      return ApiResponse.error(res, 'Please attach a document file (PDF, JPG, JPEG, or PNG)', [], 400);
    }

    const {
      title,
      description = '',
      category = 'General',
      visibility = 'ALL_EMPLOYEES',
      publishStatus = 'Published',
    } = req.body;

    if (!title) {
      return ApiResponse.error(res, 'Document title is required', [], 400);
    }

    const docCode = 'DOC-' + Math.floor(1000 + Math.random() * 9000);
    const fileStoragePath = req.file.path; // Internal path
    const fileType = req.file.mimetype;
    const fileSize = req.file.size;

    const doc = await Document.create({
      companyId,
      docCode,
      title,
      description,
      category,
      fileName: req.file.filename,
      originalName: req.file.originalname,
      fileStoragePath,
      fileType,
      mimeType: fileType,
      fileSize,
      fileSizeBytes: fileSize,
      visibility,
      publishStatus,
      targetAudience: visibility,
      uploadedBy: userId,
      uploaderName: userName,
    });

    // CRITICAL REQUIREMENT: When published to ALL_EMPLOYEES, generate notification for employees
    if (doc.publishStatus === 'Published' && doc.visibility === 'ALL_EMPLOYEES') {
      await Notification.create({
        companyId,
        title: `📄 New Company Document: ${doc.title}`,
        message: `${userName} published a new ${doc.category} document (${doc.originalName || doc.title}). Click to download and review.`,
        type: 'info',
        module: 'document',
        recordId: doc._id,
        targetAudience: 'ALL_EMPLOYEES',
      });
    }

    await logAudit({
      companyId,
      userId,
      userName,
      action: 'DOCUMENT_UPLOAD',
      module: 'document',
      recordId: doc._id,
      newValue: { title: doc.title, category: doc.category, visibility: doc.visibility, fileName: doc.fileName },
      req,
    });

    return ApiResponse.success(res, 'Document uploaded and published successfully', doc, 201);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const getDocuments = async (req, res) => {
  try {
    const { companyId, roleSlug } = req.user;
    const { category, search, visibility, page = 1, limit = 50 } = req.query;

    const query = { companyId };

    // Employee visibility filter: Employees only see Published shared documents
    if (roleSlug === 'EMPLOYEE') {
      query.publishStatus = 'Published';
      query.visibility = 'ALL_EMPLOYEES';
    } else if (roleSlug === 'HR_ADMIN') {
      // HR Admin sees ALL_EMPLOYEES and HR_ONLY documents
      query.visibility = { $in: ['ALL_EMPLOYEES', 'HR_ONLY', 'Management Only', 'All Employees'] };
    }

    if (category) query.category = category;
    if (visibility) query.visibility = visibility;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { docCode: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [docs, total] = await Promise.all([
      Document.find(query)
        .populate('uploadedBy', 'name email roleName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Document.countDocuments(query),
    ]);

    return ApiResponse.success(res, 'Company documents fetched successfully', docs, {
      total,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const getDocumentById = async (req, res) => {
  try {
    const { companyId, roleSlug } = req.user;
    const doc = await Document.findOne({ _id: req.params.id, companyId }).populate('uploadedBy', 'name email');

    if (!doc) {
      return ApiResponse.error(res, 'Document not found', [], 404);
    }

    // Role visibility validation
    if (roleSlug === 'EMPLOYEE' && (doc.visibility !== 'ALL_EMPLOYEES' || doc.publishStatus !== 'Published')) {
      return ApiResponse.error(res, 'Forbidden: You do not have permission to view this document', [], 403);
    }

    return ApiResponse.success(res, 'Document fetched successfully', doc);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

/**
 * SECURE FILE DOWNLOAD ENDPOINT
 * Never exposes local server file paths. Streams file securely with proper headers.
 */
export const downloadDocument = async (req, res) => {
  try {
    const { companyId, roleSlug, id: userId, name: userName } = req.user;
    const doc = await Document.findOne({ _id: req.params.id, companyId }).select('+fileStoragePath');

    if (!doc) {
      return ApiResponse.error(res, 'Document not found', [], 404);
    }

    // Employee permission check
    if (roleSlug === 'EMPLOYEE' && (doc.visibility !== 'ALL_EMPLOYEES' || doc.publishStatus !== 'Published')) {
      return ApiResponse.error(res, 'Forbidden: Restricted document access', [], 403);
    }

    const filePath = doc.fileStoragePath || path.join('uploads', 'documents', doc.fileName);
    if (!fs.existsSync(filePath)) {
      return ApiResponse.error(res, 'File asset not found on storage cluster', [], 404);
    }

    doc.downloadCount = (doc.downloadCount || 0) + 1;
    await doc.save();

    await logAudit({
      companyId,
      userId,
      userName,
      action: 'DOCUMENT_DOWNLOAD',
      module: 'document',
      recordId: doc._id,
      req,
    });

    res.setHeader('Content-Type', doc.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${doc.originalName || doc.fileName}"`);
    return res.sendFile(path.resolve(filePath));
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const updateDocument = async (req, res) => {
  try {
    const { companyId, id: userId, name: userName, roleSlug } = req.user;
    const doc = await Document.findOne({ _id: req.params.id, companyId });

    if (!doc) {
      return ApiResponse.error(res, 'Document not found', [], 404);
    }

    // Employees cannot edit documents
    if (roleSlug === 'EMPLOYEE') {
      return ApiResponse.error(res, 'Forbidden: Employees cannot modify company documents', [], 403);
    }

    // HR Admin can only edit own documents unless granted company-wide
    if (roleSlug === 'HR_ADMIN' && doc.uploadedBy.toString() !== userId.toString()) {
      return ApiResponse.error(res, 'Forbidden: HR Admin can only edit documents uploaded by their account', [], 403);
    }

    const previousValue = { ...doc.toObject() };
    Object.assign(doc, req.body);
    await doc.save();

    await logAudit({
      companyId,
      userId,
      userName,
      action: 'DOCUMENT_UPDATE',
      module: 'document',
      recordId: doc._id,
      previousValue,
      newValue: doc.toObject(),
      req,
    });

    return ApiResponse.success(res, 'Document updated successfully', doc);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const deleteDocument = async (req, res) => {
  try {
    const { companyId, id: userId, name: userName, roleSlug } = req.user;
    const doc = await Document.findOne({ _id: req.params.id, companyId }).select('+fileStoragePath');

    if (!doc) {
      return ApiResponse.error(res, 'Document not found', [], 404);
    }

    if (roleSlug === 'EMPLOYEE') {
      return ApiResponse.error(res, 'Forbidden: Employees cannot delete company documents', [], 403);
    }

    if (roleSlug === 'HR_ADMIN' && doc.uploadedBy.toString() !== userId.toString()) {
      return ApiResponse.error(res, 'Forbidden: HR Admin can only delete documents uploaded by their account', [], 403);
    }

    if (doc.fileStoragePath && fs.existsSync(doc.fileStoragePath)) {
      try {
        fs.unlinkSync(doc.fileStoragePath);
      } catch (e) {
        console.warn('Storage cleanup warning:', e.message);
      }
    }

    await Document.findByIdAndDelete(doc._id);

    await logAudit({
      companyId,
      userId,
      userName,
      action: 'DOCUMENT_DELETE',
      module: 'document',
      recordId: doc._id,
      previousValue: doc.toObject(),
      req,
    });

    return ApiResponse.success(res, 'Document deleted successfully');
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};


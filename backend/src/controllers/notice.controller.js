import { Notice } from '../models/Notice.model.js';
import { Notification } from '../models/Notification.model.js';
import { Employee } from '../models/Employee.model.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { logAudit } from '../services/auditLog.service.js';

export const createNotice = async (req, res) => {
  try {
    const { companyId, id: userId, name: authorName, roleSlug } = req.user;

    // Rule: Owner, Manager, and Admin HR can upload/create notices. Regular employees cannot.
    if (roleSlug === 'EMPLOYEE') {
      return ApiResponse.error(res, 'Forbidden: Employees cannot create notices. Only Owner, Manager, and Admin HR can upload notices.', [], 403);
    }

    const {
      title,
      description,
      content,
      category = 'General',
      targetAudience = 'ALL_EMPLOYEES',
      targetDepartments,
      targetEmployees,
      expiryDate,
      isPublished = true,
      publish,
    } = req.body;

    const noticeBody = description || content;
    if (!title || !noticeBody) {
      return ApiResponse.error(res, 'Notice title and content are required', [], 400);
    }

    let attachment = null;
    let attachmentType = null;
    let fileName = null;
    let fileSize = 0;

    if (req.file) {
      attachment = `/uploads/notices/${req.file.filename}`;
      attachmentType = req.file.mimetype;
      fileName = req.file.originalname;
      fileSize = req.file.size;
    }

    const shouldPublish = publish !== undefined ? (publish === 'true' || publish === true) : Boolean(isPublished);

    const notice = await Notice.create({
      companyId,
      title,
      description: noticeBody,
      content: noticeBody,
      category,
      attachment,
      attachmentType,
      fileName,
      fileSize,
      createdBy: userId,
      authorName: authorName || 'ChemSepT Management',
      targetAudience,
      targetDepartments: targetDepartments ? (Array.isArray(targetDepartments) ? targetDepartments : [targetDepartments]) : [],
      targetEmployees: targetEmployees ? (Array.isArray(targetEmployees) ? targetEmployees : [targetEmployees]) : [],
      publishDate: new Date(),
      expiryDate: expiryDate ? new Date(expiryDate) : null,
      status: shouldPublish ? 'Published' : 'Draft',
      isPublished: shouldPublish,
    });

    // If published to ALL_EMPLOYEES, dispatch broadcast notifications
    if (notice.isPublished) {
      await Notification.create({
        companyId,
        title: `📢 New Company Notice: ${notice.title}`,
        message: notice.description.substring(0, 150) + (notice.description.length > 150 ? '...' : ''),
        type: 'info',
        module: 'notice',
        recordId: notice._id,
        targetAudience: 'ALL_EMPLOYEES',
      });
    }

    await logAudit({
      companyId,
      userId,
      userName: authorName,
      action: 'NOTICE_CREATE',
      module: 'notice',
      recordId: notice._id,
      newValue: notice.toObject(),
      req,
    });

    return ApiResponse.success(res, 'Company notice created successfully', notice, 201);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const getNotices = async (req, res) => {
  try {
    const { companyId, roleSlug } = req.user;
    const { category, status, search, page = 1, limit = 50 } = req.query;

    const query = { companyId };
    
    // Regular employees see all published notices
    if (roleSlug === 'EMPLOYEE') {
      query.isPublished = true;
    }

    if (category && category !== 'ALL') {
      query.category = new RegExp(`^${category}$`, 'i');
    }
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [notices, total] = await Promise.all([
      Notice.find(query)
        .populate('createdBy', 'name email roleName')
        .sort({ publishDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Notice.countDocuments(query),
    ]);

    return ApiResponse.success(res, 'Notices fetched successfully', notices, {
      total,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const getPublishedNotices = async (req, res) => {
  try {
    const { companyId, employeeId } = req.user;
    const now = new Date();

    const query = {
      companyId,
      isPublished: true,
      status: 'Published',
      $or: [
        { expiryDate: null },
        { expiryDate: { $gte: now } },
      ],
    };

    // If regular employee, filter by audience
    if (req.user.roleSlug === 'EMPLOYEE' && employeeId) {
      const emp = await Employee.findById(employeeId);
      const deptId = emp?.departmentId;

      query.$and = [
        {
          $or: [
            { targetAudience: 'ALL_EMPLOYEES' },
            { targetEmployees: employeeId },
            ...(deptId ? [{ targetDepartments: deptId }] : []),
          ],
        },
      ];
    }

    const notices = await Notice.find(query).sort({ publishDate: -1 });

    return ApiResponse.success(res, 'Active published notices fetched successfully', notices);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const getNoticeById = async (req, res) => {
  try {
    const { companyId } = req.user;
    const notice = await Notice.findOne({ _id: req.params.id, companyId })
      .populate('createdBy', 'name email')
      .populate('targetDepartments', 'name code')
      .populate('targetEmployees', 'displayName code');

    if (!notice) {
      return ApiResponse.error(res, 'Notice record not found', [], 404);
    }

    return ApiResponse.success(res, 'Notice fetched successfully', notice);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const updateNotice = async (req, res) => {
  try {
    const { companyId, id: userId, name: userName, roleSlug } = req.user;

    // Strict Rule: HR_ADMIN CANNOT edit notices
    if (roleSlug === 'HR_ADMIN') {
      return ApiResponse.error(res, 'Forbidden: HR Administrator cannot modify company notices', [], 403);
    }

    const notice = await Notice.findOne({ _id: req.params.id, companyId });
    if (!notice) {
      return ApiResponse.error(res, 'Notice not found', [], 404);
    }

    const previousValue = { ...notice.toObject() };
    Object.assign(notice, req.body);

    if (req.file) {
      notice.attachment = `/uploads/notices/${req.file.filename}`;
      notice.attachmentType = req.file.mimetype;
      notice.fileName = req.file.originalname;
      notice.fileSize = req.file.size;
    }

    await notice.save();

    await logAudit({
      companyId,
      userId,
      userName,
      action: 'NOTICE_UPDATE',
      module: 'notice',
      recordId: notice._id,
      previousValue,
      newValue: notice.toObject(),
      req,
    });

    return ApiResponse.success(res, 'Notice updated successfully', notice);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const deleteNotice = async (req, res) => {
  try {
    const { companyId, id: userId, name: userName, roleSlug } = req.user;

    // Strict Rule: HR_ADMIN CANNOT delete notices
    if (roleSlug === 'HR_ADMIN') {
      return ApiResponse.error(res, 'Forbidden: HR Administrator cannot delete company notices', [], 403);
    }

    const notice = await Notice.findOneAndDelete({ _id: req.params.id, companyId });
    if (!notice) {
      return ApiResponse.error(res, 'Notice not found', [], 404);
    }

    await logAudit({
      companyId,
      userId,
      userName,
      action: 'NOTICE_DELETE',
      module: 'notice',
      recordId: notice._id,
      previousValue: notice.toObject(),
      req,
    });

    return ApiResponse.success(res, 'Notice deleted successfully');
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const publishNotice = async (req, res) => {
  try {
    const { companyId, id: userId, name: userName, roleSlug } = req.user;

    // Strict Rule: HR_ADMIN CANNOT publish notices
    if (roleSlug === 'HR_ADMIN') {
      return ApiResponse.error(res, 'Forbidden: HR Administrator cannot publish company notices', [], 403);
    }

    const notice = await Notice.findOne({ _id: req.params.id, companyId });
    if (!notice) {
      return ApiResponse.error(res, 'Notice not found', [], 404);
    }

    notice.isPublished = true;
    notice.status = 'Published';
    notice.publishDate = new Date();
    await notice.save();

    // Create notification
    await Notification.create({
      companyId,
      title: `📢 Published Notice: ${notice.title}`,
      message: notice.description.substring(0, 150),
      type: 'info',
      module: 'notice',
      recordId: notice._id,
      targetAudience: notice.targetAudience,
    });

    await logAudit({
      companyId,
      userId,
      userName,
      action: 'NOTICE_PUBLISH',
      module: 'notice',
      recordId: notice._id,
      req,
    });

    return ApiResponse.success(res, 'Notice published successfully and notified to workforce', notice);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const unpublishNotice = async (req, res) => {
  try {
    const { companyId, id: userId, name: userName, roleSlug } = req.user;

    if (roleSlug === 'HR_ADMIN') {
      return ApiResponse.error(res, 'Forbidden: HR Administrator cannot unpublish notices', [], 403);
    }

    const notice = await Notice.findOne({ _id: req.params.id, companyId });
    if (!notice) {
      return ApiResponse.error(res, 'Notice not found', [], 404);
    }

    notice.isPublished = false;
    notice.status = 'Draft';
    await notice.save();

    await logAudit({
      companyId,
      userId,
      userName,
      action: 'NOTICE_UNPUBLISH',
      module: 'notice',
      recordId: notice._id,
      req,
    });

    return ApiResponse.success(res, 'Notice unpublished and removed from active employee view', notice);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};


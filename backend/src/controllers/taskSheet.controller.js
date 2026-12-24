import { TaskSheet } from '../models/TaskSheet.model.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { logAudit } from '../services/auditLog.service.js';

export const submitTaskSheet = async (req, res) => {
  try {
    const { companyId, employeeId, name, email, roleSlug } = req.user;
    const {
      taskDate,
      projectName,
      taskTitle,
      description,
      totalHours,
      blockers,
      employeeName,
      attachmentUrl,
      attachmentName,
      attachmentType,
      attachmentSize,
    } = req.body;

    const task = await TaskSheet.create({
      companyId,
      employeeId: employeeId || req.body.employeeId || null,
      employeeName: employeeName || name || 'Employee',
      submitterEmail: email,
      submitterRole: roleSlug || 'EMPLOYEE',
      taskDate: taskDate || new Date(),
      projectName: projectName || 'General / Operations',
      taskTitle: taskTitle || 'Daily Activity Report',
      description: description || '',
      totalHours: Number(totalHours) || 8,
      blockers: blockers || 'None',
      attachmentUrl: attachmentUrl || null,
      attachmentName: attachmentName || null,
      attachmentType: attachmentType || (attachmentName?.endsWith('.pdf') ? 'pdf' : 'excel'),
      attachmentSize: attachmentSize || null,
      status: 'Submitted',
    });

    await logAudit({
      companyId,
      userId: req.user.id,
      userName: req.user.name,
      action: 'SUBMIT_TASK_SHEET',
      module: 'tasks',
      recordId: task._id,
      req,
    });

    return ApiResponse.success(res, 'Daily work sheet submitted successfully', task, null, 201);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const getTaskSheets = async (req, res) => {
  try {
    const { companyId, roleSlug, isOwner, employeeId, email } = req.user;
    const isManagerOrOwner = isOwner || roleSlug === 'OWNER' || roleSlug === 'MANAGER';
    const { status, search, date } = req.query;

    const query = { companyId };

    if (isManagerOrOwner) {
      // Manager & Owner can view all submitted sheets from all employees and HR
      if (req.query.employeeId) {
        query.employeeId = req.query.employeeId;
      }
    } else {
      // Employee and HR Admin can ONLY view their own submitted sheets!
      // "ti employee hr ne upload keleli shhet fakt manager ani owner la disel"
      query.$or = [
        ...(employeeId ? [{ employeeId }] : []),
        { submitterEmail: email },
      ];
    }

    if (status && status !== 'All') {
      query.status = status;
    }

    if (date) {
      const targetDate = new Date(date);
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);
      query.taskDate = { $gte: targetDate, $lt: nextDate };
    }

    if (search) {
      const searchRegex = { $regex: search, $options: 'i' };
      query.$and = [
        ...(query.$and || []),
        {
          $or: [
            { employeeName: searchRegex },
            { taskTitle: searchRegex },
            { projectName: searchRegex },
            { submitterEmail: searchRegex },
          ]
        }
      ];
    }

    const tasks = await TaskSheet.find(query)
      .populate('employeeId', 'displayName employeeCode officialEmail departmentId designationId')
      .populate('reviewedBy', 'name email roleName')
      .sort({ taskDate: -1, createdAt: -1 });

    return ApiResponse.success(res, 'Task sheets fetched', tasks);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const reviewTaskSheet = async (req, res) => {
  try {
    const { roleSlug, isOwner, id: userId, companyId } = req.user;
    const isManagerOrOwner = isOwner || roleSlug === 'OWNER' || roleSlug === 'MANAGER';

    // "tasks work management he manager ani owner lach access de"
    if (!isManagerOrOwner) {
      return ApiResponse.error(res, 'Access Denied: Only Plant Operations Manager and Company Owner can review and approve work sheets', [], 403);
    }

    const { id } = req.params;
    const { status, adminFeedback } = req.body;
    const task = await TaskSheet.findOne({ _id: id, companyId });
    if (!task) return ApiResponse.error(res, 'Task sheet not found', [], 404);

    task.status = status || task.status;
    task.adminFeedback = adminFeedback || '';
    task.reviewedBy = userId;
    await task.save();

    await logAudit({
      companyId,
      userId: req.user.id,
      userName: req.user.name,
      action: 'REVIEW_TASK_SHEET',
      module: 'tasks',
      recordId: task._id,
      req,
    });

    return ApiResponse.success(res, `Task sheet marked as ${status}`, task);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};


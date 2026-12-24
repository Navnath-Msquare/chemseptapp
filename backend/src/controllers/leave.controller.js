import { Leave } from '../models/Leave.model.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { logAudit } from '../services/auditLog.service.js';

export const applyLeave = async (req, res) => {
  try {
    const { companyId, employeeId } = req.user;
    if (!employeeId) {
      return ApiResponse.error(res, 'User profile is not linked to an employee record', [], 400);
    }

    const { leaveType, startDate, endDate, totalDays, reason, isHalfDay, halfDaySession } = req.body;
    const halfDayFlag = Boolean(isHalfDay || leaveType === 'Half Day');
    const resolvedEndDate = halfDayFlag ? startDate : endDate;
    const resolvedTotalDays = halfDayFlag ? 0.5 : Number(totalDays || 1);

    // Prevent overlapping leaves
    const overlap = await Leave.findOne({
      companyId,
      employeeId,
      status: { $in: ['Pending', 'Approved'] },
      $or: [
        { startDate: { $lte: new Date(resolvedEndDate) }, endDate: { $gte: new Date(startDate) } },
      ],
    });

    if (overlap) {
      return ApiResponse.error(res, 'A leave request already exists covering this date range', [], 400);
    }

    const leave = await Leave.create({
      companyId,
      employeeId,
      leaveType,
      isHalfDay: halfDayFlag,
      halfDaySession: halfDayFlag ? (halfDaySession || 'First Half') : '',
      startDate,
      endDate: resolvedEndDate,
      totalDays: resolvedTotalDays,
      reason,
      status: 'Pending',
    });

    return ApiResponse.success(res, 'Leave application submitted successfully', leave, null, 201);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const getLeaves = async (req, res) => {
  try {
    const { companyId, roleSlug, employeeId: userEmpId, isOwner } = req.user;
    const { status, employeeId } = req.query;

    const query = { companyId };
    if (status) query.status = status;

    // If logged-in user is an EMPLOYEE, strictly restrict to their own employeeId!
    if (roleSlug === 'EMPLOYEE' && !isOwner) {
      if (!userEmpId) {
        return ApiResponse.success(res, 'No linked employee profile', []);
      }
      query.employeeId = userEmpId;
    } else if (employeeId) {
      query.employeeId = employeeId;
    }

    const leaves = await Leave.find(query)
      .populate('employeeId', 'displayName employeeCode officialEmail')
      .populate('approvedBy', 'name email')
      .sort({ createdAt: -1 });

    return ApiResponse.success(res, 'Leaves fetched successfully', leaves);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const updateLeaveStatus = async (req, res) => {
  try {
    const { companyId } = req.user;
    const { id } = req.params;
    const { status, adminComment } = req.body;

    const leave = await Leave.findOne({ _id: id, companyId });
    if (!leave) {
      return ApiResponse.error(res, 'Leave request not found', [], 404);
    }

    leave.status = status;
    leave.adminComment = adminComment || '';
    leave.approvedBy = req.user.id;
    await leave.save();

    await logAudit({
      companyId,
      userId: req.user.id,
      userName: req.user.name,
      action: status === 'Approved' ? 'APPROVE' : 'REJECT',
      module: 'leave',
      recordId: leave._id,
      newValue: { status, adminComment },
      req,
    });

    return ApiResponse.success(res, `Leave request marked as ${status}`, leave);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};


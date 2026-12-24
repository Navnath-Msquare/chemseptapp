import { ShortLeave } from '../models/ShortLeave.model.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { logAudit } from '../services/auditLog.service.js';

const PRESET_SLOTS = {
  '09:00-11:00': { fromTime: '09:00', toTime: '11:00', slotLabel: '09:00 AM - 11:00 AM', durationHours: 2 },
  '16:00-18:00': { fromTime: '16:00', toTime: '18:00', slotLabel: '04:00 PM - 06:00 PM', durationHours: 2 },
};

export const applyShortLeave = async (req, res) => {
  try {
    const { companyId, employeeId } = req.user;
    const { date, fromTime, toTime, durationHours, reason, slotLabel } = req.body;
    const slotKey = `${fromTime}-${toTime}`;
    const preset = PRESET_SLOTS[slotKey];

    const shortLeave = await ShortLeave.create({
      date,
      fromTime: preset?.fromTime || fromTime,
      toTime: preset?.toTime || toTime,
      slotLabel: preset?.slotLabel || slotLabel || `${fromTime} - ${toTime}`,
      durationHours: preset?.durationHours || Number(durationHours || 2),
      reason,
      companyId,
      employeeId: employeeId || req.body.employeeId,
      status: 'Pending',
    });
    return ApiResponse.success(res, 'Short leave / gate pass requested', shortLeave, null, 201);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const getShortLeaves = async (req, res) => {
  try {
    const { companyId, roleSlug, employeeId: userEmpId, isOwner } = req.user;
    const query = { companyId };

    // If logged-in user is an EMPLOYEE, strictly restrict to their own employeeId!
    if (roleSlug === 'EMPLOYEE' && !isOwner) {
      if (!userEmpId) {
        return ApiResponse.success(res, 'No linked employee profile', []);
      }
      query.employeeId = userEmpId;
    }

    const list = await ShortLeave.find(query)
      .populate('employeeId', 'displayName employeeCode officialEmail')
      .sort({ createdAt: -1 });
    return ApiResponse.success(res, 'Short leaves fetched', list);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const updateShortLeaveStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminComment } = req.body;
    const item = await ShortLeave.findOne({ _id: id, companyId: req.user.companyId });
    if (!item) return ApiResponse.error(res, 'Record not found', [], 404);

    item.status = status;
    item.adminComment = adminComment || '';
    item.approvedBy = req.user.id;
    await item.save();

    return ApiResponse.success(res, `Short leave ${status}`, item);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};


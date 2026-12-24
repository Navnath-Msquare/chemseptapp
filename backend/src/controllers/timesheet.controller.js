import { Timesheet } from '../models/Timesheet.model.js';
import { ApiResponse } from '../utils/apiResponse.js';

export const getTimesheets = async (req, res) => {
  try {
    const { companyId, roleSlug, employeeId: userEmpId, isOwner } = req.user;
    const query = { companyId };

    if (roleSlug === 'EMPLOYEE' && !isOwner) {
      if (!userEmpId) {
        return ApiResponse.success(res, 'No linked employee profile', []);
      }
      query.employeeId = userEmpId;
    }

    const list = await Timesheet.find(query)
      .populate('employeeId', 'displayName employeeCode')
      .sort({ createdAt: -1 });
    return ApiResponse.success(res, 'Timesheets fetched', list);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const createTimesheet = async (req, res) => {
  try {
    const ts = await Timesheet.create({
      ...req.body,
      companyId: req.user.companyId,
      employeeId: req.user.employeeId || req.body.employeeId,
    });
    return ApiResponse.success(res, 'Timesheet created', ts, null, 201);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};


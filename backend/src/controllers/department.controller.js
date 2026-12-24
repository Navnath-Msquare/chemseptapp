import { Department } from '../models/Department.model.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { logAudit } from '../services/auditLog.service.js';

export const getDepartments = async (req, res) => {
  try {
    const departments = await Department.find({ companyId: req.user.companyId, isActive: true })
      .populate('managerId', 'displayName employeeCode');
    return ApiResponse.success(res, 'Departments fetched', departments);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const createDepartment = async (req, res) => {
  try {
    const department = await Department.create({
      ...req.body,
      companyId: req.user.companyId,
    });
    await logAudit({
      companyId: req.user.companyId,
      userId: req.user.id,
      userName: req.user.name,
      action: 'CREATE',
      module: 'department',
      recordId: department._id,
      newValue: department.toObject(),
      req,
    });
    return ApiResponse.success(res, 'Department created', department, null, 201);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};


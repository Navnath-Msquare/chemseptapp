import { Designation } from '../models/Designation.model.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { logAudit } from '../services/auditLog.service.js';

export const getDesignations = async (req, res) => {
  try {
    const designations = await Designation.find({ companyId: req.user.companyId, isActive: true })
      .populate('departmentId', 'name code');
    return ApiResponse.success(res, 'Designations fetched', designations);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const createDesignation = async (req, res) => {
  try {
    const designation = await Designation.create({
      ...req.body,
      companyId: req.user.companyId,
    });
    await logAudit({
      companyId: req.user.companyId,
      userId: req.user.id,
      userName: req.user.name,
      action: 'CREATE',
      module: 'designation',
      recordId: designation._id,
      newValue: designation.toObject(),
      req,
    });
    return ApiResponse.success(res, 'Designation created', designation, null, 201);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};


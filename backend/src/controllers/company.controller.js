import { Company } from '../models/Company.model.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { logAudit } from '../services/auditLog.service.js';

export const getCompanyProfile = async (req, res) => {
  try {
    const company = await Company.findById(req.user.companyId);
    if (!company) {
      return ApiResponse.error(res, 'Company record not found', [], 404);
    }
    return ApiResponse.success(res, 'Company profile fetched', company);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const updateCompanyProfile = async (req, res) => {
  try {
    const company = await Company.findById(req.user.companyId);
    if (!company) {
      return ApiResponse.error(res, 'Company not found', [], 404);
    }

    const { _id, __v, createdAt, updatedAt, ...updateData } = req.body;
    const previousValue = { ...company.toObject() };
    Object.assign(company, updateData);
    await company.save();

    await logAudit({
      companyId: req.user.companyId,
      userId: req.user.id,
      userName: req.user.name,
      action: 'UPDATE',
      module: 'company',
      recordId: company._id,
      previousValue,
      newValue: company.toObject(),
      req,
    });

    return ApiResponse.success(res, 'Company profile updated successfully', company);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};


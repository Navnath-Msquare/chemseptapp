import { Role } from '../models/Role.model.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { logAudit } from '../services/auditLog.service.js';

export const getRoles = async (req, res) => {
  try {
    const roles = await Role.find({ companyId: req.user.companyId });
    return ApiResponse.success(res, 'Roles fetched', roles);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const updateRolePermissions = async (req, res) => {
  try {
    const { id } = req.params;
    const { permissions } = req.body;

    const role = await Role.findOne({ _id: id, companyId: req.user.companyId });
    if (!role) {
      return ApiResponse.error(res, 'Role not found', [], 404);
    }

    if (role.slug === 'SUPER_ADMIN') {
      return ApiResponse.error(res, 'Super Admin privileges cannot be restricted', [], 403);
    }

    const previousValue = { permissions: role.permissions };
    role.permissions = permissions;
    await role.save();

    await logAudit({
      companyId: req.user.companyId,
      userId: req.user.id,
      userName: req.user.name,
      action: 'PERMISSION_CHANGE',
      module: 'role',
      recordId: role._id,
      previousValue,
      newValue: { permissions },
      req,
    });

    return ApiResponse.success(res, 'Role permissions updated successfully', role);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};


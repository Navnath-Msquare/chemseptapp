import { ApiResponse } from '../utils/apiResponse.js';

/**
 * Verify record ownership (Anti-IDOR protection)
 * Ensures Employee can only access their own private records,
 * while Owner, Manager and authorized HR can view permitted staff records.
 */
export const verifyOwnership = (targetEmployeeIdGetter) => {
  return (req, res, next) => {
    const user = req.user;
    if (!user) {
      return ApiResponse.error(res, 'Unauthenticated', [], 401);
    }

    // Owner and Manager have executive oversight
    if (user.isOwner || user.roleSlug === 'OWNER' || user.roleSlug === 'MANAGER') {
      return next();
    }

    // HR_ADMIN can access employees within their company for HR management
    if (user.roleSlug === 'HR_ADMIN') {
      return next();
    }

    // Target employee ID to check against
    const targetEmployeeId = typeof targetEmployeeIdGetter === 'function'
      ? targetEmployeeIdGetter(req)
      : req.params.employeeId || req.params.id || req.body.employeeId || req.query.employeeId;

    if (user.employeeId && targetEmployeeId && user.employeeId.toString() === targetEmployeeId.toString()) {
      return next();
    }

    return ApiResponse.error(
      res,
      'Forbidden: IDOR protection violation - You can only access your own private records',
      [],
      403
    );
  };
};

export const checkOwnershipOrRole = (targetEmployeeIdGetter, ...allowedRoles) => {
  return (req, res, next) => {
    const user = req.user;
    if (!user) {
      return ApiResponse.error(res, 'Unauthenticated', [], 401);
    }

    if (
      user.isOwner ||
      user.roleSlug === 'OWNER' ||
      user.roleSlug === 'MANAGER' ||
      allowedRoles.includes(user.roleSlug) ||
      allowedRoles.includes(user.roleName)
    ) {
      return next();
    }

    const targetEmployeeId = typeof targetEmployeeIdGetter === 'function'
      ? targetEmployeeIdGetter(req)
      : req.params.employeeId || req.params.id;

    if (user.employeeId && user.employeeId.toString() === targetEmployeeId?.toString()) {
      return next();
    }

    return ApiResponse.error(res, 'Forbidden: IDOR protection violation - Record ownership required', [], 403);
  };
};

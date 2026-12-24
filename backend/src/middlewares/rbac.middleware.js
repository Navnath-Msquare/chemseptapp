import { ApiResponse } from '../utils/apiResponse.js';
import { MANUFACTURING_MODULES } from '../constants/roles.js';

/**
 * Normalizes role matching across modern slugs and legacy role names
 */
const matchRole = (userRoleSlug, userRoleName, allowedRoles) => {
  const normalizedAllowed = allowedRoles.map((r) => r.toUpperCase());
  const roleSlug = (userRoleSlug || '').toUpperCase();
  const roleName = (userRoleName || '').toUpperCase();

  return (
    normalizedAllowed.includes(roleSlug) ||
    normalizedAllowed.includes(roleName) ||
    (normalizedAllowed.includes('OWNER') && (roleSlug === 'SUPER_ADMIN' || roleName === 'SUPER ADMIN')) ||
    (normalizedAllowed.includes('MANAGER') && (roleSlug === 'ADMIN' || roleName === 'ADMIN' || roleSlug === 'DEPT_MANAGER')) ||
    (normalizedAllowed.includes('HR_ADMIN') && (roleSlug === 'HR_MANAGER' || roleName === 'HR MANAGER')) ||
    (normalizedAllowed.includes('EMPLOYEE') && roleSlug === 'EMPLOYEE')
  );
};

/**
 * Authorize specific user roles (OWNER, MANAGER, HR_ADMIN, EMPLOYEE)
 */
export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return ApiResponse.error(res, 'Unauthenticated access attempt', [], 401);
    }

    // Owner has unrestricted authority
    if (req.user.isOwner || req.user.roleSlug === 'OWNER') {
      return next();
    }

    if (!matchRole(req.user.roleSlug, req.user.roleName, allowedRoles)) {
      return ApiResponse.error(
        res,
        `Forbidden: Role '${req.user.roleSlug || req.user.roleName}' is not authorized to access this resource`,
        [],
        403
      );
    }

    next();
  };
};

export const requireRoles = authorizeRoles;

/**
 * Authorize permission based on module and action
 */
export const authorizePermission = (moduleName, action) => {
  return (req, res, next) => {
    const user = req.user;
    if (!user) {
      return ApiResponse.error(res, 'Unauthenticated access attempt', [], 401);
    }

    // Owner has unrestricted bypass
    if (user.isOwner || user.roleSlug === 'OWNER' || user.roleName === 'Super Admin') {
      return next();
    }

    // CRITICAL SECURITY RULE: HR_ADMIN CANNOT access manufacturing modules
    if (user.roleSlug === 'HR_ADMIN' && MANUFACTURING_MODULES.includes(moduleName)) {
      return ApiResponse.error(
        res,
        `Forbidden: HR Administrator cannot access restricted manufacturing module '${moduleName}'`,
        [],
        403
      );
    }

    // Verify role permissions from role object or user payload
    const permissions = user.permissions || user.role?.permissions || [];
    const modulePerm = permissions.find((p) => p.module === moduleName);

    if (!modulePerm || !modulePerm.actions.includes(action)) {
      return ApiResponse.error(
        res,
        `Forbidden: Missing required privilege '${action}' on module '${moduleName}'`,
        [],
        403
      );
    }

    next();
  };
};

export const checkPermission = authorizePermission;

/**
 * Authorize if user matches one of allowedRoles OR has the module permission
 */
export const authorizeRolesOrPermission = (allowedRoles, moduleName, action) => {
  return (req, res, next) => {
    const user = req.user;
    if (!user) {
      return ApiResponse.error(res, 'Unauthenticated access attempt', [], 401);
    }

    if (user.isOwner || user.roleSlug === 'OWNER' || matchRole(user.roleSlug, user.roleName, allowedRoles)) {
      return next();
    }

    return authorizePermission(moduleName, action)(req, res, next);
  };
};

/**
 * Restrict HR_ADMIN from accessing Manufacturing APIs completely
 */
export const restrictHRFromManufacturing = (req, res, next) => {
  if (req.user && req.user.roleSlug === 'HR_ADMIN') {
    return ApiResponse.error(
      res,
      'Forbidden: HR Administrator role is restricted from accessing Manufacturing operations',
      [],
      403
    );
  }
  next();
};

/**
 * Verify Company Access Isolation
 */
export const verifyCompanyAccess = (req, res, next) => {
  if (!req.user || !req.user.companyId) {
    return ApiResponse.error(res, 'Forbidden: Company context missing', [], 403);
  }
  next();
};

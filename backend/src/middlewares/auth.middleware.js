import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.js';
import { User } from '../models/User.model.js';
import { ApiResponse } from '../utils/apiResponse.js';

export const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return ApiResponse.error(res, 'Authorization token is missing or malformed', [], 401);
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, ENV.JWT_ACCESS_SECRET);

    const user = await User.findById(decoded.userId).populate('roleId');
    if (!user || !user.isActive) {
      return ApiResponse.error(res, 'User session invalid or account deactivated', [], 401);
    }

    // Determine normalized role slug
    let roleSlug = user.roleSlug || user.roleId?.slug || 'EMPLOYEE';
    if (user.roleName === 'Super Admin' || user.roleName === 'OWNER') roleSlug = 'OWNER';
    else if (user.roleName === 'Admin' || user.roleName === 'MANAGER') roleSlug = 'MANAGER';
    else if (user.roleName === 'HR Manager' || user.roleName === 'HR_ADMIN') roleSlug = 'HR_ADMIN';

    // Attach authenticated identity securely to req
    req.user = {
      id: user._id,
      companyId: user.companyId,
      employeeId: user.employeeId,
      name: user.name,
      email: user.email,
      roleName: user.roleName,
      roleSlug,
      profilePicture: user.profilePicture || null,
      isOwner: user.isOwner || roleSlug === 'OWNER',
      role: user.roleId,
      permissions: user.roleId?.permissions || [],
      mustChangePassword: user.mustChangePassword || false,
    };

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return ApiResponse.error(res, 'Token has expired. Please authenticate again.', [], 401);
    }
    return ApiResponse.error(res, 'Invalid token authorization', [], 401);
  }
};

// Aliases matching requirement specs
export const authenticateUser = authMiddleware;

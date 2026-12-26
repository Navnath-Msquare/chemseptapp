import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { User } from '../models/User.model.js';
import { Employee } from '../models/Employee.model.js';
import { ENV, normalizeIndiaTimezone } from '../config/env.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { logAudit } from '../services/auditLog.service.js';
import { resolveEmployeeForUser } from './attendance.controller.js';
import { toCompactFaceDataUri } from '../services/faceRecognition.service.js';

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return ApiResponse.error(res, 'Email and password are required', [], 400);
    }

    const user = await User.findOne({ email }).select('+password').populate('roleId').populate('employeeId');
    if (!user || !user.isActive) {
      return ApiResponse.error(res, 'Invalid credentials or account is deactivated', [], 401);
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return ApiResponse.error(res, 'Invalid credentials', [], 401);
    }

    let roleSlug = user.roleSlug || user.roleId?.slug || 'EMPLOYEE';
    if (user.roleName === 'Super Admin' || user.roleName === 'OWNER') roleSlug = 'OWNER';
    else if (user.roleName === 'Admin' || user.roleName === 'MANAGER') roleSlug = 'MANAGER';
    else if (user.roleName === 'HR Manager' || user.roleName === 'HR_ADMIN') roleSlug = 'HR_ADMIN';

    const token = jwt.sign(
      {
        userId: user._id,
        companyId: user.companyId,
        role: user.roleName,
        roleSlug,
      },
      ENV.JWT_ACCESS_SECRET,
      { expiresIn: ENV.JWT_ACCESS_EXPIRES_IN }
    );

    const refreshToken = jwt.sign(
      { userId: user._id },
      ENV.JWT_REFRESH_SECRET,
      { expiresIn: ENV.JWT_REFRESH_EXPIRES_IN }
    );

    user.lastLogin = new Date();
    user.refreshToken = refreshToken;
    await user.save();

    await logAudit({
      companyId: user.companyId,
      userId: user._id,
      userName: user.name,
      action: 'LOGIN',
      module: 'auth',
      req,
    });

    const profilePicture = user.profilePicture || user.employeeId?.profilePhoto || null;

    return ApiResponse.success(res, 'Login successful', {
      token,
      refreshToken,
      user: {
        id: user._id,
        userId: user._id,
        name: user.name,
        email: user.email,
        role: user.roleName,
        roleSlug,
        isOwner: user.isOwner || roleSlug === 'OWNER',
        mustChangePassword: user.mustChangePassword || false,
        companyId: user.companyId,
        employeeId: user.employeeId,
        profilePicture,
        profilePhoto: profilePicture,
        permissions: user.roleId?.permissions || [],
      },
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const logout = async (req, res) => {
  try {
    if (req.user?.id) {
      await User.findByIdAndUpdate(req.user.id, { $unset: { refreshToken: 1 } });
      await logAudit({
        companyId: req.user.companyId,
        userId: req.user.id,
        userName: req.user.name,
        action: 'LOGOUT',
        module: 'auth',
        req,
      });
    }
    return ApiResponse.success(res, 'Successfully logged out');
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const refreshToken = async (req, res) => {
  try {
    const { refreshToken: token } = req.body;
    if (!token) {
      return ApiResponse.error(res, 'Refresh token is required', [], 400);
    }

    const decoded = jwt.verify(token, ENV.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.userId).select('+refreshToken').populate('roleId');

    if (!user || user.refreshToken !== token || !user.isActive) {
      return ApiResponse.error(res, 'Invalid or revoked refresh token. Please login again.', [], 401);
    }

    let roleSlug = user.roleSlug || user.roleId?.slug || 'EMPLOYEE';
    if (user.roleName === 'Super Admin' || user.roleName === 'OWNER') roleSlug = 'OWNER';
    else if (user.roleName === 'Admin' || user.roleName === 'MANAGER') roleSlug = 'MANAGER';
    else if (user.roleName === 'HR Manager' || user.roleName === 'HR_ADMIN') roleSlug = 'HR_ADMIN';

    // Generate new Access and Refresh tokens (Rotation strategy)
    const newAccessToken = jwt.sign(
      {
        userId: user._id,
        companyId: user.companyId,
        role: user.roleName,
        roleSlug,
      },
      ENV.JWT_ACCESS_SECRET,
      { expiresIn: ENV.JWT_ACCESS_EXPIRES_IN }
    );

    const newRefreshToken = jwt.sign(
      { userId: user._id },
      ENV.JWT_REFRESH_SECRET,
      { expiresIn: ENV.JWT_REFRESH_EXPIRES_IN }
    );

    user.refreshToken = newRefreshToken;
    await user.save();

    return ApiResponse.success(res, 'Token refreshed successfully', {
      token: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    return ApiResponse.error(res, 'Refresh token invalid or expired', [], 401);
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return ApiResponse.error(res, 'Official email address is required', [], 400);
    }

    const user = await User.findOne({ email });
    if (!user) {
      // Return success to avoid email enumeration
      return ApiResponse.success(res, 'If your email is registered, a password reset link has been dispatched');
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetPasswordExpires = Date.now() + 60 * 60 * 1000; // 1 hour
    await user.save();

    await logAudit({
      companyId: user.companyId,
      userId: user._id,
      userName: user.name,
      action: 'PASSWORD_RESET_REQUEST',
      module: 'auth',
      req,
    });

    return ApiResponse.success(res, 'Password reset instructions generated', {
      resetToken, // Returned in dev/testing mode
      expiresIn: '1 hour',
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return ApiResponse.error(res, 'Reset token and new password are required', [], 400);
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return ApiResponse.error(res, 'Password reset token is invalid or has expired', [], 400);
    }

    user.password = newPassword;
    user.mustChangePassword = false;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    await logAudit({
      companyId: user.companyId,
      userId: user._id,
      userName: user.name,
      action: 'PASSWORD_RESET_SUCCESS',
      module: 'auth',
      req,
    });

    return ApiResponse.success(res, 'Password updated successfully. You can now login with your new credentials.');
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

const formatAuthUserResponse = (user, emp) => {
  let roleSlug = user.roleSlug || user.roleId?.slug || 'EMPLOYEE';
  if (user.roleName === 'Super Admin' || user.roleName === 'OWNER') roleSlug = 'OWNER';
  else if (user.roleName === 'Admin' || user.roleName === 'MANAGER') roleSlug = 'MANAGER';
  else if (user.roleName === 'HR Manager' || user.roleName === 'HR_ADMIN') roleSlug = 'HR_ADMIN';

  const profilePicture = user.profilePicture || emp?.profilePhoto || null;
  const empObj = emp?.toObject ? emp.toObject() : emp;
  if (empObj) {
    delete empObj.faceDescriptor;
    delete empObj.biometricDeviceId;
  }

  return {
    id: user._id,
    userId: user._id,
    name: user.name,
    email: user.email,
    role: user.roleName,
    roleSlug,
    isOwner: user.isOwner || roleSlug === 'OWNER',
    mustChangePassword: user.mustChangePassword || false,
    companyId: user.companyId,
    employeeId: empObj || user.employeeId,
    profilePicture,
    profilePhoto: profilePicture,
    timezone: normalizeIndiaTimezone(empObj?.timezone || ENV.COMPANY_TIMEZONE),
    faceEnrolled: Boolean(emp?.faceReferencePhoto),
    biometricEnrolled: Boolean(emp?.biometricEnrolledAt),
    biometricSetupAllowed: Boolean(emp?.biometricSetupAllowed),
    permissions: user.roleId?.permissions || [],
  };
};

export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('roleId');
    if (!user) {
      return ApiResponse.error(res, 'User profile not found', [], 404);
    }

    const baseEmp = await resolveEmployeeForUser({
      id: user._id,
      _id: user._id,
      companyId: user.companyId,
      employeeId: user.employeeId,
      name: user.name,
      email: user.email,
    });
    const emp = await Employee.findById(baseEmp._id)
      .select('+financial.bankName +financial.accountNumber +financial.ifscCode +financial.baseSalary +financial.overtimeHourlyRate')
      .populate('departmentId', 'name code')
      .populate('designationId', 'title');

    return ApiResponse.success(res, 'User profile fetched', formatAuthUserResponse(user, emp));
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

/**
 * Self-service profile update for ANY logged-in user (Employee, HR, Manager, Owner).
 * Persists updates cleanly across both User and Employee schemas in MongoDB.
 */
export const updateMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('+password').populate('roleId');
    if (!user) {
      return ApiResponse.error(res, 'User not found', [], 404);
    }

    const baseEmp = await resolveEmployeeForUser({
      id: user._id,
      _id: user._id,
      companyId: user.companyId,
      employeeId: user.employeeId,
      name: user.name,
      email: user.email,
    });

    const emp = await Employee.findById(baseEmp._id).select(
      '+financial.bankName +financial.accountNumber +financial.ifscCode +financial.baseSalary +financial.overtimeHourlyRate'
    );

    const {
      firstName,
      lastName,
      displayName,
      name,
      workLocation,
      timezone,
      profilePhoto,
      personal,
      financial,
      newPassword,
    } = req.body || {};

    const resolvedName = (displayName || name || `${firstName || ''} ${lastName || ''}`.trim()).trim();
    if (resolvedName) {
      user.name = resolvedName;
      emp.displayName = resolvedName;
      const parts = resolvedName.split(/\s+/);
      emp.firstName = firstName?.trim() || parts[0] || emp.firstName;
      emp.lastName = lastName?.trim() || (parts.slice(1).join(' ') || emp.lastName);
    } else {
      if (firstName?.trim()) emp.firstName = firstName.trim();
      if (lastName?.trim()) emp.lastName = lastName.trim();
    }

    if (workLocation !== undefined) {
      emp.workLocation = String(workLocation).trim() || emp.workLocation;
    }
    if (timezone !== undefined) {
      emp.timezone = normalizeIndiaTimezone(timezone);
    }

    if (personal && typeof personal === 'object') {
      const existingPersonal = emp.personal?.toObject?.() || emp.personal || {};
      const allowedPersonal = {};
      for (const k of ['personalMobile', 'emergencyContactName', 'emergencyContactPhone', 'bloodGroup', 'address', 'gender', 'dob']) {
        if (personal[k] !== undefined) {
          allowedPersonal[k] = personal[k] === '' && k === 'dob' ? null : personal[k];
        }
      }
      emp.personal = { ...existingPersonal, ...allowedPersonal };
    }

    if (financial && typeof financial === 'object') {
      const existingFin = emp.financial?.toObject?.() || emp.financial || {};
      const allowedFin = {};
      for (const k of ['bankName', 'accountNumber', 'ifscCode']) {
        if (financial[k] !== undefined) {
          allowedFin[k] = financial[k];
        }
      }
      emp.financial = { ...existingFin, ...allowedFin };
    }

    if (profilePhoto && typeof profilePhoto === 'string') {
      const compactUri = (await toCompactFaceDataUri(profilePhoto)) || profilePhoto;
      emp.profilePhoto = compactUri;
      emp.profilePicture = compactUri;
      user.profilePicture = compactUri;
    }

    if (newPassword) {
      if (String(newPassword).length < 6) {
        return ApiResponse.error(res, 'New password must be at least 6 characters long.', [], 400);
      }
      user.password = String(newPassword);
      user.mustChangePassword = false;
    }

    await Promise.all([user.save(), emp.save()]);

    const updatedEmp = await Employee.findById(emp._id)
      .select('+financial.bankName +financial.accountNumber +financial.ifscCode +financial.baseSalary +financial.overtimeHourlyRate')
      .populate('departmentId', 'name code')
      .populate('designationId', 'title');

    await logAudit({
      companyId: user.companyId,
      userId: user._id,
      userName: user.name,
      action: 'UPDATE',
      module: 'auth',
      recordId: emp._id,
      newValue: { displayName: emp.displayName, personalMobile: emp.personal?.personalMobile, timezone: emp.timezone },
      req,
    });

    return ApiResponse.success(res, 'Your profile has been updated in MongoDB!', formatAuthUserResponse(user, updatedEmp));
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

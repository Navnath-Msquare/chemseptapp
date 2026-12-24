import { User } from '../models/User.model.js';
import { Role } from '../models/Role.model.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { logAudit } from '../services/auditLog.service.js';

export const createUser = async (req, res) => {
  try {
    const { companyId, roleSlug: requesterRole } = req.user;
    const { name, email, password, roleId, roleSlug: requestedSlug, employeeId } = req.body;

    if (!name || !email || !password || !roleId) {
      return ApiResponse.error(res, 'Name, email, password, and roleId are required', [], 400);
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return ApiResponse.error(res, 'User with this email already exists', [], 400);
    }

    const role = await Role.findById(roleId);
    if (!role) {
      return ApiResponse.error(res, 'Specified role not found', [], 404);
    }

    // Role Escalation Prevention
    if (role.slug === 'OWNER' && requesterRole !== 'OWNER') {
      return ApiResponse.error(res, 'Forbidden: Only the Owner can create an Owner account', [], 403);
    }
    if (requesterRole === 'HR_ADMIN' && (role.slug === 'OWNER' || role.slug === 'MANAGER')) {
      return ApiResponse.error(res, 'Forbidden: HR Admin cannot create executive accounts', [], 403);
    }

    const newUser = await User.create({
      companyId,
      name,
      email,
      password,
      roleId: role._id,
      roleName: role.name,
      roleSlug: role.slug || 'EMPLOYEE',
      employeeId: employeeId || null,
      isActive: true,
      mustChangePassword: true,
    });

    await logAudit({
      companyId,
      userId: req.user.id,
      userName: req.user.name,
      action: 'USER_CREATE',
      module: 'user',
      recordId: newUser._id,
      newValue: { name: newUser.name, email: newUser.email, role: newUser.roleSlug },
      req,
    });

    const userObj = newUser.toObject();
    delete userObj.password;

    return ApiResponse.success(res, 'User created successfully', userObj, 201);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const getUsers = async (req, res) => {
  try {
    const { companyId } = req.user;
    const { role, search, page = 1, limit = 50 } = req.query;

    const query = { companyId };
    if (role) query.roleSlug = role.toUpperCase();
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [users, total] = await Promise.all([
      User.find(query)
        .populate('roleId', 'name slug permissions')
        .populate('employeeId', 'displayName employeeCode departmentId')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      User.countDocuments(query),
    ]);

    return ApiResponse.success(res, 'Users fetched successfully', users, {
      total,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const getUserById = async (req, res) => {
  try {
    const { companyId } = req.user;
    const user = await User.findOne({ _id: req.params.id, companyId })
      .populate('roleId', 'name slug permissions')
      .populate('employeeId', 'displayName employeeCode departmentId designationId');

    if (!user) {
      return ApiResponse.error(res, 'User record not found', [], 404);
    }

    return ApiResponse.success(res, 'User fetched successfully', user);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const updateUser = async (req, res) => {
  try {
    const { companyId, id: requesterId, roleSlug: requesterRole } = req.user;
    const targetUser = await User.findOne({ _id: req.params.id, companyId });

    if (!targetUser) {
      return ApiResponse.error(res, 'User not found', [], 404);
    }

    // Protection rule: Manager CANNOT modify Owner account
    if ((targetUser.isOwner || targetUser.roleSlug === 'OWNER') && requesterRole !== 'OWNER') {
      return ApiResponse.error(res, 'Forbidden: The Owner account can only be modified by the Owner', [], 403);
    }

    // Protection rule: Users cannot change their role through profile update
    const { roleId, roleSlug, roleName, isOwner, password, ...allowedUpdates } = req.body;

    const previousValue = { ...targetUser.toObject() };
    Object.assign(targetUser, allowedUpdates);
    await targetUser.save();

    await logAudit({
      companyId,
      userId: requesterId,
      userName: req.user.name,
      action: 'USER_UPDATE',
      module: 'user',
      recordId: targetUser._id,
      previousValue,
      newValue: targetUser.toObject(),
      req,
    });

    return ApiResponse.success(res, 'User updated successfully', targetUser);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const toggleUserStatus = async (req, res) => {
  try {
    const { companyId, roleSlug: requesterRole } = req.user;
    const targetUser = await User.findOne({ _id: req.params.id, companyId });

    if (!targetUser) {
      return ApiResponse.error(res, 'User not found', [], 404);
    }

    // Protection: Owner cannot be deactivated
    if (targetUser.isOwner || targetUser.roleSlug === 'OWNER') {
      return ApiResponse.error(res, 'Forbidden: The Owner account cannot be deactivated', [], 403);
    }

    // Manager cannot deactivate Owner
    if (requesterRole !== 'OWNER' && requesterRole !== 'MANAGER') {
      return ApiResponse.error(res, 'Forbidden: Only Owner or Manager can toggle account activation', [], 403);
    }

    targetUser.isActive = !targetUser.isActive;
    await targetUser.save();

    await logAudit({
      companyId,
      userId: req.user.id,
      userName: req.user.name,
      action: targetUser.isActive ? 'USER_ACTIVATE' : 'USER_DEACTIVATE',
      module: 'user',
      recordId: targetUser._id,
      req,
    });

    return ApiResponse.success(
      res,
      `User account ${targetUser.isActive ? 'activated' : 'deactivated'} successfully`,
      { id: targetUser._id, isActive: targetUser.isActive }
    );
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const assignRole = async (req, res) => {
  try {
    const { companyId, roleSlug: requesterRole } = req.user;
    const { roleId } = req.body;

    if (!roleId) {
      return ApiResponse.error(res, 'Target roleId is required', [], 400);
    }

    const targetUser = await User.findOne({ _id: req.params.id, companyId });
    if (!targetUser) {
      return ApiResponse.error(res, 'User not found', [], 404);
    }

    // Protected: Owner account cannot be demoted
    if ((targetUser.isOwner || targetUser.roleSlug === 'OWNER') && requesterRole !== 'OWNER') {
      return ApiResponse.error(res, 'Forbidden: Cannot reassign or demote the Owner account', [], 403);
    }

    const newRole = await Role.findById(roleId);
    if (!newRole) {
      return ApiResponse.error(res, 'Specified role not found', [], 404);
    }

    // Prevent privilege escalation
    if (newRole.slug === 'OWNER' && requesterRole !== 'OWNER') {
      return ApiResponse.error(res, 'Forbidden: Only Owner can assign Owner privilege', [], 403);
    }
    if (requesterRole === 'HR_ADMIN') {
      return ApiResponse.error(res, 'Forbidden: HR Admin cannot perform role elevation', [], 403);
    }

    targetUser.roleId = newRole._id;
    targetUser.roleName = newRole.name;
    targetUser.roleSlug = newRole.slug || 'EMPLOYEE';
    await targetUser.save();

    await logAudit({
      companyId,
      userId: req.user.id,
      userName: req.user.name,
      action: 'ROLE_ASSIGN',
      module: 'user',
      recordId: targetUser._id,
      newValue: { roleId: newRole._id, roleSlug: targetUser.roleSlug },
      req,
    });

    return ApiResponse.success(res, `Role '${newRole.name}' assigned successfully to ${targetUser.name}`, targetUser);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};


import fs from 'fs';
import path from 'path';
import { Employee } from '../models/Employee.model.js';
import { User } from '../models/User.model.js';
import { Role } from '../models/Role.model.js';
import { ENV } from '../config/env.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { logAudit } from '../services/auditLog.service.js';
import { bufferFromImageInput, extractFaceDescriptor, normalizeFaceImageToJpegBuffer, toCompactFaceDataUri } from '../services/faceRecognition.service.js';
import { normalizeIndiaTimezone } from '../config/env.js';

const saveFaceBufferToUploads = (buffer, employeeCode = 'EMP') => {
  const facesDir = path.join('uploads', 'faces');
  if (!fs.existsSync(facesDir)) {
    fs.mkdirSync(facesDir, { recursive: true });
  }
  const safeCode = String(employeeCode).replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `${safeCode}-face-${Date.now()}.jpg`;
  const relPath = path.join(facesDir, fileName);
  fs.writeFileSync(relPath, buffer);
  return `/${relPath.replace(/\\/g, '/')}`;
};

export const getEmployees = async (req, res) => {
  try {
    const { companyId } = req.user;
    const { search, departmentId, status, page = 1, limit = 20 } = req.query;

    const query = { companyId, isDeleted: false };
    if (departmentId) query.departmentId = departmentId;
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { displayName: { $regex: search, $options: 'i' } },
        { employeeCode: { $regex: search, $options: 'i' } },
        { officialEmail: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [employees, total] = await Promise.all([
      Employee.find(query)
        .select('+financial.baseSalary +financial.overtimeHourlyRate +financial.bankName +financial.accountNumber +financial.ifscCode')
        .populate('departmentId', 'name code')
        .populate('designationId', 'title careerLevel')
        .skip(skip)
        .limit(Number(limit))
        .sort({ createdAt: -1 }),
      Employee.countDocuments(query),
    ]);

    return ApiResponse.success(res, 'Employees fetched successfully', employees, {
      total,
      page: Number(page),
      limit: Number(limit),
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const getEmployeeById = async (req, res) => {
  try {
    const { companyId } = req.user;
    const employee = await Employee.findOne({ _id: req.params.id, companyId, isDeleted: false })
      .select('+financial.baseSalary +financial.overtimeHourlyRate +financial.bankName +financial.accountNumber +financial.ifscCode')
      .populate('departmentId')
      .populate('designationId')
      .populate('reportingManagerId', 'displayName employeeCode officialEmail');

    if (!employee) {
      return ApiResponse.error(res, 'Employee not found', [], 404);
    }
    return ApiResponse.success(res, 'Employee details fetched', employee);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const createEmployee = async (req, res) => {
  try {
    const { companyId } = req.user;
    const { 
      officialEmail, 
      firstName, 
      lastName, 
      displayName, 
      initialPassword,
      roleSlug = 'EMPLOYEE',
      profilePhoto,
      profilePicture,
    } = req.body;

    const fullName = displayName || `${firstName || ''} ${lastName || ''}`.trim() || 'Employee';
    const tempPassword = initialPassword || req.body.password || ENV.DEFAULT_EMPLOYEE_PASSWORD || 'Chemsept@2026';
    const photoUrl = req.file ? `/uploads/faces/${req.file.filename}` : (profilePhoto || profilePicture || null);

    let faceDescriptor;
    let faceReferencePhoto = null;
    let faceEnrolledAt = null;
    let faceEnrolledBy = null;
    let faceWarning = null;

    if (photoUrl) {
      try {
        const faceInput = req.file ? req.file.path : photoUrl;
        const descriptor = await extractFaceDescriptor(faceInput);
        faceDescriptor = descriptor;
        const compactUri = await toCompactFaceDataUri(faceInput);
        if (req.file) {
          faceReferencePhoto = compactUri || `/uploads/faces/${req.file.filename}`;
        } else {
          const buf = (await normalizeFaceImageToJpegBuffer(photoUrl)) || bufferFromImageInput(photoUrl);
          faceReferencePhoto = compactUri || (buf ? saveFaceBufferToUploads(buf, req.body.employeeCode || 'EMP') : photoUrl);
        }
        faceEnrolledAt = new Date();
        faceEnrolledBy = req.user.id;
      } catch (faceErr) {
        faceWarning = faceErr.message;
        // If HR explicitly flagged this as Face ID, reject invalid photo; otherwise keep profile photo without Face ID
        if (req.body.requireFaceEnrollment) {
          return ApiResponse.error(res, faceErr.message, [], 400);
        }
      }
    }

    // 1. Create the Employee document
    const newEmployee = await Employee.create({
      ...req.body,
      timezone: normalizeIndiaTimezone(req.body.timezone || ENV.COMPANY_TIMEZONE),
      displayName: fullName,
      profilePhoto: faceReferencePhoto || photoUrl,
      profilePicture: faceReferencePhoto || photoUrl,
      ...(faceDescriptor ? { faceDescriptor, faceReferencePhoto, faceEnrolledAt, faceEnrolledBy } : {}),
      companyId,
    });

    // 2. Find or match Role
    let role = await Role.findOne({ companyId, slug: roleSlug });
    if (!role) {
      role = await Role.findOne({ slug: 'EMPLOYEE' });
    }

    // 3. Automatically generate & link portal User login account for the Employee
    let linkedUser = null;
    if (officialEmail) {
      linkedUser = await User.findOne({ email: officialEmail.toLowerCase() });
      if (!linkedUser) {
        linkedUser = await User.create({
          companyId,
          employeeId: newEmployee._id,
          name: fullName,
          email: officialEmail.toLowerCase(),
          password: tempPassword,
          roleId: role?._id,
          roleName: role?.name || 'EMPLOYEE',
          roleSlug: roleSlug,
          profilePicture: photoUrl,
          isActive: true,
          mustChangePassword: true,
        });

        newEmployee.userId = linkedUser._id;
        await newEmployee.save();
      } else {
        // Link existing user if found
        linkedUser.employeeId = newEmployee._id;
        if (photoUrl) linkedUser.profilePicture = photoUrl;
        await linkedUser.save();
        newEmployee.userId = linkedUser._id;
        await newEmployee.save();
      }
    }

    await logAudit({
      companyId,
      userId: req.user.id,
      userName: req.user.name,
      action: 'CREATE',
      module: 'employee',
      recordId: newEmployee._id,
      newValue: newEmployee.toObject(),
      req,
    });

    return ApiResponse.success(res, 'Employee created and login credentials generated successfully', {
      employee: newEmployee,
      faceEnrolled: Boolean(faceDescriptor),
      ...(faceWarning ? { faceWarning } : {}),
      loginCredentials: {
        email: officialEmail,
        password: tempPassword,
        role: roleSlug,
        portalUrl: `${ENV.CLIENT_URL}/login`,
        note: 'Provide these credentials to the employee for their personal self-service portal access.'
      }
    }, null, 201);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const updateEmployee = async (req, res) => {
  try {
    const { companyId } = req.user;
    const employee = await Employee.findOne({ _id: req.params.id, companyId, isDeleted: false });
    if (!employee) {
      return ApiResponse.error(res, 'Employee not found', [], 404);
    }

    const previousValue = { ...employee.toObject() };
    const incomingPhoto = req.file
      ? `/uploads/faces/${req.file.filename}`
      : (req.body.profilePhoto || req.body.profilePicture || null);
    const photoChanged = Boolean(
      req.file ||
      (incomingPhoto && incomingPhoto !== employee.profilePhoto && incomingPhoto !== employee.faceReferencePhoto)
    );
    const photoUrl = incomingPhoto || employee.profilePhoto;

    const { financial: incomingFinancial, personal: incomingPersonal, ...restBody } = req.body;
    Object.assign(employee, restBody);
    if (restBody.timezone !== undefined) {
      employee.timezone = normalizeIndiaTimezone(restBody.timezone);
    }
    if (incomingPersonal) {
      employee.personal = { ...(employee.personal?.toObject?.() || employee.personal || {}), ...incomingPersonal };
    }
    if (incomingFinancial) {
      employee.financial = { ...(employee.financial?.toObject?.() || employee.financial || {}), ...incomingFinancial };
    }
    if (photoChanged && incomingPhoto) {
      try {
        const faceInput = req.file ? req.file.path : incomingPhoto;
        const descriptor = await extractFaceDescriptor(faceInput);
        const compactUri = await toCompactFaceDataUri(faceInput);
        const savedFacePath =
          compactUri ||
          (req.file
            ? `/uploads/faces/${req.file.filename}`
            : saveFaceBufferToUploads(bufferFromImageInput(incomingPhoto), employee.employeeCode));
        employee.faceDescriptor = descriptor;
        employee.faceReferencePhoto = savedFacePath;
        employee.faceEnrolledAt = new Date();
        employee.faceEnrolledBy = req.user.id;
        employee.profilePhoto = savedFacePath;
        employee.profilePicture = savedFacePath;
      } catch (faceErr) {
        if (req.body.requireFaceEnrollment) {
          return ApiResponse.error(res, faceErr.message, [], 400);
        }
        employee.profilePhoto = photoUrl;
        employee.profilePicture = photoUrl;
      }
    } else if (photoUrl) {
      employee.profilePhoto = photoUrl;
      employee.profilePicture = photoUrl;
    }
    await employee.save();

    // Also update linked User profile picture
    if (employee.userId || employee.officialEmail) {
      await User.updateOne(
        { $or: [{ _id: employee.userId }, { email: employee.officialEmail }] },
        { $set: { profilePicture: employee.profilePhoto || photoUrl, name: employee.displayName } }
      );
    }

    await logAudit({
      companyId,
      userId: req.user.id,
      userName: req.user.name,
      action: 'UPDATE',
      module: 'employee',
      recordId: employee._id,
      previousValue,
      newValue: employee.toObject(),
      req,
    });

    return ApiResponse.success(res, 'Employee updated successfully', employee);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const deleteEmployee = async (req, res) => {
  try {
    const { companyId } = req.user;
    const employee = await Employee.findOne({ _id: req.params.id, companyId, isDeleted: false });
    if (!employee) {
      return ApiResponse.error(res, 'Employee not found', [], 404);
    }

    // Soft delete preservation
    employee.isDeleted = true;
    employee.status = 'Terminated';
    await employee.save();

    await logAudit({
      companyId,
      userId: req.user.id,
      userName: req.user.name,
      action: 'DELETE',
      module: 'employee',
      recordId: employee._id,
      req,
    });

    return ApiResponse.success(res, 'Employee deactivated / soft deleted successfully');
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

/**
 * HR / Admin / Owner ONLY: Set or update an employee's official Face ID reference photo & 128-D descriptor.
 * Once set by HR, attendance face punches are strictly matched against this face.
 */
export const enrollEmployeeFace = async (req, res) => {
  try {
    const { companyId } = req.user;
    const employee = await Employee.findOne({ _id: req.params.id, companyId, isDeleted: false });
    if (!employee) {
      if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return ApiResponse.error(res, 'Employee not found', [], 404);
    }

    const imageInput = req.file ? req.file.path : (req.body?.facePhoto || req.body?.image || req.body?.profilePhoto);
    if (!imageInput) {
      return ApiResponse.error(res, 'Please provide a clear front-facing photo for Face ID enrollment.', [], 400);
    }

    let descriptor;
    try {
      descriptor = await extractFaceDescriptor(imageInput);
    } catch (faceErr) {
      if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return ApiResponse.error(res, faceErr.message, [], faceErr.statusCode || 400);
    }

    const compactUri = await toCompactFaceDataUri(imageInput);
    const savedFacePath =
      compactUri ||
      (req.file
        ? `/${req.file.path.replace(/\\/g, '/')}`
        : saveFaceBufferToUploads(
            (await normalizeFaceImageToJpegBuffer(imageInput)) || bufferFromImageInput(imageInput),
            employee.employeeCode
          ));
    if (req.file?.path && fs.existsSync(req.file.path) && compactUri) {
      try {
        fs.unlinkSync(req.file.path);
      } catch {}
    }

    employee.faceReferencePhoto = savedFacePath;
    employee.faceDescriptor = descriptor;
    employee.faceEnrolledAt = new Date();
    employee.faceEnrolledBy = req.user.id;
    employee.profilePhoto = savedFacePath;
    employee.profilePicture = savedFacePath;
    await employee.save();

    if (employee.userId || employee.officialEmail) {
      await User.updateOne(
        { $or: [{ _id: employee.userId }, { email: employee.officialEmail }] },
        { $set: { profilePicture: savedFacePath } }
      );
    }

    await logAudit({
      companyId,
      userId: req.user.id,
      userName: req.user.name,
      action: 'UPDATE',
      module: 'employee',
      recordId: employee._id,
      newValue: { faceReferencePhoto: savedFacePath, faceEnrolledAt: employee.faceEnrolledAt },
      req,
    });

    return ApiResponse.success(res, `Official Face ID updated for ${employee.displayName}`, {
      employeeId: employee._id,
      faceReferencePhoto: employee.faceReferencePhoto,
      faceEnrolledAt: employee.faceEnrolledAt,
    });
  } catch (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return ApiResponse.error(res, error.message, [], 500);
  }
};

/**
 * HR / Admin / Owner ONLY: Authorize or revoke an employee's Biometric device binding.
 * Authorizing clears the old device lock and grants a 1-time setup window for the employee's device.
 */
export const authorizeEmployeeBiometric = async (req, res) => {
  try {
    const { companyId } = req.user;
    const { action = 'authorize' } = req.body || {};
    const employee = await Employee.findOne({ _id: req.params.id, companyId, isDeleted: false });
    if (!employee) {
      return ApiResponse.error(res, 'Employee not found', [], 404);
    }

    if (action === 'revoke') {
      employee.biometricDeviceId = null;
      employee.biometricSetupAllowed = false;
      employee.biometricEnrolledAt = null;
      employee.biometricEnrolledBy = req.user.id;
      await employee.save();

      return ApiResponse.success(res, `Biometric access revoked for ${employee.displayName}`, {
        employeeId: employee._id,
        biometricEnrolled: false,
        biometricSetupAllowed: false,
      });
    }

    // Authorize 1-time biometric device binding
    employee.biometricDeviceId = null;
    employee.biometricSetupAllowed = true;
    employee.biometricEnrolledAt = null;
    employee.biometricEnrolledBy = req.user.id;
    await employee.save();

    await logAudit({
      companyId,
      userId: req.user.id,
      userName: req.user.name,
      action: 'UPDATE',
      module: 'employee',
      recordId: employee._id,
      newValue: { biometricSetupAllowed: true },
      req,
    });

    return ApiResponse.success(
      res,
      `Biometric enrollment authorized for ${employee.displayName}. Employee can now bind their biometric once on their device.`,
      {
        employeeId: employee._id,
        biometricEnrolled: false,
        biometricSetupAllowed: true,
      }
    );
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};


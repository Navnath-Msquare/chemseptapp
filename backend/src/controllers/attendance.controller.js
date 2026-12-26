import fs from 'fs';
import { Attendance } from '../models/Attendance.model.js';
import { Employee } from '../models/Employee.model.js';
import { Department } from '../models/Department.model.js';
import { Designation } from '../models/Designation.model.js';
import { Leave } from '../models/Leave.model.js';
import { User } from '../models/User.model.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { logAudit } from '../services/auditLog.service.js';
import { compareFaceDescriptors, extractFaceDescriptor, toCompactFaceDataUri } from '../services/faceRecognition.service.js';
import { ENV } from '../config/env.js';

/**
 * Helper: Computes exact Indian Standard Time (IST / Asia/Kolkata) boundaries
 * ChemSepT Shift Policy:
 * - Shift Start: 09:00 AM IST
 * - Grace Period: 15 Mins (Late after 09:15 AM IST)
 */
export const getIndianDateRange = () => {
  const now = new Date();
  const istDateStr = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); // YYYY-MM-DD in India
  const todayStart = new Date(`${istDateStr}T00:00:00.000+05:30`);
  const todayEnd = new Date(`${istDateStr}T23:59:59.999+05:30`);
  const shiftStart = new Date(`${istDateStr}T09:15:00.000+05:30`);
  const istFormattedTime = now.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
  return { now, istDateStr, todayStart, todayEnd, shiftStart, istFormattedTime };
};

/**
 * Helper: Resolves or auto-provisions an active Employee record for ANY authenticated user
 * Guarantees Owner, Manager, HR Admin, or regular Employee can all punch in and out seamlessly.
 */
export const resolveEmployeeForUser = async (user) => {
  const { companyId, employeeId, id: userId, _id, name, email } = user;
  const uid = userId || _id;
  let emp = null;

  if (employeeId) {
    emp = await Employee.findOne({ _id: employeeId, companyId });
  }

  if (!emp && (uid || email)) {
    emp = await Employee.findOne({
      companyId,
      $or: [
        ...(uid ? [{ userId: uid }] : []),
        ...(email ? [{ officialEmail: email.toLowerCase() }] : []),
      ],
    });
  }

  // If user doesn't have an Employee profile yet, auto-create one in MongoDB
  if (!emp) {
    const [defaultDept, defaultDesig] = await Promise.all([
      Department.findOne({ companyId }),
      Designation.findOne({ companyId }),
    ]);

    const nameParts = (name || 'Staff Member').trim().split(' ');
    const firstName = nameParts[0] || 'Staff';
    const lastName = nameParts.slice(1).join(' ') || 'Member';

    emp = await Employee.create({
      companyId,
      firstName,
      lastName,
      displayName: name || `${firstName} ${lastName}`,
      officialEmail: email?.toLowerCase() || `staff.${Date.now()}@chemsept.in`,
      employeeCode: 'EMP-' + Math.floor(Math.random() * 8999 + 1000),
      userId: uid || null,
      departmentId: defaultDept?._id,
      designationId: defaultDesig?._id,
      status: 'Active',
      joiningDate: new Date(),
    });
  }

  // Ensure bidirectional link
  if (uid && (!emp.userId || !user.employeeId)) {
    if (!emp.userId) {
      emp.userId = uid;
      await emp.save();
    }
    await User.findByIdAndUpdate(uid, { employeeId: emp._id });
  }

  return emp;
};

const toUploadPath = (file) => (file?.path ? `/${file.path.replace(/\\/g, '/')}` : null);

const cleanupTempFile = (file) => {
  if (file?.path && fs.existsSync(file.path)) {
    try {
      fs.unlinkSync(file.path);
    } catch {
      // Ignore cleanup failure
    }
  }
};

/**
 * Strictly verifies attendance identity against HR-registered Face ID or HR-authorized Biometric device.
 */
const verifyAttendanceIdentity = async (req, baseEmp) => {
  const empWithSecrets = await Employee.findById(baseEmp._id).select('+faceDescriptor +biometricDeviceId');

  // 1. Face Recognition Verification (when selfie photo is uploaded)
  if (req.file) {
    if (!empWithSecrets?.faceDescriptor || empWithSecrets.faceDescriptor.length !== 128) {
      cleanupTempFile(req.file);
      return {
        ok: false,
        status: 403,
        message: 'Face ID is not set by HR yet. Please ask HR to register your official face photo first.',
      };
    }

    let liveDescriptor;
    try {
      liveDescriptor = await extractFaceDescriptor(req.file.path);
    } catch (faceErr) {
      cleanupTempFile(req.file);
      return {
        ok: false,
        status: faceErr.statusCode || 400,
        message: faceErr.message,
      };
    }

    const { matched, distance, similarity } = compareFaceDescriptors(liveDescriptor, empWithSecrets.faceDescriptor);
    if (!matched) {
      cleanupTempFile(req.file);
      await logAudit({
        companyId: req.user.companyId,
        userId: req.user.id,
        userName: req.user.name,
        action: 'REJECT',
        module: 'attendance',
        recordId: baseEmp._id,
        newValue: { reason: 'FACE_MISMATCH', similarity, distance },
        req,
      });
      return {
        ok: false,
        status: 403,
        message: `Face mismatch (${similarity}% match). Captured face does not match your HR-registered Face ID. Attendance rejected.`,
      };
    }

    const selfieUri = await toCompactFaceDataUri(req.file.path);
    const persistedPath = selfieUri || toUploadPath(req.file);
    if (selfieUri) cleanupTempFile(req.file);

    return {
      ok: true,
      mode: 'FACE',
      selfiePath: persistedPath,
      faceMatchScore: similarity,
      faceDistance: distance,
      punchSource: req.body?.punchSource === 'Web Portal' ? 'Web Portal' : 'Mobile App',
    };
  }

  // 2. HR-Authorized Device Biometric Verification
  if (req.body?.verificationMethod === 'Device Biometric') {
    const biometricVerified = req.body?.biometricVerified === true || req.body?.biometricVerified === 'true';
    if (!biometricVerified) {
      return {
        ok: false,
        status: 403,
        message: 'Device biometric authentication was not completed.',
      };
    }

    if (!req.body?.biometricDeviceId) {
      return {
        ok: false,
        status: 400,
        message: 'Biometric device identifier is required.',
      };
    }

    // Seamless 1-tap bind if HR authorized biometricSetupAllowed and not yet bound
    if (!empWithSecrets?.biometricDeviceId) {
      if (empWithSecrets?.biometricSetupAllowed) {
        empWithSecrets.biometricDeviceId = String(req.body.biometricDeviceId);
        empWithSecrets.biometricSetupAllowed = false;
        empWithSecrets.biometricEnrolledAt = new Date();
        await empWithSecrets.save();
      } else {
        return {
          ok: false,
          status: 403,
          message: 'Biometric device is not authorized by HR yet. Ask HR to authorize Biometric setup first.',
        };
      }
    }

    if (req.body.biometricDeviceId !== empWithSecrets.biometricDeviceId) {
      await logAudit({
        companyId: req.user.companyId,
        userId: req.user.id,
        userName: req.user.name,
        action: 'REJECT',
        module: 'attendance',
        recordId: baseEmp._id,
        newValue: { reason: 'BIOMETRIC_DEVICE_MISMATCH' },
        req,
      });
      return {
        ok: false,
        status: 403,
        message: 'Biometric mismatch! This device is not the HR-registered biometric device for your account. Attendance rejected.',
      };
    }

    return {
      ok: true,
      mode: 'BIOMETRIC',
      punchSource: 'Mobile App',
    };
  }

  cleanupTempFile(req.file);
  return {
    ok: false,
    status: 403,
    message: 'Verification required: Please use your HR-registered Face ID or Registered Biometric to mark attendance.',
  };
};

export const checkIn = async (req, res) => {
  try {
    const { companyId, id: userId, _id } = req.user;
    const uid = userId || _id;
    const emp = await resolveEmployeeForUser(req.user);
    const empId = emp._id;

    const { now, istDateStr, todayStart, todayEnd, shiftStart, istFormattedTime } = getIndianDateRange();

    // Check if already punched in today (IST calendar day)
    const existing = await Attendance.findOne({
      companyId,
      employeeId: empId,
      $or: [{ dateString: istDateStr }, { date: { $gte: todayStart, $lte: todayEnd } }],
    });

    if (existing && existing.checkInTime) {
      cleanupTempFile(req.file);
      const prevCheckIn = existing.checkInFormatted || new Date(existing.checkInTime).toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
      return ApiResponse.error(
        res,
        `Duplicate check-in rejected: You have already punched in today at ${prevCheckIn}`,
        [],
        400
      );
    }

    const verification = await verifyAttendanceIdentity(req, emp);
    if (!verification.ok) {
      return ApiResponse.error(res, verification.message, [], verification.status);
    }

    // Tamper-proof server India Time - client cannot forge time
    const isLate = now > shiftStart;
    const lateMinutes = isLate ? Math.round((now - shiftStart) / 60000) : 0;
    const isFace = verification.mode === 'FACE';
    const verificationMethod = isFace ? 'Face Capture' : 'Device Biometric';
    const address = req.body?.location || 'ChemSepT Plant (MIDC Chakan)';

    let record;
    if (existing) {
      existing.userId = uid || existing.userId;
      existing.checkInTime = now;
      existing.checkInFormatted = istFormattedTime;
      existing.isLate = isLate;
      existing.lateMinutes = lateMinutes;
      existing.status = 'Present';
      existing.dateString = istDateStr;
      existing.punchSource = verification.punchSource;
      existing.verificationMethod = verificationMethod;
      existing.faceVerified = isFace;
      existing.biometricVerified = !isFace;
      if (isFace) {
        existing.checkInSelfie = verification.selfiePath;
        existing.faceMatchScore = verification.faceMatchScore;
        existing.faceDistance = verification.faceDistance;
      }
      existing.checkInLocation = { address };
      record = await existing.save();
    } else {
      record = await Attendance.create({
        companyId,
        employeeId: empId,
        userId: uid || null,
        date: todayStart,
        dateString: istDateStr,
        checkInTime: now,
        checkInFormatted: istFormattedTime,
        isLate,
        lateMinutes,
        status: 'Present',
        punchSource: verification.punchSource,
        verificationMethod,
        faceVerified: isFace,
        biometricVerified: !isFace,
        checkInSelfie: verification.selfiePath || null,
        faceMatchScore: verification.faceMatchScore ?? null,
        faceDistance: verification.faceDistance ?? null,
        checkInLocation: { address },
      });
    }

    const prefix = isFace
      ? `Face Check-In verified (${verification.faceMatchScore}% match)`
      : 'Biometric Check-In verified';
    return ApiResponse.success(res, `${prefix} at ${istFormattedTime}`, record);
  } catch (error) {
    cleanupTempFile(req.file);
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const checkOut = async (req, res) => {
  try {
    const { companyId } = req.user;
    const emp = await resolveEmployeeForUser(req.user);
    const empId = emp._id;

    const { now, istDateStr, todayStart, todayEnd, istFormattedTime } = getIndianDateRange();

    const record = await Attendance.findOne({
      companyId,
      employeeId: empId,
      $or: [{ dateString: istDateStr }, { date: { $gte: todayStart, $lte: todayEnd } }],
    });

    if (!record || !record.checkInTime) {
      cleanupTempFile(req.file);
      return ApiResponse.error(res, 'Cannot check out without an active check-in today. Please punch in first.', [], 400);
    }

    if (record.checkOutTime) {
      cleanupTempFile(req.file);
      const prevCheckOut = record.checkOutFormatted || new Date(record.checkOutTime).toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
      return ApiResponse.error(res, `Already checked out today at ${prevCheckOut}`, [], 400);
    }

    const verification = await verifyAttendanceIdentity(req, emp);
    if (!verification.ok) {
      return ApiResponse.error(res, verification.message, [], verification.status);
    }

    // Tamper-proof server India Time - calculate working time accurately
    const totalWorkingMinutes = Math.max(0, Math.round((now - record.checkInTime) / 60000));
    const hours = Math.floor(totalWorkingMinutes / 60);
    const mins = totalWorkingMinutes % 60;
    const totalWorkingHours = `${hours}h ${mins}m`;
    const isFace = verification.mode === 'FACE';

    record.checkOutTime = now;
    record.checkOutFormatted = istFormattedTime;
    record.totalWorkingMinutes = totalWorkingMinutes;
    record.totalWorkingHours = totalWorkingHours;
    if (isFace) {
      record.checkOutSelfie = verification.selfiePath;
      record.verificationMethod = 'Face Capture';
      record.faceVerified = true;
      record.faceMatchScore = verification.faceMatchScore;
      record.faceDistance = verification.faceDistance;
    } else {
      record.biometricVerified = true;
    }
    if (req.body?.location) {
      record.checkOutLocation = { address: req.body.location };
    }
    await record.save();

    const prefix = isFace
      ? `Face Check-Out verified (${verification.faceMatchScore}% match)`
      : 'Biometric Check-Out verified';
    return ApiResponse.success(res, `${prefix} at ${istFormattedTime} (${totalWorkingHours})`, record);
  } catch (error) {
    cleanupTempFile(req.file);
    return ApiResponse.error(res, error.message, [], 500);
  }
};

/**
 * Bind employee's hardware device biometric ONLY when authorized by HR.
 * Once bound, biometricSetupAllowed is locked to false so no other device can enroll.
 */
export const enrollBiometricDevice = async (req, res) => {
  try {
    const { biometricDeviceId, biometricVerified } = req.body || {};
    if (!biometricDeviceId || (biometricVerified !== true && biometricVerified !== 'true')) {
      return ApiResponse.error(res, 'Biometric authentication and device ID are required.', [], 400);
    }

    const emp = await resolveEmployeeForUser(req.user);
    if (!emp.biometricSetupAllowed) {
      return ApiResponse.error(
        res,
        'Biometric setup is locked. Only HR can authorize or reset your biometric device registration from the Admin Dashboard.',
        [],
        403
      );
    }

    emp.biometricDeviceId = String(biometricDeviceId);
    emp.biometricSetupAllowed = false;
    emp.biometricEnrolledAt = new Date();
    await emp.save();

    return ApiResponse.success(res, 'Biometric device registered and locked to your profile.', {
      biometricEnrolled: true,
      biometricSetupAllowed: false,
      biometricEnrolledAt: emp.biometricEnrolledAt,
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const getMyPunchStatus = async (req, res) => {
  try {
    const { companyId } = req.user;
    const baseEmp = await resolveEmployeeForUser(req.user);
    const emp = await Employee.findById(baseEmp._id).select('+faceDescriptor +biometricDeviceId');
    const empId = emp._id;

    const { istDateStr, todayStart, todayEnd, istFormattedTime } = getIndianDateRange();

    const record = await Attendance.findOne({
      companyId,
      employeeId: empId,
      $or: [{ dateString: istDateStr }, { date: { $gte: todayStart, $lte: todayEnd } }],
    });

    return ApiResponse.success(res, 'My punch status fetched', {
      serverTimeIST: istFormattedTime,
      dateIST: istDateStr,
      faceEnrolled: Boolean(emp.faceReferencePhoto && emp.faceDescriptor?.length === 128),
      faceReferencePhoto: emp.faceReferencePhoto || null,
      biometricEnrolled: Boolean(emp.biometricDeviceId),
      biometricSetupAllowed: Boolean(emp.biometricSetupAllowed),
      employee: {
        id: emp._id,
        code: emp.employeeCode,
        name: emp.displayName,
        email: emp.officialEmail,
      },
      myPunchToday: record ? {
        id: record._id,
        status: record.status,
        checkInTime: record.checkInTime,
        checkOutTime: record.checkOutTime,
        checkInFormatted: record.checkInFormatted,
        checkOutFormatted: record.checkOutFormatted,
        isLate: record.isLate,
        lateMinutes: record.lateMinutes,
        totalWorkingMinutes: record.totalWorkingMinutes,
        totalWorkingHours: record.totalWorkingHours,
        verificationMethod: record.verificationMethod,
        faceVerified: record.faceVerified,
        faceMatchScore: record.faceMatchScore,
        biometricVerified: record.biometricVerified,
        checkInSelfie: record.checkInSelfie,
        checkOutSelfie: record.checkOutSelfie,
      } : null,
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const pad2 = (n) => String(n).padStart(2, '0');

export const toIstDateString = (d) => {
  if (!d) return null;
  return new Date(d).toLocaleDateString('en-CA', { timeZone: ENV.COMPANY_TIMEZONE || 'Asia/Kolkata' });
};

export const isExecutiveOrHrUser = (user) => {
  const normalizedRole = (user?.roleSlug || user?.roleName || user?.role || '').toUpperCase();
  return Boolean(
    user?.isOwner ||
      [
        'OWNER',
        'MANAGER',
        'HR_ADMIN',
        'HR ADMIN',
        'HR_MANAGER',
        'HR MANAGER',
        'SUPER_ADMIN',
        'SUPER ADMIN',
        'ADMIN',
        'DEPT_MANAGER',
      ].includes(normalizedRole)
  );
};

export const buildEmployeeMonthlyReport = ({ emp, logsForEmp, leavesForEmp, year, month, daysInMonth, todayIstStr }) => {
  const logsByDate = new Map();
  for (const log of logsForEmp) {
    const key = log.dateString || toIstDateString(log.date);
    if (key) logsByDate.set(key, log);
  }

  const leaveRanges = (leavesForEmp || []).map((lv) => ({
    start: toIstDateString(lv.startDate),
    end: toIstDateString(lv.endDate),
    leaveType: lv.leaveType || 'Leave',
    isHalfDay: Boolean(lv.isHalfDay || lv.leaveType === 'Half Day' || lv.totalDays === 0.5),
    halfDaySession: lv.halfDaySession || '',
  }));

  const joiningStr = emp?.joiningDate ? toIstDateString(emp.joiningDate) : null;
  const effectiveJoiningStr = joiningStr && joiningStr <= todayIstStr ? joiningStr : null;

  let presentDays = 0;
  let halfDays = 0;
  let lateDays = 0;
  let approvedLeaveDays = 0;
  let absentDays = 0;
  let sundayDutyDays = 0;
  let workingDaysElapsed = 0;
  let totalWorkingMinutes = 0;
  const days = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const dateString = `${year}-${pad2(month)}-${pad2(d)}`;
    const dayDate = new Date(`${dateString}T00:00:00.000+05:30`);
    const isSunday = dayDate.getDay() === 0;
    const isFuture = dateString > todayIstStr;
    const isBeforeJoining = Boolean(effectiveJoiningStr && dateString < effectiveJoiningStr);
    const dayName = dayDate.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short' });

    const log = logsByDate.get(dateString) || null;
    const leaveMatch = leaveRanges.find((lv) => lv.start && lv.end && dateString >= lv.start && dateString <= lv.end);

    let dayStatus = 'Absent';
    let dayMinutes = 0;

    if (log) {
      dayStatus = log.status || 'Present';
      if (dayStatus === 'Half Day') {
        halfDays += 1;
      } else if (dayStatus === 'Present') {
        presentDays += 1;
        if (isSunday) sundayDutyDays += 1;
      } else if (dayStatus === 'On Leave') {
        approvedLeaveDays += 1;
      }
      if (log.isLate) lateDays += 1;

      dayMinutes = Number(log.totalWorkingMinutes || 0);
      if (!dayMinutes && log.checkInTime && log.checkOutTime) {
        dayMinutes = Math.max(0, Math.round((new Date(log.checkOutTime) - new Date(log.checkInTime)) / 60000));
      }
      totalWorkingMinutes += dayMinutes;

      if (!isSunday && !isFuture && !isBeforeJoining) {
        workingDaysElapsed += 1;
      }
    } else if (leaveMatch) {
      dayStatus = leaveMatch.isHalfDay ? 'Half Day' : 'On Leave';
      if (!isSunday && !isFuture) {
        if (leaveMatch.isHalfDay) {
          halfDays += 1;
        } else {
          approvedLeaveDays += 1;
        }
        workingDaysElapsed += 1;
      }
    } else if (isSunday) {
      dayStatus = 'Weekly Off';
    } else if (isFuture) {
      dayStatus = 'Upcoming';
    } else if (isBeforeJoining) {
      dayStatus = 'Before Joining';
    } else {
      dayStatus = 'Absent';
      absentDays += 1;
      workingDaysElapsed += 1;
    }

    const hrs = Math.floor(dayMinutes / 60);
    const mins = dayMinutes % 60;

    days.push({
      day: d,
      dateString,
      dayName,
      isSunday,
      isFuture,
      status: dayStatus,
      leaveType: leaveMatch?.leaveType || null,
      checkInTime: log?.checkInTime || null,
      checkOutTime: log?.checkOutTime || null,
      checkInFormatted: log?.checkInFormatted || null,
      checkOutFormatted: log?.checkOutFormatted || null,
      isLate: Boolean(log?.isLate),
      lateMinutes: log?.lateMinutes || 0,
      totalWorkingMinutes: dayMinutes,
      totalWorkingHours: log?.totalWorkingHours || (dayMinutes > 0 ? `${hrs}h ${mins}m` : ''),
      verificationMethod: log?.verificationMethod || null,
      punchSource: log?.punchSource || null,
      faceMatchScore: log?.faceMatchScore ?? null,
      checkInSelfie: log?.checkInSelfie || null,
      checkOutSelfie: log?.checkOutSelfie || null,
    });
  }

  const totalHours = Math.floor(totalWorkingMinutes / 60);
  const totalMins = totalWorkingMinutes % 60;
  const attendancePercentage =
    workingDaysElapsed > 0 ? Math.min(100, Math.round(((presentDays + halfDays * 0.5) / workingDaysElapsed) * 100)) : 0;

  return {
    summary: {
      presentDays,
      halfDays,
      lateDays,
      approvedLeaveDays,
      absentDays,
      sundayDutyDays,
      workingDaysElapsed,
      totalWorkingMinutes,
      totalWorkingHours: `${totalHours}h ${totalMins}m`,
      attendancePercentage,
    },
    days,
  };
};

export const getMonthlyAttendance = async (req, res) => {
  try {
    const { companyId } = req.user;
    const nowIstStr = toIstDateString(new Date());
    const [defaultYear, defaultMonth] = nowIstStr.split('-').map(Number);

    const month = Number(req.query.month || defaultMonth);
    const year = Number(req.query.year || defaultYear);

    if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year) || year < 2000 || year > 2100) {
      return ApiResponse.error(res, 'Valid month (1-12) and year are required.', [], 400);
    }

    const daysInMonth = new Date(year, month, 0).getDate();
    const startStr = `${year}-${pad2(month)}-01`;
    const endStr = `${year}-${pad2(month)}-${pad2(daysInMonth)}`;
    const monthStart = new Date(`${startStr}T00:00:00.000+05:30`);
    const monthEnd = new Date(`${endStr}T23:59:59.999+05:30`);
    const monthLabel = new Date(`${startStr}T12:00:00.000+05:30`).toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      month: 'long',
      year: 'numeric',
    });

    const isExecOrHr = isExecutiveOrHrUser(req.user);
    let targetEmployeeId = req.query.employeeId || null;

    if (!isExecOrHr) {
      const selfEmp = await resolveEmployeeForUser(req.user);
      targetEmployeeId = selfEmp._id.toString();
    }

    if (targetEmployeeId) {
      const emp = await Employee.findOne({ _id: targetEmployeeId, companyId, isDeleted: false })
        .populate('departmentId', 'name code')
        .populate('designationId', 'title');

      if (!emp) {
        return ApiResponse.error(res, 'Employee not found', [], 404);
      }

      const [logs, leaves] = await Promise.all([
        Attendance.find({
          companyId,
          employeeId: emp._id,
          $or: [
            { dateString: { $gte: startStr, $lte: endStr } },
            { date: { $gte: monthStart, $lte: monthEnd } },
          ],
        }).sort({ date: 1, checkInTime: 1 }),
        Leave.find({
          companyId,
          employeeId: emp._id,
          status: 'Approved',
          startDate: { $lte: monthEnd },
          endDate: { $gte: monthStart },
        }),
      ]);

      const report = buildEmployeeMonthlyReport({
        emp,
        logsForEmp: logs,
        leavesForEmp: leaves,
        year,
        month,
        daysInMonth,
        todayIstStr: nowIstStr,
      });

      return ApiResponse.success(res, 'Employee monthly attendance fetched', {
        month,
        year,
        monthLabel,
        daysInMonth,
        employee: {
          _id: emp._id,
          displayName: emp.displayName,
          employeeCode: emp.employeeCode,
          officialEmail: emp.officialEmail,
          department: emp.departmentId?.name || 'Operations',
          designation: emp.designationId?.title || 'Staff',
          status: emp.status,
          profilePhoto: emp.faceReferencePhoto || emp.profilePhoto || null,
        },
        summary: report.summary,
        days: report.days,
        logs,
      });
    }

    // Executive / HR / Owner / Manager overview for ALL employees in the selected month
    const [employees, allLogs, allLeaves] = await Promise.all([
      Employee.find({ companyId, isDeleted: false })
        .populate('departmentId', 'name code')
        .populate('designationId', 'title')
        .sort({ displayName: 1 }),
      Attendance.find({
        companyId,
        $or: [
          { dateString: { $gte: startStr, $lte: endStr } },
          { date: { $gte: monthStart, $lte: monthEnd } },
        ],
      }),
      Leave.find({
        companyId,
        status: 'Approved',
        startDate: { $lte: monthEnd },
        endDate: { $gte: monthStart },
      }),
    ]);

    const logsByEmp = new Map();
    for (const log of allLogs) {
      const eid = log.employeeId?.toString();
      if (!eid) continue;
      if (!logsByEmp.has(eid)) logsByEmp.set(eid, []);
      logsByEmp.get(eid).push(log);
    }

    const leavesByEmp = new Map();
    for (const lv of allLeaves) {
      const eid = lv.employeeId?.toString();
      if (!eid) continue;
      if (!leavesByEmp.has(eid)) leavesByEmp.set(eid, []);
      leavesByEmp.get(eid).push(lv);
    }

    const employeeSummaries = employees.map((emp) => {
      const eid = emp._id.toString();
      const { summary } = buildEmployeeMonthlyReport({
        emp,
        logsForEmp: logsByEmp.get(eid) || [],
        leavesForEmp: leavesByEmp.get(eid) || [],
        year,
        month,
        daysInMonth,
        todayIstStr: nowIstStr,
      });
      return {
        _id: emp._id,
        displayName: emp.displayName,
        employeeCode: emp.employeeCode,
        officialEmail: emp.officialEmail,
        departmentId: emp.departmentId?._id || null,
        department: emp.departmentId?.name || 'Operations',
        designation: emp.designationId?.title || 'Staff',
        status: emp.status,
        profilePhoto: emp.faceReferencePhoto || emp.profilePhoto || null,
        ...summary,
      };
    });

    const totalPresent = employeeSummaries.reduce((acc, e) => acc + e.presentDays, 0);
    const totalLate = employeeSummaries.reduce((acc, e) => acc + e.lateDays, 0);
    const avgAttendance =
      employeeSummaries.length > 0
        ? Math.round(employeeSummaries.reduce((acc, e) => acc + e.attendancePercentage, 0) / employeeSummaries.length)
        : 0;

    return ApiResponse.success(res, 'All employees monthly attendance fetched', {
      month,
      year,
      monthLabel,
      daysInMonth,
      companySummary: {
        totalEmployees: employeeSummaries.length,
        totalPresentDays: totalPresent,
        totalLateDays: totalLate,
        averageAttendancePercentage: avgAttendance,
      },
      employees: employeeSummaries,
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const getDailyRegister = async (req, res) => {
  try {
    const { companyId } = req.user;
    if (!isExecutiveOrHrUser(req.user)) {
      return ApiResponse.error(res, 'Forbidden: Only HR, Manager, or Owner can view staff daily register.', [], 403);
    }

    const { istDateStr: todayIstStr } = getIndianDateRange();
    const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(req.query.date || '') ? req.query.date : todayIstStr;
    const targetStart = new Date(`${dateStr}T00:00:00.000+05:30`);
    const targetEnd = new Date(`${dateStr}T23:59:59.999+05:30`);
    const isSunday = targetStart.getDay() === 0;
    const displayDate = targetStart.toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      weekday: 'short',
    });

    const [employees, logs, leaves] = await Promise.all([
      Employee.find({ companyId, isDeleted: false })
        .populate('departmentId', 'name code')
        .populate('designationId', 'title')
        .sort({ displayName: 1 }),
      Attendance.find({
        companyId,
        $or: [
          { dateString: dateStr },
          { date: { $gte: targetStart, $lte: targetEnd } },
        ],
      }),
      Leave.find({
        companyId,
        status: 'Approved',
        startDate: { $lte: targetEnd },
        endDate: { $gte: targetStart },
      }),
    ]);

    const logByEmp = new Map();
    for (const log of logs) {
      if (log.employeeId) logByEmp.set(log.employeeId.toString(), log);
    }

    const leaveByEmp = new Map();
    for (const lv of leaves) {
      if (!lv.employeeId) continue;
      const startStr = toIstDateString(lv.startDate);
      const endStr = toIstDateString(lv.endDate);
      if (startStr && endStr && dateStr >= startStr && dateStr <= endStr) {
        leaveByEmp.set(lv.employeeId.toString(), lv);
      }
    }

    let presentCount = 0;
    let halfDayCount = 0;
    let absentCount = 0;
    let onLeaveCount = 0;
    let lateCount = 0;
    let checkedOutCount = 0;

    const registerEmployees = employees.map((emp) => {
      const eid = emp._id.toString();
      const log = logByEmp.get(eid) || null;
      const lv = leaveByEmp.get(eid) || null;

      let status = isSunday ? 'Weekly Off' : 'Absent';
      if (log) {
        status = log.status || 'Present';
      } else if (lv) {
        status = lv.isHalfDay || lv.leaveType === 'Half Day' ? 'Half Day' : 'On Leave';
      }

      if (status === 'Present') presentCount += 1;
      else if (status === 'Half Day') halfDayCount += 1;
      else if (status === 'On Leave') onLeaveCount += 1;
      else if (status === 'Absent') absentCount += 1;

      if (log?.isLate) lateCount += 1;
      if (log?.checkOutTime) checkedOutCount += 1;

      return {
        _id: emp._id,
        displayName: emp.displayName,
        employeeCode: emp.employeeCode,
        officialEmail: emp.officialEmail,
        department: emp.departmentId?.name || 'Operations',
        designation: emp.designationId?.title || 'Staff',
        profilePhoto: emp.faceReferencePhoto || emp.profilePhoto || null,
        faceReferencePhoto: emp.faceReferencePhoto || null,
        empStatus: emp.status,
        status,
        attendance: log
          ? {
              _id: log._id,
              checkInTime: log.checkInTime,
              checkOutTime: log.checkOutTime,
              checkInFormatted: log.checkInFormatted,
              checkOutFormatted: log.checkOutFormatted,
              totalWorkingMinutes: log.totalWorkingMinutes || 0,
              totalWorkingHours: log.totalWorkingHours || '',
              isLate: Boolean(log.isLate),
              lateMinutes: log.lateMinutes || 0,
              verificationMethod: log.verificationMethod || 'Biometric Gate',
              punchSource: log.punchSource || 'Web Portal',
              faceVerified: Boolean(log.faceVerified),
              faceMatchScore: log.faceMatchScore ?? null,
              biometricVerified: Boolean(log.biometricVerified),
              checkInSelfie: log.checkInSelfie || null,
              checkOutSelfie: log.checkOutSelfie || null,
            }
          : null,
        leave: lv
          ? {
              leaveType: lv.leaveType,
              halfDaySession: lv.halfDaySession || '',
            }
          : null,
      };
    });

    return ApiResponse.success(res, 'Daily attendance register fetched', {
      date: dateStr,
      displayDate,
      isToday: dateStr === todayIstStr,
      isSunday,
      summary: {
        totalStaff: registerEmployees.length,
        presentCount,
        halfDayCount,
        absentCount,
        onLeaveCount,
        lateCount,
        checkedOutCount,
      },
      employees: registerEmployees,
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const markEmployeeAttendance = async (req, res) => {
  try {
    const { companyId } = req.user;
    if (!isExecutiveOrHrUser(req.user)) {
      return ApiResponse.error(res, 'Forbidden: Only HR, Manager, or Owner can mark staff attendance.', [], 403);
    }

    const { employeeId, date, action } = req.body || {};
    const validActions = ['PUNCH_IN', 'PUNCH_OUT', 'Present', 'Half Day', 'Absent'];
    if (!employeeId || !validActions.includes(action)) {
      return ApiResponse.error(res, 'Valid employeeId and action (PUNCH_IN, PUNCH_OUT, Present, Half Day, Absent) are required.', [], 400);
    }

    const emp = await Employee.findOne({ _id: employeeId, companyId, isDeleted: false });
    if (!emp) {
      return ApiResponse.error(res, 'Employee not found', [], 404);
    }

    const { now, istDateStr, shiftStart, istFormattedTime } = getIndianDateRange();
    const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(date || '') ? date : istDateStr;
    const isToday = dateStr === istDateStr;
    const dayStart = new Date(`${dateStr}T00:00:00.000+05:30`);
    const dayEnd = new Date(`${dateStr}T23:59:59.999+05:30`);

    const actionTime = isToday ? now : new Date(`${dateStr}T09:00:00.000+05:30`);
    const formattedActionTime = actionTime.toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    let record = await Attendance.findOne({
      companyId,
      employeeId: emp._id,
      $or: [
        { dateString: dateStr },
        { date: { $gte: dayStart, $lte: dayEnd } },
      ],
    });

    if (action === 'PUNCH_OUT') {
      if (!record || !record.checkInTime) {
        return ApiResponse.error(res, `${emp.displayName} has not punched in on ${dateStr} yet. Punch In first.`, [], 400);
      }
      const outTime = isToday ? now : new Date(`${dateStr}T18:00:00.000+05:30`);
      const outFormatted = outTime.toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
      const totalMins = Math.max(0, Math.round((outTime - new Date(record.checkInTime)) / 60000));
      const totalHrs = `${Math.floor(totalMins / 60)}h ${totalMins % 60}m`;

      record.checkOutTime = outTime;
      record.checkOutFormatted = outFormatted;
      record.totalWorkingMinutes = totalMins;
      record.totalWorkingHours = totalHrs;
      if (record.status === 'Absent') record.status = 'Present';
      await record.save();

      await logAudit({
        companyId,
        userId: req.user.id,
        userName: req.user.name,
        action: 'UPDATE',
        module: 'attendance',
        recordId: record._id,
        newValue: { employee: emp.displayName, date: dateStr, action, checkOutFormatted: outFormatted },
        req,
      });

      return ApiResponse.success(res, `Punch OUT recorded for ${emp.displayName} at ${outFormatted}`, record);
    }

    if (action === 'Absent') {
      if (!record) {
        record = await Attendance.create({
          companyId,
          employeeId: emp._id,
          userId: emp.userId || null,
          date: dayStart,
          dateString: dateStr,
          status: 'Absent',
          isLate: false,
          lateMinutes: 0,
          totalWorkingMinutes: 0,
          totalWorkingHours: '0h 0m',
          punchSource: 'Web Portal',
          verificationMethod: 'Manual / Web',
        });
      } else {
        record.status = 'Absent';
        record.checkInTime = null;
        record.checkOutTime = null;
        record.checkInFormatted = '';
        record.checkOutFormatted = '';
        record.isLate = false;
        record.lateMinutes = 0;
        record.totalWorkingMinutes = 0;
        record.totalWorkingHours = '0h 0m';
        await record.save();
      }

      await logAudit({
        companyId,
        userId: req.user.id,
        userName: req.user.name,
        action: 'UPDATE',
        module: 'attendance',
        recordId: record._id,
        newValue: { employee: emp.displayName, date: dateStr, status: 'Absent' },
        req,
      });

      return ApiResponse.success(res, `${emp.displayName} marked Absent for ${dateStr}`, record);
    }

    // PUNCH_IN, Present, or Half Day
    const targetStatus = action === 'Half Day' ? 'Half Day' : 'Present';
    const isLate = isToday && action === 'PUNCH_IN' ? now > shiftStart : false;
    const lateMinutes = isLate ? Math.round((now - shiftStart) / 60000) : 0;

    if (!record) {
      record = await Attendance.create({
        companyId,
        employeeId: emp._id,
        userId: emp.userId || null,
        date: dayStart,
        dateString: dateStr,
        checkInTime: actionTime,
        checkInFormatted: formattedActionTime,
        isLate,
        lateMinutes,
        status: targetStatus,
        punchSource: 'Web Portal',
        verificationMethod: 'Manual / Web',
        checkInLocation: { address: `Marked by ${req.user.name} (${req.user.roleSlug || 'HR'})` },
      });
    } else {
      record.status = targetStatus;
      record.dateString = dateStr;
      if (!record.checkInTime || action === 'PUNCH_IN') {
        record.checkInTime = actionTime;
        record.checkInFormatted = formattedActionTime;
        record.isLate = isLate;
        record.lateMinutes = lateMinutes;
      }
      if (record.checkOutTime && record.checkInTime) {
        const totalMins = Math.max(0, Math.round((new Date(record.checkOutTime) - new Date(record.checkInTime)) / 60000));
        record.totalWorkingMinutes = totalMins;
        record.totalWorkingHours = `${Math.floor(totalMins / 60)}h ${totalMins % 60}m`;
      }
      await record.save();
    }

    await logAudit({
      companyId,
      userId: req.user.id,
      userName: req.user.name,
      action: 'UPDATE',
      module: 'attendance',
      recordId: record._id,
      newValue: { employee: emp.displayName, date: dateStr, status: targetStatus, action },
      req,
    });

    const msg =
      action === 'PUNCH_IN'
        ? `Punch IN recorded for ${emp.displayName} at ${formattedActionTime}`
        : `${emp.displayName} marked ${targetStatus} for ${dateStr}`;
    return ApiResponse.success(res, msg, record);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const getAttendanceLogs = async (req, res) => {
  try {
    const { companyId, isOwner, roleSlug, role, email } = req.user;
    const { date, employeeId, page = 1, limit = 50 } = req.query;

    const normalizedRole = (roleSlug || role || '').toUpperCase();
    const isExecutiveOrHr = isOwner || 
      normalizedRole === 'OWNER' || 
      normalizedRole === 'MANAGER' || 
      normalizedRole === 'HR_ADMIN' || 
      normalizedRole === 'HR ADMIN' ||
      normalizedRole === 'HR_MANAGER' ||
      normalizedRole === 'SUPER_ADMIN' ||
      normalizedRole === 'ADMIN';

    const query = { companyId };

    if (!isExecutiveOrHr) {
      // Regular employee can ONLY view their own attendance history
      let empId = req.user.employeeId;
      if (!empId) {
        const emp = await Employee.findOne({ companyId, officialEmail: email?.toLowerCase() });
        if (emp) empId = emp._id;
      }
      query.employeeId = empId || null;
    } else if (employeeId) {
      query.employeeId = employeeId;
    }

    if (date) {
      const targetStart = new Date(`${date}T00:00:00.000+05:30`);
      const targetEnd = new Date(`${date}T23:59:59.999+05:30`);
      query.date = { $gte: targetStart, $lte: targetEnd };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [logs, total] = await Promise.all([
      Attendance.find(query)
        .populate('employeeId', 'displayName employeeCode officialEmail faceReferencePhoto profilePhoto')
        .sort({ date: -1, checkInTime: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Attendance.countDocuments(query),
    ]);

    return ApiResponse.success(res, 'Attendance logs fetched successfully', logs, {
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

/**
 * Toggle Sunday Shift / Duty
 * If employees already worked on Sunday, removes the punch (resets to holiday off).
 * If no employees worked on Sunday, records 2 staff members on emergency maintenance duty.
 */
export const toggleSundayDuty = async (req, res) => {
  try {
    const { companyId } = req.user;
    
    // Find closest Sunday (of current week)
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diffToSunday = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;
    const targetSunday = new Date(now);
    targetSunday.setDate(now.getDate() + diffToSunday);
    targetSunday.setHours(0, 0, 0, 0);

    const nextDay = new Date(targetSunday);
    nextDay.setDate(nextDay.getDate() + 1);

    const existingSundayPunches = await Attendance.find({
      companyId,
      date: { $gte: targetSunday, $lt: nextDay },
    });

    if (existingSundayPunches.length > 0) {
      // Delete punches to reset Sunday to Weekly Off
      await Attendance.deleteMany({
        companyId,
        date: { $gte: targetSunday, $lt: nextDay },
      });

      return ApiResponse.success(res, 'Sunday attendance reset to official Weekly Off (0 attendees)', {
        isSundayWorked: false,
        presentCount: 0,
      });
    } else {
      // Find 2 active employees to assign Sunday duty (e.g. Plant Maintenance & Reactor Ops)
      const employees = await Employee.find({ companyId, isDeleted: false }).limit(2);
      if (employees.length === 0) {
        return ApiResponse.error(res, 'No active employees found to assign Sunday duty', [], 400);
      }

      const checkInTime = new Date(targetSunday);
      checkInTime.setHours(8, 30, 0, 0);

      const checkOutTime = new Date(targetSunday);
      checkOutTime.setHours(16, 30, 0, 0);

      for (const emp of employees) {
        await Attendance.create({
          companyId,
          employeeId: emp._id,
          date: targetSunday,
          checkInTime,
          checkOutTime,
          totalWorkingMinutes: 480,
          isLate: false,
          lateMinutes: 0,
          status: 'Present',
          checkInLocation: { address: 'Chakan Plant - Sunday Maintenance & Emergency Duty' },
        });
      }

      return ApiResponse.success(res, `Sunday shift logged successfully for ${employees.length} employees`, {
        isSundayWorked: true,
        presentCount: employees.length,
        employees: employees.map((e) => e.displayName),
      });
    }
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};


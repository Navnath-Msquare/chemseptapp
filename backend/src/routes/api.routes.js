import express from 'express';
import { authMiddleware, authenticateUser } from '../middlewares/auth.middleware.js';
import { 
  authorizeRoles, 
  authorizePermission, 
  authorizeRolesOrPermission,
  checkPermission, 
  restrictHRFromManufacturing,
  verifyCompanyAccess 
} from '../middlewares/rbac.middleware.js';
import { attendancePhotoUpload, documentUpload, faceEnrollUpload, noticeUpload, uploadMiddleware } from '../middlewares/upload.middleware.js';
import { verifyOwnership } from '../middlewares/ownership.middleware.js';

// Controllers
import * as authCtrl from '../controllers/auth.controller.js';
import * as dashCtrl from '../controllers/dashboard.controller.js';
import * as compCtrl from '../controllers/company.controller.js';
import * as userCtrl from '../controllers/user.controller.js';
import * as empCtrl from '../controllers/employee.controller.js';
import * as deptCtrl from '../controllers/department.controller.js';
import * as desigCtrl from '../controllers/designation.controller.js';
import * as roleCtrl from '../controllers/role.controller.js';
import * as attCtrl from '../controllers/attendance.controller.js';
import * as leaveCtrl from '../controllers/leave.controller.js';
import * as shortLeaveCtrl from '../controllers/shortLeave.controller.js';
import * as taskCtrl from '../controllers/taskSheet.controller.js';
import * as timeCtrl from '../controllers/timesheet.controller.js';
import * as noticeCtrl from '../controllers/notice.controller.js';
import * as docCtrl from '../controllers/document.controller.js';
import * as notifCtrl from '../controllers/notification.controller.js';
import * as mfgCtrl from '../controllers/manufacturing.controller.js';
import * as sysCtrl from '../controllers/system.controller.js';
import * as payrollCtrl from '../controllers/payroll.controller.js';

const router = express.Router();

// ============================================================================
// 1. AUTHENTICATION & ACCESS TOKEN LIFECYCLE
// ============================================================================
router.post('/auth/login', authCtrl.login);
router.post('/auth/logout', authenticateUser, authCtrl.logout);
router.post('/auth/refresh-token', authCtrl.refreshToken);
router.post('/auth/forgot-password', authCtrl.forgotPassword);
router.post('/auth/reset-password', authCtrl.resetPassword);
router.get('/auth/me', authenticateUser, authCtrl.getMe);
router.put('/auth/me', authenticateUser, authCtrl.updateMyProfile);

// ============================================================================
// 2. SEPARATE ROLE-BASED DASHBOARD APIS
// ============================================================================
// Owner Executive Dashboard (Prakash Bandgar)
router.get('/owner/dashboard', authenticateUser, authorizeRoles('OWNER'), dashCtrl.getOwnerDashboard);

// Manager Operations Dashboard
router.get('/manager/dashboard', authenticateUser, authorizeRoles('OWNER', 'MANAGER'), dashCtrl.getManagerDashboard);

// HR Administrator Dashboard
router.get('/hr/dashboard', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'HR_ADMIN'), dashCtrl.getHrDashboard);

// Employee Self-Service Dashboard
router.get('/employee/dashboard', authenticateUser, dashCtrl.getEmployeeDashboard);

// Unified Dashboard Analytics (Compatible with Admin Dashboard)
router.get('/dashboard/stats', authenticateUser, dashCtrl.getDashboardStats);

// ============================================================================
// 3. ROLE-BASED USER MANAGEMENT APIS
// ============================================================================
router.post('/users', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'HR_ADMIN'), userCtrl.createUser);
router.get('/users', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'HR_ADMIN'), userCtrl.getUsers);
router.get('/users/:id', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'HR_ADMIN'), userCtrl.getUserById);
router.put('/users/:id', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'HR_ADMIN'), userCtrl.updateUser);
router.patch('/users/:id/status', authenticateUser, authorizeRoles('OWNER', 'MANAGER'), userCtrl.toggleUserStatus);
router.post('/users/:id/assign-role', authenticateUser, authorizeRoles('OWNER', 'MANAGER'), userCtrl.assignRole);

// ============================================================================
// 4. COMPANY NOTICES MANAGEMENT MODULE
// ============================================================================
// Published notices for employees & mobile application
router.get('/notices/published', authenticateUser, noticeCtrl.getPublishedNotices);

// Notice management endpoints (Owner, Manager, and Admin HR upload; ALL employees can view)
router.post('/notices', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'HR_ADMIN', 'SUPER_ADMIN'), noticeUpload, noticeCtrl.createNotice);
router.get('/notices', authenticateUser, noticeCtrl.getNotices);
router.get('/notices/:id', authenticateUser, noticeCtrl.getNoticeById);
router.put('/notices/:id', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'HR_ADMIN', 'SUPER_ADMIN'), noticeUpload, noticeCtrl.updateNotice);
router.delete('/notices/:id', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'HR_ADMIN', 'SUPER_ADMIN'), noticeCtrl.deleteNotice);
router.patch('/notices/:id/publish', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'HR_ADMIN', 'SUPER_ADMIN'), noticeCtrl.publishNotice);
router.patch('/notices/:id/unpublish', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'HR_ADMIN', 'SUPER_ADMIN'), noticeCtrl.unpublishNotice);

// ============================================================================
// 5. COMPANY DOCUMENTS MANAGEMENT MODULE
// ============================================================================
router.post('/documents', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'HR_ADMIN'), documentUpload, docCtrl.uploadDocument);
router.get('/documents', authenticateUser, docCtrl.getDocuments);
router.get('/documents/:id', authenticateUser, docCtrl.getDocumentById);
router.get('/documents/:id/download', authenticateUser, docCtrl.downloadDocument);
router.put('/documents/:id', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'HR_ADMIN'), docCtrl.updateDocument);
router.delete('/documents/:id', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'HR_ADMIN'), docCtrl.deleteDocument);

// ============================================================================
// 6. NOTIFICATION SYSTEM APIS
// ============================================================================
router.get('/notifications', authenticateUser, notifCtrl.getNotifications);
router.get('/notifications/unread', authenticateUser, notifCtrl.getUnreadNotifications);
router.patch('/notifications/read-all', authenticateUser, notifCtrl.markAllNotificationsAsRead);
router.patch('/notifications/:id/read', authenticateUser, notifCtrl.markNotificationAsRead);

// ============================================================================
// 7. COMPANY MANAGEMENT
// ============================================================================
router.get('/company/profile', authenticateUser, compCtrl.getCompanyProfile);
router.put('/company/profile', authenticateUser, checkPermission('company', 'edit'), compCtrl.updateCompanyProfile);

// ============================================================================
// 8. EMPLOYEE MANAGEMENT (Anti-IDOR & Privacy protected)
// ============================================================================
router.get('/employees', authenticateUser, authorizeRolesOrPermission(['OWNER', 'MANAGER', 'HR_ADMIN'], 'employee', 'view'), empCtrl.getEmployees);
router.put('/employees/me', authenticateUser, authCtrl.updateMyProfile);
router.get('/employees/:id', authenticateUser, authorizeRolesOrPermission(['OWNER', 'MANAGER', 'HR_ADMIN'], 'employee', 'view'), empCtrl.getEmployeeById);
router.post('/employees', authenticateUser, checkPermission('employee', 'create'), empCtrl.createEmployee);
router.put('/employees/:id', authenticateUser, checkPermission('employee', 'edit'), empCtrl.updateEmployee);
router.post('/employees/:id/face-enroll', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'HR_ADMIN', 'SUPER_ADMIN'), faceEnrollUpload, empCtrl.enrollEmployeeFace);
router.post('/employees/:id/biometric-authorize', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'HR_ADMIN', 'SUPER_ADMIN'), empCtrl.authorizeEmployeeBiometric);
router.delete('/employees/:id', authenticateUser, checkPermission('employee', 'delete'), empCtrl.deleteEmployee);

// ============================================================================
// 9. DEPARTMENT & DESIGNATION
// ============================================================================
router.get('/departments', authenticateUser, deptCtrl.getDepartments);
router.post('/departments', authenticateUser, checkPermission('department', 'create'), deptCtrl.createDepartment);
router.get('/designations', authenticateUser, desigCtrl.getDesignations);
router.post('/designations', authenticateUser, checkPermission('designation', 'create'), desigCtrl.createDesignation);

// ============================================================================
// 10. ROLES & PERMISSIONS
// ============================================================================
router.get('/roles', authenticateUser, checkPermission('role', 'view'), roleCtrl.getRoles);
router.put('/roles/:id/permissions', authenticateUser, checkPermission('role', 'edit'), roleCtrl.updateRolePermissions);

// ============================================================================
// 11. ATTENDANCE MANAGEMENT
// ============================================================================
router.post('/attendance/check-in', authenticateUser, attendancePhotoUpload, attCtrl.checkIn);
router.post('/attendance/check-out', authenticateUser, attendancePhotoUpload, attCtrl.checkOut);
router.post('/attendance/enroll-biometric', authenticateUser, attCtrl.enrollBiometricDevice);
router.post('/attendance/punch', authenticateUser, attendancePhotoUpload, (req, res) => {
  if (req.body?.type === 'OUT') return attCtrl.checkOut(req, res);
  return attCtrl.checkIn(req, res);
});
router.get('/attendance/my-status', authenticateUser, attCtrl.getMyPunchStatus);
router.get('/attendance/daily-register', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'HR_ADMIN'), attCtrl.getDailyRegister);
router.post('/attendance/mark', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'HR_ADMIN'), attCtrl.markEmployeeAttendance);
router.get('/attendance/monthly', authenticateUser, attCtrl.getMonthlyAttendance);
router.get('/attendance', authenticateUser, attCtrl.getAttendanceLogs);
router.post('/attendance/toggle-sunday-duty', authenticateUser, attCtrl.toggleSundayDuty);

// ============================================================================
// 12. LEAVES & SHORT LEAVES
// ============================================================================
router.post('/leaves', authenticateUser, leaveCtrl.applyLeave);
router.get('/leaves', authenticateUser, leaveCtrl.getLeaves);
router.patch('/leaves/:id/status', authenticateUser, checkPermission('leave', 'approve'), leaveCtrl.updateLeaveStatus);

router.post('/short-leaves', authenticateUser, shortLeaveCtrl.applyShortLeave);
router.get('/short-leaves', authenticateUser, shortLeaveCtrl.getShortLeaves);
router.patch('/short-leaves/:id/status', authenticateUser, checkPermission('short_leave', 'approve'), shortLeaveCtrl.updateShortLeaveStatus);

// ============================================================================
// 13. DAILY TASK SHEETS & TIMESHEETS
// ============================================================================
router.post('/tasks', authenticateUser, taskCtrl.submitTaskSheet);
router.get('/tasks', authenticateUser, taskCtrl.getTaskSheets);
router.patch('/tasks/:id/review', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'SUPER_ADMIN'), taskCtrl.reviewTaskSheet);

router.get('/timesheets', authenticateUser, timeCtrl.getTimesheets);
router.post('/timesheets', authenticateUser, timeCtrl.createTimesheet);

// ============================================================================
// 13B. PAGARBOOK PAYROLL & STAFF KHATA
// ============================================================================
router.get('/payroll/summary', authenticateUser, payrollCtrl.getPayrollSummary);
router.post('/payroll/entries', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'HR_ADMIN'), payrollCtrl.createPayrollEntry);
router.delete('/payroll/entries/:id', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'HR_ADMIN'), payrollCtrl.deletePayrollEntry);
router.patch('/payroll/salary-config/:employeeId', authenticateUser, authorizeRoles('OWNER', 'MANAGER', 'HR_ADMIN'), payrollCtrl.updateEmployeeSalaryConfig);

// ============================================================================
// 14. MANUFACTURING SUITE (HR_ADMIN STRICTLY RESTRICTED)
// ============================================================================
router.get('/products', authenticateUser, restrictHRFromManufacturing, mfgCtrl.getProducts);
router.post('/products', authenticateUser, restrictHRFromManufacturing, checkPermission('product', 'create'), mfgCtrl.createProduct);

router.get('/production/orders', authenticateUser, restrictHRFromManufacturing, mfgCtrl.getProductionOrders);
router.post('/production/orders', authenticateUser, restrictHRFromManufacturing, checkPermission('production', 'create'), mfgCtrl.createProductionOrder);

router.get('/inventory', authenticateUser, restrictHRFromManufacturing, mfgCtrl.getInventory);
router.post('/inventory/:id/transaction', authenticateUser, restrictHRFromManufacturing, checkPermission('inventory', 'edit'), mfgCtrl.recordInventoryTransaction);

router.get('/purchase/orders', authenticateUser, restrictHRFromManufacturing, mfgCtrl.getPurchaseOrders);
router.get('/quality/inspections', authenticateUser, restrictHRFromManufacturing, mfgCtrl.getQualityInspections);
router.get('/maintenance/machines', authenticateUser, restrictHRFromManufacturing, mfgCtrl.getMachines);

// ============================================================================
// 15. AUDIT LOGS
// ============================================================================
router.get('/audit-logs', authenticateUser, checkPermission('audit_log', 'view'), sysCtrl.getAuditLogs);

export default router;

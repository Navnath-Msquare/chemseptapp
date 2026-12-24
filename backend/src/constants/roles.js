export const ROLES = {
  OWNER: 'OWNER',
  MANAGER: 'MANAGER',
  HR_ADMIN: 'HR_ADMIN',
  EMPLOYEE: 'EMPLOYEE',
  // Backward compatibility alias mappings
  SUPER_ADMIN: 'OWNER',
  ADMIN: 'MANAGER',
  HR_MANAGER: 'HR_ADMIN',
  DEPT_MANAGER: 'MANAGER',
};

export const ROLE_DISPLAY_NAMES = {
  OWNER: 'Company Owner',
  MANAGER: 'General Manager',
  HR_ADMIN: 'HR Administrator',
  EMPLOYEE: 'Staff Employee',
};

export const PERMISSIONS = {
  VIEW: 'view',
  CREATE: 'create',
  EDIT: 'edit',
  DELETE: 'delete',
  APPROVE: 'approve',
  REJECT: 'reject',
  EXPORT: 'export',
};

export const MODULES = {
  COMPANY: 'company',
  EMPLOYEE: 'employee',
  DEPARTMENT: 'department',
  DESIGNATION: 'designation',
  ROLE: 'role',
  USER: 'user',
  ATTENDANCE: 'attendance',
  LEAVE: 'leave',
  SHORT_LEAVE: 'short_leave',
  TASK_SHEET: 'task_sheet',
  TIMESHEET: 'timesheet',
  DOCUMENT: 'document',
  NOTICE: 'notice',
  NOTIFICATION: 'notification',
  REPORT: 'report',
  AUDIT_LOG: 'audit_log',
  // Manufacturing modules (restricted from HR_ADMIN)
  PRODUCT: 'product',
  PRODUCTION: 'production',
  INVENTORY: 'inventory',
  PURCHASE: 'purchase',
  QUALITY: 'quality',
  MAINTENANCE: 'maintenance',
};

export const MANUFACTURING_MODULES = [
  MODULES.PRODUCT,
  MODULES.PRODUCTION,
  MODULES.INVENTORY,
  MODULES.PURCHASE,
  MODULES.QUALITY,
  MODULES.MAINTENANCE,
];

export const HR_MODULES = [
  MODULES.EMPLOYEE,
  MODULES.DEPARTMENT,
  MODULES.DESIGNATION,
  MODULES.ATTENDANCE,
  MODULES.LEAVE,
  MODULES.SHORT_LEAVE,
  MODULES.TASK_SHEET,
  MODULES.TIMESHEET,
  MODULES.DOCUMENT,
  MODULES.NOTIFICATION,
];


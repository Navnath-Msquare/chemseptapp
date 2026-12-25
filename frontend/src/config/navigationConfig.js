import {
  LayoutDashboard,
  Building2,
  Users,
  Network,
  BadgePercent,
  ShieldCheck,
  CalendarCheck,
  CalendarOff,
  Clock,
  FileCheck2,
  Timer,
  Boxes,
  Factory,
  Warehouse,
  ShoppingCart,
  CheckCircle2,
  Wrench,
  FileText,
  Bell,
  BarChart3,
  History,
  Settings,
  Megaphone,
  UserCheck,
  UploadCloud,
  FileSpreadsheet,
  FolderLock,
  UserCircle,
  Wallet
} from 'lucide-react';

export const getNavigationForRole = (roleSlug, isOwner = false) => {
  const normalized = (roleSlug || '').toUpperCase();

  // 1. OWNER NAVIGATION (Full access)
  if (isOwner || normalized === 'OWNER' || normalized === 'SUPER ADMIN') {
    return [
      {
        title: 'MAIN',
        items: [
          { name: 'Dashboard', path: '/owner/dashboard', icon: LayoutDashboard },
          { name: 'Company Overview', path: '/company', icon: Building2 },
        ],
      },
      {
        title: 'COMPANY MANAGEMENT',
        items: [
          { name: 'Company Profile', path: '/company', icon: Building2 },
          { name: 'Employee Management', path: '/employees', icon: Users },
          { name: 'Department Management', path: '/departments', icon: Network },
          { name: 'Designation Management', path: '/designations', icon: BadgePercent },
          { name: 'Role & Permissions', path: '/roles', icon: ShieldCheck },
        ],
      },
      {
        title: 'HR MANAGEMENT',
        items: [
          { name: 'Attendance Management', path: '/attendance', icon: CalendarCheck },
          { name: 'Payroll & Staff Khata', path: '/payroll', icon: Wallet },
          { name: 'Leave Management', path: '/leaves', icon: CalendarOff },
          { name: 'Short Leave Management', path: '/short-leaves', icon: Clock },
          { name: 'Work Management & Tasks', path: '/tasks', icon: FileCheck2 },
          { name: 'Timesheet Management', path: '/timesheets', icon: Timer },
        ],
      },
      {
        title: 'MANUFACTURING',
        items: [
          { name: 'Product Management', path: '/products', icon: Boxes },
          { name: 'Production Management', path: '/production', icon: Factory },
          { name: 'Inventory Management', path: '/inventory', icon: Warehouse },
          { name: 'Purchase Management', path: '/purchase', icon: ShoppingCart },
          { name: 'Quality Management', path: '/quality', icon: CheckCircle2 },
          { name: 'Machine Maintenance', path: '/maintenance', icon: Wrench },
        ],
      },
      {
        title: 'OPERATIONS',
        items: [
          { name: 'Document Management', path: '/documents', icon: FileText },
          { name: 'Notice Management', path: '/notices', icon: Megaphone, badge: 'Full' },
          { name: 'Notifications', path: '/notifications', icon: Bell },
          { name: 'Reports & Analytics', path: '/reports', icon: BarChart3 },
          { name: 'Audit Logs', path: '/audit-logs', icon: History },
        ],
      },
      {
        title: 'SETTINGS',
        items: [
          { name: 'Company Settings', path: '/settings', icon: Settings },
          { name: 'User Management', path: '/users', icon: UserCheck },
          { name: 'System Settings', path: '/settings', icon: ShieldCheck },
        ],
      },
    ];
  }

  // 2. MANAGER NAVIGATION (All company dashboard details, notices, manufacturing, HR; no ownership transfer)
  if (normalized === 'MANAGER') {
    return [
      {
        title: 'MAIN',
        items: [
          { name: 'Manager Dashboard', path: '/manager/dashboard', icon: LayoutDashboard },
          { name: 'Company Overview', path: '/company', icon: Building2 },
        ],
      },
      {
        title: 'OPERATIONS & STAFF',
        items: [
          { name: 'Employee Management', path: '/employees', icon: Users },
          { name: 'Department Management', path: '/departments', icon: Network },
          { name: 'Attendance Management', path: '/attendance', icon: CalendarCheck },
          { name: 'Payroll & Staff Khata', path: '/payroll', icon: Wallet },
          { name: 'Leave Management', path: '/leaves', icon: CalendarOff },
          { name: 'Short Leave Management', path: '/short-leaves', icon: Clock },
          { name: 'Work Management & Tasks', path: '/tasks', icon: FileCheck2 },
          { name: 'Timesheet Management', path: '/timesheets', icon: Timer },
        ],
      },
      {
        title: 'MANUFACTURING & PLANT',
        items: [
          { name: 'Product Management', path: '/products', icon: Boxes },
          { name: 'Production Management', path: '/production', icon: Factory },
          { name: 'Inventory Management', path: '/inventory', icon: Warehouse },
          { name: 'Purchase Management', path: '/purchase', icon: ShoppingCart },
          { name: 'Quality Management', path: '/quality', icon: CheckCircle2 },
          { name: 'Machine Maintenance', path: '/maintenance', icon: Wrench },
        ],
      },
      {
        title: 'DOCUMENTS & NOTICES',
        items: [
          { name: 'Document Management', path: '/documents', icon: FileText },
          { name: 'Notice Management', path: '/notices', icon: Megaphone, badge: 'Publisher' },
          { name: 'Reports & Analytics', path: '/reports', icon: BarChart3 },
          { name: 'Notifications', path: '/notifications', icon: Bell },
        ],
      },
    ];
  }

  // 3. HR ADMIN NAVIGATION (STRICTLY HR MODULES ONLY - ZERO MANUFACTURING)
  if (normalized === 'HR_ADMIN' || normalized === 'HR ADMIN') {
    return [
      {
        title: 'MAIN',
        items: [
          { name: 'HR Dashboard', path: '/hr/dashboard', icon: LayoutDashboard },
          { name: 'Company Overview', path: '/company', icon: Building2 },
        ],
      },
      {
        title: 'EMPLOYEE MANAGEMENT',
        items: [
          { name: 'Employee Management', path: '/employees', icon: Users },
          { name: 'Department Management', path: '/departments', icon: Network },
          { name: 'Designation Management', path: '/designations', icon: BadgePercent },
        ],
      },
      {
        title: 'ATTENDANCE',
        items: [
          { name: 'Attendance Management', path: '/attendance', icon: CalendarCheck },
          { name: 'Payroll & Staff Khata', path: '/payroll', icon: Wallet },
        ],
      },
      {
        title: 'LEAVE MANAGEMENT',
        items: [
          { name: 'Leave Requests', path: '/leaves', icon: CalendarOff },
          { name: 'Short Leave Management', path: '/short-leaves', icon: Clock },
        ],
      },
      {
        title: 'MY WORK',
        items: [
          { name: 'Daily Work Sheet', path: '/tasks', icon: FileCheck2 },
          { name: 'Timesheets', path: '/timesheets', icon: Timer },
        ],
      },
      {
        title: 'DOCUMENTS',
        items: [
          { name: 'Company Documents', path: '/documents', icon: FileText, badge: 'Upload' },
        ],
      },
      {
        title: 'COMMUNICATION',
        items: [
          { name: 'Company Notices', path: '/notices', icon: Megaphone, badge: 'Upload' },
          { name: 'Notifications', path: '/notifications', icon: Bell },
        ],
      },
      {
        title: 'REPORTS & SETTINGS',
        items: [
          { name: 'HR Reports', path: '/reports', icon: BarChart3 },
          { name: 'HR Profile & Policy', path: '/settings', icon: Settings },
        ],
      },
    ];
  }

  // 4. EMPLOYEE NAVIGATION (STRICTLY OWN PERSONAL RECORDS & PUBLISHED NOTICES)
  return [
    {
      title: 'MAIN',
      items: [
        { name: 'My Dashboard', path: '/employee/dashboard', icon: LayoutDashboard },
      ],
    },
    {
      title: 'MY ATTENDANCE',
      items: [
        { name: 'My Attendance', path: '/attendance', icon: CalendarCheck },
        { name: 'My Salary & Payslips', path: '/payroll', icon: Wallet },
      ],
    },
    {
      title: 'MY LEAVES',
      items: [
        { name: 'Leave Requests & Balance', path: '/leaves', icon: CalendarOff },
        { name: 'Short Leave Requests', path: '/short-leaves', icon: Clock },
      ],
    },
    {
      title: 'MY WORK',
      items: [
        { name: 'Daily Task Sheets', path: '/tasks', icon: FileCheck2 },
        { name: 'My Timesheets', path: '/timesheets', icon: Timer },
      ],
    },
    {
      title: 'COMPANY INFORMATION',
      items: [
        { name: 'About ChemSepT', path: '/company', icon: Building2 },
        { name: 'Shared Documents', path: '/documents', icon: FileText },
        { name: 'Company Notices', path: '/notices', icon: Megaphone },
        { name: 'Notifications', path: '/notifications', icon: Bell },
      ],
    },
    {
      title: 'MY PROFILE',
      items: [
        { name: 'Profile & Security', path: '/settings', icon: UserCircle },
      ],
    },
  ];
};


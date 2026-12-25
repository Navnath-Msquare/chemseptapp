import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth, getRoleDashboardPath } from './context/AuthContext';
import Layout from './components/layout/Layout';

// Auth
import Login from './pages/auth/Login';

// Role Dashboards
import OwnerDashboard from './pages/dashboard/OwnerDashboard';
import ManagerDashboard from './pages/dashboard/ManagerDashboard';
import HrDashboard from './pages/dashboard/HrDashboard';
import EmployeeDashboard from './pages/dashboard/EmployeeDashboard';
import Dashboard from './pages/dashboard/Dashboard'; // Legacy executive overview

// Notice & User Management
import NoticeManagement from './pages/notices/NoticeManagement';
import UserManagement from './pages/users/UserManagement';

// Company & HR Modules
import CompanyProfile from './pages/company/CompanyProfile';
import EmployeeManagement from './pages/employees/EmployeeManagement';
import DepartmentManagement from './pages/departments/DepartmentManagement';
import DesignationManagement from './pages/designations/DesignationManagement';
import RolePermissionManagement from './pages/roles/RolePermissionManagement';

// HR Operations
import AttendanceManagement from './pages/attendance/AttendanceManagement';
import PayrollKhata from './pages/payroll/PayrollKhata';
import LeaveManagement from './pages/leaves/LeaveManagement';
import ShortLeaveManagement from './pages/short-leaves/ShortLeaveManagement';
import DailyTaskSheets from './pages/tasks/DailyTaskSheets';
import TimesheetManagement from './pages/timesheets/TimesheetManagement';

// Manufacturing Modules (Restricted from HR Admin & regular employees)
import ProductManagement from './pages/products/ProductManagement';
import ProductionManagement from './pages/production/ProductionManagement';
import InventoryManagement from './pages/inventory/InventoryManagement';
import PurchaseManagement from './pages/purchase/PurchaseManagement';
import QualityManagement from './pages/quality/QualityManagement';
import MachineMaintenance from './pages/maintenance/MachineMaintenance';

// System & Reports
import DocumentManagement from './pages/documents/DocumentManagement';
import Notifications from './pages/notifications/Notifications';
import ReportsAnalytics from './pages/reports/ReportsAnalytics';
import AuditLogs from './pages/audit-logs/AuditLogs';
import SettingsPage from './pages/settings/Settings';

// Base Protected Route
const ProtectedRoute = ({ children, allowedRoles = null, restrictedRoles = [] }) => {
  const { isAuthenticated, loading, roleSlug, isOwner } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FB]">
        <div className="w-8 h-8 border-4 border-[#163B67] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Owner always has company-wide bypass
  if (isOwner) {
    return children;
  }

  // Restricted roles check (e.g., HR_ADMIN restricted from manufacturing)
  if (restrictedRoles.includes(roleSlug)) {
    return <Navigate to={getRoleDashboardPath(roleSlug, isOwner)} replace />;
  }

  // Allowed roles check if specified
  if (allowedRoles && !allowedRoles.includes(roleSlug)) {
    return <Navigate to={getRoleDashboardPath(roleSlug, isOwner)} replace />;
  }

  return children;
};

// Smart Redirector for generic /dashboard path
const DashboardRedirect = () => {
  const { roleSlug, isOwner, loading, isAuthenticated } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={getRoleDashboardPath(roleSlug, isOwner)} replace />;
};

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Auth Route */}
          <Route path="/login" element={<Login />} />

          {/* Root Redirects */}
          <Route path="/" element={<DashboardRedirect />} />
          <Route path="/dashboard" element={<DashboardRedirect />} />

          {/* 1. OWNER DASHBOARD */}
          <Route
            path="/owner/dashboard"
            element={
              <ProtectedRoute allowedRoles={['OWNER', 'SUPER ADMIN']}>
                <Layout title="Owner Executive Suite">
                  <OwnerDashboard />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* 2. MANAGER DASHBOARD */}
          <Route
            path="/manager/dashboard"
            element={
              <ProtectedRoute allowedRoles={['MANAGER', 'OWNER', 'SUPER ADMIN']}>
                <Layout title="Plant Operations Manager">
                  <ManagerDashboard />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* 3. HR ADMIN DASHBOARD */}
          <Route
            path="/hr/dashboard"
            element={
              <ProtectedRoute allowedRoles={['HR_ADMIN', 'HR ADMIN', 'OWNER', 'SUPER ADMIN']}>
                <Layout title="Human Resources Administration">
                  <HrDashboard />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* 4. EMPLOYEE DASHBOARD */}
          <Route
            path="/employee/dashboard"
            element={
              <ProtectedRoute>
                <Layout title="Employee Portal">
                  <EmployeeDashboard />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Notice Management (Owner/Manager manage, HR View-Only, Employee View) */}
          <Route
            path="/notices"
            element={
              <ProtectedRoute>
                <Layout title="Company Notice Board">
                  <NoticeManagement />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* User Management (Owner / Super Admin) */}
          <Route
            path="/users"
            element={
              <ProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'SUPER ADMIN']}>
                <UserManagement />
              </ProtectedRoute>
            }
          />

          {/* Company & Employees */}
          <Route
            path="/company"
            element={
              <ProtectedRoute>
                <CompanyProfile />
              </ProtectedRoute>
            }
          />

          <Route
            path="/employees"
            element={
              <ProtectedRoute restrictedRoles={['EMPLOYEE']}>
                <EmployeeManagement />
              </ProtectedRoute>
            }
          />

          <Route
            path="/departments"
            element={
              <ProtectedRoute restrictedRoles={['EMPLOYEE']}>
                <DepartmentManagement />
              </ProtectedRoute>
            }
          />

          <Route
            path="/designations"
            element={
              <ProtectedRoute restrictedRoles={['EMPLOYEE']}>
                <DesignationManagement />
              </ProtectedRoute>
            }
          />

          <Route
            path="/roles"
            element={
              <ProtectedRoute allowedRoles={['OWNER', 'SUPER ADMIN']}>
                <RolePermissionManagement />
              </ProtectedRoute>
            }
          />

          {/* HR Management */}
          <Route
            path="/attendance"
            element={
              <ProtectedRoute>
                <AttendanceManagement />
              </ProtectedRoute>
            }
          />

          <Route
            path="/payroll"
            element={
              <ProtectedRoute>
                <PayrollKhata />
              </ProtectedRoute>
            }
          />

          <Route
            path="/leaves"
            element={
              <ProtectedRoute>
                <LeaveManagement />
              </ProtectedRoute>
            }
          />

          <Route
            path="/short-leaves"
            element={
              <ProtectedRoute>
                <ShortLeaveManagement />
              </ProtectedRoute>
            }
          />

          <Route
            path="/tasks"
            element={
              <ProtectedRoute>
                <DailyTaskSheets />
              </ProtectedRoute>
            }
          />

          <Route
            path="/timesheets"
            element={
              <ProtectedRoute>
                <TimesheetManagement />
              </ProtectedRoute>
            }
          />

          {/* Manufacturing (STRICTLY RESTRICTED FROM HR_ADMIN & EMPLOYEE) */}
          <Route
            path="/products"
            element={
              <ProtectedRoute restrictedRoles={['HR_ADMIN', 'HR ADMIN', 'EMPLOYEE']}>
                <ProductManagement />
              </ProtectedRoute>
            }
          />

          <Route
            path="/production"
            element={
              <ProtectedRoute restrictedRoles={['HR_ADMIN', 'HR ADMIN', 'EMPLOYEE']}>
                <ProductionManagement />
              </ProtectedRoute>
            }
          />

          <Route
            path="/inventory"
            element={
              <ProtectedRoute restrictedRoles={['HR_ADMIN', 'HR ADMIN', 'EMPLOYEE']}>
                <InventoryManagement />
              </ProtectedRoute>
            }
          />

          <Route
            path="/purchase"
            element={
              <ProtectedRoute restrictedRoles={['HR_ADMIN', 'HR ADMIN', 'EMPLOYEE']}>
                <PurchaseManagement />
              </ProtectedRoute>
            }
          />

          <Route
            path="/quality"
            element={
              <ProtectedRoute restrictedRoles={['HR_ADMIN', 'HR ADMIN', 'EMPLOYEE']}>
                <QualityManagement />
              </ProtectedRoute>
            }
          />

          <Route
            path="/maintenance"
            element={
              <ProtectedRoute restrictedRoles={['HR_ADMIN', 'HR ADMIN', 'EMPLOYEE']}>
                <MachineMaintenance />
              </ProtectedRoute>
            }
          />

          {/* System & Records */}
          <Route
            path="/documents"
            element={
              <ProtectedRoute>
                <DocumentManagement />
              </ProtectedRoute>
            }
          />

          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <Notifications />
              </ProtectedRoute>
            }
          />

          <Route
            path="/reports"
            element={
              <ProtectedRoute restrictedRoles={['EMPLOYEE']}>
                <ReportsAnalytics />
              </ProtectedRoute>
            }
          />

          <Route
            path="/audit-logs"
            element={
              <ProtectedRoute allowedRoles={['OWNER', 'MANAGER', 'SUPER ADMIN']}>
                <AuditLogs />
              </ProtectedRoute>
            }
          />

          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            }
          />

          {/* Fallback to smart redirect */}
          <Route path="*" element={<DashboardRedirect />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

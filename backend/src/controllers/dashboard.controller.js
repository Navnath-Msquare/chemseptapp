import { Employee } from '../models/Employee.model.js';
import { Attendance } from '../models/Attendance.model.js';
import { Leave } from '../models/Leave.model.js';
import { ShortLeave } from '../models/ShortLeave.model.js';
import { TaskSheet } from '../models/TaskSheet.model.js';
import { Department } from '../models/Department.model.js';
import { ProductionOrder } from '../models/ProductionOrder.model.js';
import { Inventory } from '../models/Inventory.model.js';
import { Product } from '../models/Product.model.js';
import { PurchaseOrder } from '../models/PurchaseOrder.model.js';
import { QualityInspection } from '../models/QualityInspection.model.js';
import { Machine } from '../models/Machine.model.js';
import { Notification } from '../models/Notification.model.js';
import { Notice } from '../models/Notice.model.js';
import { Document } from '../models/Document.model.js';
import { AuditLog } from '../models/AuditLog.model.js';
import { ApiResponse } from '../utils/apiResponse.js';

export const getDashboardStats = async (req, res) => {
  try {
    const { companyId } = req.user;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Queries scoped by companyId
    const [
      totalEmployees,
      activeEmployees,
      presentToday,
      onLeaveToday,
      pendingLeaves,
      pendingTasks,
      totalDepartments,
      activeBatches,
      lowStockCount,
      recentActivities,
      departments,
      productionOrders,
    ] = await Promise.all([
      Employee.countDocuments({ companyId, isDeleted: false }),
      Employee.countDocuments({ companyId, status: 'Active', isDeleted: false }),
      Attendance.countDocuments({ companyId, date: { $gte: today, $lt: tomorrow }, status: 'Present' }),
      Leave.countDocuments({
        companyId,
        status: 'Approved',
        startDate: { $lte: today },
        endDate: { $gte: today },
      }),
      Leave.countDocuments({ companyId, status: 'Pending' }),
      TaskSheet.countDocuments({ companyId, status: 'Submitted' }),
      Department.countDocuments({ companyId, isActive: true }),
      ProductionOrder.countDocuments({ companyId, status: 'In Progress' }),
      Inventory.countDocuments({ companyId, status: { $in: ['Low Stock', 'Critical'] } }),
      AuditLog.find({ companyId }).sort({ createdAt: -1 }).limit(6),
      Department.find({ companyId, isActive: true }),
      ProductionOrder.find({ companyId }).limit(10),
    ]);

    const absentToday = Math.max(0, activeEmployees - presentToday - onLeaveToday);

    // 1. Department Employee Distribution (Real-time calculation from Employee collection)
    const deptDistribution = await Promise.all(
      departments.map(async (dept, idx) => {
        const count = await Employee.countDocuments({ companyId, departmentId: dept._id, isDeleted: false });
        const colors = ['#163B67', '#2563EB', '#38BDF8', '#10B981', '#F59E0B', '#8B5CF6'];
        return {
          name: dept.name,
          value: count,
          color: colors[idx % colors.length],
        };
      })
    );

    // 2. Weekly Attendance Chart Data: Strict Monday to Sunday Cycle
    // Supports ?week=current (default) or ?week=previous
    const weekParam = req.query.week || 'current';
    const now = new Date();
    const currentDay = now.getDay(); // 0 is Sunday, 1 is Monday... 6 is Saturday
    // Calculate difference to Monday: if Sunday (0), Monday was 6 days ago (-6); else 1 - currentDay
    const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay;

    let monday = new Date(now);
    monday.setDate(now.getDate() + diffToMonday);
    if (weekParam === 'previous') {
      monday.setDate(monday.getDate() - 7);
    }
    monday.setHours(0, 0, 0, 0);

    const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const fullDayLabels = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

    const attendanceTrends = [];

    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      d.setHours(0, 0, 0, 0);

      const nextD = new Date(d);
      nextD.setDate(nextD.getDate() + 1);

      const isSunday = (i === 6); // 7th day (index 6) is Sunday
      const isPastOrToday = d.getTime() <= today.getTime();

      const [presentAttendees, leaveCount] = await Promise.all([
        Attendance.find({
          companyId,
          date: { $gte: d, $lt: nextD },
          status: { $in: ['Present', 'Half Day'] },
        }).populate('employeeId', 'displayName employeeCode code'),
        Leave.countDocuments({
          companyId,
          status: 'Approved',
          startDate: { $lte: d },
          endDate: { $gte: d },
        }),
      ]);

      const presentCount = presentAttendees.length;
      let dayPresent = 0;
      let dayAbsent = 0;
      let dayLeave = 0;
      let statusNote = '';
      let isSundayWorked = false;

      if (isSunday) {
        // Sunday is official weekly off (sutty)
        if (presentCount > 0) {
          // An employee worked on Sunday!
          isSundayWorked = true;
          dayPresent = presentCount;
          dayAbsent = 0; // Not marked absent on a weekly off / holiday
          dayLeave = 0;
          statusNote = `Sunday Duty / Overtime: ${presentCount} staff worked`;
        } else {
          // Regular Sunday weekly off - no one worked
          dayPresent = 0;
          dayAbsent = 0;
          dayLeave = 0;
          statusNote = 'Weekly Off (Sunday Holiday)';
        }
      } else {
        // Weekdays (Monday to Saturday)
        if (presentCount > 0 || isPastOrToday) {
          dayPresent = presentCount;
          dayLeave = leaveCount;
          dayAbsent = Math.max(0, activeEmployees - dayPresent - dayLeave);
          statusNote = `${dayPresent} Present, ${dayAbsent} Absent, ${dayLeave} Leave`;
        } else {
          // Future weekday with no records yet
          dayPresent = 0;
          dayAbsent = 0;
          dayLeave = leaveCount;
          statusNote = 'Upcoming Shift';
        }
      }

      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const dayNum = String(d.getDate()).padStart(2, '0');
      const localDateStr = `${year}-${month}-${dayNum}`;

      attendanceTrends.push({
        day: dayLabels[i],
        fullDay: fullDayLabels[i],
        date: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        fullDate: localDateStr,
        present: dayPresent,
        absent: dayAbsent,
        leave: dayLeave,
        isSunday,
        isSundayWorked,
        statusNote,
        workerNames: presentAttendees.map(a => a.employeeId?.displayName || 'Staff').join(', '),
      });
    }

    // 3. Drilldown lists for clickable KPI cards on Dashboard
    const [
      allEmployeesList,
      presentAttendeesList,
      onLeaveDocsList,
      pendingTasksList,
      activeBatchesList,
      lowStockList,
    ] = await Promise.all([
      Employee.find({ companyId, isDeleted: false })
        .populate('departmentId', 'name')
        .populate('designationId', 'title')
        .sort({ code: 1 }),
      Attendance.find({ companyId, date: { $gte: today, $lt: tomorrow }, status: 'Present' })
        .populate({
          path: 'employeeId',
          populate: [
            { path: 'departmentId', select: 'name' },
            { path: 'designationId', select: 'title' },
          ],
        })
        .sort({ checkInTime: -1 }),
      Leave.find({
        companyId,
        $or: [
          { status: 'Approved', startDate: { $lte: today }, endDate: { $gte: today } },
          { status: 'Pending' },
        ],
      })
        .populate({
          path: 'employeeId',
          populate: [
            { path: 'departmentId', select: 'name' },
            { path: 'designationId', select: 'title' },
          ],
        })
        .sort({ createdAt: -1 }),
      TaskSheet.find({ companyId, status: 'Submitted' })
        .populate({
          path: 'employeeId',
          populate: [
            { path: 'departmentId', select: 'name' },
            { path: 'designationId', select: 'title' },
          ],
        })
        .sort({ createdAt: -1 }),
      ProductionOrder.find({ companyId, status: 'In Progress' })
        .populate('productId', 'name code')
        .sort({ createdAt: -1 }),
      Inventory.find({ companyId, status: { $in: ['Low Stock', 'Critical'] } }).sort({ currentStock: 1 }),
    ]);

    // Compute absent employees today (active employees not punched in and not on approved leave)
    const presentIds = new Set(
      presentAttendeesList
        .map((a) => a.employeeId?._id?.toString() || a.employeeId?.toString())
        .filter(Boolean)
    );
    const onLeaveTodayIds = new Set(
      onLeaveDocsList
        .filter((l) => l.status === 'Approved' && l.startDate <= today && l.endDate >= today)
        .map((l) => l.employeeId?._id?.toString() || l.employeeId?.toString())
        .filter(Boolean)
    );

    const absentEmployeesList = allEmployeesList.filter((emp) => {
      const idStr = emp._id.toString();
      return !presentIds.has(idStr) && !onLeaveTodayIds.has(idStr);
    });

    // 4. Production Trends Data
    const productionTrends = productionOrders.map((po) => ({
      name: po.batchCode,
      target: po.targetQuantity,
      actual: po.completedQuantity,
      product: po.productName,
    }));

    return ApiResponse.success(res, 'Dashboard analytics fetched dynamically', {
      statistics: {
        totalEmployees,
        activeEmployees,
        presentToday: presentAttendeesList.length,
        absentToday: absentEmployeesList.length,
        employeesOnLeave: onLeaveDocsList.filter((l) => l.status === 'Approved' && l.startDate <= today && l.endDate >= today).length,
        pendingLeaveRequests: pendingLeaves,
        pendingTaskSheets: pendingTasks,
        totalDepartments,
        activeBatches,
        lowStockCount,
      },
      drilldowns: {
        totalEmployees: allEmployeesList,
        presentToday: presentAttendeesList,
        absentToday: absentEmployeesList,
        onLeave: onLeaveDocsList,
        pendingTasks: pendingTasksList,
        activeBatches: activeBatchesList,
        departments: departments.map((d) => ({
          ...d.toObject(),
          headcount: deptDistribution.find((x) => x.name === d.name)?.value || 0,
        })),
        lowStock: lowStockList,
      },
      charts: {
        attendanceTrends,
        deptDistribution,
        productionTrends,
      },
      recentActivities,
      user: {
        id: req.user?._id,
        name: req.user?.name,
        email: req.user?.email,
        role: req.user?.roleName || req.user?.role,
      },
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

/**
 * 1. OWNER DASHBOARD (GET /api/v1/owner/dashboard)
 * Full enterprise & shop floor executive dashboard
 */
export const getOwnerDashboard = async (req, res) => {
  try {
    const { companyId } = req.user;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [
      totalEmployees,
      activeEmployees,
      presentToday,
      onLeaveToday,
      pendingLeaves,
      departments,
      productionOrders,
      inventoryAlerts,
      purchaseOrders,
      qualityInspections,
      machines,
      recentActivities,
      notifications,
      taskSheets,
    ] = await Promise.all([
      Employee.countDocuments({ companyId, isDeleted: false }),
      Employee.countDocuments({ companyId, status: 'Active', isDeleted: false }),
      Attendance.countDocuments({ companyId, date: { $gte: today, $lt: tomorrow }, status: 'Present' }),
      Leave.countDocuments({ companyId, status: 'Approved', startDate: { $lte: today }, endDate: { $gte: today } }),
      Leave.countDocuments({ companyId, status: 'Pending' }),
      Department.find({ companyId, isActive: true }),
      ProductionOrder.find({ companyId }),
      Inventory.find({ companyId, status: { $in: ['Low Stock', 'Critical'] } }),
      PurchaseOrder.find({ companyId }),
      QualityInspection.find({ companyId }),
      Machine.find({ companyId }),
      AuditLog.find({ companyId }).sort({ createdAt: -1 }).limit(10),
      Notification.find({ companyId }).sort({ createdAt: -1 }).limit(8),
      TaskSheet.find({ companyId, status: 'Submitted' }),
    ]);

    // Department Distribution
    const deptDistribution = await Promise.all(
      departments.map(async (dept) => {
        const count = await Employee.countDocuments({ companyId, departmentId: dept._id, isDeleted: false });
        return { name: dept.name, code: dept.code, headcount: count };
      })
    );

    return ApiResponse.success(res, 'Owner Executive Dashboard fetched successfully', {
      role: 'OWNER',
      executive: req.user?.name || 'Prakash Bandgar',
      user: {
        id: req.user?._id,
        name: req.user?.name || 'Prakash Bandgar',
        email: req.user?.email,
        role: req.user?.roleName || 'OWNER',
      },
      workforce: {
        totalEmployees,
        activeEmployees,
        presentToday,
        absentToday: Math.max(0, activeEmployees - presentToday - onLeaveToday),
        onLeaveToday,
        pendingLeaves,
        pendingTaskSheets: taskSheets.length,
      },
      departments: deptDistribution,
      productionStatistics: {
        totalBatches: productionOrders.length,
        inProgress: productionOrders.filter((p) => p.status === 'In Progress').length,
        completed: productionOrders.filter((p) => p.status === 'Completed').length,
      },
      inventoryStatistics: {
        lowStockItems: inventoryAlerts.length,
        criticalAlerts: inventoryAlerts.filter((i) => i.status === 'Critical').length,
        criticalItems: inventoryAlerts.map((i) => ({ code: i.itemCode, name: i.name, stock: i.currentStock, unit: i.unit })),
      },
      purchaseStatistics: {
        totalOrders: purchaseOrders.length,
        pendingApproval: purchaseOrders.filter((p) => p.status === 'Issued' || p.status === 'Pending').length,
      },
      qualityOverview: {
        totalInspections: qualityInspections.length,
        passed: qualityInspections.filter((q) => q.result === 'Pass').length,
        rejected: qualityInspections.filter((q) => q.result === 'Fail').length,
      },
      machineMaintenance: {
        totalMachines: machines.length,
        operational: machines.filter((m) => m.status === 'Operational').length,
        underMaintenance: machines.filter((m) => m.status === 'Under Maintenance' || m.status === 'Breakdown').length,
      },
      recentActivities,
      notifications,
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

/**
 * 2. MANAGER DASHBOARD (GET /api/v1/manager/dashboard)
 * Operational company dashboard details, reports & notice management
 */
export const getManagerDashboard = async (req, res) => {
  try {
    const { companyId } = req.user;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [
      totalEmployees,
      activeEmployees,
      presentToday,
      departments,
      productionOrders,
      inventoryAlerts,
      publishedNotices,
      pendingTasks,
      recentActivities,
    ] = await Promise.all([
      Employee.countDocuments({ companyId, isDeleted: false }),
      Employee.countDocuments({ companyId, status: 'Active', isDeleted: false }),
      Attendance.countDocuments({ companyId, date: { $gte: today, $lt: tomorrow }, status: 'Present' }),
      Department.find({ companyId, isActive: true }),
      ProductionOrder.find({ companyId }),
      Inventory.find({ companyId, status: { $in: ['Low Stock', 'Critical'] } }),
      Notice.find({ companyId, isPublished: true }).sort({ publishDate: -1 }).limit(5),
      TaskSheet.find({ companyId, status: 'Submitted' }).populate('employeeId', 'displayName code').limit(10),
      AuditLog.find({ companyId }).sort({ createdAt: -1 }).limit(8),
    ]);

    return ApiResponse.success(res, 'Manager Operations Dashboard fetched successfully', {
      role: 'MANAGER',
      user: {
        id: req.user?._id,
        name: req.user?.name || 'Plant Operations Manager',
        email: req.user?.email,
        role: req.user?.roleName || 'MANAGER',
      },
      operations: {
        totalEmployees,
        activeEmployees,
        presentToday,
        departmentsCount: departments.length,
        activeBatches: productionOrders.filter((p) => p.status === 'In Progress').length,
        inventoryAlertsCount: inventoryAlerts.length,
        pendingTaskSheetsToReview: pendingTasks.length,
      },
      productionSummary: productionOrders.map((p) => ({
        batchCode: p.batchCode,
        product: p.productName,
        target: p.targetQuantity,
        actual: p.completedQuantity,
        status: p.status,
      })),
      pendingTaskSheets: pendingTasks,
      publishedNotices,
      recentActivities,
      user: {
        id: req.user?._id,
        name: req.user?.name,
        email: req.user?.email,
        role: req.user?.roleName || req.user?.role,
      },
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

/**
 * 3. HR ADMIN DASHBOARD (GET /api/v1/hr/dashboard)
 * Dedicated HR & Workforce metrics (Restricted from manufacturing)
 */
export const getHrDashboard = async (req, res) => {
  try {
    const { companyId } = req.user;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [
      totalEmployees,
      activeEmployees,
      presentToday,
      onLeaveToday,
      pendingLeaves,
      pendingShortLeaves,
      pendingTasks,
      departments,
      leavesList,
    ] = await Promise.all([
      Employee.countDocuments({ companyId, isDeleted: false }),
      Employee.countDocuments({ companyId, status: 'Active', isDeleted: false }),
      Attendance.countDocuments({ companyId, date: { $gte: today, $lt: tomorrow }, status: 'Present' }),
      Leave.countDocuments({ companyId, status: 'Approved', startDate: { $lte: today }, endDate: { $gte: today } }),
      Leave.countDocuments({ companyId, status: 'Pending' }),
      ShortLeave.countDocuments({ companyId, status: 'Pending' }),
      TaskSheet.countDocuments({ companyId, status: 'Submitted' }),
      Department.find({ companyId, isActive: true }),
      Leave.find({ companyId }).sort({ createdAt: -1 }).limit(10).populate('employeeId', 'displayName code departmentId'),
    ]);

    const absentToday = Math.max(0, activeEmployees - presentToday - onLeaveToday);

    const deptDistribution = await Promise.all(
      departments.map(async (dept) => {
        const count = await Employee.countDocuments({ companyId, departmentId: dept._id, isDeleted: false });
        return { name: dept.name, code: dept.code, count };
      })
    );

    return ApiResponse.success(res, 'HR Administrator Dashboard fetched successfully', {
      role: 'HR_ADMIN',
      user: {
        id: req.user?._id,
        name: req.user?.name || 'Chemsept HR Admin',
        email: req.user?.email,
        role: req.user?.roleName || 'HR_ADMIN',
      },
      metrics: {
        totalEmployees,
        activeEmployees,
        presentToday,
        absentToday,
        employeesOnLeave: onLeaveToday,
        pendingLeaveRequests: pendingLeaves,
        pendingShortLeaveRequests: pendingShortLeaves,
        pendingTaskSheets: pendingTasks,
      },
      departments: deptDistribution,
      recentLeaveApplications: leavesList,
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

/**
 * 4. EMPLOYEE DASHBOARD (GET /api/v1/employee/dashboard)
 * Employee's own private records and published company information
 */
export const getEmployeeDashboard = async (req, res) => {
  try {
    const { companyId, employeeId, id: userId } = req.user;

    const employeeFilter = employeeId ? { companyId, employeeId } : { companyId };

    const [
      ownAttendance,
      ownLeaves,
      ownShortLeaves,
      ownTasks,
      ownNotifications,
      publishedNotices,
      publishedDocs,
    ] = await Promise.all([
      Attendance.find(employeeFilter).sort({ date: -1 }).limit(10),
      Leave.find(employeeFilter).sort({ createdAt: -1 }).limit(10),
      ShortLeave.find(employeeFilter).sort({ createdAt: -1 }).limit(5),
      TaskSheet.find(employeeFilter).sort({ taskDate: -1 }).limit(10),
      Notification.find({
        companyId,
        $or: [{ userId }, { employeeId }, { targetAudience: 'ALL_EMPLOYEES' }],
      })
        .sort({ createdAt: -1 })
        .limit(10),
      Notice.find({
        companyId,
        isPublished: true,
        $or: [
          { targetAudience: 'ALL_EMPLOYEES' },
          { targetEmployees: employeeId },
        ],
      })
        .sort({ publishDate: -1 })
        .limit(5),
      Document.find({
        companyId,
        publishStatus: 'Published',
        visibility: 'ALL_EMPLOYEES',
      })
        .sort({ createdAt: -1 })
        .limit(8),
    ]);

    // Calculate own leave balance summary
    const approvedLeaves = ownLeaves.filter((l) => l.status === 'Approved');
    const totalDaysTaken = approvedLeaves.reduce((acc, curr) => acc + (curr.totalDays || 1), 0);

    // Calculate today's attendance record in Indian Standard Time (Asia/Kolkata)
    const todayIST = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    const myAttendanceToday = ownAttendance.find((a) => {
      const aDateIST = new Date(a.date).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
      return aDateIST === todayIST;
    }) || null;

    return ApiResponse.success(res, 'Employee Personal Portal Dashboard fetched successfully', {
      user: {
        id: userId,
        name: req.user.name,
        email: req.user.email,
        employeeId: req.user.employeeId,
        department: req.user.department?.name,
        designation: req.user.designation?.name,
        profilePicture: req.user.profilePicture || null,
      },
      role: 'EMPLOYEE',
      leaveBalance: {
        totalQuota: 24,
        taken: totalDaysTaken,
        remaining: Math.max(0, 24 - totalDaysTaken),
      },
      monthlySummary: {
        daysPresent: ownAttendance.filter((a) => a.status === 'Present').length,
        leavesTaken: totalDaysTaken,
        shortLeavesCount: ownShortLeaves.length,
        taskSheetsSubmitted: ownTasks.length,
      },
      myAttendanceToday: myAttendanceToday
        ? {
            status: myAttendanceToday.status,
            punchIn: myAttendanceToday.checkInTime,
            punchOut: myAttendanceToday.checkOutTime,
          }
        : null,
      ownAttendanceOverview: ownAttendance,
      ownLeaves,
      ownShortLeaves,
      ownTaskSheets: ownTasks,
      ownNotifications,
      companyNotices: publishedNotices,
      companyDocuments: publishedDocs,
      publishedNotices,
      publishedDocuments: publishedDocs,
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};


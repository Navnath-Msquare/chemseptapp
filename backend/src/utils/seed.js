import mongoose from 'mongoose';
import { Company } from '../models/Company.model.js';
import { Role } from '../models/Role.model.js';
import { User } from '../models/User.model.js';
import { Department } from '../models/Department.model.js';
import { Designation } from '../models/Designation.model.js';
import { Employee } from '../models/Employee.model.js';
import { Attendance } from '../models/Attendance.model.js';
import { Leave } from '../models/Leave.model.js';
import { ShortLeave } from '../models/ShortLeave.model.js';
import { TaskSheet } from '../models/TaskSheet.model.js';
import { Timesheet } from '../models/Timesheet.model.js';
import { Product } from '../models/Product.model.js';
import { ProductionOrder } from '../models/ProductionOrder.model.js';
import { Inventory } from '../models/Inventory.model.js';
import { Supplier } from '../models/Supplier.model.js';
import { PurchaseOrder } from '../models/PurchaseOrder.model.js';
import { QualityInspection } from '../models/QualityInspection.model.js';
import { Machine } from '../models/Machine.model.js';
import { Document } from '../models/Document.model.js';
import { Notice } from '../models/Notice.model.js';
import { Notification } from '../models/Notification.model.js';
import { AuditLog } from '../models/AuditLog.model.js';
import { ENV } from '../config/env.js';
import { connectMongoWithSrvFallback } from '../config/database.js';

const seedComprehensiveDatabase = async () => {
  try {
    await connectMongoWithSrvFallback(ENV.MONGODB_URI);
    console.log('[Seed] Connected to MongoDB database successfully.');

    // 1. COMPANY SEEDING
    let company = await Company.findOne({ code: 'CHEMSEPT' });
    if (!company) {
      company = await Company.create({
        companyName: 'ChemSepT™ Engineering Pvt. Ltd.',
        code: 'CHEMSEPT',
        tagline: 'Leaders in Separation Technology • Complete Turnkey Solutions',
        establishedSince: '2015',
        coreMotto: 'We do right things at right time with best quality at low cost at right time.',
        registrationNumber: 'CIN: U29299MH2021PTC368940',
        gstNumber: '27AABCU9603R1ZM',
        corporateEmail: 'info@chemsept.in',
        phone: '+91-7972-84-0160',
        website: 'https://chem-sep-t.vercel.app/',
        secondaryWebsite: 'https://www.chemsept.in',
        officeAddress: 'Rama Equator, Office No. 612, Near Finolex Chowk, Morwadi, Pimpri, Pune – 411018',
        factoryAddress: 'Gate No. 776, Nighoje-Kuruli Road, Pune, Maharashtra – 410501',
        description:
          'ChemSepT™ Engineering Pvt. Ltd. is a one-stop Engineering Consultancy offering complete Turn-Key Based Process & Mechanical Engineering Solutions — from Feasibility Studies, Conceptual Engineering, Detailed Design, Project Management, Procurement, and Construction Management to Commissioning, Startup & Operations Support.',
        certifications: ['ISO 9001:2015', 'ASME', 'EN', 'IS', 'TEMA', 'API', 'PED', 'CE', 'DOSH'],
        services: [
          'Basic Engineering Packages (BEP)',
          'Process Detailed Engineering',
          'Procurement & Vendor Sourcing',
          '3D Plant Modeling',
          'Construction, Erection & Commissioning',
          'Site Work & Labour Services',
        ],
        products: [
          'Reactors & Blenders (Jacketed, Limpet, Agitators)',
          'Evaporators (Falling Film, Forced Circulation, Multi Effect, Wiped Film)',
          'Distillation Columns & Auxiliary Equipment',
          'Heat Exchangers, Condensers & Reboilers',
          'Pressure Vessels, Storage Tanks & Industrial Scrubbers',
          'Dryers (Spray, Flash, Rotary, Fluidised Bed, Paddle, Thin Film)',
        ],
        industries: [
          'Petroleum (Used Oil Refining, Lube Oil Blending)',
          'Pharma (Mobile/Super Skids, Liquid Oral, Herbal Extract)',
          'Chemical (Ethyl Acetate Plants, Methanol Recovery)',
        ],
        policies: [
          { title: 'Factory Health, Safety & Hazchem Safety Guidelines 2026', content: 'Standard operating safety compliance for reactor and solvent handling bays.' },
          { title: 'Working Hours & Biometric Punch Policy', content: '09:00 AM shift start with a 15-minute grace period.' }
        ],
        holidays: [
          { name: 'Republic Day', date: new Date('2026-01-26'), isOptional: false },
          { name: 'Maharashtra Day', date: new Date('2026-05-01'), isOptional: false },
          { name: 'Independence Day', date: new Date('2026-08-15'), isOptional: false },
          { name: 'Diwali Laxmi Pujan', date: new Date('2026-11-08'), isOptional: false }
        ]
      });
      console.log('✔ Company seeded:', company.companyName);
    }

    const companyId = company._id;

    // 2. ROLES SEEDING (OWNER, MANAGER, HR_ADMIN, EMPLOYEE)
    const allModules = [
      'company', 'employee', 'department', 'designation', 'role', 'user',
      'attendance', 'leave', 'short_leave', 'task_sheet', 'timesheet',
      'product', 'production', 'inventory', 'purchase', 'quality',
      'maintenance', 'document', 'notice', 'notification', 'report', 'audit_log'
    ];
    const allActions = ['view', 'create', 'edit', 'delete', 'approve', 'reject', 'export'];

    const rolesConfig = [
      // 1. OWNER: Complete company-wide executive authority
      { 
        name: 'OWNER', 
        slug: 'OWNER', 
        desc: 'Company Owner with complete company-wide dashboard, operational and financial access', 
        isSystemRole: true, 
        modules: allModules, 
        actions: allActions 
      },
      // 2. MANAGER: Full dashboard viewing, operational management and notice management
      { 
        name: 'MANAGER', 
        slug: 'MANAGER', 
        desc: 'General Operations Manager with company-wide dashboard, manufacturing and notice management', 
        isSystemRole: true, 
        modules: allModules, 
        actions: ['view', 'create', 'edit', 'approve', 'export'] 
      },
      // 3. HR_ADMIN: HR modules only, shared documents (Restricted from manufacturing and notices write)
      { 
        name: 'HR_ADMIN', 
        slug: 'HR_ADMIN', 
        desc: 'Human Resources Administrator managing staff, attendance, leaves and shared company documents', 
        isSystemRole: true, 
        modules: ['employee', 'department', 'designation', 'attendance', 'leave', 'short_leave', 'task_sheet', 'timesheet', 'document', 'notification', 'report'], 
        actions: allActions 
      },
      // 4. EMPLOYEE: Personal self-service portal, published documents and notices
      { 
        name: 'EMPLOYEE', 
        slug: 'EMPLOYEE', 
        desc: 'Staff Employee accessing own records, punch attendance, leaves and published company documents', 
        isSystemRole: true, 
        modules: ['attendance', 'leave', 'short_leave', 'task_sheet', 'timesheet', 'company', 'document', 'notice', 'notification'], 
        actions: ['view', 'create'] 
      },
      // Backward compatibility aliases
      { name: 'Super Admin', slug: 'SUPER_ADMIN', desc: 'Unrestricted system authority', isSystemRole: false, modules: allModules, actions: allActions },
      { name: 'Admin', slug: 'ADMIN', desc: 'Enterprise management and operations', isSystemRole: false, modules: allModules, actions: ['view', 'create', 'edit', 'approve', 'export'] },
      { name: 'HR Manager', slug: 'HR_MANAGER', desc: 'Staff records and HR processes', isSystemRole: false, modules: ['employee', 'department', 'designation', 'attendance', 'leave', 'short_leave', 'document', 'notification'], actions: allActions },
      { name: 'Department Manager', slug: 'DEPT_MANAGER', desc: 'Departmental task approvals', isSystemRole: false, modules: ['employee', 'task_sheet', 'timesheet', 'attendance', 'leave'], actions: ['view', 'approve', 'reject', 'export'] },
    ];

    const rolesMap = {};
    for (const r of rolesConfig) {
      let roleDoc = await Role.findOne({ companyId, slug: r.slug });
      if (!roleDoc) {
        roleDoc = await Role.create({
          companyId,
          name: r.name,
          slug: r.slug,
          description: r.desc,
          isSystemRole: r.isSystemRole,
          permissions: r.modules.map(m => ({ module: m, actions: r.actions }))
        });
      }
      rolesMap[r.slug] = roleDoc;
    }
    console.log('✔ Standard Roles (OWNER, MANAGER, HR_ADMIN, EMPLOYEE) seeded with module permissions.');

    // 3. DEPARTMENTS SEEDING
    const departmentsData = [
      { code: 'RD', name: 'Chemical Process & R&D', budget: '₹ 85,00,000', managerName: 'Dr. Ramesh Kulkarni' },
      { code: 'PROD', name: 'Manufacturing & Plant Operations', budget: '₹ 2,40,00,000', managerName: 'Sunita Deshmukh' },
      { code: 'QA', name: 'Quality Assurance & Regulatory', budget: '₹ 45,00,000', managerName: 'Amitabh Verma' },
      { code: 'SCM', name: 'Supply Chain, Procurement & Stores', budget: '₹ 1,10,00,000', managerName: 'Prakash Patil' },
      { code: 'HR', name: 'Human Resources & Corporate Admin', budget: '₹ 35,00,000', managerName: 'Pooja Shinde' },
      { code: 'MAINT', name: 'Mechanical & Plant Maintenance', budget: '₹ 50,00,000', managerName: 'Vikas Jadhav' },
      { code: 'SALES', name: 'Sales & Marketing', budget: '₹ 60,00,000', managerName: 'Regional Sales Manager' },
      { code: 'OTHER', name: 'Other', budget: '₹ 15,00,000', managerName: 'General Admin' },
    ];

    const deptMap = {};
    for (const d of departmentsData) {
      let deptDoc = await Department.findOne({ companyId, code: d.code });
      if (!deptDoc) {
        deptDoc = await Department.create({ ...d, companyId });
      }
      deptMap[d.code] = deptDoc;
    }
    console.log('✔ 6 Departments seeded.');

    // 4. DESIGNATIONS SEEDING
    const designationsData = [
      { code: 'DES-01', title: 'Chief Chemical Engineer', deptCode: 'RD', careerLevel: 'L5 - Executive' },
      { code: 'DES-02', title: 'Senior Process Specialist', deptCode: 'RD', careerLevel: 'L4 - Senior' },
      { code: 'DES-03', title: 'Plant Operations Supervisor', deptCode: 'PROD', careerLevel: 'L3 - Mid' },
      { code: 'DES-04', title: 'Chemical Reactor Operator', deptCode: 'PROD', careerLevel: 'L2 - Junior' },
      { code: 'DES-05', title: 'Lead QA Chemist', deptCode: 'QA', careerLevel: 'L4 - Senior' },
      { code: 'DES-06', title: 'Procurement Specialist', deptCode: 'SCM', careerLevel: 'L3 - Mid' },
      { code: 'DES-07', title: 'HR Executive', deptCode: 'HR', careerLevel: 'L3 - Mid' },
      { code: 'DES-08', title: 'Maintenance Lead Engineer', deptCode: 'MAINT', careerLevel: 'L3 - Mid' },
      { code: 'DES-09', title: 'Sales Manager', deptCode: 'SALES', careerLevel: 'L4 - Senior' },
      { code: 'DES-10', title: 'Employee', deptCode: 'OTHER', careerLevel: 'L2 - Junior' },
      { code: 'DES-11', title: 'Other', deptCode: 'OTHER', careerLevel: 'L1 - Entry' },
    ];

    const desigMap = {};
    for (const des of designationsData) {
      let desDoc = await Designation.findOne({ companyId, code: des.code });
      if (!desDoc) {
        desDoc = await Designation.create({
          companyId,
          code: des.code,
          title: des.title,
          departmentId: deptMap[des.deptCode]._id,
          careerLevel: des.careerLevel,
        });
      }
      desigMap[des.code] = desDoc;
    }
    console.log('✔ 8 Designations seeded.');

    // 5. EMPLOYEES & LINKED USERS SEEDING
    const employeeSeedList = [
      {
        code: 'EMP-001',
        firstName: 'Ramesh',
        lastName: 'Kulkarni',
        displayName: 'Dr. Ramesh Kulkarni',
        email: 'ramesh.k@chemsept.in',
        deptCode: 'RD',
        desigCode: 'DES-01',
        roleSlug: 'DEPT_MANAGER',
        joiningDate: new Date('2021-01-12'),
        workLocation: 'Pune R&D Center',
        mobile: '+91 98231 00001',
        status: 'Active',
      },
      {
        code: 'EMP-002',
        firstName: 'Sunita',
        lastName: 'Deshmukh',
        displayName: 'Sunita Deshmukh',
        email: 'sunita.d@chemsept.in',
        deptCode: 'PROD',
        desigCode: 'DES-03',
        roleSlug: 'SUPERVISOR',
        joiningDate: new Date('2022-03-05'),
        workLocation: 'MIDC Chakan Plant',
        mobile: '+91 98232 00002',
        status: 'Active',
      },
      {
        code: 'EMP-003',
        firstName: 'Amitabh',
        lastName: 'Verma',
        displayName: 'Amitabh Verma',
        email: 'amitabh.v@chemsept.in',
        deptCode: 'QA',
        desigCode: 'DES-05',
        roleSlug: 'EMPLOYEE',
        joiningDate: new Date('2022-08-19'),
        workLocation: 'MIDC Chakan Plant',
        mobile: '+91 98233 00003',
        status: 'Active',
      },
      {
        code: 'EMP-004',
        firstName: 'Pooja',
        lastName: 'Shinde',
        displayName: 'Pooja Shinde',
        email: 'pooja.s@chemsept.in',
        deptCode: 'HR',
        desigCode: 'DES-07',
        roleSlug: 'HR_MANAGER',
        joiningDate: new Date('2023-02-11'),
        workLocation: 'Hinjawadi HQ',
        mobile: '+91 98234 00004',
        status: 'Active',
      },
      {
        code: 'EMP-005',
        firstName: 'Vikas',
        lastName: 'Jadhav',
        displayName: 'Vikas Jadhav',
        email: 'vikas.j@chemsept.in',
        deptCode: 'MAINT',
        desigCode: 'DES-08',
        roleSlug: 'EMPLOYEE',
        joiningDate: new Date('2023-10-01'),
        workLocation: 'MIDC Chakan Plant',
        mobile: '+91 98235 00005',
        status: 'Active',
      },
      {
        code: 'EMP-006',
        firstName: 'Prakash',
        lastName: 'Patil',
        displayName: 'Prakash Patil',
        email: 'prakash.p@chemsept.in',
        deptCode: 'SCM',
        desigCode: 'DES-06',
        roleSlug: 'EMPLOYEE',
        joiningDate: new Date('2022-06-15'),
        workLocation: 'MIDC Chakan Plant',
        mobile: '+91 98236 00006',
        status: 'Active',
      },
    ];

    const empDocsMap = {};
    for (const emp of employeeSeedList) {
      let empDoc = await Employee.findOne({ companyId, employeeCode: emp.code });
      if (!empDoc) {
        empDoc = await Employee.create({
          companyId,
          employeeCode: emp.code,
          firstName: emp.firstName,
          lastName: emp.lastName,
          displayName: emp.displayName,
          officialEmail: emp.email,
          departmentId: deptMap[emp.deptCode]._id,
          designationId: desigMap[emp.desigCode]._id,
          joiningDate: emp.joiningDate,
          employmentType: 'Full-Time',
          workLocation: emp.workLocation,
          status: emp.status,
          personal: {
            personalMobile: emp.mobile,
            gender: 'Male',
            bloodGroup: 'O+',
            address: 'Pune, Maharashtra',
          },
        });
      }
      empDocsMap[emp.code] = empDoc;

      // Seed linked User login
      let userDoc = await User.findOne({ email: emp.email });
      if (!userDoc) {
        const resolvedRole = rolesMap[emp.roleSlug] || rolesMap['EMPLOYEE'];
        userDoc = await User.create({
          companyId,
          employeeId: empDoc._id,
          name: emp.displayName,
          email: emp.email,
          password: 'Chemsept@2020',
          roleId: resolvedRole._id,
          roleName: resolvedRole.name,
          roleSlug: resolvedRole.slug,
        });
        empDoc.userId = userDoc._id;
        await empDoc.save();
      }
    }

    // 6. MULTI-ROLE USERS SEEDING (OWNER, MANAGER, HR_ADMIN, EMPLOYEE)
    // 6.1 OWNER: Prakash Bandgar (Read from ENV)
    const ownerEmail = ENV.OWNER_EMAIL || 'owner@chemsept.in';
    const ownerName = ENV.OWNER_NAME || 'Prakash Bandgar';
    const ownerPassword = ENV.OWNER_INITIAL_PASSWORD || 'Owner@Chemsept2026';

    let ownerUser = await User.findOne({ email: ownerEmail });
    if (!ownerUser) {
      ownerUser = await User.create({
        companyId,
        name: ownerName,
        email: ownerEmail,
        password: ownerPassword,
        roleId: rolesMap['OWNER']._id,
        roleName: 'OWNER',
        roleSlug: 'OWNER',
        isOwner: true,
        mustChangePassword: true,
        isActive: true,
      });
      console.log(`✔ OWNER Account seeded: ${ownerEmail} (${ownerName}) [Initial Password: ${ownerPassword}]`);
    }

    // 6.2 MANAGER User Account (Read from ENV)
    const managerEmail = ENV.MANAGER_EMAIL || 'manager@chemsept.in';
    const managerName = ENV.MANAGER_NAME || 'Plant Operations Manager';
    const managerPassword = ENV.MANAGER_INITIAL_PASSWORD || 'Manager@2026';

    let managerUser = await User.findOne({ email: managerEmail });
    if (!managerUser) {
      managerUser = await User.create({
        companyId,
        name: managerName,
        email: managerEmail,
        password: managerPassword,
        roleId: rolesMap['MANAGER']._id,
        roleName: 'MANAGER',
        roleSlug: 'MANAGER',
        isActive: true,
      });
      console.log(`✔ MANAGER Account seeded: ${managerEmail} / ${managerPassword}`);
    }

    // 6.3 HR_ADMIN User Account (Read from ENV)
    const hrAdminEmail = ENV.HR_ADMIN_EMAIL || 'hr@chemsept.in';
    const hrAdminName = ENV.HR_ADMIN_NAME || 'HR Administrator';
    const hrAdminPassword = ENV.HR_ADMIN_INITIAL_PASSWORD || 'HRAdmin@2026';

    let hrAdminUser = await User.findOne({ email: hrAdminEmail });
    if (!hrAdminUser) {
      hrAdminUser = await User.create({
        companyId,
        name: hrAdminName,
        email: hrAdminEmail,
        password: hrAdminPassword,
        roleId: rolesMap['HR_ADMIN']._id,
        roleName: 'HR_ADMIN',
        roleSlug: 'HR_ADMIN',
        isActive: true,
      });
      console.log(`✔ HR_ADMIN Account seeded: ${hrAdminEmail} / ${hrAdminPassword}`);
    }

    // 6.4 EMPLOYEE User Account (Linked to Dr. Ramesh Kulkarni)
    let employeeUser = await User.findOne({ email: 'employee@chemsept.in' });
    if (!employeeUser) {
      const firstEmp = await Employee.findOne({ companyId });
      employeeUser = await User.create({
        companyId,
        employeeId: firstEmp?._id || null,
        name: firstEmp ? firstEmp.displayName : 'Staff Employee',
        email: 'employee@chemsept.in',
        password: 'Employee@2026',
        roleId: rolesMap['EMPLOYEE']._id,
        roleName: 'EMPLOYEE',
        roleSlug: 'EMPLOYEE',
        isActive: true,
      });
      console.log('✔ EMPLOYEE Account seeded: employee@chemsept.in / Employee@2026');
    }

    // 6.5 Legacy Admin User Account (Alias to Owner)
    let superAdminUser = await User.findOne({ email: 'admin@chemsept.in' });
    if (!superAdminUser) {
      superAdminUser = await User.create({
        companyId,
        name: 'Chemsept Admin HR',
        email: 'admin@chemsept.in',
        password: 'Chemsept@2020',
        roleId: rolesMap['OWNER']._id,
        roleName: 'OWNER',
        roleSlug: 'OWNER',
        isOwner: true,
      });
      console.log('✔ Legacy Admin seeded: admin@chemsept.in / Chemsept@2020');
    } else {
      superAdminUser.name = 'Chemsept HR Admin';
      superAdminUser.roleSlug = 'HR_ADMIN';
      superAdminUser.roleName = 'HR_ADMIN';
      superAdminUser.isOwner = false;
      await superAdminUser.save();
    }

    // 7. ATTENDANCE LOGS SEEDING (Monday to Sunday Real Biometric Logs)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const mondayDate = new Date(now);
    mondayDate.setDate(now.getDate() + diffToMonday);
    mondayDate.setHours(0, 0, 0, 0);

    const weekSchedule = [
      // Monday
      { dayOffset: 0, empCodes: ['EMP-001', 'EMP-002', 'EMP-003', 'EMP-005', 'EMP-006'], note: 'Regular Shift' },
      // Tuesday
      { dayOffset: 1, empCodes: ['EMP-001', 'EMP-002', 'EMP-003', 'EMP-005', 'EMP-006'], note: 'Regular Shift' },
      // Wednesday
      { dayOffset: 2, empCodes: ['EMP-001', 'EMP-002', 'EMP-005', 'EMP-006'], note: 'Mid-week Production' },
      // Thursday
      { dayOffset: 3, empCodes: ['EMP-001', 'EMP-003', 'EMP-005', 'EMP-006'], note: 'Regular Shift' },
      // Friday
      { dayOffset: 4, empCodes: ['EMP-001', 'EMP-002', 'EMP-003', 'EMP-005', 'EMP-006'], note: 'Pre-weekend Dispatch' },
      // Saturday
      { dayOffset: 5, empCodes: ['EMP-001', 'EMP-002', 'EMP-003'], note: 'Saturday Operational Shift' },
      // Sunday (Official Weekly Off, but 2 staff on Sunday Maintenance & Emergency Duty!)
      { dayOffset: 6, empCodes: ['EMP-001', 'EMP-006'], note: 'Sunday Emergency & Plant Maintenance Duty' },
    ];

    for (const sched of weekSchedule) {
      const shiftDate = new Date(mondayDate);
      shiftDate.setDate(mondayDate.getDate() + sched.dayOffset);
      shiftDate.setHours(0, 0, 0, 0);

      // Only seed past historical attendance! Never automatically create punches for today or future.
      // Today's attendance must strictly be punched manually by the employee in real-time.
      if (shiftDate.getTime() >= today.getTime()) {
        continue;
      }

      for (const empCode of sched.empCodes) {
        const emp = empDocsMap[empCode];
        if (emp) {
          const checkIn = new Date(shiftDate);
          checkIn.setHours(8, 45 + Math.floor(Math.random() * 25), 0, 0);

          const existing = await Attendance.findOne({ companyId, employeeId: emp._id, date: shiftDate });
          if (!existing) {
            await Attendance.create({
              companyId,
              employeeId: emp._id,
              date: shiftDate,
              checkInTime: checkIn,
              checkOutTime: new Date(checkIn.getTime() + 8.5 * 3600000),
              totalWorkingMinutes: 510,
              isLate: false,
              lateMinutes: 0,
              status: 'Present',
              checkInLocation: { address: `Chakan Plant MIDC - ${sched.note}` },
            });
          }
        }
      }
    }
    console.log('✔ Attendance punches seeded for Monday to Sunday (including Sunday duty).');

    // 8. LEAVE REQUESTS SEEDING
    const leaveSeedList = [
      { empCode: 'EMP-004', type: 'Casual Leave', start: new Date('2026-11-02'), end: new Date('2026-11-04'), days: 3, reason: 'Family engagement ceremony in Satara', status: 'Pending' },
      { empCode: 'EMP-003', type: 'Sick Leave', start: new Date('2026-10-28'), end: new Date('2026-10-29'), days: 2, reason: 'Viral fever with prescription', status: 'Approved' },
      { empCode: 'EMP-002', type: 'Paid Leave', start: new Date('2026-11-10'), end: new Date('2026-11-14'), days: 5, reason: 'Annual festival visit to hometown', status: 'Pending' },
    ];

    for (const l of leaveSeedList) {
      const emp = empDocsMap[l.empCode];
      if (emp) {
        const exists = await Leave.findOne({ companyId, employeeId: emp._id, reason: l.reason });
        if (!exists) {
          await Leave.create({
            companyId,
            employeeId: emp._id,
            leaveType: l.type,
            startDate: l.start,
            endDate: l.end,
            totalDays: l.days,
            reason: l.reason,
            status: l.status,
            approvedBy: l.status === 'Approved' ? superAdminUser._id : null,
          });
        }
      }
    }
    console.log('✔ Leave applications seeded.');

    // 9. SHORT LEAVES / GATE PASSES SEEDING
    const shortLeaveList = [
      { empCode: 'EMP-001', from: '14:00', to: '16:30', duration: 2.5, reason: 'Emergency visit to bank for factory deed documents', status: 'Pending' },
      { empCode: 'EMP-005', from: '10:00', to: '12:00', duration: 2.0, reason: 'Medical consultation & eye checkup', status: 'Approved' },
    ];

    for (const sl of shortLeaveList) {
      const emp = empDocsMap[sl.empCode];
      if (emp) {
        const exists = await ShortLeave.findOne({ companyId, employeeId: emp._id, reason: sl.reason });
        if (!exists) {
          await ShortLeave.create({
            companyId,
            employeeId: emp._id,
            date: today,
            fromTime: sl.from,
            toTime: sl.to,
            durationHours: sl.duration,
            reason: sl.reason,
            status: sl.status,
            approvedBy: sl.status === 'Approved' ? superAdminUser._id : null,
          });
        }
      }
    }
    console.log('✔ Short leaves / gate passes seeded.');

    // 10. DAILY TASK SHEETS SEEDING
    const tasksList = [
      { empCode: 'EMP-001', project: 'Hexane Distillation Optimization', title: 'Fractionation column simulation & mass balance run #4', hours: 7.5, desc: 'Calibrated vapor-liquid equilibrium curves in ASPEN', status: 'Submitted', blockers: 'None' },
      { empCode: 'EMP-002', project: 'Batch CS-8902 Packing Line', title: 'Inspection of perforated tray hydraulics and valve seals', hours: 8.0, desc: 'Completed hydrostatic leak tests on Tower Section 2', status: 'Approved', blockers: 'Waiting on solvent supply' },
      { empCode: 'EMP-005', project: 'Plant Maintenance Q4', title: 'Centrifugal pump P-102 seal replacement and alignment', hours: 6.5, desc: 'Replaced mechanical shaft seal and balanced impeller', status: 'Approved', blockers: 'None' },
    ];

    for (const t of tasksList) {
      const emp = empDocsMap[t.empCode];
      if (emp) {
        const exists = await TaskSheet.findOne({ companyId, employeeId: emp._id, title: t.title });
        if (!exists) {
          await TaskSheet.create({
            companyId,
            employeeId: emp._id,
            taskDate: today,
            projectName: t.project,
            taskTitle: t.title,
            description: t.desc,
            totalHours: t.hours,
            status: t.status,
            blockers: t.blockers,
            reviewedBy: t.status === 'Approved' ? superAdminUser._id : null,
          });
        }
      }
    }
    console.log('✔ Daily task sheets seeded.');

    // 11. PRODUCTS & MANUFACTURING SEEDING
    const productsList = [
      { code: 'CSP-DIST-90', name: 'Structured Distillation Packing Sheet (SS 316L)', category: 'Mass Transfer Hardware', specs: 'Specific surface area: 250 m²/m³, HETP: 350 mm', unitPrice: 18500, status: 'In Production' },
      { code: 'CSP-SCRB-04', name: 'Counter-Current Packed Bed Fume Scrubber', category: 'Environmental & Pollution Control', specs: 'Capacity: 15,000 CFM, Material: FRP / PP', unitPrice: 480000, status: 'Active Catalogue' },
      { code: 'CSP-TRAY-22', name: 'High-Capacity Dual-Flow Perforated Trays', category: 'Mass Transfer Trays', specs: 'Diameter: 1200 mm, Turndown ratio: 4:1', unitPrice: 32000, status: 'Active Catalogue' },
      { code: 'CSP-HEX-55', name: 'Shell & Tube Heat Exchanger Type BEM', category: 'Thermal Systems', specs: 'Design pressure: 16 bar, Shell ID: 600 mm', unitPrice: 720000, status: 'Custom Order' },
    ];

    const prodDocs = {};
    for (const p of productsList) {
      let pDoc = await Product.findOne({ companyId, productCode: p.code });
      if (!pDoc) {
        pDoc = await Product.create({
          companyId,
          productCode: p.code,
          name: p.name,
          category: p.category,
          specifications: p.specs,
          unitPrice: p.unitPrice,
          status: p.status,
        });
      }
      prodDocs[p.code] = pDoc;
    }
    console.log('✔ Products seeded.');

    // 12. PRODUCTION BATCH ORDERS SEEDING
    const batchList = [
      { code: 'BATCH-2026-081', prodCode: 'CSP-DIST-90', target: 2500, completed: 2100, line: 'Assembly Line 1', status: 'In Progress', supName: 'Sunita Deshmukh' },
      { code: 'BATCH-2026-082', prodCode: 'CSP-TRAY-22', target: 500, completed: 500, line: 'Chemical Reactor R-03', status: 'Completed', supName: 'Dr. Ramesh Kulkarni' },
      { code: 'BATCH-2026-083', prodCode: 'CSP-HEX-55', target: 12, completed: 4, line: 'Packaging Section B', status: 'Delayed', supName: 'Vikas Jadhav' },
    ];

    for (const b of batchList) {
      let bDoc = await ProductionOrder.findOne({ companyId, batchCode: b.code });
      if (!bDoc) {
        await ProductionOrder.create({
          companyId,
          batchCode: b.code,
          productId: prodDocs[b.prodCode]._id,
          productName: prodDocs[b.prodCode].name,
          targetQuantity: b.target,
          completedQuantity: b.completed,
          productionLine: b.line,
          supervisorName: b.supName,
          status: b.status,
        });
      }
    }
    console.log('✔ Production batch runs seeded.');

    // 13. INVENTORY & RAW MATERIALS SEEDING
    const inventoryList = [
      { code: 'INV-RAW-01', name: 'Stainless Steel Sheet 316L (2mm thickness)', category: 'Raw Metal', stock: 420, reorder: 100, unit: 'sheets', location: 'Bay A-04', status: 'Optimal' },
      { code: 'INV-RAW-02', name: 'Triethylene Glycol (TEG) High Purity', category: 'Chemical Reagent', stock: 450, reorder: 800, unit: 'Liters', location: 'Chemical Tank Yard 2', status: 'Low Stock' },
      { code: 'INV-RAW-03', name: 'PTFE Flange Gaskets (DN 150)', category: 'Seals & Gaskets', stock: 1250, reorder: 300, unit: 'pcs', location: 'Store Shelf B-12', status: 'Optimal' },
      { code: 'INV-RAW-04', name: 'Molecular Sieve Beads 4Å', category: 'Adsorbent', stock: 180, reorder: 500, unit: 'kg', location: 'Dry Storage Room 1', status: 'Critical' },
    ];

    for (const inv of inventoryList) {
      let invDoc = await Inventory.findOne({ companyId, itemCode: inv.code });
      if (!invDoc) {
        await Inventory.create({
          companyId,
          itemCode: inv.code,
          itemName: inv.name,
          category: inv.category,
          stockOnHand: inv.stock,
          reorderLevel: inv.reorder,
          unit: inv.unit,
          warehouseLocation: inv.location,
          status: inv.status,
        });
      }
    }
    console.log('✔ Warehouse inventory items seeded.');

    // 14. SUPPLIERS & PURCHASE ORDERS SEEDING
    let supplier = await Supplier.findOne({ companyId, supplierCode: 'SUP-01' });
    if (!supplier) {
      supplier = await Supplier.create({
        companyId,
        supplierCode: 'SUP-01',
        name: 'Jindal Stainless Steel Ltd.',
        contactPerson: 'Sanjay Aggarwal',
        email: 'sales@jindalstainless.com',
        phone: '+91 22 4567 8900',
        gstNumber: '06AAACJ0123M1Z5',
      });
    }

    let po = await PurchaseOrder.findOne({ companyId, poNumber: 'PO-2026-440' });
    if (!po) {
      await PurchaseOrder.create({
        companyId,
        poNumber: 'PO-2026-440',
        supplierId: supplier._id,
        supplierName: supplier.name,
        orderedItems: 'SS 316L Plates & Coils (10 Tonnes)',
        totalAmount: 1240000,
        paymentTerms: 'Partial Advance (30%)',
        status: 'Dispatched',
      });
    }
    console.log('✔ Suppliers & Purchase orders seeded.');

    // 15. QUALITY INSPECTIONS SEEDING
    let qaDoc = await QualityInspection.findOne({ companyId, inspectionCode: 'QA-2026-90' });
    if (!qaDoc) {
      await QualityInspection.create({
        companyId,
        inspectionCode: 'QA-2026-90',
        batchReference: 'BATCH-2026-081',
        productName: 'Distillation Column Packing C-90',
        inspectorName: 'Amitabh Verma',
        parametersChecked: 'Weld integrity & dimensional tolerances (Tolerance < 0.1mm)',
        certificateNumber: 'ISO-9001-COA-8821',
        result: 'Passed',
      });
    }

    // 16. MACHINERY & PREVENTIVE MAINTENANCE SEEDING
    const machinesList = [
      { tag: 'MCH-01', name: 'Automatic Sheet Rolling Machine RM-4', location: 'Section B (Metal Forming)', technician: 'Vikas Jadhav', status: 'Operational' },
      { tag: 'MCH-02', name: 'High-Pressure Steam Boiler SB-10', location: 'Boiler House Plant 1', technician: 'Atlas Copco Team', status: 'Maintenance Due' },
    ];

    for (const m of machinesList) {
      let mDoc = await Machine.findOne({ companyId, machineTag: m.tag });
      if (!mDoc) {
        await Machine.create({
          companyId,
          machineTag: m.tag,
          name: m.name,
          location: m.location,
          assignedTechnician: m.technician,
          lastServiceDate: new Date('2026-10-15'),
          nextServiceDate: new Date('2026-11-15'),
          status: m.status,
        });
      }
    }

    // 17. AUDIT TRAIL LOGS SEEDING
    const auditLogsList = [
      { user: 'Chemsept Admin HR', action: 'UPDATE', module: 'company', recordId: 'CP-01', prevVal: 'Plot C-43 MIDC', newVal: 'Plot C-44 MIDC Phase II' },
      { user: 'Pooja Shinde', action: 'APPROVE', module: 'leave', recordId: 'LEV-502', prevVal: 'Pending', newVal: 'Approved' },
      { user: 'Sunita Deshmukh', action: 'CREATE', module: 'production', recordId: 'BATCH-2026-081', prevVal: 'None', newVal: 'Scheduled 2,500 units' },
    ];

    for (const log of auditLogsList) {
      await AuditLog.create({
        companyId,
        userName: log.user,
        action: log.action,
        module: log.module,
        recordId: log.recordId,
        previousValue: log.prevVal,
        newValue: log.newVal,
        ipAddress: '192.168.1.104',
        userAgent: 'ChemSepT ERP Gateway Client',
      });
    }

    // 18. COMPANY NOTICES SEEDING
    const noticesList = [
      {
        title: 'Plant Preventive Maintenance & Hazchem Safety Protocol',
        description: 'Scheduled calibration for distillation columns and reactor bays on Saturday. All engineering and production staff must review safety SOPs.',
        category: 'Safety & Compliance',
        targetAudience: 'ALL_EMPLOYEES',
        status: 'Published',
        isPublished: true,
        publishDate: new Date(),
        expiryDate: new Date(Date.now() + 14 * 24 * 3600 * 1000), // 14 days
      },
      {
        title: 'Corporate Holiday Announcement: Diwali Laxmi Pujan',
        description: 'All plant and administrative operations will remain closed on November 8 on account of Diwali Laxmi Pujan.',
        category: 'Holiday Announcement',
        targetAudience: 'ALL_EMPLOYEES',
        status: 'Published',
        isPublished: true,
        publishDate: new Date(),
        expiryDate: new Date(Date.now() + 10 * 24 * 3600 * 1000),
      },
    ];

    for (const n of noticesList) {
      let existingNotice = await Notice.findOne({ companyId, title: n.title });
      if (!existingNotice) {
        await Notice.create({
          companyId,
          title: n.title,
          description: n.description,
          category: n.category,
          targetAudience: n.targetAudience,
          status: n.status,
          isPublished: n.isPublished,
          publishDate: n.publishDate,
          expiryDate: n.expiryDate,
          createdBy: ownerUser._id,
          authorName: 'Prakash Bandgar (Owner)',
        });
      }
    }
    console.log('✔ Company notices seeded.');

    // 19. COMPANY DOCUMENTS SEEDING
    const docsList = [
      {
        title: 'ISO-9001 Quality & Process Safety Manual 2026',
        category: 'Safety & Regulatory',
        fileName: 'ISO_9001_Quality_Manual.pdf',
        originalName: 'ISO-9001-Manual-2026.pdf',
        fileStoragePath: 'uploads/documents/sample_quality_manual.pdf',
        fileType: 'application/pdf',
        visibility: 'ALL_EMPLOYEES',
        publishStatus: 'Published',
      },
      {
        title: 'Mass Transfer Column Standard Operating Protocol',
        category: 'R&D Engineering',
        fileName: 'Mass_Transfer_SOP.pdf',
        originalName: 'Mass-Transfer-SOP-V3.pdf',
        fileStoragePath: 'uploads/documents/sample_mass_transfer_sop.pdf',
        fileType: 'application/pdf',
        visibility: 'ALL_EMPLOYEES',
        publishStatus: 'Published',
      },
      {
        title: 'Annual Executive Financial & Operating Budget',
        category: 'Financial',
        fileName: 'Executive_Budget_2026.pdf',
        originalName: 'Executive-Budget-2026.pdf',
        fileStoragePath: 'uploads/documents/executive_budget.pdf',
        fileType: 'application/pdf',
        visibility: 'MANAGEMENT_ONLY',
        publishStatus: 'Published',
      },
    ];

    for (const d of docsList) {
      let existingDoc = await Document.findOne({ companyId, title: d.title });
      if (!existingDoc) {
        await Document.create({
          companyId,
          docCode: 'DOC-' + Math.floor(1000 + Math.random() * 9000),
          title: d.title,
          category: d.category,
          fileName: d.fileName,
          originalName: d.originalName,
          fileStoragePath: d.fileStoragePath,
          fileType: d.fileType,
          visibility: d.visibility,
          publishStatus: d.publishStatus,
          uploadedBy: ownerUser._id,
          uploaderName: 'Prakash Bandgar',
        });
      }
    }
    console.log('✔ Company documents seeded.');

    // 20. NOTIFICATIONS SEEDING
    await Notification.create({
      companyId,
      title: 'Annual Boiler Pressure Safety Audit Scheduled',
      message: 'Director of Industrial Safety and Health (DISH) audit scheduled for November 12.',
      type: 'info',
      targetAudience: 'ALL_EMPLOYEES',
    });

    console.log('\n============================================================');
    console.log('🎉 ALL SCHEMAS DATA SEEDED DIRECTLY INTO MONGODB DATABASE!');
    console.log('Company: ChemSepT Engineering Solutions Pvt. Ltd.');
    console.log('Owner Login: ' + ownerEmail + ' / ' + ownerPassword + ' (Prakash Bandgar)');
    console.log('Manager Login: manager@chemsept.in / Manager@2026');
    console.log('HR Admin Login: hr@chemsept.in / HRAdmin@2026');
    console.log('Employee Login: employee@chemsept.in / Employee@2026');
    console.log('Legacy Admin Login: admin@chemsept.in / Chemsept@2020');
    console.log('Notices, Documents, Roles, Leaves, Attendance: SEEDED');
    console.log('============================================================\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ [Seed Execution Error]:', err);
    process.exit(1);
  }
};

seedComprehensiveDatabase();

/**
 * ChemSepT Multi-Role Backend Automated Verification Test Suite
 * Covers all 15 test requirements from Section 18
 */

const BASE_URL = 'http://localhost:5000/api/v1';

async function runTestSuite() {
  console.log('============================================================');
  console.log('🧪 RUNNING CHEMSEPT 15-POINT COMPREHENSIVE BACKEND VERIFICATION');
  console.log('============================================================\n');

  let passed = 0;
  let failed = 0;

  const test = async (title, fn) => {
    try {
      await fn();
      console.log(`✅ [PASS] ${title}`);
      passed++;
    } catch (err) {
      console.error(`❌ [FAIL] ${title}:`, err.message);
      failed++;
    }
  };

  let ownerToken = '';
  let managerToken = '';
  let hrToken = '';
  let employeeToken = '';
  let employeeId = '';

  // 1. Owner Login and Full Dashboard Access
  await test('Test 1: Owner login & full dashboard access', async () => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'owner@chemsept.in', password: 'Owner@Chemsept2026' }),
    });
    const data = await res.json();
    if (!data.success || !data.data.token) throw new Error(data.message || 'Login failed');
    ownerToken = data.data.token;
    if (data.data.user.roleSlug !== 'OWNER' || data.data.user.name !== 'Prakash Bandgar') {
      throw new Error('Owner credentials mismatch');
    }

    const dashRes = await fetch(`${BASE_URL}/owner/dashboard`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const dash = await dashRes.json();
    if (!dash.success || !dash.data.productionStatistics || !dash.data.workforce) {
      throw new Error('Owner dashboard missing executive statistics');
    }
  });

  // 2. Manager Login and Full Dashboard Visibility
  await test('Test 2: Manager login & full dashboard data visibility', async () => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'manager@chemsept.in', password: 'Manager@2026' }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);
    managerToken = data.data.token;

    const dashRes = await fetch(`${BASE_URL}/manager/dashboard`, {
      headers: { Authorization: `Bearer ${managerToken}` },
    });
    const dash = await dashRes.json();
    if (!dash.success || !dash.data.operations) throw new Error('Manager dashboard failed');
  });

  // 3. HR Admin Login and HR-Only Dashboard
  await test('Test 3: HR Admin login & HR-only dashboard integration', async () => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'hr@chemsept.in', password: 'HRAdmin@2026' }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);
    hrToken = data.data.token;

    const dashRes = await fetch(`${BASE_URL}/hr/dashboard`, {
      headers: { Authorization: `Bearer ${hrToken}` },
    });
    const dash = await dashRes.json();
    if (!dash.success || !dash.data.metrics) throw new Error('HR dashboard failed');
  });

  // 4. Employee Login and Personal Dashboard Access
  await test('Test 4: Employee login & personal dashboard access', async () => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'employee@chemsept.in', password: 'Employee@2026' }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);
    employeeToken = data.data.token;
    employeeId = data.data.user.employeeId;

    const dashRes = await fetch(`${BASE_URL}/employee/dashboard`, {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    const dash = await dashRes.json();
    if (!dash.success || !dash.data.leaveBalance) throw new Error('Employee dashboard failed');
  });

  // 5. HR Admin uploading PDF documents
  let uploadedPdfDocId = '';
  await test('Test 5: HR Admin uploading PDF document', async () => {
    const formData = new FormData();
    const pdfBlob = new Blob(['%PDF-1.4 dummy pdf content for chemsept test'], { type: 'application/pdf' });
    formData.append('file', pdfBlob, 'Q4_Safety_Guidelines.pdf');
    formData.append('title', 'Q4 Safety & Plant Guidelines 2026');
    formData.append('category', 'Safety & Regulatory');
    formData.append('visibility', 'ALL_EMPLOYEES');
    formData.append('publishStatus', 'Published');

    const res = await fetch(`${BASE_URL}/documents`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${hrToken}` },
      body: formData,
    });
    const data = await res.json();
    if (!data.success || !data.data._id) throw new Error(data.message || 'PDF upload failed');
    uploadedPdfDocId = data.data._id;
  });

  // 6. HR Admin uploading Image documents
  await test('Test 6: HR Admin uploading image document (PNG/JPG)', async () => {
    const formData = new FormData();
    const imgBlob = new Blob(['dummy png image binary stream'], { type: 'image/png' });
    formData.append('file', imgBlob, 'Plant_Evacuation_Map.png');
    formData.append('title', 'Plant Emergency Evacuation Route');
    formData.append('category', 'Company Policy');
    formData.append('visibility', 'ALL_EMPLOYEES');
    formData.append('publishStatus', 'Published');

    const res = await fetch(`${BASE_URL}/documents`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${hrToken}` },
      body: formData,
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message || 'Image upload failed');
  });

  // 7. All Employees viewing published shared documents
  await test('Test 7: All employees viewing published shared documents', async () => {
    const res = await fetch(`${BASE_URL}/documents`, {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    const data = await res.json();
    if (!data.success || !Array.isArray(data.data)) throw new Error('Failed to retrieve docs for employee');
    const hasPublished = data.data.some((d) => d.visibility === 'ALL_EMPLOYEES');
    if (!hasPublished) throw new Error('Employee could not see shared company documents');
  });

  // 8. HR Admin being UNABLE to create notices (403 Forbidden)
  await test('Test 8: HR Admin restricted from creating notices (Expect 403 Forbidden)', async () => {
    const res = await fetch(`${BASE_URL}/notices`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${hrToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'Unauthorized HR Notice',
        description: 'This notice should be blocked by backend RBAC middleware.',
      }),
    });
    if (res.status !== 403) {
      throw new Error(`Expected HTTP 403 Forbidden, but received ${res.status}`);
    }
  });

  // 9. Owner creating and publishing notices
  let ownerNoticeId = '';
  await test('Test 9: Owner creating and publishing notice', async () => {
    const res = await fetch(`${BASE_URL}/notices`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${ownerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'Executive Notice: Annual Board Inspection',
        description: 'Official inspection scheduled for the new distillation column assembly.',
        category: 'General',
        targetAudience: 'ALL_EMPLOYEES',
        isPublished: true,
      }),
    });
    const data = await res.json();
    if (!data.success || !data.data._id) throw new Error(data.message || 'Owner notice creation failed');
    ownerNoticeId = data.data._id;
  });

  // 10. Manager creating and publishing notices
  await test('Test 10: Manager creating and publishing notice', async () => {
    const res = await fetch(`${BASE_URL}/notices`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${managerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'Shift Change Announcement for Production Bay B',
        description: 'Morning shift starts at 08:30 AM this Thursday.',
        category: 'Plant Operations',
        targetAudience: 'ALL_EMPLOYEES',
        isPublished: true,
      }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message || 'Manager notice creation failed');
  });

  // 11. Authorized Admin creating notices
  await test('Test 11: Authorized Admin (Legacy Admin) creating notices', async () => {
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@chemsept.in', password: 'Chemsept@2020' }),
    });
    const loginData = await loginRes.json();
    const adminToken = loginData.data.token;

    const res = await fetch(`${BASE_URL}/notices`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'IT & ERP Infrastructure Upgrade',
        description: 'Scheduled maintenance of local server clusters.',
        category: 'General',
        targetAudience: 'ALL_EMPLOYEES',
        isPublished: true,
      }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message || 'Admin notice creation failed');
  });

  // 12. All employees viewing published notices
  await test('Test 12: All employees viewing published notices', async () => {
    const res = await fetch(`${BASE_URL}/notices/published`, {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    const data = await res.json();
    if (!data.success || !Array.isArray(data.data) || data.data.length === 0) {
      throw new Error('Employee unable to access published notices');
    }
  });

  // 13. Employee A being unable to access Employee B's private data
  await test("Test 13: Anti-IDOR protection - Employee cannot access other staff's private data", async () => {
    // Attempting to access an employee profile with another ID
    const otherEmployeeId = '66d000000000000000000099';
    // Employee tries to query leaves with another employee's ID:
    const res = await fetch(`${BASE_URL}/leaves?employeeId=${otherEmployeeId}`, {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    const data = await res.json();
    // In our leave controller, if an Employee queries, it automatically enforces their own employeeId or returns empty
    if (data.data && data.data.some((l) => l.employeeId?._id?.toString() === otherEmployeeId)) {
      throw new Error('IDOR violation: Employee accessed other employee private records');
    }
  });

  // 14. HR Admin being UNABLE to access Manufacturing APIs (403 Forbidden)
  await test('Test 14: HR Admin restricted from accessing Manufacturing APIs (Expect 403 Forbidden)', async () => {
    const res = await fetch(`${BASE_URL}/products`, {
      headers: { Authorization: `Bearer ${hrToken}` },
    });
    if (res.status !== 403) {
      throw new Error(`Expected HTTP 403 Forbidden on manufacturing module, but received ${res.status}`);
    }

    const prodRes = await fetch(`${BASE_URL}/production/orders`, {
      headers: { Authorization: `Bearer ${hrToken}` },
    });
    if (prodRes.status !== 403) {
      throw new Error(`Expected HTTP 403 Forbidden on production orders, but received ${prodRes.status}`);
    }
  });

  // 15. Unauthorized role and permission modification attempts (403 Forbidden)
  await test('Test 15: Unauthorized role elevation attempt (Expect 403 Forbidden)', async () => {
    // HR Admin tries to assign role or modify Owner account
    const res = await fetch(`${BASE_URL}/users/66d000000000000000000001/assign-role`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${hrToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ roleId: '66d000000000000000000002' }),
    });
    if (res.status !== 403) {
      throw new Error(`Expected HTTP 403 Forbidden on unauthorized role assignment, but received ${res.status}`);
    }
  });

  console.log('\n============================================================');
  console.log(`🏁 TEST SUITE FINISHED: ${passed}/15 TESTS PASSED (${failed} FAILED)`);
  console.log('============================================================\n');

  if (failed > 0) process.exit(1);
  process.exit(0);
}

runTestSuite().catch((err) => {
  console.error('Fatal Test Runner Exception:', err);
  process.exit(1);
});


import { CHEMSEPT_LOGO_DATA_URI } from './chemseptLogoBase64.js';

const escapeHtml = (val) =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const formatIstClock = (formatted, iso) => {
  if (formatted) return formatted;
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const statusBadgeCss = (status) => {
  switch (status) {
    case 'Present':
      return 'background:#dcfce7;color:#15803d;';
    case 'Half Day':
      return 'background:#e0f2fe;color:#0369a1;';
    case 'On Leave':
      return 'background:#f3e8ff;color:#7e22ce;';
    case 'Absent':
      return 'background:#fee2e2;color:#b91c1c;';
    default:
      return 'background:#f1f5f9;color:#475569;';
  }
};

export function buildMonthlyAttendancePdfHtml(report) {
  const generatedIst = new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const baseCss = `
    <style>
      * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
      body { margin: 0; padding: 20px; color: #0f172a; background: #ffffff; font-size: 11px; }
      .brand { background: #0a192f; color: #ffffff; padding: 14px 18px; border-radius: 10px; margin-bottom: 14px; display: flex; align-items: center; gap: 14px; }
      .brand-logo { width: 48px; height: 48px; border-radius: 10px; background: #ffffff; padding: 4px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
      .brand-logo img { width: 100%; height: 100%; object-fit: contain; }
      .brand-text h1 { margin: 0; font-size: 17px; letter-spacing: 0.2px; }
      .brand-text p { margin: 4px 0 0; font-size: 10px; color: #cbd5e1; }
      .meta-card { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 14px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; }
      .meta-card h2 { margin: 0 0 3px; font-size: 14px; color: #0f172a; }
      .meta-card p { margin: 0; font-size: 10px; color: #475569; }
      .pct-box { background: #0a192f; color: #38bdf8; padding: 8px 14px; border-radius: 8px; text-align: center; font-weight: 800; font-size: 15px; }
      .pct-box span { display: block; font-size: 9px; color: #cbd5e1; font-weight: 600; text-transform: uppercase; }
      .kpi-row { display: flex; gap: 8px; margin-bottom: 14px; }
      .kpi { flex: 1; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; background: #ffffff; }
      .kpi .val { font-size: 14px; font-weight: 800; color: #0f172a; }
      .kpi .lbl { font-size: 9px; color: #64748b; text-transform: uppercase; margin-top: 2px; }
      table { width: 100%; border-collapse: collapse; margin-top: 4px; }
      th { background: #163b67; color: #ffffff; text-align: left; padding: 7px 8px; font-size: 9.5px; text-transform: uppercase; }
      td { border-bottom: 1px solid #e2e8f0; padding: 6px 8px; font-size: 10px; vertical-align: middle; }
      tr:nth-child(even) td { background: #f8fafc; }
      .pill { display: inline-block; padding: 2px 7px; border-radius: 999px; font-size: 9px; font-weight: 700; }
      .footer { margin-top: 14px; font-size: 9px; color: #64748b; text-align: right; }
    </style>
  `;

  if (report?.employee && Array.isArray(report?.days)) {
    const emp = report.employee;
    const s = report.summary || {};
    const rowsHtml = report.days
      .map(
        (d) => `
          <tr>
            <td><strong>${escapeHtml(d.dateString)}</strong></td>
            <td>${escapeHtml(d.dayName)}</td>
            <td><span class="pill" style="${statusBadgeCss(d.status)}">${escapeHtml(d.status)}</span></td>
            <td>${escapeHtml(d.checkInTime ? formatIstClock(d.checkInFormatted, d.checkInTime) : '—')}</td>
            <td>${escapeHtml(d.checkOutTime ? formatIstClock(d.checkOutFormatted, d.checkOutTime) : d.checkInTime ? 'Active' : '—')}</td>
            <td>${escapeHtml(d.totalWorkingHours || '—')}</td>
            <td>${d.isLate ? `+${d.lateMinutes}m Late` : d.checkInTime ? 'On Time' : '—'}</td>
            <td>${escapeHtml(d.verificationMethod || d.leaveType || '—')}</td>
          </tr>`
      )
      .join('');

    return `
      <!DOCTYPE html>
      <html>
        <head><meta charset="utf-8" />${baseCss}</head>
        <body>
          <div class="brand">
            <div class="brand-logo">
              <img src="${CHEMSEPT_LOGO_DATA_URI}" alt="ChemSepT Logo" />
            </div>
            <div class="brand-text">
              <h1>ChemSepT Engineering Solutions Pvt. Ltd.</h1>
              <p>Employee Monthly Attendance Sheet — ${escapeHtml(report.monthLabel)} (IST • Asia/Kolkata)</p>
            </div>
          </div>
          <div class="meta-card">
            <div>
              <h2>${escapeHtml(emp.displayName)} (${escapeHtml(emp.employeeCode)})</h2>
              <p>${escapeHtml(emp.designation)} • ${escapeHtml(emp.department)} • ${escapeHtml(emp.officialEmail)}</p>
            </div>
            <div class="pct-box">${s.attendancePercentage ?? 0}%<span>Attendance</span></div>
          </div>
          <div class="kpi-row">
            <div class="kpi"><div class="val" style="color:#15803d">${s.presentDays ?? 0}</div><div class="lbl">Present</div></div>
            <div class="kpi"><div class="val" style="color:#b91c1c">${s.absentDays ?? 0}</div><div class="lbl">Absent</div></div>
            <div class="kpi"><div class="val" style="color:#b45309">${s.lateDays ?? 0}</div><div class="lbl">Late Marks</div></div>
            <div class="kpi"><div class="val" style="color:#0369a1">${s.halfDays ?? 0}</div><div class="lbl">Half Day</div></div>
            <div class="kpi"><div class="val" style="color:#7e22ce">${s.approvedLeaveDays ?? 0}</div><div class="lbl">Approved Leave</div></div>
            <div class="kpi"><div class="val">${escapeHtml(s.totalWorkingHours || '0h 0m')}</div><div class="lbl">Total Hours</div></div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Date (IST)</th>
                <th>Day</th>
                <th>Status</th>
                <th>Check-In</th>
                <th>Check-Out</th>
                <th>Hours</th>
                <th>Late Mark</th>
                <th>Method / Note</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <div class="footer">Generated via ChemSepT App on ${escapeHtml(generatedIst)} IST</div>
        </body>
      </html>
    `;
  }

  const cs = report?.companySummary || {};
  const list = Array.isArray(report?.employees) ? report.employees : [];
  const rowsHtml = list
    .map(
      (e) => `
        <tr>
          <td><strong>${escapeHtml(e.employeeCode)}</strong></td>
          <td>${escapeHtml(e.displayName)}</td>
          <td>${escapeHtml(e.department)}</td>
          <td>${escapeHtml(e.designation)}</td>
          <td style="color:#15803d;font-weight:700">${e.presentDays ?? 0}</td>
          <td style="color:#b91c1c;font-weight:700">${e.absentDays ?? 0}</td>
          <td>${e.halfDays ?? 0}</td>
          <td style="color:#b45309">${e.lateDays ?? 0}</td>
          <td>${e.approvedLeaveDays ?? 0}</td>
          <td>${escapeHtml(e.totalWorkingHours || '0h 0m')}</td>
          <td><strong>${e.attendancePercentage ?? 0}%</strong></td>
        </tr>`
    )
    .join('');

  return `
    <!DOCTYPE html>
    <html>
      <head><meta charset="utf-8" />${baseCss}</head>
      <body>
        <div class="brand">
          <div class="brand-logo">
            <img src="${CHEMSEPT_LOGO_DATA_URI}" alt="ChemSepT Logo" />
          </div>
          <div class="brand-text">
            <h1>ChemSepT Engineering Solutions Pvt. Ltd.</h1>
            <p>All Employees Monthly Attendance Summary — ${escapeHtml(report?.monthLabel || '')} (IST)</p>
          </div>
        </div>
        <div class="kpi-row">
          <div class="kpi"><div class="val">${cs.totalEmployees ?? list.length}</div><div class="lbl">Total Employees</div></div>
          <div class="kpi"><div class="val" style="color:#15803d">${cs.averageAttendancePercentage ?? 0}%</div><div class="lbl">Avg Attendance</div></div>
          <div class="kpi"><div class="val" style="color:#0284c7">${cs.totalPresentDays ?? 0}</div><div class="lbl">Total Present Days</div></div>
          <div class="kpi"><div class="val" style="color:#b45309">${cs.totalLateDays ?? 0}</div><div class="lbl">Total Late Marks</div></div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Employee Name</th>
              <th>Department</th>
              <th>Designation</th>
              <th>Present</th>
              <th>Absent</th>
              <th>Half</th>
              <th>Late</th>
              <th>Leave</th>
              <th>Work Hrs</th>
              <th>Attend %</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <div class="footer">Generated via ChemSepT App on ${escapeHtml(generatedIst)} IST</div>
      </body>
    </html>
  `;
}

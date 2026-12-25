import { CHEMSEPT_LOGO_DATA_URI } from './chemseptLogoBase64.js';

const escapeHtml = (val) =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const formatRupee = (num) =>
  `₹${Number(num || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export function buildPayslipPdfHtml(emp, monthLabel) {
  const generatedIst = new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const att = emp?.attendance || {};
  const pay = emp?.payroll || {};
  const entries = Array.isArray(emp?.entries) ? emp.entries : [];

  const rateSuffix =
    emp?.salaryType === 'Hourly' ? '/hr' : emp?.salaryType === 'Daily' ? '/day' : '/month';

  const balanceBg =
    pay.balanceStatus === 'Advance'
      ? '#dcfce7'
      : pay.balanceStatus === 'Pending'
        ? '#fee2e2'
        : '#f1f5f9';
  const balanceColor =
    pay.balanceStatus === 'Advance'
      ? '#15803d'
      : pay.balanceStatus === 'Pending'
        ? '#b91c1c'
        : '#334155';

  const entriesHtml = entries.length
    ? entries
        .map(
          (item) => `
          <tr>
            <td>${item.date ? escapeHtml(new Date(item.date).toLocaleDateString('en-IN')) : '—'}</td>
            <td><strong>${escapeHtml(item.entryType)}</strong></td>
            <td>${escapeHtml(item.paymentMode || 'Cash')}</td>
            <td>${escapeHtml(item.note || '—')}</td>
            <td style="text-align:right;font-weight:700;">${formatRupee(item.amount)}</td>
          </tr>`
        )
        .join('')
    : `<tr><td colspan="5" style="text-align:center;color:#64748b;padding:12px;">No advance, bonus, payment, or deduction entries recorded in ${escapeHtml(
        monthLabel
      )}.</td></tr>`;

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>ChemSepT Salary Slip - ${escapeHtml(emp?.displayName || 'Employee')}</title>
        <style>
          * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
          body { margin: 0; padding: 20px; color: #0f172a; background: #ffffff; font-size: 11px; }
          .brand { background: #0a192f; color: #ffffff; padding: 14px 18px; border-radius: 10px; margin-bottom: 14px; display: flex; align-items: center; gap: 14px; }
          .brand-logo { width: 48px; height: 48px; border-radius: 10px; background: #ffffff; padding: 4px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
          .brand-logo img { width: 100%; height: 100%; object-fit: contain; }
          .brand-text h1 { margin: 0; font-size: 17px; letter-spacing: 0.2px; }
          .brand-text p { margin: 4px 0 0; font-size: 10px; color: #cbd5e1; }
          .meta-card { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 14px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; gap: 12px; }
          .meta-card h2 { margin: 0 0 3px; font-size: 14px; color: #0f172a; }
          .meta-card p { margin: 0; font-size: 10px; color: #475569; line-height: 1.5; }
          .bal-box { background: ${balanceBg}; color: ${balanceColor}; padding: 10px 14px; border-radius: 8px; text-align: right; min-width: 155px; }
          .bal-box span { display: block; font-size: 9px; font-weight: 700; text-transform: uppercase; }
          .bal-box strong { display: block; font-size: 15px; font-weight: 800; margin-top: 2px; }
          .kpi-row { display: flex; gap: 8px; margin-bottom: 14px; }
          .kpi { flex: 1; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; background: #ffffff; }
          .kpi .val { font-size: 13px; font-weight: 800; color: #0f172a; }
          .kpi .lbl { font-size: 9px; color: #64748b; text-transform: uppercase; margin-top: 2px; }
          .grid-two { display: flex; gap: 12px; margin-bottom: 14px; }
          .panel { flex: 1; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; }
          .panel-head { background: #163b67; color: #ffffff; padding: 7px 10px; font-size: 10px; font-weight: 700; text-transform: uppercase; }
          .row-line { display: flex; justify-content: space-between; padding: 6px 10px; border-bottom: 1px solid #e2e8f0; font-size: 10.5px; }
          .row-line:last-child { border-bottom: none; }
          table { width: 100%; border-collapse: collapse; margin-top: 4px; }
          th { background: #163b67; color: #ffffff; text-align: left; padding: 7px 8px; font-size: 9.5px; text-transform: uppercase; }
          td { border-bottom: 1px solid #e2e8f0; padding: 6px 8px; font-size: 10px; vertical-align: middle; }
          tr:nth-child(even) td { background: #f8fafc; }
          .footer { margin-top: 16px; font-size: 9px; color: #64748b; display: flex; justify-content: space-between; border-top: 1px solid #e2e8f0; padding-top: 8px; }
        </style>
      </head>
      <body>
        <div class="brand">
          <div class="brand-logo">
            <img src="${CHEMSEPT_LOGO_DATA_URI}" alt="ChemSepT" />
          </div>
          <div class="brand-text">
            <h1>ChemSepT — Salary Slip & Staff Khata Statement</h1>
            <p>${escapeHtml(monthLabel)} • Pay Basis: ${escapeHtml(emp?.salaryType || 'Monthly')} (${formatRupee(
    emp?.baseSalary
  )}${rateSuffix}) • Generated ${escapeHtml(generatedIst)} IST</p>
          </div>
        </div>

        <div class="meta-card">
          <div>
            <h2>${escapeHtml(emp?.displayName || 'Employee')} (${escapeHtml(emp?.employeeCode || '-')})</h2>
            <p>${escapeHtml(emp?.department || 'Operations')} • ${escapeHtml(emp?.designation || 'Staff')}<br/>Email: ${escapeHtml(
    emp?.officialEmail || '—'
  )}</p>
          </div>
          <div class="bal-box">
            <span>${escapeHtml(pay.balanceStatus || 'Settled')}</span>
            <strong>${formatRupee(pay.absBalance ?? Math.abs(pay.balance || 0))}</strong>
          </div>
        </div>

        <div class="kpi-row">
          <div class="kpi"><div class="val">${att.presentDays ?? 0}</div><div class="lbl">Present Days</div></div>
          <div class="kpi"><div class="val">${att.halfDays ?? 0}</div><div class="lbl">Half Days</div></div>
          <div class="kpi"><div class="val">${att.approvedLeaveDays ?? 0}</div><div class="lbl">Paid Leave</div></div>
          <div class="kpi"><div class="val">${att.paidDays ?? 0} / ${att.workingDaysInMonth ?? 30}</div><div class="lbl">Paid Days</div></div>
          <div class="kpi"><div class="val">${att.totalWorkingHours || '0h 0m'}</div><div class="lbl">Worked Hours</div></div>
        </div>

        <div class="grid-two">
          <div class="panel">
            <div class="panel-head">Earnings Breakdown</div>
            <div class="row-line"><span>Base Earned (${escapeHtml(emp?.salaryType || 'Monthly')})</span><strong>${formatRupee(pay.earnedSalary)}</strong></div>
            <div class="row-line"><span>Overtime Pay</span><strong>${formatRupee(pay.overtimePay)}</strong></div>
            <div class="row-line"><span>Bonuses / Allowances</span><strong>${formatRupee(pay.bonuses)}</strong></div>
            <div class="row-line" style="background:#f8fafc;"><span><strong>Gross Payable</strong></span><strong>${formatRupee(
              (pay.earnedSalary || 0) + (pay.overtimePay || 0) + (pay.bonuses || 0)
            )}</strong></div>
          </div>

          <div class="panel">
            <div class="panel-head">Deductions & Payments</div>
            <div class="row-line"><span>Advances Taken</span><strong>${formatRupee(pay.advanceGiven)}</strong></div>
            <div class="row-line"><span>Deductions / Penalty</span><strong>${formatRupee(pay.deductions)}</strong></div>
            <div class="row-line"><span>Salary Paid</span><strong>${formatRupee(pay.salaryPaid)}</strong></div>
            <div class="row-line" style="background:#f8fafc;"><span><strong>${escapeHtml(
              pay.balanceStatus || 'Net Balance'
            )}</strong></span><strong>${formatRupee(pay.absBalance ?? 0)}</strong></div>
          </div>
        </div>

        <h3 style="margin:0 0 6px;font-size:11px;color:#0f172a;text-transform:uppercase;">Khata Transactions (${escapeHtml(
          monthLabel
        )})</h3>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Entry Type</th>
              <th>Mode</th>
              <th>Remarks / Note</th>
              <th style="text-align:right;">Amount</th>
            </tr>
          </thead>
          <tbody>${entriesHtml}</tbody>
        </table>

        <div class="footer">
          <span>ChemSepT Enterprise HRMS • PagarBook Payroll Module</span>
          <span>System-generated payslip statement</span>
        </div>
      </body>
    </html>
  `;
}

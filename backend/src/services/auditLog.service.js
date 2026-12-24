import { AuditLog } from '../models/AuditLog.model.js';

export const logAudit = async ({
  companyId,
  userId,
  userName = 'System',
  action,
  module,
  recordId = '',
  previousValue = '',
  newValue = '',
  req = null,
}) => {
  try {
    const ipAddress = req?.headers['x-forwarded-for'] || req?.socket?.remoteAddress || '';
    const userAgent = req?.headers['user-agent'] || '';

    await AuditLog.create({
      companyId,
      userId,
      userName,
      action,
      module,
      recordId: String(recordId),
      previousValue: typeof previousValue === 'object' ? JSON.stringify(previousValue) : String(previousValue),
      newValue: typeof newValue === 'object' ? JSON.stringify(newValue) : String(newValue),
      ipAddress,
      userAgent,
    });
  } catch (error) {
    console.error('[Audit Log Service Error]:', error.message);
  }
};


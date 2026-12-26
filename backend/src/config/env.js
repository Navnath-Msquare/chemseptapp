import dotenv from 'dotenv';
dotenv.config();

export const normalizeIndiaTimezone = (tz) => {
  const raw = String(tz || '').trim();
  const lower = raw.toLowerCase();
  if (!raw || lower === 'india' || lower === 'ist' || lower === 'asia/mumbai' || lower === 'mumbai' || lower === 'asia/calcutta') {
    return 'Asia/Kolkata';
  }
  try {
    new Intl.DateTimeFormat('en-IN', { timeZone: raw }).format(new Date());
    return raw;
  } catch {
    return 'Asia/Kolkata';
  }
};

export const ENV = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/chemsept_db',
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || 'chemsept_default_secret_key_access_2026',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'chemsept_default_secret_key_refresh_2026',
  JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || '8h',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  COMPANY_TIMEZONE: normalizeIndiaTimezone(process.env.COMPANY_TIMEZONE),

  // 1. OWNER
  OWNER_NAME: process.env.OWNER_NAME || 'Prakash Bandgar',
  OWNER_EMAIL: process.env.OWNER_EMAIL || 'owner@chemsept.in',
  OWNER_INITIAL_PASSWORD: process.env.OWNER_INITIAL_PASSWORD || 'Owner@Chemsept2026',

  // 2. MANAGER
  MANAGER_NAME: process.env.MANAGER_NAME || 'Plant Operations Manager',
  MANAGER_EMAIL: process.env.MANAGER_EMAIL || 'manager@chemsept.in',
  MANAGER_INITIAL_PASSWORD: process.env.MANAGER_INITIAL_PASSWORD || 'Manager@2026',

  // 3. HR ADMIN
  HR_ADMIN_NAME: process.env.HR_ADMIN_NAME || 'Chemsept HR Admin',
  HR_ADMIN_EMAIL: process.env.HR_ADMIN_EMAIL || 'hr@chemsept.in',
  HR_ADMIN_INITIAL_PASSWORD: process.env.HR_ADMIN_INITIAL_PASSWORD || 'HRAdmin@2026',

  // Default initial password for staff
  DEFAULT_EMPLOYEE_PASSWORD: process.env.DEFAULT_EMPLOYEE_PASSWORD || 'Chemsept@2026',
};

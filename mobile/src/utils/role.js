export const isHrOrAdminRole = (user) => {
  if (!user) return false;
  if (user.isOwner) return true;
  const candidates = [user.roleSlug, user.roleName, user.role]
    .filter(Boolean)
    .map((v) => String(v).trim().toUpperCase());
  const allowed = new Set([
    'OWNER',
    'MANAGER',
    'HR_ADMIN',
    'HR ADMIN',
    'HR_MANAGER',
    'HR MANAGER',
    'SUPER_ADMIN',
    'SUPER ADMIN',
    'ADMIN',
    'DEPT_MANAGER',
    'COMPANY OWNER',
    'GENERAL MANAGER',
    'HR ADMINISTRATOR',
  ]);
  return candidates.some((c) => allowed.has(c));
};

export const toMediaUrl = (apiOrigin, photoPath) => {
  if (!photoPath) return null;
  if (
    photoPath.startsWith('data:') ||
    photoPath.startsWith('http://') ||
    photoPath.startsWith('https://')
  ) {
    return photoPath;
  }
  const cleanOrigin = (apiOrigin || '').replace(/\/api\/v1\/?$/, '');
  return `${cleanOrigin}${photoPath.startsWith('/') ? photoPath : `/${photoPath}`}`;
};

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const getRoleDashboardPath = (roleSlug, isOwner = false) => {
  const normalized = (roleSlug || '').toUpperCase();
  if (isOwner || normalized === 'OWNER' || normalized === 'SUPER ADMIN' || normalized === 'ADMIN') {
    return '/owner/dashboard';
  }
  if (normalized === 'MANAGER') {
    return '/manager/dashboard';
  }
  if (normalized === 'HR_ADMIN' || normalized === 'HR ADMIN' || normalized === 'HR') {
    return '/hr/dashboard';
  }
  if (normalized === 'EMPLOYEE') {
    return '/employee/dashboard';
  }
  return '/dashboard';
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);

  // Synchronize user from localStorage and verify with backend
  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem('token');
      const savedUser = localStorage.getItem('user');

      if (savedUser && savedToken) {
        try {
          setUser(JSON.parse(savedUser));
        } catch (e) {
          console.error('Error parsing saved user', e);
        }
      }

      if (savedToken) {
        try {
          const res = await api.get('/auth/me');
          if (res.data?.success && res.data?.data) {
            const freshUser = res.data.data;
            setUser(freshUser);
            localStorage.setItem('user', JSON.stringify(freshUser));
          }
        } catch (err) {
          console.warn('Silent token check failed or offline:', err.message);
          // If 401, interceptor will clear and redirect
        }
      }

      setLoading(false);
    };

    initAuth();
  }, [token]);

  const login = async (email, password, rememberMe = true) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      const data = response.data?.data || response.data;
      const receivedToken = data.accessToken || data.token;
      const receivedRefreshToken = data.refreshToken;
      const receivedUser = data.user;

      if (rememberMe) {
        localStorage.setItem('token', receivedToken);
        if (receivedRefreshToken) localStorage.setItem('refreshToken', receivedRefreshToken);
        localStorage.setItem('user', JSON.stringify(receivedUser));
      } else {
        sessionStorage.setItem('token', receivedToken);
        if (receivedRefreshToken) sessionStorage.setItem('refreshToken', receivedRefreshToken);
        sessionStorage.setItem('user', JSON.stringify(receivedUser));
        localStorage.setItem('token', receivedToken);
        localStorage.setItem('user', JSON.stringify(receivedUser));
      }

      setToken(receivedToken);
      setUser(receivedUser);

      return {
        success: true,
        user: receivedUser,
        targetDashboard: getRoleDashboardPath(receivedUser.roleSlug || receivedUser.role, receivedUser.isOwner),
      };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Login failed. Please check credentials.',
      };
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      // Ignore network errors on logout
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      sessionStorage.clear();
      setToken(null);
      setUser(null);
      window.location.href = '/login';
    }
  };

  // Role checking helpers
  const roleSlug = (user?.roleSlug || user?.role || '').toUpperCase();
  const isOwner = Boolean(user?.isOwner || roleSlug === 'OWNER' || roleSlug === 'SUPER ADMIN');
  const isManager = Boolean(roleSlug === 'MANAGER');
  const isHrAdmin = Boolean(roleSlug === 'HR_ADMIN' || roleSlug === 'HR ADMIN');
  const isEmployee = Boolean(roleSlug === 'EMPLOYEE');

  const hasPermission = useCallback((module, action = 'view') => {
    if (isOwner) return true;
    if (!user?.permissions || !Array.isArray(user.permissions)) return false;
    const perm = user.permissions.find(p => p.module === module);
    if (!perm) return false;
    return perm.actions?.includes(action) || perm.actions?.includes('*');
  }, [user, isOwner]);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        token,
        login,
        logout,
        loading,
        isAuthenticated: !!token,
        roleSlug,
        isOwner,
        isManager,
        isHrAdmin,
        isEmployee,
        hasPermission,
        targetDashboard: getRoleDashboardPath(roleSlug, isOwner),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

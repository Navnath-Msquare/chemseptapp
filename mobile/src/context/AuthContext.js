import React, { createContext, useContext, useState, useEffect } from 'react';
import api, { getApiBaseUrl, setCustomApiUrl } from '../services/api';
import { getDefaultApiUrl } from '../config/constants';
import { storage } from '../services/storage';

const AuthContext = createContext(null);

const buildCompactUser = (user) => ({
  id: user?.id || user?._id,
  userId: user?.userId || user?.id || user?._id,
  name: user?.name,
  email: user?.email,
  role: user?.role,
  roleSlug: user?.roleSlug,
  isOwner: Boolean(user?.isOwner),
  mustChangePassword: Boolean(user?.mustChangePassword),
  companyId: user?.companyId,
  employeeId: user?.employeeId?._id || user?.employeeId || null,
  profilePicture: user?.profilePicture || null,
  profilePhoto: user?.profilePhoto || null,
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthSession();
  }, []);

  const checkAuthSession = async () => {
    try {
      const storedToken = await storage.getItem('access_token');
      const storedUser = await storage.getItem('user_data');

      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      }
    } catch (e) {
      console.warn('Failed restoring auth session', e);
    } finally {
      setLoading(false);
    }
  };

  const completeLoginSuccess = async (data) => {
    const { token: receivedToken, refreshToken, user: receivedUser } = data;

    await storage.setItem('access_token', receivedToken);
    if (refreshToken) {
      await storage.setItem('refresh_token', refreshToken);
    }
    // Keep persisted user payload compact so it stays safely under SecureStore's 2048-byte limit
    await storage.setItem('user_data', JSON.stringify(buildCompactUser(receivedUser)));

    setToken(receivedToken);
    setUser(receivedUser);

    return { success: true, user: receivedUser };
  };

  const login = async (email, password) => {
    const payload = {
      email: email.trim().toLowerCase(),
      password,
    };

    const activeUrl = await getApiBaseUrl();
    const defaultUrl = getDefaultApiUrl();
    const loginTimeout = activeUrl.startsWith('https://') ? 45000 : 6000;

    try {
      const res = await api.post('/auth/login', payload, { timeout: loginTimeout });
      if (res.data && res.data.success) {
        return await completeLoginSuccess(res.data.data);
      }
      return { success: false, message: res.data?.message || 'Authentication failed' };
    } catch (error) {
      if (error.response?.data?.message) {
        return { success: false, message: error.response.data.message };
      }

      // If a stale custom LAN IP was previously saved, fall back to the auto-detected server URL
      if (activeUrl !== defaultUrl) {
        try {
          const retryTimeout = defaultUrl.startsWith('https://') ? 45000 : 6000;
          const retryRes = await api.post('/auth/login', payload, {
            baseURL: defaultUrl,
            timeout: retryTimeout,
            headers: { 'X-Use-Default-Url': '1' },
          });
          if (retryRes.data && retryRes.data.success) {
            await setCustomApiUrl(null);
            return await completeLoginSuccess(retryRes.data.data);
          }
        } catch (retryError) {
          if (retryError.response?.data?.message) {
            await setCustomApiUrl(null);
            return { success: false, message: retryError.response.data.message };
          }
        }
      }

      const baseMsg = error.message || 'Network error connecting to ChemSepT server';
      return {
        success: false,
        networkError: true,
        message: `${baseMsg}\n\nServer: ${activeUrl}\nTap "Reset Server IP" to use ${defaultUrl}.`,
      };
    }
  };

  const logout = async () => {
    try {
      await storage.deleteItem('access_token');
      await storage.deleteItem('refresh_token');
      await storage.deleteItem('user_data');
    } catch (e) {
      console.warn('Logout secure clean error', e);
    } finally {
      setToken(null);
      setUser(null);
    }
  };

  const updateSessionUser = async (updatedUser) => {
    if (!updatedUser) return;
    setUser(updatedUser);
    try {
      await storage.setItem('user_data', JSON.stringify(buildCompactUser(updatedUser)));
    } catch {}
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, updateSessionUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

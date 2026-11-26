/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api, { setSession, clearSession, getToken, getUser } from './api';

const AuthContext = createContext(null);

/** Decode a JWT payload (base64url) without verifying the signature. */
function decodeJwt(token) {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
  } catch {
    return null;
  }
}

/** Returns true if the JWT is expired (or malformed). */
function isTokenExpired(token) {
  const payload = decodeJwt(token);
  if (!payload || !payload.exp) return true; // treat unknown as expired
  return Date.now() >= payload.exp * 1000;
}

function getInitialToken() {
  const t = getToken();
  if (t && isTokenExpired(t)) {
    clearSession();
    return null;
  }
  return t;
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getInitialToken());
  const [user, setUser] = useState(() => (getInitialToken() ? getUser() : null));
  const [checking, setChecking] = useState(() => !!getInitialToken());

  // Confirm the stored token is still valid against the backend when the app opens.
  useEffect(() => {
    let cancelled = false;
    if (!token) return;

    api.get('/api/me')
      .then(({ data }) => {
        if (!cancelled) {
          setUser(data);
          setSession(token, data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearSession();
          setUser(null);
          setToken(null);
        }
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });

    return () => { cancelled = true; };
  }, [token]);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/api/auth/login', { email, password });
    setSession(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const registerClinic = useCallback(async (formData) => {
    const { data } = await api.post('/api/auth/register-clinic', formData);
    if (data.token && data.user) {
      setSession(data.token, data.user);
      setToken(data.token);
      setUser(data.user);
    }
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/api/auth/logout');
    } catch {
      // Best-effort logout - proceed with local cleanup regardless
    } finally {
      clearSession();
      setToken(null);
      setUser(null);
    }
  }, []);

  const isPlatformAdmin = user?.role === 'platform_admin';
  const isClinicUser = Boolean(user && ['clinic_owner', 'clinic_staff', 'receptionist'].includes(user.role));
  const clinicId = user?.clinic || null;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        checking,
        login,
        registerClinic,
        logout,
        isLoggedIn: !!token,
        isPlatformAdmin,
        isClinicUser,
        clinicId,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

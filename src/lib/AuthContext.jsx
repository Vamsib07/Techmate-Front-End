import React, { createContext, useState, useContext, useEffect } from 'react';
// Base44 SDK removed in favor of custom backend auth
import { getUserIdentifierFromStorage } from '@/utils';

const LOCAL_TOKEN_KEY = 'token';
const LOCAL_USER_EMAIL_KEY = 'user_email';
const LOCAL_USER_NUMBER_KEY = 'user_number';
const LOCAL_HELPER_EMAIL_KEY = 'helper_email';
const LOCAL_ROLE_KEY = 'role';

const getLocalRole = () => {
  if (typeof window === 'undefined') return null;
  try {
    const role = window.localStorage.getItem(LOCAL_ROLE_KEY);
    if (role) return role;
    if (window.localStorage.getItem(LOCAL_HELPER_EMAIL_KEY)) return 'helper';
    if (getUserIdentifierFromStorage()) return 'customer';
    return null;
  } catch {
    return null;
  }
};

const getLocalToken = () => {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(LOCAL_TOKEN_KEY);
  } catch {
    return null;
  }
};

const clearLocalSession = () => {
  if (typeof window === 'undefined') return;
  try {
    // Prefer a full clear to avoid leaving stale auth/session artifacts.
    window.localStorage.clear();
    window.sessionStorage.clear();
  } catch (err) {
    // Fallback: remove known keys if a full clear fails.
    try {
      window.localStorage.removeItem(LOCAL_TOKEN_KEY);
      window.localStorage.removeItem(LOCAL_USER_EMAIL_KEY);
      window.localStorage.removeItem(LOCAL_USER_NUMBER_KEY);
      window.localStorage.removeItem(LOCAL_HELPER_EMAIL_KEY);
      window.localStorage.removeItem(LOCAL_ROLE_KEY);
      window.sessionStorage.removeItem("customer_google_prefill");
    } catch (innerErr) {
      console.warn('Failed to clear local auth data', err, innerErr);
    }
  }
};

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isLoadingPublicSettings, setIsLoadingPublicSettings] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [appPublicSettings, setAppPublicSettings] = useState(null); // Contains only { id, public_settings }
  const [role, setRole] = useState(null);

  useEffect(() => {
    checkAppState();
  }, []);

  const checkAppState = async () => {
    setIsLoadingPublicSettings(true);
    setIsLoadingAuth(true);
    setAuthError(null);

    const hasSession =
      !!getLocalToken() ||
      (typeof window !== 'undefined' && (localStorage.getItem(LOCAL_HELPER_EMAIL_KEY) || getUserIdentifierFromStorage()));

    setIsAuthenticated(hasSession);
    setRole(getLocalRole());
    setIsLoadingAuth(false);
    setIsLoadingPublicSettings(false);
  };

  const logout = (shouldRedirect = true) => {
    setUser(null);
    setIsAuthenticated(false);
    setRole(null);
    clearLocalSession();

    // No external logout redirect; rely on local state and router
  };

  const navigateToLogin = () => {
    // With custom backend, simply navigate to login route
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      isAuthenticated, 
      isLoadingAuth,
      isLoadingPublicSettings,
      authError,
      appPublicSettings,
      role,
      logout,
      navigateToLogin,
      checkAppState
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  checkBackendHealth,
  completeStudentProfile,
  deleteCurrentUserAccount,
  getCurrentUser,
  googleAuth,
  loginStudent,
  registerStudent,
  verifyOtp,
} from '../services/authService';

const TOKEN_STORAGE_KEY = 'token';
const USER_STORAGE_KEY = 'user';

const AuthContext = createContext(null);

const clearStoredAuth = () => {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
};

const saveStoredAuth = (token, user) => {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
};

const isUserProfileComplete = (userObj) =>
  Boolean(userObj && userObj.department && userObj.whatsappNumber);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));

  const logout = useCallback(() => {
    clearStoredAuth();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);

    if (!storedToken) {
      const controller = new AbortController();
      checkBackendHealth(controller.signal).catch(() => {});
      return () => controller.abort();
    }

    let isMounted = true;

    const verifyExistingToken = async () => {
      try {
        const data = await getCurrentUser(storedToken);
        if (!isMounted) return;
        setToken(storedToken);
        setUser(data.user);
        saveStoredAuth(storedToken, data.user);
      } catch {
        if (!isMounted) return;
        clearStoredAuth();
        setToken(null);
        setUser(null);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    verifyExistingToken();

    return () => {
      isMounted = false;
    };
  }, []);

  const applyAuthenticatedSession = (nextToken, nextUser) => {
    saveStoredAuth(nextToken, nextUser);
    setToken(nextToken);
    setUser(nextUser);
  };

  const login = async (credentials) => {
    const data = await loginStudent(credentials);
    applyAuthenticatedSession(data.token, data.user);
    return data;
  };

  const register = async (studentData) => {
    const data = await registerStudent(studentData);
    if (data.token && data.user) {
      applyAuthenticatedSession(data.token, data.user);
    }
    return data;
  };

  const verifyEmailOtp = async ({ email, otp }) => {
    const data = await verifyOtp({ email, otp });
    if (data.token && data.user) {
      applyAuthenticatedSession(data.token, data.user);
    }
    return data;
  };

  const loginWithGoogle = async (credential) => {
    const data = await googleAuth(credential);
    if (data.token && data.user) {
      applyAuthenticatedSession(data.token, data.user);
    }
    return data;
  };

  const completeProfile = async (profileData) => {
    const data = await completeStudentProfile(profileData, token);
    if (data.user) {
      saveStoredAuth(token, data.user);
      setUser(data.user);
    }
    return data;
  };

  const deleteAccount = async () => {
    const data = await deleteCurrentUserAccount(token);
    logout();
    return data;
  };

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(user && token),
    profileComplete: isUserProfileComplete(user),
    login,
    register,
    verifyEmailOtp,
    loginWithGoogle,
    completeProfile,
    deleteAccount,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

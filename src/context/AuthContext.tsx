import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, Booking } from '../types/index.ts';
import { api } from '../services/api.ts';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loading: boolean;
  activeBooking: Booking | null;
  login: (email: string, password: string) => Promise<User>;
  adminLogin: (email: string, password: string) => Promise<User>;
  register: (data: any) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  switchRoleQuickly: (role: 'user' | 'admin') => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('smart_parking_token'));
  const [activeBooking, setActiveBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem('smart_parking_token');
    if (!storedToken) {
      setUser(null);
      setActiveBooking(null);
      setLoading(false);
      return;
    }

    try {
      const data = await api.getMe();
      setUser(data.user);
      setActiveBooking(data.activeBooking);
    } catch (err) {
      console.warn('Session expired or invalid:', err);
      localStorage.removeItem('smart_parking_token');
      setToken(null);
      setUser(null);
      setActiveBooking(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await api.login({ email, password });
    localStorage.setItem('smart_parking_token', res.token);
    setToken(res.token);
    setUser(res.user);
    await refreshUser();
    return res.user;
  };

  const adminLogin = async (email: string, password: string): Promise<User> => {
    const res = await api.adminLogin({ email, password });
    localStorage.setItem('smart_parking_token', res.token);
    setToken(res.token);
    setUser(res.user);
    await refreshUser();
    return res.user;
  };

  const register = async (data: any): Promise<User> => {
    const res = await api.register(data);
    localStorage.setItem('smart_parking_token', res.token);
    setToken(res.token);
    setUser(res.user);
    await refreshUser();
    return res.user;
  };

  const logout = () => {
    localStorage.removeItem('smart_parking_token');
    setToken(null);
    setUser(null);
    setActiveBooking(null);
  };

  const switchRoleQuickly = async (role: 'user' | 'admin') => {
    if (role === 'admin') {
      await adminLogin('admin@gmaill.com', 'admin#123');
    } else {
      await login('rajesh@example.com', 'user123');
    }
  };

  const isAuthenticated = !!user;
  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isAdmin,
        loading,
        activeBooking,
        login,
        adminLogin,
        register,
        logout,
        refreshUser,
        switchRoleQuickly,
      }}
    >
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

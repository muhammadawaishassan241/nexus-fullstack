import React, { createContext, useState, useContext, useEffect } from 'react';
import { User, UserRole, AuthContextType } from '../types';
import toast from 'react-hot-toast';

// Create Auth Context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Local storage keys
const USER_STORAGE_KEY = 'business_nexus_user';
const TOKEN_STORAGE_KEY = 'business_nexus_token';

// Base URL of your backend API, set in .env as VITE_API_URL=http://localhost:5000/api
const API_URL = import.meta.env.VITE_API_URL;

// Auth Provider Component
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check for stored user/token on initial load, so refreshing the page
  // doesn't log the user out.
  useEffect(() => {
    const storedUser = localStorage.getItem(USER_STORAGE_KEY);
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setIsLoading(false);
  }, []);

  // Real login function — calls the backend's /api/auth/login endpoint
  const login = async (email: string, password: string, role: UserRole): Promise<void> => {
    setIsLoading(true);

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Login failed');
      }

      // The role selector on the login page is a UI choice, not sent to the
      // backend — so we confirm the account's actual role matches what the
      // user selected, to avoid an entrepreneur landing on the investor dashboard.
      if (data.user.role !== role) {
        throw new Error(`This account is registered as a${data.user.role === 'investor' ? 'n' : ''} ${data.user.role}, not a${role === 'investor' ? 'n' : ''} ${role}`);
      }

      setUser(data.user);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
      localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
      toast.success('Successfully logged in!');
    } catch (error) {
      toast.error((error as Error).message);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Real register function — calls the backend's /api/auth/register endpoint
  const register = async (name: string, email: string, password: string, role: UserRole): Promise<void> => {
    setIsLoading(true);

    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Registration failed');
      }

      setUser(data.user);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
      localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
      toast.success('Account created successfully!');
    } catch (error) {
      toast.error((error as Error).message);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Forgot/reset password: real email-based reset needs a mail-sending
  // service (Nodemailer etc.), which is part of a later security milestone.
  // Stubbed for now so the UI doesn't crash — wire this up to a real
  // /api/auth/forgot-password endpoint when that milestone is built.
  const forgotPassword = async (email: string): Promise<void> => {
    console.log('forgotPassword called for', email, '— not yet connected to backend');
    toast.success('Password reset instructions sent to your email (placeholder — not yet implemented)');
  };

  const resetPassword = async (token: string, newPassword: string): Promise<void> => {
    console.log('resetPassword called with token', token, '— not yet connected to backend');
    toast.success('Password reset successfully (placeholder — not yet implemented)');
  };

  // Logout function — just clears local state, no backend call needed
  // since JWTs are stateless (nothing to invalidate server-side here).
  const logout = (): void => {
    setUser(null);
    localStorage.removeItem(USER_STORAGE_KEY);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    toast.success('Logged out successfully');
  };

  // Update user profile — calls the backend's protected /api/auth/me endpoint
  const updateProfile = async (userId: string, updates: Partial<User>): Promise<void> => {
    try {
      const token = localStorage.getItem(TOKEN_STORAGE_KEY);

      const res = await fetch(`${API_URL}/auth/me`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Profile update failed');
      }

      if (user?.id === userId) {
        setUser(data);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data));
      }

      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error((error as Error).message);
      throw error;
    }
  };

  const value = {
    user,
    login,
    register,
    logout,
    forgotPassword,
    resetPassword,
    updateProfile,
    isAuthenticated: !!user,
    isLoading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Custom hook for using auth context
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
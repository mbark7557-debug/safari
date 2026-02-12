
import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { authApi, refreshAccessToken, tokenStore, walletApi } from '../services/api';
import { StorageService } from '../services/storage';

const mapApiUserToUser = (apiUser: any): User => {
  // Convert backend role (PASSENGER, AGENCY_MANAGER, etc.) to frontend role (passenger, agency_manager, etc.)
  const roleMap: Record<string, UserRole> = {
    'PASSENGER': 'passenger',
    'AGENCY_MANAGER': 'agency_manager',
    'EMPLOYEE': 'employee',
    'ADMIN': 'admin',
  };

  const frontendRole = roleMap[apiUser.role] || apiUser.role?.toLowerCase() || 'passenger';

  return {
    user_id: apiUser.user_id || apiUser.id,
    username: apiUser.username,
    email: apiUser.email,
    role: frontendRole as UserRole,
    agency_id: apiUser.agency_id || apiUser.agencyId,
    agency: apiUser.agency ? {
      agency_id: apiUser.agency.id,
      name: apiUser.agency.name,
      contact_person: apiUser.agency.managerName,
      phone_number: apiUser.agency.phone,
      address: apiUser.agency.location
    } : undefined,
    full_name: apiUser.full_name || apiUser.fullName || apiUser.username,
    wallet_balance: apiUser.wallet_balance ?? apiUser.walletBalance ?? 0,
    phone: apiUser.phone,
    created_at: apiUser.created_at || apiUser.createdAt,
    profile_picture: apiUser.profile_picture || apiUser.profilePicture,
  };
};

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<User>;
  register: (userData: any) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  updateUser: (userData: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const token = localStorage.getItem('safark_access_token');
        if (token) {
          // Fetch profile directly
          const profile = await authApi.me();

          if (profile) {
            const mappedUser = mapApiUserToUser(profile);
            try {
              const walletSummary = await walletApi.summary();
              mappedUser.wallet_balance = walletSummary.walletBalance;
            } catch (e) { console.warn('Failed to fetch wallet balance', e); }
            setUser(mappedUser);
          }
        }
      } catch (error: any) {
        console.warn('Auth bootstrap failed:', error);
        setUser(null);
        localStorage.removeItem('safark_access_token');
        tokenStore.clear();
      } finally {
        setIsLoading(false);
      }
    };
    bootstrap();
  }, []);

  const login = async (username: string, password: string) => {
    setIsLoading(true);
    try {
      // Real API Login
      const response = await authApi.login({ username, password });
      // Token is set automatically by authApi.login via setAccessToken

      // Get full profile
      // Note: login response usually returns user object too, but we can fetch me() to be sure or use the one from login
      const userProfile = response.user;
      const mappedUser = mapApiUserToUser(userProfile);

      // Fetch fresh wallet balance
      try {
        const walletSummary = await walletApi.summary();
        mappedUser.wallet_balance = walletSummary.walletBalance;
      } catch (e) {
        console.warn('Failed to fetch wallet balance on login', e);
      }

      setUser(mappedUser);
      return mappedUser;

    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData: any) => {
    setIsLoading(true);
    try {
      await authApi.register({
        username: userData.username,
        password: userData.password,
        email: userData.email || `${userData.username}@safark.com`,
        fullName: userData.full_name ?? userData.fullName ?? userData.username,
        phone: userData.phone,
      });
      await login(userData.username, userData.password);
    } catch (error) {
      setIsLoading(false);
      throw error;
    }
    // Loading state handled by login
  }

  const logout = () => {
    authApi.logout().catch(() => { });
    setUser(null);
    tokenStore.clear();
  };

  const refreshUser = async () => {
    if (!user) return;
    try {
      const [profile, walletSummary] = await Promise.all([
        authApi.me(),
        walletApi.summary().catch(() => ({ walletBalance: 0 }))
      ]);

      if (profile) {
        const mappedUser = mapApiUserToUser(profile);
        // Override wallet balance with fresh data from wallet API
        mappedUser.wallet_balance = walletSummary.walletBalance;
        setUser(mappedUser);
      }
    } catch (error) {
      console.error('Failed to refresh user:', error);
    }
  };

  // Update user state directly (for profile picture, etc.)
  const updateUser = (userData: Partial<User>) => {
    if (user) {
      setUser({ ...user, ...userData });
    }
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, register, logout, refreshUser, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

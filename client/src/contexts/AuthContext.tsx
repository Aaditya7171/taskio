import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '@/types';
import api from '@/utils/api';
import { authApi } from '@/services/api';
import { authCookies } from '@/utils/cookies';
import { googleAuthService } from '@/services/googleAuth';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  authMethod: 'jwt' | 'google' | null;
  loginWithJWT: (email: string, password: string) => Promise<{ requires2FA?: boolean; userId?: string }>;
  register: (name: string, email: string, password: string) => Promise<void>;
  verify2FA: (userId: string, otp: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (email: string, otp: string, newPassword: string) => Promise<void>;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
  googleAuth: () => Promise<any>;
  setGoogleUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authMethod, setAuthMethod] = useState<'jwt' | 'google' | null>(null);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const jwtToken = authCookies.getAuthToken() || localStorage.getItem('jwt-auth-token');
        if (jwtToken) {
          try {
            const response = await api.get('/users/profile');
            if (response.data.success) {
              setUser(response.data.data);
              setAuthMethod('jwt');
              if (!authCookies.getAuthToken() && localStorage.getItem('jwt-auth-token')) {
                authCookies.setAuthToken(jwtToken);
                authCookies.setUserData(response.data.data);
                localStorage.removeItem('jwt-auth-token');
              }
              return;
            }
          } catch {
            authCookies.clearAuthCookies();
            localStorage.removeItem('jwt-auth-token');
          }
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  const loginWithJWT = async (email: string, password: string) => {
    try {
      const response = await authApi.login({ email, password });
      if (response.data.success) {
        const data = response.data.data;

        if (data && 'requires2FA' in data && data.requires2FA) {
          return { requires2FA: true, userId: data.userId };
        }

        if (data && 'user' in data && 'token' in data) {
          authCookies.setAuthToken(data.token);
          authCookies.setUserData(data.user);
          setUser(data.user);
          setAuthMethod('jwt');
          return {};
        }
      }
      throw new Error('Invalid response format');
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Login failed');
    }
  };

  const verify2FA = async (userId: string, otp: string) => {
    try {
      const response = await authApi.verify2FA({ userId, otp });
      if (response.data.success && response.data.data) {
        const { user: userData, token } = response.data.data;
        authCookies.setAuthToken(token);
        authCookies.setUserData(userData);
        setUser(userData);
        setAuthMethod('jwt');
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.error || '2FA verification failed');
    }
  };

  const forgotPassword = async (email: string) => {
    try {
      await authApi.forgotPassword({ email });
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to send password reset code');
    }
  };

  const resetPassword = async (email: string, otp: string, newPassword: string) => {
    try {
      await authApi.resetPassword({ email, otp, newPassword });
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to reset password');
    }
  };

  const register = async (name: string, email: string, password: string) => {
    try {
      const response = await authApi.register({ name, email, password });
      if (response.data.success && response.data.data) {
        const { user: userData, token } = response.data.data;
        authCookies.setAuthToken(token);
        authCookies.setUserData(userData);
        setUser(userData);
        setAuthMethod('jwt');
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Registration failed');
    }
  };

  const logout = async () => {
    try {
      if (authMethod === 'google') {
        await googleAuthService.signOut();
      }
    } catch (error) {
      console.error('Google sign-out error:', error);
    } finally {
      authCookies.clearAuthCookies();
      localStorage.removeItem('jwt-auth-token');
      localStorage.removeItem('stack-auth-token');
      setUser(null);
      setAuthMethod(null);
    }
  };

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      authCookies.setUserData(updatedUser);
    }
  };

  const googleAuth = async () => {
    const result = await googleAuthService.signInWithPopup();

    if (result.success && result.user && result.token) {
      setUser(result.user);
      setAuthMethod('google');
      return result;
    }

    throw new Error(result.error || 'Google authentication failed');
  };

  const setGoogleUser = (user: User) => {
    setUser(user);
    setAuthMethod('google');
  };

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    authMethod,
    loginWithJWT,
    register,
    verify2FA,
    forgotPassword,
    resetPassword,
    logout,
    updateUser,
    googleAuth,
    setGoogleUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

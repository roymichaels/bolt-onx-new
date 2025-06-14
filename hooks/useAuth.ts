import { useState, useEffect } from 'react';
import { AuthService } from '@/services/auth/AuthService';
import { AuthUser, ApiResponse } from '@/types';

export function useAuth() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      setIsLoading(true);
      await AuthService.initialize();
      
      const user = await AuthService.getCurrentUser();
      const authenticated = await AuthService.isAuthenticated();
      
      setCurrentUser(user);
      setIsAuthenticated(authenticated);
    } catch (error) {
      console.error('useAuth: Error initializing auth:', error);
      setCurrentUser(null);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (username: string, password: string): Promise<ApiResponse<AuthUser>> => {
    setIsLoading(true);
    try {
      const result = await AuthService.login(username, password);
      
      if (result.success && result.data) {
        setCurrentUser(result.data);
        setIsAuthenticated(true);
      }
      
      return result;
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (
    username: string,
    password: string,
    fullName: string
  ): Promise<ApiResponse<AuthUser>> => {
    setIsLoading(true);
    try {
      const result = await AuthService.signup(username, password, fullName);
      
      if (result.success && result.data) {
        setCurrentUser(result.data);
        setIsAuthenticated(true);
      }
      
      return result;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    setIsLoading(true);
    try {
      await AuthService.logout();
      setCurrentUser(null);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  };

  const updateRole = async (newRole: string): Promise<void> => {
    await AuthService.updateUserRole(newRole);
    if (currentUser) {
      setCurrentUser({ ...currentUser, role: newRole });
    }
  };

  return {
    currentUser,
    isLoading,
    isAuthenticated,
    login,
    signup,
    logout,
    updateRole,
    refresh: initializeAuth,
  };
}
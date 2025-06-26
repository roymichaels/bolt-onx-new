import { useState, useEffect } from 'react';
import { AuthService } from '@/services/auth';
import { AuthUser, ApiResponse } from '@/types';
import { useGlobalState } from './useGlobalState';


export function useAuth() {
  const { currentUser, setCurrentUser } = useGlobalState();
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      setIsLoading(true);
      const user = await AuthService.getCurrentUser();
      if (user) {
        setCurrentUser(user);
        setIsAuthenticated(true);
      } else {
        setCurrentUser(null);
        setIsAuthenticated(false);
      }
    } catch (error) {
      console.error('useAuth: Error initializing auth:', error);
      setCurrentUser(null);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (
    username: string,
    password: string,
  ): Promise<ApiResponse<AuthUser>> => {
    setIsLoading(true);
    try {
      const res = await AuthService.login(username, password);
      if (res.success && res.data) {
        setCurrentUser(res.data);
        setIsAuthenticated(true);
      }
      return res;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { success: false, error: message };
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (
    username: string,
    password: string,
    fullName: string,
  ): Promise<ApiResponse<AuthUser>> => {
    setIsLoading(true);
    try {
      const res = await AuthService.signup(username, password, fullName);
      if (res.success && res.data) {
        setCurrentUser(res.data);
        setIsAuthenticated(true);
      }
      return res;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { success: false, error: message };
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

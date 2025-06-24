import { useState, useEffect } from 'react';
import { AuthService } from '@/services/auth';
import { AuthUser, ApiResponse } from '@/types';
import { useGlobalState } from './useGlobalState';
import { gun } from '@/services/gun';

export function useAuth() {
  const { currentUser, setCurrentUser } = useGlobalState();
  const [isLoading, setIsLoading] = useState(true);
  const isAuthenticated = !!gun.user().is;

  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      setIsLoading(true);

      if (gun.user().is) {
        const userData: any = await new Promise((res) => gun.user().once(res));

        const authUser: AuthUser = {
          id: userData?.id || '',
          username: gun.user().is.alias,
          fullName: userData?.fullName || gun.user().is.alias,
          avatar: userData?.avatar,
          token: '',
          role: userData?.role,
        };
        setCurrentUser(authUser);
      } else {
        setCurrentUser(null);
      }
    } catch (error) {
      console.error('useAuth: Error initializing auth:', error);
      setCurrentUser(null);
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
      const ack: any = await new Promise((res) =>
        gun.user().auth(username, password, res),
      );

      if (ack.err) {
        return { success: false, error: ack.err };
      }

      const data: any = await new Promise((res) => gun.user().once(res));
      const authUser: AuthUser = {
        id: data?.id || '',
        username,
        fullName: data?.fullName || username,
        avatar: data?.avatar,
        token: '',
        role: data?.role,
      };
      setCurrentUser(authUser);
      return { success: true, data: authUser };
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
      const createAck: any = await new Promise((res) =>
        gun.user().create(username, password, res),
      );

      if (createAck.err) {
        return { success: false, error: createAck.err };
      }

      await gun.user().auth(username, password);
      gun.user().get('fullName').put(fullName);

      const data: any = await new Promise((res) => gun.user().once(res));
      const authUser: AuthUser = {
        id: data?.id || '',
        username,
        fullName,
        avatar: data?.avatar,
        token: '',
        role: data?.role,
      };
      setCurrentUser(authUser);
      return { success: true, data: authUser };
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
      gun.user().leave();
      setCurrentUser(null);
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

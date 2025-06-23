import { useEffect, useRef } from 'react';
import { useGlobalState } from './useGlobalState';
import { gun } from '@/services/gun';
import { AuthService } from '@/services/auth';
import { globalState } from '@/services/globalState';

export function useGlobalUserData() {
  const { currentUser, addUser } = useGlobalState();
  const roleListenerRef = useRef<any>(null);
  const usersListenerRef = useRef<any>(null);
  const lastRoleRef = useRef<string>('user');
  const isMounted = useRef(true);

  useEffect(() => {
    return () => {
      isMounted.current = false;
      if (roleListenerRef.current) {
        roleListenerRef.current.off();
        roleListenerRef.current = null;
      }
      if (usersListenerRef.current) {
        usersListenerRef.current.off();
        usersListenerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    loadUsers();
    loadUserRole();
  }, [currentUser]);

  const loadUsers = () => {
    if (!currentUser) return;

    usersListenerRef.current = gun
      .get('onx_users')
      .map()
      .on((userData, username) => {
        if (
          userData &&
          username !== currentUser.username &&
          isMounted.current
        ) {
          const userInfo = {
            username,
            fullName: userData.fullName || username,
            avatar: userData.avatar,
            lastSeen: userData.lastSeen || new Date().toISOString(),
            isOnline: userData.isOnline || false,
            joinedAt: userData.createdAt || new Date().toISOString(),
            role: userData.adminRole || 'user',
          };

          addUser(userInfo as any);
          console.log(
            'useGlobalUserData: allUsers after addUser',
            globalState.getAllUsers().length,
          );
        }
      });
  };

  const loadUserRole = () => {
    if (!currentUser) return;

    if (roleListenerRef.current) {
      roleListenerRef.current.off();
      roleListenerRef.current = null;
    }

    gun
      .user()
      .get('role')
      .once(async (roleData) => {
        if (roleData && isMounted.current) {
          const decrypted = await gun.SEA.decrypt(
            roleData,
            currentUser.username + 'onx_system_salt_2024',
          );
          const role = (decrypted as string) || roleData;

          if (role !== lastRoleRef.current) {
            lastRoleRef.current = role;
            AuthService.updateUserRole(role);
          }
        }
      });

    let updateTimeout: NodeJS.Timeout;
    roleListenerRef.current = gun.user().get('role');

    roleListenerRef.current.on((roleData: any) => {
      if (updateTimeout) {
        clearTimeout(updateTimeout);
      }

      updateTimeout = setTimeout(async () => {
        if (roleData && isMounted.current) {
          const decrypted = await gun.SEA.decrypt(
            roleData,
            currentUser.username + 'onx_system_salt_2024',
          );
          const role = (decrypted as string) || roleData;
          if (role !== lastRoleRef.current) {
            lastRoleRef.current = role;
            AuthService.updateUserRole(role);
          }
        }
      }, 500);
    });
  };
}

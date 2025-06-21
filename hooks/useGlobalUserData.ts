import { useEffect, useRef } from 'react';
import { useGlobalState } from './useGlobalState';
import { gun } from '@/services/gun';
import { seaService } from '@/services/sea';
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
      if (userData && username !== currentUser.username && isMounted.current) {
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
          globalState.getAllUsers().length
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

    gun.get('onx_admin_roles').get(currentUser.username).once(async (roleData) => {
      if (roleData && roleData.role && isMounted.current) {
        const decrypted = await seaService.decryptSensitiveUserData(
          roleData.role,
          currentUser.username
        );
        const role = decrypted || roleData.role;

        if (role !== lastRoleRef.current) {
          lastRoleRef.current = role;
          AuthService.updateUserRole(role);
        }
      }
    });

    let updateTimeout: NodeJS.Timeout;
    roleListenerRef.current = gun.get('onx_admin_roles').get(currentUser.username);

    roleListenerRef.current.on((roleData: any) => {
      if (updateTimeout) {
        clearTimeout(updateTimeout);
      }

      updateTimeout = setTimeout(async () => {
        if (roleData && roleData.role && isMounted.current) {
          const decrypted = await seaService.decryptSensitiveUserData(
            roleData.role,
            currentUser.username
          );
          const role = decrypted || roleData.role;
          if (role !== lastRoleRef.current) {
            lastRoleRef.current = role;
            AuthService.updateUserRole(role);
          }
        }
      }, 500);
    });
  };
}


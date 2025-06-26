import { useEffect, useRef } from 'react';
import { useGlobalState } from './useGlobalState';
import { orbitdbService } from '@/services/orbitdb';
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

  const loadUsers = async () => {
    if (!currentUser) return;

    const db = await orbitdbService.openDoc('users');
    const handler = () => {
      const entries = db.all();
      entries.forEach((userData: any) => {
        const username = userData._id;
        if (username !== currentUser.username && isMounted.current) {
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
        }
      });
    };
    db.events.on('replicated', handler);
    db.events.on('write', handler);
    handler();
    usersListenerRef.current = db.events;
  };

  const loadUserRole = async () => {
    if (!currentUser) return;

    if (roleListenerRef.current) {
      roleListenerRef.current.off();
      roleListenerRef.current = null;
    }

    const kv = await orbitdbService.openKeyValue('user_roles');
    const handler = () => {
      const role = kv.get(currentUser.username) || 'user';
      if (role !== lastRoleRef.current) {
        lastRoleRef.current = role;
        AuthService.updateUserRole(role);
      }
    };
    kv.events.on('replicated', handler);
    kv.events.on('write', handler);
    handler();
    roleListenerRef.current = kv.events;
  };
}

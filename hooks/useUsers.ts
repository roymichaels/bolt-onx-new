import { useState, useEffect } from 'react';
import { databaseService, DatabaseUser } from '@/services/database/DatabaseService';
import { useAuth } from './useAuth';

export function useUsers() {
  const { currentUser } = useAuth();
  const [allUsers, setAllUsers] = useState<DatabaseUser[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<DatabaseUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (currentUser) {
      loadUsers();
      setupRealtimeListeners();
    }
  }, [currentUser]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const users = await databaseService.getAllUsers();
      const filteredUsers = users.filter(user => user.username !== currentUser?.username);
      
      setAllUsers(filteredUsers);
      setOnlineUsers(filteredUsers.filter(user => user.isOnline));
    } catch (error) {
      console.error('useUsers: Error loading users:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeListeners = () => {
    if (!currentUser) return;

    const unsubscribe = databaseService.onAllUsers((userData, username) => {
      if (userData && username !== currentUser.username) {
        const userInfo = {
          ...userData,
          username,
        };

        setAllUsers(prev => {
          const filtered = prev.filter(u => u.username !== username);
          return [...filtered, userInfo];
        });

        if (userData.isOnline) {
          setOnlineUsers(prev => {
            const filtered = prev.filter(u => u.username !== username);
            return [...filtered, userInfo];
          });
        } else {
          setOnlineUsers(prev => prev.filter(u => u.username !== username));
        }
      }
    });

    return unsubscribe;
  };

  const searchUsers = (query: string): DatabaseUser[] => {
    if (!query.trim()) return onlineUsers;

    const lowercaseQuery = query.toLowerCase();
    return allUsers.filter(user =>
      user.fullName.toLowerCase().includes(lowercaseQuery) ||
      user.username.toLowerCase().includes(lowercaseQuery) ||
      (user.bio && user.bio.toLowerCase().includes(lowercaseQuery))
    );
  };

  const getUserByUsername = (username: string): DatabaseUser | undefined => {
    return allUsers.find(user => user.username === username);
  };

  return {
    allUsers,
    onlineUsers,
    loading,
    searchUsers,
    getUserByUsername,
    refresh: loadUsers,
  };
}
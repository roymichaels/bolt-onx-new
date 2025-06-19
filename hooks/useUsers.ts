import { DatabaseUser } from '@/services/database/DatabaseService';
import { useGlobalState } from './useGlobalState';

export function useUsers() {
  const { allUsers, onlineUsers, searchUsers } = useGlobalState();

  const getUserByUsername = (username: string): DatabaseUser | undefined => {
    return allUsers.find(user => user.username === username);
  };

  return {
    allUsers,
    onlineUsers,
    searchUsers,
    getUserByUsername,
  };
}
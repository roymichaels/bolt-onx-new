import { useEffect, useRef } from 'react';
import { databaseService } from '@/services/database/DatabaseService';

export function useRealtime() {
  const listenersRef = useRef<(() => void)[]>([]);

  const addListener = (unsubscribe: () => void) => {
    listenersRef.current.push(unsubscribe);
  };

  const removeAllListeners = () => {
    listenersRef.current.forEach(unsubscribe => unsubscribe());
    listenersRef.current = [];
  };

  useEffect(() => {
    return () => {
      removeAllListeners();
    };
  }, []);

  const subscribeToUser = (username: string, callback: (user: any) => void) => {
    const unsubscribe = databaseService.onUserUpdate(username, callback);
    addListener(unsubscribe);
    return unsubscribe;
  };

  const subscribeToChat = (chatId: string, callback: (message: any) => void) => {
    const unsubscribe = databaseService.onChatMessages(chatId, callback);
    addListener(unsubscribe);
    return unsubscribe;
  };

  const subscribeToAllUsers = (callback: (user: any, username: string) => void) => {
    const unsubscribe = databaseService.onAllUsers(callback);
    addListener(unsubscribe);
    return unsubscribe;
  };

  return {
    subscribeToUser,
    subscribeToChat,
    subscribeToAllUsers,
    removeAllListeners,
  };
}
import { useState, useEffect, useRef } from 'react';
import { globalState } from '@/services/globalState';
import { AuthUser } from '@/types';

interface OnlineUser {
  username: string;
  fullName: string;
  avatar?: string;
  lastSeen: string;
  isOnline: boolean;
  bio?: string;
  interests: string[];
  location?: string;
  joinedAt: string;
  role?: string;
}

interface ChatInfo {
  chatId: string;
  lastMessage?: {
    text: string;
    sender: string;
    timestamp: number;
  };
  unreadCount: number;
  updatedAt: string;
  archived?: boolean;
}

export function useGlobalState() {
  const isMountedRef = useRef(true);
  const [currentUser, setCurrentUserState] = useState<AuthUser | null>(globalState.getCurrentUser());
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>(globalState.getOnlineUsers());
  const [allUsers, setAllUsers] = useState<OnlineUser[]>(globalState.getAllUsers());
  const [totalUnreadCount, setTotalUnreadCount] = useState<number>(globalState.getTotalUnreadCount());
  const [chats, setChats] = useState<ChatInfo[]>(globalState.getAllChats());
  const [isOnline, setIsOnline] = useState<boolean>(globalState.getNetworkStatus());

  useEffect(() => {
    isMountedRef.current = true;
    
    const unsubscribe = globalState.subscribe(() => {
      if (isMountedRef.current) {
        setCurrentUserState(globalState.getCurrentUser());
        setOnlineUsers(globalState.getOnlineUsers());
        setAllUsers(globalState.getAllUsers());
        setTotalUnreadCount(globalState.getTotalUnreadCount());
        setChats(globalState.getAllChats());
        setIsOnline(globalState.getNetworkStatus());
      }
    });

    return () => {
      isMountedRef.current = false;
      unsubscribe();
    };
  }, []);

  // Wrap the setCurrentUser function to avoid state updates on unmounted components
  const setCurrentUser = (user: AuthUser | null) => {
    if (isMountedRef.current) {
      globalState.setCurrentUser(user);
    }
  };

  return {
    currentUser,
    onlineUsers,
    allUsers,
    totalUnreadCount,
    chats,
    isOnline,
    searchUsers: (query: string) => globalState.searchUsers(query),
    setCurrentUser,
    addUser: (user: OnlineUser) => globalState.addUser(user),
    updateChat: (chatId: string, chatInfo: Partial<ChatInfo>) => globalState.updateChat(chatId, chatInfo),
    getChat: (chatId: string) => globalState.getChat(chatId),
    getAllChats: () => globalState.getAllChats(),
    markChatAsRead: (chatId: string) => globalState.markChatAsRead(chatId),
    incrementUnreadCount: (chatId: string) => globalState.incrementUnreadCount(chatId),
    clear: () => globalState.clear(),
  };
}
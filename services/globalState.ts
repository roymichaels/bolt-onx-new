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
}

export interface ChatInfo {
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

class GlobalStateManager {
  private static instance: GlobalStateManager;
  private currentUser: AuthUser | null = null;
  private onlineUsers: OnlineUser[] = [];
  private allUsers: OnlineUser[] = [];
  private chats: Map<string, ChatInfo> = new Map();
  private isOnline = true;
  private listeners: Set<() => void> = new Set();

  static getInstance(): GlobalStateManager {
    if (!GlobalStateManager.instance) {
      GlobalStateManager.instance = new GlobalStateManager();
    }
    return GlobalStateManager.instance;
  }

  // User management
  setCurrentUser(user: AuthUser | null) {
    this.currentUser = user;
    this.notifyListeners();
  }

  getCurrentUser(): AuthUser | null {
    return this.currentUser;
  }

  // Online users management
  setOnlineUsers(users: OnlineUser[]) {
    this.onlineUsers = users;
    this.notifyListeners();
  }

  getOnlineUsers(): OnlineUser[] {
    return this.onlineUsers;
  }

  addOnlineUser(user: OnlineUser) {
    const existingIndex = this.onlineUsers.findIndex(u => u.username === user.username);
    if (existingIndex >= 0) {
      this.onlineUsers[existingIndex] = user;
    } else {
      this.onlineUsers.push(user);
    }
    this.notifyListeners();
  }

  removeOnlineUser(username: string) {
    this.onlineUsers = this.onlineUsers.filter(u => u.username !== username);
    this.notifyListeners();
  }

  // All users management
  setAllUsers(users: OnlineUser[]) {
    this.allUsers = users;
    this.notifyListeners();
  }

  getAllUsers(): OnlineUser[] {
    return this.allUsers;
  }

  setNetworkStatus(status: boolean) {
    this.isOnline = status;
    this.notifyListeners();
  }

  getNetworkStatus(): boolean {
    return this.isOnline;
  }

  addUser(user: OnlineUser) {
    const existingIndex = this.allUsers.findIndex(u => u.username === user.username);
    if (existingIndex >= 0) {
      this.allUsers[existingIndex] = user;
    } else {
      this.allUsers.push(user);
    }

    // Also update online users if user is online
    if (user.isOnline) {
      this.addOnlineUser(user);
    } else {
      this.removeOnlineUser(user.username);
    }

    this.notifyListeners();
  }

  // Chat management
  updateChat(chatId: string, chatInfo: Partial<ChatInfo>) {
    const existing = this.chats.get(chatId) || {
      chatId,
      unreadCount: 0,
      updatedAt: new Date().toISOString(),
      archived: false,
    };

    this.chats.set(chatId, { ...existing, ...chatInfo });
    this.notifyListeners();
  }

  getChat(chatId: string): ChatInfo | undefined {
    return this.chats.get(chatId);
  }

  getAllChats(): ChatInfo[] {
    return Array.from(this.chats.values()).sort((a, b) => 
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  getTotalUnreadCount(): number {
    return Array.from(this.chats.values()).reduce((total, chat) => total + chat.unreadCount, 0);
  }

  markChatAsRead(chatId: string) {
    const chat = this.chats.get(chatId);
    if (chat) {
      this.chats.set(chatId, { ...chat, unreadCount: 0 });
      this.notifyListeners();
    }
  }

  incrementUnreadCount(chatId: string) {
    const chat = this.chats.get(chatId) || {
      chatId,
      unreadCount: 0,
      updatedAt: new Date().toISOString(),
    };
    
    this.chats.set(chatId, { ...chat, unreadCount: chat.unreadCount + 1 });
    this.notifyListeners();
  }

  // Search functionality
  searchUsers(query: string): OnlineUser[] {
    if (!query || !query.trim()) {
      return this.onlineUsers;
    }

    const lowercaseQuery = query.toLowerCase();
    return this.allUsers.filter(user => {
      const name = (user.fullName || '').toLowerCase();
      const username = (user.username || '').toLowerCase();
      const bio = (user.bio || '').toLowerCase();

      return (
        name.includes(lowercaseQuery) ||
        username.includes(lowercaseQuery) ||
        bio.includes(lowercaseQuery)
      );
    });
  }

  // Listener management
  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener());
  }

  // Clear all data (for logout)
  clear() {
    this.currentUser = null;
    this.onlineUsers = [];
    this.allUsers = [];
    this.chats.clear();
    this.isOnline = true;
    this.notifyListeners();
  }
}

export const globalState = GlobalStateManager.getInstance();

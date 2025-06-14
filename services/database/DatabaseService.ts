import { dataSync } from '@/services/dataSync';
import { generateId } from '@/utils/helpers';

export interface DatabaseUser {
  id: string;
  username: string;
  fullName: string;
  email?: string;
  password?: string;
  avatar?: string;
  bio?: string;
  location?: string;
  interests?: string[];
  isOnline: boolean;
  lastSeen: string;
  createdAt: string;
  updatedAt?: string;
}

export interface DatabaseMessage {
  id: string;
  text: string;
  sender: string;
  senderName: string;
  timestamp: number;
  chatId: string;
  type: 'text' | 'image' | 'file';
  isDelivered?: boolean;
  isRead?: boolean;
}

export interface DatabaseRole {
  role: string;
  status: 'active' | 'suspended' | 'banned';
  grantedAt: string;
  grantedBy: string;
  updatedAt?: string;
  updatedBy?: string;
}

class DatabaseService {
  // User operations - now with guaranteed local storage
  async createUser(userData: Partial<DatabaseUser>): Promise<DatabaseUser> {
    const user: DatabaseUser = {
      id: generateId(),
      username: userData.username!,
      fullName: userData.fullName!,
      email: userData.email,
      password: userData.password,
      avatar: userData.avatar,
      bio: userData.bio,
      location: userData.location,
      interests: userData.interests || [],
      isOnline: true,
      lastSeen: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      ...userData,
    };

    // Use dataSync to ensure local storage
    return dataSync.createUser(user);
  }

  async getUser(username: string): Promise<DatabaseUser | null> {
    return dataSync.getUser(username);
  }

  async updateUser(username: string, updates: Partial<DatabaseUser>): Promise<void> {
    const updatedData = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    return dataSync.updateUser(username, updatedData);
  }

  async getAllUsers(): Promise<DatabaseUser[]> {
    return dataSync.getAllUsers();
  }

  // Message operations - now with guaranteed local storage
  async sendMessage(messageData: Partial<DatabaseMessage>): Promise<DatabaseMessage> {
    const message: DatabaseMessage = {
      id: generateId(),
      text: messageData.text!,
      sender: messageData.sender!,
      senderName: messageData.senderName!,
      timestamp: Date.now(),
      chatId: messageData.chatId!,
      type: messageData.type || 'text',
      isDelivered: true,
      isRead: false,
      ...messageData,
    };

    return dataSync.sendMessage(message);
  }

  async getChatMessages(chatId: string): Promise<DatabaseMessage[]> {
    return dataSync.getChatMessages(chatId);
  }

  // Role operations - with local storage
  async setUserRole(username: string, roleData: DatabaseRole): Promise<void> {
    return dataSync.saveUserSettings(`${username}_role`, roleData);
  }

  async getUserRole(username: string): Promise<DatabaseRole | null> {
    return dataSync.getUserSettings(`${username}_role`);
  }

  // Real-time listeners - with local fallback
  onUserUpdate(username: string, callback: (user: DatabaseUser | null) => void): () => void {
    return dataSync.onUserUpdate(username, callback);
  }

  onChatMessages(chatId: string, callback: (message: DatabaseMessage) => void): () => void {
    return dataSync.onChatMessages(chatId, callback);
  }

  onAllUsers(callback: (user: DatabaseUser, username: string) => void): () => void {
    return dataSync.onAllUsers(callback);
  }

  // Utility methods
  getChatId(user1: string, user2: string): string {
    return dataSync.getChatId(user1, user2);
  }

  async updateUserPresence(username: string, isOnline: boolean): Promise<void> {
    return dataSync.updateUserPresence(username, isOnline);
  }

  // Sync and storage info
  getIsOnline(): boolean {
    return dataSync.getIsOnline();
  }

  getPendingOperationsCount(): number {
    return dataSync.getPendingOperationsCount();
  }

  async getStorageInfo(): Promise<any> {
    return dataSync.getStorageInfo();
  }
}

export const databaseService = new DatabaseService();
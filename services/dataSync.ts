import { localDatabase } from './localDatabase';
import { offlineSync } from './offlineSync';
import { gun } from './gun';
import { generateId } from '@/utils/helpers';

// Enhanced data sync service that ensures all data is saved locally
export class DataSyncService {
  private static instance: DataSyncService;

  static getInstance(): DataSyncService {
    if (!DataSyncService.instance) {
      DataSyncService.instance = new DataSyncService();
    }
    return DataSyncService.instance;
  }

  async initialize(): Promise<void> {
    console.log('DataSync: Initializing data sync service...');
    
    // Initialize local database
    await localDatabase.initialize();
    
    // Initialize offline sync
    await offlineSync.initialize();
    
    console.log('DataSync: Data sync service initialized');
  }

  // User operations with guaranteed local storage
  async createUser(userData: any): Promise<any> {
    const user = {
      id: generateId(),
      ...userData,
      createdAt: new Date().toISOString(),
      isOnline: true,
      lastSeen: new Date().toISOString(),
    };

    // Save locally first
    await localDatabase.saveUser(user.username, user);
    
    // Queue for sync
    await offlineSync.queueOperation('user_create', user.username, user);
    
    console.log('DataSync: User created and saved locally:', user.username);
    return user;
  }

  async updateUser(username: string, updates: any): Promise<void> {
    // Get current user data
    const currentUser = await localDatabase.getUser(username);
    const updatedUser = {
      ...currentUser,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    // Save locally first
    await localDatabase.saveUser(username, updatedUser);
    
    // Queue for sync
    await offlineSync.queueOperation('user_update', username, updatedUser);
    
    console.log('DataSync: User updated and saved locally:', username);
  }

  async getUser(username: string): Promise<any> {
    return localDatabase.getUser(username);
  }

  async getAllUsers(): Promise<any[]> {
    return localDatabase.getAllUsers();
  }

  // Message operations with guaranteed local storage
  async sendMessage(messageData: any): Promise<any> {
    const message = {
      id: generateId(),
      ...messageData,
      timestamp: Date.now(),
      isDelivered: true,
      isRead: false,
    };

    // Save locally first
    await localDatabase.saveMessage(message.chatId, message.id, message);
    
    // Queue for sync
    await offlineSync.queueOperation('message_send', `${message.chatId}.${message.id}`, message);
    
    console.log('DataSync: Message sent and saved locally:', message.id);
    return message;
  }

  async getChatMessages(chatId: string): Promise<any[]> {
    return localDatabase.getChatMessages(chatId);
  }

  // Settings operations with guaranteed local storage
  async saveUserSettings(userId: string, settings: any): Promise<void> {
    // Save locally first
    await localDatabase.saveSettings(userId, settings);
    
    // Queue for sync
    await offlineSync.queueOperation('settings_update', userId, settings);
    
    console.log('DataSync: Settings saved locally for user:', userId);
  }

  async getUserSettings(userId: string): Promise<any> {
    return localDatabase.getSettings(userId);
  }

  // Real-time subscriptions with local fallback
  onUserUpdate(username: string, callback: (user: any) => void): () => void {
    return localDatabase.onDataChange(`onx_users.${username}`, callback);
  }

  onChatMessages(chatId: string, callback: (message: any) => void): () => void {
    return localDatabase.onDataChange(`onx_chat_messages.${chatId}`, (messages) => {
      if (Array.isArray(messages)) {
        messages.forEach(callback);
      }
    });
  }

  onAllUsers(callback: (user: any, username: string) => void): () => void {
    return localDatabase.onDataChange('onx_users_list', (users) => {
      if (Array.isArray(users)) {
        users.forEach(user => callback(user, user.username));
      }
    });
  }

  // Utility methods
  getChatId(user1: string, user2: string): string {
    return [user1, user2].sort().join('_');
  }

  async updateUserPresence(username: string, isOnline: boolean): Promise<void> {
    const updates = {
      isOnline,
      lastSeen: new Date().toISOString(),
    };

    await this.updateUser(username, updates);
  }

  // Sync status methods
  getIsOnline(): boolean {
    return offlineSync.getIsOnline();
  }

  getPendingOperationsCount(): number {
    return offlineSync.getPendingOperationsCount();
  }

  async forcSync(): Promise<void> {
    await offlineSync.syncPendingOperations();
  }

  async getStorageInfo(): Promise<any> {
    return localDatabase.getStorageInfo();
  }

  // Cleanup methods
  async clearAllData(): Promise<void> {
    await localDatabase.clearCache();
    await offlineSync.clearPendingOperations();
    console.log('DataSync: All local data cleared');
  }
}

export const dataSync = DataSyncService.getInstance();
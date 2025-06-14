import { gun } from './gun';
import { StorageService, STORAGE_KEYS } from './storage';
import { generateId } from '@/utils/helpers';

// Local database service that ensures all data is saved locally
export class LocalDatabaseService {
  private static instance: LocalDatabaseService;
  private localCache: Map<string, any> = new Map();
  private syncQueue: Array<{ key: string; data: any }> = [];

  static getInstance(): LocalDatabaseService {
    if (!LocalDatabaseService.instance) {
      LocalDatabaseService.instance = new LocalDatabaseService();
    }
    return LocalDatabaseService.instance;
  }

  // Initialize local storage and sync
  async initialize(): Promise<void> {
    try {
      console.log('LocalDB: Initializing local database...');
      
      // Load cached data from storage
      await this.loadFromStorage();
      
      // Set up real-time sync with Gun.js
      this.setupRealtimeSync();
      
      // Process any queued sync operations
      this.processSyncQueue();
      
      console.log('LocalDB: Local database initialized successfully');
    } catch (error) {
      console.error('LocalDB: Error initializing:', error);
    }
  }

  // Save data both locally and to Gun.js
  async saveData(path: string, data: any): Promise<void> {
    try {
      // Save to local cache immediately
      this.localCache.set(path, data);
      
      // Save to local storage
      await StorageService.set(`cache_${path}`, data);
      
      // Save to Gun.js (with retry logic)
      this.saveToGun(path, data);
      
      console.log('LocalDB: Data saved locally and queued for sync:', path);
    } catch (error) {
      console.error('LocalDB: Error saving data:', error);
      // Add to sync queue for retry
      this.syncQueue.push({ key: path, data });
    }
  }

  // Get data (prioritize local cache)
  async getData(path: string): Promise<any> {
    try {
      // Check local cache first
      if (this.localCache.has(path)) {
        return this.localCache.get(path);
      }
      
      // Check local storage
      const cachedData = await StorageService.get(`cache_${path}`);
      if (cachedData) {
        this.localCache.set(path, cachedData);
        return cachedData;
      }
      
      // Fallback to Gun.js
      return new Promise((resolve) => {
        gun.get(path).once((data) => {
          if (data) {
            this.localCache.set(path, data);
            StorageService.set(`cache_${path}`, data);
          }
          resolve(data);
        });
      });
    } catch (error) {
      console.error('LocalDB: Error getting data:', error);
      return null;
    }
  }

  // Listen for real-time updates
  onDataChange(path: string, callback: (data: any) => void): () => void {
    // Set up Gun.js listener
    const gunListener = gun.get(path).on((data) => {
      if (data) {
        // Update local cache
        this.localCache.set(path, data);
        StorageService.set(`cache_${path}`, data);
        callback(data);
      }
    });

    // Return cleanup function
    return () => {
      gunListener.off();
    };
  }

  // User operations with local storage
  async saveUser(username: string, userData: any): Promise<void> {
    const userPath = `onx_users.${username}`;
    await this.saveData(userPath, userData);
    
    // Also save to users list
    const allUsers = await this.getData('onx_users_list') || [];
    const updatedUsers = allUsers.filter((u: any) => u.username !== username);
    updatedUsers.push({ username, ...userData });
    await this.saveData('onx_users_list', updatedUsers);
  }

  async getUser(username: string): Promise<any> {
    return this.getData(`onx_users.${username}`);
  }

  async getAllUsers(): Promise<any[]> {
    return this.getData('onx_users_list') || [];
  }

  // Message operations with local storage
  async saveMessage(chatId: string, messageId: string, messageData: any): Promise<void> {
    const messagePath = `onx_chats.${chatId}.${messageId}`;
    await this.saveData(messagePath, messageData);
    
    // Update chat messages list
    const chatMessages = await this.getData(`onx_chat_messages.${chatId}`) || [];
    const updatedMessages = chatMessages.filter((m: any) => m.id !== messageId);
    updatedMessages.push({ id: messageId, ...messageData });
    updatedMessages.sort((a: any, b: any) => a.timestamp - b.timestamp);
    await this.saveData(`onx_chat_messages.${chatId}`, updatedMessages);
  }

  async getChatMessages(chatId: string): Promise<any[]> {
    return this.getData(`onx_chat_messages.${chatId}`) || [];
  }

  // Settings and preferences with local storage
  async saveSettings(userId: string, settings: any): Promise<void> {
    await this.saveData(`onx_settings.${userId}`, settings);
    await StorageService.set(`user_settings_${userId}`, settings);
  }

  async getSettings(userId: string): Promise<any> {
    const settings = await this.getData(`onx_settings.${userId}`);
    if (settings) return settings;
    
    // Fallback to storage service
    return StorageService.get(`user_settings_${userId}`);
  }

  // Private methods
  private async loadFromStorage(): Promise<void> {
    try {
      const keys = await StorageService.getAllKeys();
      const cacheKeys = keys.filter(key => key.startsWith('cache_'));
      
      for (const key of cacheKeys) {
        const data = await StorageService.get(key);
        if (data) {
          const path = key.replace('cache_', '');
          this.localCache.set(path, data);
        }
      }
      
      console.log('LocalDB: Loaded', cacheKeys.length, 'items from storage');
    } catch (error) {
      console.error('LocalDB: Error loading from storage:', error);
    }
  }

  private setupRealtimeSync(): void {
    // Sync users
    gun.get('onx_users').map().on((userData, username) => {
      if (userData && username) {
        const userPath = `onx_users.${username}`;
        this.localCache.set(userPath, userData);
        StorageService.set(`cache_${userPath}`, userData);
      }
    });

    // Sync messages
    gun.get('onx_chats').map().on((chatData, chatId) => {
      if (chatData && chatId) {
        gun.get('onx_chats').get(chatId).map().on((messageData, messageId) => {
          if (messageData && messageId) {
            const messagePath = `onx_chats.${chatId}.${messageId}`;
            this.localCache.set(messagePath, messageData);
            StorageService.set(`cache_${messagePath}`, messageData);
          }
        });
      }
    });
  }

  private saveToGun(path: string, data: any): void {
    try {
      const pathParts = path.split('.');
      let gunRef = gun;
      
      for (const part of pathParts) {
        gunRef = gunRef.get(part);
      }
      
      gunRef.put(data);
    } catch (error) {
      console.error('LocalDB: Error saving to Gun:', error);
      // Add to sync queue for retry
      this.syncQueue.push({ key: path, data });
    }
  }

  private processSyncQueue(): void {
    if (this.syncQueue.length === 0) return;
    
    console.log('LocalDB: Processing sync queue with', this.syncQueue.length, 'items');
    
    const queue = [...this.syncQueue];
    this.syncQueue = [];
    
    queue.forEach(({ key, data }) => {
      this.saveToGun(key, data);
    });
  }

  // Cleanup and maintenance
  async clearCache(): Promise<void> {
    this.localCache.clear();
    
    const keys = await StorageService.getAllKeys();
    const cacheKeys = keys.filter(key => key.startsWith('cache_'));
    
    for (const key of cacheKeys) {
      await StorageService.remove(key);
    }
    
    console.log('LocalDB: Cache cleared');
  }

  async getStorageInfo(): Promise<{ cacheSize: number; itemCount: number }> {
    const keys = await StorageService.getAllKeys();
    const cacheKeys = keys.filter(key => key.startsWith('cache_'));
    
    return {
      cacheSize: this.localCache.size,
      itemCount: cacheKeys.length,
    };
  }
}

export const localDatabase = LocalDatabaseService.getInstance();
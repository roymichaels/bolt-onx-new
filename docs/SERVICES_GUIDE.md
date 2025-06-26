# UNDERGROUND Services Guide

## Service Architecture Overview

UNDERGROUND services provide a clean abstraction layer between your components/hooks and external systems like databases, APIs, and storage.

## 🏗️ Service Structure

```
services/
├── auth/              # Authentication & session management
├── database/          # Data persistence & real-time sync
├── storage/           # Local storage operations
├── pinata/            # Image upload & IPFS storage
├── security/          # Encryption & validation
└── globalState/       # Global state management
```

## 🔧 Core Services

### AuthService
```typescript
// services/auth/AuthService.ts
import { AuthUser, ApiResponse } from '@/types';
import { StorageService, STORAGE_KEYS } from '@/services/storage';
import { databaseService } from '@/services/database/DatabaseService';
import { validateUsername, generateId } from '@/utils/helpers';
import { globalState } from '@/services/globalState';

class AuthService {
  private static currentUser: AuthUser | null = null;
  private static presenceInterval: NodeJS.Timeout | null = null;
  private static isInitialized = false;

  static async initialize(): Promise<void> {
    if (this.isInitialized) return;
    
    try {
      console.log('AuthService: Initializing...');
      
      const user = await StorageService.get<AuthUser>(STORAGE_KEYS.CURRENT_USER);
      const token = await StorageService.get<string>(STORAGE_KEYS.AUTH_TOKEN);
      
      if (user && token) {
        const userRole = await this.loadUserRole(user.username);
        const userWithRole = { ...user, role: userRole };
        
        this.currentUser = userWithRole;
        globalState.setCurrentUser(userWithRole);
        this.startPresenceTracking();
        
        console.log('AuthService: Session restored for:', user.username);
      }
    } catch (error) {
      console.error('AuthService: Error initializing:', error);
      this.currentUser = null;
      globalState.setCurrentUser(null);
    }
    
    this.isInitialized = true;
  }

  static async login(username: string, password: string): Promise<ApiResponse<AuthUser>> {
    try {
      console.log('AuthService: Attempting login for:', username);
      
      if (!validateUsername(username)) {
        return { success: false, error: 'Invalid username format' };
      }

      if (password.length < 6) {
        return { success: false, error: 'Password must be at least 6 characters' };
      }

      const userData = await databaseService.getUser(username);
      const authData = await new Promise(resolve =>
        gun.get('onx_auth').get(username).once(resolve)
      );

      if (
        userData &&
        authData &&
        authData.passwordHash === password
      ) {
        const userRole = await this.loadUserRole(username);

        const authUser: AuthUser = {
          id: userData.id,
          username: userData.username,
          fullName: userData.fullName,
          avatar: userData.avatar,
          token: `token_${generateId()}`,
          role: userRole,
        };

        await StorageService.set(STORAGE_KEYS.AUTH_TOKEN, authUser.token);
        await StorageService.set(STORAGE_KEYS.CURRENT_USER, authUser);
        
        this.currentUser = authUser;
        globalState.setCurrentUser(authUser);
        this.startPresenceTracking();
        
        console.log('AuthService: Login successful for:', username);
        return { success: true, data: authUser };
      } else {
        return { success: false, error: 'Invalid username or password' };
      }
    } catch (error) {
      console.error('AuthService: Login error:', error);
      return { success: false, error: 'Login failed. Please try again.' };
    }
  }

  static async logout(): Promise<void> {
    try {
      console.log('AuthService: Logging out user:', this.currentUser?.username);
      
      if (this.currentUser) {
        await databaseService.updateUserPresence(this.currentUser.username, false);
      }
      
      this.stopPresenceTracking();
      await StorageService.remove(STORAGE_KEYS.AUTH_TOKEN);
      await StorageService.remove(STORAGE_KEYS.CURRENT_USER);
      
      this.currentUser = null;
      globalState.clear();
      this.isInitialized = false;
      
      console.log('AuthService: Logout completed');
    } catch (error) {
      console.error('AuthService: Logout error:', error);
      // Force clear everything even if there's an error
      this.currentUser = null;
      globalState.clear();
      this.isInitialized = false;
      this.stopPresenceTracking();
    }
  }

  private static async loadUserRole(username: string): Promise<string> {
    const roleData = await databaseService.getUserRole(username);
    return roleData?.role || 'user';
  }

  private static startPresenceTracking() {
    if (!this.currentUser || this.presenceInterval) return;

    console.log('AuthService: Starting presence tracking for:', this.currentUser.username);
    
    databaseService.updateUserPresence(this.currentUser.username, true);

    this.presenceInterval = setInterval(() => {
      if (this.currentUser) {
        databaseService.updateUserPresence(this.currentUser.username, true);
      }
    }, 30000);
  }

  private static stopPresenceTracking() {
    if (this.presenceInterval) {
      clearInterval(this.presenceInterval);
      this.presenceInterval = null;
      console.log('AuthService: Stopped presence tracking');
    }
  }
}

export { AuthService };
```

### DatabaseService
```typescript
// services/database/DatabaseService.ts
import { gun } from '@/services/gun';
import { generateId } from '@/utils/helpers';

export interface DatabaseUser {
  id: string;
  username: string;
  fullName: string;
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

class DatabaseService {
  // User operations
  async createUser(userData: Partial<DatabaseUser>): Promise<DatabaseUser> {
    const user: DatabaseUser = {
      id: generateId(),
      username: userData.username!,
      fullName: userData.fullName!,
      avatar: userData.avatar,
      bio: userData.bio,
      location: userData.location,
      interests: userData.interests || [],
      isOnline: true,
      lastSeen: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      ...userData,
    };

    gun.get('onx_users').get(user.username).put(user);
    return user;
  }

  async getUser(username: string): Promise<DatabaseUser | null> {
    return new Promise((resolve) => {
      gun.get('onx_users').get(username).once((userData) => {
        resolve(userData || null);
      });
    });
  }

  async updateUser(username: string, updates: Partial<DatabaseUser>): Promise<void> {
    const updatedData = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    gun.get('onx_users').get(username).put(updatedData);
  }

  // Message operations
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

    gun.get('onx_chats').get(message.chatId).get(message.id).put(message);
    return message;
  }

  // Real-time listeners
  onUserUpdate(username: string, callback: (user: DatabaseUser | null) => void): () => void {
    const listener = gun.get('onx_users').get(username).on(callback);
    return () => listener.off();
  }

  onChatMessages(chatId: string, callback: (message: DatabaseMessage) => void): () => void {
    const listener = gun.get('onx_chats').get(chatId).map().on((messageData, messageId) => {
      if (messageData && messageData.text) {
        callback({ ...messageData, id: messageId });
      }
    });
    return () => listener.off();
  }

  // Utility methods
  getChatId(user1: string, user2: string): string {
    return [user1, user2].sort().join('_');
  }

  async updateUserPresence(username: string, isOnline: boolean): Promise<void> {
    gun.get('onx_users').get(username).get('isOnline').put(isOnline);
    gun.get('onx_users').get(username).get('lastSeen').put(new Date().toISOString());
  }
}

export const databaseService = new DatabaseService();
```

### StorageService
```typescript
// services/storage/StorageService.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

export class StorageService {
  static async set(key: string, value: any): Promise<void> {
    try {
      const jsonValue = JSON.stringify(value);
      await AsyncStorage.setItem(key, jsonValue);
    } catch (error) {
      console.error('StorageService: Error storing data:', error);
      throw error;
    }
  }

  static async get<T>(key: string): Promise<T | null> {
    try {
      const jsonValue = await AsyncStorage.getItem(key);
      return jsonValue != null ? JSON.parse(jsonValue) : null;
    } catch (error) {
      console.error('StorageService: Error retrieving data:', error);
      return null;
    }
  }

  static async remove(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('StorageService: Error removing data:', error);
      throw error;
    }
  }

  static async clear(): Promise<void> {
    try {
      await AsyncStorage.clear();
    } catch (error) {
      console.error('StorageService: Error clearing storage:', error);
      throw error;
    }
  }

  static async getAllKeys(): Promise<string[]> {
    try {
      return await AsyncStorage.getAllKeys();
    } catch (error) {
      console.error('StorageService: Error getting all keys:', error);
      return [];
    }
  }
}

// Storage keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  CURRENT_USER: 'current_user',
  POSTS_CACHE: 'posts_cache',
  MESSAGES_CACHE: 'messages_cache',
  SETTINGS: 'user_settings',
};
```

### PinataService
```typescript
// services/pinata/PinataService.ts
import axios from 'axios';

const PINATA_JWT = process.env.EXPO_PUBLIC_PINATA_JWT || "your_jwt_token";

export class PinataService {
  static async uploadImage(file: File): Promise<string | null> {
    try {
      await this.validateFile(file);

      const formData = new FormData();
      formData.append('file', file);

      // Add metadata
      const metadata = JSON.stringify({
        name: `image-${Date.now()}`,
        keyvalues: {
          uploadedAt: new Date().toISOString(),
          type: 'user-content'
        }
      });
      formData.append('pinataMetadata', metadata);

      const response = await axios.post(
        'https://api.pinata.cloud/pinning/pinFileToIPFS',
        formData,
        {
          maxBodyLength: Infinity,
          headers: {
            'Content-Type': 'multipart/form-data',
            Authorization: `Bearer ${PINATA_JWT}`,
          },
          timeout: 30000,
        }
      );

      if (response.data?.IpfsHash) {
        const imageUrl = `https://gateway.pinata.cloud/ipfs/${response.data.IpfsHash}`;
        console.log('PinataService: Upload successful:', imageUrl);
        return imageUrl;
      }

      throw new Error('No IPFS hash returned');
    } catch (error: any) {
      console.error('PinataService: Upload failed:', error);
      
      if (error.response?.status === 401) {
        throw new Error('Authentication failed. Please check API credentials.');
      } else if (error.response?.status === 413) {
        throw new Error('File too large. Maximum size is 10MB.');
      } else if (error.code === 'ECONNABORTED') {
        throw new Error('Upload timeout. Please try again.');
      } else {
        throw new Error(error.message || 'Upload failed. Please try again.');
      }
    }
  }

  static async validateFile(file: File): Promise<void> {
    if (!file) {
      throw new Error('No file provided');
    }

    // Check file size (max 10MB)
    const MAX_SIZE = 10 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      throw new Error('File size too large (max 10MB)');
    }

    // Check file type
    const allowedTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp',
    ];

    if (!allowedTypes.includes(file.type)) {
      throw new Error('Invalid file type. Allowed: JPG, PNG, GIF, WEBP');
    }

    // Validate image by loading it
    return new Promise((resolve, reject) => {
      const img = new Image();
      
      img.onload = function() {
        URL.revokeObjectURL(img.src);
        
        const MAX_DIMENSION = 4096;
        if (this.width > MAX_DIMENSION || this.height > MAX_DIMENSION) {
          reject(new Error(`Image dimensions too large (max ${MAX_DIMENSION}x${MAX_DIMENSION})`));
          return;
        }
        
        resolve();
      };

      img.onerror = function() {
        URL.revokeObjectURL(img.src);
        reject(new Error('Invalid image file'));
      };

      img.src = URL.createObjectURL(file);
    });
  }

  static compressImage(file: File, maxWidth: number = 1024, quality: number = 0.8): Promise<File> {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();

      img.onload = function() {
        let { width, height } = img;
        
        if (width > height) {
          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }
        } else {
          if (height > maxWidth) {
            width = (width * maxWidth) / height;
            height = maxWidth;
          }
        }

        canvas.width = width;
        canvas.height = height;
        ctx?.drawImage(img, 0, 0, width, height);
        
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name, {
                type: file.type,
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            } else {
              resolve(file);
            }
          },
          file.type,
          quality
        );
      };

      img.src = URL.createObjectURL(file);
    });
  }
}
```

## 🔒 Security Services

### OrbitEncryptionService
```typescript
// services/security/OrbitEncryptionService.ts
import { orbitdb } from '@/services/orbitdb';

class OrbitEncryptionService {
  private static instance: OrbitEncryptionService;
  private userPair: any = null;

  static getInstance(): OrbitEncryptionService {
    if (!OrbitEncryptionService.instance) {
      OrbitEncryptionService.instance = new OrbitEncryptionService();
    }
    return OrbitEncryptionService.instance;
  }

  async initializeUser(username: string, password: string): Promise<boolean> {
    try {
      const pair = await orbitdb.keystore.createIdentity();
      this.userPair = pair;
      
      const encryptedPair = await orbitdb.keystore.encrypt(pair, password);
      await orbitdb.userKeys.put(username, encryptedPair);
      
      console.log('OrbitEncryptionService: User key pair initialized for:', username);
      return true;
    } catch (error) {
      console.error('OrbitEncryptionService: Error initializing user:', error);
      return false;
    }
  }

  async authenticateUser(username: string, password: string): Promise<boolean> {
    try {
      const encryptedPair = await orbitdb.userKeys.get(username);

      if (!encryptedPair) {
        console.log('OrbitEncryptionService: No key pair found for user:', username);
        return false;
      }

      const pair = await orbitdb.keystore.decrypt(encryptedPair, password);
      
      if (!pair) {
        console.log('OrbitEncryptionService: Failed to decrypt key pair for user:', username);
        return false;
      }

      this.userPair = pair;
      console.log('OrbitEncryptionService: User authenticated and key pair loaded for:', username);
      return true;
    } catch (error) {
      console.error('OrbitEncryptionService: Error authenticating user:', error);
      return false;
    }
  }

  async encryptSensitiveData(data: any, username: string): Promise<string | null> {
    try {
      const systemSalt = 'onx_system_salt_2024';
      const combinedKey = username + systemSalt;
      return await orbitdb.keystore.encrypt(data, combinedKey);
    } catch (error) {
      console.error('OrbitEncryptionService: Error encrypting data:', error);
      return null;
    }
  }

  async decryptSensitiveData(encryptedData: string, username: string): Promise<any> {
    try {
      const systemSalt = 'onx_system_salt_2024';
      const combinedKey = username + systemSalt;
      return await orbitdb.keystore.decrypt(encryptedData, combinedKey);
    } catch (error) {
      console.error('OrbitEncryptionService: Error decrypting data:', error);
      return null;
    }
  }

  clearSession(): void {
    this.userPair = null;
    console.log('OrbitEncryptionService: User session cleared');
  }
}

export const orbitEncryptionService = OrbitEncryptionService.getInstance();
```

### ValidationService
```typescript
// services/security/ValidationService.ts
export class ValidationService {
  static validateUser(userData: any): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (!userData.username || userData.username.length < 3 || userData.username.length > 20) {
      errors.push('Username must be 3-20 characters');
    }
    
    if (!/^[a-zA-Z0-9_]+$/.test(userData.username)) {
      errors.push('Username can only contain letters, numbers, and underscores');
    }
    
    if (!userData.fullName || userData.fullName.length < 2) {
      errors.push('Full name must be at least 2 characters');
    }
    
    
    return { isValid: errors.length === 0, errors };
  }


  static sanitizeInput(input: string): string {
    return input
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/javascript:/gi, '')
      .trim();
  }

  static validatePassword(password: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (password.length < 6) {
      errors.push('Password must be at least 6 characters');
    }
    
    if (password.length > 128) {
      errors.push('Password must be less than 128 characters');
    }
    
    return { isValid: errors.length === 0, errors };
  }
}
```

## 🌐 Global State Service

### GlobalStateManager
```typescript
// services/globalState/GlobalStateManager.ts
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

interface ChatInfo {
  chatId: string;
  lastMessage?: {
    text: string;
    sender: string;
    timestamp: number;
  };
  unreadCount: number;
  updatedAt: string;
}

class GlobalStateManager {
  private static instance: GlobalStateManager;
  private currentUser: AuthUser | null = null;
  private onlineUsers: OnlineUser[] = [];
  private allUsers: OnlineUser[] = [];
  private chats: Map<string, ChatInfo> = new Map();
  private listeners: Set<() => void> = new Set();

  static getInstance(): GlobalStateManager {
    if (!GlobalStateManager.instance) {
      GlobalStateManager.instance = new GlobalStateManager();
    }
    return GlobalStateManager.instance;
  }

  setCurrentUser(user: AuthUser | null) {
    this.currentUser = user;
    this.notifyListeners();
  }

  getCurrentUser(): AuthUser | null {
    return this.currentUser;
  }

  addUser(user: OnlineUser) {
    const existingIndex = this.allUsers.findIndex(u => u.username === user.username);
    if (existingIndex >= 0) {
      this.allUsers[existingIndex] = user;
    } else {
      this.allUsers.push(user);
    }

    if (user.isOnline) {
      this.addOnlineUser(user);
    } else {
      this.removeOnlineUser(user.username);
    }

    this.notifyListeners();
  }

  private addOnlineUser(user: OnlineUser) {
    const existingIndex = this.onlineUsers.findIndex(u => u.username === user.username);
    if (existingIndex >= 0) {
      this.onlineUsers[existingIndex] = user;
    } else {
      this.onlineUsers.push(user);
    }
  }

  private removeOnlineUser(username: string) {
    this.onlineUsers = this.onlineUsers.filter(u => u.username !== username);
  }

  updateChat(chatId: string, chatInfo: Partial<ChatInfo>) {
    const existing = this.chats.get(chatId) || {
      chatId,
      unreadCount: 0,
      updatedAt: new Date().toISOString(),
    };

    this.chats.set(chatId, { ...existing, ...chatInfo });
    this.notifyListeners();
  }

  searchUsers(query: string): OnlineUser[] {
    if (!query.trim()) {
      return this.onlineUsers;
    }

    const lowercaseQuery = query.toLowerCase();
    return this.allUsers.filter(user =>
      user.fullName.toLowerCase().includes(lowercaseQuery) ||
      user.username.toLowerCase().includes(lowercaseQuery) ||
      (user.bio && user.bio.toLowerCase().includes(lowercaseQuery))
    );
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener());
  }

  clear() {
    this.currentUser = null;
    this.onlineUsers = [];
    this.allUsers = [];
    this.chats.clear();
    this.notifyListeners();
  }
}

export const globalState = GlobalStateManager.getInstance();
```

## 🧪 Service Testing

### Service Test Example
```typescript
// services/auth/AuthService.test.ts
import { AuthService } from './AuthService';
import { StorageService } from '@/services/storage';
import { databaseService } from '@/services/database/DatabaseService';

// Mock dependencies
jest.mock('@/services/storage');
jest.mock('@/services/database/DatabaseService');

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('login', () => {
    it('should login with valid credentials', async () => {
      const mockUser = {
        id: '1',
        username: 'testuser',
        fullName: 'Test User',
      };

      (databaseService.getUser as jest.Mock).mockResolvedValue(mockUser);
      (databaseService.getUserRole as jest.Mock).mockResolvedValue({ role: 'user' });

      const result = await AuthService.login('testuser', 'password123');

      expect(result.success).toBe(true);
      expect(result.data?.username).toBe('testuser');
      expect(StorageService.set).toHaveBeenCalledWith('auth_token', expect.any(String));
    });

    it('should reject invalid credentials', async () => {
      (databaseService.getUser as jest.Mock).mockResolvedValue(null);

      const result = await AuthService.login('testuser', 'wrongpassword');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid username or password');
    });

    it('should validate username format', async () => {
      const result = await AuthService.login('ab', 'password123');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid username format');
    });
  });

  describe('logout', () => {
    it('should clear user data and storage', async () => {
      await AuthService.logout();

      expect(StorageService.remove).toHaveBeenCalledWith('auth_token');
      expect(StorageService.remove).toHaveBeenCalledWith('current_user');
    });
  });
});
```

## 📚 Service Best Practices

### 1. Single Responsibility
Each service should have one clear purpose:
```typescript
// ✅ Good - focused on authentication
class AuthService {
  static async login() { /* ... */ }
  static async logout() { /* ... */ }
}

// ❌ Bad - doing too many things
class UserAuthDataService {
  static async login() { /* ... */ }
  static async getPosts() { /* ... */ }
  static async uploadImage() { /* ... */ }
}
```

### 2. Error Handling
Always handle errors gracefully:
```typescript
class ApiService {
  static async fetchData(): Promise<ApiResponse<Data[]>> {
    try {
      const response = await fetch('/api/data');
      const data = await response.json();
      return { success: true, data };
    } catch (error: any) {
      console.error('ApiService: Error fetching data:', error);
      return { success: false, error: error.message };
    }
  }
}
```

### 3. Consistent APIs
Use consistent patterns across services:
```typescript
// All services return ApiResponse for async operations
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

class UserService {
  static async getUser(id: string): Promise<ApiResponse<User>> { /* ... */ }
  static async updateUser(id: string, data: Partial<User>): Promise<ApiResponse<User>> { /* ... */ }
}
```

### 4. Dependency Injection
Make services testable by injecting dependencies:
```typescript
class NotificationService {
  constructor(
    private databaseService: DatabaseService,
    private pushService: PushService
  ) {}

  async sendNotification(userId: string, message: string) {
    // Use injected services
    await this.databaseService.saveNotification(userId, message);
    await this.pushService.send(userId, message);
  }
}
```

### 5. Configuration
Use configuration objects for service setup:
```typescript
interface DatabaseConfig {
  peers: string[];
  timeout: number;
  retries: number;
}

class DatabaseService {
  constructor(private config: DatabaseConfig) {}

  async connect() {
    // Use configuration
    this.orbit = await createOrbitDB({
      ipfs: await create({ repo: './ipfs' }),
      directory: this.config.repoPath,
    });
  }
}
```

### Event-Driven Push Notifications

`NotificationService` wires push notifications to common events. When
`FEATURES.NOTIFICATIONS.PUSH_NOTIFICATIONS` is enabled, it listens for events
and calls `sendPushNotification`:

- `postCreated` – notifies the author when a post is saved.
- `commentCreated` – confirms a user's comment was posted.
- `kycStatusUpdated` – alerts a user when their KYC status changes.
- `businessFollowed` – notifies a business owner when someone follows them.
- `businessProductCreated` – fired when `BusinessService.createBusinessProduct` stores a product so the business owner can be notified.

To subscribe from the client:

```typescript
import { PushNotificationService } from '@/services/notifications/PushNotificationService';
import { ENV } from '@/config/environment';

await PushNotificationService.subscribe(currentUser.username, ENV.WEB_PUSH_PUBLIC_KEY);
```

This service architecture ensures UNDERGROUND has clean, maintainable, and testable business logic! 🔧

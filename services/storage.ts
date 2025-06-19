import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { loggingService } from '@/services/logging/LoggingService';

// Storage keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  TOKEN_EXPIRES_AT: 'auth_token_expires',
  CURRENT_USER: 'current_user',
  LAST_TENANT: 'last_tenant',
  POSTS_CACHE: 'posts_cache',
  MESSAGES_CACHE: 'messages_cache',
  SETTINGS: 'user_settings',
};

const SECURE_KEYS = new Set<string>([
  STORAGE_KEYS.AUTH_TOKEN,
  STORAGE_KEYS.TOKEN_EXPIRES_AT,
]);

export class StorageService {
  static async set(key: string, value: any): Promise<void> {
    try {
      const jsonValue = JSON.stringify(value);
      if (SECURE_KEYS.has(key)) {
        await SecureStore.setItemAsync(key, jsonValue);
      } else {
        await AsyncStorage.setItem(key, jsonValue);
      }
    } catch (error) {
      loggingService.error('Error storing data:', error);
      throw error;
    }
  }

  static async get<T>(key: string): Promise<T | null> {
    try {
      const jsonValue = SECURE_KEYS.has(key)
        ? await SecureStore.getItemAsync(key)
        : await AsyncStorage.getItem(key);
      return jsonValue != null ? JSON.parse(jsonValue) : null;
    } catch (error) {
      loggingService.error('Error retrieving data:', error);
      return null;
    }
  }

  static async remove(key: string): Promise<void> {
    try {
      if (SECURE_KEYS.has(key)) {
        await SecureStore.deleteItemAsync(key);
      } else {
        await AsyncStorage.removeItem(key);
      }
    } catch (error) {
      loggingService.error('Error removing data:', error);
      throw error;
    }
  }

  static async clear(): Promise<void> {
    try {
      await AsyncStorage.clear();
      for (const key of SECURE_KEYS) {
        await SecureStore.deleteItemAsync(key);
      }
    } catch (error) {
      loggingService.error('Error clearing storage:', error);
      throw error;
    }
  }

  static async getAllKeys(): Promise<string[]> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      return Array.from(new Set([...keys, ...SECURE_KEYS]));
    } catch (error) {
      loggingService.error('Error getting all keys:', error);
      return [];
    }
  }
}

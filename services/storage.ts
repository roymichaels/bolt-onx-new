import AsyncStorage from '@react-native-async-storage/async-storage';
import { loggingService } from '@/services/logging/LoggingService';

export class StorageService {
  static async set(key: string, value: any): Promise<void> {
    try {
      const jsonValue = JSON.stringify(value);
      await AsyncStorage.setItem(key, jsonValue);
    } catch (error) {
      loggingService.error('Error storing data:', error);
      throw error;
    }
  }

  static async get<T>(key: string): Promise<T | null> {
    try {
      const jsonValue = await AsyncStorage.getItem(key);
      return jsonValue != null ? JSON.parse(jsonValue) : null;
    } catch (error) {
      loggingService.error('Error retrieving data:', error);
      return null;
    }
  }

  static async remove(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      loggingService.error('Error removing data:', error);
      throw error;
    }
  }

  static async clear(): Promise<void> {
    try {
      await AsyncStorage.clear();
    } catch (error) {
      loggingService.error('Error clearing storage:', error);
      throw error;
    }
  }

  static async getAllKeys(): Promise<string[]> {
    try {
      return await AsyncStorage.getAllKeys();
    } catch (error) {
      loggingService.error('Error getting all keys:', error);
      return [];
    }
  }
}

// Storage keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  CURRENT_USER: 'current_user',
  LAST_TENANT: 'last_tenant',
  POSTS_CACHE: 'posts_cache',
  MESSAGES_CACHE: 'messages_cache',
  SETTINGS: 'user_settings',
};
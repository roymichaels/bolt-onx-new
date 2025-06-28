import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { loggingService } from '@/services/logging/LoggingService';

const isWeb = Platform.OS === 'web';

// Storage keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  TOKEN_EXPIRES_AT: 'auth_token_expires',
  CURRENT_USER: 'current_user',
  LAST_TENANT: 'last_tenant',
  DEVICE_ID: 'device_id',
  POSTS_CACHE: 'posts_cache',
  MESSAGES_CACHE: 'messages_cache',
  SETTINGS: 'user_settings',
  THEME: 'theme_preference',
  STICKER_PACKS: 'sticker_packs',
};

const SECURE_KEYS = new Set<string>([
  STORAGE_KEYS.AUTH_TOKEN,
  STORAGE_KEYS.TOKEN_EXPIRES_AT,
]);

export class StorageService {
  static async set(key: string, value: any): Promise<void> {
    try {
      const jsonValue = JSON.stringify(value);
      if (SECURE_KEYS.has(key) && !isWeb) {
        try {
          await SecureStore.setItemAsync(key, jsonValue);
        } catch (error) {
          loggingService.warn(
            'SecureStore unavailable, falling back to AsyncStorage:',
            error,
          );
          await AsyncStorage.setItem(key, jsonValue);
        }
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
      let jsonValue: string | null = null;
      if (SECURE_KEYS.has(key) && !isWeb) {
        try {
          jsonValue = await SecureStore.getItemAsync(key);
        } catch (error) {
          loggingService.warn(
            'SecureStore unavailable, falling back to AsyncStorage:',
            error,
          );
          jsonValue = await AsyncStorage.getItem(key);
        }
      } else {
        jsonValue = await AsyncStorage.getItem(key);
      }
      return jsonValue != null ? JSON.parse(jsonValue) : null;
    } catch (error) {
      loggingService.error('Error retrieving data:', error);
      return null;
    }
  }

  static async remove(key: string): Promise<void> {
    try {
      if (SECURE_KEYS.has(key) && !isWeb) {
        try {
          await SecureStore.deleteItemAsync(key);
        } catch (error) {
          loggingService.warn(
            'SecureStore unavailable, falling back to AsyncStorage:',
            error,
          );
          await AsyncStorage.removeItem(key);
        }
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
      if (!isWeb) {
        for (const key of SECURE_KEYS) {
          try {
            await SecureStore.deleteItemAsync(key);
          } catch (error) {
            loggingService.warn(
              'SecureStore unavailable, falling back to AsyncStorage:',
              error,
            );
            await AsyncStorage.removeItem(key);
          }
        }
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

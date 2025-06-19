import { gun } from './gun';
import { loggingService } from '@/services/logging/LoggingService';
import CryptoJS from 'crypto-js';

// SEA (Security, Encryption, Authorization) service for Gun.js
// This provides end-to-end encryption for sensitive data

class SEAService {
  private static instance: SEAService;
  private userPair: any = null;
  private readonly fallbackKey = 'onx_fallback_key_2024';

  static getInstance(): SEAService {
    if (!SEAService.instance) {
      SEAService.instance = new SEAService();
    }
    return SEAService.instance;
  }

  // Check if SEA is available
  private isSEAAvailable(): boolean {
    return typeof gun !== 'undefined' && gun.SEA && typeof gun.SEA.encrypt === 'function';
  }

  // Initialize user's cryptographic key pair
  async initializeUser(username: string, password: string): Promise<boolean> {
    try {
      if (!this.isSEAAvailable()) {
        loggingService.warn('SEA: Gun.SEA not available, skipping encryption');
        return false;
      }

      // Create or retrieve user's key pair
      const pair = await gun.SEA.pair();
      this.userPair = pair;
      
      // Store encrypted pair using password
      const encryptedPair = await gun.SEA.encrypt(pair, password);
      gun.get('onx_user_keys').get(username).put(encryptedPair);
      
      loggingService.info('SEA: User key pair initialized for:', username);
      return true;
    } catch (error) {
      loggingService.error('SEA: Error initializing user:', error);
      return false;
    }
  }

  // Authenticate user and load their key pair
  async authenticateUser(username: string, password: string): Promise<boolean> {
    try {
      if (!this.isSEAAvailable()) {
        loggingService.warn('SEA: Gun.SEA not available, skipping authentication');
        return false;
      }

      // Retrieve encrypted key pair
      const encryptedPair = await new Promise((resolve) => {
        gun.get('onx_user_keys').get(username).once(resolve);
      });

      if (!encryptedPair) {
        loggingService.info('SEA: No key pair found for user:', username);
        return false;
      }

      // Decrypt key pair with password
      const pair = await gun.SEA.decrypt(encryptedPair, password);
      
      if (!pair) {
        loggingService.info('SEA: Failed to decrypt key pair for user:', username);
        return false;
      }

      this.userPair = pair;
      loggingService.info('SEA: User authenticated and key pair loaded for:', username);
      return true;
    } catch (error) {
      loggingService.error('SEA: Error authenticating user:', error);
      return false;
    }
  }

  // Encrypt sensitive data
  async encryptData(data: any, recipientPublicKey?: string): Promise<string | null> {
    try {
      if (!this.isSEAAvailable()) {
        loggingService.warn('SEA: Gun.SEA not available, using CryptoJS fallback');
        const text = typeof data === 'string' ? data : JSON.stringify(data);
        return CryptoJS.AES.encrypt(text, this.fallbackKey).toString();
      }

      if (!this.userPair) {
        loggingService.error('SEA: User not authenticated');
        return null;
      }

      // If recipient public key is provided, encrypt for them
      // Otherwise, encrypt with user's own key
      const encryptionKey = recipientPublicKey || this.userPair;
      const encrypted = await gun.SEA.encrypt(data, encryptionKey);
      
      return encrypted;
    } catch (error) {
      loggingService.error('SEA: Error encrypting data:', error);
      return null;
    }
  }

  // Decrypt sensitive data
  async decryptData(encryptedData: string, senderPublicKey?: string): Promise<any> {
    try {
      if (!this.isSEAAvailable()) {
        loggingService.warn('SEA: Gun.SEA not available, using CryptoJS fallback');
        try {
          const bytes = CryptoJS.AES.decrypt(encryptedData, this.fallbackKey);
          const text = bytes.toString(CryptoJS.enc.Utf8);
          return JSON.parse(text);
        } catch {
          const bytes = CryptoJS.AES.decrypt(encryptedData, this.fallbackKey);
          return bytes.toString(CryptoJS.enc.Utf8);
        }
      }

      if (!this.userPair) {
        loggingService.error('SEA: User not authenticated');
        return null;
      }

      // If sender public key is provided, use it for decryption
      // Otherwise, use user's own key
      const decryptionKey = senderPublicKey || this.userPair;
      const decrypted = await gun.SEA.decrypt(encryptedData, decryptionKey);
      
      return decrypted;
    } catch (error) {
      loggingService.error('SEA: Error decrypting data:', error);
      return null;
    }
  }

  // Encrypt sensitive user data (like admin roles, personal info)
  async encryptSensitiveUserData(data: any, username: string): Promise<string | null> {
    try {
      if (!this.isSEAAvailable()) {
        loggingService.warn('SEA: Gun.SEA not available, using CryptoJS fallback');
        const text = typeof data === 'string' ? data : JSON.stringify(data);
        const key = username + '::salt';
        return CryptoJS.AES.encrypt(text, key).toString();
      }

      // Use a combination of user's key and a system salt for extra security
      const systemSalt = 'onx_system_salt_2024';
      const combinedKey = username + systemSalt;
      
      return await gun.SEA.encrypt(data, combinedKey);
    } catch (error) {
      loggingService.error('SEA: Error encrypting sensitive user data:', error);
      return null;
    }
  }

  // Decrypt sensitive user data
  async decryptSensitiveUserData(encryptedData: string, username: string): Promise<any> {
    try {
      if (!this.isSEAAvailable()) {
        loggingService.warn('SEA: Gun.SEA not available, using CryptoJS fallback');
        const key = username + '::salt';
        try {
          const bytes = CryptoJS.AES.decrypt(encryptedData, key);
          const text = bytes.toString(CryptoJS.enc.Utf8);
          return JSON.parse(text);
        } catch {
          const bytes = CryptoJS.AES.decrypt(encryptedData, key);
          return bytes.toString(CryptoJS.enc.Utf8);
        }
      }

      // Handle case where Gun.SEA is not fully initialized yet
      if (!gun.SEA || typeof gun.SEA.decrypt !== 'function') {
        loggingService.warn('SEA: Gun.SEA.decrypt not available yet, returning data as-is');
        return encryptedData;
      }

      const systemSalt = 'onx_system_salt_2024';
      const combinedKey = username + systemSalt;
      
      return await gun.SEA.decrypt(encryptedData, combinedKey);
    } catch (error) {
      loggingService.error('SEA: Error decrypting sensitive user data:', error);
      return encryptedData; // Return original data if decryption fails
    }
  }

  // Store user's public key for others to find
  async storePublicKey(username: string): Promise<void> {
    try {
      if (!this.isSEAAvailable()) {
        loggingService.warn('SEA: Gun.SEA not available, skipping public key storage');
        return;
      }

      if (!this.userPair) {
        loggingService.error('SEA: User not authenticated');
        return;
      }

      gun.get('onx_public_keys').get(username).put(this.userPair.pub);
      loggingService.info('SEA: Public key stored for user:', username);
    } catch (error) {
      loggingService.error('SEA: Error storing public key:', error);
    }
  }

  // Retrieve a user's public key
  async getPublicKey(username: string): Promise<string | null> {
    try {
      return await new Promise(resolve => {
        gun.get('onx_public_keys').get(username).once(data => {
          resolve(data || null);
        });
      });
    } catch (error) {
      loggingService.error('SEA: Error retrieving public key:', error);
      return null;
    }
  }

  // Clear user session
  clearSession(): void {
    this.userPair = null;
    loggingService.info('SEA: User session cleared');
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return this.userPair !== null;
  }
}

export const seaService = SEAService.getInstance();

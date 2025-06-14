import { gun } from './gun';
import nacl from 'tweetnacl';
import util from 'tweetnacl-util';
import { Platform } from 'react-native';
import { StorageService } from './storage';

// SEA (Security, Encryption, Authorization) service for Gun.js
// This provides end-to-end encryption for sensitive data

class SEAService {
  private static instance: SEAService;
  private userPair: any = null;
  private naclKeyPair: nacl.BoxKeyPair | null = null;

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
      console.log('SEA: Initializing user cryptographic keys for:', username);
      
      if (!this.isSEAAvailable()) {
        console.warn('SEA: Gun.SEA not available, using TweetNaCl fallback');
        // Generate NaCl key pair as fallback
        this.naclKeyPair = nacl.box.keyPair();
        
        // Store encrypted key pair
        const secretKey = this.naclKeyPair.secretKey;
        const encryptedSecretKey = await this.encryptWithPassword(
          util.encodeBase64(secretKey),
          password
        );
        
        await StorageService.set(`encrypted_key_${username}`, encryptedSecretKey);
        
        // Store public key for others to find
        const publicKeyBase64 = util.encodeBase64(this.naclKeyPair.publicKey);
        gun.get('onx_public_keys').get(username).put(publicKeyBase64);
        
        console.log('SEA: NaCl key pair initialized for:', username);
        return true;
      }

      // Create or retrieve user's key pair using Gun.js SEA
      const pair = await gun.SEA.pair();
      this.userPair = pair;
      
      // Store encrypted pair using password
      const encryptedPair = await gun.SEA.encrypt(pair, password);
      gun.get('onx_user_keys').get(username).put(encryptedPair);
      
      console.log('SEA: User key pair initialized for:', username);
      return true;
    } catch (error) {
      console.error('SEA: Error initializing user:', error);
      return false;
    }
  }

  // Authenticate user and load their key pair
  async authenticateUser(username: string, password: string): Promise<boolean> {
    try {
      console.log('SEA: Authenticating user:', username);
      
      if (!this.isSEAAvailable()) {
        console.warn('SEA: Gun.SEA not available, using TweetNaCl fallback');
        
        // Retrieve encrypted key
        const encryptedKey = await StorageService.get<string>(`encrypted_key_${username}`);
        if (!encryptedKey) {
          console.log('SEA: No key found for user:', username);
          return false;
        }
        
        // Decrypt key with password
        const secretKeyBase64 = await this.decryptWithPassword(encryptedKey, password);
        if (!secretKeyBase64) {
          console.log('SEA: Failed to decrypt key for user:', username);
          return false;
        }
        
        // Get public key
        const publicKeyBase64 = await new Promise<string | null>(resolve => {
          gun.get('onx_public_keys').get(username).once((data) => {
            resolve(data || null);
          });
        });
        
        if (!publicKeyBase64) {
          console.log('SEA: No public key found for user:', username);
          return false;
        }
        
        // Reconstruct key pair
        const secretKey = util.decodeBase64(secretKeyBase64);
        const publicKey = util.decodeBase64(publicKeyBase64);
        this.naclKeyPair = {
          secretKey,
          publicKey
        };
        
        console.log('SEA: NaCl key pair loaded for:', username);
        return true;
      }

      // Retrieve encrypted key pair using Gun.js SEA
      const encryptedPair = await new Promise((resolve) => {
        gun.get('onx_user_keys').get(username).once(resolve);
      });

      if (!encryptedPair) {
        console.log('SEA: No key pair found for user:', username);
        return false;
      }

      // Decrypt key pair with password
      const pair = await gun.SEA.decrypt(encryptedPair, password);
      
      if (!pair) {
        console.log('SEA: Failed to decrypt key pair for user:', username);
        return false;
      }

      this.userPair = pair;
      console.log('SEA: User authenticated and key pair loaded for:', username);
      return true;
    } catch (error) {
      console.error('SEA: Error authenticating user:', error);
      return false;
    }
  }

  // Encrypt data using NaCl (fallback when Gun.SEA is not available)
  private async encryptWithPassword(data: string, password: string): Promise<string> {
    try {
      // Create a deterministic key from password
      const passwordHash = await this.hashPassword(password);
      const key = util.decodeBase64(passwordHash).slice(0, nacl.secretbox.keyLength);
      
      // Generate random nonce
      const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
      
      // Encrypt data
      const message = util.decodeUTF8(data);
      const encrypted = nacl.secretbox(message, nonce, key);
      
      // Combine nonce and encrypted data
      const result = new Uint8Array(nonce.length + encrypted.length);
      result.set(nonce);
      result.set(encrypted, nonce.length);
      
      return util.encodeBase64(result);
    } catch (error) {
      console.error('SEA: Error encrypting with password:', error);
      return '';
    }
  }

  // Decrypt data using NaCl (fallback when Gun.SEA is not available)
  private async decryptWithPassword(encryptedData: string, password: string): Promise<string> {
    try {
      // Create a deterministic key from password
      const passwordHash = await this.hashPassword(password);
      const key = util.decodeBase64(passwordHash).slice(0, nacl.secretbox.keyLength);
      
      // Decode encrypted data
      const data = util.decodeBase64(encryptedData);
      
      // Extract nonce and ciphertext
      const nonce = data.slice(0, nacl.secretbox.nonceLength);
      const ciphertext = data.slice(nacl.secretbox.nonceLength);
      
      // Decrypt data
      const decrypted = nacl.secretbox.open(ciphertext, nonce, key);
      
      if (!decrypted) {
        throw new Error('Decryption failed');
      }
      
      return util.encodeUTF8(decrypted);
    } catch (error) {
      console.error('SEA: Error decrypting with password:', error);
      return '';
    }
  }

  // Create a hash of the password for key derivation
  private async hashPassword(password: string): Promise<string> {
    if (this.isSEAAvailable() && gun.SEA.work) {
      return await gun.SEA.work(password, 'UNDERGROUND_SALT');
    }
    
    // Simple hash function for fallback (not secure for production)
    // In production, use a proper key derivation function
    const encoder = new TextEncoder();
    const data = encoder.encode(password + 'UNDERGROUND_SALT');
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    return util.encodeBase64(util.decodeUTF8(hashHex));
  }

  // Encrypt sensitive data
  async encryptData(data: any, recipientPublicKey?: string): Promise<string | null> {
    try {
      console.log('SEA: Encrypting data');
      
      if (!this.isSEAAvailable()) {
        console.warn('SEA: Gun.SEA not available, using TweetNaCl fallback');
        
        if (!this.naclKeyPair) {
          console.error('SEA: User not authenticated');
          return null;
        }
        
        // Convert data to string
        const dataString = typeof data === 'string' ? data : JSON.stringify(data);
        
        // Generate ephemeral key pair for this message
        const ephemeralKeyPair = nacl.box.keyPair();
        
        // Get recipient's public key
        const recipientKey = recipientPublicKey 
          ? util.decodeBase64(recipientPublicKey)
          : this.naclKeyPair.publicKey;
        
        // Generate random nonce
        const nonce = nacl.randomBytes(nacl.box.nonceLength);
        
        // Encrypt data
        const message = util.decodeUTF8(dataString);
        const encrypted = nacl.box(
          message,
          nonce,
          recipientKey,
          ephemeralKeyPair.secretKey
        );
        
        // Combine sender public key, nonce, and encrypted data
        const result = {
          senderPublicKey: util.encodeBase64(ephemeralKeyPair.publicKey),
          nonce: util.encodeBase64(nonce),
          ciphertext: util.encodeBase64(encrypted)
        };
        
        return JSON.stringify(result);
      }

      if (!this.userPair) {
        console.error('SEA: User not authenticated');
        return null;
      }

      // If recipient public key is provided, encrypt for them
      // Otherwise, encrypt with user's own key
      const encryptionKey = recipientPublicKey || this.userPair;
      const encrypted = await gun.SEA.encrypt(data, encryptionKey);
      
      return encrypted;
    } catch (error) {
      console.error('SEA: Error encrypting data:', error);
      return null;
    }
  }

  // Decrypt sensitive data
  async decryptData(encryptedData: string, senderPublicKey?: string): Promise<any> {
    try {
      console.log('SEA: Decrypting data');
      
      if (!this.isSEAAvailable()) {
        console.warn('SEA: Gun.SEA not available, using TweetNaCl fallback');
        
        if (!this.naclKeyPair) {
          console.error('SEA: User not authenticated');
          return null;
        }
        
        try {
          // Parse encrypted data
          const { senderPublicKey, nonce, ciphertext } = JSON.parse(encryptedData);
          
          // Decode components
          const senderKey = util.decodeBase64(senderPublicKey);
          const nonceBytes = util.decodeBase64(nonce);
          const encryptedBytes = util.decodeBase64(ciphertext);
          
          // Decrypt data
          const decrypted = nacl.box.open(
            encryptedBytes,
            nonceBytes,
            senderKey,
            this.naclKeyPair.secretKey
          );
          
          if (!decrypted) {
            throw new Error('Decryption failed');
          }
          
          const decryptedString = util.encodeUTF8(decrypted);
          
          // Try to parse as JSON if possible
          try {
            return JSON.parse(decryptedString);
          } catch {
            return decryptedString;
          }
        } catch (parseError) {
          console.error('SEA: Error parsing encrypted data:', parseError);
          return null;
        }
      }

      if (!this.userPair) {
        console.error('SEA: User not authenticated');
        return null;
      }

      // If sender public key is provided, use it for decryption
      // Otherwise, use user's own key
      const decryptionKey = senderPublicKey || this.userPair;
      const decrypted = await gun.SEA.decrypt(encryptedData, decryptionKey);
      
      return decrypted;
    } catch (error) {
      console.error('SEA: Error decrypting data:', error);
      return null;
    }
  }

  // Encrypt sensitive user data (like admin roles, personal info)
  async encryptSensitiveUserData(data: any, username: string): Promise<string | null> {
    try {
      console.log('SEA: Encrypting sensitive user data');
      
      if (!this.isSEAAvailable()) {
        console.warn('SEA: Gun.SEA not available, using TweetNaCl fallback');
        
        // Convert data to string
        const dataString = typeof data === 'string' ? data : JSON.stringify(data);
        
        // Use a combination of username and system salt
        const systemSalt = 'underground_system_salt_2024';
        const combinedKey = username + systemSalt;
        
        // Create a deterministic key from the combined key
        const keyHash = await this.hashPassword(combinedKey);
        const key = util.decodeBase64(keyHash).slice(0, nacl.secretbox.keyLength);
        
        // Generate random nonce
        const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
        
        // Encrypt data
        const message = util.decodeUTF8(dataString);
        const encrypted = nacl.secretbox(message, nonce, key);
        
        // Combine nonce and encrypted data
        const result = new Uint8Array(nonce.length + encrypted.length);
        result.set(nonce);
        result.set(encrypted, nonce.length);
        
        return util.encodeBase64(result);
      }

      // Use a combination of user's key and a system salt for extra security
      const systemSalt = 'underground_system_salt_2024';
      const combinedKey = username + systemSalt;
      
      return await gun.SEA.encrypt(data, combinedKey);
    } catch (error) {
      console.error('SEA: Error encrypting sensitive user data:', error);
      return null;
    }
  }

  // Decrypt sensitive user data
  async decryptSensitiveUserData(encryptedData: string, username: string): Promise<any> {
    try {
      console.log('SEA: Decrypting sensitive user data');
      
      if (!this.isSEAAvailable()) {
        console.warn('SEA: Gun.SEA not available, using TweetNaCl fallback');
        
        // Use a combination of username and system salt
        const systemSalt = 'underground_system_salt_2024';
        const combinedKey = username + systemSalt;
        
        // Create a deterministic key from the combined key
        const keyHash = await this.hashPassword(combinedKey);
        const key = util.decodeBase64(keyHash).slice(0, nacl.secretbox.keyLength);
        
        // Decode encrypted data
        const data = util.decodeBase64(encryptedData);
        
        // Extract nonce and ciphertext
        const nonce = data.slice(0, nacl.secretbox.nonceLength);
        const ciphertext = data.slice(nacl.secretbox.nonceLength);
        
        // Decrypt data
        const decrypted = nacl.secretbox.open(ciphertext, nonce, key);
        
        if (!decrypted) {
          throw new Error('Decryption failed');
        }
        
        const decryptedString = util.encodeUTF8(decrypted);
        
        // Try to parse as JSON if possible
        try {
          return JSON.parse(decryptedString);
        } catch {
          return decryptedString;
        }
      }

      // Use the same combined key for decryption
      const systemSalt = 'underground_system_salt_2024';
      const combinedKey = username + systemSalt;
      
      return await gun.SEA.decrypt(encryptedData, combinedKey);
    } catch (error) {
      console.error('SEA: Error decrypting sensitive user data:', error);
      return encryptedData; // Return original data if decryption fails
    }
  }

  // Store user's public key for others to find
  async storePublicKey(username: string): Promise<void> {
    try {
      console.log('SEA: Storing public key for user:', username);
      
      if (!this.isSEAAvailable()) {
        if (!this.naclKeyPair) {
          console.error('SEA: User not authenticated');
          return;
        }
        
        const publicKeyBase64 = util.encodeBase64(this.naclKeyPair.publicKey);
        gun.get('onx_public_keys').get(username).put(publicKeyBase64);
        return;
      }

      if (!this.userPair) {
        console.error('SEA: User not authenticated');
        return;
      }

      gun.get('onx_public_keys').get(username).put(this.userPair.pub);
    } catch (error) {
      console.error('SEA: Error storing public key:', error);
    }
  }

  // Get a user's public key
  async getPublicKey(username: string): Promise<string | null> {
    try {
      console.log('SEA: Getting public key for user:', username);
      
      return new Promise((resolve) => {
        gun.get('onx_public_keys').get(username).once((publicKey) => {
          resolve(publicKey || null);
        });
      });
    } catch (error) {
      console.error('SEA: Error getting public key:', error);
      return null;
    }
  }

  // Sign data with user's key
  async signData(data: any): Promise<string | null> {
    try {
      console.log('SEA: Signing data');
      
      if (!this.isSEAAvailable()) {
        console.warn('SEA: Gun.SEA not available, using TweetNaCl fallback');
        
        if (!this.naclKeyPair) {
          console.error('SEA: User not authenticated');
          return null;
        }
        
        // Convert data to string
        const dataString = typeof data === 'string' ? data : JSON.stringify(data);
        
        // Create signature
        const message = util.decodeUTF8(dataString);
        const signature = nacl.sign.detached(message, this.naclKeyPair.secretKey);
        
        return util.encodeBase64(signature);
      }

      if (!this.userPair) {
        console.error('SEA: User not authenticated');
        return null;
      }

      return await gun.SEA.sign(data, this.userPair);
    } catch (error) {
      console.error('SEA: Error signing data:', error);
      return null;
    }
  }

  // Verify signed data
  async verifyData(signedData: string, publicKey: string): Promise<any> {
    try {
      console.log('SEA: Verifying signed data');
      
      if (!this.isSEAAvailable()) {
        console.warn('SEA: Gun.SEA not available, verification not implemented');
        return null;
      }

      return await gun.SEA.verify(signedData, publicKey);
    } catch (error) {
      console.error('SEA: Error verifying data:', error);
      return null;
    }
  }

  // Generate a random key for symmetric encryption
  async generateSymmetricKey(): Promise<string> {
    try {
      console.log('SEA: Generating symmetric key');
      
      if (!this.isSEAAvailable()) {
        console.warn('SEA: Gun.SEA not available, using TweetNaCl fallback');
        
        const randomKey = nacl.randomBytes(nacl.secretbox.keyLength);
        return util.encodeBase64(randomKey);
      }

      const pair = await gun.SEA.pair();
      return pair.epriv || '';
    } catch (error) {
      console.error('SEA: Error generating symmetric key:', error);
      return '';
    }
  }

  // Clear user session
  clearSession(): void {
    this.userPair = null;
    this.naclKeyPair = null;
    console.log('SEA: User session cleared');
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return this.userPair !== null || this.naclKeyPair !== null;
  }
}

export const seaService = SEAService.getInstance();
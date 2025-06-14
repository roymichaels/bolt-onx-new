import nacl from 'tweetnacl';
import util from 'tweetnacl-util';
import { Platform } from 'react-native';
import { StorageService } from './storage';
import { seaService } from './sea';

// Axe is a lightweight authentication and encryption service
// It provides an alternative to Gun.js SEA when needed

class AxeService {
  private static instance: AxeService;
  private keyPair: nacl.BoxKeyPair | null = null;
  private sessionKey: string | null = null;

  static getInstance(): AxeService {
    if (!AxeService.instance) {
      AxeService.instance = new AxeService();
    }
    return AxeService.instance;
  }

  // Generate a new key pair
  async generateKeyPair(): Promise<nacl.BoxKeyPair> {
    console.log('Axe: Generating new key pair');
    return nacl.box.keyPair();
  }

  // Initialize user with a new key pair
  async initializeUser(username: string, password: string): Promise<boolean> {
    try {
      console.log('Axe: Initializing user:', username);
      
      // Generate a new key pair
      this.keyPair = await this.generateKeyPair();
      
      // Derive a key from the password
      const passwordKey = await this.deriveKeyFromPassword(password);
      
      // Encrypt the secret key with the password-derived key
      const encryptedSecretKey = await this.encryptWithKey(
        util.encodeBase64(this.keyPair.secretKey),
        passwordKey
      );
      
      // Store the encrypted secret key
      await StorageService.set(`axe_secret_key_${username}`, encryptedSecretKey);
      
      // Store the public key
      const publicKeyBase64 = util.encodeBase64(this.keyPair.publicKey);
      await StorageService.set(`axe_public_key_${username}`, publicKeyBase64);
      
      // Generate a session key
      this.sessionKey = util.encodeBase64(nacl.randomBytes(32));
      await StorageService.set(`axe_session_${username}`, this.sessionKey);
      
      console.log('Axe: User initialized successfully');
      return true;
    } catch (error) {
      console.error('Axe: Error initializing user:', error);
      return false;
    }
  }

  // Authenticate user with password
  async authenticateUser(username: string, password: string): Promise<boolean> {
    try {
      console.log('Axe: Authenticating user:', username);
      
      // Get the encrypted secret key
      const encryptedSecretKey = await StorageService.get<string>(`axe_secret_key_${username}`);
      if (!encryptedSecretKey) {
        console.log('Axe: No secret key found for user:', username);
        return false;
      }
      
      // Get the public key
      const publicKeyBase64 = await StorageService.get<string>(`axe_public_key_${username}`);
      if (!publicKeyBase64) {
        console.log('Axe: No public key found for user:', username);
        return false;
      }
      
      // Derive the key from the password
      const passwordKey = await this.deriveKeyFromPassword(password);
      
      // Decrypt the secret key
      const secretKeyBase64 = await this.decryptWithKey(encryptedSecretKey, passwordKey);
      if (!secretKeyBase64) {
        console.log('Axe: Failed to decrypt secret key');
        return false;
      }
      
      // Reconstruct the key pair
      const secretKey = util.decodeBase64(secretKeyBase64);
      const publicKey = util.decodeBase64(publicKeyBase64);
      this.keyPair = {
        secretKey,
        publicKey
      };
      
      // Generate a new session key
      this.sessionKey = util.encodeBase64(nacl.randomBytes(32));
      await StorageService.set(`axe_session_${username}`, this.sessionKey);
      
      console.log('Axe: User authenticated successfully');
      return true;
    } catch (error) {
      console.error('Axe: Error authenticating user:', error);
      return false;
    }
  }

  // Verify session
  async verifySession(username: string): Promise<boolean> {
    try {
      if (!this.sessionKey) {
        return false;
      }
      
      const storedSessionKey = await StorageService.get<string>(`axe_session_${username}`);
      return this.sessionKey === storedSessionKey;
    } catch (error) {
      console.error('Axe: Error verifying session:', error);
      return false;
    }
  }

  // Encrypt data for a recipient
  async encryptForRecipient(data: any, recipientPublicKeyBase64: string): Promise<string | null> {
    try {
      console.log('Axe: Encrypting data for recipient');
      
      if (!this.keyPair) {
        console.error('Axe: User not authenticated');
        return null;
      }
      
      // Convert data to string
      const dataString = typeof data === 'string' ? data : JSON.stringify(data);
      
      // Decode recipient's public key
      const recipientPublicKey = util.decodeBase64(recipientPublicKeyBase64);
      
      // Generate random nonce
      const nonce = nacl.randomBytes(nacl.box.nonceLength);
      
      // Encrypt data
      const message = util.decodeUTF8(dataString);
      const encrypted = nacl.box(
        message,
        nonce,
        recipientPublicKey,
        this.keyPair.secretKey
      );
      
      // Combine nonce and encrypted data
      const result = {
        nonce: util.encodeBase64(nonce),
        ciphertext: util.encodeBase64(encrypted)
      };
      
      return JSON.stringify(result);
    } catch (error) {
      console.error('Axe: Error encrypting for recipient:', error);
      return null;
    }
  }

  // Decrypt data from a sender
  async decryptFromSender(encryptedData: string, senderPublicKeyBase64: string): Promise<any> {
    try {
      console.log('Axe: Decrypting data from sender');
      
      if (!this.keyPair) {
        console.error('Axe: User not authenticated');
        return null;
      }
      
      // Parse encrypted data
      const { nonce, ciphertext } = JSON.parse(encryptedData);
      
      // Decode components
      const nonceBytes = util.decodeBase64(nonce);
      const ciphertextBytes = util.decodeBase64(ciphertext);
      const senderPublicKey = util.decodeBase64(senderPublicKeyBase64);
      
      // Decrypt data
      const decrypted = nacl.box.open(
        ciphertextBytes,
        nonceBytes,
        senderPublicKey,
        this.keyPair.secretKey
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
    } catch (error) {
      console.error('Axe: Error decrypting from sender:', error);
      return null;
    }
  }

  // Encrypt data with a symmetric key
  async encryptWithKey(data: any, keyBase64: string): Promise<string | null> {
    try {
      console.log('Axe: Encrypting data with key');
      
      // Convert data to string
      const dataString = typeof data === 'string' ? data : JSON.stringify(data);
      
      // Decode key
      const key = util.decodeBase64(keyBase64);
      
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
    } catch (error) {
      console.error('Axe: Error encrypting with key:', error);
      return null;
    }
  }

  // Decrypt data with a symmetric key
  async decryptWithKey(encryptedData: string, keyBase64: string): Promise<string | null> {
    try {
      console.log('Axe: Decrypting data with key');
      
      // Decode key and encrypted data
      const key = util.decodeBase64(keyBase64);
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
      console.error('Axe: Error decrypting with key:', error);
      return null;
    }
  }

  // Derive a key from a password
  async deriveKeyFromPassword(password: string): Promise<string> {
    try {
      // In a real implementation, use a proper key derivation function like Argon2
      // For this example, we'll use a simple hash
      const encoder = new TextEncoder();
      const data = encoder.encode(password + 'UNDERGROUND_AXE_SALT');
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      
      return util.encodeBase64(new Uint8Array(hashBuffer));
    } catch (error) {
      console.error('Axe: Error deriving key from password:', error);
      
      // Fallback for platforms without crypto.subtle
      const hash = this.simpleHash(password + 'UNDERGROUND_AXE_SALT');
      return util.encodeBase64(util.decodeUTF8(hash));
    }
  }

  // Simple hash function for fallback
  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    
    // Convert to hex string and pad to 64 characters
    const hashHex = (hash >>> 0).toString(16).padStart(64, '0');
    return hashHex;
  }

  // Sign data
  async signData(data: any): Promise<string | null> {
    try {
      console.log('Axe: Signing data');
      
      if (!this.keyPair) {
        console.error('Axe: User not authenticated');
        return null;
      }
      
      // Convert data to string
      const dataString = typeof data === 'string' ? data : JSON.stringify(data);
      
      // Create signature using NaCl
      const message = util.decodeUTF8(dataString);
      const signature = nacl.sign.detached(message, this.keyPair.secretKey);
      
      return util.encodeBase64(signature);
    } catch (error) {
      console.error('Axe: Error signing data:', error);
      return null;
    }
  }

  // Verify signed data
  async verifyData(data: any, signature: string, publicKeyBase64: string): Promise<boolean> {
    try {
      console.log('Axe: Verifying signed data');
      
      // Convert data to string
      const dataString = typeof data === 'string' ? data : JSON.stringify(data);
      
      // Decode signature and public key
      const signatureBytes = util.decodeBase64(signature);
      const publicKey = util.decodeBase64(publicKeyBase64);
      
      // Verify signature
      const message = util.decodeUTF8(dataString);
      return nacl.sign.detached.verify(message, signatureBytes, publicKey);
    } catch (error) {
      console.error('Axe: Error verifying data:', error);
      return false;
    }
  }

  // Generate a random symmetric key
  generateSymmetricKey(): string {
    const randomKey = nacl.randomBytes(nacl.secretbox.keyLength);
    return util.encodeBase64(randomKey);
  }

  // Get user's public key
  getPublicKey(): string | null {
    if (!this.keyPair) {
      return null;
    }
    
    return util.encodeBase64(this.keyPair.publicKey);
  }

  // Clear session
  clearSession(): void {
    this.keyPair = null;
    this.sessionKey = null;
    console.log('Axe: Session cleared');
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return this.keyPair !== null && this.sessionKey !== null;
  }
}

export const axeService = AxeService.getInstance();
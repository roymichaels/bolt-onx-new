import { gun, sea, isSEAReady } from './gun';

// SEA (Security, Encryption, Authorization) service for Gun.js
// This provides end-to-end encryption for sensitive data

class SEAService {
  private static instance: SEAService;
  private userPair: any = null;

  static getInstance(): SEAService {
    if (!SEAService.instance) {
      SEAService.instance = new SEAService();
    }
    return SEAService.instance;
  }

  // Helper method to ensure SEA is ready before using it
  private async ensureSEAReady(): Promise<boolean> {
    // If SEA is already available, return immediately
    if (isSEAReady()) {
      return true;
    }

    // Otherwise, wait for SEA to be available (with timeout)
    let attempts = 0;
    const maxAttempts = 10;
    
    return new Promise((resolve) => {
      const checkSEA = () => {
        attempts++;
        if (isSEAReady()) {
          resolve(true);
          return;
        }
        
        if (attempts >= maxAttempts) {
          console.error('SEA: Failed to load after multiple attempts');
          resolve(false);
          return;
        }
        
        // Try again in 300ms
        setTimeout(checkSEA, 300);
      };
      
      checkSEA();
    });
  }

  // Initialize user's cryptographic key pair
  async initializeUser(username: string, password: string): Promise<boolean> {
    try {
      // Ensure SEA is ready
      const isReady = await this.ensureSEAReady();
      if (!isReady) {
        console.error('SEA: Not ready for initialization');
        return false;
      }

      // Create or retrieve user's key pair
      const pair = await sea.pair();
      this.userPair = pair;
      
      // Store encrypted pair using password
      const encryptedPair = await sea.encrypt(pair, password);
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
      // Ensure SEA is ready
      const isReady = await this.ensureSEAReady();
      if (!isReady) {
        console.error('SEA: Not ready for authentication');
        return false;
      }

      // Retrieve encrypted key pair
      const encryptedPair = await new Promise((resolve) => {
        gun.get('onx_user_keys').get(username).once(resolve);
      });

      if (!encryptedPair) {
        console.log('SEA: No key pair found for user:', username);
        return false;
      }

      // Decrypt key pair with password
      const pair = await sea.decrypt(encryptedPair, password);
      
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

  // Encrypt sensitive data
  async encryptData(data: any, recipientPublicKey?: string): Promise<string | null> {
    try {
      // Ensure SEA is ready
      const isReady = await this.ensureSEAReady();
      if (!isReady) {
        console.error('SEA: Not ready for encryption');
        return null;
      }

      if (!this.userPair) {
        console.error('SEA: User not authenticated');
        return null;
      }

      // If recipient public key is provided, encrypt for them
      // Otherwise, encrypt with user's own key
      const encryptionKey = recipientPublicKey || this.userPair;
      const encrypted = await sea.encrypt(data, encryptionKey);
      
      return encrypted;
    } catch (error) {
      console.error('SEA: Error encrypting data:', error);
      return null;
    }
  }

  // Decrypt sensitive data
  async decryptData(encryptedData: string, senderPublicKey?: string): Promise<any> {
    try {
      // Ensure SEA is ready
      const isReady = await this.ensureSEAReady();
      if (!isReady) {
        console.error('SEA: Not ready for decryption');
        return null;
      }

      if (!this.userPair) {
        console.error('SEA: User not authenticated');
        return null;
      }

      // If sender public key is provided, use it for decryption
      // Otherwise, use user's own key
      const decryptionKey = senderPublicKey || this.userPair;
      const decrypted = await sea.decrypt(encryptedData, decryptionKey);
      
      return decrypted;
    } catch (error) {
      console.error('SEA: Error decrypting data:', error);
      return null;
    }
  }

  // Sign data for verification
  async signData(data: any): Promise<string | null> {
    try {
      // Ensure SEA is ready
      const isReady = await this.ensureSEAReady();
      if (!isReady) {
        console.error('SEA: Not ready for signing');
        return null;
      }

      if (!this.userPair) {
        console.error('SEA: User not authenticated');
        return null;
      }

      const signature = await sea.sign(data, this.userPair);
      return signature;
    } catch (error) {
      console.error('SEA: Error signing data:', error);
      return null;
    }
  }

  // Verify signed data
  async verifyData(signedData: string, publicKey: string): Promise<any> {
    try {
      // Ensure SEA is ready
      const isReady = await this.ensureSEAReady();
      if (!isReady) {
        console.error('SEA: Not ready for verification');
        return null;
      }

      const verified = await sea.verify(signedData, publicKey);
      return verified;
    } catch (error) {
      console.error('SEA: Error verifying data:', error);
      return null;
    }
  }

  // Get user's public key
  getUserPublicKey(): string | null {
    return this.userPair?.pub || null;
  }

  // Get another user's public key
  async getUserPublicKeyByUsername(username: string): Promise<string | null> {
    try {
      const publicKey = await new Promise((resolve) => {
        gun.get('onx_public_keys').get(username).once(resolve);
      });
      
      return publicKey as string || null;
    } catch (error) {
      console.error('SEA: Error getting public key for user:', username, error);
      return null;
    }
  }

  // Store user's public key for others to find
  async storePublicKey(username: string): Promise<void> {
    try {
      if (!this.userPair) {
        console.error('SEA: User not authenticated');
        return;
      }

      gun.get('onx_public_keys').get(username).put(this.userPair.pub);
      console.log('SEA: Public key stored for user:', username);
    } catch (error) {
      console.error('SEA: Error storing public key:', error);
    }
  }

  // Encrypt private message between two users
  async encryptPrivateMessage(message: string, recipientUsername: string): Promise<string | null> {
    try {
      const recipientPublicKey = await this.getUserPublicKeyByUsername(recipientUsername);
      
      if (!recipientPublicKey) {
        console.error('SEA: Recipient public key not found for:', recipientUsername);
        return null;
      }

      return await this.encryptData(message, recipientPublicKey);
    } catch (error) {
      console.error('SEA: Error encrypting private message:', error);
      return null;
    }
  }

  // Decrypt private message from another user
  async decryptPrivateMessage(encryptedMessage: string, senderUsername: string): Promise<string | null> {
    try {
      const senderPublicKey = await this.getUserPublicKeyByUsername(senderUsername);
      
      if (!senderPublicKey) {
        console.error('SEA: Sender public key not found for:', senderUsername);
        return null;
      }

      return await this.decryptData(encryptedMessage, senderPublicKey);
    } catch (error) {
      console.error('SEA: Error decrypting private message:', error);
      return null;
    }
  }

  // Encrypt sensitive user data (like admin roles, personal info)
  async encryptSensitiveUserData(data: any, username: string): Promise<string | null> {
    try {
      // Ensure SEA is ready
      const isReady = await this.ensureSEAReady();
      if (!isReady) {
        console.error('SEA: Not ready for sensitive data encryption');
        return null;
      }

      // Use a combination of user's key and a system salt for extra security
      const systemSalt = 'onx_system_salt_2024';
      const combinedKey = username + systemSalt;
      
      return await sea.encrypt(data, combinedKey);
    } catch (error) {
      console.error('SEA: Error encrypting sensitive user data:', error);
      return null;
    }
  }

  // Decrypt sensitive user data
  async decryptSensitiveUserData(encryptedData: string, username: string): Promise<any> {
    try {
      // Ensure SEA is ready
      const isReady = await this.ensureSEAReady();
      if (!isReady) {
        console.error('SEA: Not ready for sensitive data decryption');
        return null;
      }

      const systemSalt = 'onx_system_salt_2024';
      const combinedKey = username + systemSalt;
      
      return await sea.decrypt(encryptedData, combinedKey);
    } catch (error) {
      console.error('SEA: Error decrypting sensitive user data:', error);
      return null;
    }
  }

  // Clear user session
  clearSession(): void {
    this.userPair = null;
    console.log('SEA: User session cleared');
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return this.userPair !== null;
  }
}

export const seaService = SEAService.getInstance();
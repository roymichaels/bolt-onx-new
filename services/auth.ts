import { AuthUser, ApiResponse } from '@/types';
import { StorageService, STORAGE_KEYS } from './storage';
import { validateUsername, generateId } from '@/utils/helpers';
import { gun } from './gun';
import { seaService } from './sea';
import { axeService } from './axe';
import { globalState } from './globalState';

export class AuthService {
  private static currentUser: AuthUser | null = null;
  private static userPresenceInterval: NodeJS.Timeout | null = null;
  private static isInitialized = false;
  private static initPromise: Promise<void> | null = null;

  static async initialize(): Promise<void> {
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = this._doInitialize();
    return this.initPromise;
  }

  private static async _doInitialize(): Promise<void> {
    if (this.isInitialized) return;
    
    try {
      console.log('Auth: Initializing auth service...');
      
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const user = await StorageService.get<AuthUser>(STORAGE_KEYS.CURRENT_USER);
      const token = await StorageService.get<string>(STORAGE_KEYS.AUTH_TOKEN);
      
      console.log('Auth: Retrieved from storage - user:', user?.username, 'token:', token ? 'exists' : 'none');
      
      if (user && token) {
        // Initialize SEA for the user
        const password = await StorageService.get<string>('user_password_' + user.username);
        if (password) {
          // Try SEA first, then fall back to Axe if SEA fails
          const seaAuth = await seaService.authenticateUser(user.username, password);
          if (!seaAuth) {
            console.log('Auth: SEA authentication failed, trying Axe');
            await axeService.authenticateUser(user.username, password);
          }
        }

        const userRole = await this.loadUserRoleFromGun(user.username);
        const userWithRole = { ...user, role: userRole };
        
        this.currentUser = userWithRole;
        globalState.setCurrentUser(userWithRole);
        this.startPresenceTracking();
        console.log('Auth: Session restored for:', user.username, 'with role:', userRole);
      } else {
        console.log('Auth: No existing session found');
        this.currentUser = null;
        globalState.setCurrentUser(null);
      }
    } catch (error) {
      console.error('Auth: Error initializing:', error);
      this.currentUser = null;
      globalState.setCurrentUser(null);
    }
    
    this.isInitialized = true;
    console.log('Auth: Initialization complete');
  }

  private static async loadUserRoleFromGun(username: string): Promise<string> {
    return new Promise((resolve) => {
      gun.get('onx_admin_roles').get(username).once(async (roleData) => {
        if (roleData && roleData.role) {
          // Decrypt sensitive role data
          const decryptedRole = await seaService.decryptSensitiveUserData(roleData.role, username);
          const role = decryptedRole || roleData.role || 'user';
          console.log('Auth: Loaded role from Gun for', username, ':', role);
          resolve(role);
        } else {
          resolve('user');
        }
      });
    });
  }

  static async login(username: string, password: string): Promise<ApiResponse<AuthUser>> {
    try {
      console.log('Auth: Attempting login for:', username);
      
      if (!validateUsername(username)) {
        return { success: false, error: 'Invalid username format' };
      }

      if (password.length < 6) {
        return { success: false, error: 'Password must be at least 6 characters' };
      }

      const userRef = gun.get('onx_users').get(username);
      
      return new Promise((resolve) => {
        let hasResolved = false;
        let timeoutId: NodeJS.Timeout;

        const handleUserData = async (userData: any) => {
          if (hasResolved) return;
          
          console.log('Auth: Received user data for login:', userData ? 'exists' : 'not found');
          
          if (userData && userData.password === password) {
            hasResolved = true;
            clearTimeout(timeoutId);

            // Initialize SEA for the user
            let authSuccess = await seaService.authenticateUser(username, password);
            
            // If SEA fails, try Axe
            if (!authSuccess) {
              console.log('Auth: SEA authentication failed, trying Axe');
              authSuccess = await axeService.authenticateUser(username, password);
              
              // If Axe also fails, initialize new keys
              if (!authSuccess) {
                console.log('Auth: Axe authentication failed, initializing new keys');
                await seaService.initializeUser(username, password);
                await axeService.initializeUser(username, password);
              }
            }
            
            // Store public key
            await seaService.storePublicKey(username);

            const userRole = await this.loadUserRoleFromGun(username);

            const authUser: AuthUser = {
              id: userData.id || generateId(),
              username: userData.username,
              fullName: userData.fullName,
              avatar: userData.avatar,
              token: `token_${generateId()}`,
              role: userRole,
            };

            try {
              console.log('Auth: Storing auth data...');
              await StorageService.set(STORAGE_KEYS.AUTH_TOKEN, authUser.token);
              await StorageService.set(STORAGE_KEYS.CURRENT_USER, authUser);
              await StorageService.set('user_password_' + username, password); // Store for SEA
              
              const storedUser = await StorageService.get<AuthUser>(STORAGE_KEYS.CURRENT_USER);
              const storedToken = await StorageService.get<string>(STORAGE_KEYS.AUTH_TOKEN);
              
              if (!storedUser || !storedToken) {
                console.error('Auth: Failed to verify stored data');
                resolve({ success: false, error: 'Login failed. Please try again.' });
                return;
              }
              
              this.currentUser = authUser;
              globalState.setCurrentUser(authUser);
              this.startPresenceTracking();
              
              console.log('Auth: Login successful, user stored and verified:', username);
              resolve({ success: true, data: authUser });
            } catch (error) {
              console.error('Auth: Error storing auth data:', error);
              resolve({ success: false, error: 'Login failed. Please try again.' });
            }
          } else if (userData && userData.password !== password) {
            hasResolved = true;
            clearTimeout(timeoutId);
            resolve({ success: false, error: 'Invalid username or password' });
          }
        };

        userRef.once(handleUserData);

        timeoutId = setTimeout(() => {
          if (!hasResolved) {
            hasResolved = true;
            console.log('Auth: Login timeout - user not found');
            resolve({ success: false, error: 'Invalid username or password' });
          }
        }, 5000);
      });
    } catch (error) {
      console.error('Auth: Login error:', error);
      return { success: false, error: 'Login failed. Please try again.' };
    }
  }

  static async signup(
    username: string,
    password: string,
    fullName: string
  ): Promise<ApiResponse<AuthUser>> {
    try {
      console.log('Auth: Attempting signup for:', username);
      
      if (!validateUsername(username)) {
        return { success: false, error: 'Username must be 3-20 characters, letters, numbers, and underscores only' };
      }

      if (password.length < 6) {
        return { success: false, error: 'Password must be at least 6 characters' };
      }

      if (fullName.trim().length < 2) {
        return { success: false, error: 'Full name must be at least 2 characters' };
      }

      const userRef = gun.get('onx_users').get(username);
      
      return new Promise((resolve) => {
        let hasResolved = false;
        let timeoutId: NodeJS.Timeout;

        const handleExistingUser = async (existingUser: any) => {
          if (hasResolved) return;
          
          console.log('Auth: Checking existing user:', existingUser ? 'exists' : 'not found');
          
          if (existingUser && existingUser.username) {
            hasResolved = true;
            clearTimeout(timeoutId);
            resolve({ success: false, error: 'Username already exists' });
            return;
          }

          hasResolved = true;
          clearTimeout(timeoutId);

          // Initialize SEA and Axe for new user
          await seaService.initializeUser(username, password);
          await axeService.initializeUser(username, password);
          await seaService.storePublicKey(username);

          const newUserData = {
            id: generateId(),
            username,
            fullName,
            password, // In a production app, use proper password hashing
            createdAt: new Date().toISOString(),
            isOnline: true,
            lastSeen: new Date().toISOString(),
          };

          console.log('Auth: Creating new user:', username);
          userRef.put(newUserData);

          // Set default user role with encryption
          const encryptedRole = await seaService.encryptSensitiveUserData('user', username);
          const defaultRoleData = {
            role: encryptedRole || 'user',
            status: 'active',
            grantedAt: new Date().toISOString(),
            grantedBy: 'system',
            perm_basic_access: true,
            roleId: `role_${username}_${Date.now()}`,
            version: 1,
          };

          gun.get('onx_admin_roles').get(username).put(defaultRoleData);

          const authUser: AuthUser = {
            id: newUserData.id,
            username,
            fullName,
            token: `token_${generateId()}`,
            role: 'user',
          };

          try {
            console.log('Auth: Storing signup auth data...');
            await StorageService.set(STORAGE_KEYS.AUTH_TOKEN, authUser.token);
            await StorageService.set(STORAGE_KEYS.CURRENT_USER, authUser);
            await StorageService.set('user_password_' + username, password); // Store for SEA
            
            const storedUser = await StorageService.get<AuthUser>(STORAGE_KEYS.CURRENT_USER);
            const storedToken = await StorageService.get<string>(STORAGE_KEYS.AUTH_TOKEN);
            
            if (!storedUser || !storedToken) {
              console.error('Auth: Failed to verify stored signup data');
              resolve({ success: false, error: 'Signup failed. Please try again.' });
              return;
            }
            
            this.currentUser = authUser;
            globalState.setCurrentUser(authUser);
            this.startPresenceTracking();
            
            console.log('Auth: Signup successful, user stored and verified:', username);
            resolve({ success: true, data: authUser });
          } catch (error) {
            console.error('Auth: Error storing signup auth data:', error);
            resolve({ success: false, error: 'Signup failed. Please try again.' });
          }
        };

        userRef.once(handleExistingUser);

        timeoutId = setTimeout(() => {
          if (!hasResolved) {
            hasResolved = true;
            console.log('Auth: Signup timeout');
            resolve({ success: false, error: 'Signup failed. Please try again.' });
          }
        }, 8000);
      });
    } catch (error) {
      console.error('Auth: Signup error:', error);
      return { success: false, error: 'Signup failed. Please try again.' };
    }
  }

  static async logout(): Promise<void> {
    try {
      console.log('Auth: Starting logout process for user:', this.currentUser?.username);
      
      if (this.currentUser) {
        console.log('Auth: Setting user offline in Gun.js');
        gun.get('onx_users').get(this.currentUser.username).get('isOnline').put(false);
        gun.get('onx_users').get(this.currentUser.username).get('lastSeen').put(new Date().toISOString());
        
        // Clear SEA and Axe sessions
        seaService.clearSession();
        axeService.clearSession();
        
        // Clear stored password
        await StorageService.remove('user_password_' + this.currentUser.username);
      }
      
      console.log('Auth: Stopping presence tracking');
      this.stopPresenceTracking();
      
      console.log('Auth: Clearing storage');
      await StorageService.remove(STORAGE_KEYS.AUTH_TOKEN);
      await StorageService.remove(STORAGE_KEYS.CURRENT_USER);
      
      const remainingUser = await StorageService.get<AuthUser>(STORAGE_KEYS.CURRENT_USER);
      const remainingToken = await StorageService.get<string>(STORAGE_KEYS.AUTH_TOKEN);
      
      if (remainingUser || remainingToken) {
        console.warn('Auth: Storage not fully cleared, forcing clear');
        await StorageService.clear();
      }
      
      console.log('Auth: Clearing in-memory state');
      this.currentUser = null;
      
      console.log('Auth: Clearing global state');
      globalState.clear();
      
      this.isInitialized = false;
      this.initPromise = null;
      
      console.log('Auth: Logout completed successfully');
    } catch (error) {
      console.error('Auth: Logout error:', error);
      this.currentUser = null;
      globalState.clear();
      this.isInitialized = false;
      this.initPromise = null;
      this.stopPresenceTracking();
      seaService.clearSession();
      axeService.clearSession();
      
      try {
        await StorageService.clear();
      } catch (storageError) {
        console.error('Auth: Error clearing storage during forced logout:', storageError);
      }
    }
  }

  static async getCurrentUser(): Promise<AuthUser | null> {
    await this.initialize();
    console.log('Auth: getCurrentUser returning:', this.currentUser?.username || 'null');
    return this.currentUser;
  }

  static async isAuthenticated(): Promise<boolean> {
    await this.initialize();
    
    const user = this.currentUser;
    const token = await StorageService.get<string>(STORAGE_KEYS.AUTH_TOKEN);
    
    const isAuth = user !== null && token !== null;
    console.log('Auth: isAuthenticated check - user:', user?.username || 'null', 'token:', token ? 'exists' : 'null', 'result:', isAuth);
    
    return isAuth;
  }

  static async updateUserRole(newRole: string): Promise<void> {
    if (this.currentUser) {
      const updatedUser = { ...this.currentUser, role: newRole };
      this.currentUser = updatedUser;
      globalState.setCurrentUser(updatedUser);
      
      await StorageService.set(STORAGE_KEYS.CURRENT_USER, updatedUser);
      
      // Encrypt the role before storing in Gun.js
      const encryptedRole = await seaService.encryptSensitiveUserData(newRole, this.currentUser.username);
      
      gun.get('onx_admin_roles').get(this.currentUser.username).put({
        role: encryptedRole || newRole,
        status: 'active',
        updatedAt: new Date().toISOString(),
        updatedBy: 'system',
      });
      
      console.log('Auth: User role updated to:', newRole);
    }
  }

  static async updateUserProfile(updatedUser: AuthUser): Promise<void> {
    if (this.currentUser) {
      this.currentUser = updatedUser;
      globalState.setCurrentUser(updatedUser);
      
      await StorageService.set(STORAGE_KEYS.CURRENT_USER, updatedUser);
      
      console.log('Auth: User profile updated');
    }
  }

  static async getUserRole(): Promise<string> {
    if (!this.currentUser) return 'user';
    
    return new Promise((resolve) => {
      gun.get('onx_admin_roles').get(this.currentUser!.username).once(async (roleData) => {
        if (roleData && roleData.role) {
          const decryptedRole = await seaService.decryptSensitiveUserData(roleData.role, this.currentUser!.username);
          resolve(decryptedRole || roleData.role || 'user');
        } else {
          resolve('user');
        }
      });
    });
  }

  private static startPresenceTracking() {
    if (!this.currentUser || this.userPresenceInterval) return;

    console.log('Auth: Starting presence tracking for:', this.currentUser.username);
    
    gun.get('onx_users').get(this.currentUser.username).get('isOnline').put(true);
    gun.get('onx_users').get(this.currentUser.username).get('lastSeen').put(new Date().toISOString());

    this.userPresenceInterval = setInterval(() => {
      if (this.currentUser) {
        gun.get('onx_users').get(this.currentUser.username).get('isOnline').put(true);
        gun.get('onx_users').get(this.currentUser.username).get('lastSeen').put(new Date().toISOString());
      }
    }, 30000);
  }

  private static stopPresenceTracking() {
    if (this.userPresenceInterval) {
      clearInterval(this.userPresenceInterval);
      this.userPresenceInterval = null;
      console.log('Auth: Stopped presence tracking');
    }
  }
}
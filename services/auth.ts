import { AuthUser, ApiResponse } from '@/types';
import { StorageService, STORAGE_KEYS } from './storage';
import { validateUsername, generateId } from '@/utils/helpers';
import { gun } from './gun';
import { globalState } from './globalState';

export class AuthService {
  private static currentUser: AuthUser | null = null;
  private static userPresenceInterval: NodeJS.Timeout | null = null;
  private static isInitialized = false;
  private static initPromise: Promise<void> | null = null;

  static async initialize(): Promise<void> {
    // Prevent multiple initializations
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
      
      // Wait a bit for storage to be ready
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const user = await StorageService.get<AuthUser>(STORAGE_KEYS.CURRENT_USER);
      const token = await StorageService.get<string>(STORAGE_KEYS.AUTH_TOKEN);
      
      console.log('Auth: Retrieved from storage - user:', user?.username, 'token:', token ? 'exists' : 'none');
      
      if (user && token) {
        // Load the user's current role from Gun.js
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
      gun.get('onx_admin_roles').get(username).once((roleData) => {
        const role = roleData?.role || 'user';
        console.log('Auth: Loaded role from Gun for', username, ':', role);
        resolve(role);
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

      // Use Gun.js for authentication with proper scoping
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

            // Get user's admin role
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
              // Store auth data with explicit await and verification
              console.log('Auth: Storing auth data...');
              await StorageService.set(STORAGE_KEYS.AUTH_TOKEN, authUser.token);
              await StorageService.set(STORAGE_KEYS.CURRENT_USER, authUser);
              
              // Verify storage worked
              const storedUser = await StorageService.get<AuthUser>(STORAGE_KEYS.CURRENT_USER);
              const storedToken = await StorageService.get<string>(STORAGE_KEYS.AUTH_TOKEN);
              
              if (!storedUser || !storedToken) {
                console.error('Auth: Failed to verify stored data');
                resolve({ success: false, error: 'Login failed. Please try again.' });
                return;
              }
              
              // Set current user and start presence tracking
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
          // If userData is null/undefined, we wait for timeout
        };

        userRef.once(handleUserData);

        // Add timeout to handle case where user doesn't exist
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

      // Check if user already exists in Gun.js with proper scoping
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

          // User doesn't exist, create new user
          hasResolved = true;
          clearTimeout(timeoutId);

          const newUserData = {
            id: generateId(),
            username,
            fullName,
            password,
            createdAt: new Date().toISOString(),
            isOnline: true,
            lastSeen: new Date().toISOString(),
          };

          console.log('Auth: Creating new user:', username);
          userRef.put(newUserData);

          // Set default user role with flattened structure
          const defaultRoleData = {
            role: 'user',
            status: 'active',
            grantedAt: new Date().toISOString(),
            grantedBy: 'system',
            // Use individual permission flags instead of array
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
            // Store auth data with explicit await and verification
            console.log('Auth: Storing signup auth data...');
            await StorageService.set(STORAGE_KEYS.AUTH_TOKEN, authUser.token);
            await StorageService.set(STORAGE_KEYS.CURRENT_USER, authUser);
            
            // Verify storage worked
            const storedUser = await StorageService.get<AuthUser>(STORAGE_KEYS.CURRENT_USER);
            const storedToken = await StorageService.get<string>(STORAGE_KEYS.AUTH_TOKEN);
            
            if (!storedUser || !storedToken) {
              console.error('Auth: Failed to verify stored signup data');
              resolve({ success: false, error: 'Signup failed. Please try again.' });
              return;
            }
            
            // Set current user and start presence tracking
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

        // Add timeout to handle edge cases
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
        // Update user status to offline in Gun.js
        console.log('Auth: Setting user offline in Gun.js');
        gun.get('onx_users').get(this.currentUser.username).get('isOnline').put(false);
        gun.get('onx_users').get(this.currentUser.username).get('lastSeen').put(new Date().toISOString());
      }
      
      // Stop presence tracking first
      console.log('Auth: Stopping presence tracking');
      this.stopPresenceTracking();
      
      // Clear storage
      console.log('Auth: Clearing storage');
      await StorageService.remove(STORAGE_KEYS.AUTH_TOKEN);
      await StorageService.remove(STORAGE_KEYS.CURRENT_USER);
      
      // Verify storage is cleared
      const remainingUser = await StorageService.get<AuthUser>(STORAGE_KEYS.CURRENT_USER);
      const remainingToken = await StorageService.get<string>(STORAGE_KEYS.AUTH_TOKEN);
      
      if (remainingUser || remainingToken) {
        console.warn('Auth: Storage not fully cleared, forcing clear');
        await StorageService.clear();
      }
      
      // Clear in-memory state
      console.log('Auth: Clearing in-memory state');
      this.currentUser = null;
      
      // Clear global state
      console.log('Auth: Clearing global state');
      globalState.clear();
      
      // Reset initialization state
      this.isInitialized = false;
      this.initPromise = null;
      
      console.log('Auth: Logout completed successfully');
    } catch (error) {
      console.error('Auth: Logout error:', error);
      // Force clear everything even if there's an error
      this.currentUser = null;
      globalState.clear();
      this.isInitialized = false;
      this.initPromise = null;
      this.stopPresenceTracking();
      
      // Try to clear storage even if there was an error
      try {
        await StorageService.clear();
      } catch (storageError) {
        console.error('Auth: Error clearing storage during forced logout:', storageError);
      }
    }
  }

  static async getCurrentUser(): Promise<AuthUser | null> {
    // Ensure auth is initialized before returning user
    await this.initialize();
    console.log('Auth: getCurrentUser returning:', this.currentUser?.username || 'null');
    return this.currentUser;
  }

  static async isAuthenticated(): Promise<boolean> {
    // Ensure auth is initialized before checking
    await this.initialize();
    
    const user = this.currentUser;
    const token = await StorageService.get<string>(STORAGE_KEYS.AUTH_TOKEN);
    
    const isAuth = user !== null && token !== null;
    console.log('Auth: isAuthenticated check - user:', user?.username || 'null', 'token:', token ? 'exists' : 'null', 'result:', isAuth);
    
    return isAuth;
  }

  // New method to update user role in current session
  static async updateUserRole(newRole: string): Promise<void> {
    if (this.currentUser) {
      const updatedUser = { ...this.currentUser, role: newRole };
      this.currentUser = updatedUser;
      globalState.setCurrentUser(updatedUser);
      
      // Update stored user data
      await StorageService.set(STORAGE_KEYS.CURRENT_USER, updatedUser);
      
      console.log('Auth: User role updated to:', newRole);
    }
  }

  // New method to get user role
  static async getUserRole(): Promise<string> {
    if (!this.currentUser) return 'user';
    
    return new Promise((resolve) => {
      gun.get('onx_admin_roles').get(this.currentUser!.username).once((roleData) => {
        resolve(roleData?.role || 'user');
      });
    });
  }

  private static startPresenceTracking() {
    if (!this.currentUser || this.userPresenceInterval) return;

    console.log('Auth: Starting presence tracking for:', this.currentUser.username);
    
    // Set user as online immediately
    gun.get('onx_users').get(this.currentUser.username).get('isOnline').put(true);
    gun.get('onx_users').get(this.currentUser.username).get('lastSeen').put(new Date().toISOString());

    // Update presence every 30 seconds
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
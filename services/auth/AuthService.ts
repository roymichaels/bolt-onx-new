import { AuthUser, ApiResponse } from '@/types';
import { StorageService, STORAGE_KEYS } from '@/services/storage';
import { databaseService } from '@/services/database/DatabaseService';
import { validateUsername, generateId } from '@/utils/helpers';
import { globalState } from '@/services/globalState';

class AuthService {
  private static currentUser: AuthUser | null = null;
  private static presenceInterval: NodeJS.Timeout | null = null;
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
      console.log('AuthService: Initializing...');
      
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const user = await StorageService.get<AuthUser>(STORAGE_KEYS.CURRENT_USER);
      const token = await StorageService.get<string>(STORAGE_KEYS.AUTH_TOKEN);
      
      if (user && token) {
        const userRole = await this.loadUserRole(user.username);
        const userWithRole = { ...user, role: userRole };
        
        this.currentUser = userWithRole;
        globalState.setCurrentUser(userWithRole);
        this.startPresenceTracking();
        
        console.log('AuthService: Session restored for:', user.username, 'with role:', userRole);
      } else {
        console.log('AuthService: No existing session found');
        this.currentUser = null;
        globalState.setCurrentUser(null);
      }
    } catch (error) {
      console.error('AuthService: Error initializing:', error);
      this.currentUser = null;
      globalState.setCurrentUser(null);
    }
    
    this.isInitialized = true;
    console.log('AuthService: Initialization complete');
  }

  private static async loadUserRole(username: string): Promise<string> {
    const roleData = await databaseService.getUserRole(username);
    return roleData?.role || 'user';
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
      
      if (userData && userData.password === password) {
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

  static async signup(
    username: string,
    password: string,
    fullName: string
  ): Promise<ApiResponse<AuthUser>> {
    try {
      console.log('AuthService: Attempting signup for:', username);
      
      if (!validateUsername(username)) {
        return { success: false, error: 'Username must be 3-20 characters, letters, numbers, and underscores only' };
      }

      if (password.length < 6) {
        return { success: false, error: 'Password must be at least 6 characters' };
      }

      if (fullName.trim().length < 2) {
        return { success: false, error: 'Full name must be at least 2 characters' };
      }

      const existingUser = await databaseService.getUser(username);
      if (existingUser) {
        return { success: false, error: 'Username already exists' };
      }

      const newUser = await databaseService.createUser({
        username,
        fullName,
        password,
      });

      // Set default user role
      await databaseService.setUserRole(username, {
        role: 'user',
        status: 'active',
        grantedAt: new Date().toISOString(),
        grantedBy: 'system',
      });

      const authUser: AuthUser = {
        id: newUser.id,
        username,
        fullName,
        token: `token_${generateId()}`,
        role: 'user',
      };

      await StorageService.set(STORAGE_KEYS.AUTH_TOKEN, authUser.token);
      await StorageService.set(STORAGE_KEYS.CURRENT_USER, authUser);
      
      this.currentUser = authUser;
      globalState.setCurrentUser(authUser);
      this.startPresenceTracking();
      
      console.log('AuthService: Signup successful for:', username);
      return { success: true, data: authUser };
    } catch (error) {
      console.error('AuthService: Signup error:', error);
      return { success: false, error: 'Signup failed. Please try again.' };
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
      this.initPromise = null;
      
      console.log('AuthService: Logout completed');
    } catch (error) {
      console.error('AuthService: Logout error:', error);
      // Force clear everything even if there's an error
      this.currentUser = null;
      globalState.clear();
      this.isInitialized = false;
      this.initPromise = null;
      this.stopPresenceTracking();
      
      try {
        await StorageService.clear();
      } catch (storageError) {
        console.error('AuthService: Error clearing storage during forced logout:', storageError);
      }
    }
  }

  static async getCurrentUser(): Promise<AuthUser | null> {
    await this.initialize();
    return this.currentUser;
  }

  static async isAuthenticated(): Promise<boolean> {
    await this.initialize();
    
    const user = this.currentUser;
    const token = await StorageService.get<string>(STORAGE_KEYS.AUTH_TOKEN);
    
    return user !== null && token !== null;
  }

  static async updateUserRole(newRole: string): Promise<void> {
    if (this.currentUser) {
      const updatedUser = { ...this.currentUser, role: newRole };
      this.currentUser = updatedUser;
      globalState.setCurrentUser(updatedUser);
      
      await StorageService.set(STORAGE_KEYS.CURRENT_USER, updatedUser);
      console.log('AuthService: User role updated to:', newRole);
    }
  }

  static async updateUserProfile(updatedUser: AuthUser): Promise<void> {
    if (this.currentUser) {
      this.currentUser = updatedUser;
      await StorageService.set(STORAGE_KEYS.CURRENT_USER, updatedUser);
      console.log('AuthService: User profile updated:', updatedUser.username);
    }
  }

  static async getUserRole(): Promise<string> {
    if (!this.currentUser) return 'user';
    
    const roleData = await databaseService.getUserRole(this.currentUser.username);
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
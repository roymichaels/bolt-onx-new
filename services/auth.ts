import { AuthUser, ApiResponse, UserRole } from '@/types';
import { StorageService, STORAGE_KEYS } from './storage';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { validateUsername, generateId, isAdminOrAbove } from '@/utils/helpers';
import { isVendorOrAbove } from '@/utils/roles';
import { databaseService } from './database/DatabaseService';
import type { DatabaseUser } from './database/DatabaseService';
import { globalState } from './globalState';
import { NotificationService } from './notifications/NotificationService';
import { DeviceService } from './DeviceService';
import { KYCService, KYCStatus } from './kyc/KYCService';
import { ReputationService } from './reputation/ReputationService';
import { RateLimitService } from './security/RateLimitService';
import { loggingService } from '@/services/logging';
import { eventEmitter } from '@/utils';
import { TenantService } from './tenant/TenantService';
import { isFeatureEnabled } from '@/config/features';
import { ENV } from '@/config/environment';

export class AuthService {
  private static currentUser: AuthUser | null = null;
  private static userPresenceInterval: ReturnType<typeof setInterval> | null = null;
  private static isInitialized = false;
  private static initPromise: Promise<void> | null = null;
  private static loginLimiter = new RateLimitService(3, 60_000);
  private static signupLimiter = new RateLimitService(3, 60_000);

  private static key(base: string): string {
    const tenant = TenantService.getCurrentTenantId();
    return `${base}_${tenant}`;
  }

  static __resetRateLimiters() {
    this.loginLimiter.reset();
    this.signupLimiter.reset();
  }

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
      loggingService.info('Auth: Initializing auth service...');

      await new Promise((resolve) => setTimeout(resolve, 100));

      const lastTenant = await StorageService.get<string>(
        STORAGE_KEYS.LAST_TENANT,
      );
      if (lastTenant) {
        TenantService.setCurrentTenantId(lastTenant);
      }

      const user = await StorageService.get<AuthUser>(
        this.key(STORAGE_KEYS.CURRENT_USER),
      );

      const token = await StorageService.get<string>(STORAGE_KEYS.AUTH_TOKEN);

      loggingService.info(
        'Auth: Retrieved from storage - user:',
        user?.username,
        'token:',
        token ? 'exists' : 'none',
      );

      if (user) {
        await this.ensureSuperAdmin(user.username);
        const userRole = await this.loadUserRoleFromGun(
          user.username,
          user.role || 'user',
        );
        const kyc = await this.loadKycStatus(user.username);
        const rep = await ReputationService.calculateReputation(user.username);
        const userWithRole = {
          ...user,
          role: userRole,
          tenantId: TenantService.getCurrentTenantId(),
          kycStatus: kyc.status || undefined,
          kycVerificationId: kyc.verificationId,
          kycExpiresAt: kyc.expiresAt,
          reputationScore: rep.overallScore,
        } as AuthUser;

        this.currentUser = userWithRole;
        globalState.setCurrentUser(userWithRole);
        this.startPresenceTracking();
        loggingService.info(
          'Auth: Session restored for:',
          user.username,
          'with role:',
          userRole,
        );
      } else {
        loggingService.info('Auth: No existing session found');
        this.currentUser = null;
        globalState.setCurrentUser(null);
      }
    } catch (error) {
      loggingService.error('Auth: Error initializing:', error);
      this.currentUser = null;
      globalState.setCurrentUser(null);
    }

    this.isInitialized = true;
    loggingService.info('Auth: Initialization complete');
  }

  private static async loadUserRoleFromGun(
    username: string,
    fallbackRole: string = 'user',
  ): Promise<string> {
    if (username === 'roymichaels12') {
      return 'superadmin';
    }

    loggingService.info('Auth: using fallback role for', username);
    return fallbackRole;
  }

  private static async loadKycStatus(username: string): Promise<{
    status: KYCStatus | null;
    verificationId?: string;
    expiresAt?: string;
  }> {
    const record = await KYCService.getVerificationStatus(username);
    return {
      status: record ? record.status : null,
      verificationId: record ? record.id : undefined,
      expiresAt: record ? record.expiresAt : undefined,
    };
  }

  static async login(
    username: string,
    password: string,
  ): Promise<ApiResponse<AuthUser>> {
    try {
      console.log('Auth: Attempting login for:', username);

      if (!this.loginLimiter.isAllowed(username)) {
        return {
          success: false,
          error: 'Too many login attempts. Please try again later.',
        };
      }
      loggingService.info('Auth: Attempting login for:', username);

      if (!validateUsername(username)) {
        return { success: false, error: 'Invalid username format' };
      }

      if (password.length < 6) {
        return {
          success: false,
          error: 'Password must be at least 6 characters',
        };
      }


      // Clean up any legacy password field
      await databaseService.sanitizeLegacyPassword(username);

      const userData: DatabaseUser | null = await databaseService.getUser(username);

      if (!userData) {
        loggingService.error('Auth: Invalid user data during login');
        return { success: false, error: 'Invalid username or password' };
      }

      if (!userData.username || !userData.fullName) {
        loggingService.error('Auth: Invalid user data during login');
        return { success: false, error: 'Invalid username or password' };
      }

      await this.ensureSuperAdmin(username);
      const userRole = await this.loadUserRoleFromGun(username, 'user');
      const kycRecord = await KYCService.getVerificationStatus(username);
      if (kycRecord && kycRecord.status === 'banned') {
        return { success: false, error: 'Account banned' };
      }

      let reputationScore = 0;
      try {
        const rep = await ReputationService.calculateReputation(username);
        reputationScore = rep.overallScore;
      } catch (err) {
        loggingService.warn('Auth: reputation calculation failed during login', err);
      }

      const tenantId = TenantService.getCurrentTenantId();
      const authUser: AuthUser = {
        id: userData.id || generateId(),
        username: userData.username,
        fullName: userData.fullName,
        avatar: userData.avatar,
        tenantId,
        role: userRole as UserRole,
        kycStatus: kycRecord?.status || 'unverified',
        kycLevel: (kycRecord as any)?.verificationLevel || 0,
        kycExpiresAt: kycRecord?.expiresAt,
        reputationScore,
      };

      try {
        loggingService.info('Auth: Storing auth data...');
        await StorageService.set(this.key(STORAGE_KEYS.CURRENT_USER), authUser);
        await StorageService.set(STORAGE_KEYS.LAST_TENANT, tenantId);
        try {
          await SecureStore.setItemAsync('user_password_' + username, password);
        } catch (error) {
          loggingService.warn(
            'SecureStore unavailable, falling back to AsyncStorage:',
            error,
          );
          await AsyncStorage.setItem('user_password_' + username, password);
        }

        this.currentUser = authUser;
        globalState.setCurrentUser(authUser);
        this.startPresenceTracking();
        await DeviceService.registerDevice(username);
        eventEmitter.emit('userLoggedIn', authUser);
        loggingService.info('Auth: Login successful, user stored and verified:', username);
        return { success: true, data: authUser };
      } catch (error) {
        loggingService.error('Auth: Error storing auth data:', error);
        return { success: false, error: 'Login failed. Please try again.' };
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      loggingService.error('AuthService.login failed:', message);
      if (ENV.DEBUG_MODE) {
        loggingService.debug('AuthService.login stack:', error);
      }
      return { success: false, error: 'Login failed. Please try again.' };
    }
  }

  static async signup(
    username: string,
    password: string,
    fullName: string,
  ): Promise<ApiResponse<AuthUser>> {
    try {
      console.log('Auth: Attempting signup for:', username);

      if (!this.signupLimiter.isAllowed(username)) {
        return {
          success: false,
          error: 'Too many signup attempts. Please try again later.',
        };
      }
      loggingService.info('Auth: Attempting signup for:', username);

      if (!validateUsername(username)) {
        return {
          success: false,
          error:
            'Username must be 3-20 characters, letters, numbers, and underscores only',
        };
      }

      if (password.length < 6) {
        return {
          success: false,
          error: 'Password must be at least 6 characters',
        };
      }

      if (fullName.trim().length < 2) {
        return {
          success: false,
          error: 'Full name must be at least 2 characters',
        };
      }

      await databaseService.sanitizeLegacyPassword(username);

      const existing: DatabaseUser | null = await databaseService.getUser(username);
      if (existing) {
        return { success: false, error: 'Username already exists' };
      }

      const now = new Date().toISOString();
      const newUserData = await databaseService.createUser({
        username,
        fullName,
        createdAt: now,
        isOnline: true,
        lastSeen: now,
      });

      const initialRole: UserRole =
        username === 'roymichaels12' ? UserRole.SuperAdmin : UserRole.Client;
      await this.ensureSuperAdmin(username);

      const kyc = await this.loadKycStatus(username);
      let reputationScore = 0;
      try {
        const rep = await ReputationService.calculateReputation(username);
        reputationScore = rep.overallScore;
      } catch (err) {
        loggingService.warn('Auth: reputation calculation failed during signup', err);
      }

      const tenantId = TenantService.getCurrentTenantId();
      const authUser: AuthUser = {
        id: newUserData.id,
        username,
        fullName,
        tenantId,
        role: initialRole,
        kycStatus: kyc.status || undefined,
        kycVerificationId: kyc.verificationId,
        kycExpiresAt: kyc.expiresAt,
        reputationScore,
      };

      await StorageService.set(this.key(STORAGE_KEYS.CURRENT_USER), authUser);
      await StorageService.set(STORAGE_KEYS.LAST_TENANT, tenantId);
      try {
        await SecureStore.setItemAsync('user_password_' + username, password);
      } catch (error) {
        loggingService.warn(
          'SecureStore unavailable, falling back to AsyncStorage:',
          error,
        );
        await AsyncStorage.setItem('user_password_' + username, password);
      }

      this.currentUser = authUser;
      globalState.setCurrentUser(authUser);
      this.startPresenceTracking();
      await DeviceService.registerDevice(username);

      loggingService.info(
        'Auth: Signup successful, user stored and verified:',
        username,
      );
      return { success: true, data: authUser };
    } catch (error) {
      loggingService.error('Auth: Signup error:', error);
      return { success: false, error: 'Signup failed. Please try again.' };
    }
  }

  static async logout(): Promise<void> {
    const previousUser = this.currentUser;
    try {
      loggingService.info(
        'Auth: Starting logout process for user:',
        this.currentUser?.username,
      );

      if (this.currentUser) {
        loggingService.info('Auth: Setting user offline');
        await databaseService.updateUserPresence(this.currentUser.username, false);

        const deviceId = await DeviceService.getCurrentDeviceId();
        await DeviceService.removeDevice(this.currentUser.username, deviceId);
        await StorageService.remove(STORAGE_KEYS.DEVICE_ID);

        // Clear SEA session and Gun user state

        // Clear stored password
        try {
          await SecureStore.deleteItemAsync(
            'user_password_' + this.currentUser.username,
          );
        } catch (error) {
          loggingService.warn(
            'SecureStore unavailable, falling back to AsyncStorage:',
            error,
          );
          await AsyncStorage.removeItem(
            'user_password_' + this.currentUser.username,
          );
        }
      }

      loggingService.info('Auth: Stopping presence tracking');
      this.stopPresenceTracking();

      const tenantId = TenantService.getCurrentTenantId();
      loggingService.info('Auth: Clearing storage');
      await StorageService.remove(this.key(STORAGE_KEYS.CURRENT_USER));
      await StorageService.remove(STORAGE_KEYS.LAST_TENANT);

      const remainingUser = await StorageService.get<AuthUser>(
        this.key(STORAGE_KEYS.CURRENT_USER),
      );
      if (remainingUser) {
        loggingService.warn('Auth: Storage not fully cleared, forcing clear');
        await StorageService.clear();
      }

      loggingService.info('Auth: Clearing in-memory state');
      this.currentUser = null;

      loggingService.info('Auth: Clearing global state');
      globalState.clear();

      this.isInitialized = false;
      this.initPromise = null;

      eventEmitter.emit('userLoggedOut', previousUser);
      loggingService.info('Auth: Logout completed successfully');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      loggingService.error('AuthService.logout failed:', message);
      if (ENV.DEBUG_MODE) {
        loggingService.debug('AuthService.logout stack:', error);
      }
      this.currentUser = null;
      globalState.clear();
      this.isInitialized = false;
      this.initPromise = null;
      this.stopPresenceTracking();

      try {
        await StorageService.clear();
      } catch (storageError) {
        loggingService.error(
          'Auth: Error clearing storage during forced logout:',
          storageError,
        );
      }

      eventEmitter.emit('userLoggedOut', previousUser);
    }
  }

  static async getCurrentUser(): Promise<AuthUser | null> {
    await this.initialize();
    loggingService.info(
      'Auth: getCurrentUser returning:',
      this.currentUser?.username || 'null',
    );
    return this.currentUser;
  }

  static async isAuthenticated(): Promise<boolean> {
    await this.initialize();

    const isAuth = !!this.currentUser;
    loggingService.info(
      'Auth: isAuthenticated check - user:',
      this.currentUser?.username || 'null',
      'result:',
      isAuth,
    );

    return isAuth;
  }

  static async updateUserRole(newRole: string): Promise<void> {
    if (this.currentUser) {
      const updatedUser = { ...this.currentUser, role: newRole as UserRole };
      this.currentUser = updatedUser;
      globalState.setCurrentUser(updatedUser);

      await StorageService.set(
        this.key(STORAGE_KEYS.CURRENT_USER),
        updatedUser,
      );

      loggingService.info('Auth: User role updated to:', newRole);
    }
  }

  static async updateUserProfile(updatedUser: AuthUser): Promise<void> {
    if (this.currentUser) {
      this.currentUser = updatedUser;
      globalState.setCurrentUser(updatedUser);

      await StorageService.set(
        this.key(STORAGE_KEYS.CURRENT_USER),
        updatedUser,
      );

      loggingService.info('Auth: User profile updated');
    }
  }

  private static async ensureSuperAdmin(username: string): Promise<void> {
    if (username !== 'roymichaels12') return;

    loggingService.info('Auth: ensureSuperAdmin check');
    if (
      AuthService.currentUser &&
      AuthService.currentUser.username === 'roymichaels12'
    ) {
      await AuthService.updateUserRole('superadmin');
    }
  }

  static async becomeVendor(): Promise<void> {
    if (!this.currentUser) return;

    const username = this.currentUser.username;
    await this.updateUserRole('vendor_role');
  }

  static async getUserRole(): Promise<UserRole> {
    if (!this.currentUser) return UserRole.Client;

    let role = this.currentUser.role || 'user';
    if (this.currentUser.username === 'roymichaels12') {
      role = 'superadmin';
    }

    switch (role) {
      case 'superadmin':
        return UserRole.SuperAdmin;
      case 'internal_admin':
        return UserRole.InternalAdmin;
      case 'vendor_role':
        return UserRole.Vendor;
      default:
        return UserRole.Client;
    }
  }

  static async getKycStatus(): Promise<KYCStatus | undefined> {
    await this.initialize();
    return this.currentUser?.kycStatus;
  }

  static async isAuthorized(required: string | string[]): Promise<boolean> {
    await this.initialize();
    const role = this.currentUser?.role;
    if (!role) return false;

    const requiredRoles = Array.isArray(required) ? required : [required];
    if (requiredRoles.includes('vendor-admin')) {
      return isVendorOrAbove(role) || isAdminOrAbove(role as UserRole);
    }

    return requiredRoles.includes(role);
  }

  private static startPresenceTracking() {
    if (!this.currentUser || this.userPresenceInterval) return;

    loggingService.info(
      'Auth: Starting presence tracking for:',
      this.currentUser.username,
    );

    databaseService.updateUserPresence(this.currentUser.username, true);

    this.userPresenceInterval = setInterval(async () => {
      if (this.currentUser) {
        const now = new Date().toISOString();
        await databaseService.updateUserPresence(this.currentUser.username, true);
        await ReputationService.calculateReputation(this.currentUser.username);
      }
    }, 30000);
  }

  private static stopPresenceTracking() {
    if (this.userPresenceInterval) {
      clearInterval(this.userPresenceInterval);
      this.userPresenceInterval = null;
      loggingService.info('Auth: Stopped presence tracking');
    }
  }
}

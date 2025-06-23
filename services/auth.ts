import { AuthUser, ApiResponse, UserRole } from '@/types';
import { StorageService, STORAGE_KEYS } from './storage';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { validateUsername, generateId, isAdminOrAbove } from '@/utils/helpers';
import { hashPassword, verifyPassword } from '@/utils/security';
import { gun } from './gun';
import { databaseService } from './database/DatabaseService';
import { seaService } from './sea';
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
import { onceWithTimeout } from '@/utils/gunHelpers';

export class AuthService {
  private static currentUser: AuthUser | null = null;
  private static userPresenceInterval: NodeJS.Timeout | null = null;
  private static tokenRefreshInterval: NodeJS.Timeout | null = null;
  private static isInitialized = false;
  private static initPromise: Promise<void> | null = null;
  private static loginLimiter = new RateLimitService(3, 60_000);
  private static signupLimiter = new RateLimitService(3, 60_000);

  private static readonly TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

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
      const token = await StorageService.get<string>(
        this.key(STORAGE_KEYS.AUTH_TOKEN),
      );
      const expiresAt = await StorageService.get<string>(
        this.key(STORAGE_KEYS.TOKEN_EXPIRES_AT),
      );

      loggingService.info(
        'Auth: Retrieved from storage - user:',
        user?.username,
        'token:',
        token ? 'exists' : 'none',
      );

      if (user && token) {
        // Initialize SEA for the user
        let password: string | null = null;
        try {
          password = await SecureStore.getItemAsync(
            'user_password_' + user.username,
          );
        } catch (error) {
          loggingService.warn(
            'SecureStore unavailable, falling back to AsyncStorage:',
            error,
          );
          password = await AsyncStorage.getItem(
            'user_password_' + user.username,
          );
        }
        if (password) {
          await seaService.authenticateUser(user.username, password);
        }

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
          tokenExpiresAt: expiresAt,
        } as AuthUser;

        this.currentUser = userWithRole;
        globalState.setCurrentUser(userWithRole);
        this.startPresenceTracking();
        this.startTokenRefresh();
        if (!expiresAt || new Date(expiresAt).getTime() <= Date.now()) {
          await this.refreshToken();
        }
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
      // Hard-coded superadmin fallback
      return 'superadmin';
    }

    const roleData = await onceWithTimeout<any>(
      gun.get('onx_admin_roles').get(username),
      5000,
    );

    if (roleData && roleData.role) {
      const decryptedRole = await seaService.decryptSensitiveUserData(
        roleData.role,
        username,
      );
      const role = decryptedRole || roleData.role || fallbackRole;
      loggingService.info(
        'Auth: Loaded role from Gun for',
        username,
        ':',
        role,
      );
      return role;
    }

    loggingService.warn(
      'Auth: loadUserRoleFromGun timeout, using fallback:',
      fallbackRole,
    );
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

      const userRef = gun.get('onx_users').get(username);

      // Clean up any legacy password field
      await databaseService.sanitizeLegacyPassword(username);
      const authRef = gun.get('onx_auth').get(username);

      return new Promise((resolve) => {
        let hasResolved = false;
        const timeoutId = setTimeout(() => {
          if (!hasResolved) {
            hasResolved = true;
            loggingService.info('Auth: Login timeout - user not found');
            resolve({ success: false, error: 'Invalid username or password' });
          }
        }, 5000);

        Promise.all([
          new Promise((resolveUser) => userRef.once(resolveUser)),
          new Promise((resolveAuth) => authRef.once(resolveAuth)),
        ]).then(async ([userData, authData]) => {
          if (hasResolved) return;
          hasResolved = true;
          clearTimeout(timeoutId);

          loggingService.info(
            'Auth: Received user data for login:',
            userData ? 'exists' : 'not found',
          );
          loggingService.info(
            'Auth: Received auth data for login:',
            authData ? 'exists' : 'not found',
          );

          if (!userData?.username || !userData?.fullName || !authData) {
            if (!userData && !authData) {
              loggingService.warn(
                'Auth: User record not found or network unavailable',
              );
            } else {
              loggingService.error('Auth: Invalid user data during login');
            }
            resolve({
              success: false,
              error: 'Unable to retrieve account information',
            });
            return;
          }

          const isValid =
            userData &&
            authData &&
            authData.passwordHash &&
            (await verifyPassword(password, authData.passwordHash));
          if (userData && isValid) {
            hasResolved = true;

            // Initialize SEA for the user
            await seaService.authenticateUser(username, password);
            await seaService.storePublicKey(username);

            await this.ensureSuperAdmin(username);
            const userRole = await this.loadUserRoleFromGun(username, 'user');
            const kycRecord = await KYCService.getVerificationStatus(username);
            if (kycRecord && kycRecord.status === 'banned') {
              hasResolved = true;
              clearTimeout(timeoutId);
              resolve({ success: false, error: 'Account banned' });
              return;
            }
            const reputationData =
              await ReputationService.calculateReputation(username);

            const tenantId = TenantService.getCurrentTenantId();
            const expiresAt = new Date(
              Date.now() + this.TOKEN_TTL_MS,
            ).toISOString();
            const authUser: AuthUser = {
              id: userData.id || generateId(),
              username: userData.username,
              fullName: userData.fullName,
              avatar: userData.avatar,
              token: `token_${generateId()}`,
              tokenExpiresAt: expiresAt,
              tenantId,
              role: userRole,
              kycStatus: kycRecord?.status || 'unverified',
              kycLevel: (kycRecord as any)?.verificationLevel || 0,
              kycExpiresAt: kycRecord?.expiresAt,
              reputationScore: reputationData.overallScore,
            };

            try {
              loggingService.info('Auth: Storing auth data...');
              await StorageService.set(
                this.key(STORAGE_KEYS.AUTH_TOKEN),
                authUser.token,
              );
              await StorageService.set(
                this.key(STORAGE_KEYS.TOKEN_EXPIRES_AT),
                expiresAt,
              );
              await StorageService.set(
                this.key(STORAGE_KEYS.CURRENT_USER),
                authUser,
              );
              await StorageService.set(STORAGE_KEYS.LAST_TENANT, tenantId);
              try {
                await SecureStore.setItemAsync(
                  'user_password_' + username,
                  password,
                );
              } catch (error) {
                loggingService.warn(
                  'SecureStore unavailable, falling back to AsyncStorage:',
                  error,
                );
                await AsyncStorage.setItem(
                  'user_password_' + username,
                  password,
                );
              }

              const storedUser = await StorageService.get<AuthUser>(
                this.key(STORAGE_KEYS.CURRENT_USER),
              );
              const storedToken = await StorageService.get<string>(
                this.key(STORAGE_KEYS.AUTH_TOKEN),
              );

              if (!storedUser || !storedToken) {
                loggingService.error('Auth: Failed to verify stored data');
                resolve({
                  success: false,
                  error: 'Login failed. Please try again.',
                });
                return;
              }

              this.currentUser = authUser;
              globalState.setCurrentUser(authUser);
              this.startPresenceTracking();
              this.startTokenRefresh();
              await DeviceService.registerDevice(username);
              eventEmitter.emit('userLoggedIn', authUser);

              loggingService.info(
                'Auth: Login successful, user stored and verified:',
                username,
              );
              resolve({ success: true, data: authUser });
            } catch (error) {
              loggingService.error('Auth: Error storing auth data:', error);
              resolve({
                success: false,
                error: 'Login failed. Please try again.',
              });
            }
          } else if (userData) {
            resolve({ success: false, error: 'Invalid username or password' });
          }
        });
      });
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

      const userRef = gun.get('onx_users').get(username);
      const authRef = gun.get('onx_auth').get(username);

      // Clean up any legacy password field
      await databaseService.sanitizeLegacyPassword(username);

      return new Promise((resolve) => {
        let hasResolved = false;
        let timeoutId: NodeJS.Timeout;

        const createNewUser = async (existingUser: any, authData: any) => {
          if (hasResolved) return;

          loggingService.info(
            'Auth: Checking existing user:',
            existingUser ? 'exists' : 'not found',
          );
          loggingService.info(
            'Auth: Checking existing auth data:',
            authData ? 'exists' : 'not found',
          );

          if (
            existingUser &&
            existingUser.username &&
            authData &&
            authData.passwordHash
          ) {
            hasResolved = true;
            clearTimeout(timeoutId);
            resolve({ success: false, error: 'Username already exists' });
            return;
          }

          hasResolved = true;
          clearTimeout(timeoutId);

          // Initialize SEA for new user
          await seaService.initializeUser(username, password);
          await seaService.storePublicKey(username);

          const hashed = await hashPassword(password);
          const now = new Date().toISOString();
          const newUserData = {
            id: generateId(),
            username,
            fullName,
            createdAt: now,
            isOnline: true,
            lastSeen: now,
            kycStatus: 'unverified',
            lastKYCUpdate: now,
            reputationScore: 0,
          };

          loggingService.info('Auth: Creating new user:', username);
          try {
            userRef.put(newUserData);
            gun.get('onx_auth').get(username).put({ passwordHash: hashed });

            // Set default user role with encryption
            const initialRole =
              username === 'roymichaels12' ? 'superadmin' : 'user';
            const encryptedRole = await seaService.encryptSensitiveUserData(
              initialRole,
              username,
            );
            const defaultRoleData = {
              role: encryptedRole || initialRole,
              status: 'active',
              grantedAt: new Date().toISOString(),
              grantedBy: username === 'roymichaels12' ? 'system' : 'system',
              perm_basic_access: true,
              roleId: `role_${username}_${Date.now()}`,
              version: 1,
            };

            gun.get('onx_admin_roles').get(username).put(defaultRoleData);
            await this.ensureSuperAdmin(username);
            const kyc = await this.loadKycStatus(username);

            const reputationInit =
              await ReputationService.calculateReputation(username);

            const tenantId = TenantService.getCurrentTenantId();
            const expiresAt = new Date(
              Date.now() + this.TOKEN_TTL_MS,
            ).toISOString();
            const authUser: AuthUser = {
              id: newUserData.id,
              username,
              fullName,
              token: `token_${generateId()}`,
              tokenExpiresAt: expiresAt,
              tenantId,
              role: initialRole,
              kycStatus: kyc.status || undefined,
              kycVerificationId: kyc.verificationId,
              kycExpiresAt: kyc.expiresAt,
              reputationScore: reputationInit.overallScore,
            };

            loggingService.info('Auth: Storing signup auth data...');
            await StorageService.set(
              this.key(STORAGE_KEYS.AUTH_TOKEN),
              authUser.token,
            );
            await StorageService.set(
              this.key(STORAGE_KEYS.TOKEN_EXPIRES_AT),
              expiresAt,
            );
            await StorageService.set(
              this.key(STORAGE_KEYS.CURRENT_USER),
              authUser,
            );
            await StorageService.set(STORAGE_KEYS.LAST_TENANT, tenantId);
            try {
              await SecureStore.setItemAsync(
                'user_password_' + username,
                password,
              );
            } catch (error) {
              loggingService.warn(
                'SecureStore unavailable, falling back to AsyncStorage:',
                error,
              );
              await AsyncStorage.setItem('user_password_' + username, password);
            }

            const storedUser = await StorageService.get<AuthUser>(
              this.key(STORAGE_KEYS.CURRENT_USER),
            );
            const storedToken = await StorageService.get<string>(
              this.key(STORAGE_KEYS.AUTH_TOKEN),
            );

            if (!storedUser || !storedToken) {
              loggingService.error('Auth: Failed to verify stored signup data');
              resolve({
                success: false,
                error: 'Signup failed. Please try again.',
              });
              return;
            }

            this.currentUser = authUser;
            globalState.setCurrentUser(authUser);
            this.startPresenceTracking();
            this.startTokenRefresh();
            await DeviceService.registerDevice(username);

            gun
              .get('onx_admin_roles')
              .map()
              .once(async (roleData, adminUser) => {
                if (roleData && roleData.role) {
                  const decrypted = await seaService.decryptSensitiveUserData(
                    roleData.role,
                    adminUser,
                  );
                  if (
                    isAdminOrAbove(decrypted as UserRole) &&
                    isFeatureEnabled('NOTIFICATIONS.PUSH_NOTIFICATIONS')
                  ) {
                    await NotificationService.create(adminUser, {
                      type: 'signup',
                      title: 'New user signup',
                      content: `${username} joined the network`,
                      relatedId: username,
                      fromUser: {
                        username,
                        fullName,
                        avatar: null,
                      },
                    });
                  }
                }
              });

            loggingService.info(
              'Auth: Signup successful, user stored and verified:',
              username,
            );
            resolve({ success: true, data: authUser });
          } catch (error) {
            loggingService.error('Auth: Error during signup process:', error);
            resolve({
              success: false,
              error: 'Signup failed. Please try again.',
            });
          }
        };

        Promise.all([
          new Promise((resolveUser) => userRef.once(resolveUser)),
          new Promise((resolveAuth) => authRef.once(resolveAuth)),
        ]).then(([existingUser, authData]) =>
          createNewUser(existingUser, authData),
        );

        timeoutId = setTimeout(() => {
          if (!hasResolved) {
            hasResolved = true;
            loggingService.info('Auth: Signup timeout');
            resolve({
              success: false,
              error: 'Signup failed. Please try again.',
            });
          }
        }, 8000);
      });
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
        loggingService.info('Auth: Setting user offline in Gun.js');
        gun
          .get('onx_users')
          .get(this.currentUser.username)
          .get('isOnline')
          .put(false);
        gun
          .get('onx_users')
          .get(this.currentUser.username)
          .get('lastSeen')
          .put(new Date().toISOString());

        const deviceId = await DeviceService.getCurrentDeviceId();
        await DeviceService.removeDevice(this.currentUser.username, deviceId);
        await StorageService.remove(STORAGE_KEYS.DEVICE_ID);

        // Clear SEA session
        seaService.clearSession();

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
      this.stopTokenRefresh();

      const tenantId = TenantService.getCurrentTenantId();
      loggingService.info('Auth: Clearing storage');
      await StorageService.remove(this.key(STORAGE_KEYS.AUTH_TOKEN));
      await StorageService.remove(this.key(STORAGE_KEYS.TOKEN_EXPIRES_AT));
      await StorageService.remove(this.key(STORAGE_KEYS.CURRENT_USER));
      await StorageService.remove(STORAGE_KEYS.LAST_TENANT);

      const remainingUser = await StorageService.get<AuthUser>(
        this.key(STORAGE_KEYS.CURRENT_USER),
      );
      const remainingToken = await StorageService.get<string>(
        this.key(STORAGE_KEYS.AUTH_TOKEN),
      );

      if (remainingUser || remainingToken) {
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
      this.stopTokenRefresh();
      seaService.clearSession();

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

    const user = this.currentUser;
    const token = await StorageService.get<string>(
      this.key(STORAGE_KEYS.AUTH_TOKEN),
    );
    const expiresAt = await StorageService.get<string>(
      this.key(STORAGE_KEYS.TOKEN_EXPIRES_AT),
    );

    const isAuth =
      user !== null &&
      token !== null &&
      !!expiresAt &&
      new Date(expiresAt).getTime() > Date.now();
    loggingService.info(
      'Auth: isAuthenticated check - user:',
      user?.username || 'null',
      'token:',
      token ? 'exists' : 'null',
      'result:',
      isAuth,
    );

    return isAuth;
  }

  static async updateUserRole(newRole: string): Promise<void> {
    if (this.currentUser) {
      const updatedUser = { ...this.currentUser, role: newRole };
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

    return new Promise((resolve) => {
      let resolved = false;
      const timeout = setTimeout(() => {
        if (!resolved) {
          resolved = true;
          loggingService.warn('Auth: ensureSuperAdmin timeout');
          resolve();
        }
      }, 5000);

      gun
        .get('onx_admin_roles')
        .get(username)
        .once(async (roleData) => {
          if (resolved) return;
          resolved = true;
          clearTimeout(timeout);
          const decrypted =
            roleData && roleData.role
              ? await seaService.decryptSensitiveUserData(
                  roleData.role,
                  username,
                )
              : null;

          if (!roleData || decrypted !== 'superadmin') {
            const encryptedRole = await seaService.encryptSensitiveUserData(
              'superadmin',
              username,
            );

            gun
              .get('onx_admin_roles')
              .get(username)
              .put({
                role: encryptedRole || 'superadmin',
                status: 'active',
                grantedAt: new Date().toISOString(),
                grantedBy: 'system',
              });
          }
          if (
            AuthService.currentUser &&
            AuthService.currentUser.username === 'roymichaels12'
          ) {
            await AuthService.updateUserRole('superadmin');
          }
          resolve();
        });
    });
  }

  static async becomeVendor(): Promise<void> {
    if (!this.currentUser) return;

    const username = this.currentUser.username;
    const encryptedRole = await seaService.encryptSensitiveUserData(
      'vendor_role',
      username,
    );

    gun
      .get('onx_admin_roles')
      .get(username)
      .put({
        role: encryptedRole || 'vendor_role',
        status: 'active',
        grantedAt: new Date().toISOString(),
        grantedBy: username,
      });

    await this.updateUserRole('vendor_role');
  }

  static async getUserRole(): Promise<string> {
    if (!this.currentUser) return 'user';
    if (this.currentUser.username === 'roymichaels12') return 'superadmin';

    return new Promise((resolve) => {
      gun
        .get('onx_admin_roles')
        .get(this.currentUser!.username)
        .once(async (roleData) => {
          if (roleData && roleData.role) {
            const decryptedRole = await seaService.decryptSensitiveUserData(
              roleData.role,
              this.currentUser!.username,
            );
            resolve(decryptedRole || roleData.role || 'user');
          } else {
            resolve('user');
          }
        });
    });
  }

  static async getKycStatus(): Promise<KYCStatus | undefined> {
    await this.initialize();
    return this.currentUser?.kycStatus;
  }

  private static startPresenceTracking() {
    if (!this.currentUser || this.userPresenceInterval) return;

    loggingService.info(
      'Auth: Starting presence tracking for:',
      this.currentUser.username,
    );

    gun
      .get('onx_users')
      .get(this.currentUser.username)
      .get('isOnline')
      .put(true);
    gun
      .get('onx_users')
      .get(this.currentUser.username)
      .get('lastSeen')
      .put(new Date().toISOString());

    this.userPresenceInterval = setInterval(async () => {
      if (this.currentUser) {
        const now = new Date().toISOString();
        gun
          .get('onx_users')
          .get(this.currentUser.username)
          .get('isOnline')
          .put(true);
        gun
          .get('onx_users')
          .get(this.currentUser.username)
          .get('lastSeen')
          .put(now);
        gun
          .get('onx_users')
          .get(this.currentUser.username)
          .get('lastActivity')
          .put(now);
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

  private static startTokenRefresh() {
    if (!this.currentUser || this.tokenRefreshInterval) return;
    this.tokenRefreshInterval = setInterval(
      () => {
        this.refreshToken().catch((err) =>
          loggingService.error('Auth: Token refresh error:', err),
        );
      },
      this.TOKEN_TTL_MS - 5 * 60 * 1000,
    );
  }

  private static stopTokenRefresh() {
    if (this.tokenRefreshInterval) {
      clearInterval(this.tokenRefreshInterval);
      this.tokenRefreshInterval = null;
      loggingService.info('Auth: Stopped token refresh');
    }
  }

  private static async refreshToken(): Promise<void> {
    if (!this.currentUser) return;
    const newToken = `token_${generateId()}`;
    const expiresAt = new Date(Date.now() + this.TOKEN_TTL_MS).toISOString();
    this.currentUser = {
      ...this.currentUser,
      token: newToken,
      tokenExpiresAt: expiresAt,
    };
    globalState.setCurrentUser(this.currentUser);
    await StorageService.set(this.key(STORAGE_KEYS.AUTH_TOKEN), newToken);
    await StorageService.set(
      this.key(STORAGE_KEYS.TOKEN_EXPIRES_AT),
      expiresAt,
    );
    await StorageService.set(
      this.key(STORAGE_KEYS.CURRENT_USER),
      this.currentUser,
    );
    loggingService.info('Auth: Token refreshed');
  }
}

// services/AuthService.ts

import { AuthUser, ApiResponse, UserRole } from '@/types';
import { StorageService, STORAGE_KEYS } from './storage';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { validateUsername, generateId } from '@/utils/helpers';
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
import { MatrixAuthService } from './matrixAuth';
import { ENV } from '@/config/environment';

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

  /** Initialize on app start */
  static async initialize(): Promise<void> {
    if (this.initPromise) return this.initPromise;
    this.initPromise = this._doInitialize();
    return this.initPromise;
  }

  private static async _doInitialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      loggingService.info('Auth: Initializing auth service...');
      // slight delay to batch any startup writes
      await new Promise((r) => setTimeout(r, 100));

      // restore last-tenant
      const lastTenant = await StorageService.get<string>(
        STORAGE_KEYS.LAST_TENANT,
      );
      if (lastTenant) TenantService.setCurrentTenantId(lastTenant);

      // restore user + token
      const storedUser = await StorageService.get<AuthUser>(
        this.key(STORAGE_KEYS.CURRENT_USER),
      );
      const storedToken = await StorageService.get<string>(
        this.key(STORAGE_KEYS.AUTH_TOKEN),
      );
      const storedExpiry = await StorageService.get<string>(
        this.key(STORAGE_KEYS.TOKEN_EXPIRES_AT),
      );

      if (storedUser && storedToken) {
        // re-authenticate SEA if we have saved password
        let pw: string | null = null;
        try {
          pw = await SecureStore.getItemAsync(
            'user_password_' + storedUser.username,
          );
        } catch {
          pw = await AsyncStorage.getItem(
            'user_password_' + storedUser.username,
          );
        }
        if (pw) await seaService.authenticateUser(storedUser.username, pw);

        // ensure superadmin, then load role, kyc, reputation
        await this.ensureSuperAdmin(storedUser.username);
        const role = await this.loadUserRoleFromGun(storedUser.username);
        const kyc = await this.loadKycStatus(storedUser.username);
        const rep = await ReputationService.calculateReputation(
          storedUser.username,
        );

        const userWithRole: AuthUser = {
          ...storedUser,
          role,
          tenantId: TenantService.getCurrentTenantId(),
          kycStatus: kyc.status || undefined,
          kycVerificationId: kyc.verificationId,
          kycExpiresAt: kyc.expiresAt,
          reputationScore: rep.overallScore,
          tokenExpiresAt: storedExpiry,
        };

        this.currentUser = userWithRole;
        globalState.setCurrentUser(userWithRole);

        this.startPresenceTracking();
        this.startTokenRefresh();
        // if token expired, refresh it immediately
        if (!storedExpiry || new Date(storedExpiry).getTime() <= Date.now()) {
          await this.refreshToken();
        }

        loggingService.info(
          'Auth: Session restored for',
          userWithRole.username,
        );
      } else {
        this.currentUser = null;
        globalState.setCurrentUser(null);
        loggingService.info('Auth: No existing session found');
      }
    } catch (err) {
      loggingService.error('Auth: Error initializing:', err);
      this.currentUser = null;
      globalState.setCurrentUser(null);
    }

    this.isInitialized = true;
    loggingService.info('Auth: Initialization complete');
  }

  /**
   * Load a true `UserRole` from Gun, with a fallback superadmin hack
   */
  private static async loadUserRoleFromGun(
    username: string,
  ): Promise<UserRole> {
    if (username === 'roymichaels12') {
      return 'superadmin';
    }
    const roleData = await onceWithTimeout<any>(
      gun.get('onx_admin_roles').get(username),
      5000,
    );
    if (roleData?.role) {
      const dec = await seaService.decryptSensitiveUserData(
        roleData.role,
        username,
      );
      return (dec || roleData.role) as UserRole;
    }
    return 'user';
  }

  private static async loadKycStatus(username: string): Promise<{
    status: KYCStatus | null;
    verificationId?: string;
    expiresAt?: string;
  }> {
    const rec = await KYCService.getVerificationStatus(username);
    return {
      status: rec?.status ?? null,
      verificationId: rec?.id,
      expiresAt: rec?.expiresAt,
    };
  }

  /**
   * Log a user in
   */
  static async login(
    username: string,
    password: string,
  ): Promise<ApiResponse<AuthUser>> {
    try {
      loggingService.info('Auth: Attempting login for:', username);

      if (!this.loginLimiter.isAllowed(username)) {
        return {
          success: false,
          error: 'Too many login attempts. Please try again later.',
        };
      }

      if (!validateUsername(username)) {
        return { success: false, error: 'Invalid username format' };
      }
      if (password.length < 6) {
        return {
          success: false,
          error: 'Password must be at least 6 characters',
        };
      }

      if (ENV.USE_MATRIX_AUTH) {
        try {
          const resp = await MatrixAuthService.login(username, password);
          const authUser: AuthUser = {
            id: resp.user_id,
            username: resp.user_id,
            fullName: username,
            token: resp.access_token,
          };
          await StorageService.set(
            this.key(STORAGE_KEYS.AUTH_TOKEN),
            authUser.token,
          );
          await StorageService.set(
            this.key(STORAGE_KEYS.CURRENT_USER),
            authUser,
          );
          this.currentUser = authUser;
          globalState.setCurrentUser(authUser);
          return { success: true, data: authUser };
        } catch (err) {
          loggingService.error('Matrix login failed:', err);
          return { success: false, error: 'Login failed' };
        }
      }

      const userRef = gun.get('onx_users').get(username);
      await databaseService.sanitizeLegacyPassword(username);
      const authRef = gun.get('onx_auth').get(username);

      return new Promise<ApiResponse<AuthUser>>((resolve) => {
        let done = false;
        const to = setTimeout(() => {
          if (!done) {
            done = true;
            resolve({
              success: false,
              error: 'Invalid username or password',
            });
          }
        }, 5000);

        Promise.all<[any, any]>([
          new Promise<any>((res) => userRef.once((d: any) => res(d))),
          new Promise<any>((res) => authRef.once((d: any) => res(d))),
        ]).then(async ([userData, authData]) => {
          if (done) return;
          done = true;
          clearTimeout(to);

          if (
            !userData?.username ||
            !userData?.fullName ||
            !authData?.passwordHash
          ) {
            return resolve({
              success: false,
              error: 'Invalid username or password',
            });
          }

          const ok = await verifyPassword(password, authData.passwordHash);
          if (!ok) {
            return resolve({
              success: false,
              error: 'Invalid username or password',
            });
          }

          // credentials valid ⇒ initialize SEA
          await seaService.authenticateUser(username, password);
          await seaService.storePublicKey(username);

          const [_, role, kyc] = await Promise.all([
            this.ensureSuperAdmin(username),
            this.loadUserRoleFromGun(username),
            this.loadKycStatus(username),
          ]);
          if (kyc.status === 'banned') {
            return resolve({ success: false, error: 'Account banned' });
          }
          const rep = await ReputationService.calculateReputation(username);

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
            role,
            kycStatus: kyc.status || 'unverified',
            kycLevel: (kyc as any).verificationLevel || 0,
            kycExpiresAt: kyc.expiresAt,
            reputationScore: rep.overallScore,
          };

          // persist to storage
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
          } catch {
            await AsyncStorage.setItem('user_password_' + username, password);
          }

          this.currentUser = authUser;
          globalState.setCurrentUser(authUser);
          this.startPresenceTracking();
          this.startTokenRefresh();
          await DeviceService.registerDevice(username);
          eventEmitter.emit('userLoggedIn', authUser);

          loggingService.info('Auth: Login successful for', username);
          resolve({ success: true, data: authUser });
        });
      });
    } catch (err) {
      loggingService.error('AuthService.login failed:', err);
      return {
        success: false,
        error: 'Login failed. Please try again.',
      };
    }
  }

  /**
   * Sign a user up
   * (Apply the same Promise<any>, UserRole typing, etc. as in login above.)
   */
  static async signup(
    username: string,
    password: string,
    fullName: string,
  ): Promise<ApiResponse<AuthUser>> {
    try {
      loggingService.info('Auth: Attempting signup for:', username);

      if (!this.signupLimiter.isAllowed(username)) {
        return {
          success: false,
          error: 'Too many signup attempts. Please try again later.',
        };
      }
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

      if (ENV.USE_MATRIX_AUTH) {
        try {
          const resp = await MatrixAuthService.register(username, password);
          const authUser: AuthUser = {
            id: resp.user_id,
            username: resp.user_id,
            fullName,
            token: resp.access_token,
          };
          await StorageService.set(
            this.key(STORAGE_KEYS.AUTH_TOKEN),
            authUser.token,
          );
          await StorageService.set(
            this.key(STORAGE_KEYS.CURRENT_USER),
            authUser,
          );
          this.currentUser = authUser;
          globalState.setCurrentUser(authUser);
          return { success: true, data: authUser };
        } catch (err) {
          loggingService.error('Matrix signup failed:', err);
          return { success: false, error: 'Signup failed. Please try again.' };
        }
      }

      const userRef = gun.get('onx_users').get(username);
      const authRef = gun.get('onx_auth').get(username);
      await databaseService.sanitizeLegacyPassword(username);

      return new Promise<ApiResponse<AuthUser>>((resolve) => {
        let done = false;
        let to: NodeJS.Timeout;

        const finish = (resp: ApiResponse<AuthUser>) => {
          if (!done) {
            done = true;
            clearTimeout(to);
            resolve(resp);
          }
        };

        to = setTimeout(() => {
          finish({ success: false, error: 'Signup timed out. Try again.' });
        }, 8000);

        Promise.all<[any, any]>([
          new Promise<any>((res) => userRef.once((d: any) => res(d))),
          new Promise<any>((res) => authRef.once((d: any) => res(d))),
        ]).then(async ([existingUser, existingAuth]) => {
          if (done) return;

          if (existingUser?.username && existingAuth?.passwordHash) {
            return finish({
              success: false,
              error: 'Username already exists',
            });
          }

          // create new user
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

          userRef.put(newUserData);
          authRef.put({ passwordHash: hashed });

          // decide initial role
          const initialRole: UserRole =
            username === 'roymichaels12' ? 'superadmin' : 'user';
          const encRole = await seaService.encryptSensitiveUserData(
            initialRole,
            username,
          );
          const defaultRoleData = {
            role: encRole || initialRole,
            status: 'active',
            grantedAt: new Date().toISOString(),
            grantedBy: 'system',
            perm_basic_access: true,
            roleId: `role_${username}_${Date.now()}`,
            version: 1,
          };
          gun.get('onx_admin_roles').get(username).put(defaultRoleData);

          await this.ensureSuperAdmin(username);
          const kyc = await this.loadKycStatus(username);
          const repInit = await ReputationService.calculateReputation(username);

          const tenantId = TenantService.getCurrentTenantId();
          const expiresAt = new Date(
            Date.now() + this.TOKEN_TTL_MS,
          ).toISOString();

          const authUser: AuthUser = {
            id: newUserData.id,
            username,
            fullName,
            avatar: undefined,
            token: `token_${generateId()}`,
            tokenExpiresAt: expiresAt,
            tenantId,
            role: initialRole,
            kycStatus: kyc.status || 'unverified',
            kycLevel: (kyc as any).verificationLevel || 0,
            kycExpiresAt: kyc.expiresAt,
            reputationScore: repInit.overallScore,
          };

          // persist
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
          } catch {
            await AsyncStorage.setItem('user_password_' + username, password);
          }

          this.currentUser = authUser;
          globalState.setCurrentUser(authUser);
          this.startPresenceTracking();
          this.startTokenRefresh();
          await DeviceService.registerDevice(username);

          // notify admins
          gun
            .get('onx_admin_roles')
            .map()
            .once(async (rd: any, adminUser: string) => {
              if (rd?.role) {
                const dec = await seaService.decryptSensitiveUserData(
                  rd.role,
                  adminUser,
                );
                if (
                  (dec as UserRole) !== 'user' &&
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

          finish({ success: true, data: authUser });
        });
      });
    } catch (err) {
      loggingService.error('Auth: Signup error:', err);
      return { success: false, error: 'Signup failed. Please try again.' };
    }
  }

  /** Log out the current user */
  static async logout(): Promise<void> {
    const prev = this.currentUser;
    try {
      if (ENV.USE_MATRIX_AUTH) {
        await MatrixAuthService.logout();
      }
      if (this.currentUser) {
        loggingService.info('Auth: Logging out', this.currentUser.username);
        if (!ENV.USE_MATRIX_AUTH) {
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
          seaService.clearSession();
          try {
            await SecureStore.deleteItemAsync(
              'user_password_' + this.currentUser.username,
            );
          } catch {
            await AsyncStorage.removeItem(
              'user_password_' + this.currentUser.username,
            );
          }
        }
      }

      this.stopPresenceTracking();
      this.stopTokenRefresh();

      await StorageService.remove(this.key(STORAGE_KEYS.AUTH_TOKEN));
      await StorageService.remove(this.key(STORAGE_KEYS.TOKEN_EXPIRES_AT));
      await StorageService.remove(this.key(STORAGE_KEYS.CURRENT_USER));
      await StorageService.remove(STORAGE_KEYS.LAST_TENANT);

      this.currentUser = null;
      globalState.clear();
      eventEmitter.emit('userLoggedOut', prev);
      loggingService.info('Auth: Logout complete');
    } catch (err) {
      loggingService.error('Auth: Logout failed:', err);
      this.currentUser = null;
      globalState.clear();
      eventEmitter.emit('userLoggedOut', prev);
    }
  }

  static async getCurrentUser(): Promise<AuthUser | null> {
    await this.initialize();
    return this.currentUser;
  }

  static async isAuthenticated(): Promise<boolean> {
    await this.initialize();
    const user = this.currentUser;
    const token = await StorageService.get<string>(
      this.key(STORAGE_KEYS.AUTH_TOKEN),
    );
    const exp = await StorageService.get<string>(
      this.key(STORAGE_KEYS.TOKEN_EXPIRES_AT),
    );
    return !!user && !!token && !!exp && new Date(exp).getTime() > Date.now();
  }

  /** Update only the local copy of the user's role */
  static async updateUserRole(newRole: UserRole): Promise<void> {
    if (!this.currentUser) return;
    this.currentUser = { ...this.currentUser, role: newRole };
    globalState.setCurrentUser(this.currentUser);
    await StorageService.set(
      this.key(STORAGE_KEYS.CURRENT_USER),
      this.currentUser,
    );
    loggingService.info('Auth: User role updated to', newRole);
  }

  /** Ensure that our “roymichaels12” user has superadmin rights in Gun */
  private static async ensureSuperAdmin(username: string): Promise<void> {
    if (username !== 'roymichaels12') return;
    return new Promise<void>((res) => {
      let done = false;
      const timer = setTimeout(() => {
        if (!done) {
          done = true;
          loggingService.warn('Auth: ensureSuperAdmin timed out');
          res();
        }
      }, 2000);

      gun
        .get('onx_admin_roles')
        .get(username)
        .once(async (rd: any) => {
          if (done) return;
          done = true;
          clearTimeout(timer);

          const dec = rd?.role
            ? await seaService.decryptSensitiveUserData(rd.role, username)
            : null;
          if (dec !== 'superadmin') {
            const enc = await seaService.encryptSensitiveUserData(
              'superadmin',
              username,
            );
            gun
              .get('onx_admin_roles')
              .get(username)
              .put({
                role: enc || 'superadmin',
                status: 'active',
                grantedAt: new Date().toISOString(),
                grantedBy: 'system',
              });
          }
          if (this.currentUser?.username === username) {
            await this.updateUserRole('superadmin');
          }
          res();
        });
    });
  }

  /** Keep “online” flags alive */
  private static startPresenceTracking() {
    if (!this.currentUser || this.userPresenceInterval) return;
    this.userPresenceInterval = setInterval(async () => {
      const u = this.currentUser!;
      const now = new Date().toISOString();
      gun.get('onx_users').get(u.username).get('isOnline').put(true);
      gun.get('onx_users').get(u.username).get('lastSeen').put(now);
      gun.get('onx_users').get(u.username).get('lastActivity').put(now);
      await ReputationService.calculateReputation(u.username);
    }, 30_000);
  }

  private static stopPresenceTracking() {
    if (this.userPresenceInterval) {
      clearInterval(this.userPresenceInterval);
      this.userPresenceInterval = null;
    }
  }

  private static startTokenRefresh() {
    if (!this.currentUser || this.tokenRefreshInterval) return;
    this.tokenRefreshInterval = setInterval(
      () => {
        this.refreshToken().catch((e) =>
          loggingService.error('Auth: Token refresh error', e),
        );
      },
      this.TOKEN_TTL_MS - 5 * 60_000,
    );
  }

  private static stopTokenRefresh() {
    if (this.tokenRefreshInterval) {
      clearInterval(this.tokenRefreshInterval);
      this.tokenRefreshInterval = null;
    }
  }

  private static async refreshToken(): Promise<void> {
    if (!this.currentUser) return;
    const newTok = `token_${generateId()}`;
    const exp = new Date(Date.now() + this.TOKEN_TTL_MS).toISOString();
    this.currentUser = {
      ...this.currentUser,
      token: newTok,
      tokenExpiresAt: exp,
    };
    globalState.setCurrentUser(this.currentUser);
    await StorageService.set(this.key(STORAGE_KEYS.AUTH_TOKEN), newTok);
    await StorageService.set(this.key(STORAGE_KEYS.TOKEN_EXPIRES_AT), exp);
    loggingService.info('Auth: Token refreshed');
  }
}

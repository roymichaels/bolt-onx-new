import { AuthService } from '../auth';
import { __resetStore, gun } from '../test-utils/mockGun';
import {
  StorageService,
  STORAGE_KEYS,
  __resetStorage,
} from '../test-utils/mockStorage';
import { __resetStore as __resetSecureStore } from '../test-utils/mockSecureStore';
// eslint-disable-next-line import/no-unresolved
import { jest } from '@jest/globals';

// --- Imports after mocks ---
import { AuthService } from '../auth';
import { globalState } from '../globalState';
import { StorageService, STORAGE_KEYS } from '../storage';

jest.mock('../gun', () => require('../test-utils/mockGun'));
jest.mock('../storage', () => require('../test-utils/mockStorage'));
jest.mock('expo-secure-store', () => require('../test-utils/mockSecureStore'));
jest.mock('../database/DatabaseService', () => ({
  databaseService: { sanitizeLegacyPassword: jest.fn(() => Promise.resolve()) },
}));
jest.mock('../sea', () => ({
  seaService: {
    authenticateUser: jest.fn(() => Promise.resolve(true)),
    storePublicKey: jest.fn(() => Promise.resolve()),
    initializeUser: jest.fn(() => Promise.resolve(true)),
    encryptSensitiveUserData: jest.fn(async (d: any) => d),
    decryptSensitiveUserData: jest.fn(async (d: any) => d),
    clearSession: jest.fn(),
  },
}));
jest.mock('../notifications/NotificationService', () => ({
  NotificationService: { create: jest.fn() },
}));
jest.mock('../../utils/security', () => ({
  hashPassword: jest.fn(async (p: string) => 'hash-' + p),
  verifyPassword: jest.fn(async () => true),
}));
jest.mock('../../utils/helpers', () => ({
  generateId: jest.fn(() => 'id123'),
  validateUsername: jest.requireActual('../../utils/helpers').validateUsername,
  isAdminOrAbove: jest.fn(() => true),
}));

beforeEach(() => {
  __resetStore();
  __resetStorage();
  __resetSecureStore();
  jest.clearAllMocks();
});

describe('AuthService', () => {
  it('rejects invalid username on login', async () => {
    const res = await AuthService.login('ab', 'password');
    expect(res.success).toBe(false);
  });

  it('rejects short password on signup', async () => {
    const res = await AuthService.signup('validuser', '123', 'Name');
    expect(res.success).toBe(false);
  });

  it('logs in with valid credentials', async () => {
    // prepare stored user
    gun
      .get('onx_users')
      .get('john')
      .put({ id: 'u1', username: 'john', fullName: 'John Doe' });
    gun.get('onx_auth').get('john').put({ passwordHash: 'hash-pass' });
    const res = await AuthService.login('john', 'secret1');
    expect(res.success).toBe(true);
    expect(StorageService.set).toHaveBeenCalledWith(
      expect.stringContaining(STORAGE_KEYS.AUTH_TOKEN),
      expect.any(String),
    );
    expect(StorageService.set).toHaveBeenCalledWith(
      expect.stringContaining(STORAGE_KEYS.TOKEN_EXPIRES_AT),
      expect.any(String),
    );
  });

  it('signs up new user', async () => {
    const res = await AuthService.signup('newuser', 'secret1', 'New User');
    expect(res.success).toBe(true);
    expect(StorageService.set).toHaveBeenCalledWith(
      expect.stringContaining(STORAGE_KEYS.CURRENT_USER),
      expect.objectContaining({ username: 'newuser' }),
    );
    expect(StorageService.set).toHaveBeenCalledWith(
      expect.stringContaining(STORAGE_KEYS.TOKEN_EXPIRES_AT),
      expect.any(String),
    );
  });
});

// --- Mocks ---
const mockStorage: Record<string, any> = {};

jest.mock('../storage', () => ({
  StorageService: {
    set: jest.fn(async (k: string, v: any) => {
      mockStorage[k] = v;
    }),
    get: jest.fn(async (k: string) => mockStorage[k] ?? null),
    remove: jest.fn(async (k: string) => {
      delete mockStorage[k];
    }),
    clear: jest.fn(async () => {
      Object.keys(mockStorage).forEach((k) => delete mockStorage[k]);
    }),
  },
  STORAGE_KEYS: {
    AUTH_TOKEN: 'auth_token',
    TOKEN_EXPIRES_AT: 'auth_token_expires',
    CURRENT_USER: 'current_user',
  },
}));

jest.mock('../database/DatabaseService', () => ({
  databaseService: {
    sanitizeLegacyPassword: async () => undefined,
  },
}));

jest.mock('../sea', () => ({
  seaService: {
    authenticateUser: async () => true,
    initializeUser: async () => true,
    storePublicKey: async () => undefined,
    encryptSensitiveUserData: async (d: string) => `enc_${d}`,
    decryptSensitiveUserData: async () => 'superadmin',
    clearSession: jest.fn(),
  },
}));

jest.mock('../notifications/NotificationService', () => ({
  NotificationService: {
    create: async () => null,
  },
}));

jest.mock('@/utils/security', () => ({
  hashPassword: jest.fn(async (p: string) => `hashed_${p}`),
  verifyPassword: jest.fn(async (p: string, h: string) => h === `hashed_${p}`),
}));

// Simple in-memory Gun.js mock
const gunStore: Record<string, any> = {};
function pathKey(path: string[]) {
  return path.join('/');
}
function node(path: string[]) {
  return {
    get(key: string) {
      return node([...path, key]);
    },
    once(cb: (data: any) => void) {
      cb(gunStore[pathKey(path)]);
    },
    put(data: any) {
      const key = pathKey(path);
      gunStore[key] =
        typeof data === 'object' && data !== null
          ? { ...(gunStore[key] || {}), ...data }
          : data;
      if (path.length > 1) {
        const parentKey = pathKey(path.slice(0, -1));
        const last = path[path.length - 1];
        const parent = gunStore[parentKey] || {};
        parent[last] = gunStore[key];
        gunStore[parentKey] = parent;
      }
    },
    map() {
      return {
        once(cb: (data: any, id: string) => void) {
          const prefix = pathKey(path);
          const prefixLen = prefix.length;
          Object.keys(gunStore)
            .filter((k) => k.startsWith(prefix) && k.length > prefixLen)
            .forEach((k) => {
              const rest = k.slice(prefixLen + 1);
              const id = rest.split('/')[0];
              cb(gunStore[`${prefix}/${id}`], id);
            });
        },
      };
    },
  };
}
jest.mock('../gun', () => ({
  gun: { get: (key: string) => node([key]) },
  __store: gunStore,
  __reset: () => {
    Object.keys(gunStore).forEach((k) => delete gunStore[k]);
  },
}));
const gunModule = require('../gun');
const gunMock = gunModule.gun;
const resetGun = gunModule.__reset;

const { databaseService } = require('../database/DatabaseService');

describe('AuthService', () => {
  beforeEach(() => {
    resetGun();
    globalState.clear();
    Object.keys(mockStorage).forEach((k) => delete mockStorage[k]);
    __resetSecureStore();
    jest.clearAllMocks();
    AuthService.__resetRateLimiters();
  });

  it('signs up a new user', async () => {
    const res = await AuthService.signup('alice', 'password', 'Alice');
    expect(res.success).toBe(true);
    expect(res.data?.username).toBe('alice');

    const userKey = Object.keys(mockStorage).find((k) =>
      k.includes(STORAGE_KEYS.CURRENT_USER),
    )!;
    const storedUser = await StorageService.get(userKey as any);
    expect((storedUser as any)?.username).toBe('alice');
    expect(globalState.getCurrentUser()?.username).toBe('alice');
  });

  it('logs in an existing user', async () => {
    // prepare gun data
    gunMock
      .get('onx_users')
      .get('bob')
      .put({ id: '1', username: 'bob', fullName: 'Bob' });
    gunMock.get('onx_auth').get('bob').put({ passwordHash: 'hashed_secret' });

    const res = await AuthService.login('bob', 'secret');
    expect(res.success).toBe(true);
    expect(res.data?.username).toBe('bob');
    expect(globalState.getCurrentUser()?.username).toBe('bob');
    const tokenKey = Object.keys(mockStorage).find((k) =>
      k.includes(STORAGE_KEYS.AUTH_TOKEN),
    )!;
    expect(await StorageService.get(tokenKey)).toBeDefined();
  });

  it('fails login when user data is incomplete', async () => {
    gunMock
      .get('onx_users')
      .get('incomplete')
      .put({ id: '2', username: 'incomplete' });
    gunMock
      .get('onx_auth')
      .get('incomplete')
      .put({ passwordHash: 'hashed_secret' });

    const res = await AuthService.login('incomplete', 'secret');
    expect(res).toEqual({
      success: false,
      error: 'Unable to retrieve account information',
    });
  });

  it('logs out a user', async () => {
    // sign up then logout
    await AuthService.signup('carol', 'pass123', 'Carol');
    await AuthService.logout();
    const logoutTokenKey = Object.keys(mockStorage).find((k) =>
      k.includes(STORAGE_KEYS.AUTH_TOKEN),
    )!;
    const token = await StorageService.get(logoutTokenKey);
    expect(token).toBeNull();
    expect(globalState.getCurrentUser()).toBeNull();
  });

  it('blocks login after too many attempts', async () => {
    gunMock
      .get('onx_users')
      .get('dave')
      .put({ id: '4', username: 'dave', fullName: 'Dave' });
    gunMock.get('onx_auth').get('dave').put({ passwordHash: 'hashed_secret' });

    await AuthService.login('dave', 'secret');
    await AuthService.login('dave', 'secret');
    await AuthService.login('dave', 'secret');
    const res = await AuthService.login('dave', 'secret');
    expect(res.success).toBe(false);
  });

  it('restores session from storage on initialize', async () => {
    const user = { id: '10', username: 'erin', fullName: 'Erin', token: 't' };
    await StorageService.set(
      `${STORAGE_KEYS.CURRENT_USER}_default`,
      user as any,
    );
    await StorageService.set(`${STORAGE_KEYS.AUTH_TOKEN}_default`, 't');
    await StorageService.set(STORAGE_KEYS.LAST_TENANT, 'default');

    await AuthService.initialize();

    const current = await AuthService.getCurrentUser();
    expect(current?.username).toBe('erin');
    expect(globalState.getCurrentUser()?.username).toBe('erin');
  });

  it('clears session when token missing', async () => {
    const user = { id: '11', username: 'frank', fullName: 'Frank', token: 'z' };
    await StorageService.set(
      `${STORAGE_KEYS.CURRENT_USER}_default`,
      user as any,
    );
    await StorageService.set(STORAGE_KEYS.LAST_TENANT, 'default');

    await AuthService.initialize();

    expect(await AuthService.getCurrentUser()).toBeNull();
    expect(globalState.getCurrentUser()).toBeNull();
  });
});

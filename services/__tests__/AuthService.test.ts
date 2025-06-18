import { jest } from '@jest/globals';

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
      Object.keys(mockStorage).forEach(k => delete mockStorage[k]);
    }),
  },
  STORAGE_KEYS: {
    AUTH_TOKEN: 'auth_token',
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
      gunStore[key] = typeof data === 'object' && data !== null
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
            .filter(k => k.startsWith(prefix) && k.length > prefixLen)
            .forEach(k => {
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
    Object.keys(gunStore).forEach(k => delete gunStore[k]);
  },
}));

// --- Imports after mocks ---
import { AuthService } from '../auth';
import { globalState } from '../globalState';
import { StorageService, STORAGE_KEYS } from '../storage';
const gunModule = require('../gun');
const gunMock = gunModule.gun;
const resetGun = gunModule.__reset;

const { databaseService } = require('../database/DatabaseService');

describe('AuthService', () => {
  beforeEach(() => {
    resetGun();
    globalState.clear();
    Object.keys(mockStorage).forEach(k => delete mockStorage[k]);
    jest.clearAllMocks();
  });

  it('signs up a new user', async () => {
    const res = await AuthService.signup('alice', 'password', 'Alice');
    expect(res.success).toBe(true);
    expect(res.data?.username).toBe('alice');

    const storedUser = await StorageService.get(STORAGE_KEYS.CURRENT_USER as any);
    expect((storedUser as any)?.username).toBe('alice');
    expect(globalState.getCurrentUser()?.username).toBe('alice');
  });

  it('logs in an existing user', async () => {
    // prepare gun data
    gunMock.get('onx_users').get('bob').put({ id: '1', username: 'bob', fullName: 'Bob' });
    gunMock.get('onx_auth').get('bob').put({ passwordHash: 'hashed_secret' });

    const res = await AuthService.login('bob', 'secret');
    expect(res.success).toBe(true);
    expect(res.data?.username).toBe('bob');
    expect(globalState.getCurrentUser()?.username).toBe('bob');
    expect(await StorageService.get(STORAGE_KEYS.AUTH_TOKEN)).toBeDefined();
  });

  it('logs out a user', async () => {
    // sign up then logout
    await AuthService.signup('carol', 'pass123', 'Carol');
    await AuthService.logout();
    const token = await StorageService.get(STORAGE_KEYS.AUTH_TOKEN);
    expect(token).toBeNull();
    expect(globalState.getCurrentUser()).toBeNull();
  });
});


import { AuthService } from '../auth';
import { __resetStore, gun } from '../test-utils/mockGun';
import { StorageService, STORAGE_KEYS, __resetStorage } from '../test-utils/mockStorage';

jest.mock('../gun', () => require('../test-utils/mockGun'));
jest.mock('../storage', () => require('../test-utils/mockStorage'));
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
    gun.get('onx_users').get('john').put({ id: 'u1', username: 'john', fullName: 'John Doe' });
    gun.get('onx_auth').get('john').put({ passwordHash: 'hash-pass' });
    const res = await AuthService.login('john', 'secret1');
    expect(res.success).toBe(true);
    expect(StorageService.set).toHaveBeenCalledWith(STORAGE_KEYS.AUTH_TOKEN, expect.any(String));
  });

  it('signs up new user', async () => {
    const res = await AuthService.signup('newuser', 'secret1', 'New User');
    expect(res.success).toBe(true);
    expect(StorageService.set).toHaveBeenCalledWith(STORAGE_KEYS.CURRENT_USER, expect.objectContaining({ username: 'newuser' }));
  });
});

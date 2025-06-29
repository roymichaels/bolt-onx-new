import { jest } from '@jest/globals';
import { AuthService } from '../auth';
import { globalState } from '../globalState';
import { StorageService, STORAGE_KEYS } from '../storage';

jest.mock('../matrixAuth', () => ({
  MatrixAuthService: {
    login: jest.fn(async (u: string, p: string) => ({ user_id: u, access_token: 'tok_'+p })),
    register: jest.fn(async (u: string, p: string) => ({ user_id: u, access_token: 'tok_'+p })),
    logout: jest.fn(async () => undefined),
  },
}));
jest.mock('../storage', () => require('../test-utils/mockStorage'));

beforeEach(() => {
  require('../test-utils/mockStorage').__resetStorage();
  globalState.clear();
  AuthService.__resetRateLimiters();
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

  it('logs in with Matrix service', async () => {
    const res = await AuthService.login('john', 'pass123');
    expect(res.success).toBe(true);
    expect(res.data?.username).toBe('john');
    const data = require('../test-utils/mockStorage').__storageData;
    const tokenKey = Object.keys(data).find(k => k.includes(STORAGE_KEYS.AUTH_TOKEN))!;
    expect(await StorageService.get(tokenKey)).toBe('tok_pass123');
    expect(globalState.getCurrentUser()?.username).toBe('john');
  });

  it('signs up new user', async () => {
    const res = await AuthService.signup('newuser', 'pass123', 'New User');
    expect(res.success).toBe(true);
    expect(globalState.getCurrentUser()?.username).toBe('newuser');
  });

  it('logs out a user', async () => {
    await AuthService.login('alice', 'secret');
    await AuthService.logout();
    expect(globalState.getCurrentUser()).toBeNull();
    const store = require('../test-utils/mockStorage').__storageData;
    const tokenKey = Object.keys(store).find(k => k.includes(STORAGE_KEYS.AUTH_TOKEN));
    expect(tokenKey && store[tokenKey]).toBeUndefined();
  });

  it('blocks login after too many attempts', async () => {
    await AuthService.login('dave', 'secret');
    await AuthService.login('dave', 'secret');
    await AuthService.login('dave', 'secret');
    const res = await AuthService.login('dave', 'secret');
    expect(res.success).toBe(false);
  });
});

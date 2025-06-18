import { jest } from '@jest/globals';

// Use mock gun and storage for deterministic state
jest.mock('../gun', () => require('../test-utils/mockGun'));
jest.mock('../storage', () => require('../test-utils/mockStorage'));
jest.mock('../database/DatabaseService', () => ({
  databaseService: { sanitizeLegacyPassword: jest.fn(() => Promise.resolve()) },
}));
// Simplified SEA mocks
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
// Disable push notifications
jest.mock('../../config/environment', () => ({ ENV: { WEB_PUSH_PUBLIC_KEY: '' } }));
// Security helpers
jest.mock('../../utils/security', () => ({
  hashPassword: jest.fn(async (p: string) => `hash_${p}`),
  verifyPassword: jest.fn(async () => true),
}));
jest.mock("../logging/LoggingService", () => ({ loggingService: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() } }));
import { AuthService } from '../auth';
import { PostsService } from '../posts/PostsService';
import { NotificationService } from '../notifications/NotificationService';
import { globalState } from '../globalState';
import { __resetStore, gun } from '../test-utils/mockGun';
import { __resetStorage } from '../test-utils/mockStorage';

beforeEach(() => {
  __resetStore();
  __resetStorage();
  globalState.clear();
  AuthService.__resetRateLimiters();
  jest.clearAllMocks();
});

describe('integration flow', () => {
  it('handles signup, post creation and notification delivery', async () => {
    // admin user signs up first
    const adminRes = await AuthService.signup('admin1', 'pass123', 'Admin One');
    expect(adminRes.success).toBe(true);
    expect(globalState.getCurrentUser()?.username).toBe('admin1');

    // mark as admin so later signups trigger notifications
    gun.get('onx_admin_roles').get('admin1').put({ role: 'admin' });

    // create a post by admin1
    const post = await PostsService.createPost({
      userId: 'admin1',
      username: 'admin1',
      fullName: 'Admin One',
      content: 'Hello world',
      role: 'admin',
    });
    expect(post.content).toBe('Hello world');

    // another user signs up which should notify admin1
    const bobRes = await AuthService.signup('bob', 'secret1', 'Bob');
    expect(bobRes.success).toBe(true);
    expect(globalState.getCurrentUser()?.username).toBe('bob');

    await new Promise(res => setTimeout(res, 600));
    let notifs = await NotificationService.getAll('admin1');
    expect(notifs.length).toBe(1);
    expect(notifs[0].type).toBe('signup');

    // bob likes admin1's post
    await PostsService.likePost(post.id, 'bob');
    await new Promise(res => setTimeout(res, 600));
    notifs = await NotificationService.getAll('admin1');
    expect(notifs.length).toBe(2);
    expect(notifs.some(n => n.type === 'like' && n.relatedId === post.id)).toBe(true);
  });
});

import { BotService } from '../bots/BotService';
import { __resetStore, __getStore } from '../test-utils/mockGun';

jest.mock('../gun', () => require('../test-utils/mockGun'));
jest.mock('../posts/PostsService', () => ({
  PostsService: {
    createPost: jest.fn(async () => ({ id: 'p1', content: 'c' })),
  },
}));
jest.mock('../logging', () => ({
  loggingService: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

beforeEach(() => {
  __resetStore();
  (
    require('../posts/PostsService').PostsService.createPost as jest.Mock
  ).mockClear();
});

describe('BotService', () => {
  it('registers and authenticates bot', async () => {
    const bot = await BotService.register('testBot', ['post:create']);
    const auth = await BotService.authenticate(bot.token);
    expect(auth?.name).toBe('testBot');
    const store = __getStore();
    expect(store['onx_bot_tokens'][bot.token].name).toBe('testBot');
  });

  it('posts when allowed', async () => {
    const bot = await BotService.register('poster', ['post:create']);
    const ok = await BotService.post(bot.token, 'hello');
    expect(ok).toBe(true);
    expect(
      require('../posts/PostsService').PostsService.createPost
    ).toHaveBeenCalled();
  });

  it('rejects post without permission', async () => {
    const bot = await BotService.register('noposter', []);
    const ok = await BotService.post(bot.token, 'hi');
    expect(ok).toBe(false);
  });
});

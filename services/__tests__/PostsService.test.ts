import { PostsService } from '../posts/PostsService';
import { __resetStore, __getStore } from '../test-utils/mockGun';
import { eventEmitter } from '../../utils';

jest.mock('../gun', () => require('../test-utils/mockGun'));
jest.mock("../logging/LoggingService", () => ({ loggingService: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() } }));

beforeEach(() => {
  __resetStore();
});

describe('PostsService', () => {
  it('creates a post and emits event', async () => {
    let emitted: any = null;
    const unsub = eventEmitter.on('postCreated', p => { emitted = p; });

    const post = await PostsService.createPost({
      userId: 'alice',
      username: 'alice',
      fullName: 'Alice',
      content: 'Hello world',
      role: 'admin'
    });

    unsub();

    expect(post.content).toBe('Hello world');
    expect(emitted?.id).toBe(post.id);
    const store = __getStore();
    expect(store['onx_default_posts'][post.id].content).toBe('Hello world');
  });

  it('throws when user is unauthorized', async () => {
    await expect(PostsService.createPost({
      userId: 'bob',
      username: 'bob',
      fullName: 'Bob',
      content: 'Hi',
      role: 'user'
    })).rejects.toThrow('Unauthorized');
  });
});

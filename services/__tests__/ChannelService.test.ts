import { ChannelService } from '../channels/ChannelService';
import { __resetStore } from '../test-utils/mockGun';

jest.mock('../gun', () => require('../test-utils/mockGun'));

beforeEach(() => {
  __resetStore();
});

describe('ChannelService', () => {
  it('only admins can post in broadcast channels', async () => {
    const channel = await ChannelService.createChannel({
      name: 'News',
      members: ['alice', 'bob'],
      admins: ['alice'],
      createdBy: 'alice',
      isBroadcast: true,
    });

    await expect(
      ChannelService.postMessage(channel.id, {
        userId: 'bob',
        userName: 'Bob',
        role: 'user',
        text: 'hi',
      }),
    ).rejects.toThrow('Unauthorized');

    const post = await ChannelService.postMessage(channel.id, {
      userId: 'alice',
      userName: 'Alice',
      role: 'admin',
      text: 'hello',
    });

    expect(post.text).toBe('hello');
  });

  it('followers receive new posts via listener', async () => {
    const channel = await ChannelService.createChannel({
      name: 'Updates',
      members: ['alice', 'bob'],
      admins: ['alice'],
      createdBy: 'alice',
      isBroadcast: true,
    });
    let received: any = null;
    const off = ChannelService.onChannelPost(channel.id, (p) => {
      received = p;
    });
    await ChannelService.postMessage(channel.id, {
      userId: 'alice',
      userName: 'Alice',
      role: 'admin',
      text: 'welcome',
    });
    off();
    expect(received?.text).toBe('welcome');
  });
});

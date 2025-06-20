import { MessageService } from '../messages/MessageService';
import { __resetStore, gun } from '../test-utils/mockGun';

jest.mock('../gun', () => require('../test-utils/mockGun'));

beforeEach(() => {
  __resetStore();
});

describe('MessageService reactions', () => {
  it('adds and removes reactions', async () => {
    await MessageService.addReaction('m1', 'alice', '👍');
    let reactions = await MessageService.getReactions('m1');
    expect(reactions['👍']).toEqual(['alice']);

    await MessageService.removeReaction('m1', 'alice', '👍');
    reactions = await MessageService.getReactions('m1');
    expect(reactions['👍'] || []).toEqual([]);
  });
});

describe('MessageService threads', () => {
  it('fetches messages in a thread', async () => {
    gun.get('onx_chats').get('chat1').get('m1').put({ sender: 'a', timestamp: '1', chatId: 'chat1' });
    gun.get('onx_chats').get('chat1').get('m2').put({ sender: 'b', timestamp: '2', chatId: 'chat1', replyTo: 'm1', threadId: 'm1' });
    gun.get('onx_chats').get('chat1').get('m3').put({ sender: 'c', timestamp: '3', chatId: 'chat1' });

    const thread = await MessageService.getThread('chat1', 'm1');
    const ids = thread.map(m => m.id);
    expect(ids).toEqual(expect.arrayContaining(['m1', 'm2']));
    expect(ids).not.toContain('m3');
  });
});

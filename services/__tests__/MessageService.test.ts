import { MessageService } from '../messages/MessageService';

import { __resetStore, __getStore } from '../test-utils/mockGun';


jest.mock('../gun', () => require('../test-utils/mockGun'));

beforeEach(() => {
  __resetStore();
});

jest.mock('../gun', () => require('../test-utils/mockGun'));

import { MessageService } from '../messages/MessageService';
import { __getStore, __resetStore } from '../test-utils/mockGun';

describe('MessageService', () => {
  beforeEach(() => {
    __resetStore();
  });

  it('serializes contact card and stores message', async () => {
    await MessageService.sendContactMessage('chat1', 'alice', 'Alice', {
      name: 'Bob',
      phone: '123',
    });
    const store = __getStore();
    const msgs = Object.values(store['onx_chats']['chat1']);
    expect(msgs.length).toBe(1);
    const msg: any = msgs[0];
    expect(msg.type).toBe('contact');
    expect(JSON.parse(msg.text)).toEqual({ name: 'Bob', phone: '123' });

describe('MessageService', () => {
  it('pins and unpins message', async () => {
    await MessageService.pinMessage('chat1', 'msg1');
    let store = __getStore();
    expect(store.onx_pinned_messages.chat1.msg1).toBe(true);

    await MessageService.unpinMessage('chat1', 'msg1');
    store = __getStore();
    expect(store.onx_pinned_messages.chat1.msg1).toBeNull();
  });

  it('stars and unstars message', async () => {
    await MessageService.starMessage('user1', 'msg1');
    let store = __getStore();
    expect(store.onx_starred_messages.user1.msg1).toBe(true);

    await MessageService.unstarMessage('user1', 'msg1');
    store = __getStore();
    expect(store.onx_starred_messages.user1.msg1).toBeNull();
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

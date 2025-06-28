import { MessageService } from '../messages/MessageService';
import {
  StorageService,
  STORAGE_KEYS,
  __resetStorage,
} from '../test-utils/mockStorage';
import { __getStore, __resetStore } from '../test-utils/mockGun';
import { __resetFeeds, __getFeeds } from '../test-utils/mockOrbitDb';

jest.mock('../gun', () => require('../test-utils/mockGun'));
jest.mock('../storage', () => require('../test-utils/mockStorage'));
jest.mock('../orbitdb', () => require('../test-utils/mockOrbitDb'));

beforeEach(() => {
  __resetStorage();
  __resetStore();
  __resetFeeds();
});

describe('MessageService', () => {
  it('searches cached messages', async () => {
    await StorageService.set(STORAGE_KEYS.MESSAGES_CACHE, {
      chat1: [
        {
          id: '1',
          content: 'hello world',
          senderId: 'a',
          senderName: 'A',
          receiverId: 'b',
          timestamp: '1',
          chatId: 'chat1',
          type: 'text',
          isDelivered: true,
          isRead: false,
        },
      ],
      chat2: [
        {
          id: '2',
          content: 'another message',
          senderId: 'b',
          senderName: 'B',
          receiverId: 'a',
          timestamp: '2',
          chatId: 'chat2',
          type: 'text',
          isDelivered: true,
          isRead: false,
        },
      ],
    });

    const results = await MessageService.searchMessages('hello');
    expect(results.length).toBe(1);
    expect(results[0].id).toBe('1');
    expect(results[0].content).toBe('hello world');
  });

  it('sets archived status in gun', async () => {
    await MessageService.setArchivedStatus('alice', 'chat123', true);
    const store = __getStore();
    expect(store.onx_archived_chats.alice.chat123).toBe(true);
    await MessageService.setArchivedStatus('alice', 'chat123', false);
    expect(store.onx_archived_chats.alice.chat123).toBe(false);
    import { MessageService } from '../messages/MessageService';

    import { __resetStore, __getStore } from '../test-utils/mockGun';

    jest.mock('../gun', () => require('../test-utils/mockGun'));

    beforeEach(() => {
      __resetStore();
    });

    jest.mock('../gun', () => require('../test-utils/mockGun'));

    describe('MessageService', () => {
      beforeEach(() => {
        __resetStore();
      });

      it('serializes contact card and stores message', async () => {
        await MessageService.sendContactMessage('chat1', 'alice', 'Alice', {
          name: 'Bob',
          phone: '123',
        });
        const feeds = __getFeeds();
        const msgs = feeds['messages_chat1'];
        expect(msgs.length).toBe(1);
        const msg: any = msgs[0];
        expect(msg.type).toBe('contact');
        expect(JSON.parse(msg.content)).toEqual({ name: 'Bob', phone: '123' });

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
                gun
                  .get('onx_chats')
                  .get('chat1')
                  .get('m1')
                  .put({ sender: 'a', timestamp: '1', chatId: 'chat1' });
                gun
                  .get('onx_chats')
                  .get('chat1')
                  .get('m2')
                  .put({
                    sender: 'b',
                    timestamp: '2',
                    chatId: 'chat1',
                    replyTo: 'm1',
                    threadId: 'm1',
                  });
                gun
                  .get('onx_chats')
                  .get('chat1')
                  .get('m3')
                  .put({ sender: 'c', timestamp: '3', chatId: 'chat1' });

                const thread = await MessageService.getThread('chat1', 'm1');
                const ids = thread.map((m) => m.id);
                expect(ids).toEqual(expect.arrayContaining(['m1', 'm2']));
                expect(ids).not.toContain('m3');
              });
            });

            describe('MessageService voice and video', () => {
              it('stores voice message', async () => {
                await MessageService.sendVoiceMessage(
                  'chat1',
                  'alice',
                  'Alice',
                  'audio.mp3'
                );
                const feeds = __getFeeds();
                const msgs = feeds['messages_chat1'];
                expect(msgs.length).toBe(1);
                const msg: any = msgs[0];
                expect(msg.type).toBe('voice');
                expect(msg.content).toBe('audio.mp3');
              });

              it('stores video message', async () => {
                await MessageService.sendVideoMessage(
                  'chat2',
                  'bob',
                  'Bob',
                  'video.mp4'
                );
                const feeds = __getFeeds();
                const msgs = feeds['messages_chat2'];
                expect(msgs.length).toBe(1);
                const msg: any = msgs[0];
                expect(msg.type).toBe('video');
                expect(msg.content).toBe('video.mp4');
              });
            });
          });
        });
      });
    });
  });
});

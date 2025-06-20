jest.mock('../gun', () => require('../test-utils/mockGun'));
jest.mock('../storage', () => require('../test-utils/mockStorage'));

import { MessageService } from '../messages/MessageService';
import { StorageService, STORAGE_KEYS, __resetStorage } from '../test-utils/mockStorage';
import { __getStore, __resetStore } from '../test-utils/mockGun';

beforeEach(() => {
  __resetStorage();
  __resetStore();
});

describe('MessageService', () => {
  it('searches cached messages', async () => {
    await StorageService.set(STORAGE_KEYS.MESSAGES_CACHE, {
      chat1: [
        { id: '1', text: 'hello world', sender: 'a', senderName: 'A', timestamp: 1, chatId: 'chat1', type: 'text' },
      ],
      chat2: [
        { id: '2', text: 'another message', sender: 'b', senderName: 'B', timestamp: 2, chatId: 'chat2', type: 'text' },
      ],
    });

    const results = await MessageService.searchMessages('hello');
    expect(results.length).toBe(1);
    expect(results[0].id).toBe('1');
  });

  it('sets archived status in gun', async () => {
    await MessageService.setArchivedStatus('alice', 'chat123', true);
    const store = __getStore();
    expect(store.onx_archived_chats.alice.chat123).toBe(true);
    await MessageService.setArchivedStatus('alice', 'chat123', false);
    expect(store.onx_archived_chats.alice.chat123).toBe(false);
  });
});

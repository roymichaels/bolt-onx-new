import { MessageService } from '../messages/MessageService';
import { __resetStore, __getStore } from '../test-utils/mockGun';

jest.mock('../gun', () => require('../test-utils/mockGun'));

beforeEach(() => {
  __resetStore();
});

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
  });
});

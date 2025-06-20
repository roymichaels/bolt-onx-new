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
  });
});

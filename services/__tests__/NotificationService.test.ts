jest.mock('../gun', () => require('../test-utils/mockGun'));
jest.mock('../../config/environment', () => ({ ENV: { WEB_PUSH_PUBLIC_KEY: '' } }));
// React Native global
(global as any).__DEV__ = false;

import { NotificationService } from '../notifications/NotificationService';
import { __resetStore } from '../test-utils/mockGun';

beforeEach(() => {
  __resetStore();
});

describe('NotificationService', () => {
  it('creates and marks notification as read', async () => {
    const notifPromise = NotificationService.create('user1', {
      type: 'msg',
      title: 'Hello',
      content: 'Hi',
      relatedId: '1',
      fromUser: { username: 'a', fullName: 'A', avatar: null },
    });
    const notif = await notifPromise;
    expect(notif?.isRead).toBe(false);

    await NotificationService.markAsRead('user1', notif!.id);
    await new Promise(res => setTimeout(res, 600));
    const all = await NotificationService.getAll('user1');
    expect(all[0].isRead).toBe(true);
  });
});


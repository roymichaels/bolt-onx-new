import { jest } from '@jest/globals';

jest.mock('../gun', () => require('../test-utils/mockGun'));

import { PostsService } from '../posts/PostsService';
import { NotificationService } from '../notifications/NotificationService';
import { __resetStore, gun } from '../test-utils/mockGun';
import { FEATURES } from '../../config/features';

jest.mock('../notifications/NotificationService', () => ({
  NotificationService: { create: jest.fn() },
}));

beforeEach(() => {
  __resetStore();
  (NotificationService.create as jest.Mock).mockClear();
  FEATURES.NOTIFICATIONS.PUSH_NOTIFICATIONS = true;
});

describe('PostsService notifications', () => {
  it('fires when feature enabled', async () => {
    gun.get('onx_default_posts').get('p1').put({ userId: 'alice', likesCount: 0, likes: 0 });
    gun.get('onx_users').get('bob').put({ fullName: 'Bob', avatar: null });

    await PostsService.likePost('p1', 'bob');
    await new Promise(res => setTimeout(res, 10));

    expect(NotificationService.create).toHaveBeenCalledTimes(1);
  });

  it('does not fire when feature disabled', async () => {
    FEATURES.NOTIFICATIONS.PUSH_NOTIFICATIONS = false;
    gun.get('onx_default_posts').get('p2').put({ userId: 'alice', likesCount: 0, likes: 0 });
    gun.get('onx_users').get('bob').put({ fullName: 'Bob', avatar: null });

    await PostsService.likePost('p2', 'bob');
    await new Promise(res => setTimeout(res, 10));

    expect(NotificationService.create).not.toHaveBeenCalled();
  });
});

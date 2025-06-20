import { AnalyticsService } from '../AnalyticsService';
import { __resetStore, gun } from '../test-utils/mockGun';

jest.mock('../gun', () => require('../test-utils/mockGun'));

beforeEach(() => {
  __resetStore();
});

describe('AnalyticsService', () => {
  it('calculates active users and message counts', async () => {
    const today = new Date().toISOString();
    const yesterday = new Date(Date.now() - 86400000).toISOString();
    gun.get('onx_users').get('john').put({ lastSeen: today });
    gun.get('onx_users').get('jane').put({ lastSeen: yesterday });
    const chat = gun.get('onx_chats').get('c1');
    chat.get('m1').put({ timestamp: Date.now() });
    chat.get('m2').put({ timestamp: Date.now() - 86400000 });

    const active = await AnalyticsService.getActiveUsers(2);
    const messages = await AnalyticsService.getMessageCounts(2);

    expect(active[1].value).toBe(1);
    expect(active[0].value).toBe(1);
    expect(messages[1].value).toBe(1);
    expect(messages[0].value).toBe(1);
  });
});

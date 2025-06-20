import { PrivacySettingsService } from '../PrivacySettingsService';
import { __resetStore, __getStore } from '../test-utils/mockGun';

jest.mock('../gun', () => require('../test-utils/mockGun'));

beforeEach(() => {
  __resetStore();
});

describe('PrivacySettingsService', () => {
  it('saves and retrieves settings', async () => {
    await PrivacySettingsService.saveSettings('alice', {
      showOnlineStatus: false,
      showLastSeen: true,
      showAvatar: false,
    });
    const settings = await PrivacySettingsService.getSettings('alice');
    expect(settings).toEqual(
      expect.objectContaining({
        showOnlineStatus: false,
        showLastSeen: true,
        showAvatar: false,
      }),
    );
    const store = __getStore();
    expect(store['onx_privacy_settings']['alice'].showOnlineStatus).toBe(false);
  });
});

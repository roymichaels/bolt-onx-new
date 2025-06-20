import { gun } from '@/services/gun';
import { PrivacySettings } from '@/types/settings';

export class PrivacySettingsService {
  static async getSettings(username: string): Promise<PrivacySettings | null> {
    return new Promise(resolve => {
      gun
        .get('onx_privacy_settings')
        .get(username)
        .once(data => {
          if (!data) {
            resolve(null);
          } else {
            resolve({
              showOnlineStatus: data.showOnlineStatus ?? true,
              showLastSeen: data.showLastSeen ?? true,
              showAvatar: data.showAvatar ?? true,
              updatedAt: data.updatedAt,
            });
          }
        });
    });
  }

  static async saveSettings(username: string, settings: PrivacySettings): Promise<void> {
    gun
      .get('onx_privacy_settings')
      .get(username)
      .put({
        ...settings,
        updatedAt: new Date().toISOString(),
      });
  }
}

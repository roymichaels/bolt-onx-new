import { NotificationSettings } from '@/types/settings';

export class UserSettingsService {
  static async getNotificationSettings(username: string): Promise<NotificationSettings | null> {
    return new Promise(resolve => {
        .get('onx_user_settings')
        .get(username)
        .get('notifications')
        .once(data => {
          if (!data) {
            resolve(null);
          } else {
            resolve({
              push: data.push ?? true,
              email: data.email ?? true,
              inApp: data.inApp ?? true,
              quietHours: data.quietHours || undefined,
            });
          }
        });
    });
  }

  static async saveNotificationSettings(username: string, settings: NotificationSettings): Promise<void> {
      .get('onx_user_settings')
      .get(username)
      .get('notifications')
      .put({
        ...settings,
        updatedAt: new Date().toISOString(),
      });
  }
}

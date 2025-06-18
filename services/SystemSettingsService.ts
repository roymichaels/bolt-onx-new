import { gun } from '@/services/gun';
import { SystemSettings } from '@/types/settings';

export class SystemSettingsService {
  static async getSettings(): Promise<SystemSettings | null> {
    return new Promise(resolve => {
      gun.get('onx_system_settings').once(data => {
        if (!data) {
          resolve(null);
        } else {
          resolve({
            enablePushNotifications: data.enablePushNotifications ?? true,
            notifyNewUsers: data.notifyNewUsers ?? true,
            notifyReports: data.notifyReports ?? true,
            allowPublicProfiles: data.allowPublicProfiles ?? true,
            allowUserSearching: data.allowUserSearching ?? true,
            allowExplicitContent: data.allowExplicitContent ?? false,
            requireContentApproval: data.requireContentApproval ?? false,
            maxImagesPerPost: data.maxImagesPerPost ?? 10,
            maxCharactersPerPost: data.maxCharactersPerPost ?? 500,
            maintenanceMode: data.maintenanceMode ?? false,
            darkMode: data.darkMode ?? false,
            debugMode: data.debugMode ?? false,
            analyticsEnabled: data.analyticsEnabled ?? true,
            updatedAt: data.updatedAt,
          });
        }
      });
    });
  }

  static async saveSettings(settings: SystemSettings): Promise<void> {
    gun.get('onx_system_settings').put({
      ...settings,
      updatedAt: new Date().toISOString(),
    });
  }
}

import { gun } from '@/services/gun';
import { DriverSettings } from '@/types/settings';

export class DriverSettingsService {
  static async getSettings(username: string): Promise<DriverSettings | null> {
    return new Promise(resolve => {
      gun
        .get('onx_driver_settings')
        .get(username)
        .once(data => {
          if (!data) {
            resolve(null);
          } else {
            resolve({
              isAvailable: data.isAvailable ?? true,
              autoAcceptDeliveries: data.autoAcceptDeliveries ?? false,
              updatedAt: data.updatedAt,
            });
          }
        });
    });
  }

  static async saveSettings(username: string, settings: DriverSettings): Promise<void> {
    gun
      .get('onx_driver_settings')
      .get(username)
      .put({
        ...settings,
        updatedAt: new Date().toISOString(),
      });
  }
}

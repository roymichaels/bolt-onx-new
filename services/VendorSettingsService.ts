import { gun } from '@/services/gun';
import { VendorSettings } from '@/types/settings';

export class VendorSettingsService {
  static async getSettings(username: string): Promise<VendorSettings | null> {
    return new Promise(resolve => {
      gun
        .get('onx_vendor_settings')
        .get(username)
        .once(data => {
          if (!data) {
            resolve(null);
          } else {
            resolve({
              acceptOrders: data.acceptOrders ?? true,
              enableChat: data.enableChat ?? true,
              updatedAt: data.updatedAt,
            });
          }
        });
    });
  }

  static async saveSettings(username: string, settings: VendorSettings): Promise<void> {
    gun
      .get('onx_vendor_settings')
      .get(username)
      .put({
        ...settings,
        updatedAt: new Date().toISOString(),
      });
  }
}

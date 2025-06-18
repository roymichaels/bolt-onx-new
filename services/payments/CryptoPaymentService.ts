import { gun } from '@/services/gun';

export interface CryptoPaymentSettings {
  address: string;
  network: string;
  qrCode?: string;
  updatedAt?: string;
}

export class CryptoPaymentService {
  static async saveSettings(settings: CryptoPaymentSettings): Promise<void> {
    gun.get('onx_crypto_settings').put({
      address: settings.address,
      network: settings.network,
      qrCode: settings.qrCode || null,
      updatedAt: new Date().toISOString(),
    });
  }

  static async getSettings(): Promise<CryptoPaymentSettings | null> {
    return new Promise((resolve) => {
      gun.get('onx_crypto_settings').once((data) => {
        if (!data) {
          resolve(null);
        } else {
          resolve({
            address: data.address,
            network: data.network,
            qrCode: data.qrCode || undefined,
            updatedAt: data.updatedAt,
          });
        }
      });
    });
  }
}

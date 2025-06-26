import { StorageService, STORAGE_KEYS } from './storage';
import { generateId } from '@/utils/helpers';

export interface DeviceSession {
  id: string;
  lastActive: string;
}

export class DeviceService {
  static async getCurrentDeviceId(): Promise<string> {
    let id = await StorageService.get<string>(STORAGE_KEYS.DEVICE_ID);
    if (!id) {
      id = generateId();
      await StorageService.set(STORAGE_KEYS.DEVICE_ID, id);
    }
    return id;
  }

  static async registerDevice(username: string): Promise<string> {
    const id = await this.getCurrentDeviceId();
    const now = new Date().toISOString();
    return id;
  }

  static async listDevices(username: string): Promise<DeviceSession[]> {
    return new Promise((resolve) => {
      const devices: DeviceSession[] = [];
        .get('onx_devices')
        .get(username)
        .map()
        .once((data, key) => {
          if (data) {
            devices.push({ id: key, lastActive: data.lastActive });
          }
        });
      setTimeout(() => resolve(devices), 10);
    });
  }

  static async removeDevice(username: string, deviceId: string): Promise<void> {
    return new Promise((resolve) => {
        .get('onx_devices')
        .get(username)
        .get(deviceId)
        .put(null, () => resolve());
    });
  }
}

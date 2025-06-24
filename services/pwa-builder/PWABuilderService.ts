import { gun } from '@/services/gun';
import { TenantService } from '@/services/tenant/TenantService';
import { putWithAck, onceWithTimeout } from '@/utils/gunHelpers';
import { generateId } from '@/utils/helpers';
import type { PWAConfig } from '@/types';

export class PWABuilderService {
  private static node() {
    return gun.get(TenantService.dbKey('pwa_configs'));
  }

  static async createConfig(config: PWAConfig): Promise<string> {
    const id = generateId();
    const record = {
      ...config,
      id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await putWithAck(this.node().get(id), record);
    return id;
  }

  static async getConfig(id: string): Promise<PWAConfig | null> {
    const data = await onceWithTimeout<PWAConfig>(this.node().get(id));
    return data ? { ...data, id } : null;
  }

  static async updateConfig(
    id: string,
    updates: Partial<PWAConfig>
  ): Promise<void> {
    const record = { ...updates, updatedAt: new Date().toISOString() };
    await putWithAck(this.node().get(id), record);
  }

  static async deleteConfig(id: string): Promise<void> {
    await putWithAck(this.node().get(id), null);
  }

  static async getAllConfigs(): Promise<PWAConfig[]> {
    return new Promise((resolve) => {
      const configs: PWAConfig[] = [];
      this.node()
        .map()
        .once((data, key) => {
          if (data) {
            configs.push({ ...(data as PWAConfig), id: key });
          }
        });
      setTimeout(() => resolve(configs), 300);
    });
  }
}

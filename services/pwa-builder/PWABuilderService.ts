import { TenantService } from '@/services/tenant/TenantService';
import { generateId } from '@/utils/helpers';
import type { PWAConfig } from '@/types';

export class PWABuilderService {
  private static node() {
  }

  static async createConfig(config: PWAConfig): Promise<string> {
    const id = generateId();
    const record = {
      ...config,
      id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return id;
  }

  static async getConfig(id: string): Promise<PWAConfig | null> {
    return data ? { ...data, id } : null;
  }

  static async updateConfig(
    id: string,
    updates: Partial<PWAConfig>
  ): Promise<void> {
    const record = { ...updates, updatedAt: new Date().toISOString() };
  }

  static async deleteConfig(id: string): Promise<void> {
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

import { TenantService } from '@/services/tenant/TenantService';
import { generateId } from '@/utils/helpers';
import type { PWADeployment } from '@/types';

export class PWADeploymentService {
  private static node() {
  }

  static async createDeployment(data: Omit<PWADeployment, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>): Promise<PWADeployment> {
    const id = generateId();
    const record: PWADeployment = {
      ...data,
      id,
      tenantId: TenantService.getCurrentTenantId(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return record;
  }

  static async getAllDeployments(): Promise<PWADeployment[]> {
    return new Promise(resolve => {
      const items: PWADeployment[] = [];
      this.node()
        .map()
        .once((data, key) => {
          if (data) items.push({ ...(data as PWADeployment), id: key });
        });
      setTimeout(() => {
        resolve(
          items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        );
      }, 300);
    });
  }
}

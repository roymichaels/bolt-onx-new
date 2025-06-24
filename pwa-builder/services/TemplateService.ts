import { gun } from '@/services/gun';
import { TenantService } from '@/services/tenant/TenantService';
import { onceWithTimeout } from '@/utils/gunHelpers';

export interface PWATemplate {
  id: string;
  name: string;
  html: string;
  css: string;
  js?: string;
}

export class TemplateService {
  private static collectionKey(tenantId: string) {
    return `tenant:${tenantId}:pwa:templates`;
  }

  static async getTemplates(): Promise<PWATemplate[]> {
    const tenantId = TenantService.getCurrentTenantId();
    return new Promise(resolve => {
      const results: PWATemplate[] = [];
      gun
        .get(this.collectionKey(tenantId))
        .map()
        .once((data, id) => {
          if (data) {
            results.push({ id, ...(data as any) });
          }
        });
      setTimeout(() => resolve(results), 500);
    });
  }

  static async getTemplate(id: string): Promise<PWATemplate | null> {
    const tenantId = TenantService.getCurrentTenantId();
    const data = await onceWithTimeout<PWATemplate>(
      gun.get(this.collectionKey(tenantId)).get(id),
    );
    return data ? { id, ...data } : null;
  }
}

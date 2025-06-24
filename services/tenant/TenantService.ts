import { loadTenants } from '@/config/tenants';
import { AuthService } from '@/services/auth';

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  domain: string;
}

const TENANTS: Tenant[] = loadTenants();

export class TenantService {
  private static currentTenantId = 'default';

  static getCurrentTenantId(): string {
    return this.currentTenantId;
  }

  static setCurrentTenantId(tenantId: string) {
    this.currentTenantId = tenantId;
  }

  static resolveByDomain(domain: string): Tenant | null {
    return TENANTS.find(t => t.domain === domain) || null;
  }

  static resolveBySlug(slug: string): Tenant | null {
    return TENANTS.find(t => t.slug === slug) || null;
  }

  static resolve(domainOrSlug: string): Tenant | null {
    return this.resolveByDomain(domainOrSlug) || this.resolveBySlug(domainOrSlug);
  }

  static dbKey(base: string): string {
    return `onx_${base}`;
  }

  static businessKey(businessSlug: string, base: string): string {
    return `onx_${businessSlug}_${base}`;
  }

  static namespacedPath(key: string, tenantId: string = TenantService.currentTenantId): string {
    return `tenant:${tenantId}/${key}`;
  }

  static async verifyTenantAccess(tenantId?: string): Promise<boolean> {
    const user = await AuthService.getCurrentUser();
    const target = tenantId || this.currentTenantId;
    return user?.tenantId === target;
  }
}

export const tenantMiddleware = (req: any, res: any, next: any) => {
  const host = (req.headers?.host || '').split(':')[0];
  const tenant = TenantService.resolve(host);
  TenantService.setCurrentTenantId(tenant?.id || 'default');
  if (res && res.locals) {
    res.locals.tenant = tenant;
  }
  next();
};


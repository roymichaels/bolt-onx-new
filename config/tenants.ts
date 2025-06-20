
export interface TenantConfig {
  id: string;
  name: string;
  slug: string;
  domain: string;
}

function loadFromEnv(): TenantConfig[] | null {
  const env = process.env.TENANTS;
  if (!env) return null;
  try {
    const parsed = JSON.parse(env);
    if (Array.isArray(parsed)) {
      return parsed as TenantConfig[];
    }
  } catch (err) {
    console.warn('Failed to parse TENANTS env variable', err);
  }
  return null;
}

export function loadTenants(): TenantConfig[] {
  const fromEnv = loadFromEnv();
  if (fromEnv) return fromEnv;

  try {
    return require('./tenants.json') as TenantConfig[];
  } catch (err) {
    console.warn('Failed to load tenants.json', err);
    return [];
  }
}

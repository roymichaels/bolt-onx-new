// Ensure crypto API is available before importing Gun and SEA
import '@/utils/cryptoPolyfill';
// Polyfill GUN's setTimeout.each utilities when running in environments
// like React Native Web where they may not be defined.
import '@/utils/setTimeoutEachPolyfill';
import Gun from 'gun/gun';
import 'gun/sea';
import 'gun/axe';
import { ENV } from '@/config/environment';
import { TenantService } from '@/services/tenant/TenantService';

// Use peers from environment configuration
const peers = ENV.GUN_PEERS;

const gun = Gun({
  peers,
});
(gun as any).SEA = Gun.SEA;

const originalGet = gun.get;
(gun as any).get = function (key: string, ...args: any[]) {
  const tenantPrefix = `tenant:${TenantService.getCurrentTenantId()}`;
  if (typeof key === 'string' && !key.startsWith('tenant:')) {
    return originalGet.call(this, `${tenantPrefix}/${key}`, ...args);
  }
  return originalGet.call(this, key, ...args);
};

// Attach gun to window for testing purposes in development
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  (window as any).gun = gun;
}

export { gun };

import { KYCService } from '../kyc/KYCService';

// Mock the gun instance used in KYCService
jest.mock('../gun', () => {
  const store: Record<string, any> = {};
  const chain = (path: string[]) => ({
    put(data: any, cb?: (ack: any) => void) {
      let ref = store;
      for (let i = 0; i < path.length - 1; i++) {
        const key = path[i];
        ref[key] = ref[key] || {};
        ref = ref[key];
      }
      const last = path[path.length - 1];
      if (typeof data === 'object') {
        ref[last] = { ...(ref[last] || {}), ...data };
      } else {
        ref[last] = data;
      }
      cb && cb({ ok: true });
      return chain(path);
    },
    get(key: string) {
      return chain([...path, key]);
    },
    once(cb: (data: any) => void) {
      let ref = store;
      for (const p of path) {
        ref = ref ? ref[p] : undefined;
      }
      cb(ref);
    },
    map() {
      return {
        once(cb: (data: any, key: string) => void) {
          let ref = store;
          for (const p of path) {
            ref = ref ? ref[p] : undefined;
          }
          if (ref && typeof ref === 'object') {
            Object.keys(ref).forEach(k => cb(ref[k], k));
          }
        },
      };
    },
  });
  return { gun: { get: (key: string) => chain([key]) }, __store: store };
});

const gunMock = jest.requireMock('../gun');

describe('KYCService', () => {
  beforeEach(() => {
    Object.keys(gunMock.__store).forEach(key => delete gunMock.__store[key]);
  });

  it('starts verification and retrieves record', async () => {
    const record = await KYCService.initiateVerification('alice', []);
    const stored = await KYCService.getVerificationStatus('alice');
    expect(stored?.id).toBe(record.id);
    expect(stored?.status).toBe('pending');
  });

  it('updates status and checks expiry', async () => {
    const record = await KYCService.initiateVerification('bob', []);
    await KYCService.updateVerificationStatus(record.id, 'approved', 'tester');
    const updated = await KYCService.getVerificationStatus('bob');
    expect(updated?.status).toBe('approved');
    const expired = await KYCService.checkVerificationExpiry('bob');
    expect(typeof expired).toBe('boolean');
  });
});

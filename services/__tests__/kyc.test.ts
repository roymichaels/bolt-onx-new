import { KYCService } from '../kyc/KYCService';

// Mock the gun instance used in KYCService
jest.mock('../gun', () => {
  const store: Record<string, any> = {};
  const chain = (path: string[]) => ({
    put(data: any) {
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
  });
  return { gun: { get: (key: string) => chain([key]) }, __store: store };
});

const gunMock = jest.requireMock('../gun');

describe('KYCService', () => {
  beforeEach(() => {
    Object.keys(gunMock.__store).forEach(key => delete gunMock.__store[key]);
  });

  it('starts verification and retrieves record', async () => {
    const record = await KYCService.startVerification('alice');
    const stored = await KYCService.getVerification('alice');
    expect(stored).toEqual(record);
    expect(stored?.status).toBe('pending');
  });

  it('updates status and checks expiry', async () => {
    await KYCService.startVerification('bob');
    await KYCService.updateStatus('bob', 'approved');
    const updated = await KYCService.getVerification('bob');
    expect(updated?.status).toBe('approved');
    const expired = await KYCService.isExpired('bob');
    expect(typeof expired).toBe('boolean');
  });
});

import { DeviceService } from '../DeviceService';
import { __resetStore, __getStore } from '../test-utils/mockGun';
import { StorageService, STORAGE_KEYS, __resetStorage } from '../test-utils/mockStorage';

jest.mock('../gun', () => require('../test-utils/mockGun'));
jest.mock('../storage', () => require('../test-utils/mockStorage'));

beforeEach(() => {
  __resetStore();
  __resetStorage();
});

describe('DeviceService', () => {
  it('registers and lists devices', async () => {
    await DeviceService.registerDevice('alice');
    const sessions = await DeviceService.listDevices('alice');
    expect(sessions.length).toBe(1);
    const store = __getStore();
    expect(store.onx_devices.alice[sessions[0].id].id).toBeDefined();
  });

  it('removes device', async () => {
    const id = await DeviceService.registerDevice('bob');
    await DeviceService.removeDevice('bob', id);
    const store = __getStore();
    expect(store.onx_devices.bob[id]).toBeNull();
  });

  it('persists current device id', async () => {
    const id1 = await DeviceService.getCurrentDeviceId();
    const id2 = await DeviceService.getCurrentDeviceId();
    expect(id1).toBe(id2);
    const stored = await StorageService.get(STORAGE_KEYS.DEVICE_ID);
    expect(stored).toBe(id1);
  });
});

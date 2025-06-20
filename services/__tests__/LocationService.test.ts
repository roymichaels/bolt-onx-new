import { jest } from '@jest/globals';

jest.mock('../gun', () => require('../test-utils/mockGun'));

jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(async () => ({ granted: true })),
  watchPositionAsync: jest.fn(async (_opts, cb) => {
    cb({ coords: { latitude: 1, longitude: 2 } });
    return { remove: jest.fn() };
  }),
}));

import { LocationService } from '../location/LocationService';
import { __getStore, __resetStore } from '../test-utils/mockGun';

beforeEach(() => {
  __resetStore();
});

describe('LocationService', () => {
  it('stores location updates', async () => {
    await LocationService.startSharing('alice');
    const store = __getStore();
    expect(store['onx_user_locations']['alice'].latitude).toBe(1);
    expect(store['onx_user_locations']['alice'].longitude).toBe(2);
    LocationService.stopSharing();
  });
});

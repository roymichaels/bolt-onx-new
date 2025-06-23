import { gun } from '../gun';

jest.mock('expo-crypto', () => ({
  getRandomBytes: (len: number) => new Uint8Array(len),
}));

globalThis.__DEV__ = false;

describe('Gun SEA plugin', () => {
  it('exposes encrypt and decrypt', () => {
    expect(gun.SEA).toBeDefined();
    if (gun.SEA) {
      expect(typeof gun.SEA.encrypt).toBe('function');
      expect(typeof gun.SEA.decrypt).toBe('function');
    }
  });
});

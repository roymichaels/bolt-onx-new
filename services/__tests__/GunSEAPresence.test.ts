
jest.mock('expo-crypto', () => ({
  getRandomBytes: (len: number) => new Uint8Array(len),
}));

globalThis.__DEV__ = false;

describe('Gun SEA plugin', () => {
  it('exposes encrypt and decrypt', () => {
    }
  });
});

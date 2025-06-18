import * as Random from 'expo-random';

if (typeof globalThis.crypto === 'undefined') {
  (globalThis as any).crypto = {
    getRandomValues(array: Uint8Array) {
      const bytes = Random.getRandomBytes(array.length);
      array.set(bytes);
      return array;
    },
  };
}

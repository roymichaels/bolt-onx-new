import { Crypto } from '@peculiar/webcrypto';

if (typeof globalThis.crypto === 'undefined') {
  // Provide a minimal WebCrypto implementation for libraries like bcryptjs
  // that expect the global crypto object to be available.
  (globalThis as any).crypto = new Crypto();
}

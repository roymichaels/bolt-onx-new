// Ensure crypto API is available before importing Gun and SEA
import '@/utils/cryptoPolyfill';
// Polyfill GUN's setTimeout.each utilities when running in environments
// like React Native Web where they may not be defined.
import '@/utils/setTimeoutEachPolyfill';
import Gun from 'gun/gun';
import { ENV } from '@/config/environment';
let SEA: any;
try {
  SEA = require('gun/sea');
  (Gun as any).SEA = SEA;
} catch (err) {
  console.warn('SEA module failed to load, falling back to CryptoJS only', err);
}

// Use peers from environment configuration
const peers = ENV.GUN_PEERS;

const gun = Gun({
  peers,
});

// Attach gun to window for testing purposes in development
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  (window as any).gun = gun;
}

export { gun };

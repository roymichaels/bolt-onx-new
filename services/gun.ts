// Ensure crypto API is available before importing Gun and SEA
import '@/utils/cryptoPolyfill';
// Polyfill GUN's setTimeout.each utilities when running in environments
// like React Native Web where they may not be defined.
import '@/utils/setTimeoutEachPolyfill';
import Gun from 'gun/gun';
import SEA from 'gun/sea';

// Use community relay peers for all environments to avoid localhost connection issues
const peers = [
  // Community relay peers
  'https://gun-manhattan.herokuapp.com/gun',
  'https://relay.129.153.59.37.nip.io/gun',
  'https://relay.peer.ooo/gun',
  'https://peer.wallie.io/gun',
  'https://www-dweb-gun.dev.archive.org/gun',
];

const gun = Gun({
  peers,
});

// Ensure the SEA module is attached to the Gun constructor
(Gun as any).SEA = SEA;

// Attach gun to window for testing purposes in development
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  (window as any).gun = gun;
}

export { gun };

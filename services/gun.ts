// Ensure crypto API is available before importing Gun and SEA
import '@/utils/cryptoPolyfill';
import Gun from 'gun/gun';
import 'gun/sea';

// Use community relay peers for all environments to avoid localhost connection issues
const peers = [
  // Community relay peers
  'https://gun-manhattan.herokuapp.com/gun',
  'https://relay.129.153.59.37.nip.io/gun',
  'https://relay.peer.ooo/gun',
  'https://peer.wallie.io/gun',
  'www-dweb-gun.dev.archive.org/gun',
];

const gun = Gun({
  peers,
});

// Attach gun to window for testing purposes in development
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  (window as any).gun = gun;
}

export { gun };
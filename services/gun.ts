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

// Initialize SEA properly
if (typeof window !== 'undefined') {
  // Ensure SEA is available
  if (!gun.SEA) {
    console.error('Gun SEA not loaded properly');
  } else {
    console.log('Gun SEA initialized successfully');
  }
  
  // Attach gun to window for testing purposes in development
  if (process.env.NODE_ENV === 'development') {
    (window as any).gun = gun;
  }
}

export { gun };
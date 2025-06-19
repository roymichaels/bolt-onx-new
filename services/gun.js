const Gun = require('gun/gun');
const SEA = require('gun/sea');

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
Gun.SEA = SEA;

// Attach gun to window for testing purposes in development
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  window.gun = gun;
}

module.exports = { gun };

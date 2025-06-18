try {
  importScripts('https://cdn.jsdelivr.net/npm/gun/gun.js');
} catch (err) {
  console.error('Failed to load Gun library in Service Worker', err);
}

const peers = [
  'https://gun-manhattan.herokuapp.com/gun',
  'https://relay.129.153.59.37.nip.io/gun',
  'https://relay.peer.ooo/gun',
  'https://peer.wallie.io/gun',
  'www-dweb-gun.dev.archive.org/gun',
];

const gun = typeof Gun !== 'undefined' ? Gun({ peers }) : null;
let subscribedUser = null;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'subscribe') {
    subscribedUser = event.data.username;
    if (gun) {
      gun
        .get('onx_notifications')
        .get(subscribedUser)
        .map()
        .on((data) => {
          if (data && !data.isRead) {
            self.registration.showNotification(data.title || 'Generic App', {
              body: data.content,
              icon: '/assets/images/icon-192.png',
            });
          }
        });
    }
  }
});

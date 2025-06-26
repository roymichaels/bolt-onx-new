try {
  importScripts('https://unpkg.com/ipfs-core/dist/index.min.js');
  importScripts('https://unpkg.com/orbit-db/dist/orbitdb.min.js');
} catch (err) {
  console.error('Failed to load IPFS/OrbitDB libraries in Service Worker', err);
}

let ipfs = null;
let orbitdb = null;
let notifFeed = null;
let subscribedUser = null;
let notificationListener = null;

async function initOrbit(username) {
  if (!ipfs) {
    ipfs = await self.Ipfs.create();
    orbitdb = await self.OrbitDB.createInstance(ipfs);
  }
  if (!notifFeed || notifFeed.dbname !== `onx_notifications_${username}`) {
    if (notifFeed) {
      await notifFeed.close();
    }
    notifFeed = await orbitdb.feed(`onx_notifications_${username}`, {
      create: true,
    });
    await notifFeed.load();
  }
}

const CORE_CACHE_NAME = 'core-cache-v2';
const RUNTIME_CACHE_NAME = 'runtime-cache-v1';
const POSTS_CACHE_NAME = 'posts-cache-v1';
const CORE_ASSETS = [
  '/',
  '/manifest.json',
  '/assets/images/icon-192.png',
  '/assets/images/icon-512.png',
  '/sw.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CORE_CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  const updateClients = self.clients
    .matchAll({ type: 'window', includeUncontrolled: true })
    .then((clients) => {
      clients.forEach((client) => client.postMessage({ type: 'sw-updated' }));
    });
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) =>
            [CORE_CACHE_NAME, TENANT_CACHE_NAME, RUNTIME_CACHE_NAME].includes(
              key,
            )
              ? null
              : caches.delete(key),
          ),
        ),
      )
      .then(() => self.clients.claim())
      .then(() => updateClients),
  );
});

const params = new URL(self.location.href).searchParams;
const tenant = params.get('slug');
const TENANT_CACHE_NAME = tenant ? `tenant-${tenant}` : 'app-cache';
const FALLBACK_LOGO = '/assets/images/logo.png';

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(TENANT_CACHE_NAME).then((c) => c.add(FALLBACK_LOGO)));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'subscribe') {
    subscribedUser = event.data.username;
    initOrbit(subscribedUser).then(() => {
      const handleReplication = () => {
        notifFeed
          .iterator({ limit: -1 })
          .collect()
          .forEach((entry) => {
            const data = entry.payload.value;
            if (data && !data.isRead) {
              self.registration.showNotification(data.title || 'UNDERGROUND', {
                body: data.content,
                icon: '/assets/images/icon-192.png',
              });
            }
          });
      };
      notificationListener = handleReplication;
      notifFeed.events.on('replicated', handleReplication);
      handleReplication();
    });
  }
  if (event.data && event.data.type === 'unsubscribe') {
    if (notificationListener && notifFeed) {
      notifFeed.events.removeListener('replicated', notificationListener);
      notificationListener = null;
    }
    subscribedUser = null;
  }
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  if (
    url.pathname.startsWith('/api/posts') ||
    url.pathname.startsWith('/api/messages')
  ) {
    if (event.request.method === 'POST') {
      event.respondWith(
        fetch(event.request.clone()).catch(async () => {
          const body = await event.request.clone().text();
          const headers = {};
          event.request.headers.forEach((v, k) => {
            headers[k] = v;
          });
          offlinePostQueue.push({ url: event.request.url, body, headers });
          await self.registration.sync.register('syncOfflinePosts');
          return new Response(JSON.stringify({ queued: true }), {
            headers: { 'Content-Type': 'application/json' },
          });
        }),
      );
      return;
    }

    if (event.request.method === 'GET') {
      event.respondWith(
        caches.open(POSTS_CACHE_NAME).then((cache) =>
          fetch(event.request)
            .then((response) => {
              if (response && response.ok) {
                cache.put(event.request, response.clone());
              }
              return response;
            })
            .catch(() => cache.match(event.request)),
        ),
      );
      return;
    }
  }

  if (event.request.method !== 'GET') return;

  if (url.pathname.startsWith('/api')) {
    event.respondWith(
      caches.open(RUNTIME_CACHE_NAME).then((cache) =>
        fetch(event.request)
          .then((response) => {
            if (response && response.ok) {
              cache.put(event.request, response.clone());
            }
            return response;
          })
          .catch(() => cache.match(event.request)),
      ),
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches
            .open(CORE_CACHE_NAME)
            .then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(() => caches.match('/') || Response.error());
    }),
  );
});

const queuedMessages = [];
const offlinePostQueue = [];

self.addEventListener('push', (event) => {
  if (event.data) {
    const data = event.data.json();
    const showPromise = self.registration
      .showNotification(data.title || 'UNDERGROUND', {
        body: data.body || data.content,
        icon: '/assets/images/icon-192.png',
        data,
      })
      .catch(() => {
        queuedMessages.push(data);
        return self.registration.sync.register('processQueuedNotifications');
      });
    event.waitUntil(showPromise);
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data && event.notification.data.url;
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientsArr) => {
        for (const client of clientsArr) {
          if (client.url === url && 'focus' in client) {
            return client.focus();
          }
        }
        if (self.clients.openWindow && url) {
          return self.clients.openWindow(url);
        }
      }),
  );
});

self.addEventListener('sync', (event) => {
  if (event.tag === 'processQueuedNotifications') {
    event.waitUntil(
      Promise.all(
        queuedMessages.map((msg) =>
          self.registration.showNotification(msg.title || 'UNDERGROUND', {
            body: msg.body || msg.content,
            icon: '/assets/images/icon-192.png',
            data: msg,
          }),
        ),
      ).then(() => {
        queuedMessages.length = 0;
      }),
    );
  } else if (event.tag === 'syncOfflinePosts') {
    event.waitUntil(
      Promise.all(
        offlinePostQueue.map((req) =>
          fetch(req.url, {
            method: 'POST',
            headers: req.headers,
            body: req.body,
          }),
        ),
      ).then(() => {
        offlinePostQueue.length = 0;
      }),
    );
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (!tenant) return;
  if (event.request.destination === 'image') {
    event.respondWith(
      caches.open(TENANT_CACHE_NAME).then((cache) =>
        cache.match(event.request).then((resp) => {
          if (resp) return resp;
          return fetch(event.request)
            .then((network) => {
              if (network.ok) cache.put(event.request, network.clone());
              return network;
            })
            .catch(() => cache.match(FALLBACK_LOGO));
        }),
      ),
    );
  }
});

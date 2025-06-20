import makeServiceWorkerEnv from 'service-worker-mock';

describe('Service Worker caching', () => {
  beforeEach(() => {
    jest.resetModules();
    Object.assign(global as any, makeServiceWorkerEnv());
    (global as any).Response = self.Response;
    self.skipWaiting = jest.fn();
    self.importScripts = jest.fn();
    // default fetch for install
    (global as any).fetch = jest.fn(() =>
      Promise.resolve(new Response('data')),
    );
    require('../sw.js');
  });

  it('caches core assets on install', async () => {
    await self.trigger('install');
    await self.ExtendableEvent.eventsDoneWaiting();
    const cache = await caches.open('core-cache-v2');
    const res = await cache.match(self.location.origin + '/manifest.json');
    expect(res).toBeDefined();
  });

  it('skips waiting on install', async () => {
    const spy = jest.spyOn(self, 'skipWaiting');
    await self.trigger('install');
    await self.ExtendableEvent.eventsDoneWaiting();
    expect(spy).toHaveBeenCalled();
  });

  it('notifies clients after activation', async () => {
    const postMessage = jest.fn();
    self.clients.matchAll = jest.fn(() => Promise.resolve([{ postMessage }]));
    await caches.open('old-cache');
    await self.trigger('activate');
    await self.ExtendableEvent.eventsDoneWaiting();
    expect(postMessage).toHaveBeenCalledWith({ type: 'sw-updated' });
    expect(self.snapshot().caches['old-cache']).toBeUndefined();
  });

  it('caches posts for offline', async () => {
    await self.trigger('install');
    await self.ExtendableEvent.eventsDoneWaiting();
    (global as any).fetch = jest.fn(() =>
      Promise.resolve(new Response('post-data')),
    );
    await self.trigger('fetch', new Request('/api/posts'));
    await self.ExtendableEvent.eventsDoneWaiting();
    const cache = await caches.open('posts-cache-v1');
    const res = await cache.match(self.location.origin + '/api/posts');
    expect(res).toBeDefined();
  });
});

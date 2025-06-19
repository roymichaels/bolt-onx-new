import makeServiceWorkerEnv from 'service-worker-mock';

describe('Service Worker caching', () => {
  beforeEach(() => {
    jest.resetModules();
    Object.assign(global as any, makeServiceWorkerEnv());
    (global as any).Response = self.Response;
    self.importScripts = jest.fn();
    // default fetch for install
    (global as any).fetch = jest.fn(() => Promise.resolve(new Response('data')));
    require('../sw.js');
  });

  it('caches core assets on install', async () => {
    await self.trigger('install');
    await self.ExtendableEvent.eventsDoneWaiting();
    const cache = await caches.open('core-cache-v2');
    const res = await cache.match(self.location.origin + '/manifest.json');
    expect(res).toBeDefined();
  });
});

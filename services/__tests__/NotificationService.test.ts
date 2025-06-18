import { jest } from '@jest/globals';

// Use the same gun mock from AuthService tests
const gunStore: Record<string, any> = {};
function pathKey(path: string[]) {
  return path.join('/');
}
function node(path: string[]) {
  return {
    get(key: string) {
      return node([...path, key]);
    },
    once(cb: (data: any) => void) {
      cb(gunStore[pathKey(path)]);
    },
    put(data: any) {
      const key = pathKey(path);
      gunStore[key] = typeof data === 'object' && data !== null
        ? { ...(gunStore[key] || {}), ...data }
        : data;
      if (path.length > 1) {
        const parentKey = pathKey(path.slice(0, -1));
        const last = path[path.length - 1];
        const parent = gunStore[parentKey] || {};
        parent[last] = gunStore[key];
        gunStore[parentKey] = parent;
      }
    },
    map() {
      return {
        once(cb: (data: any, id: string) => void) {
          const prefix = pathKey(path);
          const prefixLen = prefix.length;
          Object.keys(gunStore)
            .filter(k => k.startsWith(prefix) && k.length > prefixLen)
            .forEach(k => {
              const rest = k.slice(prefixLen + 1);
              const id = rest.split('/')[0];
              cb(gunStore[`${prefix}/${id}`], id);
            });
        },
      };
    },
  };
}
jest.mock('../gun', () => ({
  gun: { get: (key: string) => node([key]) },
  __reset: () => {
    Object.keys(gunStore).forEach(k => delete gunStore[k]);
  },
}));

jest.useFakeTimers();
(global as any).__DEV__ = false;

const NotificationService = require('../notifications/NotificationService').NotificationService;
const gunModule = require('../gun');
const gunMock = gunModule.gun;
const resetGun = gunModule.__reset;

describe('NotificationService', () => {
  beforeEach(() => {
    resetGun();
    jest.clearAllTimers();
  });

  it('creates and marks notifications as read', async () => {
    const createPromise = NotificationService.create('u1', {
      type: 'msg',
      title: 'Hello',
      content: 'World',
    });
    jest.advanceTimersByTime(500);
    const notif = await createPromise;
    expect(notif).toBeTruthy();

    const getAllPromise = NotificationService.getAll('u1');
    jest.advanceTimersByTime(500);
    const list = await getAllPromise;
    expect(list.length).toBe(1);
    const id = list[0].id;
    expect(list[0].isRead).toBe(false);

    await NotificationService.markAsRead('u1', id);

    const getAllPromise2 = NotificationService.getAll('u1');
    jest.advanceTimersByTime(500);
    const list2 = await getAllPromise2;
    expect(list2[0].isRead).toBe(true);
  });
});


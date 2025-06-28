import { orbitdbService, __getFeeds, __resetFeeds } from './mockOrbitDb';

const store: Record<string, any> = {};
const users: Record<string, { pass: string; data: Record<string, any>; pub: string }> = {};
let currentUser: string | null = null;

function getValue(path: string[]): any {
  return path.reduce((obj: any, key) => (obj ? obj[key] : undefined), store);
}

function setValue(segments: string[], value: any): void {
  let obj = store;
  for (let i = 0; i < segments.length - 1; i++) {
    obj[segments[i]] = obj[segments[i]] || {};
    obj = obj[segments[i]];
  }
  if (typeof value === 'object' && value !== null) {
    obj[segments[segments.length - 1]] = {
      ...(obj[segments[segments.length - 1]] || {}),
      ...value,
    };
  } else {
    obj[segments[segments.length - 1]] = value;
  }
  const feedName = segments.join('_');
  const feed = orbitdbService.openFeed(feedName);
  feed.add(value);
}

function createNode(segments: string[]) {
  return {
    get(key: string) {
      return createNode([...segments, key]);
    },
    put(value: any, cb?: (ack: any) => void) {
      setValue(segments, value);
      cb && cb({ ok: true });
    },
    once(cb: (data: any) => void) {
      const feedName = segments.join('_');
      const feed = orbitdbService.openFeed(feedName);
      const entries = feed.iterator().collect();
      cb(entries.length ? entries[entries.length - 1].payload.value : undefined);
    },
    map() {
      return {
        once(cb: (data: any, key: string) => void) {
          const base = segments.join('_');
          const feeds = __getFeeds();
          Object.keys(feeds)
            .filter((k) => k.startsWith(base))
            .forEach((k) => {
              const items = feeds[k];
              const key = k.slice(base.length + 1);
              if (items.length) cb(items[items.length - 1], key);
            });
        },
      };
    },
  };
}

export const gun = {
  get(key: string) {
    return createNode([key]);
  },
  user() {
    return {
      is: currentUser ? { alias: currentUser, pub: users[currentUser].pub } : null,
      create(alias: string, pass: string, cb: (ack: any) => void) {
        if (users[alias]) return cb({ err: 'exists' });
        users[alias] = { pass, data: {}, pub: `pub_${alias}` };
        cb({ ok: true });
      },
      auth(alias: string, pass: string, cb: (ack: any) => void) {
        const u = users[alias];
        if (u && u.pass === pass) {
          currentUser = alias;
          cb({ ok: true });
        } else {
          cb({ err: 'fail' });
        }
      },
      get(key: string) {
        return {
          put(value: any) {
            if (!currentUser) return;
            users[currentUser].data[key] = value;
          },
          once(cb: (data: any) => void) {
            if (!currentUser) cb(undefined);
            else cb(users[currentUser].data[key]);
          },
        };
      },
      leave() {
        currentUser = null;
      },
    };
  },
  SEA: {
    encrypt: async (data: any) => data,
    decrypt: async (data: any) => data,
  },
};

export function __resetStore() {
  Object.keys(store).forEach((k) => delete store[k]);
  Object.keys(users).forEach((k) => delete users[k]);
  currentUser = null;
  __resetFeeds();
}

export function __getStore() {
  return store;
}

export { __getFeeds };

const store: Record<string, any> = {};
const users: Record<string, { pass: string; data: Record<string, any> }> = {};
let currentUser: string | null = null;

function getValue(path: string[]): any {
  return path.reduce((obj: any, key) => (obj ? obj[key] : undefined), store);
}

function setValue(path: string[], value: any): void {
  let obj = store;
  for (let i = 0; i < path.length - 1; i++) {
    obj[path[i]] = obj[path[i]] || {};
    obj = obj[path[i]];
  }
  if (typeof value === 'object' && value !== null) {
    obj[path[path.length - 1]] = {
      ...(obj[path[path.length - 1]] || {}),
      ...value,
    };
  } else {
    obj[path[path.length - 1]] = value;
  }
}

function createNode(path: string[]) {
  return {
    get(key: string) {
      return createNode([...path, key]);
    },
    put(value: any, cb?: (ack: any) => void) {
      setValue(path, value);
      cb && cb({ ok: true });
    },
    once(cb: (data: any) => void) {
      cb(getValue(path));
    },
    map() {
      return {
        once(cb: (data: any, key: string) => void) {
          const obj = getValue(path) || {};
          Object.keys(obj).forEach((k) => cb(obj[k], k));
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
      is: currentUser ? { alias: currentUser } : null,
      create(alias: string, pass: string, cb: (ack: any) => void) {
        if (users[alias]) return cb({ err: 'exists' });
        users[alias] = { pass, data: {} };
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
};

export function __resetStore() {
  Object.keys(store).forEach((k) => delete store[k]);
  Object.keys(users).forEach((k) => delete users[k]);
  currentUser = null;
}

export function __getStore() {
  return store;
}

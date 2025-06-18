const store: Record<string, any> = {};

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
    obj[path[path.length - 1]] = { ...(obj[path[path.length - 1]] || {}), ...value };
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
};

export function __resetStore() {
  Object.keys(store).forEach((k) => delete store[k]);
}

export function __getStore() {
  return store;
}

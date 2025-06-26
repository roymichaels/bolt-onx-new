const feeds: Record<string, any[]> = {};
const docs: Record<string, Record<string, any>> = {};
const keyvalues: Record<string, Record<string, any>> = {};

export const orbitdbService = {
  openFeed: jest.fn(async (name: string) => {
    feeds[name] = feeds[name] || [];
    const callbacks: Record<string, Function[]> = {};
    return {
      add: async (data: any) => {
        feeds[name].push(data);
        (callbacks['write'] || []).forEach((fn) => fn());
      },
      iterator: () => ({
        collect: () => feeds[name].map((v) => ({ payload: { value: v } })),
      }),
      events: {
        on: (event: string, cb: Function) => {
          callbacks[event] = callbacks[event] || [];
          callbacks[event].push(cb as any);
        },
      },
      load: async () => {
        (callbacks['ready'] || []).forEach((fn) => fn());
      },
    };
  }),
  openDoc: jest.fn(async (name: string) => {
    docs[name] = docs[name] || {};
    const callbacks: Record<string, Function[]> = {};
    return {
      put: async (doc: any) => {
        docs[name][doc._id] = doc;
        (callbacks['write'] || []).forEach((fn) => fn());
      },
      get: (id: string) => docs[name][id],
      all: () => Object.values(docs[name]),
      events: {
        on: (event: string, cb: Function) => {
          callbacks[event] = callbacks[event] || [];
          callbacks[event].push(cb as any);
        },
      },
      load: async () => {
        (callbacks['ready'] || []).forEach((fn) => fn());
      },
    };
  }),
  openKeyValue: jest.fn(async (name: string) => {
    keyvalues[name] = keyvalues[name] || {};
    const callbacks: Record<string, Function[]> = {};
    return {
      get: (key: string) => keyvalues[name][key],
      set: async (key: string, val: any) => {
        keyvalues[name][key] = val;
        (callbacks['write'] || []).forEach((fn) => fn());
      },
      events: {
        on: (event: string, cb: Function) => {
          callbacks[event] = callbacks[event] || [];
          callbacks[event].push(cb as any);
        },
      },
      load: async () => {
        (callbacks['ready'] || []).forEach((fn) => fn());
      },
    };
  }),
  getPublicKey: jest.fn(async (id: string) => null),
};

export const __getFeeds = () => feeds;
export const __resetFeeds = () => {
  Object.keys(feeds).forEach((k) => delete feeds[k]);
  Object.keys(docs).forEach((k) => delete docs[k]);
  Object.keys(keyvalues).forEach((k) => delete keyvalues[k]);
};

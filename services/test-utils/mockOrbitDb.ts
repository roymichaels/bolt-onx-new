const feeds: Record<string, any[]> = {};

export const orbitdbService = {
  openFeed: jest.fn((name: string) => {
    feeds[name] = feeds[name] || [];
    const callbacks: Record<string, Function[]> = {};
    return {
      add: (data: any) => {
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
      load: () => {
        (callbacks['ready'] || []).forEach((fn) => fn());
      },
    };
  }),
};

export const __getFeeds = () => feeds;
export const __resetFeeds = () => {
  Object.keys(feeds).forEach((k) => delete feeds[k]);
};

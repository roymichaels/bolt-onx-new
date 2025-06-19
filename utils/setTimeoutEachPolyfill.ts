if (typeof (setTimeout as any).each !== 'function') {
  const turn = (setTimeout as any).turn || function(fn: () => void) {
    return setTimeout(fn, 0);
  };

  (setTimeout as any).each = function<T>(list: T[], fn: (item: T) => any, done?: (res: any) => void, batch = 9) {
    (function process(arr: T[]) {
      const chunk = arr.splice(0, batch);
      let res: any;
      for (let i = 0; i < chunk.length; i++) {
        res = fn(chunk[i]);
        if (res !== undefined) break;
      }
      if (arr.length && res === undefined) {
        turn(() => process(arr));
      } else if (done) {
        done(res);
      }
    })(Array.from(list || []));
  };
}


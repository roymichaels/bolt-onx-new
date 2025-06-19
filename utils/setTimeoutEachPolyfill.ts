// Polyfill for setTimeout.each and related scheduling utilities used by GUN
// This mirrors the implementation bundled with GUN's shim module.
(function () {
  const sT: any = setTimeout as any;
  if (typeof sT.each === 'function') return;

  let last = 0;
  let count = 0;
  const hold = (sT.hold = sT.hold || 9);
  const check = (sT.check = sT.check ||
    (typeof performance !== 'undefined' ? performance : { now: () => Date.now() }));

  const setImmediateFn =
    typeof setImmediate !== 'undefined'
      ? setImmediate
      : (function () {
          if (typeof MessageChannel === 'undefined') return sT;
          const c = new MessageChannel();
          let fn: () => void;
          c.port1.onmessage = () => fn && fn();
          return (q: () => void) => {
            fn = q;
            c.port2.postMessage('');
          };
        })();

  sT.poll =
    sT.poll ||
    function (f: () => void) {
      if (hold >= check.now() - last && count++ < 3333) {
        f();
        return;
      }
      setImmediateFn(() => {
        last = check.now();
        count = 0;
        f();
      });
    };

  const turn = (sT.turn = sT.turn || function (f: () => void) {
    if (1 === queue.push(f)) {
      sT.poll(run);
    }
  });
  let queue: Array<() => void> = (turn.s = []);
  let idx = 0;
  let fn: () => void;
  function run() {
    if ((fn = queue[idx++])) {
      fn();
    }
    if (idx === queue.length || idx === 99) {
      queue = turn.s = queue.slice(idx);
      idx = 0;
    }
    if (queue.length) {
      sT.poll(run);
    }
  }

  sT.each = function <T>(list: T[], cb: (item: T) => any, done?: (r?: any) => void, batch = 9) {
    const u = undefined;
    (function process(arr: T[], L?: number, r?: any) {
      if ((L = (arr = (list || []).splice(0, batch)).length)) {
        for (let i = 0; i < L; i++) {
          if (u !== (r = cb(arr[i]))) {
            break;
          }
        }
        if (u === r) {
          turn(() => process(arr));
          return;
        }
      }
      done && done(r);
    })(list.slice());
  };
})();

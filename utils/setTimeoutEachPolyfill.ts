// Polyfill for `setTimeout.each` used internally by GUN.
// Some environments (like React Native Web) don't include this helper
// so we provide a tiny implementation before GUN is imported.
(function () {
  const st: any = setTimeout as any;
  if (typeof st.each === 'function') return;

  st.each = function <T>(
    list: T[],
    cb: (item: T) => any,
    done?: (r?: any) => void,
    batch = 9
  ) {
    let i = 0;
    const len = list.length;

    (function next() {
      const end = Math.min(i + batch, len);
      for (; i < end; i++) {
        const r = cb(list[i]);
        if (r !== undefined) {
          done && done(r);
          return;
        }
      }
      if (i < len) {
        st(next, 0);
      } else {
        done && done();
      }
    })();
  };
})();


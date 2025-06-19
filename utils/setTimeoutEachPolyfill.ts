// Polyfill for `setTimeout.each` used internally by GUN.
// Some environments (like React Native Web) don't include this helper
// so we provide a tiny implementation before GUN is imported.
(function () {
  const st: any = setTimeout as any;
  if (typeof st.each === 'function') return;

  st.each = function <T>(
    list: T[] | undefined,
    cb: (item: T) => any,
    done?: (r?: any) => void,
    batch = 9
  ) {
    list = list || [];
    const finish = typeof done === 'function' ? (done as (r?: any) => void) : undefined;
    let i = 0;
    const len = list.length;

    (function next() {
      const end = Math.min(i + batch, len);
      for (; i < end; i++) {
        const r = cb(list[i]);
        if (r !== undefined) {
          finish && finish(r);
          return;
        }
      }
      if (i < len) {
        st(next, 0);
      } else {
        finish && finish();
      }
    })(Array.from(list || []));
  };
})();

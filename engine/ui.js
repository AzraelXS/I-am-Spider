// YS engine · ui: toast messages, text that only touches the DOM when it changes, and the main loop
(function (YS) {
  YS.ui = {
    toast(msg, ms = 1500) {
      const t = document.getElementById('toast'); if (!t) return;
      t.textContent = msg; t.classList.add('on');
      clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), ms);
    },
    text(id, s) { const el = document.getElementById(id); if (el && el._v !== s) { el._v = s; el.textContent = s; } },
  };
  // requestAnimationFrame loop with clamped dt (seconds)
  YS.loop = fn => {
    let last = performance.now();
    const tick = now => { const dt = Math.min(0.05, (now - last) / 1000); if (YS.picture) YS.picture.tick(now - last); last = now; const t = performance.now(); fn(dt, now); YS.loop.spent += performance.now() - t; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  };
  YS.loop.spent = 0; // the time the page's own script has taken so far, ms (climb's speedtest.js)
})(globalThis.YS = globalThis.YS || {});

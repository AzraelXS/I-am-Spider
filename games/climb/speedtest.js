// climb · speed test: climb.html?speed   a page that finds out what is slow on this device, by itself, in about a minute: it
// switches parts of the game off one at a time and shows how many frames a second each leaves. For a phone or a tablet,
// where nothing else can be measured. Changes nothing that is saved. Then it loads the page once more with
// &aa=0 (gfx.js: no smoothed edges, which can only be picked when a page starts) and adds that to the table.
//   load: how long the page took to arrive, the lettering's file from Google (the page waits for it), and building the house up to
//   the first frame. sum: the same sum on every device, to compare their processors
//   (an iPad from iOS 27 on runs a plain http page without its fast compiler: open it over https, server.py --https)
//   script: the game's own time a frame (ms), what the browser and the graphics chip do after it not counted
(function (YS) {
  const qs = new URLSearchParams(location.search); if (!qs.has('speed') || !YS.climbGame) return;
  const { g, S, sp, view, me, match } = YS.climbGame, P = YS.picture, KEEP = 'ys-speed-test', norm = YS.math.norm;
  const box = document.createElement('div'); box.id = 'speedtest';
  box.style.cssText = 'position:fixed;z-index:99;right:12px;top:12px;max-height:calc(100% - 24px);overflow:auto;background:#0d131e;color:#fff;padding:12px 16px;border-radius:12px;font:600 15px/1.45 system-ui,sans-serif;font-variant-numeric:tabular-nums';
  document.body.append(box);
  const css = document.createElement('style'); document.head.append(css);
  const nil = () => {}, plain = { step: match.step, sun: S.sun, mirror: S.mirror, glaze: S.glaze, clear: S.clear, room: S.room, draw: g.draw, all: g.drawAll, many: g.many, k: g.ssao.k };
  const shadows = P.shadows;
  const reset = () => {
    match.step = plain.step; Object.assign(S, { sun: plain.sun, mirror: plain.mirror, glaze: plain.glaze, clear: plain.clear, room: plain.room });
    g.draw = plain.draw; g.drawAll = plain.all; g.many = plain.many; g.ssao.k = plain.k; css.textContent = ''; P.pick = P.res = 0.75; P.shadows = shadows;
  };
  const still = () => { match.step = nil; }, noMirror = () => { S.mirror = S.glaze = nil; }, noMaps = () => { S.sun = () => true; }, blank = () => { g.draw = g.drawAll = nil; noMirror(); noMaps(); g.ssao.k = 0; };
  const NOBLUR = '*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}', HIDE = 'body>*:not(#c):not(#speedtest){display:none!important}';
  const TESTS = [
    ['everything', nil], ['no frosted buttons', () => { css.textContent = NOBLUR; }], ['buttons hidden', () => { css.textContent = HIDE; }],
    ['fewest pixels', () => { P.pick = P.res = 0.35; }], ['no mirrors', noMirror], ['no clear panes', () => { S.clear = nil; }], ['shadows not updated', noMaps], ['no nooks', () => { g.ssao.k = 0; }],
    ['no room', () => { S.room = nil; }], ['pieces one by one', () => { g.many = false; }], ['game stands still', still],
    ['nothing drawn', blank], ['nothing at all', () => { blank(); still(); css.textContent = HIDE; }], ['everything, again', nil],
  ];
  const PLACES = [['in the hut', null], ['at the dresser', () => { sp.place([-290, 85.4, -522]); me.resetAim(); view.up = sp.up.slice(); view.h = norm([-0.3, 0, -1]); view.pitch = -0.05; view.dist = view.arm = 7; view.t = sp.p.slice(); }]];
  const second = qs.get('aa') === '0', kept = second && JSON.parse(sessionStorage.getItem(KEEP) || 'null') || { rows: [], load: '' }, rows = kept.rows;
  const secs = ms => (ms / 1000).toFixed(1) + ' s';
  const sum = () => { let best = Infinity; for (let k = 0; k < 4; k++) { const t = performance.now(); let a = [1, 2, 3], x = 0; for (let i = 0; i < 2e6; i++) { a = [a[1] * 0.5 + 1, a[2] * 0.5 + 1, a[0] * 0.5 + 1]; x += Math.sqrt(a[0]); } if (x > 0) best = Math.min(best, performance.now() - t); } return best; };
  // (asked for now, so called right after the game's own first frame)
  if (!second) requestAnimationFrame(() => {
    const now = performance.now(), n = performance.getEntriesByType('navigation')[0], f = performance.getEntriesByType('resource').find(e => /fonts\.googleapis/.test(e.name));
    const lettering = f ? f.responseEnd : 0, ready = n ? Math.max(n.responseEnd, lettering) : 0;
    kept.load = n ? `page arrived ${secs(n.responseEnd)} \u00b7 lettering ${f ? secs(lettering) : 'none'} \u00b7 built ${secs(now - ready)} \u00b7 first picture ${secs(now)}` : `first picture ${secs(now)}`;
  });
  const show = (now, done) => {
    const cell = r => r ? `<td style="text-align:right;padding-left:16px">${r[0]}</td><td style="text-align:right;padding-left:8px;opacity:.6;font-weight:400">${r[1]}</td>` : '<td></td><td></td>';
    box.innerHTML = `<b style="color:#ff761a">${done ? 'Done! Take a picture of this' : 'Testing: ' + now + '\u2026 (don\u2019t touch)'}</b><table style="border-spacing:0"><tr style="opacity:.6"><td></td>${PLACES.map(p => `<td colspan="2" style="text-align:right;padding-left:16px">${p[0]}</td>`).join('')}</tr>${rows.map(r => `<tr><td>${r[0]}</td>${cell(r[1])}${cell(r[2])}</tr>`).join('')}</table><small style="opacity:.7">frames a second, then script ms \u00b7 ${g.W}\u00d7${g.H} \u00b7 shadows ${shadows}<br>${kept.load}${kept.sum ? ' \u00b7 sum ' + kept.sum + ' ms' : ''} \u00b7 ${isSecureContext ? 'https' : 'plain http'}</small>`;
  };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // how it runs for `ms`: the middle of the times between frames would hide a stutter, so all of them
  const run = ms => new Promise(done => {
    let n = 0, t0 = 0, spent = 0;
    const tick = now => {
      if (!t0) { t0 = now; spent = YS.loop.spent; } else n++;
      if (n && now - t0 >= ms) done([Math.round(n * 1000 / (now - t0)), ((YS.loop.spent - spent) / n).toFixed(1)]); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  (async () => {
    reset(); show('getting ready'); await wait(2500); if (!second) kept.sum = Math.round(sum());
    const list = second ? [['no smoothed edges', nil]] : TESTS;
    for (const [i, [, go]] of PLACES.entries()) {
      if (go) go(); await wait(600);
      for (const [name, off] of list) {
        let row = rows.find(r => r[0] === name); if (!row) rows.push(row = [name]);
        reset(); off(); show(name + ', ' + PLACES[i][0]); await wait(450); row[i + 1] = await run(1300); reset();
      }
    }
    if (!second) { sessionStorage.setItem(KEEP, JSON.stringify(kept)); qs.set('aa', '0'); location.search = qs; return; }
    show('', true);
  })();
})(globalThis.YS);

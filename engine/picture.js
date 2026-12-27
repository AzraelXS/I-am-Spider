// YS engine · picture: how hard the graphics card works, picked by the player from a little menu (the cog by the title)
//   YS.picture.res       how much of the screen's sharpness is drawn now, per side (1 .. 0.35): gfx.js g.resize
//   YS.picture.pick      the player's pick of it: 'auto' (as sharp as runs smoothly), or one of those numbers
//   YS.picture.tick(ms)  each frame (ui.js YS.loop), how long since the last one: what 'auto' goes by
//   YS.picture.shadows   'best' (shadow maps and shaded nooks) | 'soft' (shadow maps only) | 'simple' (flat shadows)
//   YS.picture.set({res, shadows})   takes effect on the next frame, and is saved
//   YS.picture.button(after)   puts the cog right after that element (wardrobe-link.js: after the wardrobe link)
// A tablet and a phone want different picks, but a player's saves (YS.store) follow them to every device. So each pick
// is saved under the size of the screen it was made on: the iPad's stays with the iPad.
(function (YS) {
  // Automatic sharpness: YS.AutoSharp(floor).tick(ms since the last frame) -> how sharp to draw (1 .. floor). A browser won't say how
  // hard the graphics card works, so it goes by the time between frames, a second at a time. Too slow twice running: a
  // step down. Smooth for a while: a step up, on trial; if that is too much it goes back and waits longer before the next.
  // Slow even at the bottom: then it isn't (only) the pixels. A tablet saving its battery shows 30 frames a second whatever is drawn. So the
  // rate it gets there becomes the target, and it climbs again as far as that rate holds: no blur that buys nothing.
  // Now and then (RETRY), or when frames come sooner than that, it aims for 60 again
  const STEPS = [1, 0.85, 0.75, 0.65, 0.5], BEST = 1000 / 60, SLOW = 1.15, CALM = 6, LONGEST = 48, RETRY = 300;
  YS.AutoSharp = (floor = 0.5) => {
    const steps = STEPS.filter(s => s >= floor), last = steps.length - 1;
    let i = 0, target = BEST, times = [], sum = 0, skip = 90, slow = 0, calm = 0, wait = CALM, trial = 0, held = 0;
    const go = to => { i = Math.max(0, Math.min(last, to)); skip = 5; slow = calm = 0; };
    const judge = ms => {
      if (target > BEST && (ms < target * 0.85 || ++held >= RETRY)) { target = BEST; held = 0; wait = CALM; }
      if (ms <= target * SLOW) {
        slow = 0; calm++;
        if (trial && !--trial) wait = Math.min(wait, CALM); // (it held)
        if (i > 0 && calm >= wait) { go(i - 1); trial = 3; }
      } else if (trial) { trial = 0; wait = Math.min(LONGEST, wait * 2); go(i + 1); }
      else if (++slow >= 2) {
        if (i < last) go(i + (ms > target * 1.5 ? 2 : 1));
        else { target = ms; held = 0; slow = calm = 0; wait = 2; }
      }
    };
    return { get scale() { return steps[i]; }, get target() { return target; }, tick(ms) {
      if (ms > 250) { times = []; sum = 0; skip = 5; } // (the page was away)
      else if (skip > 0) skip--;
      else if (times.push(ms), (sum += ms) >= 1000) {
        const t = times.sort((a, b) => a - b).slice(0, Math.max(1, Math.floor(times.length * 0.9))); // (a hitch or two don't count)
        times = []; sum = 0; judge(t.reduce((a, b) => a + b, 0) / t.length);
      }
      return steps[i];
    } };
  };
  const RES = [['auto', 'Auto'], [1, 'Sharpest'], [0.75, 'Sharp'], [0.5, 'Medium'], [0.35, 'Chunky']];
  const SHADOWS = [['best', 'Best'], ['soft', 'Soft'], ['simple', 'Simple']];
  // (the short side first, so turning the device doesn't matter)
  const key = () => { const s = [screen.width, screen.height].map(Math.round).sort((a, b) => a - b); return `ys-picture-${s[0]}x${s[1]}`; };
  const known = (list, v) => list.some(([k]) => k === v);
  const P = YS.picture = { res: 1, pick: 'auto', shadows: 'best' };
  let auto = null; // (started afresh when picked. Never under 0.7 of a page's pixel a side, or a screen that isn't dense turns to mush)
  P.tick = ms => { if (P.pick !== 'auto') return; if (!auto) auto = YS.AutoSharp(Math.max(0.5, 0.7 / Math.min(2, window.devicePixelRatio || 1))); P.res = auto.tick(ms); };
  const take = o => { if (o && known(RES, o.res)) { if (o.res !== P.pick) { P.pick = o.res; auto = null; } P.res = P.pick === 'auto' ? auto ? auto.scale : 1 : P.pick; } if (o && known(SHADOWS, o.shadows)) P.shadows = o.shadows; };
  try { take(JSON.parse(YS.store.get(key()))); } catch (e) { /* unreadable: the defaults */ }
  P.set = o => { take(o); YS.store.set(key(), JSON.stringify({ res: P.pick, shadows: P.shadows })); };

  let box = null, cog = null, raf = 0;
  const rows = [];
  const row = (title, list, k) => {
    const h = document.createElement('h3'), r = document.createElement('div');
    h.textContent = title; r.className = 'row'; r.setAttribute('role', 'group'); r.setAttribute('aria-label', title);
    for (const [v, label] of list) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
      b.onclick = () => { P.set({ [k]: v }); show(); };
      rows.push(() => b.setAttribute('aria-pressed', String((k === 'res' ? P.pick : P[k]) === v))); r.append(b);
    }
    box.append(h, r);
  };
  const show = () => rows.forEach(f => f());
  function make() {
    box = document.createElement('div'); box.id = 'ys-picture'; box.className = 'modal'; box.hidden = true;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Picture settings');
    row('Sharpness', RES, 'res'); row('Shadows', SHADOWS, 'shadows');
    const p = document.createElement('p'), x = document.createElement('button');
    p.id = 'ys-picture-now'; x.type = 'button'; x.className = 'primary'; x.textContent = 'Done'; x.onclick = close;
    box.append(p, x); document.body.append(box);
    // keys pressed in here aren't the game's
    for (const t of ['keydown', 'keyup']) box.addEventListener(t, e => { e.stopPropagation(); if (t === 'keydown' && e.key === 'Escape') close(); });
  }
  // the game plays on behind the menu, so each pick shows at once; the line at the bottom counts what it costs
  function count() {
    let n = 0, t0 = performance.now(), told = false;
    const say = fps => {
      const c = document.getElementById('c'), size = c ? `${c.width} × ${c.height} pixels` : '';
      document.getElementById('ys-picture-now').textContent = [size, fps ? `${fps} frames a second` : 'counting…'].filter(Boolean).join(' · ');
    };
    const tick = now => {
      n++; if (!told) { told = true; say(0); }
      if (now - t0 >= 1000) { say(Math.round(n * 1000 / (now - t0))); n = 0; t0 = now; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  function close() { box.hidden = true; cancelAnimationFrame(raf); cog.setAttribute('aria-expanded', 'false'); cog.focus({ preventScroll: true }); }
  P.button = after => {
    cog = document.createElement('button'); cog.id = 'ys-cog'; cog.type = 'button'; cog.textContent = '\u2699\uFE0E'; cog.title = 'Picture settings';
    cog.setAttribute('aria-label', 'Picture settings'); cog.setAttribute('aria-expanded', 'false');
    cog.onclick = () => {
      if (!box) make();
      if (!box.hidden) return close();
      show(); box.hidden = false; cog.setAttribute('aria-expanded', 'true'); count();
      box.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
    };
    after.after(cog);
  };
})(globalThis.YS = globalThis.YS || {});

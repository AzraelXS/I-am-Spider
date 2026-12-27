// climb · toaster: a fifties one on the worktop, mint enamel with a chrome top, plugged in at the wall. A slice of toast
// stands up out of its back slot; the front one is empty, and really a slot: a spider can climb down into it.
//   YS.toaster({ c, socket }) -> { solids, decor, inside(p) }   c: the middle of its underside, its slots running along x and
//     its lever at the +x end; socket: the middle of the wall socket's face; inside(p): down in a slot (match.js: no flies)
// The body is 'plate's (sdf.js) with one outline, seen from the end: a middle with the slots cut into it, a plain piece at
// either side of that, and a cap at each end, its edges rounded (r). They're drawn as one mesh
(function (YS) {
  const { add, sub, norm } = YS.math;
  const MINT = [0.5, 0.78, 0.7], CHROME = [0.78, 0.81, 0.84], DARK = [0.13, 0.13, 0.15], HOLLOW = [0.2, 0.19, 0.19], WIRE = [0.62, 0.33, 0.18], CREAM = [0.93, 0.89, 0.79], RED = [0.8, 0.17, 0.13];
  const CRUST = [0.5, 0.29, 0.13], EDGE = [0.66, 0.42, 0.19], CRUMB = [0.87, 0.66, 0.36], BROWN = [0.78, 0.54, 0.26];
  const LONG = 12.6, SLOT = 7, COLLAR = 9.4; // cm from the middle to: an end, the end of a slot, the end of the plain pieces
  const R = 1.6, WIDE = 9, TOP = 18.5, LOW = 1.4, FLOOR = 4; // how round its ends are; half its width, its top and bottom; the slots' floor
  const IN = 1.8, OUT = 4.2, SNUG = 0.3; // a slot, from here to here either side of the middle; SNUG: as plant.js

  // the outline less R all round, from the bottom on the right, up and over and down the left: [across, up]
  const CORE = (() => {
    const w = WIDE - R, b = LOW + R, t = TOP - R, arc = (x, y, r, a0, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + 90 * i / n) * Math.PI / 180; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
    const right = [...arc(w - 0.4, b + 0.4, 0.4, -90, 3), [w, 5.6], [w, 6.2], [w, 7.2], [w, 7.8], ...arc(w - 2.6, t - 2.6, 2.6, 0, 5), [OUT, t], [IN, t]]; // (a corner at each slot's edge, so what is drawn meets there without a crack)
    return [...right, ...right.map(([x, y]) => [-x, y]).reverse()];
  })();
  // ...and pushed out by d
  const swell = d => CORE.map((q, i) => {
    const a = CORE[(i + CORE.length - 1) % CORE.length], b = CORE[(i + 1) % CORE.length], l = (p, s) => { const x = s[0] - p[0], y = s[1] - p[1], m = Math.hypot(x, y); return [y / m, -x / m]; };
    const m = l(a, q), n = l(q, b), x = m[0] + n[0], y = m[1] + n[1], k = d / Math.hypot(x, y); return [q[0] + x * k, q[1] + y * k];
  });
  const SKIN = swell(R), half = SKIN.length / 2;
  const slot = (a, b) => [[a, FLOOR], [b, FLOOR]], NOTCHED = [...SKIN.slice(0, half - 1), ...slot(OUT, IN), SKIN[half - 1], SKIN[half], ...slot(-IN, -OUT), ...SKIN.slice(half + 1)];
  // a slice, from the slot's floor up: [across, up]
  const SLICE = (() => { const right = [[6.8, 0], [6.8, 14.7], [7.1, 15.4], [7.15, 16.6], [6.7, 17.8], [5.6, 18.7], [3.6, 19.2], [1.2, 19.4]]; return [...right, ...right.map(([x, y]) => [-x, y]).reverse()]; })();

  YS.toaster = ({ c, socket }) => {
    const at = (x, y, z) => add(c, [x, y, z]), none = () => [];
    // a board of this outline: its middle at o, u and v the ways the outline goes, y through it
    const board = (o, u, y, v, out, h, more) => {
      const lo = [0, 1].map(k => Math.min(...out.map(q => q[k]))), hi = [0, 1].map(k => Math.max(...out.map(q => q[k]))), mid = lo.map((a, k) => (a + hi[k]) / 2);
      return { type: 'plate', F: { o, x: u, y, z: v }, out, h, mid, half: hi.map((b, k) => (b - lo[k]) / 2), c: add(o, add(u.map(q => q * mid[0]), v.map(q => q * mid[1]))), k: SNUG, facets: none, ...more };
    };
    const slab = (x0, x1, out, r = 0) => board(at((x0 + x1) / 2, 0, 0), [0, 0, 1], [1, 0, 0], [0, 1, 0], out, (x1 - x0) / 2 - r, { r, o: { spec: 0.85 } });
    const body = [slab(-SLOT, SLOT, NOTCHED), ...[-1, 1].flatMap(s => [slab(...[s * SLOT, s * COLLAR].sort((a, b) => a - b), SKIN), slab(...[s * SLOT, s * LONG].sort((a, b) => a - b), CORE, R)])];
    const paint = y => y > 16.6 || y > 5.6 && y < 6.2 || y > 7.2 && y < 7.8 ? CHROME : MINT;
    body[0].facets = () => {
      const G = YS.facets(), n = SKIN.length;
      const strip = (A, x0, B, x1, i, col, lean = 0) => { const j = (i + 1) % A.length; G.quad(at(x0, A[i][1], A[i][0]), at(x1, B[i][1], B[i][0]), at(x1, B[j][1], B[j][0]), at(x0, A[j][1], A[j][0]), [lean, A[i][0] - A[j][0], A[j][1] - A[i][1]], col); };
      NOTCHED.forEach(([a, b], i) => { const q = NOTCHED[(i + 1) % NOTCHED.length], deep = Math.abs(a) <= OUT && Math.min(b, q[1]) === FLOOR; strip(NOTCHED, -SLOT, NOTCHED, SLOT, i, deep ? HOLLOW : paint((b + q[1]) / 2)); });
      const rings = [0, 1, 2, 3].map(j => { const a = j * Math.PI / 6; return [swell(R * Math.cos(a) || 1e-9), LONG - R + R * Math.sin(a)]; });
      for (const s of [-1, 1]) {
        for (let i = 0; i < n; i++) {
          const col = paint((SKIN[i][1] + SKIN[(i + 1) % n][1]) / 2);
          strip(SKIN, s * SLOT, SKIN, s * (LONG - R), i, col);
          for (let j = 0; j < 3; j++) strip(rings[j][0], s * rings[j][1], rings[j + 1][0], s * rings[j + 1][1], i, col, s * (j + 0.5) * 0.4);
          const p = CORE[i], q = CORE[(i + 1) % n], m = at(s * LONG, 9.5, 0); G.quad(m, at(s * LONG, p[1], p[0]), at(s * LONG, q[1], q[0]), m, [s, 0, 0], MINT);
        }
        for (const e of [-1, 1]) G.quad(at(s * SLOT, FLOOR, e * IN), at(s * SLOT, TOP, e * IN), at(s * SLOT, TOP, e * OUT), at(s * SLOT, FLOOR, e * OUT), [-s, 0, 0], HOLLOW);
      }
      // the wires that do the toasting, across both sides of the empty slot
      for (const [z, s] of [[IN + 0.05, 1], [OUT - 0.05, -1]]) for (let y = 6; y < 17; y += 1.8) G.quad(at(-6.6, y, z), at(6.6, y, z), at(6.6, y + 0.22, z), at(-6.6, y + 0.22, z), [0, 0, s], WIRE);
      return G.list();
    };

    // the toast fills its slot to within a hair, so nothing can get stuck down beside it
    const toast = board(at(0, FLOOR, -(IN + OUT) / 2), [1, 0, 0], [0, 0, 1], [0, 1, 0], SLICE, 1.05, { o: { spec: 0.1 } });
    toast.facets = () => {
      const G = YS.facets(), z = -(IN + OUT) / 2, p = (q, s, k = 1) => at(q[0] * k, FLOOR + 10 + (q[1] - 10) * k, z + s * 1.05);
      SLICE.forEach((a, i) => {
        const b = SLICE[(i + 1) % SLICE.length];
        G.quad(p(a, -1), p(b, -1), p(b, 1), p(a, 1), [b[1] - a[1], a[0] - b[0], 0], CRUST);
        for (const s of [-1, 1]) [[1, 0.94, EDGE], [0.94, 0.8, CRUMB], [0.8, 0, BROWN]].forEach(([k, l, col]) => G.quad(p(a, s, k), p(b, s, k), p(b, s, l), p(a, s, l), [0, 0, s], col));
      });
      return G.list();
    };

    const box = (x0, y0, z0, x1, y1, z1, col, o) => ({ type: 'box', min: at(x0, y0, z0), max: at(x1, y1, z1), col, o });
    const turned = (y, z, prof) => YS.lathe({ c: at(LONG, y, z), up: [1, 0, 0], sides: 14, prof, o: { spec: 0.6 } });
    const lever = turned(14, 0, [[0, -0.3, CHROME], [0.4, -0.3, CHROME], [0.4, 1.1, RED], [1.15, 1.2, RED], [1.4, 1.9, RED], [1.15, 2.6, RED], [0, 2.8, RED]]);
    const dial = turned(6.2, 4, [[0, -0.2, CHROME], [1.7, -0.2, CHROME], [1.7, 0.25, DARK], [1.35, 0.3, DARK], [1.2, 1, DARK], [0, 1.05, DARK]]);
    // the flex: out of the end away from the lever, down along the worktop and up to its plug
    const S = socket, end = at(-LONG, 3.6, -3), lie = c[1] + 0.35;
    const flex = [add(end, [0.6, 0, 0]), add(end, [-1.4, -0.3, 0]), add(end, [-2.8, -1.6, -0.6]), [end[0] - 4.2, lie + 0.2, end[2] - 1.8], [end[0] - 5.6, lie, end[2] - 4], [S[0] + 1.6, lie, S[2] + 5.6], [S[0] + 0.5, lie + 0.5, S[2] + 4], [S[0], lie + 2.2, S[2] + 3.2], [S[0], S[1] - 2.6, S[2] + 2.9], [S[0], S[1] - 1, S[2] + 2.3]];
    const cord = YS.tube({ pts: flex, rs: flex.map(() => 0.35), side: norm([0.35, 0.3, 0.9]), cols: [DARK], sides: 6, o: { spec: 0.3 } }); cord.k = SNUG;
    const wall = (x0, y0, x1, y1, z0, z1, col) => ({ type: 'box', min: [S[0] + x0, S[1] + y0, S[2] + z0], max: [S[0] + x1, S[1] + y1, S[2] + z1], col, o: { spec: 0.4 } });
    return {
      solids: [box(-LONG - 0.15, 0, -WIDE - 0.15, LONG + 0.15, 2.4, WIDE + 0.15, DARK, { spec: 0.5 }), ...body, toast, lever, dial, wall(-4, -4, 4, 4, -0.8, 0, CREAM), wall(-1.6, -1.6, 1.6, 1.6, -0.2, 2.4, DARK), cord],
      decor: [box(LONG, 5, -0.35, LONG + 0.25, 15.6, 0.35, DARK), box(LONG + 1, 6.2, 3.88, LONG + 1.3, 7.3, 4.12, CREAM)],
      inside: p => { const q = sub(p, c), z = Math.abs(q[2]); return Math.abs(q[0]) < SLOT && z > IN && z < OUT && q[1] > FLOOR && q[1] < TOP + 0.5; },
    };
  };
})(globalThis.YS = globalThis.YS || {});

// climb · tank: a jumping spider keeper's clear acrylic enclosures, and what goes in them, at real sizes (cm): after the
// ones on a real dresser. Everything in them can be climbed, the acrylic too.
//   YS.tank({ c, w, d, h, front, roof, lip, top, soil, slide, drop }) -> { solids, decor, exit, soil, at(x, y, z) }
//     c: the middle of its underside; w, d, h: across, deep, high; its door is in front (+z), slid open to the right by `slide`, or (drop) let down
//       on a hinge along its foot
//     front: how high the front is, when lower than the back (its lid slopes); roof: how far a gable rises over h
//     lip: how high the strip under the door is; top: how far under the lid the door ends; soil: how deep the soil is
//     at(x, y, z): a point in it: from its middle, up from its soil. soil: how high that is. exit: {inside(p), out}
//   YS.clearCup(c, r, h) -> { solids, decor, p }   a clear feeding cup, on the wall by magnets; p: where a fly sits in it
//   YS.toadstoolHut(c, cap) -> { solids, inside(p), start }   a fat stem hollowed out for a spider, a round way in (+z), a spotted cap
//   YS.toadstool(c, r, h, cap)   YS.roundHide(c, r, out, col)   YS.bloom(p, n, size, cols)   YS.sprig(pts, size, n)
//   YS.logBridge(a, b, sag)   logs strung on two cords      YS.magnet(p, out)
// Clear things: a solid with o.clear is only walked on (the camera sees through it, sdf.js), and what is drawn of it is
// a decor with o.clear, see-through, over everything else (scene.js)
(function (YS) {
  const { add, sub, mul, dot, cross, norm, lerp, len } = YS.math;
  const T = 0.3, PANE = [0.8, 0.92, 0.95], RIM = [0.86, 0.95, 0.97], SOIL = [0.16, 0.11, 0.08], CRUMB = [0.26, 0.18, 0.12], BARK = [0.45, 0.32, 0.22], STEEL = [0.72, 0.74, 0.78], LEAF = [0.26, 0.52, 0.24], LEAF2 = [0.36, 0.62, 0.3];
  const CREAM = [0.93, 0.88, 0.76], INNER = [0.72, 0.58, 0.42], WHITE = [0.96, 0.95, 0.92], SNUG = 0.3;

  // a flat board from its corners (in order round it) and which way it faces: a plate (sdf.js)
  const board = (pts, n, h = T / 2, more) => {
    const o = pts.reduce((a, p) => add(a, mul(p, 1 / pts.length)), [0, 0, 0]), y = norm(n), x = norm(sub(pts[1], pts[0])), z = cross(x, y);
    let out = pts.map(p => [dot(sub(p, o), x), dot(sub(p, o), z)]);
    if (out.reduce((s, a, i) => { const b = out[(i + 1) % out.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) < 0) out = out.reverse();
    const lo = [0, 1].map(k => Math.min(...out.map(q => q[k]))), hi = [0, 1].map(k => Math.max(...out.map(q => q[k])));
    return { type: 'plate', F: { o, x, y, z }, out, h, mid: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2], half: [(hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2], c: o, facets: () => [], ...more };
  };
  // clear sheets as drawn: one see-through face each, and a bright line round it, as cut acrylic has
  const sheets = (list, dots = []) => {
    const pane = { type: 'mesh', o: { clear: true, alpha: 0.075, spec: 0.5, noCast: true }, facets() {
      const G = YS.facets(); for (const { pts, n } of list) for (let i = 1; i + 1 < pts.length; i++) G.quad(pts[0], pts[i], pts[i + 1], pts[i + 1], n, PANE); return G.list();
    } };
    const rim = { type: 'mesh', o: { clear: true, alpha: 0.42, spec: 0.6, e: 0.12, noCast: true }, facets() {
      const G = YS.facets();
      for (const { pts, n } of list) {
        const mid = pts.reduce((a, p) => add(a, mul(p, 1 / pts.length)), [0, 0, 0]);
        pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], e = norm(sub(q, p)); let u = cross(n, e); if (dot(u, sub(mid, p)) < 0) u = mul(u, -1); u = mul(norm(u), 0.28); G.quad(p, q, add(q, u), add(p, u), n, RIM); });
      }
      for (const { p, u, v, n } of dots) G.quad(add(p, u), add(p, v), sub(p, u), sub(p, v), n, WHITE); // (the air holes)
      return G.list();
    } };
    return [pane, rim];
  };

  YS.magnet = (p, out) => YS.lathe({ c: sub(p, mul(norm(out), 0.3)), up: out, sides: 14, o: { spec: 0.9, noCast: true }, prof: [[0, 0, STEEL], [0.5, 0, STEEL], [0.55, 0.06, STEEL], [0.55, 0.6, STEEL], [0.48, 0.66, STEEL], [0, 0.66, STEEL]] });

  YS.tank = ({ c, w, d, h, front = h, roof = 0, lip = 3.6, drop = false, top = drop ? 1.2 : 3, soil = 2.2, slide = 0.68 * w }) => {
    const [cx, y0, cz] = c, x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, P = (x, y, z) => [x, y0 + y, z], list = [], dots = [];
    const put = (pts, n) => list.push({ pts, n });
    const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
    put([P(x0, 0.15, z0), P(x1, 0.15, z0), P(x1, 0.15, z1), P(x0, 0.15, z1)], Y);
    const gable = z => roof ? [P(x1, h, z), P(cx, h + roof, z), P(x0, h, z)] : [P(x1, z > cz ? front : h, z), P(x0, z > cz ? front : h, z)];
    put([P(x0, 0, z0), P(x1, 0, z0), ...gable(z0)], Z);
    for (const x of [x0, x1]) {
      put([P(x, 0, z0), P(x, 0, z1), P(x, front, z1), P(x, h, z0)], X);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) dots.push({ p: P(x, lip + 2 + j * (front - lip - 4) / 6, cz - 2.4 + i * 1.6), u: [0, 0.16, 0], v: [0, 0, 0.16], n: X });
    }
    if (roof) for (const x of [x0, x1]) put([P(x, h, z0), P(x, h, z1), P(cx, h + roof, z1), P(cx, h + roof, z0)], norm([(x < cx ? -1 : 1) * roof, w / 2, 0]));
    else put([P(x0, h, z0), P(x1, h, z0), P(x1, front, z1), P(x0, front, z1)], norm([0, d, h - front]));
    put([P(x0, 0, z1), P(x1, 0, z1), P(x1, lip, z1), P(x0, lip, z1)], Z);
    const y1 = front - top; put([P(x0, y1, z1), P(x1, y1, z1), ...gable(z1)], Z);
    if (!drop) for (let i = 0; i < 9; i++) dots.push({ p: P(x0 + (i + 1) * w / 10, y1 + 1.2, z1), u: [0.16, 0, 0], v: [0, 0.16, 0], n: Z });
    const dx = x0 + slide, dz = z1 + 0.3, across = (a, b, y, Y, z) => [P(a, y, z), P(b, y, z), P(b, Y, z), P(a, Y, z)], rails = [], catches = [];
    if (drop) {
      // the door is hinged along its foot and latched at its top: let down, its far edge rests on what the enclosure stands on, a ramp
      const long = y1 - lip - 0.2, s = (lip - 0.2) / long, k = Math.sqrt(1 - s * s), on = (x, t, up) => P(x, lip - s * t + k * up, dz + k * t + s * up), n = [0, k, s];
      put([on(x0 + 0.1, 0, 0), on(x1 - 0.1, 0, 0), on(x1 - 0.1, long, 0), on(x0 + 0.1, long, 0)], n);
      for (const x of [x0 + 2.4, x1 - 2.4]) catches.push({ type: 'cap', a: P(x - 0.9, lip, dz), b: P(x + 0.9, lip, dz), r: 0.24, col: RIM, o: { spec: 0.7, noCast: true } }); // its hinges
      catches.push({ type: 'cap', a: P(cx - 0.8, y1 + 0.6, z1 + 0.35), b: P(cx + 0.8, y1 + 0.6, z1 + 0.35), r: 0.26, col: RIM, o: { spec: 0.7, noCast: true } }, // the latch, and the tab on the door that goes under it
        { type: 'cap', a: on(cx - 0.5, long - 0.6, 0.3), b: on(cx + 0.5, long - 0.6, 0.3), r: 0.22, col: RIM, o: { spec: 0.7, noCast: true } });
    } else {
      // the door slides sideways, in a rail along the strip under it and one along the strip over it (only drawn): pushed open
      // to the right. What holds it shut are two magnets on its own left edge, so they go where it goes
      put(across(dx, dx + w, lip - 0.4, y1 + 0.4, dz), Z);
      for (const y of [lip - 0.6, y1]) rails.push({ pts: across(x0, x1, y, y + 0.6, dz + 0.3), n: Z });
      for (const y of [lip + 1.2, y1 - 1.2]) catches.push(YS.magnet(P(dx + 0.9, y, dz + 0.42), Z));
    }
    const top0 = y0 + T + soil, solids = [
      ...list.map(({ pts, n }) => board(pts, n, T / 2, { o: { clear: true } })),
      { type: 'box', min: [x0 + 0.16, y0 + T, z0 + 0.16], max: [x1 - 0.16, top0, z1 - 0.16], col: SOIL, o: { spec: 0.02 } },
    ];
    const wild = n => { const v = Math.sin(n * 12.9898 + cx) * 43758.5453; return v - Math.floor(v); };
    const decor = [...sheets([...list, ...rails], dots),
      ...Array.from({ length: 26 }, (_, i) => { const s = 0.12 + 0.2 * wild(i), x = x0 + 0.7 + (w - 1.4) * wild(i + 50), z = z0 + 0.7 + (d - 1.4) * wild(i + 90); return { type: 'rbox', c: [x, top0 + 0.05, z], h: [s, 0.09, s * 0.7], a: i, col: i % 3 ? CRUMB : BARK, o: { spec: 0.02, noCast: true } }; }),
      ...catches];
    // the way out, for robots (roam.js)
    const exit = { inside: p => p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y0 + h + roof && p[2] > z0 && p[2] < z1 + 0.6, out: [drop ? cx : x0 + slide / 2, y0 + lip + 1, z1 + 3] };
    return { solids, decor, exit, soil: top0, at: (x, y, z) => [cx + x, top0 + y, cz + z] };
  };

  YS.clearCup = (c, r = 1.8, h = 1.7) => {
    const N = 18, way = i => [Math.cos(i / N * 2 * Math.PI), 0, Math.sin(i / N * 2 * Math.PI)], at = (i, y, k = r) => add(c, add(mul(way(i), k), [0, y, 0]));
    const wall = { type: 'mesh', o: { clear: true, alpha: 0.16, spec: 0.8, noCast: true }, facets() { const G = YS.facets(); for (let i = 0; i < N; i++) { G.quad(at(i, 0), at(i + 1, 0), at(i + 1, h), at(i, h), way(i + 0.5), PANE); G.quad(c, at(i, 0.1), at(i + 1, 0.1), at(i + 1, 0.1), [0, 1, 0], PANE); } return G.list(); } };
    const rim = { type: 'mesh', o: { clear: true, alpha: 0.6, spec: 0.9, e: 0.15, noCast: true }, facets() { const G = YS.facets(); for (let i = 0; i < N; i++) for (const [y, k] of [[h, r - 0.18], [0.02, r - 0.14]]) G.quad(at(i, y), at(i + 1, y), at(i + 1, y, k), at(i, y, k), [0, 1, 0], RIM); return G.list(); } };
    return { solids: [{ type: 'cup', c, r, h, t: 0.16, f: 0.16, o: { clear: true } }], decor: [wall, rim], p: add(c, [0.3, 0.16 + 0.12 * YS.CUP_FLY, 0.2]) };
  };
  YS.CUP_FLY = 0.88; // (YS.CLIMB's L, which isn't there yet when the places are made)

  // ---- toadstools ----
  const SPOTS = sides => { const out = []; for (let k = 0; k < sides; k++) { if (k % 3 === 0) out.push([4, k, 0.5, 0.5, 0.36, 0.42]); if (k % 4 === 2) out.push([5, k, 0.45, 0.5, 0.34, 0.4]); if (k % 5 === 1) out.push([6, k, 0.4, 0.5, 0.26, 0.4]); } return out; };
  const capOf = (c, prof, col) => YS.lathe({ c, sides: 20, o: { spec: 0.75 }, prof: prof.map(([r, y], i) => [r, y, i < 3 ? CREAM : col]), spots: SPOTS(20), spotCol: WHITE });
  YS.toadstoolHut = (c, col) => {
    const R = 2.9, r = 2.5, M = 1.55, ring = (q, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [Math.max(0, q * Math.sin(t)), q * Math.cos(t)]; });
    const a = Math.asin(M / R), b = Math.asin(M / r), outer = ring(R, Math.PI, a, 9), inner = ring(r, b, Math.PI, 8); outer[0][0] = inner[8][0] = 0;
    const stem = YS.lathe({ c, up: [0, 0, 1], sides: 24, o: { spec: 0.3, e: 0.16 }, prof: [...outer.map(q => [...q, CREAM]), ...inner.map(q => [...q, INNER])] });
    // (its underside runs inside the stem's own wall, so that it doesn't show, nor bump, within)
    const cap = capOf(c, [[0, 2.72], [1.2, 2.44], [2.2, 1.72], [4.15, 1.7], [4.45, 2.05], [4.2, 2.9], [3.3, 4], [1.8, 4.85], [0, 5.15]], col);
    return { solids: [stem, cap], inside: p => len(sub(p, c)) < r, start: add(c, [0, -r + 0.3, -0.5]) };
  };
  YS.toadstool = (c, r, h, col) => [
    capOf(add(c, [0, h, 0]), [[0, -0.1], [0.5, -0.1], [0.94, -0.12], [1, 0.05], [0.96, 0.25], [0.78, 0.52], [0.5, 0.7], [0.2, 0.8], [0, 0.82]].map(q => mul([...q, 0], r)), col),
    YS.lathe({ c, sides: 12, o: { spec: 0.3 }, prof: [[0, 0, CREAM], [r * 0.36, 0, CREAM], [r * 0.24, h * 0.5, CREAM], [r * 0.3, h, CREAM], [0, h, CREAM]] })];
  // a ball hollowed out, its round way in facing out
  YS.roundHide = (c, R, out, col) => {
    const r = R - 0.3, M = R * 0.62, arc = (q, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [Math.max(0, q * Math.sin(t)), q * Math.cos(t), col]; });
    const A = arc(R, Math.PI, Math.asin(M / R), 9), B = arc(r, Math.asin(M / r), Math.PI, 8); A[0][0] = B[8][0] = 0;
    return { solids: [YS.lathe({ c, up: out, sides: 24, o: { spec: 0.4 }, prof: [...A, ...B] })], inside: p => len(sub(p, c)) < r };
  };

  // ---- silk flowers and plastic greenery: petals and leaves as thin boards ----
  const SHAPE = [[0, 0], [0.3, -0.26], [0.66, -0.3], [1, 0], [0.66, 0.3], [0.3, 0.26]];
  const petal = (p, along, face, size, col, tip = col) => {
    const x = norm(along), y = norm(sub(face, mul(x, dot(x, face)))), z = cross(x, y), at = ([a, b], s = 0) => add(p, add(add(mul(x, a * size), mul(z, b * size)), mul(y, s * 0.05)));
    const s = board(SHAPE.map(q => at(q)), y, 0.05, { k: SNUG, o: { spec: 0.35 } }), mid = at([0.5, 0]);
    s.facets = () => { const G = YS.facets(); for (let i = 0; i < 6; i++) { const a = SHAPE[i], b = SHAPE[(i + 1) % 6]; for (const e of [-1, 1]) G.quad(add(mid, mul(y, e * 0.05)), at(a, e), at(b, e), at(b, e), mul(y, e), a[0] + b[0] > 1.2 ? tip : col); } return G.list(); };
    return s;
  };
  YS.bloom = (p, n, size, [col, tip, heart]) => {
    const y = norm(n), x = norm(cross(y, Math.abs(y[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), z = cross(x, y);
    return [...Array.from({ length: 5 }, (_, i) => { const a = i * 2 * Math.PI / 5 + 0.3, w = add(mul(x, Math.cos(a)), mul(z, Math.sin(a))); return petal(add(p, mul(w, 0.1 * size)), add(w, mul(y, 0.4)), sub(y, mul(w, 0.4)), size, col, tip); }),
      { type: 'sph', c: add(p, mul(y, 0.12 * size)), r: 0.2 * size, col: heart, o: { spec: 0.3 }, k: SNUG }];
  };
  YS.twig = (pts, r0, r1, col = BARK) => { const s = YS.tube({ pts, rs: pts.map((_, i) => r0 + (r1 - r0) * i / (pts.length - 1)), side: norm(cross(sub(pts[pts.length - 1], pts[0]), [0.3, 0.1, 1])), cols: [col, mul(col, 0.86)], sides: 8, o: { spec: 0.1 } }); return s; };
  YS.sprig = (pts, size, n) => {
    const out = [YS.twig(pts, 0.14, 0.09, LEAF)]; out[0].k = SNUG;
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / n * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(t)), p = lerp(pts[j], pts[j + 1], t - j), up = norm(sub(pts[j + 1], pts[j])), a = i * 2.4, w = [Math.cos(a), 0.25, Math.sin(a)];
      out.push(petal(p, add(w, mul(up, 0.4)), add([0, 1, 0], mul(w, -0.3)), size * (1 - 0.3 * i / n), i % 2 ? LEAF : LEAF2));
    }
    return out;
  };
  // from a to b, hanging down sag in the middle: a log every so often, across it
  YS.logBridge = (a, b, sag, long = 3) => {
    const n = Math.round(len(sub(b, a)) * 1.12), at = t => add(lerp(a, b, t), [0, -4 * sag * t * (1 - t), 0]), side = norm(cross(sub(b, a), [0, 1, 0])), W = [0.68, 0.5, 0.32], C = [0.8, 0.7, 0.5];
    const ends = s => Array.from({ length: n + 1 }, (_, i) => add(at(i / n), mul(side, s * long * 0.36)));
    return {
      solids: Array.from({ length: n - 1 }, (_, i) => { const p = at((i + 1) / n); return { type: 'cap', a: add(p, mul(side, -long / 2)), b: add(p, mul(side, long / 2)), r: 0.42, col: i % 2 ? W : mul(W, 0.88), o: { spec: 0.1 }, k: 0.8 }; }),
      decor: [-1, 1].flatMap(s => ends(s).slice(1).map((p, i) => ({ type: 'cap', a: ends(s)[i], b: p, r: 0.13, col: C, o: { spec: 0.05 } }))),
    };
  };
})(globalThis.YS = globalThis.YS || {});

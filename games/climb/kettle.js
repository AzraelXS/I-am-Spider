// climb · kettle: the red enamel kettle on the hob, hollow, its lid slid half off: a spider can climb in at the top, or
// up its spout. Boil it with one inside and out it goes (cooker.js: the steam; match.js: the spider).
//   YS.tube({ pts, rs, side, cols, sides, inward }) -> a solid 'tube' (sdf.js) with facets(): a bent rod or, inward, the
//     inside of a pipe. side: square to the plane it bends in; cols: a colour for each length
//   YS.kettle({ c, to }) -> K: standing at c, its spout toward `to` (level)
//     K.solids: [the pot (type 'kettle'), its lid (o.lid: cooker.js draws it, it rattles), its handle]
//     K.inside(p): in the pot or up the spout?   K.path: from inside the pot up the spout to K.nozzle   K.dir: the way it points
// The pot is a carving: (outer + spout) less (inner + bore). sdf.js works its distance out so, and facets() cuts the
// drawn surfaces where they run into each other, so the hole into the spout is a real one
(function (YS) {
  const { add, sub, mul, dot, cross, norm, lerp, len } = YS.math;

  YS.tube = ({ pts, rs, side, cols, sides = 10, inward = false, o }) => ({ type: 'tube', pts, rs, o, facets() {
    const F = YS.facets(), at = i => {
      const t = norm(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)])), n = cross(side, t);
      return k => { const a = k / sides * 2 * Math.PI; return add(pts[i], add(mul(n, rs[i] * Math.cos(a)), mul(side, rs[i] * Math.sin(a)))); };
    };
    const rings = pts.map((_, i) => at(i));
    for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < sides; k++) {
      const a = rings[i](k), b = rings[i + 1](k + 1);
      F.quad(a, rings[i + 1](k), b, rings[i](k + 1), mul(sub(lerp(a, b, 0.5), lerp(pts[i], pts[i + 1], 0.5)), inward ? -1 : 1), cols[Math.min(i, cols.length - 1)]);
    }
    return F.list();
  } });

  // the part of some triangles where f (a distance) is above 0: split small near the edge, then cut along it
  function clip(tris, f, deep = 3) {
    const out = [];
    const go = (a, b, c, n, d) => {
      const v = [f(a), f(b), f(c)], size = Math.max(len(sub(a, b)), len(sub(b, c)), len(sub(c, a)));
      if (v.every(x => x > size)) { out.push([a, b, c, n]); return; }
      if (v.every(x => x < -size)) return;
      if (d) { const ab = lerp(a, b, 0.5), bc = lerp(b, c, 0.5), ca = lerp(c, a, 0.5); go(a, ab, ca, n, d - 1); go(b, bc, ab, n, d - 1); go(c, ca, bc, n, d - 1); go(ab, bc, ca, n, d - 1); return; }
      const p = [a, b, c], poly = [];
      for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (v[i] > 0) poly.push(p[i]); if (v[i] > 0 !== v[j] > 0) poly.push(lerp(p[i], p[j], v[i] / (v[i] - v[j]))); }
      for (let i = 2; i < poly.length; i++) out.push([poly[0], poly[i - 1], poly[i], n]);
    };
    for (const [a, b, c, n] of tris) go(a, b, c, n, deep);
    return out;
  }

  const RED = [0.8, 0.17, 0.13], DEEP = [0.68, 0.13, 0.11], TRIM = [0.13, 0.13, 0.15], CREAM = [0.92, 0.88, 0.78], TIDE = [0.8, 0.72, 0.58], STEEL = [0.6, 0.64, 0.68];
  // the pot's outside and inside, half its outline (cm out from its middle, cm up). WALL thick
  const OUTER = [[0, 0, TRIM], [7.4, 0, TRIM], [8.3, 0.6, DEEP], [9, 2.2, RED], [9.2, 4.2, RED], [8.9, 6.6, RED], [8, 9, RED], [6.6, 11, RED], [5.3, 12.1, TRIM], [5, 12.6, TRIM]];
  const INNER = [[4.5, 12.6, CREAM], [4.9, 11.75, CREAM], [6.2, 10.6, CREAM], [7.55, 8.7, CREAM], [8.4, 6.4, TIDE], [8.65, 5.7, CREAM], [8.7, 4.2, CREAM], [8.5, 2.4, CREAM], [7.9, 1, CREAM], [7.1, 0.5, CREAM], [0, 0.5, CREAM]];
  const RIM = 12.6, OVER = 5; // OVER: the hollow (and the bore) carry on this far past their openings, so nothing shuts them
  const WALL = 0.45, LIP = 1.17; // the spout's wall, and how far its rounded lip reaches past its last ring
  // the spout: a curve from inside the pot, out through its side and up (in cm toward `to`, cm up), and its thickness
  const CURVE = [[5.6, 3.6], [10.2, 4.2], [12, 8.95], [14.4, 12.4]], THICK = [2.4, 1.75], RINGS = 9;

  YS.kettle = ({ c, to }) => {
    const H = norm([to[0] - c[0], 0, to[2] - c[2]]), S = cross(H, [0, 1, 0]), at = (h, y, s = 0) => add(c, add(add(mul(H, h), mul(S, s)), [0, y, 0]));
    const pts = Array.from({ length: RINGS }, (_, i) => { const t = i / (RINGS - 1), u = 1 - t, b = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return at(...[0, 1].map(k => CURVE.reduce((v, q, j) => v + q[k] * b[j], 0))); });
    const thick = pts.map((_, i) => THICK[0] + (THICK[1] - THICK[0]) * i / (RINGS - 1)), end = pts[RINGS - 1], R = THICK[1];
    const dir = norm(sub(at(...CURVE[3]), at(...CURVE[2]))), past = d => add(end, mul(dir, d));

    // what sdf.js carves it from
    const up = [0, 1, 0], pot = prof => ({ type: 'lathe', c, up, prof });
    const outer = pot([...OUTER, [0, RIM]]), inner = pot([[0, 0.5], ...INNER.slice(0, -1).reverse(), [4.5, RIM + OVER], [0, RIM + OVER]]);
    const spout = { type: 'tube', pts, rs: thick }, bore = { type: 'tube', pts: [...pts, past(OVER)], rs: [...thick, R].map(r => r - WALL) };
    const reach = Math.max(...[...pts, at(9.2, 0), at(0, RIM)].map(p => len(sub(p, c)))) + 2;
    const facets = () => {
      const ev = YS.Sdf.eval, by = [];
      // lap: how far past the cut it carries on (the drawn spout is ten-sided, a little inside the round hole)
      const cut = (solid, f, lap = 0) => { for (const { col, tris } of solid.facets()) by.push({ col, tris: clip(tris, p => ev(f, p).d + lap) }); };
      cut(YS.lathe({ c, prof: [...OUTER, INNER[0]], sides: 24 }), spout, 0.2); // (its outer skin stops inside the spout's wall)
      cut(YS.lathe({ c, prof: INNER, sides: 24 }), bore, 0.13);
      cut(YS.tube({ pts: [...pts, past(0.7), past(LIP)], rs: [...thick, Math.sqrt(R * R - 0.49), R - WALL], side: S, cols: [...pts.slice(2).map(() => RED), TRIM] }), outer);
      cut(YS.tube({ pts: [...pts, past(LIP)], rs: [...thick, R].map(r => r - WALL), side: S, cols: [...pts.slice(2).map(() => CREAM), TRIM], inward: true }), inner);
      return by;
    };
    const kettle = { type: 'kettle', c, reach, outer, inner, spout, bore, facets, o: { spec: 0.9 },
      mouths: [{ c: at(0, RIM), dir: up, r: 4.5, k: 0, of: 'pot' }, { c: past(LIP), dir, r: R - WALL, k: (R - WALL) / LIP, of: 'spout' }] };

    // the lid, slid back off half the opening, flat on the rim
    const lid = YS.lathe({ c: at(-3.4, RIM + 0.03), sides: 20, o: { spec: 0.9, lid: true },
      prof: [[0, 0, CREAM], [4.9, 0, TRIM], [5.1, 0.25, RED], [4.7, 0.55, RED], [3, 1.1, RED], [0.9, 1.35, TRIM], [0.6, 1.5, TRIM], [0.55, 1.9, TRIM], [1.1, 2.2, TRIM], [1.25, 2.7, TRIM], [0.9, 3.1, TRIM], [0, 3.25, TRIM]] });
    // the handle: steel arms up from its shoulders, a black grip over the top
    const arch = [[-7, 9.9], [-7.5, 12.5], [-7.4, 15], [-6.3, 17.6], [-4.6, 19.2], [-2.2, 20], [2.2, 20], [4.6, 19.2], [6.3, 17.6], [7.4, 15], [7.5, 12.5], [7, 9.9]];
    const handle = YS.tube({ pts: arch.map(([s, y]) => at(0, y, s)), rs: [0.45, 0.4, 0.4, 0.45, 0.95, 1.05, 1.05, 0.95, 0.45, 0.4, 0.4, 0.45], side: H, sides: 8, cols: [STEEL, STEEL, STEEL, TRIM, TRIM, TRIM, TRIM, TRIM, STEEL, STEEL, STEEL], o: { spec: 0.6 } });

    const inside = p => len(sub(p, c)) < reach && (YS.Sdf.eval(inner, p).d < 0 && p[1] < c[1] + RIM || YS.Sdf.eval(bore, p).d < 0 && dot(sub(p, end), dir) < 0);
    return { c, dir, inside, solids: [kettle, lid, handle], path: [...pts, past(LIP)], nozzle: past(LIP), lidAt: at(0.5, RIM) };
  };
})(globalThis.YS = globalThis.YS || {});

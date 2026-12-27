// climb · cactus: the one on the window sill, in a clay pot on a saucer: a ribbed column with two arms, a pink flower on
// top. Its ribs stand a little either side of what spiders walk on, and its spines are only drawn, but it is prickly: see `spiky`.
//   YS.cactus(c) -> { solids, decor, spiky }   c: the middle of the saucer's underside; the arms point along x
//     spiky: the solids that prick a spider (match.js): the cactus and its flowers, not its pot, saucer or soil
(function (YS) {
  const { add, sub, mul, dot, cross, norm } = YS.math;
  const SKIN = [[0.2, 0.46, 0.22], [0.24, 0.52, 0.25], [0.29, 0.58, 0.28]], SPINE = [0.95, 0.9, 0.72];
  const CLAY = [0.74, 0.4, 0.26], LIP = [0.8, 0.46, 0.3], DARK = [0.6, 0.31, 0.2], SOIL = [0.23, 0.16, 0.11], STONE = [0.72, 0.7, 0.66];
  const PINK = [0.96, 0.4, 0.62], ROSE = [0.85, 0.26, 0.5], POLLEN = [1, 0.82, 0.25];
  const RIBS = 9, DEEP = 0.075; // how many ribs up the column, and how far (of its thickness) they stand out and sink in
  const COLUMN = [[0, 0], [1.5, 0], [2.05, 1.3], [2.35, 3.6], [2.45, 6.2], [2.4, 8.6], [2.15, 10.8], [1.65, 12.5], [0.9, 13.6], [0.3, 13.95], [0, 13.9]];
  // an arm: out from the column at height y, round an elbow and up: [how far out, how high it reaches, how thick]
  const armAt = (s, y, out, top, r) => {
    const pts = [[1.7 * s, y - 0.1, 0]], rs = [r * 0.85], bend = 1.7, X = out - bend;
    for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; pts.push([(X + bend * Math.sin(a)) * s, y + bend * (1 - Math.cos(a)), 0]); rs.push(r * (0.94 + 0.015 * i)); }
    for (const [up, k] of [[0.5, 1.04], [0.8, 0.98], [0.94, 0.72], [1, 0.28]]) { pts.push([out * s, y + bend + (top - y - bend) * up, 0]); rs.push(r * k); }
    return { pts, rs };
  };

  YS.cactus = c => {
    const p = (x, y, z = 0) => add(c, [x, y, z]), foot = p(0, 5.5);
    const saucer = YS.lathe({ c, sides: 22, o: { spec: 0.15 }, prof: [[0, 0, DARK], [3.5, 0, DARK], [4.5, 0.85, CLAY], [4.3, 0.95, CLAY], [3.4, 0.35, DARK], [0, 0.35, DARK]] });
    const pot = YS.lathe({ c: p(0, 0.35), sides: 22, o: { spec: 0.15 }, prof: [[0, 0, CLAY], [2.8, 0, CLAY], [3.5, 4, DARK], [3.55, 4.15, LIP], [4.05, 4.2, LIP], [4.2, 5.75, LIP], [4.05, 5.9, LIP], [3.7, 5.85, CLAY], [3.6, 5.2, SOIL], [2, 5.35, SOIL], [0, 5.4, SOIL]] });
    const column = YS.lathe({ c: foot, sides: 2 * RIBS, o: { spec: 0.25 }, prof: COLUMN.map(q => [...q, SKIN[1]]), lobe: a => 1 + DEEP * Math.cos(RIBS * a), tone: (i, k) => SKIN[i < 3 ? 0 : i < 7 ? 1 : 2] });
    const flower = (at, s) => YS.lathe({ c: at, sides: 16, o: { spec: 0.2, e: 0.12 }, lobe: (a, y) => y > 0.5 * s ? 1 + 0.16 * Math.cos(8 * a) : 1,
      prof: [[0, -0.1, ROSE], [0.4, 0, ROSE], [0.8, 0.45, PINK], [1.35, 1, PINK], [1.5, 1.3, PINK], [1.25, 1.2, PINK], [0.6, 0.62, POLLEN], [0.35, 0.85, POLLEN], [0, 0.9, POLLEN]].map(([r, y, col]) => [r * s, y * s, col]) });

    // the arms, ribbed like the column: every other corner stands out
    const N = 12, arms = [armAt(1, 6.3, 4.9, 12.4, 1.15), armAt(-1, 3.9, 4.6, 9, 1.05)].map(({ pts, rs }) => {
      const P = pts.map(q => add(foot, q)), side = [0, 0, 1];
      const ring = i => { const t = norm(sub(P[Math.min(i + 1, P.length - 1)], P[Math.max(i - 1, 0)])), n = cross(side, t); return k => { const a = k / N * 2 * Math.PI; return add(mul(n, Math.cos(a)), mul(side, Math.sin(a))); }; };
      const on = (i, k) => add(P[i], mul(ring(i)(k), rs[i] * (k % 2 ? 1 - 1.3 * DEEP : 1 + 1.3 * DEEP)));
      const facets = () => {
        const F = YS.facets(), last = P.length - 1;
        for (let i = 0; i < last; i++) for (let k = 0; k < N; k++) F.quad(on(i, k), on(i + 1, k), on(i + 1, k + 1), on(i, k + 1), ring(i)(k + 0.5), SKIN[i > 6 ? 2 : 1]);
        for (let k = 0; k < N; k++) F.quad(P[last], P[last], on(last, k), on(last, k + 1), [0, 1, 0], SKIN[2]);
        return F.list();
      };
      return { type: 'tube', pts: P, rs, facets, o: { spec: 0.25 }, on, ring };
    });

    // spines: a tuft of three every so often up each rib
    const needles = { type: 'mesh', o: { spec: 0.1, e: 0.1 }, facets() {
      const F = YS.facets();
      const tuft = (q, n, up, long) => { // from q, leaning out along n, one up and one to each side below
        const s = cross(n, up);
        for (const [a, b] of [[0, 0.7], [0.75, -0.35], [-0.75, -0.35]]) {
          const d = norm(add(n, add(mul(s, a), mul(up, b)))), x = norm(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), z = cross(x, d), tip = add(q, mul(d, long));
          const base = [0, 1, 2].map(i => { const t = i / 3 * 2 * Math.PI; return add(sub(q, mul(d, 0.05)), add(mul(x, 0.05 * Math.cos(t)), mul(z, 0.05 * Math.sin(t)))); });
          for (let i = 0; i < 3; i++) F.quad(base[i], tip, tip, base[(i + 1) % 3], sub(add(base[i], base[(i + 1) % 3]), mul(q, 2)), SPINE);
        }
      };
      const wide = y => { for (let i = 1; i < COLUMN.length; i++) if (y <= COLUMN[i][1]) { const [r0, y0] = COLUMN[i - 1], [r1, y1] = COLUMN[i]; return r0 + (r1 - r0) * (y - y0) / ((y1 - y0) || 1); } return 0; };
      for (let k = 0; k < RIBS; k++) for (let j = 0; j < 7; j++) {
        // (YS.lathe's own angles, for an upright axis: x = cross(up, z), z = cross(x, up))
        const y = 1.8 + j * 1.6 + (k % 2) * 0.8, a = k / RIBS * 2 * Math.PI, n = [Math.cos(a), 0, -Math.sin(a)]; if (y > 12.6) continue;
        tuft(add(foot, add(mul(n, wide(y) * (1 + DEEP)), [0, y, 0])), n, [0, 1, 0], 0.62);
      }
      for (const arm of arms) for (let i = 2; i < arm.pts.length - 1; i++) for (let k = i % 2 ? 0 : 2; k < N; k += 4) { const n = arm.ring(i)(k); tuft(arm.on(i, k), n, norm(sub(arm.pts[i + 1], arm.pts[i])), 0.5); }
      return F.list();
    } };
    const pebbles = { type: 'mesh', o: { spec: 0.2 }, facets() {
      const F = YS.facets();
      [[2.75, 0.4, 0.42], [2.9, 1.5, 0.3], [2.7, 2.6, 0.36], [2.95, 3.6, 0.28], [2.75, 4.7, 0.44], [2.9, 5.5, 0.3]].forEach(([r, a, s]) => {
        const at = p(r * Math.cos(a), 5.62, r * Math.sin(a));
        for (const t of YS.meshData.icoTris(0)) { const v = t.slice(0, 3).map(q => add(at, [q[0] * s, q[1] * s * 0.6, q[2] * s])); let n = norm(cross(sub(v[1], v[0]), sub(v[2], v[0]))); if (dot(n, sub(v[0], at)) < 0) n = mul(n, -1); F.put(STONE, [...v, n]); }
      });
      return F.list();
    } };
    const bud = arms[0].pts[arms[0].pts.length - 1];
    const spiky = [column, ...arms, flower(add(foot, [0, 13.85, 0]), 1), flower(bud, 0.55)];
    return { solids: [saucer, pot, ...spiky], spiky, decor: [needles, pebbles] };
  };
})(globalThis.YS = globalThis.YS || {});

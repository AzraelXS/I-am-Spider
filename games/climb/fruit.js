// climb · fruit: the fruit bowl's bowl, apples, orange and pear, at real sizes (cm), each turned on a lathe: half an
// outline spun about its axis. What is drawn and what spiders walk on (sdf.js) come from the same outline.
//   YS.facets() -> F: triangles gathered by colour. F.put(col, ...tris)   F.list() -> [{col, tris}]
//     F.quad(a, b, c, d, out, col, spot, spotCol)   out: roughly which way it faces; spot: [u, v, ru, rv], a freckle
//   YS.lathe({ c, up, prof, sides, ... }) -> a solid: { type: 'lathe', c, up, prof, facets() }
//     prof: [[r, y, colour of the band from here to the next], ...] about c, y along up, from the middle of its underside
//     out, up and back to the axis at the top (for the bowl: over the rim and down its inside)
//     sides · lobe(angle, y) -> how far out it swells there (about 1; only drawn) · tone(band, side, colour) -> colour
//     dy(ring, side) -> how far up its corner there is moved (only drawn: along a straight side, where one colour meets the next)
//     spots: [[band, side, u, v, ru, rv], ...] of spotCol
//   YS.fruitBowl(c) -> { solids, decor }: the bowl standing at c, full (all but the banana: banana.js)
(function (YS) {
  const { add, sub, mul, dot, cross, norm, lerp, len } = YS.math;

  YS.facets = () => {
    const by = new Map(), F = {};
    F.put = (col, ...tris) => { if (!by.has(col)) by.set(col, []); by.get(col).push(...tris); };
    F.list = () => [...by].map(([col, tris]) => ({ col, tris }));
    const face = (a, b, c, out) => { const n = cross(sub(b, a), sub(c, a)), l = len(n); return l < 1e-9 ? null : mul(n, (dot(n, out) < 0 ? -1 : 1) / l); };
    F.quad = (a, b, c, d, out, col, spot, spotCol) => {
      if (!spot) { for (const [p, q, r] of [[a, b, c], [a, c, d]]) { const n = face(p, q, r, out); if (n) F.put(col, [p, q, r, n]); } return; }
      // a freckle is cut into its facet, not laid on it, so the two can't flicker: an eight-sided spot, and the rest of
      // the facet fanned out from it to the corners
      const at = (u, v) => lerp(lerp(a, b, u), lerp(d, c, u), v), [u, v, ru, rv] = spot, corner = [a, b, c, d], n = face(a, b, d, out);
      const rim = Array.from({ length: 8 }, (_, j) => { const t = (j - 3) / 4 * Math.PI, w = j % 3 ? 1 : 0.75; return at(u + ru * w * Math.cos(t), v + rv * w * Math.sin(t)); });
      for (let j = 0; j < 8; j++) F.put(spotCol, [at(u, v), rim[j], rim[(j + 1) % 8], n]);
      for (let j = 0; j < 4; j++) { const p = rim[2 * j], q = rim[2 * j + 1], r = rim[(2 * j + 2) % 8], next = corner[(j + 1) % 4]; F.put(col, [corner[j], p, q, n], [corner[j], q, next, n], [next, q, r, n]); }
    };
    return F;
  };

  YS.lathe = ({ c, up = [0, 1, 0], prof, sides = 12, lobe = () => 1, dy = () => 0, tone = (i, k, col) => col, spots = [], spotCol, o }) => {
    up = norm(up);
    const x = norm(cross(up, Math.abs(up[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), z = cross(x, up);
    const facets = () => {
      const F = YS.facets(), way = k => { const a = k / sides * 2 * Math.PI; return add(mul(x, Math.cos(a)), mul(z, Math.sin(a))); };
      const at = (i, k) => { const [r, y] = prof[i]; return add(c, add(mul(way(k), r * lobe(k / sides * 2 * Math.PI, y)), mul(up, y + dy(i, k)))); };
      for (let i = 0; i + 1 < prof.length; i++) for (let k = 0; k < sides; k++) {
        const [r0, y0, col] = prof[i], [r1, y1] = prof[i + 1], spot = spots.find(s => s[0] === i && s[1] === k);
        F.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), add(mul(way(k + 0.5), y1 - y0), mul(up, r0 - r1)), tone(i, k, col), spot && spot.slice(2), spotCol);
      }
      return F.list();
    };
    return { type: 'lathe', c, up, prof, facets, o };
  };

  // ---- the fruit: c = the middle of each, up = which way its stem points ----
  const WOOD = [0.36, 0.24, 0.13], CUT = [0.5, 0.38, 0.22];
  // a stalk, from the bottom of the dimple (y up the fruit's axis), leaning a little, wider at its cut end
  const stalk = (c, up, y, long, lean, r = 0.15) => YS.lathe({ c: add(c, mul(norm(up), y)), up: add(norm(up), lean), sides: 6, o: { spec: 0.1 },
    prof: [[0, -0.2, WOOD], [r * 1.25, -0.2, WOOD], [r, long * 0.35, WOOD], [r * 1.05, long * 0.75, WOOD], [r * 1.7, long, CUT], [0, long + 0.05, CUT]] });
  // a leaf, folded along its middle: only drawn. From p, along `along`, its face to `face`
  const LEAF = [[0.24, 0.47, 0.17], [0.31, 0.56, 0.21]];
  const leaf = (p, along, face, long = 3.4, wide = 1.5) => ({ type: 'mesh', o: { spec: 0.35 }, facets() {
    const F = YS.facets(), a = norm(along), s = norm(cross(a, face)), n = cross(s, a);
    const mid = [0, 0.3, 0.65, 1].map(t => add(p, add(mul(a, long * t), mul(n, 0.5 * Math.sin(t * 2.6)))));
    for (const e of [-1, 1]) {
      const edge = [0, 0.34, 0.27, 0].map((w, i) => add(mid[i], add(mul(s, e * w * wide), mul(n, w * 0.8))));
      for (let i = 0; i < 3; i++) F.quad(mid[i], mid[i + 1], edge[i + 1], edge[i], n, LEAF[e > 0 ? 1 : 0]);
    }
    return F.list();
  } });

  // an apple: broad shoulders, five bumps round its bottom, a dimple at the top (its bottom is flat: a hollow there, shut in by the bowl, could trap a spider). skin: [most of it, its blush, round the dimple, the dimple]
  const APPLE = [[0, -3.2], [0.7, -3.26], [1.7, -3.3], [2.8, -2.55], [3.55, -1.1], [3.9, 0.6], [3.72, 2.1], [2.95, 3.15], [1.75, 3.5], [0.8, 3.1], [0, 2.4]];
  const apple = (c, up, [cheek, other, shoulder, green], blush) => [
    YS.lathe({ c, up, sides: 14, o: { spec: 0.6 }, prof: APPLE.map(([r, y]) => [r, y, cheek]), lobe: (a, y) => 1 + 0.045 * Math.cos(5 * a) * (y < 0 ? -y / 3.3 : Math.max(0, (y - 1.5) / 4)),
      tone: (i, k) => i >= 8 || i === 0 ? green : i === 7 && k % 3 !== 1 ? shoulder : blush(i, k) ? other : cheek }),
    stalk(c, up, 2.4, 2.1, [0.18, 0, 0.1])];
  // an orange: a touch squat, its skin drawn in round a green button
  const PEEL = [1, 0.52, 0.1], PEEL2 = [0.97, 0.47, 0.08], BUTTON = [0.36, 0.46, 0.18];
  const orange = (c, up) => [YS.lathe({ c, up, sides: 14, o: { spec: 0.45 }, tone: (i, k, col) => col === PEEL && (i * 5 + k * 3) % 7 < 2 ? PEEL2 : col,
    lobe: (a, y) => 1 + (y > 3.3 ? 0.13 * Math.cos(7 * a) : 0),
    prof: [[0, -3.45, PEEL2], [0.45, -3.6, PEEL], [1.6, -3.4, PEEL], [2.8, -2.55, PEEL], [3.6, -1.3, PEEL], [3.87, 0.1, PEEL], [3.6, 1.5, PEEL], [2.8, 2.7, PEEL], [1.7, 3.38, PEEL], [0.85, 3.5, PEEL2], [0.55, 3.36, BUTTON], [0.3, 3.55, BUTTON], [0, 3.5, BUTTON]] })];
  // a pear: a round bottom, a waist, a neck; green going gold, freckled
  const PEAR = [0.74, 0.76, 0.24], GOLD = [0.86, 0.76, 0.27], RUSSET = [0.5, 0.36, 0.14];
  const pear = (c, up) => [
    YS.lathe({ c, up, sides: 12, o: { spec: 0.35 }, spotCol: RUSSET, tone: (i, k, col) => col === PEAR && (k + (i >> 1)) % 12 < 4 ? GOLD : col, lobe: (a, y) => 1 + 0.03 * Math.cos(3 * a + 1),
      spots: [[4, 1, 0.5, 0.5, 0.08, 0.1], [4, 4, 0.4, 0.6, 0.1, 0.08], [5, 2, 0.6, 0.4, 0.09, 0.09], [5, 6, 0.4, 0.5, 0.08, 0.1], [6, 3, 0.5, 0.5, 0.09, 0.1], [6, 5, 0.6, 0.35, 0.08, 0.11], [6, 0, 0.4, 0.5, 0.09, 0.1], [7, 4, 0.5, 0.6, 0.1, 0.12], [7, 1, 0.4, 0.4, 0.09, 0.12], [4, 8, 0.5, 0.5, 0.1, 0.1], [5, 10, 0.5, 0.5, 0.09, 0.09], [8, 3, 0.5, 0.5, 0.1, 0.14]],
      prof: [[0, -3.2, RUSSET], [0.5, -3.5, PEAR], [1.8, -3.45, PEAR], [3, -2.5, PEAR], [3.6, -1, PEAR], [3.55, 0.5, PEAR], [3, 2, PEAR], [2.2, 3.3, PEAR], [1.7, 4.5, PEAR], [1.35, 5.5, PEAR], [0.7, 6.05, RUSSET], [0, 5.95, RUSSET]] }),
    stalk(c, up, 5.95, 1.9, [0.25, 0, 0.15], 0.17)];

  // ---- the bowl: stoneware 28 cm across, glazed white with two blue bands painted round it, on a bare clay foot ----
  const CLAY = [0.66, 0.47, 0.33], GLAZE = [0.93, 0.92, 0.87], BLUE = [0.2, 0.38, 0.62];
  const BOWL = [[0, 0, CLAY], [5.8, 0, CLAY], [5.7, 0.7, GLAZE], [8.6, 1.5, GLAZE], [11.1, 3, GLAZE], [12.35, 4.4, BLUE], [13, 5.5, GLAZE], [13.35, 6.4, BLUE], [13.65, 7.35, BLUE],
    [13.6, 7.7, BLUE], [13.25, 7.75, BLUE], [13, 7.4, GLAZE], [12.4, 5.6, GLAZE], [10.6, 3.6, GLAZE], [8.3, 2.2, GLAZE], [5.4, 1.5, GLAZE], [0, 1.3, GLAZE]];

  YS.fruitBowl = c => {
    const p = (x, y, z) => add(c, [x, y, z]);
    // where each sits (from the middle of the bowl's foot) is measured: resting on the bowl, just clear of each other
    const red = p(4.3, 5.53, -4.3), redUp = [0.3, 1, 0.25], green = p(4.4, 5.52, 3.9), greenUp = [0.45, 1, 0.5];
    const solids = [
      YS.lathe({ c, sides: 28, prof: BOWL, o: { spec: 0.6 } }),
      ...orange(p(-4.3, 5.51, 3.9), [-0.35, 1, 0.6]),
      ...apple(green, greenUp, [[0.52, 0.72, 0.22], [0.6, 0.75, 0.25], [0.6, 0.72, 0.26], [0.58, 0.62, 0.25]], (i, k) => (k * 5 + i * 3) % 9 < 3),
      ...apple(red, redUp, [[0.78, 0.11, 0.09], [0.84, 0.2, 0.1], [0.86, 0.33, 0.13], [0.8, 0.56, 0.22]], (i, k) => (k + 3) % 14 < 5),
      ...pear(p(-4.4, 5.7, -4.2), [-0.3, 1, -0.1]),
    ];
    const tip = add(red, mul(norm(redUp), 3.6));
    return { solids, decor: [leaf(tip, [0.9, 0.35, 0.5], [-0.3, 1, 0.1])] };
  };
})(globalThis.YS = globalThis.YS || {});

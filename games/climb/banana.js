// climb · banana: the one in the fruit bowl, at a real one's size (21 cm round the curve, 3.8 thick). A spine of rings,
// each with its own thickness: a dry black nub at the flower end, a quick swell to a fat middle, then a long taper into
// a stem with a flared, cut end. Low-poly like the rest, with a real banana's five soft ridges.
//   YS.banana({ belly, tilt, turn }) -> a solid: { type: 'tube', pts, rs, facets() }
//     belly: where the middle of its outer curve is (its spine there); tilt: how far its ends tip up off lying flat, and
//     turn: about the vertical (radians). At 0 it lies along x with its stem at the +x end, its ends curling toward -z
//   pts, rs: the spine and its thickness, what spiders walk on (sdf.js); facets(): [{col, tris}], what is drawn (scene.js)
(function (YS) {
  const { add, sub, mul, cross, lerp } = YS.math;
  const LONG = 21, BEND = 1.6; // cm along the spine, and how far it turns from end to end (radians)
  const NUB = [0.13, 0.09, 0.06], TIP = [0.62, 0.52, 0.2], RIPE = [1, 0.85, 0.2], GOLD = [0.96, 0.84, 0.22], LIME = [0.88, 0.82, 0.24], NECK = [0.77, 0.75, 0.25], STEM = [0.64, 0.65, 0.25], CUT = [0.3, 0.2, 0.11], SPOT = [0.42, 0.24, 0.09];
  // how far along (0: the flower end, 1: the stem's), how thick (cm), and the colour from there to the next ring
  const RINGS = [
    [0, 0.34, NUB], [0.022, 0.42, NUB], [0.035, 0.6, TIP], [0.06, 0.95, LIME], [0.1, 1.28, GOLD], [0.17, 1.6, RIPE], [0.27, 1.82, RIPE], [0.39, 1.92, RIPE],
    [0.51, 1.9, RIPE], [0.62, 1.78, RIPE], [0.72, 1.52, GOLD], [0.79, 1.18, LIME], [0.845, 0.8, NECK], [0.89, 0.58, STEM], [0.965, 0.48, STEM], [1, 0.6, CUT],
  ];
  const SIDES = 10, FLAT = 0.9; // every other corner is a ridge; those between sit in a little
  // ripe freckles: [ring, side, how far along the facet, and across it, half its length, half its width] (0..1 of the facet)
  const SPOTS = [[5, 1, 0.5, 0.45, 0.14, 0.2], [6, 2, 0.35, 0.6, 0.16, 0.13], [6, 4, 0.6, 0.4, 0.1, 0.16], [7, 1, 0.55, 0.5, 0.2, 0.14], [7, 3, 0.3, 0.35, 0.09, 0.13],
    [8, 2, 0.4, 0.4, 0.12, 0.2], [8, 4, 0.65, 0.6, 0.18, 0.12], [8, 0, 0.5, 0.5, 0.1, 0.15], [9, 3, 0.5, 0.55, 0.15, 0.16], [9, 1, 0.35, 0.4, 0.09, 0.12], [10, 2, 0.5, 0.5, 0.13, 0.13], [7, 9, 0.5, 0.5, 0.12, 0.2], [9, 8, 0.4, 0.5, 0.15, 0.15]];

  YS.banana = ({ belly, tilt = 0, turn = 0 }) => {
    // X along it, W the way its ends curl, U square to the plane it bends in
    const spin = v => [v[0] * Math.cos(turn) + v[2] * Math.sin(turn), v[1], v[2] * Math.cos(turn) - v[0] * Math.sin(turn)];
    const X = spin([1, 0, 0]), W = spin([0, Math.sin(tilt), -Math.cos(tilt)]), U = cross(X, W);
    // which way the spine heads at s: an even curve, but straighter at the stem than through the shoulder before it
    const heading = s => BEND * (s - 0.5 + 0.045 * Math.sin(2 * Math.PI * (s - 0.35)));
    const along = s => { const a = heading(s); return add(mul(X, Math.cos(a)), mul(W, Math.sin(a))); };
    const walk = (a, b) => { let p = [0, 0, 0]; const N = 24; for (let i = 0; i < N; i++) p = add(p, mul(along(a + (b - a) * (i + 0.5) / N), LONG * (b - a) / N)); return p; };
    const pts = RINGS.map(([s]) => add(belly, walk(0.5, s))), rs = RINGS.map(r => r[1]);

    const facets = () => {
      const F = YS.facets();
      const rings = RINGS.map(([s, r], i) => Array.from({ length: SIDES }, (_, k) => {
        const T = along(s), N = cross(U, T), a = (k + 0.5) / SIDES * 2 * Math.PI, q = r * (k % 2 ? 1 : FLAT);
        return add(pts[i], add(mul(N, Math.cos(a) * q), mul(U, Math.sin(a) * q)));
      }));
      for (let i = 0; i + 1 < RINGS.length; i++) for (let k = 0; k < SIDES; k++) {
        const a = rings[i][k], c = rings[i + 1][(k + 1) % SIDES], spot = SPOTS.find(q => q[0] === i && q[1] === k);
        F.quad(a, rings[i + 1][k], c, rings[i][(k + 1) % SIDES], sub(lerp(a, c, 0.5), lerp(pts[i], pts[i + 1], 0.5)), RINGS[i][2], spot && spot.slice(2), SPOT);
      }
      // the ends, closed
      for (const [i, col] of [[0, NUB], [RINGS.length - 1, CUT]]) for (let k = 0; k < SIDES; k++) F.put(col, [pts[i], rings[i][k], rings[i][(k + 1) % SIDES], mul(along(RINGS[i][0]), i ? 1 : -1)]);
      return F.list();
    };
    return { type: 'tube', pts, rs, facets, o: { spec: 0.3 } };
  };
})(globalThis.YS = globalThis.YS || {});

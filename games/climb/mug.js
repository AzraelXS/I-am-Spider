// climb · mug: the stoneware mug of coffee on the table: blue, dipped in cream glaze that has run down it in drips, on a
// bare clay foot, with a curved handle to climb through.
//   YS.mug({ c, handle }) -> { solids, decor, c, coffee, ri, inside(p) }   c: the middle of its underside
//     handle: which way the handle points (radians about the vertical; 0: +x)
//     coffee: how high the coffee stands; ri: how wide the mug is there; inside(p): in the hollow of it (match.js: a bath!)
(function (YS) {
  const { add, sub, mul, cross } = YS.math;
  const CLAY = [0.68, 0.5, 0.36], BLUE = [0.2, 0.37, 0.66], DEEP = [0.16, 0.3, 0.56], CREAM = [0.93, 0.89, 0.79], TIDE = [0.8, 0.68, 0.52];
  const BREW = [0.24, 0.14, 0.08], FROTH = [0.5, 0.33, 0.19], SIDES = 28, FULL = 8.1; // FULL: how deep it's filled
  const OUT = [[0, 0, CLAY], [3.2, 0, CLAY], [3.4, 0.4, DEEP], [3.9, 1.3, BLUE], [4.13, 2.5, BLUE], [4.2, 4.2, BLUE], [4.2, 7.6, CREAM], [4.2, 8.7, CREAM], [4.27, 9.25, CREAM], [4.18, 9.47, CREAM]];
  const IN = [[4, 9.5, CREAM], [3.85, 9.35, CREAM], [3.76, 8.6, TIDE], [3.75, FULL - 0.1, CREAM], [3.75, 3, CREAM], [3.55, 1.7, CREAM], [2.9, 1, CREAM], [0, 0.85, CREAM]];
  const LINE = 6; // the ring of OUT the cream stops at, and how far each drip runs down from there (cm, round the mug)
  const DRIPS = [0.2, 0.3, 1.6, 1.8, 0.4, 0.1, 0.1, 0.9, 1, 0.3, 0, 0.1, 2.2, 2.4, 0.6, 0.1, 0, 0.2, 1.2, 1.3, 0.3, 0.1, 0.3, 1.7, 1.6, 0.3, 0, 0.1];
  // the handle: from the wall out, round and back, in (cm out from the mug's axis, cm up), and how thick
  const EAR = [[4.52, 7.7], [5.6, 7.95], [6.7, 7.65], [7.4, 6.75], [7.55, 5.6], [7.2, 4.45], [6.45, 3.5], [5.5, 2.85], [4.45, 2.6]], THICK = [0.72, 0.62, 0.58, 0.56, 0.55, 0.55, 0.56, 0.6, 0.7];

  YS.mug = ({ c, handle = 0 }) => {
    const H = [Math.cos(handle), 0, Math.sin(handle)], at = ([r, y]) => add(c, add(mul(H, r), [0, y, 0])), side = cross(H, [0, 1, 0]);
    const body = YS.lathe({ c, sides: SIDES, prof: [...OUT, ...IN], o: { spec: 0.7 }, dy: (i, k) => i === LINE ? -DRIPS[k % SIDES] : 0 });
    // drawn, the handle carries on into the wall, so no gap shows; walked on it stops short of the inside
    const pts = EAR.map(at), ear = YS.tube({ pts, rs: THICK, o: { spec: 0.7 } });
    ear.facets = YS.tube({ pts: [at([3.95, 7.62]), ...pts, at([3.92, 2.62])], rs: [0.76, ...THICK, 0.74], side, cols: [BLUE], sides: 10 }).facets;
    const brew = YS.lathe({ c: add(c, [0, FULL, 0]), sides: SIDES, o: { spec: 0.9 }, prof: [[0, -0.2, BREW], [3.85, -0.2, BREW], [3.85, 0, FROTH], [3.45, 0, BREW], [0, 0, BREW]] });
    return {
      solids: [body, ear], decor: [brew], c, coffee: c[1] + FULL, ri: 3.75,
      inside: p => {
        const h = p[1] - c[1], r = Math.hypot(p[0] - c[0], p[2] - c[2]);
        for (let i = 1; i < IN.length; i++) if (h >= IN[i][1]) { const [r0, y0] = IN[i], [r1, y1] = IN[i - 1]; return h < y1 && r < r0 + (r1 - r0) * (h - y0) / (y1 - y0); }
        return false;
      },
    };
  };
})(globalThis.YS = globalThis.YS || {});

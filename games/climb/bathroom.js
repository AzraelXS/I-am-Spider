// climb · bathroom: the bathroom of the house (house.js), through a doorway in the bedroom's back wall. A spider that wakes
// up in here does so where spiders in bathrooms do: in the bath. This one can climb out.
//   YS.bathroom({ H, W, wallZ, door }) -> { solids, decor, lures, mirror, lamp, door, exits, start, room }
//     H, W: how high its ceiling is, how thick the walls; wallZ: [its side of the shared wall, the bedroom's];
//     door: {x: [from, to], top}
// Same frame as the rest of the house, in centimetres. No sun gets in: its window is frosted, and in the shade
(function (YS) {
  const C = {
    wall: [0.8, 0.74, 0.62], tile: [0.56, 0.77, 0.74], edge: [0.26, 0.5, 0.52], floor: [0.62, 0.64, 0.66], ceil: [0.6, 0.61, 0.6], white: [0.8, 0.8, 0.79], china: [0.76, 0.78, 0.78], oak: [0.6, 0.38, 0.19], oak2: [0.5, 0.3, 0.14],
    steel: [0.66, 0.7, 0.74], dark: [0.1, 0.11, 0.13], frost: [0.8, 0.9, 0.95], duck: [1, 0.8, 0.12], beak: [0.95, 0.42, 0.1], coral: [0.88, 0.42, 0.34], cream: [0.86, 0.8, 0.67], mustard: [0.88, 0.64, 0.22], blue: [0.24, 0.44, 0.68], sea: [0.3, 0.62, 0.66],
    sheet: [0.9, 0.93, 0.9], sheet2: [0.42, 0.68, 0.7], pink: [0.95, 0.62, 0.7], green: [0.4, 0.64, 0.36], lilac: [0.62, 0.5, 0.82], wicker: [0.72, 0.52, 0.3], wicker2: [0.6, 0.42, 0.23], paper: [0.85, 0.84, 0.81], glow: [1, 0.96, 0.88], cord: [0.86, 0.78, 0.62],
  };
  const box = (x0, y0, z0, x1, y1, z1, col, o) => ({ type: 'box', min: [x0, y0, z0], max: [x1, y1, z1], col, o });
  const cyl = (x, y, z, r, h, col, o) => ({ type: 'cyl', c: [x, y, z], r, h, col, o });
  const cap = (a, b, r, col, o) => ({ type: 'cap', a, b, r, col, o });
  const rbox = (x, y, z, hx, hy, hz, a, col, o) => ({ type: 'rbox', c: [x, y, z], h: [hx, hy, hz], a, col, o });
  const chain = (pts, r, col, o) => pts.slice(1).map((b, i) => cap(pts[i], b, r, col, o));
  const lathe = (c, prof, o, sides = 24, up) => YS.lathe({ c, sides, o, prof, ...(up && { up }) });
  const ball = (c, r, col, o, tall = 1, n = 10) => lathe([c[0], c[1] - r * tall, c[2]], Array.from({ length: n + 1 }, (_, i) => [i % n ? r * Math.sin(i / n * Math.PI) : 0, r * tall * (1 - Math.cos(i / n * Math.PI)), col]), o);
  // a wedge along z: a triangle [[x, y], ...] (its corners the way from x round to y) from z0 to z1 (sdf.js: a plate on its side)
  const wedge = (tri, z0, z1, col, o) => {
    const xs = tri.map(p => p[0]), ys = tri.map(p => p[1]), lo = v => Math.min(...v), hi = v => Math.max(...v), z = (z0 + z1) / 2, h = (z1 - z0) / 2, mid = [(lo(xs) + hi(xs)) / 2, (lo(ys) + hi(ys)) / 2];
    return { type: 'plate', F: { o: [0, 0, z], x: [1, 0, 0], y: [0, 0, -1], z: [0, 1, 0] }, out: tri, h, mid, half: [hi(xs) - mid[0], hi(ys) - mid[1]], c: [...mid, z], col, o, facets() {
      const G = YS.facets();
      tri.forEach(([x, y], i) => { const [u, v] = tri[(i + 1) % tri.length]; G.quad([x, y, z0], [u, v, z0], [u, v, z1], [x, y, z1], [v - y, x - u, 0], col); });
      for (const [e, n] of [[z0, -1], [z1, 1]]) { const [a, b, c] = tri.map(p => [...p, e]); G.quad(a, b, c, c, [0, 0, n], col); }
      return G.list();
    } };
  };
  const STEEL = { spec: 0.9 }, SOFT = { spec: 0.02 }, WOOD = { spec: 0.35 }, CHINA = { spec: 0.8 }, D = 0.25, OFF = { noCast: true }; // (D: how proud what is only drawn stands)

  YS.bathroom = ({ H, W, wallZ: [Z1, FAR], door }) => {
    const X0 = -600, X1 = -330, Z0 = -820, HALF = (Z1 + FAR) / 2, [D0, D1] = door.x, J = 1, TRIM = 6;
    const WALL = { e: 0.34, chk: 6 }, TILE = { e: 0.2, chk: 4, spec: 0.6 }, T = 1.2, UP = 108; // tiles: how thick, how far up
    const L = X0 + T, R = X1 - T, B = Z0 + T, F = Z1 - T; // the tiles' faces: left, right, back, front
    const shell = [
      box(X0, -W, Z0, X1, 0, Z1, C.floor, { spec: 0.5, chk: 3 }), box(X0, H, Z0, X1, H + W, Z1, C.ceil, { e: 0.36, chk: 5 }),
      box(X0 - W, -W, Z0 - W, X0, H + W, HALF, C.wall, WALL), box(X1, -W, Z0 - W, X1 + W, H + W, HALF, C.wall, WALL), box(X0, -W, Z0 - W, X1, H + W, Z0, C.wall, WALL),
      // its side of the shared wall, round the doorway, and the doorway's lining and frame
      box(X0, -W, Z1, D0 - J, H + W, HALF, C.wall, WALL), box(D1 + J, -W, Z1, X1, H + W, HALF, C.wall, WALL), box(D0 - J, door.top + J, Z1, D1 + J, H + W, HALF, C.wall, WALL), box(D0 - J, -W, Z1, D1 + J, 0, FAR, C.oak2, WOOD),
      box(D0 - J, 0, Z1, D0, door.top, FAR, C.oak, WOOD), box(D1, 0, Z1, D1 + J, door.top, FAR, C.oak, WOOD), box(D0 - J, door.top, Z1, D1 + J, door.top + J, FAR, C.oak, WOOD),
      ...[[Z1 - 1.8, Z1], [FAR, FAR + 1.5]].flatMap(([a, b]) => [box(D0 - TRIM, 0, a, D0, door.top + TRIM, b, C.oak, WOOD), box(D1, 0, a, D1 + TRIM, door.top + TRIM, b, C.oak, WOOD), box(D0, door.top, a, D1, door.top + TRIM, b, C.oak, WOOD)]),
      // tiles, and a darker row along their top to walk on
      ...[[0, UP, 0, C.tile, TILE], [UP, UP + 3, 0.6, C.edge, { spec: 0.7 }]].flatMap(([y, Y, e, col, o]) => [
        box(X0, y, Z0, L + e, Y, Z1, col, o), box(R - e, y, Z0, X1, Y, Z1, col, o), box(L + e, y, Z0, R - e, Y, B + e, col, o),
        box(L + e, y, F - e, D0 - TRIM, Y, Z1, col, o), box(D1 + TRIM, y, F - e, R - e, Y, Z1, col, o),
      ]),
    ];

    // ---- the bath, along the back wall: 1.7 m, a rolled rim, its far end sloped to lie back on ----
    const O = { x: -430, z: -745, y: 54 }, I = { x: [-586, -441], z: [-808, -756], y: 14 }, mid = (I.z[0] + I.z[1]) / 2;
    const bath = [
      box(I.x[0], 3, I.z[0], I.x[1], I.y, I.z[1], C.china, CHINA), box(L, 3, B, I.x[0], O.y, O.z, C.china, CHINA), box(I.x[1], 3, B, O.x, O.y, O.z, C.china, CHINA),
      box(I.x[0], 3, B, I.x[1], O.y, I.z[0], C.china, CHINA), box(I.x[0], 3, I.z[1], I.x[1], O.y, O.z, C.china, CHINA), box(L, 0, B, O.x - 3, 3, O.z - 3, C.dark),
      wedge([[-464, 13.9], [-440.9, 13.9], [-440.9, 53.9]], I.z[0] - 0.1, I.z[1] + 0.1, C.china, CHINA),
      cap([L + 1, O.y, O.z - 1.6], [O.x - 1.6, O.y, O.z - 1.6], 2.4, C.china, CHINA), cap([O.x - 1.6, O.y, O.z - 1.6], [O.x - 1.6, O.y, B + 1], 2.4, C.china, CHINA),
      // taps on the wall over the other end, a pipe up to a shower
      cap([L + 4, 68, mid - 9], [L + 4, 68, mid + 9], 2, C.steel, STEEL), ...[-6, 6].map(z => cap([L - 1, 68, mid + z], [L + 4, 68, mid + z], 1.5, C.steel, STEEL)), ...[-12, 12].map(z => ({ type: 'sph', c: [L + 4, 68, mid + z], r: 2.7, col: C.steel, o: STEEL })),
      ...chain([[L + 4, 67, mid], [L + 14, 66.6, mid], [L + 17, 65, mid], [L + 17.6, 62, mid]], 1.5, C.steel, STEEL),
      ...chain([[L + 4, 70, mid], [L + 4, 198, mid], [L + 7, 204, mid], [L + 13, 206, mid], [L + 34, 206, mid], [L + 36, 202, mid]], 1, C.steel, STEEL), cap([L - 1, 150, mid], [L + 4, 150, mid], 0.9, C.steel, STEEL),
      lathe([L + 36, 197.6, mid], [[0, 0, C.dark], [9.5, 0, C.steel], [10, 0.6, C.steel], [9, 1.8, C.steel], [2.4, 4, C.steel], [1.6, 5, C.steel], [0, 5, C.steel]], STEEL),
      // the plug, on its chain: a way up from the bottom
      ...chain([[I.x[0] - 0.5, 44, mid + 8], [I.x[0] + 1.4, 41, mid + 8.4], [I.x[0] + 2, 30, mid + 9], [I.x[0] + 3, 18, mid + 10], [I.x[0] + 6, 14.5, mid + 11.4], [I.x[0] + 13, 14.4, mid + 12]], 0.24, C.steel, STEEL),
      lathe([I.x[0] + 15.6, 14, mid + 12], [[0, 0, C.dark], [2.4, 0, C.dark], [2.8, 1.5, C.dark], [1, 1.6, C.steel], [0, 1.9, C.steel]], { spec: 0.4 }),
    ];
    // the rubber duck, eleven centimetres of it
    const DX = -500, DZ = mid + 2, DY = I.y, duck = [
      lathe([DX, DY, DZ], [[0, 0, C.duck], [3.4, 0, C.duck], [5, 1.2, C.duck], [5.5, 3, C.duck], [5, 4.8, C.duck], [3.2, 6.2, C.duck], [0, 6.8, C.duck]], { spec: 0.6 }),
      ...chain([[DX + 3, DY + 4, DZ], [DX + 5.8, DY + 5.6, DZ], [DX + 7.4, DY + 7.6, DZ]], 1.3, C.duck, { spec: 0.6 }), ball([DX - 2.4, DY + 8.8, DZ], 3.3, C.duck, { spec: 0.6 }),
      lathe([DX - 5.2, DY + 8.1, DZ], [[0, 0, C.beak], [1.5, 0, C.beak], [1.3, 1.2, C.beak], [0.6, 2, C.beak], [0, 2.1, C.beak]], { spec: 0.6 }, 14, [-1, 0, 0]),
      ...[-1, 1].map(s => cap([DX - 0.4, DY + 3.8, DZ + s * 4.7], [DX + 3.4, DY + 4.6, DZ + s * 4.3], 1.2, [0.98, 0.74, 0.08], { spec: 0.6 })),
    ];
    const duckEyes = [-1, 1].flatMap(s => [{ type: 'sph', c: [DX - 4.4, DY + 10, DZ + s * 2.05], r: 0.62, col: C.dark, o: { spec: 1 } }, { type: 'sph', c: [DX - 4.86, DY + 10.24, DZ + s * 2.2], r: 0.2, col: C.white, o: { e: 0.6, noCast: true } }]);
    // on its back edge: shampoo, bubble bath, a bath sponge, a bar of soap
    const RZ = (B + I.z[0]) / 2, bottles = [
      lathe([-474, O.y, RZ], [[0, 0, C.green], [3.5, 0, C.green], [3.7, 0.6, C.green], [3.7, 14, C.green], [2, 16, C.white], [2, 19, C.white], [0, 19, C.white]], { spec: 0.6 }),
      lathe([-486, O.y, RZ], [[0, 0, C.lilac], [4, 0, C.lilac], [4.2, 0.8, C.lilac], [3.4, 9, C.lilac], [4, 13, C.lilac], [1.5, 17, C.cream], [1.5, 18.6, C.cream], [2.2, 18.8, C.cream], [2.2, 21, C.cream], [0, 21, C.cream]], { spec: 0.6 }),
      ball([-458, O.y + 4.6, RZ], 5, C.pink, SOFT, 0.95), rbox(-552, O.y + 1.1, RZ, 4, 1.1, 2.6, 0.2, C.cream, { spec: 0.5 }),
    ];
    // its curtain, pushed along to one end: folds to climb, to a rail that goes round the corner
    const RAIL = 200, curtain = [
      ...chain([[L - 1, RAIL, O.z + 5], [O.x + 1, RAIL, O.z + 5], [O.x + 4, RAIL, O.z + 2], [O.x + 4, RAIL, Z0 - 1]], 1.1, C.steel, STEEL),
      ...Array.from({ length: 9 }, (_, i) => cap([-468 + i * 4.5, 12, O.z + 4.2 + (i % 2) * 2], [-468 + i * 4.5, RAIL - 3, O.z + 4.2 + (i % 2) * 2], 2.6, i % 2 ? C.sheet2 : C.sheet, { spec: 0.15 })),
    ];

    // ---- the window over it, frosted, with a sill ----
    const WX = [-566, -486], WY = [124, 188], windowSide = [
      box(WX[0], WY[0], Z0, WX[1], WY[1], Z0 + 1, C.frost, { e: 0.8 }), box((WX[0] + WX[1]) / 2 - 1.5, WY[0], Z0, (WX[0] + WX[1]) / 2 + 1.5, WY[1], Z0 + 2, C.white),
      box(WX[0] - 4, WY[0], Z0, WX[0], WY[1] + 4, Z0 + 2.4, C.white), box(WX[1], WY[0], Z0, WX[1] + 4, WY[1] + 4, Z0 + 2.4, C.white), box(WX[0], WY[1], Z0, WX[1], WY[1] + 4, Z0 + 2.4, C.white),
      box(WX[0] - 8, WY[0] - 4, Z0, WX[1] + 8, WY[0], Z0 + 13, C.white, { spec: 0.4 }),
      // on it: a scallop's worth of candle, and a glass jar of cotton wool
      cyl(-552, WY[0], Z0 + 7, 3.4, 7, C.coral, { spec: 0.4 }), cap([-552, WY[0] + 6.6, Z0 + 7], [-552, WY[0] + 8.2, Z0 + 7], 0.15, C.dark), ...[[-502, 0], [-498, 2.4], [-496, -1.6]].map(([x, z], i) => ball([x, WY[0] + 2.4, Z0 + 7 + z], 2.4, i ? C.white : C.pink, SOFT)),
    ];

    // ---- the toilet, its lid down ----
    const WC = [-380, -773], toilet = [
      box(WC[0] - 21, 40, B, WC[0] + 21, 78, B + 17, C.china, CHINA), box(WC[0] - 22.5, 78, B, WC[0] + 22.5, 81.5, B + 18.5, C.china, CHINA), cyl(WC[0], 81.5, B + 9, 2.8, 0.8, C.steel, STEEL),
      box(WC[0] - 12, 0, B, WC[0] + 12, 40, WC[1], C.china, CHINA),
      lathe([WC[0], 0, WC[1]], [[0, 0, C.china], [13, 0, C.china], [12, 4, C.china], [12.4, 18, C.china], [17, 31, C.china], [18.6, 38, C.china], [18.6, 40, C.china], [0, 40, C.china]], CHINA, 28),
      lathe([WC[0], 40, WC[1]], [[0, 0, C.white], [19.4, 0, C.white], [19.8, 1, C.white], [19.4, 1.9, C.white], [18.8, 2.1, C.white], [19.2, 2.4, C.white], [19, 3.6, C.white], [16, 4.4, C.white], [0, 4.7, C.white]], { spec: 0.6 }, 28),
      box(WC[0] - 16, 40, B + 17, WC[0] + 16, 43.4, WC[1], C.white, { spec: 0.6 }),
    ];
    // paper: a roll on the wall, its end hanging down, and three more on the floor; a brush in its pot
    const PZ = -768, paper = [
      ...chain([[R + 1, 73, PZ - 7], [R - 9, 73, PZ - 7], [R - 9, 70, PZ - 7], [R - 9, 70, PZ + 7]], 0.8, C.steel, STEEL),
      lathe([R - 9, 70, PZ - 5], [[0, 0, C.wicker], [1.9, 0, C.wicker], [1.9, 0, C.paper], [5.6, 0, C.paper], [5.6, 10, C.paper], [1.9, 10, C.paper], [0, 10, C.wicker]].filter((p, i) => i !== 2), SOFT, 24, [0, 0, 1]),
      box(R - 14.8, 44, PZ - 5, R - 14.4, 70, PZ + 5, C.paper, SOFT),
      ...[0, 10.2, 20.4].map((y, i) => lathe([-415.5 + (i === 1 ? 0.7 : 0), y, B + 8], [[0, 0, C.paper], [5.5, 0, C.paper], [5.5, 10.1, C.paper], [2, 10.1, C.paper], [1.9, 9.4, C.wicker], [0, 9.4, C.wicker]], SOFT)),
      lathe([R - 9, 0, B + 9], [[0, 0, C.sea], [5, 0, C.sea], [5.4, 1, C.sea], [4.6, 13, C.sea], [1.2, 14, C.sea], [0, 14, C.sea]], { spec: 0.6 }), cap([R - 9, 13, B + 9], [R - 9, 40, B + 9], 0.9, C.steel, STEEL),
    ];
    // a plant hung over it in three cords, one of its vines a ladder down to the cistern
    const P = [-360, 150, -790], at = pts => pts.map(p => [P[0] + p[0], P[1] + p[1], P[2] + p[2]]), PLANT = YS.pothos({ c: P, face: 2.4, vines: [
      { from: 3, leaf: 3.6, pts: at([[-2, 9.5, 1], [-6, 11.6, 2], [-10, 8, 2], [-13.4, 1, 1], [-14, -10, -1], [-13.6, -22, -4], [-14, -34, -7], [-13.6, -46, -11], [-14, -58, -14], [-14, -66, -16]]) },
      { from: 3, leaf: 3.2, pts: at([[0, 9.5, 2], [1, 11.4, 6], [1, 7.6, 10.4], [1.4, 0, 13], [1, -10, 13.4], [1.4, -20, 13]]) },
    ] });
    const hung = [cyl(P[0], P[1] - 1, P[2], 6.6, 1, C.oak, WOOD), ...[0.6, 2.7, 4.8].map(a => cap([P[0] + 6.4 * Math.cos(a), P[1] - 0.5, P[2] + 6.4 * Math.sin(a)], [P[0] + 0.4 * Math.cos(a), 236, P[2] + 0.4 * Math.sin(a)], 0.3, C.cord, SOFT)), cyl(P[0], 235, P[2], 1.6, 6, C.steel, STEEL)];

    // ---- the washstand by the right wall: a bowl on an oak cupboard, a tap over it, a mirrored cabinet above ----
    const S = { z: [-722, -622], x: -376, top: 82 }, SZ = -672, BX = -357, stand = [
      box(S.x + 5, 0, S.z[0] + 3, R, 10, S.z[1] - 3, C.dark), box(S.x, 10, S.z[0], R, 78, S.z[1], C.oak, WOOD), box(S.x - 3, 78, S.z[0] - 2, R, S.top, S.z[1] + 2, C.china, CHINA),
      ...[-6, 6].flatMap(z => [cap([S.x - 2.4, 48, SZ + z], [S.x - 2.4, 62, SZ + z], 0.7, C.steel, STEEL), ...[48, 62].map(y => cap([S.x, y, SZ + z], [S.x - 2.4, y, SZ + z], 0.5, C.steel, STEEL))]),
      lathe([BX, S.top, SZ], [[0, 0, C.china], [9, 0, C.china], [15, 3.6, C.china], [18, 11.6, C.china], [18, 12.4, C.china], [17, 12.6, C.china], [14, 5, C.china], [8.6, 1.8, C.china], [0, 1.5, C.china]], CHINA, 32),
      ...chain([[R - 4.4, S.top, SZ], [R - 4.4, 101, SZ], [R - 6.4, 104, SZ], [R - 10, 105, SZ], [R - 17, 104, SZ], [R - 18, 101.4, SZ]], 1.2, C.steel, STEEL), cap([R - 4.4, 90, SZ], [R - 4.4, 92.4, SZ + 6], 0.7, C.steel, STEEL),
      // toothbrushes in a mug, toothpaste, soap, a hairbrush
      { type: 'cup', c: [-350, S.top, -707], r: 3.7, h: 9.4, t: 0.5, f: 0.7, col: C.blue, o: { spec: 0.6 } },
      ...[[-1.6, -1.2, -4.6, -3, C.coral], [1.4, 1, 4.2, 3.4, C.green]].flatMap(([a, b, c, d, col]) => [cap([-350 + a, S.top + 1.1, -707 + b], [-350 + c, S.top + 18, -707 + d], 0.42, col, { spec: 0.5 }), rbox(-350 + c, S.top + 17.6, -707 + d, 0.9, 1.4, 0.6, 0.4, C.white, SOFT)]),
      rbox(-367, S.top + 1.2, -706, 1.9, 1.2, 7, 0.5, C.white, { spec: 0.5 }), rbox(-367 + 8.4 * Math.sin(0.5), S.top + 1.2, -706 + 8.4 * Math.cos(0.5), 1.1, 1.1, 1.5, 0.5, C.coral, { spec: 0.5 }),
      lathe([-345, S.top, -640], [[0, 0, C.sea], [3.2, 0, C.sea], [3.4, 0.6, C.sea], [3.4, 9, C.sea], [1.3, 11, C.steel], [1.3, 12.4, C.steel], [0.5, 12.4, C.steel], [0.5, 15, C.steel], [0, 15, C.steel]], { spec: 0.6 }), cap([-345, S.top + 14.8, -640], [-349, S.top + 14.4, -640], 0.6, C.steel, STEEL),
      rbox(-364, S.top + 1.4, -634, 3.2, 1, 5.6, -0.5, C.oak, WOOD), cap([-366.6, S.top + 1.4, -629.4], [-371.4, S.top + 1.3, -624.4], 0.9, C.oak, WOOD),
    ];
    const G = X1 - 14, MY = [116, 188], MZ = [-714, -630], FR = 3.5, mirrorAt = { c: [G - 0.02, (MY[0] + MY[1]) / 2, SZ], n: [-1, 0, 0], x: [0, 0, (MZ[1] - MZ[0]) / 2 - FR], y: [0, (MY[1] - MY[0]) / 2 - FR, 0] };
    const cabinet = [
      box(G, MY[0], MZ[0], X1, MY[1], MZ[1], [0.5, 0.56, 0.6], { spec: 1 }),
      box(G - 1.4, MY[0], MZ[0], G, MY[1], MZ[0] + FR, C.oak, WOOD), box(G - 1.4, MY[0], MZ[1] - FR, G, MY[1], MZ[1], C.oak, WOOD), box(G - 1.4, MY[0], MZ[0] + FR, G, MY[0] + FR, MZ[1] - FR, C.oak, WOOD), box(G - 1.4, MY[1] - FR, MZ[0] + FR, G, MY[1], MZ[1] - FR, C.oak, WOOD),
      cap([X1 - 8, 196, SZ - 30], [X1 - 8, 196, SZ + 30], 1.8, C.glow, { e: 0.95, noCast: true }), ...[-31.5, 31.5].map(z => cap([X1 + 1, 196, SZ + z], [X1 - 8, 196, SZ + z], 2.1, C.steel, STEEL)), // (a light along its top, for show)
    ];

    // ---- by the left wall: a washing machine with a basket of washing on it, and a towel rail like a ladder ----
    const M = { x: -541, z: [-654, -594] }, MM = -624, washer = [
      box(L + 1, 2, M.z[0], M.x, 85, M.z[1], C.white, { spec: 0.6 }), ...[[L + 5, -650], [L + 5, -598], [M.x - 5, -650], [M.x - 5, -598]].map(([x, z]) => cyl(x, 0, z, 2.2, 2.2, C.dark)),
      lathe([M.x, 42, MM], [[0, 0, C.steel], [20, 0, C.steel], [20, 2, C.steel], [18.6, 3.2, C.steel], [15, 3.2, C.steel], [14, 1.8, C.dark], [9, 2.6, C.dark], [0, 3, C.dark]], STEEL, 32, [1, 0, 0]),
      lathe([M.x, 74.5, -606], [[0, 0, C.steel], [4, 0, C.steel], [3.6, 2.2, C.steel], [0, 2.4, C.steel]], STEEL, 20, [1, 0, 0]),
      lathe([-572, 85, -636], [[0, 0, C.wicker2], [13.5, 0, C.wicker2], [14.6, 4, C.wicker], [15.4, 8, C.wicker2], [16.2, 12, C.wicker], [17, 16, C.wicker2], [18, 17, C.wicker], [17.6, 18.4, C.wicker], [16.4, 17.6, C.wicker], [15.6, 14.6, C.cream], [9, 18.4, C.cream], [0, 19.6, C.cream]], SOFT, 28),
      ball([-566, 103, -641], 7.4, C.coral, SOFT, 0.6), ball([-577, 103.4, -632], 8, C.blue, SOFT, 0.55), cap([-563, 104, -630], [-553.6, 101.6, -625], 2, C.mustard, SOFT), cap([-553.6, 101.6, -625], [-552, 91, -624], 1.9, C.mustard, SOFT), // (a sock's way out)
      box(-592, 85, -613, -572, 109, -603, C.sea, { spec: 0.3 }), // washing powder
    ];
    const RX = L + 7.4, RY = [52, 172], RAD = [-726, -672], rungs = [58, 70, 82, 102, 114, 126, 146, 158, 168], over = (y, z0, z1, down, col, band) => [ // a towel over a rung
      box(RX + 1.1, y - down, z0, RX + 2.7, y + 1.1, z1, col, SOFT), box(RX - 2.7, y - down * 0.8, z0, RX - 1.1, y + 1.1, z1, col, SOFT), box(RX - 2.7, y + 1.1, z0, RX + 2.7, y + 2.5, z1, col, SOFT), box(RX + 2.7, y - down + 4, z0, RX + 3, y - down + 8, z1, band, SOFT)];
    const rail = [
      ...RAD.map(z => cap([RX, RY[0], z], [RX, RY[1], z], 1.7, C.steel, STEEL)), ...rungs.map(y => cap([RX, y, RAD[0]], [RX, y, RAD[1]], 1, C.steel, STEEL)), ...RAD.flatMap(z => [64, 164].map(y => cap([L - 1, y, z], [RX, y, z], 1, C.steel, STEEL))),
      ...over(126, -720, -697, 38, C.coral, C.cream), ...over(82, -701, -678, 26, C.cream, C.sea),
    ];
    // a dressing gown on a hook by the door; a mat, scales, slippers no one can find the other of
    const GX = -384, gown = [
      cap([GX, 176, Z1 + 1], [GX, 176, Z1 - 7], 0.9, C.steel, STEEL), cap([GX, 176, Z1 - 7], [GX, 178.4, Z1 - 7.6], 0.9, C.steel, STEEL),
      ...[-10, -5, 0, 5, 10].map((x, i) => cap([GX + x * 0.55, 170 - Math.abs(x) * 0.7, Z1 - 5.6], [GX + x * 1.15, 62 + (i % 2) * 1.5, Z1 - 5.4 - (i % 2)], 3.5, i % 2 ? C.mustard : [0.82, 0.58, 0.18], SOFT)),
      ...[-1, 1].map(s => cap([GX + s * 6, 163, Z1 - 6.4], [GX + s * 15.5, 112, Z1 - 5.6], 3.2, C.mustard, SOFT)), cap([GX - 9, 118, Z1 - 8.4], [GX + 9, 118, Z1 - 8.4], 1.3, C.cream, SOFT), cap([GX + 3, 118, Z1 - 9.4], [GX + 5, 84, Z1 - 9.6], 0.9, C.cream, SOFT),
    ];
    const MAT = [-520, -717], SC = [-403, -645], floor = [
      rbox(MAT[0], 0.7, MAT[1], 36, 0.7, 18, 0, C.coral, SOFT), rbox(MAT[0], 0.9, MAT[1], 31, 0.8, 13, 0, C.cream, SOFT),
      rbox(SC[0], 2, SC[1], 14, 2, 14, 0.12, C.sheet2, { spec: 0.6 }), rbox(-436, 1, -725, 4.4, 1, 11.5, 0.5, C.blue, SOFT), rbox(-433.6, 3.8, -720.4, 4.6, 2.2, 5.6, 0.5, C.sea, SOFT),
    ];
    // a picture over the washing: a water spider at home in its bubble. And the light, a globe
    const K = L - T, picture = [box(K, 124, -650, K + 2.4, 164, -606, C.oak, WOOD)];
    const disc = (y, z, r, col, x, o) => lathe([K + 2.4 + x, y, z], [[0, 0, col], [r, 0, col], [0, 0.1, col]], { ...OFF, ...o }, 20, [1, 0, 0]), dab = (y0, z0, y1, z1, r, col) => cap([K + 3, y0, z0], [K + 3, y1, z1], r, col, OFF);
    const painted = [
      box(K + 2.4, 126.5, -647.5, K + 2.4 + D, 161.5, -608.5, [0.16, 0.38, 0.52]), disc(143, -628, 12, [0.72, 0.86, 0.92], 0.5), disc(148, -632, 2.6, C.white, 0.8, { e: 0.4 }),
      ...[-641, -637, -614].map((z, i) => dab(126.8, z, 138 + i * 4, z + 1.5, 0.35, [0.3, 0.6, 0.34])), dab(141, -628.6, 141, -627, 3, [0.3, 0.2, 0.16]), dab(144.6, -626, 144.6, -626, 2.2, [0.36, 0.25, 0.2]),
      ...[-1, 1].flatMap(s => [0, 1, 2, 3].map(i => dab(143, -627.4, 136 + i * 4.6, -627.4 + s * (7 - Math.abs(i - 1.5)), 0.28, [0.3, 0.2, 0.16]))), ...[[153, -617, 1.1], [157, -615, 0.7]].map(([y, z, r]) => disc(y, z, r, [0.8, 0.92, 0.96], 0.5)),
    ];
    const GLOBE = [-462, 222, -690], light = [ball(GLOBE, 11, C.glow, { e: 0.92 }, 1, 12), cyl(GLOBE[0], 232, GLOBE[2], 6, 9, C.steel, { ...STEEL, noCast: true })];

    const decor = [
      ...PLANT.decor, ...duckEyes, ...painted,
      lathe([I.x[0] + 14, I.y, mid], [[0, 0, C.dark], [3.4, 0, C.steel], [3.4, 0.2, C.steel], [2.6, 0.2, C.dark], [0, 0.12, C.dark]], STEEL), lathe([BX, S.top + 1.5, SZ], [[0, 0, C.dark], [2.4, 0.1, C.steel], [2.4, 0.4, C.steel], [1.8, 0.4, C.dark], [0, 0.3, C.dark]], STEEL), // the plugholes
      box(S.x - D, 12, SZ - 0.3, S.x, 76, SZ + 0.3, C.dark), box(M.x, 68, M.z[0] + 1, M.x + D, 68.5, M.z[1] - 1, C.steel), box(M.x, 71, -652, M.x + D, 80, -633, C.sheet), box(M.x, 72, -627, M.x + D, 77, -615, [0.1, 0.24, 0.2], { e: 0.3 }), box(M.x + D, 73.4, -625, M.x + 2 * D, 75.4, -619, [0.35, 1, 0.55], { e: 0.9, noCast: true }),
      box(-572, 88, -611, -572 + D, 106, -605, C.cream), rbox(SC[0], 4.05, SC[1] - 8, 5, 0.1, 2.4, 0.12, C.dark, { spec: 0.8 }),
    ];
    const cx = (D0 + D1) / 2;
    return {
      solids: [...shell, ...bath, ...duck, ...bottles, ...curtain, ...windowSide, ...toilet, ...paper, ...PLANT.solids, ...hung, ...stand, ...cabinet, ...washer, ...rail, ...gown, ...floor, ...picture, ...light], decor, mirror: mirrorAt,
      room: { name: 'bathroom', min: [X0 + 10, 8, Z0 + 12], max: [X1 - 16, 226, Z1 - 12], mid: [-455, 140, -670], top: 200, cell: { min: [X0 - W, -W, Z0 - W], max: [X1 + W, H + W, HALF] }, dim: true },
      lamp: { p: GLOBE, c: [1.12, 1.05, 0.92], reach: 230, cone: [1.1, 1.24], half: 1.26, far: 420 },
      door: { at: [[cx, 110, FAR + 20], [cx, 110, Z1 - 20]], hole: { axis: 2, at: [Z1, FAR], across: door.x, y: [0, door.top] } },
      lures: [
        { land: { min: [I.x[0] + 8, I.y, mid - 10], max: [I.x[0] + 30, I.y + 3, mid + 10] }, air: { min: [-575, 65, -800], max: [-470, 110, -760] } }, // the bath's plughole
        { weight: 0.8, land: { min: [-399, 40, -792], max: [-361, 46, -754] }, air: { min: [-410, 60, -780], max: [-350, 100, -740] } },
        { weight: 0.7, land: { min: [WX[0] - 6, WY[0] - 1, Z0 + 2], max: [WX[1] + 6, WY[0] + 2, Z0 + 13] }, air: { min: [-570, 130, -800], max: [-480, 180, -770] } },
        { weight: 0.7, land: { min: [-590, 98, -654], max: [-554, 110, -618] }, air: { min: [-585, 115, -665], max: [-530, 150, -610] } },
      ],
      // for robots going to another room: off the bath's back edge down into it, over its front, and out of the bowl to the front of its cupboard.
      // (Each ends at the top of the rim: on the outside they'd be sent back up)
      exits: [
        { inside: p => p[0] > L && p[0] < O.x - 1.6 && p[2] > B && p[2] < I.z[0] + 2 && p[1] > I.y && p[1] < O.y + 4.6, out: [-530, I.y - 6, mid] },
        { inside: p => p[0] > L && p[0] < O.x - 1.6 && p[2] > B && p[2] < O.z - 1.6 && p[1] > I.y && p[1] < O.y + 4.6, out: [-530, 61, O.z + 8] },
        { inside: p => Math.hypot(p[0] - BX, p[2] - SZ) < 17.6 && p[1] > S.top + 1 && p[1] < S.top + 15, out: [S.x - 10, S.top + 16, SZ] },
      ],
      start: { id: 'bathroom', name: 'The bathroom', about: 'in the bath, with a rubber duck', spot: 'the bath', on: 'in', at: [DX - 24, I.y + 0.3, mid + 4] },
    };
  };
})(globalThis.YS = globalThis.YS || {});

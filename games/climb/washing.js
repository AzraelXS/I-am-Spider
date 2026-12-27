// climb · washing: what the kitchen never had: a steel sink let into the worktop, a dishwasher under it, and a pedal bin.
//   YS.washing(K) -> { solids, decor, lures, exits }   the kitchen's (K: YS.PLACES.kitchen) own solids and decor with these put
//                                               in, things on the worktop moved along to make room; lures: just the new ones
// Only the house has them (house.js). The kitchen by itself stays as it was: the robot gym's lessons, its bench and
// older recordings happen there. K.run names the things here that change (kitchen.js)
(function (YS) {
  const STEEL = { spec: 0.8 }, SHINY = { spec: 0.9 }, D = 0.25; // (D: how proud what is only drawn stands, as in kitchen.js)
  const C = { steel: [0.6, 0.64, 0.68], pale: [0.7, 0.74, 0.78], dark: [0.13, 0.14, 0.16], white: [0.93, 0.93, 0.9], blue: [0.25, 0.42, 0.7], soap: [0.35, 0.68, 0.42], sponge: [0.96, 0.8, 0.3], scour: [0.24, 0.5, 0.32], lit: [0.35, 1, 0.55] };
  const box = (x0, y0, z0, x1, y1, z1, col, o) => ({ type: 'box', min: [x0, y0, z0], max: [x1, y1, z1], col, o });
  const cap = (a, b, r, col, o) => ({ type: 'cap', a, b, r, col, o });
  const chain = (pts, r, col, o) => pts.slice(1).map((b, i) => cap(pts[i], b, r, col, o));
  const lathe = (c, prof, o, sides = 20) => YS.lathe({ c, sides, o, prof });
  const along = (s, x) => ({ ...s, min: [s.min[0] + x, s.min[1], s.min[2]], max: [s.max[0] + x, s.max[1], s.max[2]] });
  // a box with a pit in it, open at the top: what is left beside, before, behind and under the pit
  const pit = (s, [x0, x1], [z0, z1], y) => {
    const a = s.min, b = s.max, part = (...v) => ({ ...s, min: v.slice(0, 3), max: v.slice(3) });
    return [part(a[0], a[1], a[2], x0, b[1], b[2]), part(x1, a[1], a[2], b[0], b[1], b[2]), part(x0, a[1], a[2], x1, b[1], z0), part(x0, a[1], z1, x1, b[1], b[2]), ...(y > a[1] ? [part(x0, a[1], z0, x1, y, z1)] : [])];
  };

  YS.washing = K => {
    const R = K.run, TOP = 91;
    // ---- the sink: 54 cm by 38, 18 deep, its rim lying on the worktop. A strip of worktop is left in front of it (spiders
    // start there) and one behind, for the tap ----
    const X = [-22, 32], Z = [-147, -109], FLOOR = 73, T = 1, mid = (X[0] + X[1]) / 2, RIM = TOP + 0.5;
    const sink = [
      box(X[0], FLOOR - T, Z[0], X[1], FLOOR, Z[1], C.steel, STEEL),
      box(X[0], FLOOR, Z[0], X[0] + T, RIM, Z[1], C.steel, STEEL), box(X[1] - T, FLOOR, Z[0], X[1], RIM, Z[1], C.steel, STEEL),
      box(X[0] + T, FLOOR, Z[0], X[1] - T, RIM, Z[0] + T, C.steel, STEEL), box(X[0] + T, FLOOR, Z[1] - T, X[1] - T, RIM, Z[1], C.steel, STEEL),
      box(X[0] - 2, TOP, Z[0] - 1, X[0], RIM, Z[1] + 2, C.steel, STEEL), box(X[1], TOP, Z[0] - 1, X[1] + 2, RIM, Z[1] + 2, C.steel, STEEL),
      box(X[0], TOP, Z[0] - 1, X[1], RIM, Z[0], C.steel, STEEL), box(X[0], TOP, Z[1], X[1], RIM, Z[1] + 2, C.steel, STEEL),
      // the tap: a tall swan's neck over the middle, its lever to one side
      lathe([mid, TOP, -151], [[0, 0, C.steel], [2.6, 0, C.steel], [2.6, 1, C.steel], [1.9, 2, C.steel], [1.7, 7, C.steel], [1.2, 8, C.steel], [0, 8, C.steel]], SHINY),
      ...chain([[mid, 98, -151], [mid, 117, -151], [mid, 122, -149], [mid, 124.6, -145], [mid, 125, -140.5], [mid, 123.4, -136], [mid, 119.5, -133.6], [mid, 114, -133]], 1.1, C.steel, SHINY),
      cap([mid, 113.6, -133], [mid, 111.4, -133], 1.35, C.pale, SHINY),
      ...chain([[mid + 1, 96, -151], [mid + 3.6, 96.6, -151], [mid + 8.4, 100, -151]], 0.6, C.steel, SHINY),
      // the washing-up: a plate and a bowl left in it, the soap and a sponge
      lathe([18, FLOOR, -127], [[0, 0, C.white], [5.5, 0, C.white], [9.6, 1.4, C.white], [9.6, 1.8, C.white], [5.4, 0.7, C.white], [0, 0.7, C.white]], { spec: 0.6 }, 24),
      lathe([17, FLOOR + 1, -126], [[0, 0, C.blue], [3, 0, C.blue], [5.4, 2.4, C.blue], [6.4, 5.2, C.blue], [6, 5.3, C.white], [5, 2.7, C.white], [2.7, 0.7, C.white], [0, 0.7, C.white]], { spec: 0.6 }, 24),
      lathe([24, TOP, -151.2], [[0, 0, C.soap], [2.4, 0, C.soap], [2.6, 0.5, C.soap], [2.6, 10, C.soap], [1.1, 12, C.white], [1.1, 13.6, C.white], [0.5, 13.6, C.white], [0.5, 16, C.white], [0, 16, C.white]], { spec: 0.5 }),
      cap([24, 107, -151.2], [24, 106.6, -147.6], 0.55, C.white),
      box(-17, TOP, -153.6, -7, TOP + 2, -148.6, C.sponge, { spec: 0.02 }), box(-17, TOP + 2, -153.6, -7, TOP + 2.7, -148.6, C.scour, { spec: 0.02 }),
    ];
    const plug = [lathe([mid, FLOOR, -128], [[0, 0, C.dark], [3.6, 0, C.pale], [3.6, 0.2, C.pale], [2.7, 0.2, C.dark], [0, 0.12, C.dark]], SHINY)];

    // ---- the dishwasher, in the run of cupboards: a steel door like the oven's beside the cooker, a dark strip of buttons along its top ----
    const W = [40.4, 98.6], F = -93, washer = [box(W[0], 10.5, -96, W[1], 86.4, F, C.steel, STEEL), ...chain([[46.5, 74, F], [46.5, 74, F + 3.5], [92.5, 74, F + 3.5], [92.5, 74, F]], 0.7, C.steel, STEEL)];
    const front = [
      box(W[0], 79, F, W[1], 85.8, F + D, C.dark, { spec: 0.7 }), box(W[0], 15.2, F, W[1], 15.8, F + D, C.dark),
      ...[0, 1, 2, 3].map(i => box(74 + i * 5, 81.6, F + D, 76.6 + i * 5, 83.2, F + 2 * D, C.pale)),
      box(46, 81.4, F + D, 55, 83.4, F + 2 * D, [0.1, 0.24, 0.2], { e: 0.3 }), box(95, 82, F + D, 95.8, 82.8, F + 2 * D, C.lit, { e: 0.9, noCast: true }), // (its little screen, and a green light: done)
    ];

    // ---- the pedal bin, by the wall to the living room: 29 cm across ----
    const B = [-192, 0, -62], bin = [
      lathe(B, [[0, 0, C.dark], [14.5, 0, C.dark], [14.5, 3.4, C.dark], [13.9, 3.6, C.steel], [13.9, 52, C.steel], [14.5, 52.2, C.dark], [14.5, 54.4, C.dark], [13.9, 54.6, C.pale], [12.6, 57.6, C.pale], [8.8, 59.8, C.pale], [0, 61, C.pale]], STEEL, 28),
      box(B[0] + 12, 1, B[2] - 3, B[0] + 19, 2, B[2] + 3, C.dark, { spec: 0.5 }), // the pedal
    ];

    const swap = new Map([
      [R.cab, pit(R.cab, X, Z, FLOOR - T)], [R.top, pit(R.top, X, Z, R.top.min[1])], [R.cereal, [along(R.cereal, -17)]],
      [R.board, [box(80.5, TOP, -153.9, 98.5, 125, -151.9, R.board.col, R.board.o)]], // (stood up against the tiles)
      [R.handle, []], [R.seam, [box(X[1] + 8 - 0.4, 12, -95, X[1] + 8, 85, -95 + D, C.dark), box(mid - 0.3, 12, -95, mid + 0.3, 71.7, -95 + D, C.dark)]],
      [R.drawers, [{ ...R.drawers, max: [X[1] + 7.6, R.drawers.max[1], R.drawers.max[2]] }]], ...R.picture.map(s => [s, [along(s, -17)]]),
    ]);
    const put = list => list.flatMap(s => swap.get(s) || [s]);
    return {
      solids: [...put(K.solids), ...sink, ...washer, ...bin], decor: [...put(K.decor), ...plug, ...front],
      // for robots going to another room: out of the sink over its front and on to where the worktop's own edge is nearer (its rim looks to them like the worktop's edge, the way down)
      exits: [{ inside: p => p[0] > X[0] - 2.6 && p[0] < X[1] + 2.6 && p[2] > Z[0] - 1.6 && p[2] < -98 && p[1] > FLOOR && p[1] < RIM + 1.6, out: [mid, 97, -93] }],
      // flies come to the washing-up and, of course, the bin
      lures: [
        { food: true, weight: 0.5, land: { min: [8, FLOOR, -136], max: [27, 80, -117] }, air: { min: [-15, 96, -130], max: [40, 120, -95] } },
        { food: true, weight: 0.8, land: { min: [-203, 52, -73], max: [-181, 62, -51] }, air: { min: [-200, 70, -85], max: [-165, 98, -40] } },
      ],
    };
  };
})(globalThis.YS = globalThis.YS || {});

// climb · house: a place (places.js): the kitchen (kitchen.js) with a doorway cut in its left wall, the living room
// through it, through another in that one's back wall the bedroom (bedroom.js), and behind that the bathroom (bathroom.js). One world: you walk, leap or swing through, there is nothing to load.
// The kitchen gets a sink, a dishwasher and a bin on the way (washing.js); by itself it stays a place of its own, as it was: the robot gym's lessons and older recordings happen there.
// Same frame as the kitchen, in centimetres: its left wall runs from x = -210 to -225, and the living room lies beyond.
(function (YS) {
  const K = YS.PLACES.kitchen, SINK = YS.washing(K), H = 240, W = 15, HALF = -217.5; // (HALF: the shared wall's middle; each room paints its own side)
  const X0 = -645, X1 = -225, Z0 = -215, Z1 = 155;              // the living room: 4.2 x 3.7 m, its window wall in line with the kitchen's
  const DOOR = { z: [68, 146], top: 205 };                      // the doorway: 78 cm wide, no door in it
  const C = {
    wall: [0.56, 0.47, 0.36], ceil: [0.6, 0.6, 0.57], cream: [0.9, 0.86, 0.76], white: [0.93, 0.93, 0.9], floor: [0.46, 0.3, 0.18], seam: [0.3, 0.19, 0.11],
    wood: [0.5, 0.31, 0.18], oak: [0.62, 0.43, 0.25], dark: [0.13, 0.13, 0.15], ebony: [0.1, 0.08, 0.08], brass: [0.85, 0.65, 0.3], steel: [0.6, 0.64, 0.68],
    sofa: [0.2, 0.42, 0.44], cushion: [0.25, 0.5, 0.51], mustard: [0.88, 0.62, 0.18], coral: [0.86, 0.38, 0.3], rug: [0.62, 0.24, 0.2], rug2: [0.86, 0.74, 0.55],
    curtain: [0.72, 0.42, 0.24], sky: [0.62, 0.8, 0.95], paper: [0.97, 0.94, 0.84], blue: [0.25, 0.42, 0.7], green: [0.32, 0.52, 0.3], red: [0.74, 0.22, 0.18], bread: [0.82, 0.6, 0.34], cheese: [0.98, 0.78, 0.25],
  };
  const box = (x0, y0, z0, x1, y1, z1, col, o) => ({ type: 'box', min: [x0, y0, z0], max: [x1, y1, z1], col, o });
  const cyl = (x, y, z, r, h, col, o) => ({ type: 'cyl', c: [x, y, z], r, h, col, o });
  const cap = (a, b, r, col, o) => ({ type: 'cap', a, b, r, col, o });
  const rbox = (x, y, z, hx, hy, hz, a, col, o) => ({ type: 'rbox', c: [x, y, z], h: [hx, hy, hz], a, col, o });
  const ball = (c, r, col, o, n = 12, bands) => YS.lathe({ c: [c[0], c[1] - r, c[2]], sides: 24, o,
    prof: Array.from({ length: n + 1 }, (_, i) => [i % n ? r * Math.sin(i / n * Math.PI) : 0, r - r * Math.cos(i / n * Math.PI), bands ? bands[i % bands.length] : col]) });
  // (a plain shape, that is: a lathe or a tube draws itself where it was made)
  const moved = (s, x, z) => { const m = p => p && [p[0] + x, p[1], p[2] + z]; return { ...s, ...Object.fromEntries(['min', 'max', 'c', 'a', 'b'].filter(k => Array.isArray(s[k])).map(k => [k, m(s[k])])) }; };
  const STEEL = { spec: 0.8 }, SOFT = { spec: 0.02 }, D = 0.25; // (D: how proud what is only drawn stands, as in kitchen.js)

  // ---- the doorway. A wall along x with a hole through it: what is left of it either side, over and under ----
  const [D0, D1] = DOOR.z, J = 1; // J: the thickness of the lining round the opening
  const holed = s => {
    const a = s.min, b = s.max, part = (y0, z0, y1, z1, col = s.col, o = s.o) => ({ ...s, min: [a[0], y0, z0], max: [b[0], y1, z1], col, o });
    return [part(a[1], a[2], b[1], D0 - J), part(a[1], D1 + J, b[1], b[2]), part(DOOR.top + J, D0 - J, b[1], D1 + J), part(a[1], D0 - J, 0, D1 + J, C.wood, {})];
  };
  const { wall, skirt } = K.left, side = (x0, x1, col, o = wall.o) => holed({ ...wall, o, min: [x0, wall.min[1], wall.min[2]], max: [x1, wall.max[1], wall.max[2]], col });
  const TRIM = 6; // the frame round it, on both walls
  const kitchen = SINK.solids.flatMap(s => s === wall ? side(HALF, wall.max[0], wall.col)
    : s === skirt ? [{ ...s, max: [s.max[0], s.max[1], D0 - TRIM] }, { ...s, min: [s.min[0], s.min[1], D1 + TRIM] }] : [s]);
  const doorway = [
    box(X1, 0, D0 - J, -210, DOOR.top, D0, C.white), box(X1, 0, D1, -210, DOOR.top, D1 + J, C.white), box(X1, DOOR.top, D0 - J, -210, DOOR.top + J, D1 + J, C.white),
    ...[[-210, -208.5], [X1 - 1.5, X1]].flatMap(([a, b]) => [box(a, 0, D0 - TRIM, b, DOOR.top + TRIM, D0, C.white), box(a, 0, D1, b, DOOR.top + TRIM, D1 + TRIM, C.white), box(a, DOOR.top, D0, b, DOOR.top + TRIM, D1, C.white)]),
  ];

  const BATH = YS.bathroom({ H, W, wallZ: [-585, -570], door: { x: [-492, -422], top: DOOR.top } }); // (-570: the bedroom's back wall)
  const BACK = [Z0 - W, Z0], BED = YS.bedroom({ H, W, wallZ: BACK, door: { x: [-308, -238], top: DOOR.top }, back: { x: [-492, -422], top: DOOR.top, half: -577.5 } }), BD = BED.door.hole.across, BH = (BACK[0] + BACK[1]) / 2; // (BH: the middle of the back wall)

  // ---- the living room ----
  const WALL = { e: 0.4, chk: 6 }; // (a little brighter than the kitchen's: the lantern only shines down)
  const shell = [
    box(X0, -W, Z0, X1, 0, Z1, C.floor, { spec: 0.35 }), box(X0, H, Z0, X1, H + W, Z1, C.ceil, { e: 0.42, chk: 5 }),
    ...side(X1, HALF, C.wall, WALL), box(X1, -W, Z0 - W, -210, H + W, wall.min[2], C.wall, WALL), // (the shared wall, and on past the kitchen's back corner)
    box(X0 - W, -W, Z0 - W, X0, H + W, Z1 + W, C.wall, WALL),
    // (the back wall, round the bedroom's doorway)
    box(X0, -W, BH, BD[0] - J, H + W, Z0, C.wall, WALL), box(BD[1] + J, -W, BH, X1, H + W, Z0, C.wall, WALL), box(BD[0] - J, DOOR.top + J, BH, BD[1] + J, H + W, Z0, C.wall, WALL), box(X0, -W, Z1, X1, H + W, Z1 + W, C.wall, WALL),
    box(X0, 0, Z0, X0 + 1.5, 10, Z1, C.cream), box(X0, 0, Z0, BD[0] - TRIM, 10, Z0 + 1.5, C.cream), box(BD[1] + TRIM, 0, Z0, X1, 10, Z0 + 1.5, C.cream), box(X0, 0, Z1 - 1.5, X1, 10, Z1, C.cream),
    box(X1 - 1.5, 0, Z0, X1, 10, D0 - TRIM, C.cream), box(X1 - 1.5, 0, D1 + TRIM, X1, 10, Z1, C.cream),
  ];
  // the window, wider than the kitchen's: glass in a frame, a deep sill, a ribbed radiator under it to climb, and
  // curtains hanging in folds from a brass rail
  const WIN = { min: [-520, 75, Z1 - 1], max: [-380, 195, Z1] };
  const fold = (x, i) => cap([x, 9, 145 + (i % 2) * 2.4], [x, 206, 145 + (i % 2) * 2.4], 2.6, C.curtain, SOFT);
  const windowSide = [
    box(...WIN.min, ...WIN.max, C.sky, { e: 0.7, spec: 0.9 }),
    box(-524, 71, Z1 - 2, -520, 199, Z1, C.white), box(-380, 71, Z1 - 2, -376, 199, Z1, C.white), box(-520, 195, Z1 - 2, -380, 199, Z1, C.white), box(-520, 71, Z1 - 2, -380, 75, Z1, C.white),
    ...[-475, -428].map(x => box(x - 1.5, 75, Z1 - 1.5, x + 1.5, 195, Z1, C.white)),
    box(-528, 67, Z1 - 13, -372, 71, Z1, C.white, { spec: 0.4 }),
    ...Array.from({ length: 15 }, (_, i) => box(-505 + i * 8, 10, 144, -500 + i * 8, 56, 152, C.cream, { spec: 0.5 })),
    box(-507, 14, 146, -386, 18, 150, C.cream, { spec: 0.5 }), box(-507, 48, 146, -386, 52, 150, C.cream, { spec: 0.5 }),
    ...[-498.5, -394.5].map(x => box(x - 1.5, 0, 146.5, x + 1.5, 11, 149.5, C.cream)),
    cap([-566, 209, 146.2], [-334, 209, 146.2], 1.2, C.brass, STEEL), ...[-540, -360].map(x => cap([x, 209, 146.2], [x, 209, Z1 + 1], 0.8, C.brass, STEEL)),
    ...[0, 1, 2, 3, 4, 5, 6].flatMap(i => [fold(-562 + i * 4.6, i), fold(-338 - i * 4.6, i)]),
  ];
  // Furniture leaves a person room to walk (they live here too): 60 cm and more from the kitchen's door past the sofa to the bedroom's
  // the sofa, its back to the kitchen, looking at the television
  const SX = -313, sofa = [
    box(SX + 3, 6, -126, -229, 30, 38, C.sofa, SOFT), ...[[-305, -121], [-305, 29], [-237, -121], [-237, 29]].map(([x, z]) => cyl(x, 0, z, 2, 6.5, C.wood)),
    ...[-110, -44].map(z => box(SX, 30, z + 0.5, -249, 44, z + 65.5, C.cushion, SOFT)),
    box(-249, 30, -126, -229, 80, 38, C.sofa, SOFT), cap([-239, 80, -117], [-239, 80, 29], 9, C.sofa, SOFT),
    ...[-110, -44].map(z => box(-260, 44, z + 3, -249, 76, z + 63, C.cushion, SOFT)),
    ...[-118, 30].flatMap(z => [box(SX + 1, 30, z - 8, -249, 56, z + 8, C.sofa, SOFT), cap([SX + 9, 56, z], [-249, 56, z], 9, C.sofa, SOFT)]),
    rbox(-268, 60, 4, 5, 16, 16, 0.25, C.mustard, SOFT), rbox(-268, 59, -89, 5, 15, 15, -0.3, C.coral, SOFT),
  ];
  // the rug, and the coffee table on it: a lower shelf, magazines, the remote, a candle and a sandwich someone has left
  const TX = -12, table = [ // (TX: how far over the table stands, everything on it too)
    box(-500, 0, -150, -330, 1, 40, C.rug, SOFT), box(-490, 0, -140, -340, 1.3, 30, C.rug2, SOFT), box(-478, 0, -128, -352, 1.6, 18, C.rug, SOFT),
    ...[box(-425, 38, -115, -365, 41.5, 5, C.oak, { spec: 0.4 }), box(-421, 14, -111, -369, 16, 1, C.oak),
    ...[[-423, -113], [-371.5, -113], [-423, -1.5], [-371.5, -1.5]].map(([x, z]) => box(x, 1, z, x + 4.5, 39, z + 4.5, C.wood)),
    rbox(-398, 41.9, -88, 10.5, 0.4, 14, 0.3, C.blue, { spec: 0.6 }), rbox(-400, 42.6, -87, 10.5, 0.4, 14, 0.05, C.coral, { spec: 0.6 }),
    rbox(-382, 42.5, -45, 2.4, 1, 9, -0.35, C.dark), cyl(-410, 41.5, -52, 4, 8, C.paper, { spec: 0.5, e: 0.1 }), cap([-410, 49, -52], [-410, 50.8, -52], 0.15, C.dark),
    cyl(-394, 41.5, -17, 11, 1.2, C.white, { spec: 0.5 }), rbox(-394, 43.4, -17, 5.5, 0.7, 5.5, 0.4, C.bread, SOFT), rbox(-394, 44.35, -17, 5.9, 0.25, 5.9, 0.5, C.cheese), rbox(-394, 45.3, -17, 5.5, 0.7, 5.5, 0.4, C.bread, SOFT),
    rbox(-396, 17.5, -60, 12, 1.5, 17, -0.2, C.green), rbox(-395, 20.3, -61, 11, 1.3, 15, 0.1, C.red)].map(s => moved(s, TX, 0)),
  ];
  // the television on its long low cabinet, and a wall clock above it
  const tv = [
    box(X0, 6, -120, -603, 46, 50, C.oak, { spec: 0.4 }), box(X0, 0, -115, -608, 6, 45, C.dark), box(X0, 46, -122, -601, 48.5, 52, C.wood, { spec: 0.4 }),
    ...[-78, 8].map(z => box(-603, 27, z - 5, -601.4, 28.2, z + 5, C.brass, STEEL)),
    box(-634, 48.5, -65, -612, 50, -5, C.dark, { spec: 0.6 }), box(-627, 50, -40, -624, 60, -30, C.dark, { spec: 0.6 }), box(-628, 57, -95, -623, 125, 25, C.dark, { spec: 0.6 }),
    box(-630, 48.5, 28, -612, 54, 46, C.dark, { spec: 0.6 }), // the box of tricks beside it
    YS.lathe({ c: [X0 - 0.5, 178, -35], up: [1, 0, 0], sides: 28, o: { spec: 0.5 }, prof: [[0, 0, C.wood], [17, 0, C.wood], [17, 4, C.wood], [15, 4, C.wood], [14.6, 2.8, C.paper], [0, 2.8, C.paper]] }),
  ];
  // the bookcase, between the piano and the bedroom's door: five shelves of books with gaps to creep into
  const BZ = Z0 + 28, bookcase = [
    box(-622, 0, Z0, -619, 195, BZ, C.oak), box(-503, 0, Z0, -500, 195, BZ, C.oak), box(-619, 0, Z0, -503, 195, Z0 + 1.5, C.wood),
    ...[4, 44, 84, 124, 160, 195].map(y => box(-619, y - 3, Z0 + 1.5, -503, y, BZ, C.oak)),
  ];
  const SPINES = [C.red, C.blue, C.green, C.mustard, C.cream, C.sofa, C.coral, C.dark, C.wood], wild = n => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  [4, 44, 84, 124].forEach((y, row) => {
    let x = -617 + 8 * wild(row + 90);
    for (let i = 0; x < -512; i++) {
      const n = row * 40 + i, wide = 3 + 4 * wild(n), tall = 20 + 12 * wild(n + 300);
      if (wild(n + 700) < 0.16) { x += 9; continue; } // a gap
      bookcase.push(box(x, y, Z0 + 2, x + wide, y + tall, BZ - 3 - 5 * wild(n + 500), SPINES[Math.floor(wild(n + 900) * SPINES.length)], { spec: 0.3 })); x += wide + 0.3;
    }
  });
  bookcase.push(cyl(-545, 160, Z0 + 15, 6, 14, C.coral, { spec: 0.6 }), box(-530, 160, Z0 + 6, -512, 172, Z0 + 20, C.brass, STEEL)); // a vase, a tin
  bookcase.forEach((s, i) => { bookcase[i] = moved(s, 144, 1.5); }); // (against the skirting board, not in it: their fronts were level, and flickered)
  bookcase.push(ball([-446, 168, Z0 + 16.5], 8, C.blue, { spec: 0.7 })); // a globe
  // the piano in the far corner, its lid up: 52 white keys (one long step, its gaps drawn), 36 black ones to walk along
  const PX = -632, KEY = 122.2 / 52, KX = PX + 13.9, piano = [
    box(PX, 0, Z0 + 1.5, PX + 150, 118, -182, C.ebony, { spec: 0.9 }), box(PX - 1.5, 118, Z0 + 1.5, PX + 151.5, 121, -179, C.ebony, { spec: 0.9 }),
    box(PX, 60, -182, PX + 150, 68, -152, C.ebony, { spec: 0.9 }), ...[PX, PX + 137.5].map(x => box(x, 68, -182, x + 12.5, 76, -152, C.ebony, { spec: 0.9 })),
    box(PX + 13.5, 68, -182, PX + 136.5, 70.2, -153.5, C.white, { spec: 0.7 }), ...[PX + 3, PX + 142].map(x => box(x, 0, -160, x + 5, 60, -155, C.ebony, { spec: 0.9 })),
    ...Array.from({ length: 52 }, (_, i) => i).filter(i => i < 51 && [0, 2, 3, 5, 6].includes(i % 7)).map(i => box(KX + (i + 1) * KEY - 0.6, 70.2, -182, KX + (i + 1) * KEY + 0.6, 71.5, -167, C.dark, { spec: 0.7 })),
    box(PX + 45, 82, -182, PX + 105, 84, -176, C.ebony, { spec: 0.9 }), box(PX + 52, 84, -181, PX + 98, 112, -180, C.paper), // the music, on its rest
    box(PX + 47, 44, -162, PX + 103, 50, -130, C.coral, SOFT), ...[[50, -159], [97, -159], [50, -136], [97, -136]].map(([x, z]) => box(PX + x, 0, z, PX + x + 3, 44, z + 3, C.wood)),
  ];
  // a plant on a tall stand by the window, two of its vines hanging down as ladders; a lamp to read by; a paper lantern
  // on a cord from the ceiling; a ball of wool that has rolled away; pictures
  const P = [-600, 78, 95], at = pts => pts.map(p => [P[0] + p[0], P[1] + p[1], P[2] + p[2]]);
  const PLANT = YS.pothos({ c: P, face: -0.6, vines: [
    { from: 3, leaf: 3.6, pts: at([[2, 9.5, 1], [6, 11.6, 2], [10, 8, 3], [13.4, 1, 3.4], [14, -8, 3], [13.7, -18, 3.6], [14, -28, 3], [13.6, -38, 3.5], [14, -47, 3.2]]) },
    { from: 3, leaf: 3.4, pts: at([[0, 9.5, -2], [-1, 11.4, -6], [-1.6, 7.6, -10.4], [-2, 0, -13.6], [-1.6, -10, -14], [-2.2, -21, -13.6], [-1.8, -33, -14]]) },
  ] });
  const LANTERN = [-440, 188, 30], WOOL = [-345, 6.6, 78];
  const things = [
    cyl(P[0], 75, P[2], 12.5, 3, C.oak), cyl(P[0], 3, P[2], 2.2, 72.5, C.oak), cyl(P[0], 0, P[2], 11, 3, C.oak), ...PLANT.solids,
    cyl(-254, 0, 52, 11, 2.5, C.dark, STEEL), cyl(-254, 2, 52, 1, 142, C.brass, STEEL),
    YS.lathe({ c: [-254, 134, 52], sides: 24, o: { spec: 0.05, e: 0.3 }, prof: [[0, 0, C.paper], [17, 0, C.paper], [11, 24, C.paper], [0, 24, C.paper]] }),
    ball(LANTERN, 20, C.paper, { spec: 0.05, e: 0.8 }, 14, [[1, 0.87, 0.62], [0.93, 0.75, 0.48]]), cap([LANTERN[0], 207, LANTERN[2]], [LANTERN[0], H + 1, LANTERN[2]], 0.4, C.dark),
    ball(WOOL, 6.6, C.coral, SOFT, 12, [C.coral, [0.78, 0.3, 0.25]]),
    ...[[-345, 0.4, 72], [-352, 0.4, 62], [-349, 0.4, 52], [-358, 1.4, 38]].map((p, i, l) => i && cap(l[i - 1], p, 0.4, C.coral, SOFT)).filter(Boolean),
    // pictures: over the piano, and between the sofa and the ceiling
    box(PX + 30, 140, Z0, PX + 120, 200, Z0 + 2.5, C.brass, { spec: 0.6 }), box(X1 - 2.5, 125, -110, X1, 185, -30, C.wood, { spec: 0.4 }),
  ];

  const at0 = (z0, y0, x0, z1, y1, x1, col, o) => box(x0, y0, z0, x1, y1, z1, col, o); // (a thing on a wall along z)
  const decor = [
    ...PLANT.decor,
    ...Array.from({ length: 24 }, (_, i) => box(X0, 0, Z0 + 15 * (i + 1) - 0.2, X1, 0.05, Z0 + 15 * (i + 1) + 0.2, C.seam, { noCast: true })), // floorboards (their gaps drawn only: left in the shadows, they smudged the floor beside them)
    ...Array.from({ length: 51 }, (_, i) => box(KX + (i + 1) * KEY - 0.08, 70.2, -182, KX + (i + 1) * KEY + 0.08, 70.2 + 0.06, -153.5, C.dark)),
    at0(-93, 59.5, -623, 23, 123, -623 + D, [0.05, 0.09, 0.14], { spec: 1, e: 0.1 }), // the television, off
    box(-603, 8, -35.3, -603 + D, 44, -34.7, C.dark), // the cabinet's doors
    box(-642.2, 177.6, -35, -641.9, 189, -34.2, C.dark), box(-642.2, 177.4, -35, -641.9, 178.2, -27, C.dark), // the clock's hands
    box(PX + 58, 88, -180, PX + 74, 108, -180 + D, C.cream), box(PX + 77, 88, -180, PX + 93, 108, -180 + D, C.cream),
    ...[92, 96, 100, 104].flatMap(y => [60, 79].map(x => box(PX + x, y, -180 + D, PX + x + 12, y + 0.5, -180 + 2 * D, C.dark))),
    // the picture over the piano: hills, and a sun. The other: a moth, very large
    box(PX + 33, 143, Z0 + 2.5, PX + 117, 197, Z0 + 2.5 + D, [0.55, 0.75, 0.85]), box(PX + 33, 143, Z0 + 2.5 + D, PX + 117, 160, Z0 + 2.5 + 2 * D, C.green), box(PX + 45, 160, Z0 + 2.5 + D, PX + 80, 170, Z0 + 2.5 + 2 * D, C.green), box(PX + 94, 178, Z0 + 2.5 + D, PX + 106, 190, Z0 + 2.5 + 2 * D, C.mustard),
    at0(-107, 128, X1 - 2.5 - D, -33, 182, X1 - 2.5, C.paper), at0(-71, 142, X1 - 2.5 - 2 * D, -69, 168, X1 - 2.5 - D, C.wood), at0(-96, 152, X1 - 2.5 - 2 * D, -71, 170, X1 - 2.5 - D, C.mustard), at0(-69, 152, X1 - 2.5 - 2 * D, -44, 170, X1 - 2.5 - D, C.mustard),
  ];

  // flies: to this window's sill, the sandwich, and the lantern
  const lures = [
    { land: { min: [-526, 70, Z1 - 13], max: [-374, 73, Z1 - 3] }, air: { min: [-515, 80, Z1 - 45], max: [-385, 150, Z1 - 18] } },
    { food: true, land: { min: [-405 + TX, 42, -28], max: [-383 + TX, 47, -6] }, air: { min: [-430 + TX, 58, -60], max: [-360 + TX, 85, 20] } },
    { weight: 0.5, land: { min: [-458, 172, 12], max: [-422, 200, 48] }, air: { min: [-470, 130, 0], max: [-410, 160, 60] } },
  ];
  const mid = (D0 + D1) / 2;
  YS.PLACES.house = {
    ...K, id: 'house', name: 'house', left: undefined, run: undefined,
    solids: [...kitchen, ...doorway, ...shell, ...windowSide, ...sofa, ...table, ...tv, ...bookcase, ...piano, ...things, ...BED.solids, ...BATH.solids],
    decor: [...SINK.decor, ...decor, ...BED.decor, ...BATH.decor], lures: [...K.lures, ...SINK.lures, ...lures, ...BED.lures, ...BATH.lures], hollows: [...K.hollows, ...BED.hollows], mirrors: [BED.mirror, BATH.mirror], exits: [...SINK.exits, ...BED.exits, ...BATH.exits],
    starts: [BED.start, { id: 'living', name: 'The living room', about: 'on the coffee table, by the sandwich', spot: 'the coffee table', at: [-376 + TX, 41.9, -66] }, { id: 'kitchen', name: 'The kitchen', about: 'on the counter', spot: K.spot, at: K.start }, BATH.start],
    windows: [...K.windows, WIN], daylight: [...K.daylight, [-450, 71.5, Z1 - 8]], sunMap: 3072,
    // the paper lantern shines (it glows, e, so it throws no shadow and its light comes out from its middle), as wide as
    // its shadow map takes in: the whole floor, and the walls to a little over a metre up
    lantern: { p: LANTERN, c: [1.7, 1.25, 0.8], reach: 230, cone: [1.08, 1.22], simple: [0.6, 0.88], half: 1.25, far: 500 }, roomLamps: [{ ...BED.lamp, room: 2 }, { ...BATH.lamp, room: 3 }],
    air: {
      flies: 24, bowls: BED.bowls, rooms: [{ ...K.air, name: 'kitchen', cell: { min: [HALF, -W, -170], max: [225, H + W, Z1 + W] } }, { name: 'living room', cell: { min: [X0 - W, -W, BH], max: [HALF, H + W, Z1 + W] }, min: [X0 + 10, 8, Z0 + 5], max: [X1 - 10, 230, Z1 - 5], mid: [-450, 120, 60], top: 200 }, BED.room, BATH.room],
      doors: [{ rooms: [0, 1], at: [[-190, 110, mid], [-245, 110, mid]], hole: { axis: 0, at: [X1, -210], across: DOOR.z, y: [0, DOOR.top] } }, { rooms: [1, 2], ...BED.door }, { rooms: [2, 3], ...BATH.door }], // each room's side of the doorway, and the hole itself
    },
  };
})(globalThis.YS = globalThis.YS || {});

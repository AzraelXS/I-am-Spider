// climb · bedroom: the bedroom of the house (house.js), through a doorway in the living room's back wall. A spider
// keeper's: on the mirror-backed dresser, under a full-spectrum LED lamp, stand four acrylic jumping spider
// enclosures (tank.js), and a spider that wakes up in here does so in the toadstool hut in one of them.
//   YS.bedroom({ H, W, wallZ, door }) -> { solids, decor, lures, mirror, lamp, door, lures, bowls, hollows, exits, start, room }
//     H, W: how high its ceiling is, how thick the walls; wallZ: [its side of the shared wall, the living room's];
//     door: {x: [from, to], top}; back: {x, top, half}: another through its back wall, whose other side (from z = half on) is the next room's (bathroom.js: it has that doorway's frame)
// Same frame as the rest of the house, in centimetres. No sun gets in: its curtains are drawn
(function (YS) {
  const C = {
    wall: [0.17, 0.29, 0.34], ceil: [0.52, 0.54, 0.56], white: [0.9, 0.89, 0.85], floor: [0.4, 0.25, 0.15], seam: [0.25, 0.15, 0.08], oak: [0.6, 0.38, 0.19], oak2: [0.5, 0.3, 0.14], dark: [0.09, 0.09, 0.1],
    sheet: [0.88, 0.86, 0.9], quilt: [0.42, 0.34, 0.6], quilt2: [0.62, 0.54, 0.78], pillow: [0.93, 0.92, 0.94], rug: [0.34, 0.26, 0.44], rug2: [0.78, 0.7, 0.84], curtain: [0.46, 0.36, 0.56], brass: [0.85, 0.65, 0.3], steel: [0.68, 0.71, 0.75],
    lilac: [0.6, 0.46, 0.86], red: [0.86, 0.12, 0.09], black: [0.09, 0.09, 0.11], pink: [0.95, 0.62, 0.7], blue: [0.3, 0.46, 0.75], green: [0.35, 0.6, 0.25], paper: [0.95, 0.93, 0.86], wood: [0.42, 0.26, 0.14], milk: [0.9, 0.93, 0.92], glow: [1, 0.8, 0.5],
  };
  const box = (x0, y0, z0, x1, y1, z1, col, o) => ({ type: 'box', min: [x0, y0, z0], max: [x1, y1, z1], col, o });
  const cyl = (x, y, z, r, h, col, o) => ({ type: 'cyl', c: [x, y, z], r, h, col, o });
  const cap = (a, b, r, col, o) => ({ type: 'cap', a, b, r, col, o });
  const rbox = (x, y, z, hx, hy, hz, a, col, o) => ({ type: 'rbox', c: [x, y, z], h: [hx, hy, hz], a, col, o });
  const STEEL = { spec: 0.8 }, SOFT = { spec: 0.02 }, WOOD = { spec: 0.35 }, D = 0.25, OFF = { noCast: true };

  YS.bedroom = ({ H, W, wallZ: [Z1, FAR], door, back }) => {
    const X0 = -600, X1 = -225, Z0 = -570, HALF = (Z1 + FAR) / 2, [D0, D1] = door.x, [E0, E1] = back.x, J = 1, TRIM = 6;
    const WALL = { e: 0.34, chk: 6 };
    const shell = [
      box(X0, -W, Z0, X1, 0, Z1, C.floor, { spec: 0.35 }), box(X0, H, Z0, X1, H + W, Z1, C.ceil, { e: 0.36, chk: 5 }),
      box(X0 - W, -W, back.half, X0, H + W, HALF, C.wall, WALL), box(X1, -W, back.half, X1 + W, H + W, Z1, C.wall, WALL),
      box(X0, -W, back.half, E0 - J, H + W, Z0, C.wall, WALL), box(E1 + J, -W, back.half, X1, H + W, Z0, C.wall, WALL), box(E0 - J, back.top + J, back.half, E1 + J, H + W, Z0, C.wall, WALL),
      // its side of the shared wall, round the doorway
      box(X0, -W, Z1, D0 - J, H + W, HALF, C.wall, WALL), box(D1 + J, -W, Z1, X1, H + W, HALF, C.wall, WALL), box(D0 - J, door.top + J, Z1, D1 + J, H + W, HALF, C.wall, WALL), box(D0 - J, -W, Z1, D1 + J, 0, FAR, C.oak2, WOOD),
      box(D0 - J, 0, Z1, D0, door.top, FAR, C.oak, WOOD), box(D1, 0, Z1, D1 + J, door.top, FAR, C.oak, WOOD), box(D0 - J, door.top, Z1, D1 + J, door.top + J, FAR, C.oak, WOOD),
      ...[[Z1 - 1.5, Z1], [FAR, FAR + 1.5]].flatMap(([a, b]) => [box(D0 - TRIM, 0, a, D0, door.top + TRIM, b, C.oak, WOOD), box(D1, 0, a, D1 + TRIM, door.top + TRIM, b, C.oak, WOOD), box(D0, door.top, a, D1, door.top + TRIM, b, C.oak, WOOD)]),
      // oak skirting
      box(X0, 0, Z0, X0 + 1.5, 10, Z1, C.oak, WOOD), box(X1 - 1.5, 0, Z0, X1, 10, Z1, C.oak, WOOD), box(X0, 0, Z0, E0 - TRIM, 10, Z0 + 1.5, C.oak, WOOD), box(E1 + TRIM, 0, Z0, X1, 10, Z0 + 1.5, C.oak, WOOD), box(X0, 0, Z1 - 1.5, D0 - TRIM, 10, Z1, C.oak, WOOD), box(D1 + TRIM, 0, Z1 - 1.5, X1, 10, Z1, C.oak, WOOD),
    ];
    // the bed, its head to the wall: a quilt with a turned-down edge, pillows, a folded blanket, and room to creep under
    const bed = [
      box(X0 + 1.5, 0, -474, X0 + 6, 108, -316, C.oak, WOOD), box(X0 + 6, 22, -470, -398, 30, -320, C.oak2, WOOD), ...[[-404, -470], [-404, -326]].map(([x, z]) => box(x, 0, z, x + 6, 22, z + 6, C.oak, WOOD)),
      box(X0 + 7, 30, -468, -400, 50, -322, C.sheet, SOFT), box(X0 + 62, 30, -472, -397, 54, -318, C.quilt, SOFT), box(X0 + 50, 49, -471, X0 + 66, 55.5, -319, C.quilt2, SOFT),
      ...[-432, -358].flatMap(z => [rbox(X0 + 26, 56, z, 15, 6.5, 30, 0.04, C.pillow, SOFT)]), rbox(X0 + 38, 62, -396, 5, 11, 14, 0.25, C.lilac, SOFT),
      box(-440, 54, -471.5, -408, 57.5, -318.5, C.rug2, SOFT),
    ];
    // by the bed: a little table with a lamp, a book and a clock
    const NX = X0 + 21, NZ = -500, stand = [
      box(X0 + 2, 50, NZ - 20, X0 + 42, 53, NZ + 20, C.oak, WOOD), box(X0 + 4, 32, NZ - 18, X0 + 40, 50, NZ + 18, C.oak2, WOOD), ...[[5, -17], [36, -17], [5, 14], [36, 14]].map(([x, z]) => box(X0 + x, 0, NZ + z, X0 + x + 3, 32, NZ + z + 3, C.oak, WOOD)),
      { type: 'sph', c: [X0 + 41, 41, NZ], r: 1.3, col: C.brass, o: STEEL },
      cyl(NX - 6, 53, NZ - 6, 7, 1.6, C.brass, STEEL), cyl(NX - 6, 54, NZ - 6, 1, 20, C.brass, STEEL),
      YS.lathe({ c: [NX - 6, 70, NZ - 6], sides: 24, o: { spec: 0.05, e: 0.62 }, prof: [[0, 0, C.glow], [11, 0, C.glow], [7.5, 16, C.glow], [0, 16, C.glow]] }),
      rbox(NX + 9, 54.2, NZ + 8, 7, 1.2, 10, 0.3, C.blue), rbox(NX + 8.6, 56, NZ + 8, 6, 0.6, 9, 0.05, C.pink), box(NX - 14, 53, NZ + 6, NX - 5, 59, NZ + 14, C.dark, { spec: 0.6 }),
    ];
    // the wardrobe, and a box on top of it
    const wardrobe = [
      box(-560, 6, -286, -450, 196, Z1 - 1.5, C.oak, WOOD), box(-556, 0, -282, -454, 6, Z1 - 1.5, C.oak2), box(-563, 196, -289, -447, 200, Z1 - 1.5, C.oak2, WOOD),
      ...[-508, -502].map(x => cap([x, 92, -288.4], [x, 110, -288.4], 0.8, C.brass, STEEL)), ...[-508, -502].flatMap(x => [92, 110].map(y => cap([x, y, -286], [x, y, -288.4], 0.6, C.brass, STEEL))),
      rbox(-530, 209, -258, 22, 9, 15, 0.12, C.paper, SOFT), rbox(-475, 206, -258, 14, 6, 17, -0.2, C.lilac, SOFT),
    ];
    // the window, its curtains drawn: daylight round their edges. Folds to climb, a brass rail along the top
    const CX = X1 - 7, folds = Array.from({ length: 27 }, (_, i) => -484 + i * 5), blind = [
      box(X1 - 1, 74, -478, X1, 194, -356, [0.75, 0.85, 0.95], { e: 0.85 }), box(X1 - 11, 68, -486, X1, 72, -348, C.white, { spec: 0.4 }),
      ...folds.map((z, i) => cap([CX + (i % 2) * 2, 12, z], [CX + (i % 2) * 2, 206, z], 2.9, i % 2 ? C.curtain : [0.42, 0.32, 0.52], { spec: 0.02, e: 0.12 })),
      cap([CX + 1, 210, -500], [CX + 1, 210, -334], 1.2, C.brass, STEEL), ...[-494, -340].map(z => cap([CX + 1, 210, z], [X1 + 1, 210, z], 0.8, C.brass, STEEL)),
    ];
    const rug = [box(-380, 0, -480, -262, 1, -300, C.rug, SOFT), box(-374, 0, -474, -268, 1.3, -306, C.rug2, SOFT), box(-364, 0, -464, -278, 1.6, -316, C.rug, SOFT)];
    const slippers = [[-352, -500, 0.2], [-338, -497, -0.1]].flatMap(([x, z, a]) => [rbox(x, 1.2, z, 4.6, 1.2, 12, a, C.lilac, SOFT), rbox(x + 6 * Math.sin(a), 4.4, z + 6 * Math.cos(a), 4.8, 2.4, 6, a, C.rug2, SOFT)]);

    // ---- the dresser: six drawers with round knobs, one left open, and a big mirror on its back ----
    const A0 = -395, A1 = -245, B0 = Z0 + 1.5, B1 = -522, TOP = 85, drawers = [[A0 + 4, -322], [-318, A1 - 4]].flatMap(([a, b], s) => [[12, 33], [35, 56], [58, 79]].map(([y, Y], i) => ({ a, b, y, Y, out: s === 1 && i === 2 ? 14 : 1.4 })));
    const dresser = [
      box(A0, 8, B0, A1, 81.5, B1, C.oak2, WOOD), box(A0 - 2, 81.5, B0, A1 + 2, TOP, B1 + 3, C.oak, { spec: 0.5 }), ...[[A0, B0], [A1 - 7, B0], [A0, B1 - 7], [A1 - 7, B1 - 7]].map(([x, z]) => box(x, 0, z, x + 7, 8, z + 7, C.oak2, WOOD)),
      ...drawers.flatMap(({ a, b, y, Y, out }) => [box(a, y, B1 + out - 1.4, b, Y, B1 + out, C.oak, { spec: 0.45 }),
        ...[a + 16, b - 16].map(x => cap([x, (y + Y) / 2, B1 + out], [x, (y + Y) / 2, B1 + out + 1.6], 0.7, C.brass, STEEL)), ...[a + 16, b - 16].map(x => ({ type: 'sph', c: [x, (y + Y) / 2, B1 + out + 2.4], r: 1.5, col: C.brass, o: STEEL }))]),
      // (the open one: its floor and sides, and what's in it)
      ...[drawers[5]].flatMap(({ a, b, y, out }) => [box(a + 1, y, B1, b - 1, y + 1, B1 + out - 1.4, C.oak), box(a + 1, y, B1, a + 2.2, y + 16, B1 + out - 1.4, C.oak), box(b - 2.2, y, B1, b - 1, y + 16, B1 + out - 1.4, C.oak),
        rbox(a + 16, y + 5, B1 + 6, 11, 4.5, 5, 0.03, C.quilt2, SOFT), rbox(a + 38, y + 4.4, B1 + 6, 8, 4, 5, -0.04, C.pink, SOFT), rbox(b - 13, y + 5.4, B1 + 6, 8, 5, 4.8, 0.05, C.blue, SOFT)]),
    ];
    const sock = (({ a, b, Y, out }) => ({ inside: p => p[0] > a && p[0] < b && p[1] > 56 && p[1] < Y + 0.5 && p[2] > B1 && p[2] < B1 + out, out: [(a + b) / 2, Y + 3, B1 + out + 4] }))(drawers[5]); // (the way out of the open drawer)
    const M0 = -390, M1 = -250, MY = [TOP + 1, 186], G = Z0 + 4.5, FR = 5, mirrorAt = { c: [(M0 + M1) / 2, (MY[0] + MY[1]) / 2, G + 0.02], n: [0, 0, 1], x: [(M1 - M0) / 2 - FR, 0, 0], y: [0, (MY[1] - MY[0]) / 2 - FR, 0] };
    const mirror = [
      box(M0, MY[0], Z0, M1, MY[1], G, [0.5, 0.56, 0.6], { spec: 1 }),
      box(M0, MY[0], G, M0 + FR, MY[1], G + 1.6, C.oak, WOOD), box(M1 - FR, MY[0], G, M1, MY[1], G + 1.6, C.oak, WOOD), box(M0 + FR, MY[0], G, M1 - FR, MY[0] + FR, G + 1.6, C.oak, WOOD), box(M0 + FR, MY[1] - FR, G, M1 - FR, MY[1], G + 1.6, C.oak, WOOD),
      box(M0 - 3, MY[1], Z0, M1 + 3, MY[1] + 4, G + 4, C.oak2, WOOD),
    ];

    // ---- the enclosures ----
    // the start: tall, red toadstools, a crooked branch, purple silk flowers, and the hut on the soil
    const A = YS.tank({ c: [-306, TOP, -545], w: 14, d: 13.5, h: 23, drop: true }), hut = YS.toadstoolHut(A.at(-0.9, 2.45, -1.5), C.red), cupA = YS.clearCup(A.at(4.9, 10.2, 1.2));
    const PURPLE = [[0.6, 0.42, 0.86], [0.8, 0.7, 0.96], [0.98, 0.9, 0.6]], ORCHID = [[0.93, 0.88, 0.97], [0.66, 0.36, 0.76], [0.95, 0.75, 0.35]], ROSE = [[0.72, 0.2, 0.34], [0.9, 0.42, 0.52], [0.95, 0.8, 0.4]];
    const red = [
      ...hut.solids, ...YS.toadstool(A.at(4.6, -0.2, -4), 1.7, 3.2, C.red),
      YS.twig([A.at(4.9, -0.4, -1.6), A.at(4.1, 5, -3), A.at(1.6, 9.4, -4.2), A.at(-1.6, 12.6, -3.4), A.at(-4.4, 16.6, -2.4)], 0.75, 0.4), YS.twig([A.at(1.6, 9.4, -4.2), A.at(3, 12.6, -4.6), A.at(4.6, 17, -4.4)], 0.45, 0.25),
      ...YS.bloom(A.at(3.5, 7.4, -2.6), [0.2, 0.5, 1], 1.7, PURPLE), ...YS.bloom(A.at(-0.6, 13.3, -2.6), [-0.3, 0.6, 1], 1.8, PURPLE), ...YS.bloom(A.at(-5.2, 6.6, -4.6), [0.5, 0.4, 1], 1.6, PURPLE),
      ...YS.sprig([A.at(-5.6, 0, -5.4), A.at(-5.4, 5, -5.6), A.at(-4.9, 10, -5.4), A.at(-5.3, 14, -5)], 1.7, 9), ...cupA.solids,
    ];
    const silk = [[A.at(-6.7, 18.4, -3), A.at(-3.9, 16.4, -2.6)], [A.at(-4.4, 20.1, -5.4), A.at(-3.9, 16.4, -2.6)], [A.at(-2, 20.1, -1), A.at(-3.9, 16.4, -2.6)], [A.at(-6.7, 15.6, -1), A.at(-3.9, 16.4, -2.6)], [A.at(-6.7, 17, -5), A.at(-4.4, 20.1, -5.4)]].map(([a, b]) => cap(a, b, 0.035, [0.95, 0.96, 1], { e: 0.3, noCast: true })); // someone's old hammock, up in the corner
    // the other tall one: black toadstools, driftwood, a rose
    const B = YS.tank({ c: [-345, TOP, -545], w: 14, d: 13.5, h: 23, drop: true }), cupB = YS.clearCup(B.at(4.9, 12, 1.4));
    const black = [
      ...YS.toadstool(B.at(-3.6, -0.2, -2.6), 2.6, 5.6, C.black), ...YS.toadstool(B.at(0.4, -0.2, -4.6), 1.5, 3, C.black),
      YS.twig([B.at(-5.2, 0.6, 3.6), B.at(-1.4, 1.5, 2), B.at(2.6, 1.9, 0.4), B.at(5.6, 3, -1.6)], 1.3, 0.85), YS.twig([B.at(2.6, 1.9, 0.4), B.at(2.2, 6.4, -2), B.at(-0.6, 11, -3.4), B.at(-3.6, 16.4, -4)], 0.7, 0.35),
      ...YS.bloom(B.at(-3.4, 17, -3.2), [0.3, 0.5, 1], 2.3, ROSE), ...YS.sprig([B.at(4.6, 2.6, -2.6), B.at(5, 7, -4), B.at(3.8, 11, -4.6)], 2.6, 5), ...cupB.solids,
    ];
    // the tiny one with a gable: a purple ball to sleep in up under its roof, a ledge, a branch
    const T = YS.tank({ c: [-325.5, TOP, -540], slide: 6.6, w: 10.5, d: 10, h: 13, roof: 4, soil: 1.8, lip: 2.8, top: 2 }), ball = YS.roundHide(T.at(-2.7, 10.6, -2.2), 2.1, [0.25, 0.1, 1], C.lilac), cupT = YS.clearCup(T.at(3.2, 4.6, 0.6), 1.7, 1.6);
    const tiny = [
      ...ball.solids, YS.twig([T.at(-3.4, -0.3, 1.8), T.at(-1.8, 3, 0), T.at(0.4, 6.4, -2.2), T.at(2.8, 11.4, -2.8)], 0.7, 0.35), box(...T.at(-5, 5.2, -3.6), ...T.at(-2.2, 5.6, -0.4), C.lilac, { spec: 0.4 }), box(...T.at(1, 4.1, -1.4), ...T.at(5, 4.5, 2.4), C.lilac, { spec: 0.4 }),
      ...YS.sprig([T.at(1.4, 0, -3.8), T.at(1.8, 4, -4), T.at(3.6, 8, -3.8)], 1.3, 7), ...YS.sprig([T.at(-3.6, 0, -3.6), T.at(-3.2, 2.4, -3.2)], 1.2, 5), ...cupT.solids,
    ];
    // the wide one, its lid sloping: a bridge of little logs hung across it, orchids behind
    const L = YS.tank({ c: [-278, TOP, -543], w: 21, d: 14, h: 19, front: 15.5, top: 2.4, soil: 2.6 }), bridge = YS.logBridge(L.at(-10.2, 8.4, 1.4), L.at(10.2, 9.4, 0.4), 5.6), cupL = YS.clearCup(L.at(7, -0.1, 3.6), 1.9, 1.5);
    const wide = [
      ...bridge.solids, ...[[-5.2, 7.6, -4], [0.2, 10.4, -4.6], [4.8, 7.8, -4.2]].flatMap(([x, y, z], i) => [YS.twig([L.at(x * 0.6, -0.2, z), L.at(x * 0.85, y * 0.6, z - 0.4), L.at(x, y, z)], 0.24, 0.16, C.green), ...YS.bloom(L.at(x, y + 0.1, z + 0.2), [0.1 * (i - 1), 0.45, 1], 2.7, ORCHID)]),
      ...YS.sprig([L.at(-8.4, 0, -4.6), L.at(-8.6, 4, -4.8)], 2.2, 6), ...YS.sprig([L.at(8.4, 0, -4), L.at(8.6, 3.6, -4.4)], 2, 5), ...cupL.solids,
    ];
    const tanks = [A, B, T, L].flatMap(t => t.solids).concat(red, black, tiny, wide);
    // ...and the lamp over them, on two black posts: a flat panel, its underside all LEDs, white with some pink and blue
    const LED = { x: [-358, -262], y: 124, z: [-554, -534] }, LY = LED.y, led = [
      box(LED.x[0], LY, LED.z[0], LED.x[1], LY + 2.4, LED.z[1], C.dark, { spec: 0.6, noCast: true }),
      ...LED.x.flatMap((x, i) => { const s = i ? 1 : -1, a = x + s * 4.2; return [box(a - 1, TOP + 1, -545, a + 1, LY + 1.8, -543, C.dark, { spec: 0.6 }), box(a - 4, TOP, -550, a + 4, TOP + 1.2, -536, C.dark, { spec: 0.6 }), box(Math.min(x, a), LY + 0.4, -545, Math.max(x, a), LY + 1.6, -543, C.dark, { spec: 0.6 })]; }),
    ];
    const leds = Array.from({ length: 78 }, (_, i) => { const x = LED.x[0] + 4 + (i % 26) * 3.52, z = LED.z[0] + 4 + Math.floor(i / 26) * 6, c = i % 7 === 3 ? [1, 0.45, 0.62] : i % 11 === 5 ? [0.5, 0.6, 1] : [1, 0.98, 0.94]; return box(x - 0.8, LY - 0.12, z - 0.8, x + 0.8, LY, z + 0.8, c, { e: 1, noCast: true }); });
    // what else a keeper has to hand: a mister, tubs for small ones, a soft brush, tongs, a notebook, a fern in a pot
    const kit = [
      YS.lathe({ c: [-378, TOP, -541], sides: 24, o: { spec: 0.5 }, prof: [[0, 0, C.milk], [4, 0, C.milk], [4.4, 0.6, C.milk], [4.4, 10, C.milk], [3.6, 12.4, C.milk], [1.7, 13.6, C.dark], [1.7, 15.6, C.dark], [0, 15.6, C.dark]] }),
      box(-379.6, TOP + 15.4, -543, -376.4, TOP + 18, -534.6, C.dark, { spec: 0.5 }), cap([-378, TOP + 15.6, -537.4], [-378, TOP + 12.4, -536], 0.5, C.dark),
      cyl(-383, TOP, -556, 5, 0.6, C.paper), ...[0, 7.4].flatMap(y => [YS.clearCup([-366, TOP + y, -556], 4.6, 7.2)]).flatMap(q => q.solids),
      cap([-334, TOP + 0.45, -526], [-320, TOP + 0.45, -524], 0.4, C.red), cap([-320, TOP + 0.45, -524], [-317.4, TOP + 0.4, -523.6], 0.38, C.steel, STEEL), cap([-317.4, TOP + 0.35, -523.6], [-315, TOP + 0.3, -523.3], 0.3, C.wood, SOFT),
      ...[-0.7, 0.7].map(s => cap([-383, TOP + 0.35, -526 + s], [-364, TOP + 0.35, -527], 0.28, C.steel, STEEL)),
      rbox(-260, TOP + 0.9, -526.5, 8, 0.9, 5, 0.08, C.blue),
    ];
    const tubs = [0, 7.4].flatMap(y => YS.clearCup([-366, TOP + y, -556], 4.6, 7.2).decor);
    // fairy lights over the bed, and pictures: a very large jumping spider's portrait
    const FL = [[X0 + 3, 178, -500], [X0 + 3, 160, -455], [X0 + 3, 172, -410], [X0 + 3, 158, -365], [X0 + 3, 176, -318]];
    const string = FL.slice(1).map((p, i) => cap(FL[i], p, 0.35, C.dark)), PX = X0 + 2.5;
    const wallThings = [box(X0, 116, -432, PX, 152, -388, C.oak, WOOD), ...string];
    const face = [ // eight eyes and a fluffy face, on the wall over the bed
      box(PX, 118, -430, PX + D, 150, -390, [0.86, 0.8, 0.92]), box(PX + D, 120, -422, PX + 2 * D, 140, -398, [0.2, 0.17, 0.2]), box(PX + 2 * D, 120, -418, PX + 3 * D, 126, -402, [0.3, 0.75, 0.6]),
      ...[[-414.4, 131, 3.4], [-405.6, 131, 3.4], [-420, 134, 1.8], [-400, 134, 1.8], [-417, 139, 1.1], [-403, 139, 1.1]].flatMap(([z, y, r]) => [YS.lathe({ c: [PX + 2 * D, y, z], up: [1, 0, 0], sides: 18, o: { spec: 1 }, prof: [[0, 0, C.dark], [r, 0, C.dark], [r * 0.9, 0.5, C.dark], [0, 0.6, C.dark]] }), YS.lathe({ c: [PX + 2 * D + 0.6, y + r * 0.35, z + r * 0.3], up: [1, 0, 0], sides: 10, o: { e: 0.6, noCast: true }, prof: [[0, 0, C.white], [r * 0.25, 0, C.white], [0, 0.1, C.white]] })]),
    ];
    const decor = [
      ...[A, B, T, L].flatMap(t => t.decor), ...[cupA, cupB, cupT, cupL].flatMap(q => q.decor), ...tubs, ...bridge.decor, ...silk, ...leds, ...face,
      ...[A.at(7.1, 11, 1.2), B.at(7.1, 12.8, 1.4), T.at(5.35, 5.4, 0.6)].map(p => YS.magnet(p, [1, 0, 0])), // what holds the cups up
      ...FL.slice(1).flatMap((p, i) => [0.12, 0.37, 0.62, 0.87].map((t, j) => ({ type: 'sph', c: [p[0] + 0.3, FL[i][1] + (p[1] - FL[i][1]) * t - 1.3, FL[i][2] + (p[2] - FL[i][2]) * t], r: 0.9, col: [[1, 0.8, 0.45], [1, 0.62, 0.75], [0.7, 0.65, 1]][(i + j) % 3], o: { e: 1, noCast: true } }))),
      ...Array.from({ length: Math.floor((Z1 - Z0) / 15) }, (_, i) => box(X0, 0, Z0 + 15 * (i + 1) - 0.2, X1, 0.05, Z0 + 15 * (i + 1) + 0.2, C.seam, OFF)),
      box(-505.2, 8, -286 - D, -504.8, 194, -286, C.dark), box(NX - 13, 54.4, NZ + 14, NX - 6, 57.6, NZ + 14 + D, [0.3, 1, 0.6], { e: 0.8, noCast: true }),
    ];
    const room = { name: 'bedroom', min: [X0 + 10, 8, Z0 + 5], max: [X1 - 14, 230, Z1 - 5], mid: [-330, 140, -400], top: 200, cell: { min: [X0 - W, -W, back.half], max: [X1 + W, H + W, HALF] }, dim: true };
    const cx = (D0 + D1) / 2;
    return {
      solids: [...shell, ...bed, ...stand, ...wardrobe, ...blind, ...rug, ...slippers, ...dresser, ...mirror, ...led, ...kit, ...tanks, ...wallThings], decor, room, mirror: mirrorAt,
      // full spectrum: a touch pink. It shines straight down out of its middle, as wide as the dresser and the floor before it
      lamp: { p: [(LED.x[0] + LED.x[1]) / 2, LY - 0.6, (LED.z[0] + LED.z[1]) / 2], c: [1.42, 1.22, 1.5], reach: 62, cone: [1.0, 1.2], half: 1.22, far: 330 },
      door: { at: [[cx, 110, FAR + 20], [cx, 110, Z1 - 20]], hole: { axis: 2, at: [Z1, FAR], across: door.x, y: [0, door.top] } },
      lures: [
        { weight: 1.5, land: { min: [LED.x[0], LY + 1, LED.z[0]], max: [LED.x[1], LY + 4, LED.z[1]] }, air: { min: [-370, 112, -525], max: [-255, 150, -490] } },
        { land: { min: [-392, TOP - 1, -532], max: [-248, TOP + 3, -520] }, air: { min: [-380, 92, -516], max: [-255, 125, -480] } },
        { weight: 0.6, land: { min: [X1 - 11, 70, -486], max: [X1 - 9, 74, -348] }, air: { min: [-285, 80, -480], max: [-245, 150, -355] } },
      ],
      bowls: [cupA, cupB, cupT, cupL].map(q => ({ p: q.p, n: [0, 1, 0] })), hollows: [hut.inside, ball.inside], exits: [...[A, B, T, L].map(t => t.exit), sock],
      // in the hut; and for others, about its enclosure and on the dresser before it
      start: { id: 'bedroom', name: 'The bedroom', about: 'in a toadstool hut, in a spider enclosure on the dresser', spot: 'the toadstool hut', on: 'in',
        slots: [hut.start, A.at(-3.4, 0.3, 4.4), [-296, TOP + 0.3, -526], [-290, TOP + 0.3, -525], [-284, TOP + 0.3, -526], [-278, TOP + 0.3, -525]] },
    };
  };
})(globalThis.YS = globalThis.YS || {});

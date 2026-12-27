// climb · kitchen: a place (places.js), in centimetres, at the sizes of the real things. Every solid is both what you see and
// what you stick to; decor is only drawn (door seams, labels, the coffee in the mug).
//   tube {pts, rs}: a bent rod whose thickness changes along it (the banana, banana.js)
//   kettle: the kettle (kettle.js)
//   lathe {c, up, prof}: an outline spun about an axis (the bowl and the round fruit, fruit.js; the mug, mug.js; the cactus and its pot, cactus.js)
// Next to a 1.3 cm spider: a sugar cube is 1.6 cm, the mug 9.5 cm tall, the counter 91 cm, the ceiling 2.4 m.
(function (YS) {
  const X = 210, Z = 155, H = 240, W = 15; // a 4.2 x 3.1 m kitchen with a 2.4 m ceiling; walls 15 cm thick
  const C = {
    floor: [0.5, 0.42, 0.34], wall: [0.42, 0.52, 0.55], ceil: [0.6, 0.6, 0.57], cab: [0.28, 0.4, 0.44], top: [0.74, 0.71, 0.66], wood: [0.5, 0.31, 0.18],
    steel: [0.6, 0.64, 0.68], red: [0.78, 0.2, 0.16], yellow: [0.95, 0.75, 0.2], orange: [1, 0.5, 0.12], green: [0.4, 0.62, 0.25], dark: [0.15, 0.16, 0.18], cream: [0.9, 0.86, 0.76], blue: [0.25, 0.42, 0.7],
    white: [0.93, 0.93, 0.9], tile: [0.86, 0.88, 0.86], clay: [0.72, 0.38, 0.24], leaf: [0.26, 0.55, 0.28],
    coffee: [0.24, 0.14, 0.08], ring: [0.3, 0.3, 0.31], cookie: [0.78, 0.55, 0.3], sky: [0.62, 0.8, 0.95], paper: [0.97, 0.96, 0.92], brass: [0.85, 0.65, 0.3],
  };
  const box = (x0, y0, z0, x1, y1, z1, col, o) => ({ type: 'box', min: [x0, y0, z0], max: [x1, y1, z1], col, o });
  const cyl = (x, y, z, r, h, col, o) => ({ type: 'cyl', c: [x, y, z], r, h, col, o }); // upright; (x, y, z) = centre of its base
  const sph = (x, y, z, r, col, o) => ({ type: 'sph', c: [x, y, z], r, col, o });
  const cap = (a, b, r, col, o) => ({ type: 'cap', a, b, r, col, o });
  const chain = (pts, r, col, o) => pts.slice(1).map((b, i) => cap(pts[i], b, r, col, o)); // a bent rod: a handle
  // a chair, 45 cm wide and 40 deep: seat 46 cm up, and a back of two posts and a rail to climb through, its top 78 up.
  // (x, z) = the middle of its back's rail; dir: the way its seat faces along z (1 or -1). The legs and posts stand
  // 3 mm in from the seat's and the rail's edges, and end inside them: flush, their faces fought over the same planes
  // and flickered (as the trolley's legs did)
  const chair = (x, z, dir) => {
    const part = (x0, y0, z0, x1, y1, z1) => box(x + x0, y0, dir > 0 ? z + z0 : z - z1, x + x1, y1, dir > 0 ? z + z1 : z - z0, C.wood);
    const post = (px, pz, y0, y1) => part(px - 1.7, y0, pz - 1.7, px + 1.7, y1, pz + 1.7);
    return [part(-22.5, 42, -2, 22.5, 46, 38), part(-22.5, 66, -2, 22.5, 78, 2),
      ...[-20.5, 20.5].flatMap(px => [post(px, 0, 0, 43), post(px, 36, 0, 43), post(px, 0, 45, 67)])];
  };
  const STEEL = { spec: 0.8 }, SHINY = { spec: 0.9 };
  // the mug: 8.4 cm across, 9.5 cm tall, full of coffee (mug.js), and the cactus on the window sill (cactus.js)
  const MUG = YS.mug({ c: [30, 75, 45] }), CACTUS = YS.cactus([28, 107, Z - 7]);

  // the toaster (toaster.js), plugged in behind its left end
  const TOASTER = YS.toaster({ c: [-172, 91, -131], socket: [-194, 103, -Z + 1.8] });
  const FRUIT = YS.fruitBowl([-70, 91, -125]);
  // hollow, and its spout points out across the room at the table: boiled with a spider in it, that's where it lands
  const KETTLE = YS.kettle({ c: [-105, 91.3, -136], to: [-5, 0, 45] });

  // the ceiling fan, in proportion to a real one: 1.24 m across, the motor and the light each about a sixth of that, close
  // under the ceiling on a short rod. HUB: the middle of its blades. CANOPY: the bell where the rod meets the ceiling
  const HUB = [0, 212, 50], BODY = [0.24, 0.24, 0.26], BAND = C.brass;
  const CANOPY = YS.lathe({ c: [0, 232, 50], sides: 24, o: { spec: 0.6 }, prof: [[0, 0], [1.6, 0], [3.4, 0.6], [5.4, 2.2], [6.3, 4.4], [6.5, 6.6, BAND], [6.7, 7.1], [6.7, 8], [0, 8]].map(([r, y, col]) => [r, y, col || BODY]) });
  // the motor's housing, which turns with the blades (fan.js): from its underside out, up over its shoulder to the rod
  const MOTOR = [[0, -3.2], [10.4, -3.2], [11.4, -2.5], [11.7, -1.2], [11.7, 1.4], [11, 3], [9, 4.2], [8.4, 4.6, BAND], [8.4, 5.2], [7.4, 6.6], [4.6, 7.6], [2.2, 8], [1.8, 9.2], [0, 9.2]].map(([r, y, col]) => [r, y, col || BODY]);
  // the light under the fan: a glass bowl, open at the top, with a pull chain at either side (lamp.js)
  const LAMP = YS.lampBowl({ hub: HUB });

  // the houseplant on the high shelf (plant.js): two vines hang over the shelf's front, and a long one runs along to its
  // end and down to the shelf below
  const PLANT = YS.pothos({ c: [196.5, 122.5, 75], face: Math.PI, vines: [
    { from: 3, leaf: 3.6, pts: [[194, 132, 78], [190.8, 133.8, 80.5], [187, 130.5, 82.5], [184, 124.5, 83.5], [183.6, 118, 83.8], [183.2, 111, 83.2], [183.6, 104, 84], [183.4, 98, 83.6]] },
    { from: 3, leaf: 3.4, pts: [[194, 132, 72.5], [190.5, 133.6, 70.5], [186.8, 130, 69], [184, 124.5, 68], [183.6, 119, 67.8], [183.3, 113, 68.4], [183.6, 108, 68]] },
    { from: 3, leaf: 3.6, every: 4.8, pts: [[195, 132, 71], [194, 133.6, 67.6], [193, 130, 64], [192, 124.2, 60], [191, 123.6, 53], [191.5, 123.8, 46.6], [191.5, 121, 43.4], [191.4, 112, 42.9], [191.8, 102, 43.4], [191.3, 92, 42.8], [191.7, 82, 43.2], [191.4, 73, 42.6], [191.2, 68.2, 41.6]] },
  ] });

  // its left wall and the skirting board along it, by name: the house cuts a doorway through them (house.js)
  const LEFT = { wall: box(-X - W, -W, -Z - W, -X, H + W, Z + W, C.wall, { e: 0.28, chk: 6 }), skirt: box(-X, 0, -Z, -X + 1.5, 10, Z, C.cream) };

  // ...and what the house changes to fit in a sink and a dishwasher (washing.js)
  const D = 0.25; // (how proud what is only drawn stands: see decor)
  const RUN = {
    cab: box(-X, 10, -Z, 100, 87, -95, C.cab), top: box(-90, 87, -Z, 102, 91, -92, C.top), handle: box(65 - 7, 78.4, -95, 65 + 7, 79.6, -92.6, C.steel, STEEL),
    cereal: box(-35, 91, -150, -16, 121, -143, C.yellow), board: box(5, 91, -140, 40, 93, -115, C.wood),
    seam: box(30 - 0.3, 12, -95, 30 + 0.3, 85, -95 + D, C.dark), drawers: box(-90, 71.7, -95, 100, 72.3, -95 + D, C.dark),
    picture: [box(-32, 96, -143, -19, 116, -143 + D, C.orange), box(-29, 99, -143, -22, 106, -143 + 2 * D, C.white)],
  };

  const solids = [
    // the room: tiled floor, painted ceiling, walls, and a skirting board to walk along
    box(-X, -W, -Z, X, 0, Z, C.floor, { chk: 3 }),
    box(-X, H, -Z, X, H + W, Z, C.ceil, { e: 0.35, chk: 5 }),
    LEFT.wall, box(X, -W, -Z - W, X + W, H + W, Z + W, C.wall, { e: 0.28, chk: 6 }),
    box(-X, -W, -Z - W, X, H + W, -Z, C.wall, { e: 0.28, chk: 6 }), box(-X, -W, Z, X, H + W, Z + W, C.wall, { e: 0.28, chk: 6 }),
    LEFT.skirt, box(X - 1.5, 0, -Z, X, 10, Z, C.cream), box(-X, 0, Z - 1.5, X, 10, Z, C.cream),

    // the counter along the back wall: kickboard, cupboards, a stone worktop 91 cm up (either side of the cooker), drawer handles
    box(-X, 0, -Z, 100, 10, -100, C.dark), RUN.cab, box(-X, 87, -Z, -150, 91, -92, C.top), RUN.top,
    box(-X, 91, -Z, 100, 145, -Z + 1, C.tile, { chk: 4, e: 0.2 }), // a centimetre of tiles behind it
    ...[-180, -60, 0].map(x => box(x - 7, 78.4, -95, x + 7, 79.6, -92.6, C.steel, STEEL)), RUN.handle,
    // upper cupboards (with two door handles) and an open shelf of jars
    box(-196, 145, -Z, -56, 215, -120, C.cab), box(-131, 148, -120, -129.8, 162, -117.6, C.steel, STEEL), box(-122.2, 148, -120, -121, 162, -117.6, C.steel, STEEL),
    box(-30, 150, -Z, 90, 153, -130, C.wood),
    cyl(-10, 153, -143, 5, 16, C.cream), cyl(-10, 169, -143, 5.3, 2, C.wood),             // flour jar and its lid
    cyl(15, 153, -143, 4, 12, C.blue, SHINY),                                              // tea tin
    cyl(35, 153, -143, 3.5, 8, C.orange, { spec: 0.5 }), cyl(35, 161, -143, 3.7, 1.5, C.brass, STEEL), // honey
    cyl(55, 153, -143, 2.2, 9, C.red), cyl(61, 153, -143, 2.2, 9, C.green), cyl(67, 153, -143, 2.2, 9, C.yellow), // spices
    // the fridge: 70 cm wide, 1.8 m tall, freezer on top, two handles, a magnet holding up a drawing
    box(120, 0, -Z, 190, 180, -90, C.steel, STEEL),
    box(124, 60, -90, 127, 115, -86, C.dark), box(124, 130, -90, 127, 170, -86, C.dark),
    box(155, 102, -89.5, 159, 106, -88.3, C.red),

    // the cooker, in the run of counter: a 60 cm oven with a black glass hob on top, level with the worktop, four
    // burner rings on it (cooker.js lights them), a panel along the back with the switch for them, a door with a
    // window and a handle, and a slim hood under the cupboard above. A red kettle (kettle.js) sits on the back right ring
    box(-150, 0, -Z, -90, 87, -93, C.steel, STEEL), box(-150, 87, -Z, -90, 91, -92, C.dark, { spec: 0.9 }),
    box(-150, 91, -Z, -90, 99, -149, C.steel, STEEL),
    ...[[-135, -107, 8], [-105, -107, 6], [-135, -136, 6], [-105, -136, 7]].map(([x, z, r], i) => cyl(x, 91, z, r, 0.3, C.ring, { burner: i + 1, spec: 0.3 })),
    ...chain([[-144, 76, -93], [-144, 76, -89.5], [-96, 76, -89.5], [-96, 76, -93]], 0.7, C.steel, STEEL), // the oven door's handle
    box(-150, 138, -Z, -90, 145, -128, C.steel, STEEL),                                    // the hood
    ...KETTLE.solids,

    // on the worktop (91 cm up), left to right
    ...TOASTER.solids,
    ...FRUIT.solids, YS.banana({ belly: [-70.5, 97.97, -114.3], tilt: 0.25, turn: -0.1 }),         // fruit bowl (fruit.js, banana.js)
    RUN.cereal,                                                                              // cereal box
    RUN.board,                                                                               // cutting board
    cyl(65, 91, -130, 12, 15, C.steel, SHINY), cyl(65, 106, -130, 12.5, 1, C.steel, SHINY), sph(65, 108, -130, 2, C.dark), // stock pot,
    box(51, 101, -132, 53, 103, -128, C.dark), box(77, 101, -132, 79, 103, -128, C.dark),   // lid and handles

    // the table: 1.8 m x 90 cm, 75 cm high
    box(-90, 71, 5, 90, 75, 95, C.wood), ...[[-86, 9], [80, 9], [-86, 85], [80, 85]].map(([x, z]) => box(x, 0, z, x + 6, 71, z + 6, C.wood)),
    // on it: a mug of coffee (hollow: fall in and it's a hot bath, back to the counter, match.js), sugar cubes, two
    // books, a plate with a cookie, a coin
    ...MUG.solids,
    box(40, 75, 52, 41.6, 76.6, 53.6, C.white), box(42.2, 75, 51.2, 43.8, 76.6, 52.8, C.white), box(40.8, 76.6, 52.3, 42.4, 78.2, 53.9, C.white),
    box(-55, 75, 30, -31, 78, 47, C.blue), box(-52, 78, 32, -34, 80.5, 46, C.red),
    cyl(0, 75, 65, 13, 1.2, C.white, { spec: 0.5 }), cyl(3, 76.2, 62, 3.5, 0.8, C.cookie),
    cyl(-12, 75, 40, 1.15, 0.25, C.brass, SHINY),
    // a trolley beside the counter, its top at worktop height, 18 cm out from the worktop's edge: a gap to hop (and
    // bridge) across. A red top and a lower shelf on steel legs, castors, and a push handle on the end
    box(15, 88, -74, 55, 91, -44, C.red), box(15, 28, -74, 55, 30, -44, C.red),
    // (the legs stand 3 mm in from the edges: flush with them, their faces and the shelf's fought over the same plane
    // where they pass through it, and flickered)
    ...[[15.3, -73.7], [53.2, -73.7], [15.3, -45.8], [53.2, -45.8]].map(([x, z]) => box(x, 4, z, x + 1.5, 88.5, z + 1.5, C.steel, STEEL)), // (and up into the top)
    ...[[16, -73], [54, -73], [16, -45], [54, -45]].map(([x, z]) => cyl(x, 0, z, 2.2, 4, C.dark)),
    ...chain([[55, 89, -70], [59, 93, -70], [59, 93, -48], [55, 89, -48]], 0.8, C.steel, STEEL),
    // a chair, pushed in under the window
    ...chair(2.5, 148, -1),
    // another, scooted back from the table toward the trolley: a stepping stone, trolley to the top of its back to the
    // table, a leap each (32 cm out and 13 down, then 13 cm). Where it stands and how tall it is (78 cm) are
    // measured, for a tap of leap (full power) with the view as it rests: within a centimetre of the
    // trolley's edge it lands on top of the back, from further behind (to 10 cm) on its side, a step below the top, and
    // from there 40% or more gets to the table. The gym's web bridge (env.js) passes a little under 2 cm over it
    ...chair(35, -10, 1),

    // a ceiling fan over the table with its lamp underneath. These are the parts that stay still: the canopy on the
    // ceiling, the downrod, and the lamp (lamp.js: its housing, a glass bowl and its bulb. fan.js lights
    // them, and turns the motor and blades, see fan below)
    CANOPY, cyl(0, HUB[1] + 9, 50, 1.1, 231.5 - HUB[1] - 8, BODY, { spec: 0.6 }), ...LAMP.solids,
    // the wall switch for it, beside the window: a double plate, light on the left, fan on the right (fan.js has the levers)
    box(58, 118, Z - 0.6, 69.5, 129.5, Z, C.white, { spec: 0.5 }),
    // a heating pipe up the left wall, on brackets
    cyl(-205.5, 0, 56, 1.5, H, C.steel, STEEL), ...[60, 140, 200].map(y => box(-X, y, 54.5, -205.5, y + 2, 57.5, C.steel, STEEL)),
    // shelves on the walls to leap between: a radio with an aerial, a pot plant, a row of books
    box(185, 65, -15, X, 67.5, 45, C.wood), box(190, 67.5, -5, 204, 80, 22, C.dark), cap([200, 80, 18], [196, 104, 10], 0.4, C.steel, STEEL),
    box(185, 120, 45, X, 122.5, 105, C.wood), ...PLANT.solids,
    // the window over the chair: sky-blue glass set a centimetre back in a frame with a cross of glazing bars (all of it
    // climbable; flies love it, see lures), and a deep sill with a cactus on it
    box(-60, 110, Z - 1, 40, 190, Z, C.sky, { e: 0.7, spec: 0.9 }),
    box(-63, 107, Z - 2, -60, 193, Z, C.white), box(40, 107, Z - 2, 43, 193, Z, C.white),
    box(-63, 190, Z - 2, 43, 193, Z, C.white), box(-63, 107, Z - 2, 43, 110, Z, C.white),
    box(-11.5, 110, Z - 1.5, -8.5, 190, Z, C.white), box(-60, 148.5, Z - 1.5, 40, 151.5, Z, C.white),
    box(-68, 103, Z - 12, 48, 107, Z, C.white, { spec: 0.4 }), box(-62, 97, Z - 3, 42, 103, Z, C.white), // sill, and the apron under it
    ...CACTUS.solids,
    box(-X, 105, -30, -185, 107.5, 30, C.wood),
    box(-207, 107.5, -20, -189, 130, -17, C.blue), box(-207, 107.5, -16.5, -190, 127, -13.5, C.red), box(-207, 107.5, -13, -188, 132, -9.5, C.green),
  ];

  // drawn, not solid: seams, labels. Each sits D (a quarter of a
  // centimetre) proud of what it is on, and a label on a label another D, so the depth buffer can tell them apart
  // from across the room
  const decor = [
    ...FRUIT.decor, ...MUG.decor, ...CACTUS.decor, ...PLANT.decor, ...TOASTER.decor,
    box(-30 - 0.3, 12, -95, -30 + 0.3, 85, -95 + D, C.dark), RUN.seam, box(-X, 71.7, -95, -150, 72.3, -95 + D, C.dark), RUN.drawers, // door and drawer seams
    box(-142, 16, -93, -98, 66, -93 + D, C.dark, { spec: 0.9 }), box(-150, 71.7, -93, -90, 72.3, -93 + D, C.dark), // the oven's window, and its door's top
    ...[-142, -134, -106, -98].map(x => box(x - 1.5, 80.5, -93, x + 1.5, 83.5, -93 + D, C.dark)), // the oven's dials (pretend ones)
    box(-127.5, 94, -149, -125.5, 97, -149 + D, C.orange, { e: 0.4 }), box(-127, 94.2, -149, -126, 95.6, -149 + 2 * D, C.yellow, { e: 0.6 }), // the switch's label: a flame
    box(-126.3, 147, -120, -125.7, 213, -120 + D, C.dark),
    box(120, 124.7, -90, 190, 125.3, -90 + D, C.dark), box(140, 72, -90, 161, 102, -90 + D, C.paper, { e: 0.2 }), // freezer seam, the drawing
    box(146, 80, -90, 151, 85, -90 + 2 * D, C.orange), box(152, 88, -90, 157, 94, -90 + 2 * D, C.leaf), // ...of a sun and a tree, more or less
    ...RUN.picture,  // cereal box front
    box(60.7, 127.2, Z - 0.6 - D, 61.7, 128.2, Z - 0.6, C.yellow, { e: 0.6 }),             // the switch's labels: a little sun
    box(65.3, 127.6, Z - 0.6 - D, 67.3, 127.8, Z - 0.6, C.blue), box(66.2, 126.7, Z - 0.6 - D, 66.4, 128.7, Z - 0.6, C.blue), // and a fan
  ];

  // flies are drawn to the window, as real ones are: they land on its sill (not the glass: a spider on the glass, in
  // its frame, hardly ever caught one there) and buzz about in front of it
  // ...and to the lamp, while it is on (lamp: fan.js says when), twice as much as to the window: they land on the
  // outside of its bowl, and circle under it
  const lures = [
    { land: { min: [-66, 106, Z - 12], max: [46, 109, Z - 3] }, air: { min: [-55, 112, Z - 40], max: [35, 160, Z - 15] } },
    { lamp: true, weight: 2, land: { min: [-13, 187, 37], max: [13, 203, 63] }, air: { min: [-28, 128, 22], max: [28, 170, 78] } },
    // ...and to food: the fruit in the bowl, the cookie on its plate, the sugar cubes and the mug's rim (never into the
    // coffee: match.js keeps them out of it)
    { food: true, land: { min: [-84, 95, -139], max: [-56, 107, -111] }, air: { min: [-90, 113, -135], max: [-50, 140, -100] } },
    { food: true, weight: 0.6, land: { min: [-11, 75.5, 51], max: [15, 78, 79] }, air: { min: [-20, 92, 30], max: [50, 115, 80] } },
    { food: true, weight: 0.6, land: { min: [25, 75, 40], max: [44, 86, 55] }, air: { min: [-20, 92, 30], max: [50, 115, 80] } },
    // ...and to the hob's rings, warm or not (all but the one under the kettle). Lit, a ring crisps a fly that comes
    // down on it, or buzzes in the hot air over it (cooker.js)
    ...[[-135, -107, 8], [-105, -107, 6], [-135, -136, 6]].map(([x, z, r]) => ({ hob: true, weight: 0.4,
      land: { min: [x - 0.8 * r, 90.5, z - 0.8 * r], max: [x + 0.8 * r, 92, z + 0.8 * r] }, air: { min: [-145, 104, -137], max: [-95, 125, -100] } })),
  ];

  // the fan: hub = the middle of the blades, which turn about the vertical through it. A real 1.3 m ceiling fan:
  // five blades out to 62 cm (their outline is in fan.js), pitched a little, on a motor 23 cm across. Its switch: a lever each, centred at (x, y), standing out from z
  const fan = {
    hub: HUB, motor: MOTOR, blades: 5, root: 13.5, reach: 62, thick: 0.8, pitch: 0.16,
    plate: { min: [58, 118, Z - 3], max: [69.5, 129.5, Z] }, levers: { light: [61.2, 123.75], fan: [66.3, 123.75] }, face: Z - 0.6,
    low: 76, // how far down its draught blows: just over the table
  };

  // the cooker's switch, on the face of the hob's back panel (z = face): the lever's middle (x, y), and the little light
  // beside it that is red while the rings are on. hob: the height of the hob's glass (the rings sit on it)
  const cooker = { lever: [-120, 95], lamp: [-114, 95], face: -149, hob: 91 };

  // the light: the sun shines in through the window (the only way in: walls and ceiling stop it) and lands on the
  // table, and the lamp shines down from its glass bowl over the table (fan.js switches it). windows: the glass's opening
  const sun = YS.math.norm([0.25, -0.75, -1]), windows = [{ min: [-60, 110, Z - 1], max: [40, 190, Z] }], bulb = LAMP.bulb;
  YS.PLACES.kitchen = {
    id: 'kitchen', name: 'kitchen', solids, decor, lures, start: [-5, 91.3, -100], spot: 'the counter',
    air: { min: [-200, 8, -150], max: [200, 230, 150], mid: [0, 120, 0], top: 200 }, // off the walls; no landing up by the ceiling (but at a lure)
    sun, haze: { fog: [0.16, 0.2, 0.24], fogK: 0.00085 }, windows, daylight: [[-10, 107.5, Z - 7.5]], // (daylight: the middle of the sill, where flies land)
    hollows: [KETTLE, LAMP, TOASTER].map(h => h.inside), spiky: CACTUS.spiky, fan, lamp: LAMP, bulb, cooker, kettle: KETTLE, mug: MUG, left: LEFT, run: RUN,
  };
})(globalThis.YS = globalThis.YS || {});

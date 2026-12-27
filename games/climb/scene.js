// climb · scene: drawing a place (places.js) and the spiders in it, shared by the Fly hunt (game.js) and the brains page's
// clips (games/brains). Only drawing: nothing here moves anything.
//   const S = YS.ClimbScene(g, match)    g: YS.Gfx, match: match.js's (its place is what's drawn). The fan and the cooker
//                                        may be null everywhere below: a place without them
//   S.shape(solid) -> draw items         S.scenery: the still place, item by item      S.room(cam): draws it (glued, nearest first)
//   S.silk(a, b, r, glow, web)  S.lineOf(climber, web)  S.disc(p, n, r, colour, alpha, e)
//   S.sun(focus, movers, opt)   the shadows: call before g.begin each frame (focus: where the sharp ones go);
//                              (opt.cam: leaves out the shadows this camera can't see)
//                              false: the player picked simple shadows (picture.js), so draw S.shadows too
//   S.shadows(climber)          simple shadows under a spider, see-through, for when S.sun says false (no shadow maps)
//   S.lit(parts, climber)       S.drawSpider(parts, alpha)   S.spiderOf(climber, {look, squint, eat})
//   S.glass(fan)                the lamp's glass bowl, see-through: draw it last
//   S.clear()                   what is clear (acrylic, tank.js), see-through: after the spiders
//   S.glaze(cam)                before S.room, only when S.mirror will follow: nothing behind a mirror is lit for nothing
//   S.mirror(cam, draw)         the place's mirrors, if it has any: after all that is solid. draw(): the rest of what is in it
//   S.strands(), S.fan(fan)     the match's web strands and the fan's moving parts
//   S.cooker(cooker, t), S.hobGlow(cooker)   the hob's rings (glowing while on), its switch, and crisped flies' smoke
//   S.steam(match.t)            a poof of steam off the coffee now and then (see-through: draw in g.blended)
//   S.splash(match.splashes)    coffee drops flying up out of the mug where a spider fell in
(function (YS) {
  YS.ClimbScene = function (g, { place: KIT, sdf }) {
    const { add, sub, mul, dot, cross, len, norm, lerp, clamp, seg, ball, boxM, model } = YS.math, P = YS.palette;
    const T = YS.CLIMB, L = T.L;
    const S = {};
    const cups = {}, cupMesh = s => { const k = (s.r - s.t) / s.r, f = s.f / s.h, key = k.toFixed(3) + ' ' + f.toFixed(3); return cups[key] || (cups[key] = g.mesh(YS.meshData.cupTris(k, f))); };
    const made = new Map(), facetItems = s => { // (made in the kitchen's own centimetres, a mesh for each colour)
      if (!made.has(s.facets)) made.set(s.facets, s.facets().map(f => [g.mesh(f.tris), model([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]), f.col, { spec: 0.4, ...s.o }]));
      const items = made.get(s.facets); // s.move: shifted this frame (the kettle's lid, rattling)
      if (s.frame) return items.map(([m, , c, o]) => [m, model(s.frame.x, s.frame.y, s.frame.z, s.frame.o), c, { ...o, ...s.o }]); // made in its own frame (a pull chain, lamp.js)
      return s.move ? items.map(([m, , c, o]) => [m, model([1, 0, 0], [0, 1, 0], [0, 0, 1], s.move), c, o]) : items;
    };
    S.shape = s => s.facets ? facetItems(s) : s.type === 'cup' ? [[cupMesh(s), model([s.r, 0, 0], [0, s.h, 0], [0, 0, s.r], add(s.c, [0, s.h / 2, 0])), s.col, { spec: 0.4, ...s.o }]]
      : s.type === 'box' ? [[g.M.box, boxM(s), s.col, { spec: 0.2, ...s.o }]]
      : s.type === 'rbox' ? [[g.M.box, model(mul([Math.cos(s.a), 0, -Math.sin(s.a)], 2 * s.h[0]), [0, 2 * s.h[1], 0], mul([Math.sin(s.a), 0, Math.cos(s.a)], 2 * s.h[2]), s.c), s.col, { spec: 0.2, ...s.o }]]
      : s.type === 'cyl' ? [[g.M.ring, model([s.r, 0, 0], [0, s.h, 0], [0, 0, s.r], add(s.c, [0, s.h / 2, 0])), s.col, { spec: 0.4, ...s.o }]]
        : s.type === 'cap' ? [[g.M.ring, seg(s.a, s.b, s.r), s.col, { spec: 0.4, ...s.o }], ...[s.a, s.b].map(p => [g.M.ico1, ball(p, s.r), s.col, { spec: 0.4, ...s.o }])]
          : [[g.M.ico1, ball(s.c, s.r), s.col, { spec: 0.4, ...s.o }]];
    // the kitchen as drawn once at the start: everything but the lamp's bulb and glass and the hob's rings (they light up), the kettle's lid (it rattles) and what
    // fan.js and cooker.js add (they move)
    // (and what is clear: tank.js)
    const moves = s => s.o && (s.o.lamp || s.o.burner || s.o.lid || s.o.clear), rooms = KIT.air.rooms || [];
    g.rooms = YS.roomsOf(KIT.air);
    S.scenery = [...KIT.solids, ...KIT.decor].filter(s => !moves(s)).flatMap(S.shape);
    // what of the kitchen casts shadows: everything still, the walls and ceiling too, but with a hole where the window's
    // glass is, so the sun only comes in through it (and its glazing bars throw a cross on the patch of sunlight)
    const cutBy = W => s => {
      const a = s.min, b = s.max;
      if (b[2] < W.min[2] || a[2] > W.max[2] || b[0] < W.min[0] || a[0] > W.max[0] || b[1] < W.min[1] || a[1] > W.max[1]) return [s];
      const part = (x0, y0, x1, y1) => ({ ...s, min: [x0, y0, a[2]], max: [x1, y1, b[2]] });
      return [part(a[0], a[1], W.min[0], b[1]), part(W.max[0], a[1], b[0], b[1]), part(W.min[0], a[1], W.max[0], W.min[1]), part(W.min[0], W.max[1], W.max[0], b[1])];
    };
    const holed = s => (KIT.windows || []).reduce((list, W) => list.flatMap(cutBy(W)), [s]);
    const still = [...KIT.solids.filter(s => !moves(s)).flatMap(s => s.o && s.o.e >= 0.25 && s.type === 'box' ? holed(s) : [s]), ...KIT.decor.filter(s => !moves(s))].flatMap(S.shape);
    // both glued into a few lumps for the shadow maps and the nooks (gfx.js g.merge): hundreds fewer draws a frame
    // (for the nooks, what is solid is there even if it casts no shadow: left out, the LED lamp's housing, which mustn't
    // shade its own light, was see-through to them, and what stood under it showed on its top)
    const there = KIT.solids.filter(s => !moves(s)).flatMap(S.shape).map(([m, at, c, o]) => [m, at, c, { ...o, noCast: false }]);
    const LUMP = 120, stillLumps = g.merge(still, LUMP), sceneryLumps = g.merge([...there, ...KIT.decor.filter(s => !moves(s)).flatMap(S.shape)], LUMP);
    const roomLumps = g.batch(S.scenery, 150);
    S.room = cam => g.drawAll(g.nearFirst(roomLumps, cam.eye));
    // what is clear, over all that is solid (see-through)
    const clearLumps = g.batch(KIT.decor.filter(s => s.o && s.o.clear).flatMap(S.shape), 150);
    S.clear = () => { for (const it of clearLumps) (it[3].alpha < 0.2 ? g.sheer : g.blended)(() => g.draw(...it)); }; // (the panes in cheap light; their bright rims show what shades them)
    // the bedroom's and the bathroom's mirrors: draw(): what else than the room is in it (the spiders, the flies, their silk). With simple shadows
    // (a slow device), a plain bright pane
    S.glaze = cam => { if (YS.picture.shadows !== 'simple') for (const M of KIT.mirrors || []) g.glaze(M, cam); };
    S.mirror = (cam, draw) => {
      if (YS.picture.shadows === 'simple') return;
      for (const M of KIT.mirrors || []) if (g.mirror(M, cam, eye => { S.room({ eye }); draw(); S.clear(); })) g.blended(() => g.draw(g.M.pane, model(M.x, M.y, M.n, add(M.c, mul(M.n, 0.02))), [0.75, 0.85, 0.95], { alpha: 0.05, e: 0.5 })); // (its glass)
    };
    S.fanItems = fan => fan ? fan.shapes().flatMap(S.shape) : [];
    S.fan = fan => g.drawAll(S.fanItems(fan));
    // the lamp's glass bowl, over everything else: only the sides that face the camera, so it is one even pane, and a
    // spider inside it shows through as a shadow
    S.glass = fan => {
      if (!fan) return;
      const gl = g.gl; gl.enable(gl.CULL_FACE); gl.colorMask(true, true, true, false); // (the picture itself stays solid: no page showing through)
      g.blended(() => { for (const s of fan.glass()) for (const [m, at, c, o] of facetItems(s)) g.draw(m, at, c, { ...o, ...s.o }); });
      gl.colorMask(true, true, true, true); gl.disable(gl.CULL_FACE);
    };
    // the hob, and each fly it has burnt to a crisp: black all over, tumbling down and shrinking away (its smoke is
    // in hobGlow, which is drawn see-through)
    const CRISP = { body: [0.07, 0.06, 0.05], bodyO: { spec: 0.3 }, wing: [0.2, 0.2, 0.2], eye: [0.12, 0.1, 0.1], eyeGlow: 0 };
    S.cooker = (ck, t) => g.drawAll(S.cookerItems(ck, t));
    S.cookerItems = (ck, t) => {
      if (!ck) return [];
      const out = ck.shapes(t).flatMap(S.shape);
      for (const f of ck.puffs) {
        const k = f.t / 0.9; if (k >= 1) continue;
        const a = f.t * 9 + f.seed, c = Math.cos(a), sn = Math.sin(a), up = norm(add(mul(f.up, c), mul(f.fwd, sn))), z = norm(sub(f.fwd, mul(up, dot(f.fwd, up))));
        const o = sub(f.p, [0, 12 * f.t * f.t, 0]);
        out.push(...YS.flyParts(g, { o, x: cross(up, z), y: up, z }, YS.FLIES.SCALE * (1 - k), { ...CRISP, flap: 0.05 }));
      }
      return out;
    };
    // a spider in the coffee: a crown of brown drops jumps up out of the mug and falls back in
    const COFFEE = [0.3, 0.17, 0.09];
    S.splash = list => {
      for (const f of list || []) for (let i = 0; i < 9; i++) {
        const a = f.seed + i * 0.7, out = 1.2 + (i % 3) * 0.9, up = 26 + (i % 4) * 7, tt = f.t;
        const y = up * tt - 160 * tt * tt; if (y < -0.5) continue;
        g.draw(g.M.ico1, ball(add(f.p, [Math.cos(a) * out * tt * 3, y, Math.sin(a) * out * tt * 3]), 0.35 + 0.12 * (i % 3)), COFFEE, { spec: 0.9 });
      }
    };
    // see-through: a soft glow over each lit ring, and grey smoke balls puffing up where a fly was crisped
    S.hobGlow = ck => {
      if (!ck) return;
      if (KIT.kettle) S.kettleSteam(ck);
      for (const r of ck.glows()) S.disc(r.p, [0, 1, 0], r.r, [1, 0.45, 0.12], 0.22);
      for (const f of ck.puffs) {
        const k = f.t / YS.COOKER.PUFF; if (k >= 1) continue;
        for (let i = 0; i < 6; i++) {
          const a = f.seed + i * 1.05, spread = (i ? 1 : 0) * (0.8 + 3.5 * Math.sqrt(k));
          const p = add(f.p, [Math.cos(a) * spread, 1 + 12 * k + (i % 2) * 1.2, Math.sin(a) * spread]);
          g.draw(g.M.ico1, ball(p, 1 + 3 * Math.sqrt(k)), i ? [0.72, 0.72, 0.75] : [0.4, 0.4, 0.42], { alpha: 0.7 * (1 - k) * (1 - k) });
        }
      }
    };

    // see-through: steam out of the kettle's spout while it's hot, puffing out along it and curling up; and the great
    // cloud that comes out with a spider (cooker.js boil, blasts)
    S.kettleSteam = ck => {
      const K = KIT.kettle, N = 12, LIFE = 1.5, W = [0.93, 0.95, 0.97];
      if (ck.boil > 0.02) for (let i = 0; i < N; i++) {
        const k = (ck.t / LIFE + i / N) % 1, a = i * 2.4, out = 9 * Math.sqrt(k), sway = 1.1 * k * Math.sin(ck.t * 2.1 + i);
        const p = add(add(K.nozzle, mul(K.dir, out)), [Math.cos(a) * k * 1.3 + sway, 11 * k * k, Math.sin(a) * k * 1.3]);
        g.draw(g.M.ico1, ball(p, 0.7 + 2.6 * k), W, { alpha: 0.42 * ck.boil * Math.min(1, k * 8) * (1 - k), e: 0.35 });
      }
      for (const b of ck.blasts) for (let i = 0; i < 26; i++) {
        const k = clamp((b.t - (i % 5) * 0.03) / (YS.COOKER.CLOUD * (0.7 + 0.3 * ((i * 7) % 10) / 10)), 0, 1); if (k <= 0 || k >= 1) continue;
        const a = b.seed + i * 2.4, wide = 0.12 + 0.3 * ((i * 3) % 7) / 7, far = (14 + 34 * ((i * 5) % 9) / 9) * (1 - Math.pow(1 - k, 3));
        const x = norm(cross([0, 1, 0], K.dir)), y = cross(K.dir, x), d = add(K.dir, add(mul(x, Math.cos(a) * wide), mul(y, Math.sin(a) * wide)));
        g.draw(g.M.ico1, ball(add(add(K.nozzle, mul(d, far)), [0, 7 * k * k, 0]), 1.2 + 5 * Math.sqrt(k)), W, { alpha: 0.6 * (1 - k) * (1 - k), e: 0.4 });
      }
    };
    // see-through: now and then the coffee lets out a poof of steam (the kiddo's idea). One every STEAM.every s or so
    // (each at its own moment), white balls leaving the coffee one after another, swelling, swaying and thinning out
    // as they rise. Only for show: it goes by the match's clock alone, so nothing in the hunt can feel it
    const STEAM = { every: 9, vary: 3.5, balls: 8, gap: 0.22, life: 3, rise: 13 };
    S.steam = t => {
      if (!KIT.mug) return;
      const n = Math.floor(t / STEAM.every), wild = k => { const v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
      const t0 = t - n * STEAM.every - wild(0) * STEAM.vary, M = KIT.mug;
      for (let i = 0; i < STEAM.balls; i++) {
        const k = (t0 - i * STEAM.gap) / STEAM.life; if (k <= 0 || k >= 1) continue;
        const a = wild(1) * 6.28 + i * 2.4, out = 0.5 + 1.1 * wild(i + 2), sway = 1.4 * k * Math.sin(t * 1.6 + i * 0.5);
        const p = [M.c[0] + Math.cos(a) * out + sway, M.coffee + 0.3 + STEAM.rise * k, M.c[2] + Math.sin(a) * out + sway * 0.5];
        g.draw(g.M.ico1, ball(p, 0.7 + 1.7 * Math.sqrt(k)), [0.92, 0.94, 0.96], { alpha: 0.32 * Math.min(1, k * 6) * (1 - k), e: 0.35 });
      }
    };

    S.disc = (p, n, r, c, alpha, e = 1) => {
      const x = norm(cross(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n)), z = cross(x, n);
      g.draw(g.M.ring, model(mul(x, r), mul(n, 0.01 * L), mul(z, r), add(p, mul(n, 0.03 * L))), c, { alpha, e });
    };
    // the light (gfx.js shadow maps). The sun (g.light, from KIT.sun: make the Gfx with it) through the window: a wide
    // map over the whole room, and a fine one 30 cm across round the focus (the spider the camera follows) for crisp
    // legs that shade the spider's own body. Where it doesn't reach, a little of it still does: light from the sky.
    // The lamp, while it's on: a warm spotlight down from the bulb, with shadows of its own.
    // movers: the draw items that move this frame (spiders, flies, the fan, the cooker's bits). fan: fan.js's (the
    // lamp's switch). opt.fine/opt.wide/opt.lamp: map sizes (texels)
    const dark = rooms.map(r => r.dim), sunny = p => !dark[YS.roomOf(KIT.air, p)];
    const boxes = KIT.solids.filter(s => s.type === 'box' && sunny(lerp(s.min, s.max, 0.5))); // the room's box, walls and all (the window's wall must cast)
    const ROOM = g.lightBox([0, 1, 2].map(k => Math.min(...boxes.map(s => s.min[k]))), [0, 1, 2].map(k => Math.max(...boxes.map(s => s.max[k]))), 2);
    const LAMP = { p: KIT.bulb, c: [1.2, 0.9, 0.58], reach: 138, cone: [0.95, 1.12], map: null };
    // a second lamp, always lit, where a place has one (the living room's paper lantern). Without shadow maps nothing stops its
    // light at the wall, so there it keeps to a narrower cone (simple)
    const LANTERN = KIT.lantern && { ...KIT.lantern, map: null };
    const steady = map => { if (LANTERN) { LANTERN.map = map; LANTERN.cone = map ? KIT.lantern.cone : KIT.lantern.simple; } g.lamp2 = LANTERN || null; };
    // and one each for some rooms (dim: no sun gets in there): drawn there in the kitchen lamp's stead (g.roomLight)
    const OWN = (KIT.roomLamps || []).map(l => ({ ...l, map: null })), light = OWN.length && g.rooms && rooms.map((r, i) => ({ lamp: null, sun: !r.dim, own: OWN.find(l => l.room === i) }));
    const byRoom = () => { g.roomLight = light || null; if (light) for (const r of light) r.lamp = r.own || g.lamp; };
    // where each light falls: a lamp's in its own room and those a doorway away (gfx.js: walled); a room's own nowhere else
    const falls = p => { const home = YS.roomOf(KIT.air, p); return { home, lights: rooms.map((_, i) => i).filter(i => i === home || (KIT.air.doors || []).some(d => d.rooms.includes(i) && d.rooms.includes(home))) }; };
    const FALLS = { lamp: KIT.bulb && falls(KIT.bulb), lantern: LANTERN && falls(LANTERN.p), own: OWN.map(l => ({ home: l.room, lights: [l.room] })) }, SUNNY = rooms.map((_, i) => i).filter(i => !dark[i]);
    let turn = 0;
    g.fill = 0.55;
    // spiders sit on what they stand on: their bodies (each capsule's two ends, as balls) shut out the sky's light
    // near them. climbers: every spider in the room
    S.occlude = climbers => { g.occluders = YS.picture.shadows === 'simple' ? [] : climbers.flatMap(c => c.shapes().flatMap(s => [[...s.a, s.r], [...s.b, s.r]])); };
    // ...and every nook of the room shades itself too (gfx.js g.ssao): what the camera sees, as distances, each frame
    g.ssao.k = 0.75; g.ssao.r = [0, 5, 5]; // a nook 5 cm deep, near or far
    S.view = (cam, movers) => g.viewDepth(sceneryLumps.concat(movers), cam);
    S.sun = (focus, movers, fan, opt = {}) => {
      const sun = g.sun;
      const lit = !!fan && fan.light;
      g.lamp = lit ? LAMP : null;
      byRoom();
      if (g.noMaps()) { LAMP.map = null; for (const l of OWN) l.map = null; steady(null); return false; }
      if (!sun.tried) { sun.tried = true; sun.wide = g.shadowMap(opt.wide || KIT.sunMap || 2048); sun.fine = g.shadowMap(opt.fine || 2048); sun.lamp = g.shadowMap(opt.lamp || 2048); }
      if (LANTERN && !sun.lamp2) sun.lamp2 = g.shadowMap(opt.lamp || 2048);
      if (!sun.own) sun.own = OWN.map(() => g.shadowMap(opt.lamp ? opt.lamp / 2 : 1024));
      LAMP.map = sun.lamp; steady(sun.lamp2); OWN.forEach((l, i) => { l.map = sun.own[i]; });
      // (the still things' shadows are kept from frame to frame: gfx.js, keeping a map)
      // opt.cam: only what the camera can see matters, there or in a mirror. A map whose light falls in none of the rooms in sight
      // waits, as it was, until one is (each touch of a map is dear on a phone, however little is drawn in it), and what moves out of sight
      // is left out of the others, unless it is in the lamp's own room, where its shadow could come out through a doorway
      const see = opt.cam && g.rooms ? g.roomsSeen(opt.cam, KIT.mirrors) : null;
      // and those far from the spider take turns, one a frame: a fly's shadow a room away may be a frame or two late
      const at = see && YS.roomOf(KIT.air, focus), late = []; turn++;
      const wanted = (map, lights, far) => { if (!see || !map.VP) return true; if (!lights.some(i => see[i])) return false; if (!far) return true; late.push(map); return false; };
      const FAR = 260, away = (l, home) => home !== at && len(sub(l.p, focus)) > FAR;
      const casting = home => !see || see.every(Boolean) ? movers : movers.filter(([mesh, m]) => {
        const c = mesh.c, at = k => m[k] * c[0] + m[4 + k] * c[1] + m[8 + k] * c[2] + m[12 + k], x = at(0), z = at(2), near = 25; let known = false; // (near: what is by a doorway is in both rooms)
        for (let i = 0; i < see.length; i++) { const C = g.rooms.cells[i]; if (x > C.min[0] - near && x < C.max[0] + near && z > C.min[2] - near && z < C.max[2] + near) { if (see[i] || i === home) return true; known = true; } }
        return !known;
      });
      const spot = (map, l, { home, lights }) => { const go = () => map.renderSpot(casting(home), l, stillLumps); if (wanted(map, lights, away(l, home))) go(); else map.go = go; };
      const day = () => sun.wide.render(movers, ROOM, stillLumps, true);
      if (sun.wide) { if (wanted(sun.wide, SUNNY, dark[at])) day(); else sun.wide.go = day; }
      // the fine one only where the sun gets to: in the shade the wide one says all there is to say
      if (sun.fine && !sunny(focus) || sun.fine && sun.wide && sun.wide.shades(focus, 22)) sun.fine.VP = null;
      else if (sun.fine) { const Ld = g.light, c = sub(focus, mul(Ld, dot(Ld, sub(focus, ROOM.c)))); sun.fine.render(movers, { c, r: 15, d: ROOM.d }, stillLumps); }
      if (lit && LAMP.map) spot(LAMP.map, { p: LAMP.p, half: 1.15, far: 300 }, FALLS.lamp);
      if (LANTERN && LANTERN.map) spot(LANTERN.map, LANTERN, FALLS.lantern);
      OWN.forEach((l, i) => { if (l.map) spot(l.map, l, FALLS.own[i]); });
      if (late.length) late[turn % late.length].go();
      return true;
    };
    // simple shadows (the engine's only know the floor; these sit on whatever the spider is on): a dark disc under its
    // body, fading as it leaves the surface and where that isn't flat, and a small one under each planted foot
    S.shadows = sp => {
      const dark = [0.02, 0.03, 0.05], s = sdf.onSurface(sp.p), h = len(sub(sp.p, s.p)), Z = T.SIZE;
      const x = norm(cross(Math.abs(s.n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], s.n)), z = cross(x, s.n), r = 0.8 * Z;
      const bump = Math.max(...[[r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => Math.abs(sdf.exact(add(s.p, add(mul(x, a), mul(z, b)))).d)));
      if (h < 5 * L) { const a = 0.34 * (1 - h / (5 * L)) * clamp(1 - bump / (0.3 * Z), 0, 1); if (a > 0.02) S.disc(s.p, s.n, 0.95 * Z, dark, a, 0); }
      if (sp.state === 'stick') for (const ft of sp.feet) if (ft.t >= 1) S.disc(sub(ft.p, mul(ft.n, 0.08 * Z)), ft.n, 0.2 * Z, dark, 0.3, 0);
    };
    // silk in the outfit's web colour (the wardrobe's web, the feeder's glow jelly); the factory web is glow-jelly cyan.
    // Rainbow and cotton candy are cut into short pieces so their colour bands drift along each thread.
    // web: the colour of whoever spun it (a strand's .web, another player's outfit); this player's by default
    S.silk = (a, b, r, glow, web = YS.look.current.web) => {
      const d = len(sub(b, a)), wc = YS.look.webColour(0, undefined, web), n = wc && wc.fancy ? Math.max(1, Math.min(24, Math.ceil(d / 4))) : 1;
      for (let i = 0; i < n; i++) {
        const c = n > 1 ? YS.look.webColour((i + 0.5) * 4 / 40, undefined, web) : wc;
        g.draw(g.M.hex, seg(lerp(a, b, i / n), lerp(a, b, (i + 1) / n), r), c ? c.c : P.eye, { e: c && c.e != null ? c.e : glow });
      }
    };
    S.strands = () => { for (const s of sdf.strands) S.silk(s.a, s.b, s.r, 0.5, s.web); };
    // the light comes from above: keep an upside-down spider readable
    S.lit = (parts, c) => {
      const under = clamp(-c.up[1], 0, 1) * 0.35;
      if (under > 0.02) for (const it of parts) it[3] = { ...it[3], e: Math.max((it[3] && it[3].e) || 0, under) };
      return parts;
    };
    // a spider's safety line, from the glue blob to its spinnerets
    S.lineOf = (c, web = YS.look.current.web) => {
      if (!c.line) return;
      const q = [...c.line.pts, ...c.lineEnd()];
      for (let i = 1; i < q.length; i++) S.silk(q[i - 1], q[i], 0.03 * L, 0.6, web);
      const a = YS.look.webColour(0, undefined, web); g.draw(g.M.ico0, ball(q[0], 0.14 * L), a ? a.c : P.eye, { e: 0.6 }); // the glue blob
    };
    // a spider's draw items, dressed (o.look: an outfit, else this player's), squinting while it aims or sneaks,
    // and working its fangs while it eats
    S.spiderOf = (c, o = {}) => S.lit(YS.spiderParts(g, c.rig, c.pose(), { look: o.look, squint: o.squint ? 0.4 : 0, fang: o.eat > 0 ? 0.5 + 0.5 * Math.sin(o.eat * 30) : 0 }), c);
    // see-through spider: a first pass writes only its depth, then its front surface is blended over the room,
    // so it fades as one shape instead of showing its legs and insides through itself
    S.drawSpider = (parts, a) => {
      if (a > 0.98) { g.drawAll(parts); return; }
      const gl = g.gl;
      gl.colorMask(false, false, false, false); g.drawAll(parts); gl.colorMask(true, true, true, true);
      gl.depthFunc(gl.LEQUAL);
      g.blended(() => g.drawAll(parts.map(it => [it[0], it[1], it[2], { ...it[3], alpha: a }]))); // (grouped just as in the first pass, so the depths are the same)
      gl.depthFunc(gl.LESS);
    };
    return S;
  };
})(globalThis.YS = globalThis.YS || {});

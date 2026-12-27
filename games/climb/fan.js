// climb · fan: the ceiling fan over the table, its lamp, and the wall switch for both (the fixture is in kitchen.js).
//   - the light: the bowl and bulb glow, and the lamp draws flies (a lure in kitchen.js, on while the light is)
//   - the fan: the motor and blades (an outline each, tipped to push the air down) are solids that turn. A spider standing on them is carried round (Climber.carry);
//     when the turning pulls on it harder than its feet can grip (further out, faster), it is flung off. The blades cut
//     web strands and safety lines they sweep through, carry round strands strung between them, tear off one tied to
//     them at one end (after a radian of winding up), bat flies away, and the air under them blows down on anything
//     falling or hanging there. A safety line glued to a blade isn't cut: it turns with the blade, and whoever hangs
//     on it is whirled round like a carnival ride (match.js)
//   - the switch: walk into a lever (left: light, right: fan), or land a leap on one, to flip it. Or from anywhere: the
//     spider's remote (pilot.js: L and F, the D-pad, the Remote button), so a spider alone can start the carnival ride
//   - or one of the two pull chains hanging from the lamp (lamp.js, F.cords)
// Playing together, the switches are everyone's: a flip is sent to all, and the host sends where the blades are.
(function (YS) {
  const { add, sub, mul, dot, cross, len, lerp, damp } = YS.math;
  const { inF, outF } = YS.climbMath, T = YS.CLIMB;
  const FAN = YS.FAN = {
    SPIN: 7.5,      // radians a second at full speed: about 70 turns a minute, a real fan's low setting
    UP: 0.45, DOWN: 0.3, // how quickly it gets going, and winds down (it coasts for a while)
    GRIP: 700,      // cm/s²: the most a spider's feet hold against being swung round. Past it, off it goes
    DRAFT: 110,     // cm/s²: the push down of the air under it at full speed (gravity here is 154)
    CUTS: 1,        // radians a second: turning at least this fast, the blades cut silk
  };

  YS.Fan = function (sdf, KIT) {
    const K = KIT.fan, hub = K.hub, ev = sdf.eval, Z = K.face;
    const F = { light: true, spin: false, w: 0, angle: 0 };
    let held = 0; // seconds a flip made here wins over what the host last said (until the host has heard of it)
    const axes = a => ({ x: [Math.cos(a), 0, -Math.sin(a)], z: [Math.sin(a), 0, Math.cos(a)] });
    F.frame = () => { const { x, z } = axes(F.angle); return { o: hub, x, y: [0, 1, 0], z }; };

    // the turning parts: the motor (round, so it only looks still) and each blade with its brass iron on top
    const motor = YS.lathe({ c: hub, sides: 28, prof: K.motor, o: { spec: 0.6 } });
    // the blades: boards that widen toward a slanting tip, tipped a little so they push the air down, each held from
    // underneath by an iron. Both are 'plate's (sdf.js), drawn and walked on from the same outline
    const WOOD = [0.5, 0.31, 0.18], EDGE = [0.36, 0.21, 0.12], IRON = [0.24, 0.24, 0.26];
    const plate = (out, h, y, col, edge, o) => {
      const xs = out.map(q => q[0]), zs = out.map(q => q[1]), lo = [Math.min(...xs), Math.min(...zs)], hi = [Math.max(...xs), Math.max(...zs)];
      const facets = () => {
        const G = YS.facets(), at = (q, s) => [q[0], s * h, q[1]];
        for (let i = 0; i < out.length; i++) {
          const a = out[i], b = out[(i + 1) % out.length], m = [(lo[0] + hi[0]) / 2, 0];
          for (const s of [-1, 1]) G.quad(at(m, s), at(a, s), at(b, s), at(b, s), [0, s, 0], col);
          G.quad(at(a, -1), at(b, -1), at(b, 1), at(a, 1), [(a[0] + b[0]) / 2 - m[0], 0, (a[1] + b[1]) * 4], edge);
        }
        return G.list();
      };
      return i => ({ type: 'plate', out, h, y, i, facets, o, mid: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2], half: [(hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2] });
    };
    const blade = plate([[K.root, -4], [30, -5.9], [50, -7], [59.4, -7.1], [61.3, -6.6], [K.reach, -5.3], [60.2, 5.7], [59.2, 6.8], [57.4, 7.1], [48, 6.9], [30, 5.9], [K.root, 4]], K.thick / 2, 0, WOOD, EDGE, { spec: 0.35 });
    const iron = plate([[10.5, -2.3], [17, -2.3], [22.5, -3.4], [24.5, -2.6], [24.5, 2.6], [22.5, 3.4], [17, 2.3], [10.5, 2.3]], 0.3, -K.thick / 2 - 0.3, IRON, IRON, { spec: 0.6 });
    const blades = [], irons = [];
    for (let i = 0; i < K.blades; i++) {
      blades.push(blade(i)); irons.push(iron(i));
    }
    const turning = [motor, ...blades, ...irons], swept = [...blades, ...irons];
    function place() {
      for (const s of swept) {
        const a = F.angle + s.i * 2 * Math.PI / K.blades;
        const { x, z } = axes(a), c = Math.cos(K.pitch), n = Math.sin(K.pitch), y = add([0, c, 0], mul(z, n));
        s.F = s.frame = { o: add(hub, mul(y, s.y)), x, y, z: add(mul(z, c), [0, -n, 0]) };
        s.c = add(s.F.o, mul(x, s.mid[0]));
      }
    }
    place();
    // the levers: stand up (on) or down (off) from the middle of the plate
    const lever = kind => ({ type: 'box', min: [0, 0, 0], max: [0, 0, 0], col: [0.95, 0.95, 0.92], o: { spec: 0.6 }, kind });
    const levers = { light: lever('light'), fan: lever('fan') };
    function setLevers() {
      for (const k of ['light', 'fan']) {
        const [x, y] = K.levers[k], on = k === 'light' ? F.light : F.spin, b = levers[k];
        b.min = [x - 0.6, on ? y : y - 2.6, Z - 1]; b.max = [x + 0.6, on ? y + 2.6 : y, Z];
      }
    }
    setLevers();
    sdf.solids.push(...turning, levers.light, levers.fan);

    const dist = (list, p) => { let d = Infinity; for (const s of list) d = Math.min(d, ev(s, p).d); return d; };
    const at = p => Math.hypot(p[0] - hub[0], p[2] - hub[2]);
    const speedAt = p => cross([0, F.w, 0], sub(p, hub)); // how fast the turning part at p moves

    // ---- strands: one glued to a blade (or the motor) turns with it; fa/fb are its ends in the fan's own frame ----
    F.tag = s => {
      if (s.fanChecked) return s;
      s.fanChecked = true; s.len0 = len(sub(s.b, s.a));
      const Fr = F.frame();
      if (dist(turning, s.a) < 0.5) s.fa = inF(Fr, s.a);
      if (dist(turning, s.b) < 0.5) s.fb = inF(Fr, s.b);
      return s;
    };
    // is p on a turning part (a safety line glued there turns with the fan: match.js)?
    F.holds = p => dist(turning, p) < 0.5;
    // does the straight bit of silk a-b pass through the circle the blades sweep?
    F.crosses = (a, b) => {
      const ya = a[1] - hub[1], yb = b[1] - hub[1];
      if (ya * yb >= 0) return false;
      const r = at(lerp(a, b, ya / (ya - yb)));
      return r > K.root - 1 && r < K.reach + 1;
    };
    F.cutting = () => Math.abs(F.w) > FAN.CUTS;

    // ---- every frame: turn, move what is glued on. Returns this page's strands the blades have cut or torn off ----
    F.update = dt => {
      held = Math.max(0, held - dt);
      F.w += ((F.spin ? FAN.SPIN : 0) - F.w) * damp(F.spin ? FAN.UP : FAN.DOWN, dt);
      if (Math.abs(F.w) < 0.005 && !F.spin) F.w = 0;
      F.F0 = F.frame();
      F.angle = (F.angle + F.w * dt) % (2 * Math.PI);
      if (F.goal !== undefined) { // the host's angle, eased toward (the short way round)
        let e = F.goal - F.angle; e -= 2 * Math.PI * Math.round(e / (2 * Math.PI));
        F.angle += e * damp(4, dt); F.goal += F.w * dt;
      }
      place(); F.F1 = F.frame();
      const cut = [];
      for (const s of sdf.strands) {
        F.tag(s);
        if (s.fa) s.a = outF(F.F1, s.fa);
        if (s.fb) s.b = outF(F.F1, s.fb);
        if (s.fa && s.fb) continue; // strung between turning parts: it goes round with them
        if (s.fa || s.fb) s.spun = (s.spun || 0) + Math.abs(F.w) * dt; // tied to the fan at one end: it winds up
        if (!s.mine) continue;
        if (s.fa || s.fb ? s.spun > 1 || len(sub(s.b, s.a)) > 1.5 * s.len0 + 4 : F.cutting() && F.crosses(s.a, s.b)) cut.push(s);
      }
      return cut;
    };
    // is the spider standing on the turning parts (or on silk strung between them)?
    F.under = c => {
      if (c.state !== 'stick') return false;
      const d = Math.min(dist(turning, c.p), dist(sdf.strands.filter(s => s.fa && s.fb), c.p));
      return d < T.RIDE * 1.6 && d <= sdf.exact(c.p).d + 1e-3;
    };
    // standing on it: how hard the turning pulls (cm/s²), and the velocity it would leave with
    F.pull = p => F.w * F.w * at(p);
    // (off the blade whichever way it tips, or it would only run into it and be flung again)
    F.fling = (p, n) => { const v = speedAt(p); return add(v, mul(n, 15 - Math.min(0, dot(v, n)))); };
    // the air: under the blades it blows down, hardest under the middle of the blades, fading toward the table
    F.wind = p => {
      if (Math.abs(F.w) < 0.3) return null;
      const r = at(p), y = p[1];
      if (r > K.reach + 4 || y > hub[1] - 1 || y < K.low) return null;
      const k = (F.w / FAN.SPIN) ** 2 * (1 - r / (K.reach + 4)) * (0.4 + 0.6 * (y - K.low) / (hub[1] - (K.low + 1)));
      return [0, -FAN.DRAFT * k, 0];
    };
    // what a spider's eyes see moving: each blade's middle, and how fast it goes (nothing while the fan is still)
    F.movers = () => Math.abs(F.w) < 0.3 ? [] : blades.map(s => { const p = add(s.c, [0, 0, 0]); return { p, v: speedAt(p) }; });
    // flies: no landing on it while it turns; one in a blade's way is batted off
    F.busy = p => Math.abs(F.w) > 0.2 && dist(turning, p) < 3;
    F.knock = p => Math.abs(F.w) > 0.5 && dist(swept, p) < 1.5 ? add(mul(speedAt(p), 1.2), [0, -15, 0]) : null;

    // ---- the switch: walk into a lever, or land a leap on it (or on its side of the plate), and it flips ----
    // after a flip it rests (not armed) until that spider has kept clear of both levers for a moment, so walking on
    // over the lever where it now stands doesn't flip it straight back. Each spider has its own (c._switch)
    const PUSH = 1, CLEAR = 1.3, REST = 1.2; // cm from a lever that pushes it, cm that counts as clear, seconds clear
    const sw = c => c ? c._switch || (c._switch = { armed: true, calm: 0 }) : { armed: true, calm: 0 };
    // spider c landing at p. Returns 'light' | 'fan' | null
    F.press = (p, c) => {
      const b = K.plate;
      if (p.some((v, i) => v < b.min[i] - 1 || v > b.max[i] + 1)) return null;
      const kind = p[0] < (K.levers.light[0] + K.levers.fan[0]) / 2 ? 'light' : 'fan', S = sw(c);
      F.flip(kind); S.armed = false; S.calm = 0;
      return kind;
    };
    // every frame, a spider walking about: bumping into a lever flips it. Returns 'light' | 'fan' | null
    F.nudge = (c, dt) => {
      if (c.state !== 'stick') return null;
      const S = sw(c);
      let kind = null, d = Infinity;
      for (const k of ['light', 'fan']) { const e = ev(levers[k], c.p).d; if (e < d) { d = e; kind = k; } }
      if (d > CLEAR) { S.calm += dt; if (S.calm > REST) S.armed = true; } else S.calm = 0;
      if (!S.armed || d > PUSH) return null;
      F.flip(kind); S.armed = false; S.calm = 0;
      return kind;
    };
    F.flip = kind => { if (kind === 'light') F.light = !F.light; else F.spin = !F.spin; held = 1.5; setLevers(); if (F.onFlip) F.onFlip(kind); };
    F.set = (light, spin) => { F.light = !!light; F.spin = !!spin; setLevers(); };

    // ---- playing together ----
    F.snap = () => ({ light: F.light, spin: F.spin, a: Math.round(F.angle * 1000) / 1000, w: Math.round(F.w * 1000) / 1000 });
    // from the host: the switches (unless just flipped here) and the blades
    F.follow = m => {
      if (!held) F.set(m.light, m.spin);
      if (Number.isFinite(m.a) && Number.isFinite(m.w) && Math.abs(m.w) <= FAN.SPIN * 1.01) { F.goal = m.a; F.w = m.w; }
    };
    F.adopt = () => { delete F.goal; }; // this page runs the fan now

    // ---- drawing: the shapes that change (game.js draws them like the kitchen's) ----
    const lamp = KIT.solids.filter(s => s.o && s.o.lamp === 'bulb');
    F.shapes = () => [
      ...swept.map(s => ({ ...s, o: { ...s.o, e: F.light ? 0.3 : 0.08 } })), motor, levers.light, levers.fan, // the lamp lights the blades from under
      ...lamp.map(s => ({ ...s, o: { ...s.o, e: F.light ? 1 : 0.05 } })), ...(F.cords ? F.cords.shapes() : []),
    ];
    // the lamp's glass, see-through (scene.js draws it last): inside, then outside
    F.glass = () => KIT.lamp.glass.map(s => ({ ...s, o: { spec: 0.7, alpha: F.light ? 0.78 : 0.62, e: F.light ? 0.8 : 0.12 } }));
    return F;
  };
})(globalThis.YS = globalThis.YS || {});

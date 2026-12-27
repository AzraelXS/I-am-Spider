// climb · roam: a robot's instinct to come along when its person goes to another room (places.js: a place with rooms).
// Not learned: like the pounce (bots.js), it does the footwork, and the robot's own brain or script hunts again once there.
//   const R = YS.ClimbRoam(driver, match, K)   K: its ClimbPounce. null in a place of one room: nothing changes there
//   R.step(prey, heat, dt) -> null (not now: carry on), or { x, y, sneak }: the walk (axes) for this decision. If it started
//                             a leap (driver.charge >= 0) its pounce has the plan, and must be polled till it lets go
//   R.going            on its way?      R.reset()   forget it (someone else had the controls)
// The way there: down first (off a top by its nearest clear edge, down a wall, and off an underside by the drop), then
// over the floor by a map of what stands on it (YS.ClimbRoam.map), through the doorway and a little way in. A spider at
// home knows its way about; everything else it does is by its feet and the driver's verbs, as ever.
(function (YS) {
  const { add, sub, mul, dot, cross, len, norm, clamp } = YS.math, { flat, rot } = YS.climbMath;
  const AFTER = 3, HUNT = 20, SNACK = 8; // s its person is gone before it follows; with a fly in view it hunts on till HUNT; and flies in a pounce's reach may hold it up SNACK s
  const IN = 40, FLOOR = 3.5;            // cm past the doorway it goes; no higher than this is the floor (a rug, a lamp's foot)
  const STUCK = 5, TOO_LONG = 150, REST = 20; // s getting nowhere before a leap; s before giving up (for each doorway on the way), and then before trying again

  // ---- the map: the floor in squares of CELL cm, and from each how many steps it is to `goal` ([x, z]), round whatever
  // stands on it. By the boxes round the solids (made once for each place and goal: about a hundredth of a second) ----
  const CELL = 5, CLEAR = 2, maps = new WeakMap();
  YS.ClimbRoam = function (d, match, K) {
    const AIR = match.place.air, sp = d.sp, sdf = match.sdf; if (!AIR.rooms || !AIR.doors) return null;
    const inside = (p, i) => { const r = AIR.rooms[i]; return p[0] > r.min[0] && p[0] < r.max[0] && p[2] > r.min[2] && p[2] < r.max[2]; };
    let away = 0, snack = 0, friendIn = null, trip = null, rest = 0; // trip: { goal, map, to, t, edge, best, bestT, leaps }
    const R = { get going() { return !!trip; }, reset() { trip = null; away = snack = 0; } };
    function set(here) { // the way to the room its person is in: a little way in by the last of the doors that lead there (the map knows the way to it)
      const way = YS.way(AIR, here, friendIn); if (!way || !way.length) return null;
      const { door, from: a } = way[way.length - 1], from = door.at[a], to = door.at[1 - a], u = norm(sub(to, from)); let goal, map;
      for (let far = IN; far >= 0; far -= 10) { // (something standing there: nearer the door)
        const g = add(to, mul(u, far)); goal = [g[0], g[2]]; map = YS.ClimbRoam.map(match.place, sdf, goal);
        if (map.steps(from) > 0) break; // (there is a way to it)
      }
      return { goal, map, to: friendIn, long: TOO_LONG * way.length, t: 0, edge: null, best: Infinity, bestT: 0, leaps: 0 };
    }
    // walk along w (world, laid on the surface), turning to face it a little at a time
    const walk = (w, k = 1) => {
      w = flat(w, sp.n); if (len(w) < 1e-3) return { x: 0, y: 0, sneak: false };
      w = norm(w); const h = norm(flat(d.aim.h, sp.n)), right = cross(h, sp.n), yaw = Math.atan2(dot(w, right), dot(w, h));
      d.look(clamp(yaw, -0.35, 0.35), 0);
      return { x: k * dot(w, right), y: k * dot(w, h), sneak: false };
    };
    const hot = p => match.cooker && match.cooker.on && match.cooker.heat(p) > 0;
    // on top of something: the nearest edge with a clear walk to it, sooner one toward the doorway
    function edge(toGoal) {
      const x = norm(flat(Math.abs(sp.n[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1], sp.n)); let best = null;
      for (let i = 0; i < 16; i++) {
        const u = rot(x, sp.n, i * Math.PI / 8);
        for (let r = 1.5; r < 130; r += 1.5) {
          const q = add(sp.p, mul(u, r)), e = sdf.solid(q).d;
          if (e < 0.1 || hot(q)) break;
          if (e > 2.5) { const cost = r * (1.3 - 0.3 * dot(u, toGoal)); if (!best || cost < best.cost) best = { u, cost }; break; }
        }
      }
      return best;
    }
    // getting nowhere (in a bowl, behind something): a leap on the safety line, each time another way
    function leap(toGoal) {
      const w = rot(toGoal, [0, 1, 0], 1.3 * trip.leaps++), h = flat(w, sp.n); if (len(h) > 0.05) d.aim.h = norm(flat(h, d.aim.up));
      if (!sp.line) d.glue();
      K.pitchTo(0.6); d.aimDown(); K.plan = { power: 0.7, hop: true };
      trip.edge = null; trip.best = Infinity; trip.bestT = 0;
      return { x: 0, y: 0, sneak: false };
    }
    R.step = (prey, heat, dt) => {
      const pal = match.drivers.find(o => o !== d && !o.bot), here = YS.roomOf(AIR, sp.p); // (its person: this page's player)
      if (!pal) { R.reset(); return null; }
      const i = YS.roomOf(AIR, pal.sp.p); if (friendIn === null || inside(pal.sp.p, i)) friendIn = i; // (not for a peek round the doorway)
      rest = Math.max(0, rest - dt);
      if (!trip) {
        if (friendIn === here) { away = 0; return null; }
        away += dt;
        if (away < AFTER || rest > 0 || prey && away < HUNT) return null;
        if (!(trip = set(here))) return null;
        snack = 0;
      }
      if (friendIn !== trip.to) { R.reset(); return null; } // (they've come back, or gone on to another)
      if (d.charge >= 0 || heat > 0.05) return null;       // (a leap under way, hot feet: those first)
      const p = sp.p, off = [trip.goal[0] - p[0], 0, trip.goal[1] - p[2]];
      if (here === trip.to && p[1] < FLOOR && len(off) < 12) { R.reset(); return null; }     // there
      if ((trip.t += dt) > trip.long) { R.reset(); rest = REST; return null; }
      if (prey && prey.dist < YS.ClimbPounce.REACH && snack < SNACK) { snack += dt; return null; }
      const still = { x: 0, y: 0, sneak: false }, toGoal = norm(off);
      if (sp.hanging()) return { ...still, y: -1 }; // down its line
      if (sp.state !== 'stick') return still;
      if (sp.line) d.cutLine(true);
      const box = (match.place.exits || []).find(e => e.inside(p)); // in an enclosure, or the drawer: out of that first
      if (box) {
        const w = sub(box.out, p), left = 2000 + len(w);
        if (left < trip.best - 1) { trip.best = left; trip.bestT = trip.t; }
        return trip.t - trip.bestT > STUCK ? leap(norm(w)) : walk(w);
      }
      const up = sp.n[1], floor = p[1] < FLOOR && up > 0.7, left = floor ? trip.map.steps(p) * CELL : 1000 + p[1]; // (nearer: down, then along the floor)
      if (left < trip.best - 4) { trip.best = left; trip.bestT = trip.t; }
      if (trip.t - trip.bestT > (trip.edge ? 3 * STUCK : STUCK)) return leap(toGoal); // (a long worktop takes a while to cross)
      if (floor) { trip.edge = null; return walk(sub(trip.map.next(p), p)); }
      if (up < -0.7) { trip.edge = null; K.drop(); return still; }
      if (up > 0.4) {
        if (!trip.edge) trip.edge = edge(toGoal);
        return walk(trip.edge ? trip.edge.u : toGoal);
      }
      trip.edge = null;
      return walk([0, -1, 0]);
    };
    return R;
  };
  YS.ClimbRoam.map = (place, sdf, goal) => {
    if (!maps.has(place)) maps.set(place, new Map());
    const all = maps.get(place), key = goal.join(); if (all.has(key)) return all.get(key);
    const rooms = place.air.rooms, lo = [0, 2].map(a => Math.min(...rooms.map(r => r.min[a])) - 30), hi = [0, 2].map(a => Math.max(...rooms.map(r => r.max[a])) + 30);
    const W = Math.ceil((hi[0] - lo[0]) / CELL), H = Math.ceil((hi[1] - lo[1]) / CELL), far = 65535, D = new Uint16Array(W * H).fill(far), shut = new Uint8Array(W * H);
    const at = (x, z) => [clamp(Math.floor((x - lo[0]) / CELL), 0, W - 1), clamp(Math.floor((z - lo[1]) / CELL), 0, H - 1)], mid = (i, j) => [lo[0] + (i + 0.5) * CELL, 0, lo[1] + (j + 0.5) * CELL];
    for (const b of sdf.boxes) { // in the way: anything standing on the floor that is taller than a step (what hangs over it isn't)
      if (!b || b[0][1] > 2.2 || b[1][1] < 3.2) continue;
      const [i0, j0] = at(b[0][0] - CLEAR + CELL / 2, b[0][2] - CLEAR + CELL / 2), [i1, j1] = at(b[1][0] + CLEAR - CELL / 2, b[1][2] + CLEAR - CELL / 2);
      for (let j = j0; j <= Math.max(j0, j1); j++) for (let i = i0; i <= Math.max(i0, i1); i++) shut[j * W + i] = 1;
    }
    const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    // squares next to (i, j) one can step to (not cutting a corner)
    const open = (i, j) => i >= 0 && j >= 0 && i < W && j < H && !shut[j * W + i];
    const near = (i, j) => AROUND.filter(([a, b]) => open(i + a, j + b) && open(i + a, j) && open(i, j + b)).map(([a, b]) => [i + a, j + b]);
    const [gi, gj] = at(...goal), list = [[gi, gj]]; D[gj * W + gi] = 0;
    for (let n = 0; n < list.length; n++) { const [i, j] = list[n], s = D[j * W + i] + 1; for (const [a, b] of near(i, j)) if (D[b * W + a] === far) { D[b * W + a] = s; list.push([a, b]); } }
    // the square p is in, or (against a leg, a wall) the nearest one with a way from it
    const square = p => {
      const [i, j] = at(p[0], p[2]); if (D[j * W + i] < far) return [i, j];
      let best = [gi, gj], bd = Infinity;
      for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) if (open(i + a, j + b) && D[(j + b) * W + i + a] < far && a * a + b * b < bd) { bd = a * a + b * b; best = [i + a, j + b]; }
      return best;
    };
    const M = {
      steps: p => { const [i, j] = square(p); return D[j * W + i]; },
      // where to head from p: a few squares on along the way
      next(p) {
        let c = square(p); if (c.join() !== at(p[0], p[2]).join()) return mid(...c);
        for (let n = 0; n < 3; n++) { let b = c; for (const q of near(...c)) { const e = D[q[1] * W + q[0]] - D[b[1] * W + b[0]]; if (e < 0 || e === 0 && b !== c && Math.hypot(q[0] - gi, q[1] - gj) < Math.hypot(b[0] - gi, b[1] - gj)) b = q; } c = b; }
        return D[c[1] * W + c[0]] ? mid(...c) : [goal[0], 0, goal[1]];
      },
    };
    all.set(key, M);
    return M;
  };
})(globalThis.YS = globalThis.YS || {});

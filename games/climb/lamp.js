// climb · lamp: the light under the ceiling fan, and the two pull chains that hang from it.
//   YS.lampBowl({ hub }) -> { solids, glass, bulb, cords, inside(p) }   hub: the middle of the fan's blades
//     the housing under the fan's motor, and a deep bowl of frosted glass hung a finger's width under it on three brass
//     posts, open at the top, the bulb inside: spiders can climb in over the rim. The glass is see-through enough that whoever is in there shows as a shadow on it.
//     solids: the glass (o.lamp 'glass': drawn last, see-through, scene.js glass), the bulb (o.lamp 'bulb'), the brass
//   YS.Cords(sdf, KIT, fan) -> the chains: little brass balls on a wire, a pull at the end of each (yellow with a bulb's
//     cap: the light, blue with a propeller: the fan). Each swings from the housing's side like a pendulum, stiff but free:
//     - a spider on one is carried along (match.js), sets it swinging by landing on it, and by walking pushes it about
//     - silk glued to one goes with it, and a spider hanging on that silk pulls it over
//     - a tug clicks it, flipping the light or the fan: landing on it, climbing down onto its pull, or being caught by
//       a line glued to it
//     Playing together, whoever holds a chain sends how it swings (together.js); the others' ease toward that.
(function (YS) {
  const { add, sub, mul, dot, cross, len, norm, lerp } = YS.math;
  const BRASS = [0.85, 0.65, 0.3], DOWN = 20; // DOWN: cm from a chain's top to the middle of its pull

  // a straight six-sided rod from a to b, gathered into F (YS.facets)
  function rod(F, a, b, r, col, n = 6) {
    const u = norm(sub(b, a)), x = norm(cross(u, Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), z = cross(x, u);
    const way = k => { const t = k / n * 2 * Math.PI; return add(mul(x, Math.cos(t)), mul(z, Math.sin(t))); };
    for (let k = 0; k < n; k++) {
      const p = mul(way(k), r), q = mul(way(k + 1), r);
      F.quad(add(a, p), add(b, p), add(b, q), add(a, q), way(k + 0.5), col);
      F.quad(a, a, add(a, q), add(a, p), mul(u, -1), col); F.quad(b, b, add(b, p), add(b, q), u, col);
    }
  }
  // triangles all wound to face the way their normals do (so the far side of the glass can be left out, scene.js)
  const wound = list => list.map(({ col, tris }) => ({ col, tris: tris.map(([a, b, c, n]) => dot(cross(sub(b, a), sub(c, a)), n) < 0 ? [a, c, b, n] : [a, b, c, n]) }));

  YS.lampBowl = ({ hub }) => {
    const TOP = 10.5, GAP = 2.7, UNDER = TOP + GAP, c = add(hub, [0, -7.4 - UNDER, 0]); // c: the middle of the bowl's underside; TOP, UNDER: how far above it its rim, and the housing, are
    const G = [1, 0.95, 0.84], p = (x, y, z) => add(c, [x, y, z]), sides = 24;
    const OUT = [[0, 0], [4, 0.25], [7, 1.1], [8.9, 2.7], [9.9, 5], [10.1, 7.6], [10, TOP]], IN = [[9.55, TOP], [9.65, 7.6], [9.45, 5.15], [8.55, 3], [6.8, 1.52], [3.9, 0.7], [0, 0.45]];
    const skin = prof => { const l = YS.lathe({ c, sides, prof: prof.map(q => [...q, G]) }); return () => wound(l.facets()); };
    const glass = YS.lathe({ c, sides, prof: [...OUT, ...IN].map(q => [...q, G]), o: { lamp: 'glass' } });
    // the brass: a band round the rim, a knob under the bowl, the stem and socket the bulb hangs from, three posts, and
    // an eye at either side of the housing for a chain. Drawn all as one
    const ring = YS.lathe({ c, sides, prof: [[9.98, TOP - 0.7, BRASS], [10.4, TOP - 0.6, BRASS], [10.4, TOP + 0.35, BRASS], [9.35, TOP + 0.35, BRASS], [9.35, TOP - 0.05, BRASS], [9.98, TOP - 0.7, BRASS]], o: { spec: 0.8 } });
    const knob = YS.lathe({ c, sides: 10, prof: [[0, -0.9, BRASS], [0.4, -0.75, BRASS], [0.5, -0.4, BRASS], [1.1, -0.1, BRASS], [1.1, 0.1, BRASS], [0, 0.2, BRASS]] });
    const stem = YS.lathe({ c, sides: 10, prof: [[0, 7.6, BRASS], [1.5, 7.6, BRASS], [1.5, 9.6, BRASS], [1, 10.2, BRASS], [1, UNDER + 0.2, BRASS], [0, UNDER + 0.2, BRASS]] });
    const arms = [90, 210, 330].map(a => { const t = a * Math.PI / 180, w = [Math.cos(t), 0, Math.sin(t)]; return { type: 'cap', a: add(p(0, UNDER + 0.2, 0), mul(w, 8.9)), b: add(p(0, TOP, 0), mul(w, 9.85)), r: 0.35 }; });
    const EYE = 12.7, eyes = [-1, 1].map(s => ({ type: 'cap', a: p(s * 9.8, UNDER + 1.4, 0), b: p(s * EYE, UNDER + 1.4, 0), r: 0.3 }));
    // the housing the light hangs from: still, just under the motor's
    const DARK = [0.24, 0.24, 0.26], house = YS.lathe({ c, sides: 28, o: { spec: 0.6 }, prof: [[0, 0], [9.3, 0], [10, 0.5], [10.1, 2.3, BRASS], [10.25, 2.6, BRASS], [10.1, 2.9], [10, 3.95], [0, 3.95]].map(([r, y, col]) => [r, UNDER + y, col || DARK]) });
    const bare = ring.facets, none = () => [];
    ring.facets = () => {
      const F = YS.facets();
      for (const l of [bare(), knob.facets(), stem.facets()]) for (const f of l) F.put(BRASS, ...f.tris);
      for (const s of [...arms, ...eyes]) rod(F, s.a, s.b, s.r, BRASS);
      return F.list();
    };
    for (const s of [stem, knob, ...arms, ...eyes]) s.facets = none;
    return {
      solids: [house, glass, ring, stem, knob, ...arms, ...eyes, { type: 'sph', c: p(0, 5.7, 0), r: 2.4, col: [1, 0.97, 0.86], o: { lamp: 'bulb' } }],
      glass: [skin(IN), skin(OUT)].map(facets => ({ facets })), // the inside first: seen through the outside
      bulb: p(0, 2.8, 0), // where the lamp's light comes from
      bowl: glass, cords: { light: p(-EYE, UNDER + 1.1, 0), fan: p(EYE, UNDER + 1.1, 0) },
      inside: q => { // in the hollow of it: nearer the axis than its inside is at that height
        const h = q[1] - c[1], rad = Math.hypot(q[0] - c[0], q[2] - c[2]);
        if (h > TOP) return h < TOP + 1 && rad < 9.5;
        for (let i = 1; i < IN.length; i++) if (h >= IN[i][1]) { const [r0, y0] = IN[i], [r1, y1] = IN[i - 1]; return rad < r0 + (r1 - r0) * (h - y0) / (y1 - y0); }
        return false;
      },
    };
  };

  // ---- the pull chains ----
  const CORD = YS.CORD = {
    CALM: 0.55,   // how quickly a swing dies down (a second)
    PUSH: 105,    // cm/s²: how hard a spider on one can push it about by walking
    HANG: 110,    // cm/s²: how hard one hanging on a line pulls it over
    LAND: 0.6,    // how much of a spider's speed goes into it as it lands
    LOW: 0.5,     // it never swings up past here (the cosine of the angle from straight down)
    REST: 0.6,    // seconds between one spider's tugs that click
  };
  const KINDS = ['light', 'fan'], TINT = { light: [1, 0.8, 0.22], fan: [0.25, 0.45, 0.85] }, WHITE = [0.94, 0.94, 0.9];
  // the chain as drawn: beads on a wire, from the eye down to the pull, and the pull, in the chain's own frame (its
  // top the origin, y up along it)
  const BEAD = 0.24, GAP = 0.58, PULL = 1.35;
  const chainFacets = () => {
    const F = YS.facets(), ico = YS.meshData.icoTris(0), to = -(DOWN - PULL);
    for (let y = -0.1; y > to; y -= GAP) for (const t of ico) {
      const q = t.slice(0, 3).map(v => add(mul(v, BEAD), [0, y, 0])), n = norm(add(add(t[0], t[1]), t[2]));
      F.put(BRASS, [...q, n]);
    }
    rod(F, [0, 0.3, 0], [0, to, 0], 0.07, BRASS, 3);
    return F.list();
  };
  const SHAPE = {
    light: [[0, -1.35], [0.55, -1.22], [0.92, -0.75], [0.98, -0.2], [0.72, 0.35], [0.45, 0.65, BRASS], [0.45, 1.15, BRASS], [0.25, 1.35, BRASS], [0, 1.35, BRASS]],
    fan: [[0, -1.35], [0.5, -1.2], [0.85, -0.7], [0.92, -0.25, WHITE], [0.92, 0.1], [0.7, 0.7], [0.4, 1.1, BRASS], [0.25, 1.35, BRASS], [0, 1.35, BRASS]],
  };
  const pullOf = k => YS.lathe({ c: [0, 0, 0], sides: 10, prof: SHAPE[k].map(([r, y, col]) => [r, y, col || TINT[k]]) });
  // the little propeller under the fan's pull: it turns with the fan
  const propeller = () => {
    const F = YS.facets();
    for (let i = 0; i < 3; i++) {
      const t = i / 3 * 2 * Math.PI, x = [Math.cos(t), 0, Math.sin(t)], z = [-Math.sin(t), 0, Math.cos(t)], at = (r, w, y) => add(add(mul(x, r), mul(z, w)), [0, y, 0]);
      const q = [at(0.1, -0.1, 0.05), at(1.25, -0.32, 0.12), at(1.25, 0.32, -0.12), at(0.1, 0.1, -0.05)];
      F.quad(...q, [0, 1, 0], WHITE); F.quad(...q.map(v => sub(v, [0, 0.06, 0])), [0, -1, 0], WHITE);
    }
    return F.list();
  };

  YS.Cords = function (sdf, KIT, fan) {
    const { inF, outF } = YS.climbMath, T = YS.CLIMB, bowl = KIT.lamp.bowl, ev = sdf.eval;
    const K = { list: [] };
    for (const [k, kind] of KINDS.entries()) {
      const pull = pullOf(kind);
      K.list.push({ k, kind, at: KIT.lamp.cords[kind], q: [0, -DOWN, 0], v: [0, 0, 0], tug: 0, tugV: 0, facets: pull.facets,
        chain: { type: 'cap', a: [0, 0, 0], b: [0, 0, 0], r: BEAD, k: 0.4 }, pull: { type: 'lathe', c: [0, 0, 0], up: [0, 1, 0], prof: pull.prof, k: 0.4 } });
    }
    const frame = c => {
      const y = mul(norm(c.q), -1), z = norm(cross([1, 0, 0], y));
      return { o: add(c.at, mul(y, -c.tug)), x: cross(y, z), y, z };
    };
    const place = c => {
      const F = c.F1 = frame(c);
      c.chain.a = F.o; c.chain.b = outF(F, [0, -(DOWN - PULL), 0]); c.pull.c = outF(F, [0, -DOWN, 0]); c.pull.up = F.y;
    };
    for (const c of K.list) { place(c); c.F0 = c.F1; sdf.solids.push(c.chain, c.pull); }
    const dist = (c, p) => Math.min(ev(c.chain, p).d, ev(c.pull, p).d);
    // the chain p is within `reach` of, or null
    K.near = (p, reach) => { let best = null; for (const c of K.list) { const d = dist(c, p); if (d < reach) { reach = d; best = c; } } return best; };
    // the chain a spider stands on, or null
    K.under = s => { if (s.state !== 'stick') return null; const c = K.near(s.p, T.RIDE * 1.6); return c && dist(c, s.p) <= sdf.exact(s.p).d + 1e-3 ? c : null; };
    // a push (a change of speed) at p on chain c: less, the nearer the top
    K.shove = (c, p, dv) => { c.v = add(c.v, mul(dv, Math.min(1, len(sub(p, c.at)) / DOWN))); };

    // ---- a tug: the click, unless that spider's last was only just now. Returns 'light' | 'fan' | null ----
    let t = 0;
    K.tug = (c, sp) => {
      if (t - (sp._tug === undefined ? -9 : sp._tug) < CORD.REST) return null;
      sp._tug = t; sp._tugged = c;
      c.tugV = 14; fan.flip(c.kind);
      return c.kind;
    };
    // after a spider has moved, wasAir: it was in the air before. Has it tugged a chain?
    K.felt = (sp, wasAir) => {
      const on = sp.cord || wasAir ? K.under(sp) : null, li = sp.line, hung = sp.hanging();
      let hit = null;
      if (wasAir && on) { K.shove(on, sp.p, mul(sp.landV || [0, 0, 0], CORD.LAND)); hit = K.tug(on, sp); }
      else if (hung && !sp._hung && li.cord) hit = K.tug(li.cord, sp);
      // walked down onto the pull: once, until it has let go of the chain
      else if (on && sp._tugged !== on && ev(on.pull, sp.p).d < T.RIDE * 1.6) hit = K.tug(on, sp);
      sp._hung = hung;
      if (!on && !(li && li.cord) && t - (sp._tug || 0) > CORD.REST) sp._tugged = null;
      return hit;
    };

    // ---- every frame. riders: [{sp, move}], this page's spiders, and which way each is pushing (world, 0..1) ----
    K.update = (dt, riders) => {
      t += dt;
      for (const c of K.list) {
        let push = [0, 0, 0];
        for (const { sp, move } of riders) {
          if (sp.cord === c) push = add(push, mul(move, CORD.PUSH));
          const li = sp.line;
          if (li && li.cord === c && sp.hanging()) push = add(push, mul(norm(sub(li.pts[1] || sp.p, li.pts[0])), CORD.HANG));
        }
        // the air the fan stirs up keeps them trembling
        const w = fan.w / YS.FAN.SPIN; if (w > 0.05) push = add(push, [5 * w * Math.sin(t * 3.1 + 2 * c.k), 0, 6 * w * Math.sin(t * 2.3 + c.k)]);
        c.F0 = c.F1;
        const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
        for (let i = 0; i < n; i++) {
          c.v = mul(add(c.v, mul(add(push, [0, -T.GRAV, 0]), h)), Math.exp(-CORD.CALM * h));
          const u = norm(c.q); c.v = sub(c.v, mul(u, dot(c.v, u)));
          c.q = mul(norm(add(c.q, mul(c.v, h))), DOWN);
          if (-c.q[1] < CORD.LOW * DOWN) { // as far up as it goes
            const s = Math.sqrt(1 - CORD.LOW ** 2) * DOWN / Math.hypot(c.q[0], c.q[2]); c.q = [c.q[0] * s, -CORD.LOW * DOWN, c.q[2] * s]; c.v = mul(c.v, -0.2);
          }
          c.tugV += (-900 * c.tug - 24 * c.tugV) * h; c.tug = Math.max(0, c.tug + c.tugV * h);
        }
        // it knocks against the glass, not through it: pushed out where it is deepest in
        for (let i = 0; i < 3; i++) {
          let bad = 0, out = null, r = 0;
          for (const f of [0.15, 0.3, 0.45, 0.6, 0.8, 1]) { const e = ev(bowl, add(c.at, mul(c.q, f))), over = (f === 1 ? 1 : BEAD + 0.35) + 0.05 - e.d; if (over > bad) { bad = over; out = e.n; r = f; } }
          if (!out) break;
          c.q = mul(norm(add(c.q, mul(out, bad / r))), DOWN);
          const into = dot(c.v, out); if (into < 0) c.v = sub(c.v, mul(out, 1.35 * into));
        }
        place(c);
      }
      // silk glued to a chain goes with it: strands here, safety lines in K.line
      for (const s of sdf.strands) {
        if (!s.cordChecked) {
          s.cordChecked = true;
          for (const e of ['a', 'b']) { const c = K.near(s[e], 0.5); if (c) (s.cords = s.cords || []).push({ e, c, l: inF(c.F0, s[e]) }); }
        }
        for (const { e, c, l } of s.cords || []) s[e] = outF(c.F1, l);
      }
    };
    // a spider's safety line: glued to a chain, its top goes along (and any corner it bends round on it)
    K.line = sp => {
      const li = sp.line; if (!li) return;
      if (li.cord === undefined) li.cord = K.near(li.pts[0], 0.5);
      if (li.cord) li.pts = li.pts.map((q, i) => !i || dist(li.cord, q) < 0.4 ? outF(li.cord.F1, inF(li.cord.F0, q)) : q);
    };
    // flies: none lands on one
    K.busy = p => !!K.near(p, 1.5);

    // ---- playing together: a chain's name as something to ride, and how it swings ----
    K.idOf = c => 'cord' + c.k;
    K.frameOf = id => { const c = K.list.find(x => K.idOf(x) === id); return c ? c.F1 : null; };
    const r2 = v => Math.round(v * 100) / 100;
    K.snap = sp => { const c = sp.cord || (sp.line && sp.hanging() && sp.line.cord); return c ? [c.k, ...c.q.map(r2), ...c.v.map(r2)] : null; };
    K.follow = (m, mine) => {
      if (!Array.isArray(m) || m.length !== 7 || !m.every(Number.isFinite)) return;
      const c = K.list[m[0]], q = m.slice(1, 4), v = m.slice(4); if (!c || mine.some(sp => sp.cord === c || (sp.line && sp.line.cord === c && sp.hanging()))) return;
      if (-q[1] < 0.4 * DOWN || len(q) > 2 * DOWN || len(v) > 400) return;
      c.q = mul(norm(lerp(c.q, q, 0.35)), DOWN); c.v = lerp(c.v, v, 0.35);
    };

    // ---- drawing (scene.js): each in its own frame ----
    const link = () => chainFacets(), prop = () => propeller();
    // no shadows: they hang so near the lamp that the yellow pull's was a bulb a foot wide on the wall by the living room door
    K.shapes = () => K.list.flatMap(c => {
      const F = c.F1, at = outF(F, [0, -DOWN, 0]), a = fan.angle * 2, cs = Math.cos(a), sn = Math.sin(a);
      return [{ facets: link, frame: F, o: { noCast: true, spec: 0.9 } }, { facets: c.facets, frame: { ...F, o: at }, o: { noCast: true, spec: 0.8, e: c.kind === 'light' && fan.light ? 0.35 : 0.06 } },
        ...(c.kind === 'fan' ? [{ facets: prop, frame: { o: outF(F, [0, -DOWN - 1.45, 0]), x: add(mul(F.x, cs), mul(F.z, -sn)), y: F.y, z: add(mul(F.x, sn), mul(F.z, cs)) }, o: { noCast: true, spec: 0.6, e: 0.06 } }] : [])];
    });
    return K;
  };
})(globalThis.YS = globalThis.YS || {});

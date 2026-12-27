// climb · sdf: the world as distance functions. A shape says how far a point is from it and which way is out.
//   box {min, max} · cyl {c, r, h} (upright, c = centre of its base) · sph {c, r} · cap {a, b, r} (a web strand)
//   cup {c, r, h, t, f}: a cyl hollowed out from the top, leaving walls t thick and a floor f thick
//   tube {pts, rs}: a bent rod through pts, rs thick at each and evenly between (the banana)
//   lathe {c, up, prof}: a closed outline [[r, y], ...] spun about the axis up through c, from the axis round to the axis
//     (the fruit; the bowl, whose outline comes back down its inside)
//   kettle {outer, spout, inner, bore, mouths}: the first two together, with the other two carved out of them, and the
//     rims of the openings that leaves, {c, dir, r, k}: over one within r + k * (how far out), its rim is nearest (kettle.js)
//   plate {F, out, h, mid, half, r}: a flat board: an outline [[x, z], ...] in its frame F {o, x, y, z}, h thick either side of
//     its middle (a fan blade), its corners in order from x toward z; mid, half: the box round the outline, all that is looked at from afar;
//     r: it is this much bigger all round than all that, its edges round (the toaster's ends)
//   rbox {c, h, a}: a box of half sizes h about its centre c, turned by a radians about the vertical
// Three lists: solids (the kitchen), strands (web) and bodies (the other players' spiders, rebuilt every frame by
// together.js, so spiders can climb on each other). A shape's own `k` replaces K, the inside-corner rounding.
// exact(p) matches what is drawn (feet, camera, web lines). smooth(p) rounds inside corners (K, KS for strands) so the body can roll
// from floor to wall to ceiling; outside corners round themselves, because the body rides at a fixed distance.
(function (YS) {
  const { add, sub, mul, dot, len, norm, lerp, clamp } = YS.math;

  function eval1(s, p) { // -> {d, n}
    if (s.type === 'sph') { const v = sub(p, s.c), l = len(v); return { d: l - s.r, n: l > 1e-6 ? mul(v, 1 / l) : [0, 1, 0] }; }
    if (s.type === 'cap') {
      const ab = sub(s.b, s.a), t = clamp(dot(sub(p, s.a), ab) / dot(ab, ab), 0, 1), v = sub(p, add(s.a, mul(ab, t))), l = len(v);
      return { d: l - s.r, n: l > 1e-6 ? mul(v, 1 / l) : [0, 1, 0] };
    }
    if (s.type === 'tube') { // the nearest of its lengths; plain numbers, not vectors: there are a dozen or so to try
      const P = s.pts, R = s.rs, [x, y, z] = p;
      let d = Infinity, nx = 0, ny = 1, nz = 0;
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
        const t = clamp(((x - a[0]) * ux + (y - a[1]) * uy + (z - a[2]) * uz) / (ux * ux + uy * uy + uz * uz), 0, 1);
        const vx = x - a[0] - ux * t, vy = y - a[1] - uy * t, vz = z - a[2] - uz * t, l = Math.sqrt(vx * vx + vy * vy + vz * vz), e = l - R[i - 1] - (R[i] - R[i - 1]) * t;
        if (e < d) { d = e; if (l > 1e-6) { nx = vx / l; ny = vy / l; nz = vz / l; } else { nx = nz = 0; ny = 1; } }
      }
      return { d, n: [nx, ny, nz] };
    }
    if (s.type === 'lathe') { // the distance to the outline, in (out from the axis, along it); inside: an odd number of its lines further out
      const w = sub(p, s.c), h = dot(w, s.up), q = sub(w, mul(s.up, h)), rad = len(q), O = s.prof;
      let best = Infinity, nr = 0, ny = 1, er = 0, ey = 1, inside = false;
      for (let i = 1; i < O.length; i++) {
        const r0 = O[i - 1][0], y0 = O[i - 1][1], ur = O[i][0] - r0, uy = O[i][1] - y0, ll = ur * ur + uy * uy;
        const t = clamp(((rad - r0) * ur + (h - y0) * uy) / ll, 0, 1), vr = rad - r0 - ur * t, vy = h - y0 - uy * t, d2 = vr * vr + vy * vy;
        if (d2 < best) { best = d2; nr = vr; ny = vy; er = uy / Math.sqrt(ll); ey = -ur / Math.sqrt(ll); }
        if ((y0 > h) !== (y0 + uy > h) && rad < r0 + ur * (h - y0) / uy) inside = !inside;
      }
      const l = Math.sqrt(best), sg = inside ? -1 : 1;
      if (l > 1e-5) { nr *= sg / l; ny *= sg / l; } else { nr = er; ny = ey; } // (right on it: the way that line faces)
      return { d: sg * l, n: add(mul(q, rad > 1e-6 ? nr / rad : 0), mul(s.up, ny)) };
    }
    if (s.type === 'kettle') {
      const o = eval1(s.outer, p), b = eval1(s.spout, p), a = b.d < o.d ? b : o;
      if (a.d > 0) {
        // out past an opening, what is nearest is its rim, not the wall or the hollow that would be there if it went on
        for (const m of s.mouths) {
          const v = sub(p, m.c), h = dot(v, m.dir); if (h <= 0) continue;
          const q = sub(v, mul(m.dir, h)), r = len(q); if (r >= m.r + m.k * h) continue;
          const d = Math.hypot(r - m.r, h), other = m.of === 'spout' ? o : b;
          return other.d < d ? other : { d, n: add(mul(q, r > 1e-6 ? (r - m.r) / (r * d) : 0), mul(m.dir, h / d)) };
        }
        return a;
      }
      const c = eval1(s.inner, p), e = eval1(s.bore, p), q = c.d < e.d ? c : e;
      return -q.d > a.d ? { d: -q.d, n: mul(q.n, -1) } : a;
    }
    if (s.type === 'cyl') {
      const x = p[0] - s.c[0], z = p[2] - s.c[2], rad = Math.hypot(x, z) || 1e-6, y = p[1] - s.c[1] - s.h / 2;
      const out = [x / rad, 0, z / rad], cap = [0, Math.sign(y) || 1, 0], dr = rad - s.r, dy = Math.abs(y) - s.h / 2;
      if (dr > 0 && dy > 0) { const l = Math.hypot(dr, dy); return { d: l, n: add(mul(out, dr / l), mul(cap, dy / l)) }; }
      return dr > dy ? { d: dr, n: out } : { d: dy, n: cap };
    }
    if (s.type === 'cup') { // turned about its axis, a cup is two rectangles in (out, up): its floor and its wall
      const x = p[0] - s.c[0], z = p[2] - s.c[2], rad = Math.hypot(x, z), y = p[1] - s.c[1], out = rad > 1e-6 ? [x / rad, 0, z / rad] : [1, 0, 0];
      const rect = (r0, r1, y0, y1) => { // the 2D distance to [r0, r1] x [y0, y1], and which way is out
        const cr = (r0 + r1) / 2, cy = (y0 + y1) / 2, qr = Math.abs(rad - cr) - (r1 - r0) / 2, qy = Math.abs(y - cy) - (y1 - y0) / 2, sr = rad < cr ? -1 : 1, sy = y < cy ? -1 : 1;
        if (qr > 0 && qy > 0) { const l = Math.hypot(qr, qy); return { d: l, r: sr * qr / l, y: sy * qy / l }; }
        return qr > qy ? { d: qr, r: sr, y: 0 } : { d: qy, r: 0, y: sy };
      };
      const a = rect(-s.r, s.r, 0, s.f), b = rect(s.r - s.t, s.r, 0, s.h), e = a.d < b.d ? a : b;
      return { d: e.d, n: [out[0] * e.r, e.y, out[2] * e.r] };
    }
    if (s.type === 'plate') {
      const F = s.F, w = sub(p, F.o), x = dot(w, F.x), y = dot(w, F.y), z = dot(w, F.z), O = s.out;
      const bx = Math.abs(x - s.mid[0]) - s.half[0], bz = Math.abs(z - s.mid[1]) - s.half[1];
      let d2 = Infinity, nx = 0, nz = 0, e = 0, ex = 0, ez = 0;
      if (Math.max(bx, bz, Math.abs(y) - s.h) > 6 + (s.r || 0)) { // far off: the box round it will do (never further than the board)
        nx = Math.max(bx, 0) * Math.sign(x - s.mid[0]); nz = Math.max(bz, 0) * Math.sign(z - s.mid[1]); e = Math.hypot(nx, nz);
        if (e > 0) { nx /= e; nz /= e; } else e = -1;
      } else {
        let inside = false;
        for (let i = 0, j = O.length - 1; i < O.length; j = i++) {
          const ax = O[j][0], az = O[j][1], ux = O[i][0] - ax, uz = O[i][1] - az, t = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz), 0, 1);
          const vx = x - ax - ux * t, vz = z - az - uz * t, l2 = vx * vx + vz * vz;
          if (l2 < d2) { d2 = l2; nx = vx; nz = vz; ex = uz; ez = -ux; }
          if ((az > z) !== (O[i][1] > z) && x < ax + ux * (z - az) / uz) inside = !inside;
        }
        e = Math.sqrt(d2);
        if (e > 1e-6) { const k = (inside ? -1 : 1) / e; nx *= k; nz *= k; } else { const l = Math.hypot(ex, ez); nx = ex / l; nz = ez / l; } // (right on an edge: the way it faces)
        if (inside) e = -e;
      }
      const dy = Math.abs(y) - s.h, sy = y < 0 ? -1 : 1, out = (a, b, c) => add(add(mul(F.x, a), mul(F.y, b)), mul(F.z, c));
      const r = s.r || 0;
      if (e > 0 && dy > 0) { const l = Math.hypot(e, dy); return { d: l - r, n: out(nx * e / l, sy * dy / l, nz * e / l) }; }
      return e > dy && (nx || nz) ? { d: e - r, n: out(nx, 0, nz) } : { d: dy - r, n: out(0, sy, 0) };
    }
    if (s.type === 'rbox') {
      const ca = Math.cos(s.a), sa = Math.sin(s.a), d = sub(p, s.c), X = [ca, 0, -sa], Z = [sa, 0, ca];
      const e = eval1(s.box || (s.box = { type: 'box', min: s.h.map(v => -v), max: s.h }), [dot(d, X), d[1], dot(d, Z)]);
      return { d: e.d, n: add(add(mul(X, e.n[0]), [0, e.n[1], 0]), mul(Z, e.n[2])) };
    }
    const q = [0, 0, 0], sg = [1, 1, 1];
    let m = -Infinity, ax = 0, o2 = 0;
    for (let a = 0; a < 3; a++) {
      const c = (s.min[a] + s.max[a]) / 2, v = p[a] - c;
      sg[a] = v < 0 ? -1 : 1; q[a] = Math.abs(v) - (s.max[a] - s.min[a]) / 2;
      if (q[a] > m) { m = q[a]; ax = a; }
      if (q[a] > 0) o2 += q[a] * q[a];
    }
    if (m <= 0) { const n = [0, 0, 0]; n[ax] = sg[ax]; return { d: m, n }; }
    const l = Math.sqrt(o2);
    return { d: l, n: [0, 1, 2].map(a => Math.max(0, q[a]) * sg[a] / l) };
  }

  // ---- a grid over the kitchen, so a point only looks at the solids near it ----
  // For a cell: U, a distance some solid is certainly within from anywhere in the cell (its distance from the cell's
  // middle, plus half the cell's diagonal: a distance changes no faster than the point moves). A solid whose box is
  // further than U from the whole cell can never be the nearest (or tie) there, so the cell's list leaves it out and
  // keeps the rest in their order. Cells are worked out when first asked for, and kept for every match on the page
  const CELL = 4, grids = new WeakMap(), clears = new WeakMap();
  function boxOf(s) {
    if (s.type === 'box') return [s.min, s.max];
    if (s.type === 'sph') return [sub(s.c, [s.r, s.r, s.r]), add(s.c, [s.r, s.r, s.r])];
    if (s.type === 'cyl' || s.type === 'cup') return [[s.c[0] - s.r, s.c[1], s.c[2] - s.r], [s.c[0] + s.r, s.c[1] + s.h, s.c[2] + s.r]];
    if (s.type === 'cap') return [[0, 1, 2].map(a => Math.min(s.a[a], s.b[a]) - s.r), [0, 1, 2].map(a => Math.max(s.a[a], s.b[a]) + s.r)];
    if (s.type === 'kettle') { const a = boxOf(s.outer), b = boxOf(s.spout); return [a[0].map((v, i) => Math.min(v, b[0][i])), a[1].map((v, i) => Math.max(v, b[1][i]))]; }
    if (s.type === 'lathe') { // each ring of its outline reaches r * (how square the axis is to that direction) either way
      const e = s.up.map(u => Math.sqrt(Math.max(0, 1 - u * u)));
      return [-1, 1].map(sg => [0, 1, 2].map(a => sg * Math.max(...s.prof.map(([r, y]) => sg * (s.c[a] + s.up[a] * y) + r * e[a]))));
    }
    if (s.type === 'tube') return [0, 1].map(hi => [0, 1, 2].map(a => hi ? Math.max(...s.pts.map((p, i) => p[a] + s.rs[i])) : Math.min(...s.pts.map((p, i) => p[a] - s.rs[i]))));
    if (s.type === 'plate') { const e = [0, 1, 2].map(a => (s.r || 0) + Math.abs(s.F.x[a]) * s.half[0] + Math.abs(s.F.y[a]) * s.h + Math.abs(s.F.z[a]) * s.half[1]), m = add(s.F.o, add(mul(s.F.x, s.mid[0]), mul(s.F.z, s.mid[1]))); return [sub(m, e), add(m, e)]; }
    if (s.type === 'rbox') { const r = Math.hypot(s.h[0], s.h[2]); return [[s.c[0] - r, s.c[1] - s.h[1], s.c[2] - r], [s.c[0] + r, s.c[1] + s.h[1], s.c[2] + r]]; }
    return null;
  }
  function gridFor(solids) {
    if (grids.has(solids)) return grids.get(solids);
    const boxes = solids.map(boxOf), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const b of boxes) if (b) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], b[0][a]); hi[a] = Math.max(hi[a], b[1][a]); }
    const ok = boxes.every(Boolean) && solids.length > 8, n = [0, 1, 2].map(a => Math.max(1, Math.ceil((hi[a] - lo[a]) / CELL))), cells = new Map();
    // worked out from big blocks down (64 cm, 16 cm, then the cells): what a block's list leaves out can't be the nearest anywhere
    // in it, so the smaller ones in it need only look through what it kept. A new cell looks at a few dozen solids, not the house
    const all = solids.map((_, i) => i), blocks = [64, 16].map(size => ({ size, kept: new Map() }));
    const near = (list, size, a) => { // the solids of a list (by number) that could be the nearest somewhere in the cube at a
      const m0 = a[0] + size / 2, m1 = a[1] + size / 2, m2 = a[2] + size / 2, mid = [m0, m1, m2], out = [];
      let U = Infinity;
      for (const i of list) { // (one whose box is further off than the nearest so far can't be nearer: most needn't be worked out)
        const l = boxes[i][0], h = boxes[i][1], x = Math.max(l[0] - m0, m0 - h[0], 0), y = Math.max(l[1] - m1, m1 - h[1], 0), z = Math.max(l[2] - m2, m2 - h[2], 0);
        if (U < 0 ? x + y + z > 0 : x * x + y * y + z * z > U * U * 1.0001) continue;
        U = Math.min(U, eval1(solids[i], mid).d);
      }
      U += Math.sqrt(3) * size / 2 + 0.01;
      for (const i of list) {
        const l = boxes[i][0], h = boxes[i][1], x = Math.max(l[0] - a[0] - size, a[0] - h[0], 0), y = Math.max(l[1] - a[1] - size, a[1] - h[1], 0), z = Math.max(l[2] - a[2] - size, a[2] - h[2], 0), g = Math.sqrt(x * x + y * y + z * z);
        if (g === 0 || g <= U) out.push(i);
      }
      return out;
    };
    const G = {
      cell(p) {
        if (!ok) return null;
        const i = Math.floor((p[0] - lo[0]) / CELL), j = Math.floor((p[1] - lo[1]) / CELL), k = Math.floor((p[2] - lo[2]) / CELL);
        if (i < 0 || j < 0 || k < 0 || i >= n[0] || j >= n[1] || k >= n[2]) return null;
        const key = (i * n[1] + j) * n[2] + k;
        let c = cells.get(key);
        if (!c) {
          let list = all;
          for (const { size, kept } of blocks) {
            const f = size / CELL, x = Math.floor(i / f), y = Math.floor(j / f), z = Math.floor(k / f), at = (x * n[1] + y) * n[2] + z;
            let l = kept.get(at); if (!l) kept.set(at, l = near(list, size, [lo[0] + x * size, lo[1] + y * size, lo[2] + z * size]));
            list = l;
          }
          c = near(list, CELL, [lo[0] + i * CELL, lo[1] + j * CELL, lo[2] + k * CELL]).map(i => solids[i]);
          cells.set(key, c);
        }
        return c;
      },
    };
    G.boxes = boxes;
    grids.set(solids, G);
    return G;
  }

  // K: inside-corner rounding; must leave room for the spider's nose
  // KS: the same for web strands. Keep it small (about the riding height): strands are thin and often cross or run side
  // by side, and blending them as widely as walls lets their pulls cancel out, so the body finds no surface and falls
  // solids: the kitchen (copied: what is added later, like the fan's blades, is this field's own, not the kitchen's)
  YS.Sdf = function (kitchen, K = 2, KS = K) {
    const solids = kitchen.slice(), S = { solids, strands: [], bodies: [] };
    const nearest = (list, p, best) => { for (const s of list) { const e = eval1(s, p); if (!best || e.d < best.d) best = e; } return best; };
    // the nearest solid to p, looking only at the kitchen's solids that could be it (grid below), then at the ones
    // added since (they move). Always the same answer as looking at all of them, in the same order
    const G = gridFor(kitchen), fixed = kitchen.length;
    S.boxes = G.boxes; // the box round each solid it was given: [min, max]
    S.solid = p => {
      const c = G.cell(p);
      if (!c) return nearest(solids, p, null);
      let best = null;
      for (const s of c) { const e = eval1(s, p); if (!best || e.d < best.d) best = e; }
      for (let i = fixed; i < solids.length; i++) { const e = eval1(solids[i], p); if (!best || e.d < best.d) best = e; }
      return best;
    };
    S.exact = p => nearest(S.bodies, p, nearest(S.strands, p, S.solid(p)));
    // the body (another spider) that is the nearest surface to p, if one is within reach
    S.bodyAt = (p, reach) => {
      let best = null, bd = reach;
      for (const s of S.bodies) { const d = eval1(s, p).d; if (d < bd) { bd = d; best = s; } }
      return best && bd < nearest(S.strands, p, S.solid(p)).d ? best : null;
    };
    S.smooth = p => {
      let d = Infinity, g = [0, 1, 0];
      for (const list of [solids, S.strands, S.bodies]) for (let i = 0; i < list.length; i++) {
        const s = list[i];
        // one of the kitchen's whose box is too far off to count needn't be worked out (as `continue` below, only sooner)
        if (list === solids && i < fixed && G.boxes[i]) {
          const [lo, hi] = G.boxes[i], x = Math.max(lo[0] - p[0], p[0] - hi[0], 0), y = Math.max(lo[1] - p[1], p[1] - hi[1], 0), z = Math.max(lo[2] - p[2], p[2] - hi[2], 0), far = d + (s.k || K);
          if (far < 0 ? x + y + z > 0 : x * x + y * y + z * z > far * far * 1.0001) continue;
        }
        const e = eval1(s, p), sk = s.k || (list === S.strands ? KS : K);
        if (e.d > d + sk) continue;
        if (d > e.d + sk) { d = e.d; g = e.n; continue; }
        const k = sk * clamp(1 - dot(g, e.n) / (len(g) || 1), 0, 1); // flush surfaces meet without a bump
        if (k < 1e-4) { if (e.d < d) { d = e.d; g = e.n; } continue; }
        const h = clamp(0.5 + 0.5 * (d - e.d) / k, 0, 1);
        d = d + (e.d - d) * h - k * h * (1 - h); g = lerp(g, e.n, h);
      }
      const gl = len(g);
      return { d, n: gl > 1e-4 ? mul(g, 1 / gl) : [0, 1, 0], gl: Math.max(0.5, gl) };
    };
    // closest surface point to p (exact field)
    S.onSurface = (p, lift = 0) => {
      let e;
      for (let i = 0; i < 5; i++) { e = S.exact(p); if (Math.abs(e.d - lift) < 1e-3) break; p = sub(p, mul(e.n, e.d - lift)); }
      return { p, n: e.n };
    };
    // the same, but looking through what is clear (o.clear: acrylic, tank.js): for the camera
    if (!clears.has(kitchen)) clears.set(kitchen, kitchen.some(s => s.o && s.o.clear) ? kitchen.filter(s => !(s.o && s.o.clear)) : null); // (one list, so its grid is kept too)
    const solid2 = clears.get(kitchen), G2 = solid2 && gridFor(solid2);
    S.seen = !solid2 ? S.solid : p => {
      let best = nearest(G2.cell(p) || solid2, p, null);
      for (let i = fixed; i < solids.length; i++) { const e = eval1(solids[i], p); if (e.d < best.d) best = e; }
      return best;
    };
    // how far one can go from a toward b before coming within `pad` of something (b's distance if clear)
    // clear: through what is clear too
    S.march = (a, b, pad, clear) => {
      const L = len(sub(b, a)), dir = norm(sub(b, a));
      let t = 0;
      for (let i = 0; i < 200 && t < L; i++) { const d = (clear ? S.seen : S.solid)(add(a, mul(dir, t))).d; if (d < pad) return t; t += Math.max(0.14, d - pad); }
      return L;
    };
    // the deepest point where a straight line a-b cuts into something solid, or null when it is clear
    S.cut = (a, b) => {
      const L = len(sub(b, a)), dir = norm(sub(b, a));
      let t = 0, worst = -0.2, at = null;
      while (t < L) { const p = add(a, mul(dir, t)), d = S.solid(p).d; if (d < worst) { worst = d; at = p; } t += Math.max(0.8, d); }
      return at;
    };
    S.eval = eval1;
    return S;
  };
  YS.Sdf.eval = eval1;
})(globalThis.YS = globalThis.YS || {});

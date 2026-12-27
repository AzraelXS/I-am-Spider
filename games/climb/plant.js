// climb · plant: the houseplant on the high shelf, a pothos in a smiling pot. Its leaves are big enough for a spider to
// stand on, and its vines hang off the shelf to climb: a long one is a ladder down to the shelf with the radio.
//   YS.pothos({ c, face, vines }) -> { solids, decor }   c: the middle of the pot's underside; face: which way it smiles
//     (radians about the vertical, 0: +x)
//     vines: [{ pts: [[x, y, z], ...] the way it runs (in the room), from: the first point with leaves, leaf: their size }]
// The leaves are 'plate's and the stems and vines 'tube's (sdf.js), all drawn as one mesh for each green
(function (YS) {
  const { add, sub, mul, dot, cross, norm, lerp, len } = YS.math;
  const GLAZE = [0.94, 0.72, 0.3], BASE = [0.83, 0.58, 0.2], RIM = [0.97, 0.8, 0.42], SOIL = [0.23, 0.16, 0.11], INK = [0.28, 0.17, 0.1], BLUSH = [0.95, 0.5, 0.38];
  const GREEN = [[0.22, 0.5, 0.2], [0.28, 0.58, 0.24]], PALE = [0.62, 0.76, 0.34], STEM = [0.42, 0.56, 0.24];
  const POT = [[0, 0, BASE], [4.2, 0, BASE], [4.9, 0.5, BASE], [5.7, 2.6, GLAZE], [6.1, 5.4, GLAZE], [5.95, 8.4, RIM], [6.05, 9.9, RIM], [5.8, 10.3, RIM], [5.4, 10, RIM], [5.3, 9, SOIL], [2.6, 9.3, SOIL], [0, 9.4, SOIL]];
  // a leaf's outline: a heart, 1 long from where its stalk joins it to its tip
  const HEART = [[0, 0], [-0.13, -0.25], [0.08, -0.44], [0.4, -0.43], [0.72, -0.24], [1, 0], [0.72, 0.24], [0.4, 0.43], [0.08, 0.44], [-0.13, 0.25]];
  const THIN = 0.07, SNUG = 0.3; // half a leaf's thickness; how little it and its neighbours round into each other (sdf.js k)

  YS.pothos = ({ c, face, vines }) => {
    const green = [], F = () => YS.facets(), draw = []; // draw: what each piece adds to the one mesh
    // a leaf from p along d, its face toward n; pale: how many of its facets are splashed with cream
    const leaf = (p, d, n, size, pale = 0) => {
      const x = norm(d), y = norm(sub(n, mul(x, dot(n, x)))), z = cross(x, y), out = HEART.map(q => [q[0] * size, q[1] * size]);
      const frame = { o: p, x, y, z }, at = ([a, b], s) => add(p, add(add(mul(x, a), mul(z, b)), mul(y, s * THIN)));
      const xs = out.map(q => q[0]), wide = Math.max(...out.map(q => q[1])), lo = Math.min(...xs), hi = Math.max(...xs), mid = [(lo + hi) / 2, 0];
      green.push({ type: 'plate', F: frame, out, h: THIN, mid, half: [(hi - lo) / 2, wide], c: add(p, mul(x, mid[0])), k: SNUG });
      draw.push(G => {
        const m = [0.42 * size, 0];
        for (let i = 0; i < out.length; i++) {
          const a = out[i], b = out[(i + 1) % out.length], col = (i * 7 + green.length) % 10 < pale ? PALE : GREEN[a[1] + b[1] > 0 ? 1 : 0];
          for (const s of [-1, 1]) G.quad(at(m, s), at(a, s), at(b, s), at(b, s), mul(y, s), col);
          G.quad(at(a, -1), at(b, -1), at(b, 1), at(a, 1), sub(at([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], 0), at(m, 0)), PALE);
        }
      });
    };
    const stalk = (pts, r) => {
      const t = norm(sub(pts[pts.length - 1], pts[0])), side = norm(cross(t, Math.abs(t[1]) < 0.95 ? [0, 1, 0] : [0, 0, 1])), rs = pts.map((_, i) => r * (1 - 0.35 * i / (pts.length - 1)));
      const s = YS.tube({ pts, rs, side, cols: [STEM], sides: 5 }), mesh = s.facets;
      s.k = SNUG; green.push(s); draw.push(G => { for (const f of mesh()) G.put(f.col, ...f.tris); });
    };

    // the bush: long stalks arching out of the soil, a leaf at the end of each: [angle, how far out, how high, leaf size]
    const soil = add(c, [0, 9.2, 0]);
    [[0.3, 4, 8, 5.2], [1.35, 6, 9.5, 6], [2.25, 7, 7, 6.4], [3.1, 7.4, 9, 6.8], [3.95, 7, 6.4, 6.2], [4.9, 6.2, 9, 6], [5.7, 4.4, 7.4, 5.2], [2.75, 3.6, 13.5, 6.2], [3.75, 3.4, 15.2, 5.8], [4.6, 3, 12.6, 5.4], [1.7, 3, 13, 5.4]].forEach(([a, r, h, size], i) => {
      const w = [Math.cos(a), 0, Math.sin(a)], end = add(soil, add(mul(w, r), [0, h, 0]));
      stalk([add(soil, add(mul(w, 0.8 + (i % 3) * 0.7), [0, -0.2, 0])), add(soil, add(mul(w, r * 0.42), [0, h * 0.5, 0])), add(soil, add(mul(w, r * 0.72), [0, h * 0.88, 0])), end], 0.22);
      const droop = -0.35 - 0.12 * (i % 3); leaf(end, add(w, [0, droop, 0]), add([0, 1, 0], mul(w, 0.35)), size, i % 4 === 1 ? 3 : i % 3 === 0 ? 1 : 0);
    });
    // the vines: a leaf to one side, then the other, all the way down
    for (const { pts, from, leaf: size, every = 4.2 } of vines) {
      stalk(pts, 0.24);
      let gone = 0, n = 0;
      for (let i = from; i + 1 < pts.length; i++) {
        const L = len(sub(pts[i + 1], pts[i])), t = norm(sub(pts[i + 1], pts[i]));
        for (; gone < L; gone += every, n++) {
          const p = lerp(pts[i], pts[i + 1], gone / L), room = [-1, 0, 0], across = norm(cross(room, t)), s = n % 2 ? 1 : -1;
          leaf(add(p, mul(across, 0.3 * s)), add(add(mul(across, s), mul(t, 0.75)), mul(room, 0.25)), add(room, [0, 0.45, 0]), size * (1 - 0.03 * n), n % 5 === 2 ? 2 : 0);
        }
        gone -= L;
      }
      leaf(pts[pts.length - 1], add(sub(pts[pts.length - 1], pts[pts.length - 2]), [-0.3, 0, 0]), [-1, 0.4, 0], size * 0.6);
    }
    const none = () => []; for (const s of green) s.facets = none;
    green[0].facets = () => { const G = F(); for (const f of draw) f(G); return G.list(); };
    for (const s of green) s.o = { spec: 0.35 };

    // the pot's smile: two happy closed eyes, a mouth and pink cheeks, painted on (drawn just proud of the glaze)
    const wide = y => { for (let i = 1; i < POT.length; i++) if (y <= POT[i][1]) { const [r0, y0] = POT[i - 1], [r1, y1] = POT[i]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0 || 1); } return 0; };
    const on = (u, y, up = 0.04) => { const a = face + u / 6; return add(c, [Math.cos(a) * (wide(y) + up), y, Math.sin(a) * (wide(y) + up)]); }; // u: cm round it from the middle of the face
    const smile = { type: 'mesh', o: { spec: 0.3 }, facets() {
      const G = F();
      const arc = (u, y, w, h, thick) => { const N = 8, pt = (i, o) => { const k = i / N * 2 - 1; return on(u + k * w, y + h * (1 - k * k) + o); }; for (let i = 0; i < N; i++) G.quad(pt(i, -thick), pt(i + 1, -thick), pt(i + 1, thick), pt(i, thick), [Math.cos(face), 0, Math.sin(face)], INK); };
      arc(-1.9, 5.5, 0.75, 0.6, 0.15); arc(1.9, 5.5, 0.75, 0.6, 0.15); arc(0, 4.75, 0.95, -0.75, 0.15);
      for (const u of [-3, 3]) for (let i = 0; i < 8; i++) { const q = j => on(u + 0.62 * Math.cos(j / 4 * Math.PI), 4.5 + 0.42 * Math.sin(j / 4 * Math.PI)); G.quad(on(u, 4.5), q(i), q(i + 1), q(i + 1), [Math.cos(face), 0, Math.sin(face)], BLUSH); }
      return G.list();
    } };
    const turnTo = 48; // sides: enough that the face, drawn on the true curve, sits flat on them
    return { solids: [YS.lathe({ c, sides: turnTo, prof: POT, o: { spec: 0.7 } }), ...green], decor: [smile] };
  };
})(globalThis.YS = globalThis.YS || {});

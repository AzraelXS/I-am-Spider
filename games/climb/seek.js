// climb · seek: hide and seek, for two or more playing together. One spider is the finder: it counts with its eyes shut
// while the others hide, then has to find them, and finding is looking: its big front eyes on the hidden spider, nothing
// solid in between (clear acrylic is see-through), near enough, for a moment. Just what the eye view shows.
//   const H = YS.HideSeek(match, me, crew, { name, news(kind, who) })     H.tick(dt) each frame
//   H.start(id: who finds)  H.stop()     H.on, H.role ('finder', 'hider', 'found', 'watch' or null), H.blind, H.seeking, H.pinned
//   H.look: how far along spotting someone is, 0..1     H.show(senses): adds who it sees to an eye view
// The server (server.py: Live) keeps the game: who finds, who is found, the time. While the finder counts it isn't sent
// where anyone is, so there is nothing to peek at; and it checks each find against where both spiders last were.
// Until they are found, nobody's name shows (crew.secret).
(function (YS) {
  const S = YS.SEEK = { RANGE: 100, HOLD: 0.6, HINT: 60, FIRST: 90 }; // cm; seconds of looking; a hint every so often (s), the first after FIRST
  YS.HideSeek = function (match, me, crew, on = {}) {
    const say = on.news || (() => {}), held = new Map(), asked = new Map();
    let G = null, until = 0, began = 0, hint = '', hintN = 0, saw = [];
    const now = () => performance.now() / 1000, id = () => crew.net && crew.net.open ? crew.net.id : null;
    const nameOf = i => i === id() ? on.name || 'You' : (crew.net && crew.net.peers.get(i) || {}).name || 'Someone';
    const H = {
      look: 0, nameOf, left: () => Math.max(0, until - now()),
      get on() { return !!G; }, get game() { return G; }, get hint() { return hint; },
      get role() { return !G ? null : G.seeker === id() ? 'finder' : !G.hiders.includes(id()) ? 'watch' : G.found.includes(id()) ? 'found' : 'hider'; },
      get blind() { return !!G && G.phase === 'hide' && H.role === 'finder'; },
      get seeking() { return !!G && G.phase === 'seek' && H.role === 'finder'; },
      get pinned() { return !!G && G.phase === 'seek' && H.role === 'hider'; }, // (no jumping to another room once the finder is looking)
      get hidden() { return G ? G.hiders.filter(i => !G.found.includes(i)) : []; },
      // everyone who can play: [{id, name}], this page's own first (robots sit it out)
      players: () => id() === null ? [] : [{ id: id(), name: on.name || 'You' }, ...[...crew.net.peers.values()].filter(p => !p.bot && p.id !== id()).map(p => ({ id: p.id, name: p.name }))],
      start(by) { crew.net.send({ t: 'seek', by }); },
      stop() { crew.net.send({ t: 'seek', stop: 1 }); },
      tick(dt) {
        H.look = 0; saw = [];
        if (!H.seeking) { held.clear(); return; }
        const t = now(), hide = H.hidden;
        for (const o of crew.others()) {
          const s = YS.SpiderSenses.sees(match, me, o.c.p);
          if (s) saw.push({ kind: 'spider', yaw: s.yaw, pitch: s.pitch, dist: s.dist, moving: Math.hypot(...o.c.v) > YS.SENSES.MOVE_MIN, stuck: false });
          if (!hide.includes(o.id)) continue; // (found already: only to show)
          const h = Math.max(0, Math.min(S.HOLD, (held.get(o.id) || 0) + (s && s.dist <= S.RANGE ? dt : -2 * dt)));
          held.set(o.id, h); H.look = Math.max(H.look, h / S.HOLD);
          if (h >= S.HOLD && !(t - asked.get(o.id) < 1)) { asked.set(o.id, t); crew.net.send({ t: 'found', id: o.id }); } // (again, if no answer comes)
        }
        // stuck? which room somebody is in
        const n = t - began < S.FIRST ? 0 : 1 + Math.floor((t - began - S.FIRST) / S.HINT), rooms = match.place.air.rooms;
        if (n > hintN && rooms) {
          hintN = n;
          const at = [...new Set(crew.others().filter(o => hide.includes(o.id)).map(o => rooms[YS.roomOf(match.place.air, o.c.p)].name))];
          if (at.length) { hint = at.join(', '); say('hint', hint); }
        }
      },
      show(s) { const far = s.front.filter(f => f.kind !== 'spider' || !saw.some(q => Math.abs(q.dist - f.dist) < 0.5 && Math.abs(q.yaw - f.yaw) < 0.02)); s.front = [...far, ...saw]; return s; },
    };
    crew.secret = i => !!G && !G.found.includes(i);
    crew.onGame = m => {
      if (!m || (m.phase !== 'hide' && m.phase !== 'seek')) {
        const was = G, role = H.role; G = null; held.clear(); hint = '';
        if (m && m.why === 'few') say('few'); else if (was) say('over', { why: m ? m.why : 'lost', role, was, next: m && m.next });
        return;
      }
      const was = G; G = { phase: m.phase, seeker: m.seeker, hiders: m.hiders || [], found: m.found || [] }; until = now() + (+m.left || 0);
      if (!was || was.phase !== G.phase) {
        if (G.phase === 'hide') { hint = ''; hintN = 0; asked.clear(); if (H.blind) crew.forget(); }
        else began = now();
        say(G.phase, H.role);
      }
      for (const i of G.found) if (was && !was.found.includes(i)) say('found', i);
    };
    return H;
  };
})(globalThis.YS = globalThis.YS || {});

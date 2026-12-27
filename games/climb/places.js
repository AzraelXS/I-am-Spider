// climb · places: the levels of the game ("places" in the code: a level is what the robot gym calls its practice steps).
//   YS.PLACES[id]      every place, by id: a place's file adds itself (kitchen.js)
//   YS.roomOf(air, p)  which of a place's rooms p is in (or nearest): an index into air.rooms, or 0
//   YS.roomsOf(air)    its rooms and doorways as the renderer wants them (gfx.js g.rooms), or null
//   YS.steps(air, i, j)  how many doorways from room i to room j (Infinity: no way)
//   YS.way(air, i, j)  the doors to go through, in order: [{door, from: which side of it (0 or 1)}, ...], or null
//   YS.place(id)       the place called that; the kitchen when there's no such one, or none is asked for
// A place is plain data. What it must have:
//   id, name           'kitchen': in links, rooms and recordings; and in words ("The kitchen is full!")
//   solids, decor      what spiders climb (sdf.js shapes) and what is only drawn
//   start, spot        where spiders begin (each in its own spot along x), and in words ("Back on the counter")
//   starts             (may have) places to pick from: [{id, name, about, spot, on ('on'), at: a point, or slots: [one for each
//                      spider, ...]}, ...]. A match that isn't told which begins at `start`
//   air                where flies fly: {min, max, mid (somewhere always clear), top (no landing above this)}. A place of
//                      several rooms has {rooms: [one of those each, with a name], doors: [{rooms: [i, j], at: [a point
//                      just inside each], hole}], flies: how many}. So that what walls hide isn't drawn, each room also has a
//                      cell: {min, max} (and dim: true if no sun ever gets in), its box out to the middle of the walls it shares and past its outer ones, and each
//                      door a hole: {axis: 0 (through a wall across x) or 2 (z), at: [from, to] along that, across: [from, to]
//                      along the other, y: [from, to]}. Any number of rooms and doors, all on one floor
//   lures              places flies are drawn to (flies.js), or []
//   sun, haze          the way the sunlight goes, and the air: {fog, fogK} (gfx.js)
// What it may have (match.js, scene.js and the rest do without any it hasn't):
//   windows            [{min, max}, ...]: the holes in the walls along z the sun comes in by; without any, no wall lets it through
//   daylight           [point, ...]: what the little top eyes see as bright by day (senses.js)
//   sunMap             the size of the sun's wide shadow map (scene.js; 2048): a bigger place needs more to stay as sharp
//   hollows            [inside(p), ...]: hollow things no fly goes in, as no spider could pounce on it there
//   exits              [{inside(p), out}, ...]: things with one way out (an enclosure, tank.js; an open drawer; the sink), and a point just past it: for robots on
//                      their way to another room (roam.js)
//   spiky              [solid, ...]: those of the solids that send a spider that gets on them back to the start
//   fan + lamp + bulb  the ceiling fan, its light, pull chains and wall switch: one fixture, all or none (fan.js, lamp.js)
//   lantern            a second light, always on: {p, c, reach, cone, simple, half, far} (scene.js; gfx.js g.lamp2). Only drawn: robots
//                      don't sense it as a light
//   roomLamps          [one for a room, ...]: the same and room: which (it has to be a dim one; it lights nothing outside it)
//   mirrors            [{c, n, x, y}, ...]: flat mirrors (gfx.js g.mirror)
//   air.bowls          [{p, n}, ...]: feeding cups: new flies are often put in one (flies.js)
//   cooker             a hob, its rings (solids with o.burner) and its switch (cooker.js)
//   kettle             needs the cooker: it fires spiders out while the hob is on (kettle.js, match.js)
//   mug                a coffee bath (mug.js)
(function (YS) {
  const HOME = 'kitchen';
  YS.PLACES = Object.create(null); // (no prototype: ids come from links)
  YS.roomOf = (air, p) => {
    let best = 0, bd = Infinity;
    (air.rooms || []).forEach((r, i) => { const d = Math.hypot(...p.map((v, a) => Math.max(r.min[a] - v, v - r.max[a], 0))); if (d < bd) { bd = d; best = i; } });
    return best;
  };
  YS.roomsOf = air => {
    const { rooms, doors } = air;
    return rooms && doors && rooms.every(r => r.cell) && doors.every(d => d.hole) ? { cells: rooms.map(r => r.cell), doors: doors.map(d => ({ rooms: d.rooms, ...d.hole })) } : null;
  };
  YS.way = (air, i, j) => { // (breadth first: the fewest doorways)
    const from = { [i]: [] }, list = [i];
    for (const r of list) {
      if (r === j) return from[r];
      for (const door of air.doors || []) { const a = door.rooms.indexOf(r), to = door.rooms[1 - a]; if (a >= 0 && !from[to]) { from[to] = [...from[r], { door, from: a }]; list.push(to); } }
    }
    return null;
  };
  const far = new WeakMap(); // (asked every time a fly makes up its mind: worked out once)
  YS.steps = (air, i, j) => {
    if (!far.has(air)) far.set(air, air.rooms.map((_, a) => air.rooms.map((_, b) => { const w = YS.way(air, a, b); return w ? w.length : Infinity; })));
    return far.get(air)[i][j];
  };
  YS.place = id => YS.PLACES[id] || YS.PLACES[HOME];
})(globalThis.YS = globalThis.YS || {});

// climb · places: the levels of the game ("places" in the code: a level is what the robot gym calls its practice steps).
//   YS.PLACES[id]      every place, by id: a place's file adds itself (kitchen.js)
//   YS.roomOf(air, p)  which of a place's rooms p is in (or nearest): an index into air.rooms, or 0
//   YS.place(id)       the place called that; the kitchen when there's no such one, or none is asked for
// A place is plain data. What it must have:
//   id, name           'kitchen': in links, rooms and recordings; and in words ("The kitchen is full!")
//   solids, decor      what spiders climb (sdf.js shapes) and what is only drawn
//   start, spot        where spiders begin (each in its own spot along x), and in words ("Back on the counter")
//   air                where flies fly: {min, max, mid (somewhere always clear), top (no landing above this)}. A place of
//                      several rooms has {rooms: [one of those each, with a name], doors: [{rooms: [i, j], at: [a point
//                      just inside each]}], flies: how many}
//   lures              places flies are drawn to (flies.js), or []
//   sun, haze          the way the sunlight goes, and the air: {fog, fogK} (gfx.js)
// What it may have (match.js, scene.js and the rest do without any it hasn't):
//   windows            [{min, max}, ...]: the holes in the walls along z the sun comes in by; without any, no wall lets it through
//   daylight           [point, ...]: what the little top eyes see as bright by day (senses.js)
//   sunMap             the size of the sun's wide shadow map (scene.js; 2048): a bigger place needs more to stay as sharp
//   hollows            [inside(p), ...]: hollow things no fly goes in, as no spider could pounce on it there
//   spiky              [solid, ...]: those of the solids that send a spider that gets on them back to the start
//   fan + lamp + bulb  the ceiling fan, its light, pull chains and wall switch: one fixture, all or none (fan.js, lamp.js)
//   lantern            a second light, always on: {p, c, reach, cone, simple, half, far} (scene.js; gfx.js g.lamp2). Only drawn: robots
//                      don't sense it as a light
//   wall               a wall across x between two rooms, and its doorway (gfx.js g.wall): what it hides isn't drawn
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
  YS.place = id => YS.PLACES[id] || YS.PLACES[HOME];
})(globalThis.YS = globalThis.YS || {});

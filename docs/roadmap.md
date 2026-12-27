# Roadmap

Where this is going: you are a jumping spider in a house at its real size. Everything can be climbed. It is good
alone, better with friends, and there are always robot spiders with brains of their own.

## Now: the house, two rooms so far

The game opens in the house: the kitchen and, since 2026-12-26, a living room (sofa, television, bookcase, piano, coffee
table) through an open doorway, in one world with nothing to load (`games/climb/house.js`). The kitchen came first:

Copied from the Yeet Spider Arcade's Fly hunt on 2026-12-26: the climbing spider, silk, flies, fan, cooker, kettle and
the rest; accounts and shared rooms (up to 8 spiders); the robot gym; and Noodle, the built-in brain.

## Done: room for more than one level

Since 2026-12-26 the kitchen is one *place* of many (`games/climb/places.js`; ENGINE.md says how to add one). A place
brings whichever gadgets it likes, each has its own multiplayer room, and recordings say where they were made. The
kitchen was checked to play exactly as before: 6000 frames of the replay, every practice level, and each gadget.

Still to do, when there is a second place to do it for:

- A way to pick a place (the Play menu), a hint that fits it, and a best score for each.
- Rooms with a code to share with friends. (Now everyone in the same place is in one room.)
- A third room: the renderer knows one wall with one doorway (`g.wall`), so give it a list of them before (or with) the next room.
  Else the new room is drawn from everywhere. Shadows of still things are painted once and kept, so furniture costs little; what
  moves in the light costs most, and the shadow maps' memory (four big ones) grows with each room that has its own lamp.
- Lights: the renderer has two lamps, the kitchen's and the living room's lantern (always on). A third room's needs a way to
  pick which two are drawn. The lantern has no switch, and the robots' light sense doesn't know it.
- Robots in the house follow their person through the doorway by an instinct (`games/climb/roam.js`), from all 27 spots
  tried, scripted and Noodle alike, in 20 to 100 s. They don't change rooms by themselves, and only know one doorway's way.

## Then: the places

| Place | What it adds |
|---|---|
| The rest of the house | More rooms joined by doorways, gaps under doors, vents and pipes: load or draw only what is near |
| The garage | Clutter, a car to climb, tools, dark corners |
| The front yard | No walls or ceiling: ground that isn't flat, plants, wind, weather, and things that hunt spiders |

The yard is the big technical step: the sunlight (now only through one window), the flies' wandering and the
camera all assume a closed room.

## Robot brains, all along

- There are two Noodles in `brains/`. `Noodle.json` (28 million practice steps) is built into the game. `Noodle-long.json`
  is the same brain after 98 million, through the two newest practice levels. In the whole kitchen the *shorter* one
  hunts better: 1.10 flies a minute against 0.86 (standard errors 0.09 and 0.07, the same 60 hunts each, 2026-12-26;
  the scripted robot: 0.95 over 24). Find out why before training longer. Open either in the gym (Advanced, "Open a
  brain file") to carry on from it.
- Noodle knows one room. Each new place gets its own practice levels in `env.js`, added after the old ones, and a
  bench of Noodle in the kitchen to check that learning the new place hasn't cost it the old one.
- Brains see through spider senses, not coordinates, so what they know should carry over in part. Measure that on the
  first new room before training on it.
- Gadget switches (`light`, `fan`) are fixed outputs of a brain. New places need a general "use what's in front of me".

Older plan, already built: [ai-player-plan.md](ai-player-plan.md).

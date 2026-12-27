# Roadmap

Where this is going: you are a jumping spider in a house at its real size. Everything can be climbed. It is good
alone, better with friends, and there are always robot spiders with brains of their own.

## Now: the house, four rooms so far

The game opens in the house: the kitchen and, since 2026-12-26, a living room (sofa, television, bookcase, piano, coffee
table) through an open doorway, in one world with nothing to load (`games/climb/house.js`).
Then a bedroom (`bedroom.js`): a mirror-backed dresser with four spider enclosures under an LED lamp, one of them where you can wake up,
in a toadstool hut. Behind the bedroom, since 2026-12-27, a bathroom (`bathroom.js`): a bath to wake up in beside a rubber duck, a toilet, a washbasin under a
mirrored cabinet, a towel rail to climb, a washing machine. Its taps are dry too. The Start button picks the room. The house's kitchen has
a sink, a dishwasher and a pedal bin too (`washing.js`); the robots' practice kitchen doesn't. The kitchen came first:

Copied from the Yeet Spider Arcade's Fly hunt on 2026-12-26: the climbing spider, silk, flies, fan, cooker, kettle and
the rest; accounts and shared rooms (up to 8 spiders); the robot gym; and Noodle, the built-in brain.

## Done: room for more than one level

Since 2026-12-26 the kitchen is one *place* of many (`games/climb/places.js`; ENGINE.md says how to add one). A place
brings whichever gadgets it likes, each has its own multiplayer room, and recordings say where they were made. The
kitchen was checked to play exactly as before: 6000 frames of the replay, every practice level, and each gadget.

Still to do, when there is a second place to do it for:

- A way to pick a place (the Play menu), a hint that fits it, and a best score for each.
- Rooms with a code to share with friends. (Now everyone in the same place is in one room.)
- Another room: give it a `cell` and its doorway a `hole` in the place's `air` (places.js) and the rest follows: what walls hide,
  where lamplight goes, robots following from any room, flies. (Tried in a made-up house of five rooms in a loop, 2026-12-26.)
  Shadows of still things are painted once and kept; what moves in the light costs most, and each lamp's shadow map takes memory.
- Lights: each pixel gets two lamps, the first picked by its room (the kitchen's, the bedroom's LED or the bathroom's globe), the second the living room's
  lantern. The LED and the globe light nothing outside their own rooms. None of the three has a switch, and the robots' light sense doesn't know them.
- Speed: a slow moment is usually the climbing map (`sdf.js`) or the shadows of what moves. In Firefox on a fast PC two robots cost
  about 2.5 ms a frame, most of it their shadows (each spider is some 100 pieces, drawn again for every lamp).
- Robots in the house follow their person through the doorway by an instinct (`games/climb/roam.js`), from all 27 spots
  tried, scripted and Noodle alike, in 20 to 100 s. They don't change rooms by themselves.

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

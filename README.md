# I am Spider

You are a 1.3 cm jumping spider in a real-sized house. Climb anything, leap, dangle from your own silk, and hunt
robot flies, alone, with robot spiders that learned to hunt by themselves, or with other people.

![A robot spider's neural network deciding to sneak up on a fly](docs/screenshots/12-brain-piloting-a-robot-buddy.jpg)

So far there are four rooms, a kitchen, a living room, a bedroom and a bathroom, and you pick which one you wake up in. The rest of the house, a garage and a front yard are planned: see
[docs/roadmap.md](docs/roadmap.md).

## Running it

You only need Python 3 (no other packages):

```
python3 server.py
```

Then open http://localhost:8010. Everyone who opens the game from the same server shares it. Opening
`play/index.html` straight from disk works too, for playing alone.

**iPhones and iPads** (iOS 27 on) run plain `http://` pages many times slower. Start the server with `--https 8443` too (this needs
`openssl`) and open `https://<this computer's address>:8443` on them. They warn about the certificate, which the server made itself.

## Hide and seek

With two or more people in the house, press **Hide & seek** and pick who finds. Everybody else gets a minute to hide. Then the
finder has five minutes to spot them all by looking right at them, from no more than a metre away.

## Controls

| | Keyboard and mouse | Touch | Controller |
|---|---|---|---|
| Walk | WASD (Shift: sneak) | left thumb (gently: sneak) | left stick (gently: sneak) |
| Look | click, then the mouse (Esc frees it) | right thumb | right stick |
| Leap; hold to aim | Space or click; mouse up or down for how far | Leap; push up or down for how far | A or RT; right stick for how far |
| Glue a safety line, or fix it as a web | E | Web | X or RB |
| Snip the line or a strand | X | Snip | B or LB |
| Uppies; hold to wave | Q | Uppies | Y |
| Lamp, fan, hob from anywhere | L, F, O | Remote | D-pad up, right, down |
| See what a spider's eyes see | V | Eyes | LT |
| Bring a robot | B | Robot | |
| Your robot: drive, treat, send home, see its brain | G, T, H, N | Drive, Treat, Home, Brain | |
| Back to the start; sound | R; M | Reset; Sound | View; Menu |

Things to try: hang off a fan blade on a safety line, then switch the fan on. Crawl into the kettle and switch the hob on.
Grab one of the two chains under the lamp and dangle.

[ENGINE.md](ENGINE.md) explains how the code is laid out. The engine, server and robot brains grew up in the
[Yeet Spider Arcade](https://github.com/AzraelXS/yeet-spider-arcade).

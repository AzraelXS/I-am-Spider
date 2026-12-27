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

[ENGINE.md](ENGINE.md) explains how the code is laid out. The engine, server and robot brains grew up in the
[Yeet Spider Arcade](https://github.com/AzraelXS/yeet-spider-arcade).

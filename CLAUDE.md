# I am Spider

A standalone game inspired by "I Am Cat", but you are a jumping spider: multiplayer-ready, never multiplayer-only.
Kitchen, living room, bedroom and bathroom so far, then the whole house, a garage and a front yard (`docs/roadmap.md`). Robot spiders with learned
brains are a lasting part of it, trained as the game grows.

The code began as a copy of `~/Desktop/yeet-spider-arcade` (2026-12-26). That project is separate and still played:
don't edit it from here, and don't expect fixes to cross over by themselves. File names were kept so fixes can be ported.

## The one rule: edit sources, then build

The pages in `play/` (`index.html` is the front door) are **built output**. Do not edit them.
The code lives in `engine/` (shared by every page) and `games/<name>/` (one folder per page; `games/climb` is the game).

```
python3 build.py            # after any change to engine/ or games/
python3 build.py --check    # before committing: fails if a built page is stale
```

Commit the sources and the rebuilt `play/` files together. Save things with `YS.store`, not `localStorage`
(so they reach the player's saves on the server, `server.py`). See `ENGINE.md` for the layout and APIs.

## Testing

There is no node here; the browser is the test runner. Every page exposes the engine as the global `YS`.
Seed `Math.random` for repeatable runs. A refactor of the climb game should replay bit for bit: build the old and new
pages and run `tools/harness.py compare OLD.html NEW.html` (end of ENGINE.md's fly hunt section).

The arcade's server runs on port 8000 on this machine; this game uses 8010 and its own cookie, so both can run at once.
Test servers: another port, and a `--db` outside `data/`.

## Robot brains

Changing what a spider senses or can do can break every trained brain. New senses go at the end of the vector with an
entry in `hunter.js`'s `UPGRADES`. After a change to the rules, bench Noodle in the gym (`play/trainer.html`) before and after.

# YS engine

(Started as a copy of the Yeet Spider Arcade's, 2026-12-26: "the arcade" below means that project.)

A tiny, dependency-free engine for low-poly games starring a spider. Every page is
**built into one self-contained HTML file** (no server, no downloads), so each page can be opened straight
from disk or published as a single page. The shared code lives in one place, so a change to the spider, a
hat or the physics reaches every game on the next build.

## Layout

```
engine/              shared code, stitched into every game in the order listed in build.json
  math.js            vectors, column-major 4x4 matrices, model/inFrame/seg/ball helpers
  world.js           YS.World: Verlet particles, constraints, box colliders, kinematic face colliders, grab, interpolation
  spider.js          YS.Spider: the creature (poses, gait, tone/stun, self-righting, wander, vision + obstacle avoidance, climbing, goTo, lookAt, launch)
  web.js             YS.Web: springy polar net pinned at the rim; anything landing on it sinks in and bounces
  prop.js            YS.Prop: small rigid objects (snacks...) to grab, throw, carry kinematically, hide
  gfx.js             YS.Gfx: raw WebGL1 renderer, generated meshes, paint finishes + env cube map, palette, planar shadows, shadow maps, frustum culling, g.merge (still scenery glued together for the depth passes), g.batch (the same for the picture), g.rooms (what walls hide isn't drawn), decor rocks
  spiderView.js      YS.spiderShape (the jumping-spider body: boxy carapace stations, face, eyes, mouth, abdomen) and
                     YS.spiderMeshes (its lofted meshes); YS.spiderParts: the plain robot look (replaced by look.js below)
  camera.js          YS.Camera: smoothed follow rig, shake, project/ray/planePoint; YS.orbit helper
  input.js           YS.holdStill(el) (keeps iPad Safari's hold, menu and zoom gestures off a held control; stops its
                     clicks too), YS.Pointers (drag/tap/pinch/wheel; also stills the page's gestures), YS.ZoomSlider (touch zoom slider at the left edge: give Pointers
                     zoomRange [near, far] and a zoom(f) that returns the new distance), YS.FlickTracker (throw velocity)
  ui.js              YS.ui.toast / YS.ui.text, YS.loop
  fly.js             YS.flyParts: the fly model (the fly hunt's robot flies), with flapping wings
  store.js           YS.store: get/set/best for anything kept between visits; localStorage, or the picked player's data
                     on the home server (server.py); BESTS = the best scores the games keep
  picture.js         YS.picture: the picture settings (sharpness, shadows), their cog and menu; saved per screen size
  clothes.js         YS.clothes: shirts, shorts and pants cut to fit YS.spiderShape: the meshes, their patterns, and the leg holes
  look.js            YS.look: the outfit (colours, joints, chels, palps, hats, shirt, pants, leg hair, socks, shoes, face, web), saved + carried between pages;
                     replaces YS.spiderParts with the dressed spider and tints YS.Web
  wardrobe-link.js     "back to the wardrobe" link that carries the outfit, and the picture settings' cog beside it (used by every page but the wardrobe)
  net.js             YS.Net: playing together through server.py's /api/live (a room per place in a game, reconnects, host); "@net", used by the fly hunt
  base.css           shared look: palette, HUD, dock, buttons, toast, modal
games/<src>/         one folder per page
  template.html      the page's markup and its own CSS, with two slots: /*BASE_CSS*/ and /*SCRIPTS*/
  *.js               the game's own scripts (listed in build.json)
build.json           engine module order, and for each built page: its folder and scripts ("@name" = engine/name.js,
                     "../other/x.js" = another game's), optional "worker" scripts (text for Web Workers), and optional
                     "data" JSON files baked in as YS.data[name] (the Fly hunt's built-in brain: brains/Noodle.json)
build.py             the build
server.py            the game server: serves play/, player accounts (name + password) and their saved data in data/spider.db
deploy/              systemd user service for server.py (deploy/install.sh)
play/                BUILT OUTPUT: index.html (start here), climb.html (the kitchen), brains.html, trainer.html (the robot gym).
                     Committed so the game is playable straight from disk. Never edit these.
```

| page (in play/) | source | what it is |
|---|---|---|
| index.html | games/wardrobe | spider dress-up and the game's front door, My spiders shelf; log in / new player / my account (`players.js`, only when served by server.py) |
| climb.html | games/climb | Fly hunt, in centimetres and at real sizes: a 1.3 cm bold jumping spider (`YS.CLIMB.SIZE`; the game's distances, times and speeds follow it through `L`, `TAU` and `V`) in a real-sized kitchen (`kitchen.js`: solids to climb and drawn-only decor; a sugar cube is 1.6 cm, the counter 91): walk on anything (floor to wall to ceiling on distance fields, `sdf.js`), leap, a safety line that catches (after a 15 cm drop below the take-off, `T.CATCH`: a leap down at a fly lands on it), wraps edges and can be climbed, web strands to walk on (legs that feel one within 2.5 cm, walking along it where it leaves the surface, steer onto it) and trap flies with (`climber.js`); 'uppies' (front legs raised while aiming a leap, reaching ahead as it takes off; Q / the Uppies button / pad Y: tap for a random gesture, hold and move the mouse to work them, shown to the others too); robot flies in shiny paint that spook if you rush them (`flies.js`): they land where a spider can walk up and pounce (not upside down, not up by the ceiling; often near a spider, `NEAR_LAND`, so there is always something to hunt nearby), fly only to places they can see (`sdf.march`), give up on a goal they get no nearer to (`STUCK`), and are drawn to the window's sill and (while it is on) the lamp; a long fall with no line brings a tip that Reset (R) goes back up; a ceiling fan over the table with the lamp under it and a wall switch to walk into or leap onto (`fan.js`: blades that carry a spider round and fling it off when they spin too fast for its grip, cut silk they sweep through, bat flies away and blow down on whatever falls under them; L / F flip the switches); a cooker in the run of counter (`kitchen.js`: an oven at x −150..−90 with its black glass hob level with the worktop, four burner rings, a red kettle on one (it used to stand on the worktop by the toaster), a hood above) whose rings a lever on the hob's back panel lights (`cooker.js`, walk into it or land on it, O from the keyboard; off to start with): lit, they glow, a fly that touches one or flies in the 12 cm of hot air over it is burnt to a crisp (a puff of smoke, a blackened fly tumbling away, a sizzle; it comes back later like an eaten one), and a spider that steps on one yelps, hops off and is back at the start 0.7 s later; synthesized buzz that leads you to the nearest fly; game controller support (Gamepad API, with rumble); played together on the home server (`together.js`); robot spiders to hunt with, which see through spider senses and play through the same controls (`bots.js`, below) |
| brains.html | games/brains | Robot brains: a card for each of the player's kept Fly hunt brains (level, its curve, how it learned, how it did hunting with them, size), and "Which hunt was better?" (two 10 s clips, tap the better) |

## Workflow

```
python3 build.py            # rebuild every page
python3 build.py climb      # rebuild one page
python3 build.py --check    # fail if any built page is out of date with its sources
```

Edit `engine/` or `games/`, run the build, open `play/index.html`. Never edit the files in `play/` directly:
the next build overwrites them (each one starts with a comment saying so).

## Serving it (iPad and friends)

```
python3 server.py           # http://<this machine>:8010/ ; players and their saves in data/spider.db
deploy/install.sh           # or: run it at boot as a systemd user service (i-am-spider)
```

Pages still work straight from disk; served by `server.py`, the front page asks you to log in (name and
password, or make a new player) and each page arrives with that player's saved data in it (`window.YS_SERVER`). Games save through `YS.store` (never
`localStorage` directly) so that works everywhere. After a build the server serves the new pages at once.
A change to `server.py` itself only takes effect after a restart (`systemctl --user restart i-am-spider`).

### Players and logging in

Every player has a name and a password (at least 6 letters). The database (`data/spider.db`, SQLite) has
`players` (with an scrypt hash of the password), `sessions` (one per logged-in device, a year each: the cookie
`ias_session` holds a random token, the table only its SHA-256) and `data` (each player's `YS.store` keys). A new
game needs nothing for this: whoever is logged in is `YS.store.player` (null when nobody is), and `YS.store`
saves to them. The API, all JSON POSTs from the game's own pages: `/api/signup` {name, password, data},
`/api/login` {name, password}, `/api/logout`, `/api/password` {old, new} (logs out other devices), `/api/data`.
Six wrong passwords for one name (or 30 from one address) in five minutes and logging in waits; one address
can make 5 new players an hour. There is no list of players anywhere: you type your name (any capitals).

- A player from before passwords (none set yet) gets one from whoever logs in as them first, on the home network.
- Forgotten password: a player can have a grown-up's email (optional, at sign-up or under their name ▾; changing it
  needs their password; one email can be on several players). "Forgot your password?" (`/api/forgot` {name}, the
  same answer whoever it is, 3 an hour per name) sends a link, `/#reset=<token>`, that works once for an hour
  (`resets` table, hashed like sessions); the page takes it out of the address and asks for a new password
  (`/api/reset` {token, password}), which logs out every other device and logs this one in.
  Mail settings live in `data/mail.json` (out of git; copy `deploy/mail.example.json`: `url` is the server's address
  for the links, `smtp` the provider; Gmail needs an app password). Check them with
  `python3 server.py --test-mail you@example.com`. With no mail set up, or no email on the player, the link goes to
  the server log (`journalctl --user -u i-am-spider`) for a grown-up to pass on.
  By hand: `python3 server.py --reset-password NAME` on the server (it asks for the new one).
- **Opening it to the internet**: put it behind HTTPS (Caddy, nginx, a Cloudflare tunnel) and run it with
  `--public`. Then players without a password can't be claimed, the cookie is `Secure` (HTTPS only), and the
  address behind the proxy counts for the limits. Set `url` in `data/mail.json` to the https:// address: on the
  internet, links are never made from the address a request claims. `--max-players` changes the limit of 1000. Never put it on the internet over plain HTTP: passwords would travel in
  the clear.

## Playing together

Served by `server.py`, everyone who opens the fly hunt in the same place (level) is in there together (up to 8). `engine/net.js` opens a
WebSocket to `/api/live?game=climb&place=kitchen` (a room for each place; the server's own small WebSocket, still standard library only); the server
passes messages on and keeps the room's web strands for whoever comes in later, until everyone has left.
`games/climb/together.js` does the game's side:

- **Spiders**: each page sends its spider's body (`Climber.snap()`: position, up, heading, velocity, state, line) 20
  times a second. The others are shown 0.12 s late, smoothly between messages, with their own outfit and name tag;
  their legs step on this side (`Climber.puppet`).
- **Webs**: every strand has an id and its maker's web colour (`mine` marks this page's). Any strand can be walked on,
  trap flies, and be snipped by anyone. Reset only takes back your own.
- **Climbing on each other**: every other spider is two capsules (head, abdomen) in the climb field (`sdf.bodies`,
  `Climber.shapes`), so walking into a friend takes you up onto their back, and a leap can land there. A spider
  standing on another is carried along with it (`Climber.carry`, from the carrier's last frame to this one), through
  turns and leaps. The rider sends where it is in the carrier's own frame (`on`, `lp`...), so every page shows it on
  the carrier as that page shows the carrier. A spider standing still only climbs one that is under it, so a climber
  doesn't shove it about, and nobody stands on their own rider.
- **Flies**: one page is the host (the earliest one still looking at its page) and runs them (`flies.update` with every
  spider scaring them), sending `flies.snap()` 10 times a second. The others glide after that (`follow`/`mirror`) and
  claim what their spider catches (`eat` -> `flies.claim`); each page counts its own catches. When the host leaves or
  goes to the background, the next page takes over (`flies.adopt`).
- **The fan**: the switches are everyone's (`{t: 'fan', light, spin}` from whoever flips one); the host also sends where
  the blades are (`fan.snap()`, with the flies) and the others ease toward it (`fan.follow`). A spider riding the fan
  sends `on: 'fan'` and where it is in the fan's own frame, like a rider on another spider. A strand glued to the fan
  carries its ends in that frame too (`fa`, `fb`), so it turns with every page's fan; only its maker removes it when the
  blades cut it.
- **Hide and seek** (`seek.js`; the button in the dock): two or more people, robots sit out. The server is the referee
  (`Live._seek` and on: `{t: 'seek', by}` starts, `{t: 'seek', stop}` ends, `{t: 'game', phase, seeker, hiders, found, left}` is its news):
  a minute to hide (`SEEK_HIDE`), five to find (`SEEK_FIND`). While the finder counts it isn't sent anyone's `s`, so its page has
  nothing to peek at. Finding is looking: the finder's front eyes (`SpiderSenses.sees`, 15 degrees round where its body looks, nothing solid
  in between) on a hider within `YS.SEEK.RANGE` for `HOLD` seconds; it says `{t: 'found', id}` and the server checks both spiders' last
  places. Names stay hidden till then (`crew.secret`). A new way to show where a spider is must ask `crew.secret` too.
- **The pull chains**: a spider on one sends `on: 'cord0'` or `'cord1'` in the same way, and whoever holds one (or hangs from
  it) sends how it swings (`cd: [which, where its pull is, how fast]`), which the others ease toward (`cords.follow`).
- **The cooker**: its switch is everyone's too, riding on the fan's messages (`hob: true/false`, so the server needs no
  new message type). Flies are crisped where they are run (alone, or the host), and the host sends where each was
  (`cr: [[x, y, z]]`) for the others to see the smoke. Each page sends its own spiders back from a hot ring,
  and fires its own out of the kettle; the cloud of steam shows on the others' pages when they see it leave the spout.

Opened from disk, `YS.Net` returns null and the game plays alone. To try it on one machine, open the game in two
browsers (or `127.0.0.1` in one and `localhost` in the other, so they can be different players); one browser pane only
runs the page in front, so two tabs of the same window don't both play.

## The fly hunt's insides: match, drivers, senses, robots

`games/climb/` keeps the rules apart from the screen, so a robot (or, later, a trainer with no page at all) plays
exactly the game a person does:

- **The kettle** (kettle.js, `place.kettle`): hollow, its lid slid half off, its spout a real tunnel: a `kettle` shape in
  sdf.js, one pair of solids carved out of another, with the drawn surfaces cut to match. With the hob on it steams
  (`cooker.boil`), and a spider inside (`kettle.inside(p)`) has `COOKER.WARM` seconds to get out before the steam drives
  it up the spout and fires it over the room onto the table (match.js `boiled`; a driver's `blast`; it feels `'steamy'`,
  then `'blast'`). Move the kettle, the hood or the table and `COOKER.SHOOT` and the kettle's `to` want aiming again.
- **The fan** (fan.js; its rod, canopy and motor's outline are in kitchen.js): in a real one's proportions, on a short
  rod under the ceiling. `HUB` moves all of it, lamp and chains too (but not the lamp's fly lure, in kitchen.js, or
  `LAMP.reach` in scene.js). Its blades and their irons are `plate`s: an outline with a thickness, in a frame that turns.
- **The houseplant** (plant.js; where it stands and how its vines run are in kitchen.js): each leaf is a `plate` and each
  stem or vine a `tube`, so spiders can climb all of it, but it is drawn as one mesh. The long vine is a ladder between
  the high shelf and the one with the radio.
- **The toaster** (toaster.js): `plate`s standing on end, one outline with the slots cut into the middle one, and `r` to
  round its ends. Its front slot is hollow, a place to hide; the toast fills the back one so nothing gets stuck beside it.
- **The lamp and its pull chains** (lamp.js, `place.lamp`, `match.cords` = `fan.cords`): under the fan's housing, a frosted
  glass bowl hung just below it, open at the top (`lamp.inside(p)`), drawn last and see-through (`S.glass(fan)`), so a spider in it shows as a shadow. The
  room still has one lamp light (`place.bulb`). A chain hangs from each side of the housing, yellow for the light and blue
  for the fan: a stiff pendulum of two moving solids (`chain`, `pull`), drawn in its own frame (a shape's `frame`). A
  spider on one is carried (`climber.cord`), pushes it about by walking, and swings it by landing; silk glued to one goes
  with it. A tug (`cords.felt`: landing on it, climbing down onto its pull, being caught by a line glued to it) flips its switch.
- **Places** (places.js): the game's levels. (In the code a level is a *place*: "level" is what the robot gym calls its
  practice steps.) `YS.PLACES[id]` is plain data, `YS.place(id)` finds one (the kitchen, if there's no such), and
  `?place=<id>` on the page picks it (without: the house). The top of places.js lists what a place must have (solids, a start, where flies
  fly, the light) and what it may have: spiky solids, the fan with its lamp, the cooker, the kettle, the mug. The one being played is
  `match.place`; `match.fan`, `match.cords` and `match.cooker` are null where there is none, so anything using them
  checks, and `match.switches()` says which switches there are. **To add a place**: a file like kitchen.js that sets `YS.PLACES.<id>`,
  listed after places.js everywhere kitchen.js is in build.json; its id in `LIVE_GAMES` in server.py (restart it);
  and a link to `climb.html?place=<id>`.
- **house.js** `YS.PLACES.house`, what `climb.html` opens: the kitchen's own solids with a sink, dishwasher and bin put in (washing.js; `run` in kitchen.js names what they
  move or cut) and a doorway cut through its left
  wall (`left` in kitchen.js names the wall and skirting board), the living room beyond, and through that one's back wall the bedroom (bedroom.js, `YS.bedroom`), and behind that the bathroom (bathroom.js, `YS.bathroom`), all one world. A place of several rooms
  gives `air.rooms` and `air.doors` (places.js): flies keep to the room they are in and now and then go through a door,
  sooner toward the spiders; the page says a room's name as you enter it. **To add a room**: cut its doorway in house.js,
  add its solids, window, lures, room and door (bathroom.js is one room in a file of its own). Whatever robots could be stuck in (an enclosure,
  an open drawer, the bath) goes in `exits`; its `inside` must stop at the top of the rim, or it sends them back up the outside. `starts` is what the page's Start button offers (`?start=<id>`; the pick is saved as `ys-climb-start`;
  `match.setStart(id)`); recordings note it. `YS.PLACES.kitchen`, closed, stays as it is: the gym, the bench and
  recordings without a `place` happen there (`climb.html?place=kitchen`). The replay compare runs there too, unless
  compare.html is given another `?place=`.
- **tank.js** `YS.tank`, `YS.toadstoolHut`, `YS.clearCup`, `YS.logBridge` and so on: acrylic spider enclosures and what goes in them. Panes are solids
  with `o.clear`: spiders walk on them, but they aren't drawn as solid, cast nothing, and the camera looks through them (`sdf.seen`,
  `sdf.march(..., true)`); what shows is clear decor, drawn last (`S.clear()`). `air.bowls` are feeding cups, where new flies are often put.
- **match.js** `YS.ClimbMatch({place, start, rnd, pace})`: the place's solids, fan, flies and rules (catching, riding and being flung off the
  fan, the fan cutting lines, the wall switch, the cooker's hob crisping flies and sending spiders back to the start
  (`M.cooker`, cooker.js; a driver's `burnT` counts down the hop off a ring, and it feels `'burn'`; the cactus does the same, `'prick'`), spiders riding
  spiders). No DOM, no drawing: `M.add(driver)`,
  `M.step(dt)`, `M.reset(driver, slot, alone)`. The first driver is the page's own spider (`me`); `M.crew` is
  together.js when playing together. `YS.seeded(seed)` is a seeded random generator: a match given one (`rnd`) plays
  the same from the same controls, every time. Each match has its own copy of the kitchen's solids (`sdf.js`), and
  `sdf.solid(p)` looks only at the ones near p (a grid made as it goes, giving exactly the answer a full look would).
- **driver.js** `YS.ClimbDriver(climber, match)`: one spider's controls, the only way anything plays it. Verbs:
  `look(dx, dy)` (turn the aim: "ahead", and where a leap goes; up and down also tip the big front eyes, `tilt()`:
  the spider sits back to look up, up to 40°, and leans forward to look down, up to 29°, its drawn body tipping half
  as far; while a leap is held they stay put, and the aim goes back to them when it ends), `setPitch(p)` (a leap's
  pitch alone: the pounce instinct's), `aimDown()` / `aimUp()` (hold to power a leap, let go to leap; `pushPower(dp)`:
  a person setting how far, by looking up or down while holding, after which it stops building by itself), `glue()`, `cutLine()`, `flip('light' | 'fan' | 'hob')`, `ups.down/up/move/play` (uppies); and axes
  `{x, y, slow, sneak, crab}` from its pilot. A pilot is `{poll(dt), axes()}`. `crab`: the crab walk, the spider
  keeps facing ahead (its aim) as it walks, so x steps sideways and y < 0 backs up (else it turns to face where it
  walks). A person's hands always crab; robots do while `YS.ClimbDriver.ROBOT_CRAB` (true since phase 9). A
  recording keeps it as flag 4 on each frame (takes from before it replay without). Feedback comes out through `say(text)` and
  `feel(kind)` (toasts, sound and rumble for a person; nothing, or a little dance, for a robot).
- **pilot.js** `YS.HumanPilot(driver, {...})`: keys, mouse, touch, the on-screen buttons and a game controller,
  all turned into the verbs above. `pilot.drive(otherDriver)` puts the same hands on another spider's controls.
  `pilot.mode` ('keys', 'pad', 'touch'; also `<body data-input>`) is whatever was used last: it picks the
  buttons' little labels (keys, or the Xbox letters in their colours; LT is Eyes), and `pilot.say(id)` names a button in a message.
  Touch: two sticks drawn where a thumb lands, walk (left half) and look (right half, faster pushed further); Leap is a
  stick while held: sideways turns the aim, up leaps far, down short. A quick tap of any leap control (Leap, Space, a click,
  A or RT) leaps at full strength. (Both halves are sticks, so there's no pinch: a
  tap by the left edge calls up the zoom slider; on short screens, phones on their side, it lies along the top middle,
  called up by a tap round there.) On touch screens 640 px wide or more (tablets, phones on their side) the hunting buttons gather round the
  right thumb and the rest sit along the bottom middle (CSS only). The Sideways button goes full screen and locks to
  landscape where the browser allows (Android; on iPad full screen only).
- **Take the wheel and treats** (game.js; buttons shown while a robot is along): Drive (G) moves the player's
  hands and the camera onto the nearest robot (its own pilot waits; the player's spider stands still), and again
  (G, the Give back button) hands it back (`BrainPilot.resume()` clears its short memory). Reset while driving puts
  the robot back at the start. Treat (T) tosses a glow-jelly treat that homes onto the nearest robot within 80 cm:
  it munches and cheers. One every 10 s (sim time). Taking the wheel ends a recording of the hunt. While a brain's
  robot is along, game.js tallies how it does (flies, time out, treats, time driven) in the `ys-climb-brainlog`
  setting, by brain name (`'b:' + name`), for the brains page.
- **The eye view** (eyes.js `YS.EyeView(canvas)`, game.js; the Eyes button, V): a small panel of what a spider's
  eyes tell it, drawn from `YS.SpiderSenses` ten times a second, only while open: the four motion eyes all the way
  round (moving things as smudges; a bright strip shows how high or low the front eyes look), the front eyes' tunnel (each thing named, with its distance; depth tints it),
  the light eyes and the buzz. V cycles: the spider being driven, each robot, off. It only reads (no noise, no
  randomness), so play is unchanged with it open. While it is open a faint ring in the main view (`gazeRing`) marks
  what the front eyes are centred on (the camera looks about 17 degrees further down than they do).
- **The brain view** (brainview.js `YS.BrainView(canvas, {inputs, outputs})`, game.js; the Brain button, N, shown
  while a robot with a learned brain is along): canvas 2D, nothing at all while closed. Inputs (grouped, labelled:
  `YS.BrainView.hunterLabels()`), the thinking layers and the outputs; neurons glow with their values (warm plus,
  cool minus), the strongest ~2000 connections are lines (warm excite, cool calm, brighter while their neuron is
  busy), redrawn 15 times a second. Open, the robot's `BrainPilot.keep` gets each decision's layer values
  (`YS.Hunter.player(net).act(senses, keep)`), and the game runs at a quarter speed (Slow-mo; hunting alone only).
  Tap a neuron: what it sees or does, or for a thinking one, what it listens to most and its three strongest
  moments (a second or more apart; their senses drawn by the eye view, `YS.SpiderSenses.decode(vec)`).
- **Hanging** (climber.js): on its line the spider is drawn dangling by its spinnerets, head down, legs held out
  (`drawFrame`, eased by `dangle`), levelling out to land. Its senses still have it head up (`senseFrame`), as the
  robots' brains learned; how it swings and catches doesn't depend on either.
- **scene.js** `YS.ClimbScene(g, match)`: the drawing helpers (kitchen shapes, silk, lines, the fading
  spider, `spiderOf(climber, {look, squint, eat})`), shared by the Fly hunt and the brains page's clips.
  Most kitchen shapes are plain boxes, cylinders and balls; the banana (banana.js, `YS.banana`) is a `tube`, a spine
  with a thickness at each point, and the fruit bowl and the rest of its fruit (fruit.js, `YS.lathe`) are `lathe`s, an outline
  spun about an axis (so are the mug, mug.js, whose `inside(p)` is the coffee bath, and the cactus and its pot, cactus.js,
  whose `spiky` solids send a spider that gets on them back to the start): both what is drawn (`facets()`, gathered by colour with `YS.facets`) and what spiders walk on
  (`sdf.js`) are made from those.
  The light: `S.sun(focus, movers, fan, {fine, wide, lamp})` before `g.begin` each frame. The sun (make the Gfx with
  `light: place.sun`) comes in only through the window: the walls and ceiling cast too, with a hole at
  `place.windows`, so it lands as a patch with the glazing bars' cross in it; a wide map covers the room, a fine one
  30 cm across follows `focus`; `g.fill` lets some of it into the shade (sky light). The lamp (`place.bulb`) is a
  shadowed spotlight while `fan.light` is on; `place.lantern` is a second one, always lit (the living room's; no switch,
  and robots don't sense it as a light); `place.roomLamps` are one each for rooms of their own (the bedroom's LED, the bathroom's globe: always lit; `dim: true` on such a room: no sun). `S.occlude(climbers)` (each frame, every spider in the room) makes
  their bodies shut out the sky's soft light near them, so a spider out of the sun still sits on its surface.
  `S.sun`'s `opt.cam` leaves out shadows that camera can't see, not even in a mirror (`g.roomsSeen`), and those of a room far from the spider take turns,
  one map a frame: touching a map is dear on a phone. `S.glaze(cam)`, before `S.room`, keeps what is behind a mirror from being lit for nothing;
  `S.mirror` must follow. Clear panes are drawn with `g.sheer`: lit, but nothing looked up to shade them.
  `S.view(cam, movers)` (after `cam.update`) gives everything else its nooks: screen-space occlusion. Casters: the still kitchen plus `movers` (spiders, flies,
  `S.fanItems(fan)`, `S.cookerItems(cooker, t)`).
- **senses.js** `YS.SpiderSenses(match, driver, {noise})`: what one spider can tell, the way a jumping spider can:
  the big front eyes (a narrow cone, tipped up or down as the spider looks, `driver.tilt()`: what, exactly where, how
  far, still things too, plus depth straight ahead; `s.tilt`), the
  side eyes (motion only: exact bearing, rough distance, never what), the little top eyes (light, left and right),
  the leg hairs (the nearest fly's buzz, and heat) and its own body. Line of sight for everything. Heat: each foot's
  number (how near it is to touching, 0..1) has twice the heat it feels taken off (`cooker.heat`: from 5 cm off a lit
  ring's edge to on it), so it drops below 0 near a lit ring and is −1 on one; `s.body.heat` is the hottest foot's.
  The senses stay the same size, so learned brains need no growing (they see the new values only when a hob is lit,
  and no practice level lights it). The scripted robot backs off and turns round when its feet get hot. `s.vec` is a
  `Float32Array(YS.SENSES.size)` laid out by `YS.SENSES.layout` (named and grouped, for a brain and its view).
  'hungry' is `1 - driver.energy` when the spider has an energy meter (env.js), else how long since it last ate.
  Added at the end (so the numbers before keep their places): `silk` (the two nearest web strands in a wide view in
  front, or underfoot: where, how far, which way each runs; `s.silk`) and `edge` (along the surface it stands on,
  how near the drop is ahead, ahead to each side and to each side; `s.edge`). New senses always go at the end, with
  an entry in hunter.js's `UPGRADES`, so kept brains and recordings still work.
- **roam.js** `YS.ClimbRoam(driver, match, pounce)`: the instinct that brings a robot, scripted or learned, along when its
  person (this page's player) has been in another room for 3 s (20 s if it has a fly in view). It gets down to the floor, follows
  a map of the floor through the doorway and 40 cm in, then hands back; a fly in pouncing reach may hold it up 8 s in all.
  Not learned, and `null` in a place of one room, so the gym and the closed kitchen don't have it. Any number of
  doorways away: `YS.way(air, i, j)` picks the doors (the fewest), and the floor's map finds the way to the last one.
- **bots.js** `YS.BotPilot(driver, match, {level})`: the scripted hunter (snap round to movement, look, stalk,
  hold still and fix it, leap, snip the line; a fly across a gap too wide to leap and a strand seen running its way:
  line up behind the strand's foot, step on and walk over, and back again after 16 s with nothing about), seeing only
  through its senses and acting only through the verbs.
  `YS.ClimbBot(match)` makes a whole robot friend (spider, driver, pilot, a random outfit and a name). In the game:
  the Robot button (B) brings one, then a second (two at most); Home (H, shown while one is along) sends the nearest
  home (a recording notes it as `['H', i]`, and replays it). `?bots=2` brings two at the start and
  `?botlevel=easy` makes them slower and blurrier-eyed.
- **Playing together** a robot is a spider of its own in the room: the page asks (`{t: 'bot+', name, look}`), the
  server makes it a peer named `🤖 <name>` (so a robot always shows as one, and nobody can pass for one) and the
  page speaks for it (`as: id` on its moves and catches). Robots never host, count toward the 8 in a room
  (2 a page at most), and go home with their page.

- **env.js** `YS.ClimbEnv()`: the training ground (a "gym" environment). `env.reset(seed, level)` gives what the
  brain sees (the senses), `env.step(action)` holds an action for a tenth of a second (6 frames) and gives
  `{obs, reward, done, info}`; to watch one, `env.act(a)`, then `env.frame()` 6 times, then `env.settle()` (what
  `step` is made of, so it plays the same). `YS.ClimbEnv.skill(level, perMin)`: a brain's level as one number (2.5:
  halfway through level 2, by its flies a minute there against the curriculum's bar). Actions are a person's controls (`move`, `look`, `sneak`, `leap` held, presses
  `glue`, `snip`, `light`, `fan`). An energy meter (robots only) drains and refills with catches; rewards and the
  practice levels (one still fly, flies that notice late or sooner (`wary`), ... the whole kitchen, a fly on the wall (one, straight under the spider), flies on the walls: below a spider high on a wall, feeling footsteps within 15 cm (`feel`), for swings) and the
  curriculum's bar for each are in `YS.ENV`. `YS.ClimbEnv.scripted(env, level,
  {steady})` lets the scripted robot play it, for baselines (steady: under a brain's limits, turning at most
  `LOOK` a decision and letting go of a leap only as a decision starts, so a brain can copy it).
  `YS.ClimbEnv.coach(env)` has it watch while something else plays and say what it would have done
  (`coach.said()` after each step: an action), for DAgger. `info.act` is what the spider was made to do in the
  decision, whoever drove it.
- **engine/brain.js** `YS.Brain`: a small neural network (tanh layers, a plain last layer) in plain JS, with Adam
  (`trainer(net).add(x, grad)` ... `step()`), and `save` / `load` as JSON (the numbers as float32 in base64).
- **hunter.js** `YS.Hunter` / `YS.BrainPilot`: a brain as a fly hunter. 136 senses in (117 before 2026-12-16:
  `YS.Hunter.upgrade(brain)` gives an older brain the senses added since, with zero weights so it hunts just as it
  did, and moves its levels past the ones put in below them; `upMeta(meta)` does the levels alone, for listings.
  Call `upgrade` wherever a kept brain is loaded) (plus, for brains made since
  practice came in, `meta.memory: 'short'`, a 22-number memory, `YS.HUNTER.MEMORY`: what it meant to do last
  decision, what its front eyes last saw and how long ago, and how long it has been watching prey; `YS.Hunter.mind()`
  keeps it, `YS.Hunter.player(net)` plays with it), 10 outputs: walk x and y,
  look yaw and pitch (a share of `YS.HUNTER.LOOK`, the most a tenth of a second can turn), and a yes/no for sneak,
  leap held, web, snip, light and fan. `decide(net, senses)` gives an env action; `target(action or recorded act)`
  what it should have said; `loss` the error. `YS.BrainPilot(driver, match, net)` plays a spider with it in the
  live game, ten times a second, like the env (but a switch at most every 30 s: the room's lamp is everyone's). Its leap has an instinct (`YS.ClimbPounce`, bots.js, the scripted robot's
  pounce): pressed with a still fly in reach (or 6–45 cm below: a swing on the safety line, through it or onto the surface near it; on a wall only through it, from right above it, clamping the line at the fly's distance), the pounce aims, powers and lets go by itself (the env does the same). Pressed at a still fly below on its wall, in a swing's reach but not straight under it, the lining-up instinct (`k.lineUp`/`k.line`: the scripted robot's `wallWay`) cuts any line left out, walks it across (and up, out of the fly's feel) till it is right above, and swings; it gives up after 8 s or when it loses the fly. Pressed at a still fly on its side of any gap, 12–60 cm off, the same instinct stalks it (`stalkWay`, the scripted robot's stalk): faces it, walks, sneaking within 8 cm, holds still to fix it with the front eyes once in reach, and pounces. Before it, such a press was a plain leap toward the fly, short hop after short hop, and spooked it. A press no instinct can use at a fly in reach, or below on the wall, does nothing (`YS.ClimbPounce.wild`), rather than a wild leap. Any other press, with the front eyes on a surface across a gap 6–30 cm off (the middle depth ray's spot, `senses.spot`), is a hop (`k.hop`/`k.hopTo`): a leap with the safety line aimed to land there; landed across a gap with the line out, the bridge instinct (`k.bridge`) fixes it as a strand to walk back on. The scripted robot hops at a still fly across a gap out of a pounce's reach, and now and then while wandering. Any other press is a leap as aimed (`k.leap`), on a safety line, as real jumping spiders glue one before every jump: off the ceiling or a wall, or dropping further than it meant, the line catches it and it hangs (another press lets go, with no fall). Landed, a line an instinct glued is left as a bridge across a gap, else snipped (`k.landed`, each of a brain's own decisions). Before the line, Noodle fell 21 times in 28 hunts on level 1 and 42 on level 10, and in 20 minutes on the whole kitchen pressed leap on the ceiling once; with it, none fell. Also an instinct, the turn-to-look reflex (`k.orient`, each of a brain's own decisions): a blip within 40 cm in a side eye that stops or goes out of sight (most often a fly landing, which only the front eyes can then see) and it snaps its aim round to where it last moved, steps so the body follows, and tips its eyes to it for a second; the brain keeps its legs once it faces it. The front eyes tip up as far as 1.1 rad (`ClimbDriver.TILT.SIT`, was 0.7), so a fly on the wall or a shelf above is in sight. A robot's snip only cuts its own line (`d.cutLine(true)`), never a strand. Practice levels 11 and 12 ("a fly across the gap", "flies across the gap") start the spider at the worktop's edge facing the trolley (kitchen.js: its top at worktop height, 18 cm out), with flies across the gap; an eaten one comes back across from wherever the spider is. The steady robot catches 5.51 and 9.63 a minute there (bars 3.3 and 5.8). (Counter to fridge is a hop too, but from the fridge's side, a wall, the front eyes can't see back to the worktop: that level starved every hunt.) One reflex is not learned: with another spider
  right in front it says hello with its front legs (uppies, a wave, uppies, ta-da), at most every 20 s, as the scripted robot does. `YS.ClimbBot(match, {brain})` makes a robot friend that uses one.
  For practice the numbers are the middles of bell curves (their widths, `meta.std`, are learned) and the yes/no
  ones are coins: `YS.Hunter.sample(out, logStd, rnd)` rolls an action, `logp` says how likely a roll was.
  `YS.Hunter.curve.add(meta, steps, skill, how)` / `.points(meta)`: a brain's curve (`meta.curve`, flat whole
  numbers: thousands of decisions, level × 100, how: copied, practised, lessons, picks, grew; at most 60 points).
  **Growing**: `YS.Brain.widen(net, l, k, seed)` (engine/brain.js, Net2Net's wider net) adds k neurons to hidden
  layer l, each a copy of one there (its incoming weights and bias, plus a 0.1% whisper of noise), the copies and
  the original sharing its outgoing weights in random shares that add up to one, so the brain does what it did.
  `YS.Hunter.grow(net, by = 32)` widens every thinking layer up to `YS.HUNTER.WIDEST` (192: a kept brain must fit
  the server's 512 KB) and counts it in `meta.grew`; `YS.Hunter.canGrow(net)`.
- **recorder.js** `YS.ClimbRecorder` / `YS.ClimbReplay`: recording a person's hunt to teach the robots. Opt-in: a
  grown-up ticks "Teach the robot spiders" on the player's account box (the `ys-climb-record` setting), and only
  where server.py allows it (on at home, off with `--public` unless `--recordings on`). The page's match is then
  seeded, and every frame's length, walk axes and each verb used are sent in parts to `POST /api/recordings`
  (`data/recordings/<player id>/<take>.jsonl`, at most 50 MB a player), with the senses and a tenth-of-a-second
  action ten times a second. `YS.ClimbReplay(parts).run()` plays a take back exactly. Hunting with someone else
  ends a take (their spiders can't be replayed); scripted robots on the page are fine, but a brain's robot or taking
  the wheel ends it (`end: 'brain'` / `'wheel'`). While a take is on, the Fly hunt shows a red dot under the status
  ("Recording for the robot gym"), and says why when it stops (`rec.why`). **Lessons** (`YS.ClimbLessons(match, robotDriver, {send})`, the
  same opt-in): a brain's robot keeps a take of its own (`bot: 1`, samples only): its senses and actions ten times
  a second, with two more numbers on each action, who steered (`[WHO]`: 1 its brain, 2 the player at the wheel,
  3 the instinct to come along to another room, `pilot.led`: the gym learns nothing from those)
  and whether a treat landed (`[TREAT]`). **Picks** (the brains page, same opt-in): a take of two clips' samples
  (`bot: 1`, `end: 'pick'`, `pick: [which, the first clip's n]`; which: 1 the first, 2 the second, 0 the same).
- **The robot gym** (`play/trainer.html`, from `games/trainer/`; in the Play menu). On top, **Train a robot**:
  the player's kept brains, each with Train and Hunt with it, and Make a new brain. Train (`YS.gym.trainSimple`)
  does the steps in order: a new brain is taught by copying (the scripted robot, plus the player's hunts when
  recordings are on); a kept one, if it's the brain hunting in the Fly hunt, first learns from the lessons it hasn't
  had yet (a take doesn't say which brain it taught; each brain's are listed in `YS.store` `ys-gym-lessons`). Then it
  practises from its measured level
  for 50, 200 or 400 lessons (about 10, 30 or 60 min), keeping itself every 25 lessons and when it stops. Its chart
  is its level (`YS.ClimbEnv.skill`) over minutes, one named band per level.
  Everything below sits under **Advanced**: it runs envs in Web Workers
  (made from the page's own `/*WORKER*/` text, see `build.py`), with a level, the scripted robot or random buttons,
  and counts (flies a minute, falls, flings, switch flips...). "Run it twice" plays one seed in two workers and
  compares a hash of every observation and reward. **Teach a brain by copying** (behaviour cloning): the steady
  scripted robot hunts in every worker (or the player's own recordings are read back from the server), and a
  worker teaches a brain to do what it did; the last part of each source is kept back to test on (loss curve, and
  for each control how well it copies). Then a few coached hunts (DAgger): the brain hunts, the robot says what it
  would have done in each place the brain got to, and the brain learns from that too; the one that hunted best
  is kept. **Practise** (RL: PPO with a curriculum): every worker plays hunts on, rolling the brain's actions;
  a learner worker nudges the brain toward what did better than expected (clipped, and stopped early if it moves
  too far from the brain that played), and a second brain (`[139, 64, 64, 1]`, not kept) learns what each moment
  is worth. Rewards are env.js's, plus small "hints" for having prey ahead, nearer and straighter, given as the
  change in that (potential-based, so they can't be farmed). For the first 30 lessons it also keeps copying the
  scripted robot a little (and, ticked, the player's lessons). It moves up a level when its last 40 hunts there average `YS.ENV.CURRICULUM[level]`
  flies a minute (about 60% of the steady scripted robot), or, once it's halfway there, when it hunts that well its own way
  (unrolled, as in the Fly hunt: 14 set hunts, every 10 lessons; on a level below the highest it ever reached, straight away and whatever it rolls). Before a Train, a level it falls clearly short on (under 75% of the goal, its own way) sends it back there to climb up again. A curve for each level, a row for each lesson, and a hack watch (falls, fan rides, switch flips,
  hints earned without catches). **How does it hunt?** benches the brain, the scripted robot and random buttons on the same seeds, or (every level) the brain against the scripted
  robot at each practice level. **Lessons from the Fly hunt** (shown with recordings): fine-tunes the open brain by
  copying its lessons: what the player did at the wheel (3 times over), what the brain did in the 2 s before each
  treat (twice), and the rest of what it did (once, so it keeps how it hunts). **Your picks** (shown with
  recordings): "Learn what I like" fits a small model (worker `prefs`: a `[127, 16, 1]` brain scoring each
  decision's senses and action; a clip scores its mean; Bradley-Terry odds between the two; scaled to mean 0, spread
  1) and says how often it agrees with the picks (and with some it never saw, from 10 picks on). "Follow my picks"
  in Practise adds `0.003 × tanh(score)` to each decision's reward (at most 1.8 a minute either way; the hack watch
  says if it outweighs the flies). Teaching, learning lessons and practising each add to the brain's curve and
  `meta.rounds`; after teaching and lessons the gym measures its level (`measure()`: 12 hunts a level from 0 until
  it falls short of the bar).
  **Brains**: kept on the home server for the player logged in (`/api/brains`: list, `get?name=`, POST
  `{player, name, brain}`, `forget`; `data/brains/<player id>/`, at most 20, numbers and a few fixed words only),
  downloaded, or opened from a file. "Use in the Fly hunt" (the `ys-climb-brain` setting) gives it to the Fly
  hunt's robots from the next visit (a recording of the hunt ends when one comes, and its lessons begin);
  `?brain=off` turns it off for a visit. Kept brains may carry `curve`, `rounds`, `picks`, `grew`. **Growing**:
  "Grow it now", or practice by itself ("Grow when it's stuck", on): after 40 lessons at a level with no gain of
  10% there (and 40 since it last grew), `YS.Hunter.grow`, a snapshot and a curve point (`how: 'grew'`), and the
  learner starts again from the grown brain (keeping the scripted robot's examples). **Snapshots**: as a
  brain learns, the gym keeps up to 24 of it (`YS.Brain.squeeze`: a byte a number, each layer scaled by its
  largest; its random start, after each round of copying, every 10 practice lessons, after lessons), sends them
  after keeping it (`POST /api/brains/ckpt {player, name, i, ckpt}`; keeping a brain again clears its old ones) and
  reads them back when it's opened (`GET /api/brains/ckpt?name=&i=`; the list says how many each has).
- **The brains page** (`play/brains.html`, from `games/brains/`; in the Play menu as Robot brains): the player's
  kept brains as cards, and "Which hunt was better?": two clips of the brain at its level from the same seed with
  its own rolls (as in practice), played by the env a frame at a time and drawn with scene.js; "Watch again"
  replays them exactly. Each pick is sent like a lesson (only with recordings on). "Look inside": the brain view of
  the brain, thinking about one moment (a practice hunt's start), with a scrubber over its snapshots and "Watch it
  learn", a time-lapse that blends each snapshot into the next. Across a growing, the smaller snapshot is padded
  with silent neurons, so the new ones fade in (`net.born` / `net.bornF`: the brain view rings them green); the
  card's curve marks each growing with a green +.

**Checking a change to the fly hunt** (`tools/`): `python3 tools/harness.py compare A.html B.html` makes
`.harness/compare.html`, which plays one scripted session (keys, mouse, a fake game controller, seeded randomness
and time) through two builds and reports the first frame where they differ. Serve `.harness/` (for example
`python3 -m http.server 8765 --directory .harness`), open compare.html, run `await compare({frames: 6000, seed: 7})`.
A refactor should give `{same: true}`. The harness page also has `H.bench({seeds, secs, kind: 'bot' | 'random'})`:
headless seeded matches with one robot, catches per minute.

## The shape of a page

A page (its folder in `games/`, its entry in `build.json`) follows this shape. (The kitchen page is richer: its
spider is `climber.js`, not `YS.Spider`, and its rules live in `match.js`.)

```js
const g = YS.Gfx(canvas);                          // renderer
const world = YS.World();  world.setBoxes(LEVEL);  // physics + level boxes (kind: 'floor' | 'rim' | 'crate' | ...)
const spider = YS.Spider(world, { home: {x:0, z:0, r:6} });
world.on('post', dt => { /* game rules per substep */ });
const cam = YS.Camera();  YS.Pointers(canvas, { drag, tap, zoom });
const light = YS.Lighting(g, { fine: 4 });       // sun shadows, sky in the shade, occlusion in the nooks
YS.loop(dt => {
  world.step(dt * timeScale);
  const R = world.renderPos();                     // interpolated positions: smooth slow-mo
  cam.follow(want, dt, rate);  cam.update(g.resize(), dt);
  const parts = YS.spiderParts(g, spider, R, { eye, squint, fang });   // dressed in the player's outfit
  const lit = light.frame(cam, spider.centroid(R), [...scenery, ...parts]);   // after cam.update, before g.begin
  g.begin(cam);  g.drawAll(scenery);  if (!lit) g.shadows(parts);  g.drawAll(parts);   // no shadow maps: the old ones
});
```

## Key APIs

**World**: `addParticle(p, {w, r, fr})`, `addConstraint(a, b, {L, k})`, `setBoxes`, `on('pre'|'mid'|'post', fn)`,
`colliders.push({active(t), pose(t), onHit?})`, `solvers.push(fn)` (custom constraint pass, e.g. the web),
`addBall(idxs, {r, fr, roll, drag, bounce, rep})` (a round forcefield around a group: see the spider's ball build),
`grab / moveGrab / release(vel)`, `setVelocity(idxs, fn)`, `step(dt)`, `renderPos()`.
Options: `gravity` (-22), `maxSpeed`, `damping`, `bounce`. 120 substeps per second.

**Spider**: options `scale` (a smaller or bigger spider: build, gait, reach and vision shrink with it, and `YS.spiderParts`
draws it to match), `home`, `walk`, `pose`, `groundY`, `avoidKinds`, `climb`.
`build: 'ball'` is golf's ball: the spider wadded up (`YS.spiderShape.BALL`/`wad`: carapace tipped forward, abdomen
curled under, legs hugging it) inside an invisible, perfectly round forcefield, `spider.ball` (`world.addBall`: the
particles stop touching boxes and the shell meets them as a sphere, rolling as one rigid body with rolling resistance
and grass drag). Draw it with `YS.spiderParts(..., { ball: true })`, which dresses the wad in the outfit.
`poseHook(tgt, restLocal)`: set it to bend the legs further each substep: `tgt` holds each particle's body-local target
(x = right, y = up, z = forward; `restLocal` is the standing pose), see the arcade's `games/school/emotes.js`.
`place(pos, yaw, curled)`, `goTo(x, z, onArrive, r = 0.7, y)` (walks straight there: obstacle avoidance is for wandering only;
a climbing spider walks up and over whatever is in the way, and `y` sends it onto something: on top of a box, partway up
a wall), `lookAt(point | null)`, `mouth()`, `launch(V, W, jiggle)`, `yeet()`, `frame() / frameOf(R)`, `centroid(R?)`,
`velocity()`, `held()`, `up()` (the surface it clings to, else straight up), `surface(p?, k?)` (`{d, n}`: the climbable
surface nearest `p`, the body by default).
State (`spider.st`): `pose` ('stand' | 'ball' | 'flail'), `walk`, `fwd`, `turn`, `wander`, `tone`, `stun`, `air`,
`lastYeet`, `best`, `home`, `gaitFreq`, `stride`, `lift`; climbing: `cling`, `riding`, `surf`.
Vision: a wandering spider avoids boxes whose `kind` is in `spider.avoidKinds` (default `rim`, `crate`; set with the
`avoidKinds` option). Levels without such boxes don't switch vision on at all. Tuning constants (`VIS_*`, `REACH_*`,
`AVOID_*`) sit at the top of `spider.js`.
Climbing (opt-in, so other games are untouched): `climb: true` climbs every box, `climb: ['crate', 'wall']` only those
kinds (and the floor). The boxes make one distance field with rounded inside corners (`YS.boxSurface`). Clinging (feet
down, awake, near a surface) gravity becomes a pull toward the surface; on level ground the legs walk it as usual, and
wherever it tilts (corners, walls, edges) the body rides the field at standing height, stood up on the surface and moved
and turned by the gait, while the legs keep stepping and gripping. A launch lets go (hops, boops, throws fly as before),
a thrown spider that lands on a wall holds on, and a hard knock still stuns it off. A spider walking but getting nowhere
(legs dangling off a block) rides for a moment to get unstuck. It climbs what it can and only sees (vision) what it
can't, on level ground. Goals behind a wall it is on (into the surface) mean up and over. `st.cling` / `st.riding` tell
a game what it is doing (the lab's status line). Tuning (`CLIMB_K`, `RIDE_*`, `CLIMB_V`, `STALL_*`...) sits at the top of
`spider.js`. (The climb game's `climber.js` is a different, kinematic spider on its own distance fields, with leaps and
silk; it doesn't use this.)
`YS.boxSurface(boxes, p, k, keep?)`: the surface nearest `p` over `boxes` (those `keep(box)` accepts) as `{d, n}`,
inside corners rounded by `k`. `YS.rayBox(o, d, range, box)`: ray vs box, the hit distance or `Infinity`.

**Web**: `YS.Web(world, {center, radius, rings, spokes, k})`, `web.parts(g, R)`, `web.cell(x, z)`.
Spiders on a web need `groundY` set to its height.

**Prop**: `YS.Prop(world, {pos, size, r, w, fr})`, `place(pos)`, `launch(V)`, `kinematic(() => point | null)`, `hide()`,
`holding()`, `frameOf(R)`, `centroid()`, `scale`.

**Look**: `YS.look.current` (the outfit), `set(L)`, `reset()`, `onChange(fn)`, `href(page)` (link carrying the outfit),
`clean(x)` (validates outfits from storage/URLs), `webColour(phase)` (the outfit's web colour along a thread, `{c, e}`, null for the factory web: for silk a game spins itself), `randomize(L, rng?)` (a random goofy outfit, in place), `colour(v, phase, def)`, `parse(v)` / `join(base, fin, glit)`, `STYLES`, `SWATCHES`, `FINISHES`.
Colour values: `null` (factory), `'#rrggbb'`, `'rainbow'` or `'candy'`, plus an optional finish `.metal` | `.chrome` | `.pearl`
(iridescent) and `.glitter`, e.g. `'candy.pearl.glitter'`. Webs take plain colours only.
Accessories are drawn in `look.js` (`hat`, `face`, `chels`, `sock`, `shoe`, `hair`) in the spider's body frame, placed against
`YS.spiderShape` (e.g. `FACE_Z` for the eyes' face, `TOP(z)` for the carapace's height where a hat sits). Every draw
item needs its own matrix: a scaled spider's matrices are shrunk in place after drawing.
Leg hair (`L.hair = {style: 'none' | 'tufts' | 'fuzzy' | 'spiky', col}`) is drawn from three small meshes made once per
`g` (`g.M.tuft`, `g.M.fuzz`, `g.M.spike`: a few bristle cones each, so a tuft is one draw); `L.joints` paints the hip,
knee, ankle and palp joint balls (`null` = the steel `YS.palette.joint`).

**Clothes** (`clothes.js`): `L.shirt = {style: 'none' | 'tee' | 'long' | 'tank', pat, col, col2}` dresses the front of the
carapace and the front four legs; `L.pants = {style: 'none' | 'shorts' | 'long' | 'bell', pat, col, col2}` the back of it,
the back four legs and the abdomen, up to the saddle. `pat` is one of `YS.clothes.PATTERNS`; `col2` colours hems and
pattern. No simulation: `wearBody` places rigid shells (the carapace's own loft and the abdomen's egg, a little bigger, cut
by planes; hems are piped along whatever edges the cuts leave), and `wearLeg` puts a ball of cloth round the hip with the
sleeve starting from its middle, so a leg hole can't gape at any angle (knees too). It returns how much of the leg is
covered, so hair underneath isn't drawn. Each piece is two meshes, made once per `g` the first time it is worn
(`g.M['cloth-<piece>-<pattern>-a' | '-b']`). A new pattern shape is an outline in `OUTLINE`; a new sleeve or trouser leg,
a profile in `TUBES`.

**Gfx**: `g.M.{box, hex, oct, ring, cone, ico0, ico1}`, `g.mesh(tris)` (a triangle `[a, b, c, n]` keeps its own normal n; `YS.meshData.cupTris(k, f)` makes a hollow cup), `g.draw(mesh, matrix, colour, {e, spec, chk, alpha, fin, glit})`
(`chk` 1 lab grid · 2 turf · 3–6 centimetre tiles on any face: floor 30 cm, wall 10 cm, ceiling panels 60 cm, wallpaper stripes)
(`fin` 0 glossy · 1 metal · 2 mirror · 3 iridescent, `glit` 1 = glitter; both default to tags `YS.look.colour` puts on the colour array;
metal and mirror reflect a cube map generated at startup),
`YS.palette`.
**YS.Lighting(g, {fine, wide, depth, up, fill, ao, aoR, size})**: every game's light in two lines (see the
example above and gfx.js): `light.frame(cam, focus, casters, drawn)` renders a sharp shadow map `fine` wide round the
focus and a soft one over the casters (fitted the first frame, `up` higher for things that fly) or `wide` round the
focus (a scene with no edge, like the crossing's road), sets `g.fill` and `g.ssao`, and draws the occlusion's view;
false when the GPU can't or the player picked simple shadows (then fall back to `g.shadows`). Items with `o.far` (`YS.decorRocks`) cast nothing. The
school passes walls as casters even while they're cut away, its window wall in pieces round the glass.
**Many at once**: `g.drawAll(items)` sends all items of the same mesh and options (and room) as one instanced draw, and the shadow maps do
the same, so a dressed spider's 200-odd pieces take some 40 draws. Draws are what an iPad runs short of, not pixels: put moving things
through `drawAll` in one list, and build them from shared meshes (`g.M`). Solid things only, their order isn't kept. `g.many = false` turns it off, to compare.
**What is slow on a phone or a tablet?** Don't guess: open `climb.html?speed` there (`games/climb/speedtest.js`). It switches parts of the game
off one at a time and shows the frame rate each leaves.
**YS.picture** (`res`, `pick`, `shadows`, `set`): the player's picks from the cog menu, read every frame, so they change as you
watch. Sharpness starts on 'auto': `YS.AutoSharp` (picture.js) goes by the time between frames, fed by `YS.loop`, and steps `res`
between 1 and 0.5 to keep to 60 a second; where fewer pixels don't help (a tablet saving its battery) it stays sharp. When timing or
comparing pictures, pick a number first: `YS.picture.set({ res: 1 })`. `g.resize` draws `res` of the usual resolution per side (itself capped at 2x: an iPad has 3-4 times a phone's
pixels, all shaded). `shadows`: 'best' (maps + `g.ssao`), 'soft' (maps), 'simple' (neither: `light.frame` returns false,
as does the kitchen's `S.sun`, and `g.noMaps()` frees the maps). Saved in `YS.store` under the screen's size, since a
player's saves follow them between devices. `wardrobe-link.js` adds the cog; a page without it calls `YS.picture.button(el)`.
**Shadow maps** (everything shading everything, itself included, on any surface; `g.shadows(items)` above is the
cheaper flat-floor kind): `m = g.shadowMap(size)` (null if the GPU can't), `m.render(items, box)` with
`box = g.lightBox(min, max, pad)` (or `{c, r, d}`: centre, half width, half depth along the light), then put maps
in `g.sun = {fine, wide}` and `g.begin` hands them to the shader: inside `fine` it's used, outside it `wide`, a soft
blend between. `g.fill` (0..1): how much of the main light still reaches what those maps shade. A lamp:
`g.lamp = {p, c, reach, cone: [full, edge], map}`, a spotlight pointing straight down (cone angles in radians from
straight down, `c` its colour, fading with distance past `reach`), shadowed by `map.renderSpot(items, {p, half, far})`
(a perspective map storing distance from `p`). `g.lamp2` is a second one, the same. The shader does two lamps a pixel; `g.roomLight = [{lamp, sun}, ...]`, one for each of `g.rooms`, picks the first by the room a thing is in, and whether the sun gets there. **A mirror**: `g.mirror({c, n, x, y}, cam, draw)` after all that is solid: a true reflection, drawn into the mirror's own pixels only (stencil), of what is in sight through it; `S.mirror` does the place's (`place.mirror`; none with simple shadows). One flat mirror at a time, and it isn't in its own reflection. **Kept maps**: give `m.render(movers, box, still)` / `m.renderSpot(movers, lamp, still)` the still things on their own (the same list every frame) and the map is drawn whole only when its light moves, then just the patches where something moved; `m.shades(p, r)` says whether the still things shade a ball at `p` altogether. **Rooms**: `g.rooms = {cells, doors}` (from a place's `air`, by `YS.roomsOf`: each room's `cell`, each door's `hole`; places.js says how): any number of rooms on one floor, joined by doorways through walls across x or z. What isn't in sight through the doorways on the way isn't drawn, and a lamp's light leaves its room only by them (up to 4 doorways out of a lamp's room; with more it isn't held back). A new way between two rooms must be a door in the list, or what is past it goes missing. Draw a still scene with `g.drawAll(g.nearFirst(g.batch(items, cell), cam.eye))`: glued by finish and place, nearest first (`S.room(cam)`). Occlusion: `g.occluders = [[x, y, z, r], ...]` (up to 24 balls)
darken the ambient and sky light (not the sun's or lamp's, which have their maps) near them, `g.aoK` how much.
Screen-space occlusion (every nook, anything on screen): set `g.ssao.k` (how dark, 0 off), then each frame
`g.viewDepth(items, cam)` after `cam.update` and before `g.begin`: it draws the view's distances at half size (a third on dense screens, such as an iPad's), works
out how much of the half ball over each pixel's surface is blocked (radius `g.ssao.r` = [growth per unit from the camera,
least, most]: keep the growth 0, a radius fixed in the world, or far things get dark halos that shrink as you come
close; contrast `g.ssao.c`), blurs that without crossing edges, and `g.begin` hands it to the shader. Call `render`/`renderSpot` before `g.begin` (they draw into their own
framebuffer). Glows (`e >= 0.5`), `o.noCast`
and see-through items (`alpha < 0.5`) cast none. Depth is packed in RGBA8 (no extensions needed); the samplers are
`highp`, else the packed depth is read too coarsely and surfaces stripe with false shadow.

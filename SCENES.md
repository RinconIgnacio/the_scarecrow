# How a scene is written, and how to look at it

For whoever changes a chapter. README.md says what the game is, DESIGN.md how it looks, BUILD.md how models and sounds are made. This page is what is not visible in the code and has cost somebody an hour before.

The rule of the whole game: **he only sees what moves.** One goal and that rule are always on the glass. A player understands every moment within seconds, or it is wrong. A picture nobody looked at does not count.

## Places and scenes

- A chapter is a *place object* (`house`, `road`, `station`, `crossing`, `corn`, `mill`, `ninth`, `back`, `fair`, `sender`, `shift`): `scenes[n]` are generator functions, `starts[n]` where she stands, `stage(n)` puts everything where scene n needs it, `tick(dt)` runs every step, `draw(dt)` every picture, `spot[goal]` where the marker stands (every goal id needs one), `way(goal, end)` the point she has to walk to for it.
- A scene begins `D.chapter = n; if (fresh(n)) { stage(n); start(function* () { yield fade(0, .9); }()); }` and ends with `yield* next()`. `fresh(n)`: she starts here, after a death or from the menu. `again(n)`: he has killed her in it before.
- **A scene that starts fresh goes through `play()`, which resets D (zoom, glow, lamps, dread …). A scene reached by playing on does not.** So look at your change in one continuous run that begins at least one scene earlier.
- `mercy()` is how often he has killed her in this scene. Everything that can kill gets easier with it.
- `yield number` waits seconds, `yield f` waits until `f(dt)` is true. `yield` gives nothing back.
- `start(g)` takes a generator OBJECT: `start(function* () { … }())`. `over(s, f(k, dt))`, `turnTo(x, y, z, s)`, `stepTo(x, z, s)`, `go(x, z, v)`, `face(x, z)`, `both(a, b)` return *waits*. To let a wait run on its own, most chapters have `also(wait)`. `push`, `use`, `travel` are generators: `yield*` or `start(...)`.
- `both(a, b)` ends when ALL have ended. A wait that never returns true hangs it for ever.
- `start` returns a handle for `stop(handle)`. A `use(...)` running on its own keeps setting `D.focus` until it is stopped.
- `cut(g)` puts every running task aside while g runs. `goal(null)` takes the words away.
- `say(id)` says nothing twice in a scene that begins again after a death.
- `hint(id, s)` shows nothing when she already does what it says, and goes as soon as she obeys. `tells(id, s, near)` brings it back until she has held still for s seconds at a stretch.

## Her

- Eye height `EYE` 1.62 m. Walk 2.05 m/s, run 4.1. Camera yaw 0 looks to −z, `player.facing = yaw + PI`, ahead = (sin facing, cos facing), her right = (−cos facing, sin facing). x is east, z is south.
- `player.still` she holds still, `moves` 0..2 how much she moves, `gasp` her breath has run out, `air` 0..1 (14 s with him close, plus `player.extra` seconds).
- `hands(false)`: no walking, no looking, **and no SPACE**. For a scene in which she must hold still leave `player.may = true` and set only `player.legs = false` or `player.free = false`. `player.most` caps her speed.
- `player.cine = { pos, look, fov, lamp }` is somebody else's camera. While it is set `player.update` does not run.
- `player.offset` moves her eye (bending down, on her toes). `player.put(x, z, yaw, pitch)` resets nearly everything. After a big turn set `player.yawAt = null`, or she is clamped to the old one.
- `turnTo` from another point than where she stands: give `px, pz`, always together with `stepTo`.
- `D.zoom` positive is closer. `D.torch`, `D.dim` multiply her torch.
- Her hand: `her.reach(point, k)`, only .5 to .6 m from her right shoulder. `her.act('grab' | 'push' | 'press' | 'cloth' | 'gasp' | 'clutch' | 'claws')`.
- A path that puts her somewhere must never pull her backwards or through a wall. Up to .7 m forward reads as her last step.

## Him

There is one villain, and he belongs to the owner of this game: never another monster, never a new model.

- `him.at(x, z, yaw, y)` sets him down and resets his steps (it returns him). Setting `him.x, him.z` lets him walk. Forward is (sin yaw, cos yaw). Hat 2.30 m standing, 2.20 in `stalk`.
- `him.be(pose, rate, true)` is a pose, `true` at once. Poses: stand stalk seek hang crow hug notice hunt lean take carry wide rage sleep lower squat crawl. Then `him.want({ … }, rate)` bends it further: up fwd tip turn lean bend crane nod cock twist look jaw snarl watch wrap fold wide. Arms and fingers need their side: `oL eL fL cL sL`, `oR …`. Whole poses at once: `Object.assign(him.now, him.goal)`.
- Acts: `him.act('smash' | 'take' | 'land' | 'drop' | 'inspect' | 'crown' | 'wake' | 'glass' | 'notice' | 'calm' | 'curl' | 'rage' | 'lower')`.
- `him.target` is where his face looks; `watch: 1` or he looks along his body. Very close, put the target 2 m BEHIND her eye. More negative `nod` is face up: seen from below the brim hides his eyes unless nod is about −8. `him.face = { to, k }` leans his face to a point; setting it to null makes him straighten up out of the picture.
- `him.hand = { L: { to, turn: him.palm(new Quaternion, 'L', fingersDir, palmDir), k: 0..1 }, R: … }`. `to` is the wrist, claws reach .25 m beyond it, an arm .85 m. **'R' is his own left: when he faces her it is on HER right.**
- `him.shine` lights his eyes (0..1). From a hand's width away more than about .06 burns white.
- His feet step only below y .02. Upside down: `him.flip = 1`, pose sleep. As a scarecrow: pose crow, `him.calm = 1; him.shine = 0; him.target = null`.
- `him.where(name)` gives a NEW vector: 'head' and the sound names. Any bone: `him.b.Hand_L`.

## Light

Every world has exactly the same lights. Never add one: it recompiles every shader.

- `world.face` is the small light for his face and hands. It eases to `D.glow`; at once: `D.glow = world.face.intensity = x`. About .3 at .35 m before his face reads well. Put it below and beside the face, never in the middle.
- `D.lamp = { pos, to, k, color, wide, near, bias }` turns her torch into any other lamp. It is the only light with a shadow.
- Darkness must always leave an outline. A black picture says "broken", not "scary".

## Death

- `kill(way, why)`: way is a name from kill.js ('neck', 'gut', 'drag', 'up', 'sky') or your own generator function in the chapter's file; why is an id in HINTS and says what she did wrong. After `kill()` inside a wait return `false`, never `true`.
- `const h = loose(fov)` is her head as a loose camera: `h.pos, h.yaw, h.pitch, h.roll, h.set(), h.to({ … }, s), h.look(point, rate, dt), h.falls(...)`. `clasp(h, { … })` puts his hands on it, `yield* dies(s)` ends it. Look at `corn.js` (`hauls`, `garrotes`, `barred`) for the way it is done: contact, a second in which one sees what happens, a sound, black.
- `watched(way)` in several chapters: whoever moves while `rule.looks` is true dies. Switch it on only when the player can see that he looks, and off only when the player can see that he has stopped.
- A kill never looks at her as a place: it is his hands on her.

## Words

Everything on the glass stands in `src/lines.js`, English and Mexican Spanish, and nowhere else. Goals two to five words. Lines seldom, short, tired. No new line where a picture can say it.

## Looking at it

All from this folder. The server on port 8124 serves it.

In plain node, seconds each:
- `node --expose-internals tools/names.cjs` finds unknown names (silent is good). `node --test tests/*.test.mjs`.
- `node dev/story.mjs 'part=corn&at=1' '{"until":"g.D.place.id === \"mill\""}'` lets a player who knows only what is on the screen play from there and prints every goal, hint and line with its second. Options: `clumsy` (moves n times when he must not), `brave` (3 or more: waits less), `most` (gives up after so many deaths). Several at once: `dev/stories.sh "part=…|{…}" "…|{…}"`.
- `node dev/die.mjs PLACE` every death of a place, `node dev/jump.mjs` every way into every place, `node dev/flow.mjs` the whole story once.
- To run the game inside a test: `dev/headless.mjs` (`boot`, then `await g.enter(true)` or `await g.jump('part')`). Only `tick` runs there, never `draw`: what is set in `draw` does not exist in node.

In the browser (ego lite, one tab of your own, in the background; `dev/*.sh` and their helpers are made for one Mac and are not on GitHub):
- `dev/run.sh clip /absolute/config.json 6` makes pictures WITH the words, faster than real time, into `dev/shots/clip-NAME/0000.jpg …`, and `log.txt` with every goal, hint and line. Config: `{"base": "http://127.0.0.1:8124/", "hook": "localStorage.mill = JSON.stringify({ lang: 'en' });", "size": [1280, 720], "space": "mill NAME", "query": "part=corn&at=1", "name": "NAME", "part": "picture", "lead": 1.0, "fps": 4, "from": 26, "to": 70, "secs": 72, "bot": {}, "acts": [], "setup": ""}`. `from` and `to` are seconds of play; take them from the story run. 200 pictures take about ten seconds.
- `dev/film.sh /absolute/config.json /absolute/sheet.jpg FIRST STEP COUNT COLUMNS WIDTH` does the same in turn with everybody else (three tabs at once on this machine, not more) and puts the pictures on one sheet with their second: every STEP-th picture from second FIRST. Use this one when others are working too.
- `dev/run.sh film /absolute/config.json` pictures without words at exact times (`times: [ … ]`).
- `dev/run.sh look /absolute/config.json` single pictures after your own code: `steps: [["name", seconds, "code"], …]`. A step returns a number or a short text, never an object. `game.cut(function* () { yield () => false; }())` freezes the story so that a picture can be composed.
- `dev/run.sh keys` and `real` press real keys.
- To force a death: setup `{ const t0 = game.tick; window.loose = false; game.tick = dt => { if (window.loose) game.player.hold = false; return t0(dt); }; }` and an act `[4.8, "window.loose = true;"]`.
- Put the pictures on one sheet with their second (PIL is in no system python here, see `dev/sheet.py` for the interpreter) and look at every one of them. Change, film the same seconds again, compare.
- Numbers in JSON need their zero: `0.8`, not `.8`. Two runs with the same `space` name mix up. Close your tab when you are done: `dev/close.sh "mill NAME"`.

To change a file without disturbing anybody: `cd` into this folder, then `PYTHONPATH=dev python3 -` with `from sub import sub; sub('src/x.js', (old, new), (old, new))`. Every old text must stand there exactly once, or nothing is written.

Pitfalls: long lines are the house style here, so `//` in the middle of a line hides everything after it: write `/* */`. Another person edits other files at the same moment: change files by exact replacement, never write back an old copy, and never leave a file in a state that does not load.

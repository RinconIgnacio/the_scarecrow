# Hold Still: how the parts fit together

The contract the mill was built on, the first place of the game. The other seven places keep the same rules and are listed in `README.md`; their briefs are `STATION.md`, `CROSSING.md` and `NINTH.md`. three.js 0.188, plain modules, no build step. Desktop and phone.

## The idea

A night delivery to a burlap mill that shut thirty years ago. The door jams behind you. Dozens of scarecrows hang from an overhead rail in the dark hall, all in the same long coat and wide hat. One of them is not a scarecrow. **He only sees what moves.** So you put on a sack, step up to an empty crossbar, spread your arms and hang still while he works his way along the row, until his face is against yours.

- One goal at a time and this one rule, always on screen, in words a child knows. A first version of the old map was rejected as "makes no sense": a player must understand what to do within seconds. No codes, no notes to read, no inventory.
- Scary first: dark, wet, tall, cloth and rope and rust. Real fear comes from bodies at head height, his silhouette, and quiet. One loud sting in the whole game.
- What nobody says out loud: the seven scarecrows on posts in the yard are the drivers who came before. Their parcels, same address, are stacked in his room. The eighth post is empty.
- **Him**: the villain is fixed and is not anyone's to redesign. Wide-brimmed hat, long torn coat, leathery wings, pale blank eyes, needle teeth, clawed hands and feet. 2.4 m tall in the game. Pictures: `art/out/see-*.jpg`. The hanging scarecrows wear copies of **his** hat and coat, so at a glance he is one of them. Two tells for a careful player: they have no feet, he has clawed ones, and he never sways.
- Everything original or CC0. No name, look or line from any film or game. Every downloaded thing we ship gets a line in `assets/<lane>-CC0.txt` (file, title, author, licence, page).

## The night, in order

`goal id` → where (`SPOT` in `src/layout.js`)
1. `counter` Rain. Van in the yard with its lights on. Eight posts, seven scarecrows. Carry the box to the counter in the office. The front door slams and the lights die.
2. `glass` Something taps. Look through the window into the hall. Lightning. One of the hanging figures lifts its head, steps down and walks up to the glass. Hold still. He cannot get in, so this is the safe lesson.
3. `coat`, `mirror` Take the sack off the peg, look in the mirror: you, then the sack over your face, then him behind you at the glass.
4. `lever` The hall door is open. Cross the dark hall to the plant room, hanging still between the others when he comes. Pull the big lever.
5. `button` Lamps come on, the rail starts to move. Ride it past him if you dare. The loading door button does nothing: the crank handle is gone.
6. `handle` It hangs in his room. He sleeps head down from the beam like a bat, wrapped in his wings, right above the way. Take it. The wings open.
7. `socket` The lights die again. Crank the loading door three turns. It is loud. He comes between turns: get to a bare crossbar and hold still.
8. `van` The door is up, the storm blows in and every body swings. He cannot choose. Run. In the yard he lands in front of you, wings open. No sack, no hint.
9. Dawn. Eight scarecrows on eight posts. One of them is breathing.

## Measures

`src/layout.js` is the truth: rooms, doors, furniture, rail, hooks, posts, stands. Do not edit it: ask in your report. Metres, **x east, z south, y up**. A body with `rotation.y = 0` faces **+z (south)**. The camera at yaw 0 looks at −z. Rail 2.9 m over the hall floor, crossbars at 1.78 (`HANG`), feet .3 off the floor. He is 2.4 m, the player's eyes are at 1.62.

Budget on a desktop: 60 frames, under 260 draw calls in view, under 900k triangles in view including him (94k). Whole download under 35 MB. A phone gets no shadows, no bloom, half-size pictures (`phone` in `src/load.js`).

Lights are only made in `world.js`, all of them at the start, and their number never changes (a new light means every shader is compiled again, in the middle of a scare).

## Files and owners

Only touch your own files. If you need something from another lane, use what this page promises and say so in your report.

| Lane | Files |
|---|---|
| world | `src/world.js`, `tools/build-world.sh`, `assets/tex/w-*`, `assets/models/w-*`, `assets/world-CC0.txt` |
| props | `src/props.js`, `tools/build-props.sh`, `assets/tex/p-*`, `assets/models/p-*`, `assets/props-CC0.txt`, `art/props/` |
| crows | `src/crows.js`, `tools/build-crows.sh`, `assets/tex/c-*`, `assets/models/c-*`, `assets/crows-CC0.txt`, `art/crows/` |
| her | `src/her.js`, `src/post.js`, `tools/build-her.sh`, `assets/tex/h-*`, `assets/models/h-*`, `assets/her-CC0.txt`, `art/her/` |
| sound | `src/sound.js`, `tools/build-sounds.mjs`, `assets/snd/`, `assets/sound-CC0.txt` |
| words | `index.html`, `style.css`, `src/ui.js`, `src/lines.js`, `DESIGN.md`, `assets/fonts/` |
| station, folk | `src/station*.js`, `src/folk.js`, `assets/models/s-*`, `f-*`, `assets/station-CC0.txt`, `assets/folk-CC0.txt`, `art/station/`, `art/folk/` |
| crossing | `src/crossing*.js`, `src/glass.js`, `assets/crossing-CC0.txt`, `art/crossing/` |
| teo, gran | `src/teo.js`, `src/gran.js`, `assets/models/t-*`, `g-*`, `assets/gran-CC0.txt`, `art/teo/`, `art/gran/` |
| cargo | `src/cargo.js`, `src/cab.js`, `assets/models/n-*`, `assets/cab-CC0.txt`, `assets/cargo-CC0.txt`, `art/cargo/`, `art/cab/` |
| main | everything else: `src/layout.js`, `src/load.js`, `src/him.js`, `src/watch.js`, `src/player.js`, `src/main.js`, `tests/`, `art/*.py`, `tools/pack.mjs`, `tools/pic.mjs`, `tools/serve.mjs` |

Each lane may keep one page of its own in `dev/<lane>.html` to look at its work, and pictures in `dev/shots/<lane>-*.jpg`. Not shipped.

Read only: `../prologue/` (the first game, same engine, copy from it), `../assets-staging/` (CC0 stock, credits beside it), `../parts/` (source art), `art/out/`. These four are not on GitHub: the finished models, pictures and sounds in `assets/` are.

## What every class looks like

```js
export class Thing {
  static needs = { models: ['w-door'], tex: ['w-brick', 'w-brick_n'] }; // loaded by loadAll() in src/load.js. _n bumps, _r AO+roughness+metal
  constructor(scene, assets, renderer) {} // assets = { models: { name: gltf }, tex: { name: Texture } }
  update(dt, camera) {}                   // once a frame. No new objects in here, no Math.random for places (dice() in load.js), no timers, no Date
}
```

The story calls the parts, the parts never call the story. Anything that moves over time is driven by a number from 0 to 1 that the story sets, or by `update(dt)`.

### world.js: the building, light and weather

```js
new World(renderer, assets)
world.scene
world.power(k)            // 0 dead, 1 every lamp in hall, plant and loft on. Values between are a weak, flickering bulb
world.office(k)           // the office ceiling light, its own circuit
world.door(name, k)       // name in DOOR, 0 shut, 1 open: front (hinged, wired glass), hall and plant (plank doors), loft (slatted lift gate), dock (roller shutter, k = how far up)
world.flash(k = 1)        // lightning: a double flash of about .4 s through the high windows on the hall's long walls and the office door, throwing the hanging bodies' shadows across the floor
world.storm               // 0..1 set by the story: rain, wind, swinging lamps, blown rags. 0 = dead calm
world.dawn                // 0 night, 1 grey morning after rain, for the last picture
world.torch               // SpotLight with the only real shadow besides lightning. The story places it and sets .intensity
world.face                // small PointLight for his face close up. The story places it and sets .intensity
world.van(k)              // the van's headlights
world.fog                 // THREE.FogExp2 or your own, tuned per mood
world.gloom               // 0..1: how much a player sees with no lamp at all. .5 is the default: shapes at 3 m, windows further
```

### props.js: things you use and things that frighten

```js
new Props(scene, assets, renderer)
props.box(where)          // 'hand' hidden, 'counter' on the counter
props.sack(on)            // the sack on its peg beside the mirror (SPOT.coat)
props.mirror(on)          // a real reflection, rendered only while on
props.glass.fog(k)        // the window between office and hall: his breath on it
props.glass.hand(k)       // his long-fingered print on it
props.lever(k)            // the breaker in the plant room, 0 up, 1 pulled down
props.button(k)           // the loading door button, pressed
props.handle(where)       // 'wall' on its hook in his room, 'socket' in the crank socket, null gone
props.crank(turns)        // turns the handle while it is in the socket
props.motor(k)            // speed of the rail motor, belts, flywheel and carding machine
props.sewing(k)           // the treadle machine in his room running by itself
props.needle              // Vector3: where the sewing lamp should shine, for the world
```

### crows.js: the rail and everybody on it

```js
new Crows(scene, assets)
crows.run(metres)         // the rail moves on, everything hung from it goes along
crows.offset              // metres it has run
crows.list                // [{ i, x, y, z, yaw, swing, kind: 'body' | 'free' | 'him' | 'stand', floor }], kept up to date. y = rail height, floor = low enough to touch
crows.brush(x, z, r, vx, vz) // call every frame for anybody walking: bodies in the way are pushed aside. Gives back the index in list of the one hit hardest, or -1
crows.push(n, vx, vz)     // a shove
crows.settle(n, k)        // a hand on it: the swing dies down
crows.gust(k)             // 0..1, everybody swings
crows.free(x, z, reach)   // nearest empty crossbar you could hang on: { n, x, z, yaw, d, stand } or null
crows.body(n, on)         // take a body off its bar or put one back
crows.turn(n, yaw)        // that body's head turns, for a look back over the shoulder
crows.him(on)             // hook HIM: true = nothing there but his bar (he hangs there himself), false = the empty bar
```

### her.js: the player's body

```js
new Her(camera, scene, assets)
her.hold                  // 0..1 arms out along a crossbar, seen at both edges of the view
her.carry                 // null, 'box', 'torch', 'handle'
her.fear, her.breath      // 0..1: shaking hands, short of breath
her.act(name)             // one gesture: 'grab', 'push', 'press', 'cloth' (the sack going on), 'gasp'. Gives back its length in seconds
her.reach(point, k)       // the right hand goes to a point in the world: lever, crank
her.sleeve(n)             // 0..3 black stitches in the left sleeve, one for each time he killed her
her.body                  // the whole person in the world, for the mirror and the last picture
her.stand(k)              // the body: 0 at ease, 1 arms out like a scarecrow
her.sack(k)               // the body: 0 bare face, 1 sack on
her.alive(k)              // the body's breathing, 0 none
her.update(dt, player)    // player: { x, z, yaw, pitch, speed, bob, running }
```

`post.js` is the picture itself, copied from the prologue's `Eyes` and extended: uniforms `fear, blood, blur, black, red` as before, plus `sack` (0 up, 1 pulled down: two ragged holes, weave against the light, moving with `breath`) and `thread` (0..1 black stitches being drawn across the view).

### sound.js

Same class as the prologue (`load, play, any, loop, hush, silence, ears`) plus `room('office' | 'hall' | 'plant' | 'loft' | 'yard')` for the echo. Names:

- once: `step0-5` boots on boards, `grit0-5` boots on wet gravel, `cloth0-3`, `inhale0-1`, `exhale0-1`, `gasp0-1`, `mangasp0-1` and `manbreath0-2` the man he hunts in the opening, `heart`, `claw0-5` his foot on boards, `creak0-4`, `sniff0-2`, `rasp0-2` a long breath by your ear, `hiss0-1`, `growl0-2`, `shriek`, `wing0-2`, `wingopen`, `knuckle0-2`, `tap0-2` claw on glass, `pane0-1` a blow on the window, `scrape` claw down glass, `coat0-2`, `rope0-4` a body's weight on its hook, `bump0-2`, `rustle0-2`, `thunder0-3`, `doorjam`, `latch`, `hinge`, `lever`, `poweron`, `poweroff`, `button`, `tick` a hook over a joint in the rail, `gate`, `shutter0-2` one turn of the crank, `shutterup`, `metal`, `box`, `sew` thread pulled through cloth, `drop` a sub fall, `sting`, `smash`. Being killed: `snap0-1` a neck, `stab0-1` claws through the raincoat, `thud0-1` a body on boards, `haul0-1` dragged, `nails0-1`, `choke0-1`, `last` a last breath, `fallair` the long fall, `lift` one wing beat going up, `crunch` over the sill. Filling station: `relay0-2` a lamp on, `relayoff`, `moth`, `flap0-2` nylon, `sag` the dancer folds, `plug0-1` in and out, `nozzleoff`, `hose0-1`, `strawfall`, `starter`, `vandoor0-1` open and shut, `speaker0-1`. After it: `hammer` one stroke, `train`, `wiper0-1`. The crossing and after: `dingoff0-1` the bell struck while a hand holds it, `pull` the bell twisted off its post, `crush0-1` a signal lamp in a fist, `bar` and `barup` the barrier down and up, `knob`, `slow0-1` a wiper on a weak battery, `tik0-2` a claw on the glass before her face, `star0-1` the glass cracks, `bonnet0-1`, `cough` the engine dies, `dead0-1` the key and only a relay, `springs0-1` the van down under a weight and up again, `horn` a goods train far then nearer, `cooling`, `chime0-3` the bell inside his coat with each step: it always means him, `hazard0-1` on and off from outside, `rock0-2` somebody tied to a post, `cut` a wet rope, `ropefall`, `rear0-1` the back door opens, `rearshut`, `rearstick`, `buckle`, `post0-2` the wing mirror on a marker post, `hookup` he hangs himself up, `runs` slippers on concrete
- loops: `rain` on the roof, `rainout` in the open, `wind`, `gale`, `building`, `motor`, `lamps`, `near` a low tone for when he is close, `breath` hers inside the sack, `hisbreath`, `dread`, `sewing`, `blower` the dancer's fan, `drums` the pump counting, `engine` idling, `driving` from inside, `gravel`, `crickets`, `humming` the old woman's loudspeaker, `radio`, `bell` a level crossing, `rainvan`, `felt` rain on a felt hat and leather, `keys`, `shake` the whole van trembling, `wagons` the goods train passing, `bing` the seat belt, `lull` night wind in dry grass

### ui.js and lines.js: everything on the glass

```js
ui.start({ onplay, onresume, onagain }) // wires the menu
ui.load(k); ui.menu('load' | 'ready' | 'pause' | 'end' | null, { seconds, deaths })
ui.goal(id); ui.rule(on); ui.hint(id, seconds); ui.say(id) // say gives back seconds to wait
ui.use(id, k)             // the ring and words for holding E on a thing, null to hide
ui.still({ show, held, breath, hang }) // the STILL button and the breath left in it, 0..1. hang = a crossbar is in reach
ui.mark(x, y, side, metres) // the marker over the next thing, null to hide
ui.set                    // { lang, volume, look, flashes, invert } kept in localStorage, with a small settings part in the menu
ui.fingers                // true on a touch screen
```

`lines.js` holds every word, English and Spanish: `LINES` (what she says, few and short), `GOALS`, `DO`, `HINTS`, `RULE`, `UI`. Never "coger" in the Spanish.

## Looking at your work

- The server runs already: `http://127.0.0.1:8124/dev/<lane>.html`. Do not start or stop servers.
- Browser: ego lite only. Run `ego-browser skill` first. One task space of your own, named `mill <lane>`, in the background and muted. Finish it with `task.finish({ keep: [] })` as soon as you have your pictures. Never another Chromium, never Playwright.
- A tab in the background gets no `requestAnimationFrame`: drive your page by hand from `page.evaluate` (a `window.go(seconds)` that ticks at 1/60 and renders once), then `page.screenshot`.
- Blender 5.3.1 without a window: `art/b.sh script.py -- args`, helpers in `art/kit.py`. Cycles on the CPU only, small pictures, at most 16 samples, one Blender of yours at a time. This Mac has 12 cores and 16 GB and five others are working on it.
- Python with numpy, scipy, pillow. The build scripts take it from `PY`: `PY=/path/to/python tools/build-props.sh`.
- Pack models with `node tools/pack.mjs in.glb name tex=512 keep=.5`, pictures with `node tools/pic.mjs in.jpg name size=1024`.
- Every command under a minute. Split longer work into parts.

## House style

Small, dense, plain JavaScript, two spaces, a short comment only where the reason is not visible. No library beyond three. No option nobody asked for.

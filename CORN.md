# The cornfield: how the parts fit together

The part of the story between the railway crossing and the mill. Read `BUILD.md`, `DESIGN.md` and `CROSSING.md` first: same engine, same measures, same budget, same rules for assets. `src/corn-map.js` is the truth for every place. Do not edit it, ask in your report.

## What happens there

About three minutes, on foot, the first time Ines walks in the dark. No rain here, only wind and dry lightning far off, and a moon behind quick clouds.

A farm gate across the track, a chain, a padlock, and a board: KEY ON THE SCARECROW. Left of the gate the fence lies trodden down. Behind it maize as high as her chin, a whole sea of it, waves of wind running through. Far out a scarecrow stands above it on a tall post, arms wide.

**He only sees what moves. In the wind everything moves.** So she walks while it blows. When it drops, the far end of the field falls still first, then it comes nearer, then there is no sound at all, and every leaf in the whole field stands still. She holds still too. And one line in the corn goes on moving. Something low walks there, and only the tops of the plants tell where.

Further in, the maize is higher than she is. Now she hears him and does not see him. Leaves are parted slowly, right in front of her, and there is his face.

The scarecrow stands in a trampled ring. The key hangs from it on a string. She takes it, the wind stops, and she stands in the open. He comes out of the corn. He looks at his scarecrow, then at her. He takes a thread and measures her: the arm, the shoulders, the neck. He hums. Then the wind comes back and he is gone. (In the mill she finds a sack that fits her exactly.)

On the way back there is a second scarecrow where there was none. She has to pass it.

At the gate the key goes round, and the wind stops in the middle of the turn. He comes up on the other side of the bars. A claw reaches through, turns the key for her, takes off the chain, and the gate swings open by itself. He wants her to come.

## Who builds what

| Lane | Files |
|---|---|
| maize | `art/maize/`, `tools/build-maize.sh`, `assets/models/k-maize.glb`, `assets/tex/k-maize*.webp`, `assets/maize-CC0.txt` (only if anything came from outside), pictures in `dev/shots/maize-*.jpg` |
| gate | `art/gate/`, `tools/build-gate.sh`, `src/gate.js`, `assets/models/k-gate.glb`, `assets/tex/k-gate*.webp`, `assets/gate-CC0.txt`, `dev/gate.html`, pictures in `dev/shots/gate-*.jpg` |
| sound | `tools/build-sounds.mjs`, `assets/snd/`, `assets/sound-CC0.txt`, the two lists at the top of `src/sound.js`, `dev/sound-check.mjs` |
| story | everything else: `src/corn.js`, `src/corn-map.js`, `src/corn-world.js` (field, sky, wind, light), tests |

## Lane maize: `k-maize.glb`

Dry maize at the end of autumn, dead on the stalk: straw, grey-brown and a little rust, hardly any green. It is seen by a torch from 30 cm away and by the moon as a whole field, so it has to hold up close and stay cheap.

The project's own plants are the start: `../parts/generators/maize.py` (Blender, headless) with `../parts/source-art/Maize/`, and `../prologue/assets/models/maize*.glb`. They were made to be seen from a lane and are too coarse and too smooth for this. Make them better, do not begin again from nothing if the script can be improved.

One GLB, one material without pictures in it (the pictures are separate files in `assets/tex`, so the game builds the material itself). In metres, y up, root at the origin, about 2.1 m to the top of the tassel, leaves reaching about .45 m to each side. Every mesh has position, normal, uv, and a vertex colour whose red is **how loose this point is**: 0 at the stalk, 1 at the tip of a leaf. The wind moves the plant by it.

| Mesh | What | Triangles |
|---|---|---|
| `a0` `b0` `c0` | three plants for right before her face: arched leaves with a rib and a fold, some snapped and hanging, torn tips, one or two cobs in an open husk, a tassel | up to 3000 |
| `a1` `b1` `c1` | the same three for 3 to 9 m | up to 900 |
| `a2` `b2` `c2` | the same three for 9 to 25 m | up to 260 |
| `lie0` `lie1` | trodden stalks lying flat on the ground, 1.8 m long, along x | up to 500 |
| `stub` | the stump of a cut stalk, 18 cm, with two rags of leaf | up to 80 |

The three levels of one plant must have the same outline: they are swapped while she looks. `k-maize.webp` 1024 x 1024 colour (sRGB) and `k-maize_n.webp` 1024 x 1024 normal in one atlas. The edges of the leaves are cut in the mesh, not in the picture: no alpha. GLB under 700 KB, quantised with meshopt like the others (`tools/pack.mjs`, `art/crossing/pack.mjs`).

Look at it in Blender or in a small page, by a warm torch from her eye height at 40 cm and at 2 m, and as a block of 12 x 12 plants (rows .82 m apart, .5 m in the row) in moonlight. It must look like maize to a farmer.

## Lane gate: `src/gate.js`

```js
static needs = { models: ['k-gate'], tex: [...] }
new Gate(assets)      // .g, a Group whose origin is the middle of the gate on the ground. The gate lies along x, she stands south of it (+z) and looks north
gate.swing            // 0 shut .. 1 wide open. It turns on the west post (x = -1.9), away from her (towards -z), and shivers a little when it stops
gate.chain            // 0 round the east post and the end of the gate .. 1 fallen to the ground
gate.lock             // 0 shut .. 1 the shackle is open
gate.turn             // 0..1 how far the key in the padlock is turned
gate.key              // Object3D: an old iron key as long as a hand is wide (11 cm) on a loop of jute string, with a small wooden tag. Its origin is where the string hangs from. The story puts it on the scarecrow, takes it, and gate.sits(true) puts it into the padlock
gate.sits(on)         // the key is in the padlock (true) or wherever the story put it (false)
gate.at(name)         // world position of 'lock', 'board' or 'bar' (the middle of the top bar): a reused Vector3
gate.speaks(lang)     // 'en' or 'es': which words stand on the board
gate.fence            // Group, in world coordinates: the fence. See below
gate.update(dt)       // chain, key, tag and board hang and swing by themselves: gate.push = 0..1 gives them a shove
```

- An old steel tube gate, 3.8 m wide and 1.2 m high, five bars and a slanting brace, green paint gone to rust, one bar bent. Two heavy wooden posts. A rusty chain and a padlock on the east end, at 1.02 m, big enough to read at 1.5 m (about 8 cm wide).
- The board hangs on the gate a little left of the middle by two wires, 1.05 x .52 m, two old planks. Painted by hand, by somebody who does not write often: `KEY ON THE / SCARECROW`, in Spanish `LLAVE EN EL / ESPANTAPÁJAROS` (made as a picture each, with a free typeface that looks brushed, then worn). It must be read easily at 3 m by a torch.
- The fence: grey posts about 3 m apart, 1.25 m high, three strands of barbed wire that sag. It runs along z = 37 from x = -48 to -2.1 and from 2.1 to 46, and along x = -2.3 from z = 36.8 to -60, and along x = 2.3 the same. Between x = -5.6 and -3.2 on z = 37 it is trodden down: one post snapped and lying, the wires on the ground, a rag of dark cloth on a barb.
- One material or two, budget 40 000 triangles with the fence, GLB under 500 KB, pictures under 500 KB.

It is lit by the headlights of her van from behind her (z = 41.6, two lamps at .82 m) and by her torch from 1 to 3 m.

## Lane sound

Names to add. Same ways and same level as the sounds that are there (`tools/build-sounds.mjs`, `dev/sound-check.mjs`): recordings under CC0 where there are good ones, otherwise made. The licence is checked on the page the file comes from and written down in `assets/sound-CC0.txt`. Nobody has ever listened to these sounds, so be strict with measurements: no clipping, no hum, loops without a seam, onset within 15 ms.

| Shots | What |
|---|---|
| `leaf0` .. `leaf5` | she brushes past dry maize leaves, one step's worth, .25 to .5 s, papery, close to the ears |
| `stalk0` .. `stalk2` | something heavy steps on a dry stalk: crack and crunch |
| `husk0` .. `husk2` | a hand parts dry leaves slowly, 1 to 1.6 s, very close |
| `burst0` `burst1` | he breaks through the corn: a rush of leaves and stalks, 1.1 s |
| `windoff` | the wind dies: the hiss of a field runs out within 1.8 s, two or three last leaves tick, nothing |
| `windon` | a gust comes in from far away over the field and arrives after 2.2 s, still blowing at the end (4 s) |
| `dragged` | a body is pulled backwards through maize, 2.2 s: stalks break, leaves whip, earth |
| `thread0` `thread1` | a waxed thread is drawn out between two hands and creaks, .9 s |
| `garrote` | the thread is pulled tight: a short whirr and a dull stop |
| `padlock` | a key goes into an old padlock and begins to turn, grit in it, .8 s |
| `unlock` | the shackle jumps open |
| `chainfall` | a rusty chain slides off a gate and drops on the ground, 1.6 s |
| `gateopen` | a long gate swings open by itself, a tired squeal, 3.6 s, and knocks once at the end |
| `wire0` `wire1` | barbed wire is touched: a thin twang running along the fence |

| Loops | What |
|---|---|
| `corn` | the whole field in the wind, wide, 14 s or more, even in level: the game moves the volume |
| `cornnear` | the leaves right round her head in the same wind, single flaps and scratches |
| `wade` | somebody big goes through maize slowly, 5 s: rustle, step, rustle |
| `rush` | the same at a run, 3 s |

All together under 700 KB.

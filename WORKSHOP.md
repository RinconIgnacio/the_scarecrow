# The workshop: his room under the mill

The contract for everybody who builds on this chapter. Numbers live in `src/work-map.js` and are tested in `tests/work-map.test.mjs`: build to them, never beside them.

## What it is
The courier Ines has been caught in the yard of the mill. She wakes at his Sunday table, in the cellar rooms under the cotton mill, her sleeves sewn to the people left and right of her. Ten people sit there hand in hand. They are cloth and cotton. One hand is warm: the old man from the farmhouse, sewn to his chair by the legs.

He (the man with the hat, `src/him.js`, never another one) sits at his treadle machine with his back to them, sews and hums. He is content. That is what frightens.

**One sentence for the whole chapter.** While he hums he does not look up. When the needle stops, hold still.

Everything that happens can be seen three ways, so nobody needs the sound: the line shaft under the beams turns or stands, the lamps hang on that shaft and are bright (he sews), half (he turns the carding drum) or low (he is up), and the old man's hand presses hers.

## The place
A cellar of a cotton gin of 1920, whitewashed every spring, scrubbed every Saturday. **The horror is the neatness.** Bales in line, coats sorted by year with their buttons shut, tools on nails with their outline painted round them, polished shoes, a clean white cloth, clean cotton. Nothing rots, nothing drips, no blood, no wounds, no children, nothing scrawled on a wall. Limewash over brick, worn floor boards with light scrub lines, black oiled iron, unbleached linen, brass. The rest of the game is wet, dark and broken: this is the only tidy place in it, and it must be told at a glance.

Four rooms lie in a ring round his table hall. How one knows each at a glance:
| room | h | sign |
|---|---|---|
| table | 3.4 | the white cloth and one hanging lamp |
| cotton | 4.2 | white bales, flakes in the air, one lamp, steps make no sound |
| gallery | 3.6 | windows and sky to the east, two rails of coats, three chairs before a barred window |
| press | 5.2 | black iron, one shaft of cold light from a hatch |
| choir | 4.4 | nine faces in two rows, a harmonium |

x east, z south, y up, metres. Middle of the table = 0, 0. Doors 2.3 high.

## Files, and who writes them
| file | what | who |
|---|---|---|
| `src/work.js` | the story, eight scenes | lead |
| `src/work-map.js` | all numbers | lead |
| `src/keeper.js` | how he hunts here | lead |
| `src/work-world.js` | puts the parts together, every light, reflections | lead |
| `src/shop.js`, `art/shop/`, `s-shop*` | **ROOMS**: floor, walls, beams, ceilings, doors, windows, hatch and its shaft, lamps, line shaft with belts and rags, what is painted and hung on walls | builder 1 |
| `src/gear.js`, `art/gear/`, `s-gear*` | **THINGS**: his machine, shears, bobbins, sack, small lamp, bales, crates, shelf, cutting table, coats on rails, chairs, press, conveyor, drum, hoist and rope, harmonium, benches | builder 2 |
| `src/kin.js`, `art/kin/`, `s-kin*` | **PEOPLE**: table with cloth and bowls, nine at the table, the old man, what is under the table, the choir, the courier on the first chair | builder 3 |
| `src/tailor.js`, `src/work-kills.js`, `dev/tailor.html` | **HIM AT WORK** and the eight deaths | builder 5 |
| `assets/snd/…`, `tools/build-sounds.mjs` | sounds | builder 4 |

Every builder: own files only, a credits file `assets/shop-CC0.txt` / `gear-CC0.txt` / `kin-CC0.txt`, textures and models start with `s-shop`, `s-gear`, `s-kin`. The stand-ins that are there now keep the interface: replace what is inside, keep every name below. Whatever the story sets are plain fields. `update(dt, camera)` reads them.

## Interfaces
### `Shop` (src/shop.js)
- `static needs`, `g` (Group), `update(dt, camera)`
- `run` 0..1: how fast the shaft turns. 1 = 1.3 turns a second. The belts run, a white rag tied to the belt in every room jumps. At 0 the rag hangs.
- `light` 0..1.3: brightness of the electric lamps (glass and the bright spot round them). The light itself comes from the lead's lamps at `LAMPS`.
- `doors[name]` 0..1 for tg, tn, tc, tp, ng, np, pc, cg. 1 = open. Double swing doors of boards, or sliding: builder's choice, but a shut one shows a line of light underneath and an open one must not stand in anybody's way.
- `sewn` 0..1: door tp is two flaps of canvas with one long seam. 0 shut, 1 ripped open from the bottom up.
- `hatch` 0..1: two flaps in the ceiling above the platform (`PLATFORM`, y 5.2). `day` 0..2: what is seen through hatch and windows. 0 night blue, 1 cold grey, 2 burning red.
- `Flaps` (exported class: `static needs`, `g` with its origin in the middle of the opening, `open` 0..1, `update(dt)`) is what `hatch` moves. The yard of the mill shows it from outside.
- `car` 0..1: far headlights pass the barred window from north to south. What one sees out there: a strip of maize, a road, sky.
- `rooms[name]` (Group) with everything that stands in one room, so that shut doors can hide it. `shop.shows(set)` takes a Set of names.
### `Gear` (src/gear.js)
- `static needs`, `g`, `rooms[name]` (Group), `update(dt, camera)`
- `run` 0..1: treadle, wheel and needle of his machine at `BOXES.machine`; `drum` 0..1: the carding drum on `BOXES.bench`; `plate` 0..1: the press plate, 1 = down
- `needle`: Vector3 of the needle point, `treadle`: Vector3 where his foot stands, `wheel`: Vector3 of the hand wheel
- `shears`: a `Shears` (exported class of its own: `static needs`, `g`, `blades` 0..1 how far open, `update(dt)`), 24 cm long, lies on `BOXES.tools` at `SPOT.shears`. The story moves `gear.shears.g`. The yard of the mill shows one more.
- `bobbins[i]`: five Groups at `BOBBINS`. The story moves them. One of them unrolls a white thread behind it while it rolls: `gear.trail(i, from, to)`.
- `lamp`: Group, his small kerosene lamp with a wire handle, origin at the handle. `flame` 0..1.
- `sack`: Group, the sack he sews: a face with two eye holes, origin between the holes, looks at +z. `stitches` 0..8 = how many of the eight stitches of its mouth are done.
- `strands` 3..0: the hoist rope at `ROPE`, three strands, each cut one springs back and hangs. `frayed` 0..1: how far the present one is through. `lift` metres: height of the platform (0..5.2) with the counterweight going the other way.
- `coats(x, z, v)`: pushes the coats near x, z. They swing by themselves until they hang still.
- `labels`: on the three chairs, `turn[i]` yaw of chair i (0 = straight), `mine` true = her own table chair stands pushed in under the table, false = pulled back .25
- Everything in `BOXES` has the size written there. Low boxes (`LOW`) must be open underneath: she crawls under them.
### `Kin` (src/kin.js)
- `static needs`, `g`, `rooms.table`, `rooms.choir`, `rooms.gallery`, `update(dt, camera)`
- `heads[id]` = `{ turn, nod, tilt }` in radians, default 0, for father n0 n1 mother n3 n4 s4 old s1 s0 (table), f0..f3, b0..b4 (choir), beto. `kin.at(id)` gives a new Vector3 of the top of that head. `kin.tap(id)`: the head dips 3 cm under his claw and comes back.
- `old`: the man from the farmhouse, `Don` (src/don.js) in chair `SEATS.old`, his legs cotton and sewn to the chair. `presses` 0..1: his left hand closes round hers. `pats` 0..1..0: it pats the seat of her chair. `frees` 0..1: his hand slides aside from her right sleeve. `ropes` 0..1: the two threads at his wrists are cut. `kin.old.look` and the other Don fields stay as they are.
- `sleeves[0]`, `sleeves[1]` 0..1: how far the thread is out that sews her left / right cuff to the cloth (0 = sewn, 1 = out, and the thread is gone). Each is a `Seam` (exported class: `static needs`, `g`, `out` 0..1, `update(dt)`: three white stitches with a loose end) at `SPOT.sleeves`, `SPOT.sleeveR`. A post in the yard of the mill gets two more.
- `hem` 0..1: the cloth at her place is lifted (SOUTH side, x −.45…45). `peeks` 0..1: he lifts it from outside.
- `joins` 0..1: the glove of `s1` and the old man's right hand lie open beside her empty place, so that somebody else can put his hands into them.
- `lap`: Group, her own lap when she sits among them and looks down: thighs, knees, boots of the courier (take them from `h-body.glb`), origin on the floor under her, looking at +z. The story puts it where she sits and shows it.
- `cloth` material lets light through: a shadow of a head or a claw falling on it from outside must be seen from inside.
- `here`: false = her own chair is empty (after she has gone).
- Under the table: nine pairs of trousers or skirts with polished shoes, and the old man's legs of clean cotton.

## Light (lead)
One light in the whole place has a shadow (`D.lamp`). The story moves it: hanging lamp, his small lamp while he counts, moon, needle lamp, hatch, sun. So nothing you build may carry its own shadow light. Four soft lamps without shadow stand at `LAMPS`. Their brightness follows the shaft: 1 while he sews, .7 with the drum, .35 when he is up. The picture brightens dark scenes by itself (up to 1.55 times). Colours between .02 and .45 linear, the white cloth and cotton at most .5.

## Budget
60 pictures a second on a laptop. In one picture at most 250,000 triangles with him (94,000) and her. Rooms 25,000 + things 60,000 for the whole place, of which one sees two rooms at a time. People 6,000 each near, 900 far. Files: rooms 1.6 MB, things 1.6 MB, people 2.2 MB, textures in webp, 2048 at most. Few draw calls: one mesh per material and room, instances for what repeats.

## How to look at it
`?part=work&at=N` starts scene N (0 table, 1 under it, 2 gallery, 3 cotton, 4 choir, 5 shears, 6 rope). Still pictures: `dev/stand.sh LANE "part=work&at=2" '[["name",[x,y,z],[lookx,looky,lookz],fov,"code"]]'`. In the code `game.D.world` is the place, with `.shop`, `.gear`, `.kin`. To freeze the story: `game.cut(function* () { yield () => false; }()); game.eyes.u.black.value = 0`.

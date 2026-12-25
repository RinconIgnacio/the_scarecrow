# The television: how the parts fit together

A new part of the story, before the drive. Read `BUILD.md`, `DESIGN.md` and `CORN.md` first: same engine, same measures, same budget, same rules for assets. `src/house-map.js` is the truth for every place. Do not edit it, ask in your report.

## What happens there

About four minutes, on foot, indoors. A farmhouse alone among dry fields, at night. No rain. Dry lightning far off. It is Ines's second to last delivery, and the first time she meets him. He is not after her yet.

She carries a box with a television printed on it up the path to a white front door. The headlights of her van are behind her, so her own shadow walks ahead of her and stands up on the door. She knocks with the corner of the box and waits. The wind chime stops in the middle of a note although the wind goes on. The porch swing stops. On the door, a wide hat comes down from above and settles on the head of her shadow. A breath at her ear. Then a board creaks, her shadow is bare again, and the door drifts open by itself.

Inside, the only light is an old television. A game of tennis, tock ... tock ... , black and white. In front of it a wing chair with its back to her, grey hair above it, and a hand on the armrest that shakes, so that the wedding ring taps the wood: tik-tik-tik. The old man has not left that chair for days. Plates all round it, all within reach. Along the wall stand three dead televisions. "Did you shut the door?" She had both hands full. She did not.

**He only sees what moves.** The old man says it, in a whisper, and it stays true for the whole game. He ducks in under the lintel, passes her so close that his coat brushes the box, squats down before the set with his knees beside his ears, and his head goes left, right, left, right. He watches the ball. He has been watching it through the window for nights. The television is what kept him out there.

"The new one. Plug it in. This one is dying." The only free socket is on the end of a lead, beside his knee. While the ball flies she may walk. But the old set goes out, again and again, and then his head stops, and comes round, and whoever moves now is the brightest thing in the room. The third time he bends over the old man from behind, opens his claws on both sides of the grey head, and: tock. The picture is back. Now everybody knows what the television is for.

She plugs the new one in. It is bigger and whiter. He comes over on all fours, cheek to cheek with her, and is happy. Then it whines, and pops, and the whole house is dark. "No," says the old man. "She promised."

Tik-tik-tik goes the hand. Lightning in the window, and what she sees by it is all she sees: him behind the chair. The brim over the grey hair. Him, carrying a blanket with two slippers sticking out of it, the way one carries somebody who fell asleep before the television. The ring falls, rolls all the way round her and lies down at her knee. He follows it. He lays one claw on it. Then the brim tilts up, and for the first time he looks at her.

He goes out through the window. The cushion in the chair is still rising.

## Light

There is one lamp with a shadow. It is the headlight of the van in the yard (`LAMP`, 14.6 m from the door), then the old set, then the new one, then her torch. A second lamp without a shadow, four points without a shadow, and the lightning (one direction, from the yard side through the big window). Everything must hold up under a flickering, bluish light from one side, under a warm torch, and as a black outline against the window. Plain `MeshStandardMaterial` or built on it.

## Who builds what

| Lane | Files |
|---|---|
| farm | `art/farm/`, `tools/build-farm.sh`, `src/farm.js`, `assets/models/v-farm.glb`, `assets/tex/v-farm*.webp`, `assets/farm-CC0.txt`, `dev/farm.html`, pictures in `dev/shots/farm-*.jpg` |
| sets | `art/sets/`, `tools/build-sets.sh`, `src/sets.js`, `assets/models/v-sets.glb`, `assets/tex/v-sets*.webp`, `assets/sets-CC0.txt`, `dev/sets.html`, pictures in `dev/shots/sets-*.jpg` |
| don | `art/don/`, `tools/build-don.sh`, `src/don.js`, `assets/models/v-don.glb`, `assets/tex/v-don*.webp`, `assets/don-CC0.txt`, `dev/don.html`, pictures in `dev/shots/don-*.jpg` |
| sound | `tools/build-sounds.mjs`, `assets/snd/`, `assets/sound-CC0.txt`, the two lists at the top of `src/sound.js`, `dev/sound-check.mjs`, `dev/sound.html` |
| story | everything else: `src/house.js`, `src/house-map.js`, `src/house-world.js` (yard, sky, light), `src/tennis.js` (the picture on the glass), his new poses, tests |

Every class puts its things into the world by itself, at the places in `house-map.js`, in world coordinates. The world of the story is one scene; `.g` is added to it as it is.

## Lane farm: `src/farm.js`

```js
static needs = { models: ['v-farm'], tex: [...] }
new Farm(assets)      // .g, a Group in world coordinates
farm.door             // 0 shut .. 1 open: a good 100 degrees, inwards, hinge at x = +.48
farm.chime            // 1 it hangs in the wind and rings .. 0 somebody holds it: stopped in the middle of a swing, at once
farm.crushed          // true: it has been squeezed into a lump and hangs there without moving
farm.swing            // 1 the porch swing goes by itself .. 0 it stands
farm.breath           // 0..1 a patch of breath on the outside of the big window, two hand's breadths wide, at (-2.75, 1.93)
farm.burst()          // he goes out through the big window: glass and bars fly outwards (+z) for a second and a half
farm.broken           // true: that has happened. No glass, no bars, shards and splinters on the porch and on the floor inside
farm.gust             // 0..1 the wind blows the curtains into the room (only what the story asks for)
farm.wind             // 0..1 how hard it blows outside
farm.at(name)         // world position of 'chime', 'swing', 'knob' (door handle): a reused Vector3
farm.update(dt)
```

- **Outside**: the front of a wooden farmhouse, as wide as `PORCH`, clapboards with white paint coming off, a porch roof on five posts, floorboards, a railing on both sides of the way in (between x = -1.3 and 1.3 it is open), the big window, the small dark one, a gable and a roof above (never seen from closer than the yard). The door is white, because her shadow stands on it: smooth panels, no glass, an old knob, worn paint at the height of a knee. The whole front is seen in the light of two headlamps from 14 m, and at the end of the chapter a giant shadow walks across it: keep it calm and pale. No light burns anywhere outside.
- **Porch**: a swing for two on chains at `SWING`, a wind chime of tin tubes at `CHIME` (its lower end not under 1.86 m), a mat, a chair turned over, dead leaves in the corner.
- **Hall**: wallpaper with small flowers gone brown, a dark wooden skirting as high as a hip, floorboards with a worn track, coats on hooks at the east wall between z = -1.4 and -2.4, a small table with a telephone at (.87, -3.1), its cord cut. The doorway to the living room is only 2 m high.
- **Living room**: the same wallpaper in another colour, bleached rectangles where pictures hung, a low ceiling with a water stain and two beams, a carpet under chair and set. A sofa under a sheet, a sideboard along the east wall with a few framed pictures and a stopped clock, a floor lamp without a bulb. Round the wing chair (`CHAIR`, not yours) plates, cups and tins of at least a week, on the floor, within an arm's length of the seat, on its west side and behind it: she walks past its east side and right across in front of it, so nothing stands there. Lace curtains at the big window that somebody has pinned shut, and one pin has come out.
- The walls between the rooms are real walls: the light of the set falls through `PASS` into the hall and nowhere else. No holes at the corners, no light through a skirting. She sees the back of nothing outside the front of the house, the porch, the hall and the living room: build nothing else.
- Seen from 40 cm in places, by a flickering bluish light from the set. Budget: 90 000 triangles in all, few materials, GLB under 900 KB, pictures under 900 KB. The game already ships boards, plaster and wood (`assets/tex/w-*.webp`, `s-*.webp`): use them where they fit, they cost nothing.

## Lane sets: `src/sets.js`

```js
static needs = { models: ['v-sets'], tex: [...] }
new Sets(assets)      // .g, a Group in world coordinates
sets.old              // Group: the old set on its stand, at OLD
sets.fresh            // Group: the new set in its open carton, at NEW. Hidden until the story shows it
sets.glass            // [old, new]: the two picture tubes, one mesh each, bulged glass, uv 0..1 over the picture with 0,0 at the bottom left. The story puts its own moving picture on them
sets.box              // Group: the same carton closed, as she carries it. Origin in its middle, the printed side towards +z (away from her). The story moves it
sets.tears            // 0..1 the front of the carton at NEW is torn down and the glass looks out
sets.plug             // 0 the plug lies on the carton .. 1 it is in the socket at SPOT.socket. In between it moves there, and its cable follows
sets.chair            // Group: the wing chair, at CHAIR, with its back to her
sets.sunk             // 0..1 how deep the cushion is pressed: 1 somebody sits on it, 0 nobody ever did
sets.bundle           // Group: an old man wrapped in his blanket, 1.5 m long, along x, two slippers sticking out at the one end (-x), the head covered. Origin under its middle, where an arm would carry it
sets.slipper          // Mesh: one of the two, lying on the floor. Hidden until the story shows it
sets.ring             // Mesh: a worn gold wedding ring, origin in its middle, lying flat (axis y)
sets.smoke(k)         // 0..1 a thread of smoke from the back of the new set
sets.update(dt)
```

- **The old set**: a wooden cabinet of about 1960 on four short legs, on a low stand, screen `w` x `h` with round corners, two knobs, cloth over the loudspeaker, a bent aerial, a doily and a glass of water on top. Worn by hands around the one knob.
- **The new set**: a white plastic portable of about 1985, twenty inches, still with foil on the glass edge, inside its carton with polystyrene corners.
- **The carton**: .60 wide, .54 high, .56 deep, brown board, tape, a television printed on two sides in one dark colour, dented at one corner. She carries it for a minute right under her eyes, .4 m away: it has to hold up there. No name of any firm.
- **Three dead sets** of different age, piled up at `map.BOXES.dead`, and two flat cartons beside them with the same print as hers.
- **The chair**: a wing chair with buttons in its back, cloth worn bright on the arms where the hands lie, wooden ends on the armrests (the ring taps on the left one, `RINGED`), a head's hollow in the back. Seat .44 m high, depth and width for a thin old man, back 1.12 m high. Another builder seats a figure in it (`src/don.js`): his origin is the middle of the seat on the floor, he faces the same way as the chair.
- The lead: a brown cable along the skirting to a double socket on the floor at `SPOT.socket`, one of the two taken by the old set.
- Budget: 45 000 triangles, GLB under 600 KB, pictures under 700 KB.

## Lane don: `src/don.js`

```js
static needs = { models: ['v-don'], tex: [...] }
new Don(assets)       // .g, a Group. Origin on the floor under the middle of the seat, he faces +z in his own space. The story puts it at CHAIR and turns it round
don.look(p)           // a Vector3 in the world, or null for the set. The eyes go first, the head follows a little and slowly
don.says              // 0..1 he whispers: lips and jaw move a little, uneven, as in speech
don.shakes            // 0..1 how hard both hands tremble. 0: they lie still
don.taps              // how often the ring has touched the wood so far (it counts up): the story plays a sound each time, so hand and ear agree
don.fear              // 0..1 he presses himself into the chair, chin down, shoulders up, eyes wide. At 1 he holds his breath
don.where(name)       // 'head', 'mouth', 'handL', 'handR', 'lap': a reused Vector3 in the world
don.update(dt)        // breath, blinking, trembling by themselves
```

- Nearly eighty, thin, tall once. White stubble, big ears, sunk cheeks, thin grey hair that stands up at the back because he has been leaning on it for days. Eyes wide open and wet: they catch the light of the set. A cardigan with a hole at the elbow over a pyjama jacket, a checked blanket over his knees down to the floor, slippers. Hands with veins and spots on the ends of the armrests, a wedding ring that has become too big on the left one.
- He sits deep in the wing chair of lane sets (seat .44 m high, armrests .63 m, back 1.12 m; the top of his hair at `CROWN`, his left hand at `RINGED`). From behind one sees grey hair above the back and the hands. From the front, one metre away, one sees everything, by the light of a flickering set. He must be a person there, not a doll: this is the only human being in the first four minutes, and the player has to be sorry for him.
- He does not stand up and he does not walk. When he is taken, he is hidden and the bundle of lane sets takes over.
- The people of this game were made in `art/folk`, `art/gran`, `art/teo` and `art/her`, with bodies from `../assets-staging/mill/bodies` (CC0). Take the way that gives the best face. Never `parts/source-art/Cast/rp_nathan*`, nothing by DavidFischer.
- Budget: 35 000 triangles, GLB under 900 KB, pictures under 700 KB.

## Lane sound

Names to add. Same ways and same level as the sounds that are there: recordings under CC0 where there are good ones, otherwise made. The licence is checked on the page the file comes from and written down in `assets/sound-CC0.txt`. No clipping, no hum that is not meant, loops without a seam, onset within 15 ms.

"Through the set" means: as it comes out of the small loudspeaker of an old television, 250 to 4200 Hz, a little hollow from the wooden cabinet, slightly worn.

| Shots | What |
|---|---|
| `racket0` .. `racket3` | ball on strings, through the set, .25 s, dry and round: tock. Heard hundreds of times: never sharp |
| `bounce0` `bounce1` | the same ball on the court, softer, .2 s |
| `clap` | a small crowd applauds, through the set, 3 s, swells and dies |
| `flicker0` `flicker1` | the tube stutters: a buzz that breaks, .85 s, and it is about to go |
| `tubeoff` | the picture falls into a line and goes: a click, a falling whistle, crackling glass, 1.1 s |
| `tubeon` | it comes back: a thump in the loudspeaker, hum, .7 s |
| `newon` | the new set goes on: a clean click, a rising whine, the crackle of a charged glass, 1.4 s |
| `fuse` | the new set whines higher and higher, a bang in it, and somewhere in the house a fuse goes, 1.8 s, then nothing at all |
| `tubeburst` | a head goes through a picture tube: an implosion, glass, a spark, 1.2 s |
| `cartonknock` | the corner of a heavy carton against a wooden front door, three times, 1.5 s |
| `cartondown` | the same carton is put down on floorboards, .6 s |
| `cartontear` | its front is torn down, 1 s |
| `chimegrab` | a tin wind chime is rung once and then held by a hand: every tube stops at once, .8 s |
| `chimecrush` | it is squeezed together, 1 s |
| `brim` | the brim of a hat scrapes along the top of a door frame, wood and stiff felt, .9 s |
| `heavy0` .. `heavy3` | an old floorboard under somebody very heavy who sets his foot down slowly, 1 to 1.4 s, each different |
| `ringtap0` .. `ringtap3` | a gold ring on the wood of an armrest, .08 s, light and quick |
| `ringfall` | the ring falls on floorboards from half a metre, bounces twice and begins to roll, 1.2 s |
| `ringspin` | it wobbles faster and faster and lies flat, 1.8 s |
| `clawring` | one claw comes down on it: a small hard click and wood, .4 s |
| `whisper0` .. `whisper3` | an old man whispers, no words to be understood, 1 to 2 s: "Did you shut the door", "Don't move", "Plug it in", "She promised" by length and melody. Breath and lips, no voice. It must not sound like him |
| `please` | the same old man, very quiet, breaks off, 1 s |
| `cushion` | the springs of an armchair come up after somebody has been lifted out, 1.6 s |
| `wrapped` | a heavy woollen blanket is pulled round something, 1.4 s |
| `slipper` | a felt slipper drops on boards, .3 s |

| Loops | What |
|---|---|
| `tennis` | the room of the match without the ball: a murmuring small crowd, a cough far away, through the set, 12 s or more |
| `tube` | the old set itself: mains hum and a little hiss, 5 s |
| `chimes` | the tin wind chime in an uneven wind, 14 s or more, single notes, gaps |
| `porchswing` | the porch swing goes by itself: two chains and a tired board, 6 s |
| `donbreath` | an old man breathes thinly and quickly through his open mouth, 6 s |
| `ringroll` | a ring rolls on boards, 2 s. The game moves it round her head |

All together under 650 KB. The game asks for every name on the list when it loads: a name may stand in `src/sound.js` only when its file is there.

# The photograph: how the parts fit together

A new part of the story, between the way back and the last chapter. Read `BUILD.md`, `DESIGN.md` and `HOUSE.md` first: same engine, same measures, same budget, same rules for assets. `src/fair-map.js` is the truth for every place. Do not edit it, ask in your report.

This is the brief it was built from, online since 0.14. **What became different on the way stands at the end.** `src/fair.js` uses every name below: it is the contract behind the contract.

**Look at it in the game itself**, in its own light, as well as on each part's own page (`dev/plaza.html`, `ride.html`, `crowd.html`, `kids.html`; five scenes, `at=0` to `at=4`):

```sh
# stills from anywhere, the story held still: name, eye, where it looks, field of view, code run before
dev/stand.sh LANE 'part=fair&at=2' '[["camera",[0,1.18,-7.3],[0,1.14,-4.75],50],["frozen",[2.2,1.18,0.8],[2.9,1.3,-0.4],60]]' 1.4    # dev/shots/look-LANE-camera.jpg
# a film of a scene, played by the test player: write a config, then run it. dev/shots/film-LANE-0.jpg
{"base":"http://127.0.0.1:8124/","hook":"localStorage.mill = JSON.stringify({ lang: 'en' });","query":"part=fair&at=0","space":"mill LANE","name":"LANE-0","size":[1280,720],"w":800,"cols":4,"bot":{},"times":[5.6,9,12,16.4,18,22]}
dev/run.sh film /absolute/path/config.json 40
dev/close.sh "mill LANE"    # when you are done looking
```

## What happens there

About five minutes, on foot, sixty years before everything else. A village on its feast day, at night, 1928. It is the only warm and colourful place in the whole game, and it has to be beautiful before it is anything else.

The player is ten years old. Her eyes are 1.18 m above the ground, and everybody is a giant. (She is the old woman of the filling station. Her little brother is the old man in the wing chair. The player finds that out by himself.) He is five, he has a tin pinwheel, and an owl mask pushed up on his head. Everybody at this fair wears a mask of paper and paste.

**Hold your brother's hand.** A small hand slips into hers. They walk through the fair to the man with the camera, past five scarecrows in a row: today is the contest. Four are funny. The ribbon goes to the tall one with the hat. “First prize! And who made this one?” Nobody answers. Two who dance waltz past between her and him, and when they are past, his head has turned to her. Then it tilts, by itself. Only the children see it.

**Nobody moves until the flash.** Everybody goes up on the steps, she and her brother stand in front. As she turns round to the camera, the middle post of the row over there is empty. The big brass lens is right before her. In it stands the whole village, small and upside down, three rows of masks, and in the middle of the last row, with his arms over his neighbours' shoulders, he. “You in the back. With the hat. Hold still.” The powder flashes, and there is one row less. “Once more. Somebody moved.” Her mother's hand holds her shoulder, tight. “Don't turn round.” Flash. The hand is gone. Then something else lies down on the same shoulder, and it has claws, and in the lens his face is beside hers. It lifts. He steps over her, walks to the camera, and creeps in under the black cloth, where somebody is already standing. The cloth jerks and hangs still. In the lens, as big as the glass, a pale eye. He presses the bulb himself.

**He only sees what moves.** The lamp has fallen over and lies on the ground. It shines along the square, through the legs of the people who are still there, and throws them as giants on the house fronts. They have all understood it: nobody moves. A dancing couple in the middle of a step. A man with a cup before his mouth. He goes from one to the next, lifts their masks with one claw, and looks who is in there. One string of bulbs after the other goes out. The merry-go-round turns by itself. She has to get under it, with her brother, through all of them, and only while he has his face in somebody else's. Then a man with a jaguar's head cannot hold his lantern still any longer.

**Under the merry-go-round.** Light comes through the boards in stripes, and his legs walk through it. The wind turns the pinwheel. They have lost it, it lies just inside the loose board, and the boy crawls back for it. An arm comes in there and feels about in the dust, a face looks in behind it, and one claw stops the pinwheel. He pulls it out, and the boy does not let go of it.

Outside he squats behind a lantern that somebody put down, and holds the boy by the collar like a kitten. He blows on the pinwheel. It turns. The boy laughs. “I'll send you others,” she says. “Never him.” The hat bends down to her until the brim is over her eyes.

Red light, a tray, a photograph comes up in the water. First two children, quite sharp. Then a village, blurred, every one of them. And last, dark and sharp to the last seam, because he can hold still better than anybody, the one in the last row with the hat.

She is a child: nobody bleeds here and nothing is shown. When he gets her, a coat closes and it is dark.

## Light

One lamp with a shadow, three places one after another: `MAST` (warm, from above, the fair), `WORK` (white, beside the camera, on the group), `FALLEN` (the same one on the ground, shining south through everybody). Four small points without a shadow, a dome of night, and the powder flash (one direction, from the north-east over her shoulder, or from `PAN`). The ten strings of bulbs are worked out in the shader: the story's world adds their light to every material you put into the scene, through `onBeforeCompile`, and keeps yours if you have one. So: plain `MeshStandardMaterial` or built on it, colour in sRGB, no light baked in, no light of your own. **The lamps are strong: nothing you paint is brighter than about .36 linear (sRGB 162)**, whitewash, paper and Sunday shirts included: old, yellowed, dusty. Brighter things burn out as soon as the white lamp or the powder hits them. Under the merry-go-round a cold moon from the south comes through the boards as well. Everything must hold up in warm light from all sides, in one hard white light from the ground, as a black outline before a lit wall, and in complete whiteness for a tenth of a second.

## Who builds what

| Lane | Files |
|---|---|
| plaza | `art/plaza/`, `tools/build-plaza.sh`, `src/plaza.js`, `assets/models/j-plaza.glb`, `assets/tex/j-plaza*.webp`, `assets/plaza-CC0.txt`, `dev/plaza.html`, pictures in `dev/shots/plaza-*.jpg` |
| ride | `art/ride/`, `tools/build-ride.sh`, `src/ride.js`, `assets/models/j-ride.glb`, `assets/tex/j-ride*.webp`, `assets/ride-CC0.txt`, `dev/ride.html`, pictures in `dev/shots/ride-*.jpg` |
| crowd | `art/crowd/`, `tools/build-crowd.sh`, `src/crowd.js`, `assets/models/j-crowd.glb`, `assets/tex/j-crowd*.webp`, `assets/crowd-CC0.txt`, `dev/crowd.html`, pictures in `dev/shots/crowd-*.jpg` |
| kids | `art/kids/`, `tools/build-kids.sh`, `src/kids.js`, `assets/models/j-kids.glb`, `assets/tex/j-kids*.webp`, `assets/kids-CC0.txt`, `dev/kids.html`, pictures in `dev/shots/kids-*.jpg` |
| sound | `tools/build-sounds.mjs`, `assets/snd/`, `assets/sound-CC0.txt`, the two lists at the top of `src/sound.js`, `dev/sound-check.mjs`, `dev/sound.html` |
| story | everything else: `src/fair.js`, `src/fair-map.js`, `src/fair-world.js` (night, light, bulbs), the picture in the lens, the photograph, his new poses, tests |

Every class puts its things into the world by itself, at the places in `fair-map.js`, in world coordinates. `.g` is added to the scene as it is. Every `at(...)` or `where(...)` gives back a reused Vector3.

## Lane plaza: `src/plaza.js`

```js
static needs = { models: ['j-plaza'], tex: [...] }
new Plaza(assets)     // .g, a Group in world coordinates
plaza.bulbs           // ten numbers, 0..1: how bright each string burns (HOOKS). At 0 the glass is grey and dead. The story sets them
plaza.strings         // ten arrays of Vector3: where the bulbs of each string hang. The light of the place is worked out from these
plaza.lamp            // 'mast' | 'work' | 'fallen': the lamp at WORK stands (mast, work) or lies on the ground beside the camera (fallen), its glass glows in the last two
plaza.lantern         // 0..1 how bright the lamp on the mast burns
plaza.prize           // Group: a card with a painted 1, .10 x .14 m, and a rosette of ribbon .11 m across with two tails. Origin at the pin, front towards +z. The story pins it on him, he wears it to the end, and she sees it from .8 m: small, handmade, not a red disc
plaza.wind            // 0..1 how hard it blows: paper flags, strings of bulbs, the canvas, the cloth of the stalls
plaza.at(name)        // 'post' (where the middle scarecrow's bar meets its post), 'ribbon' (where the mayor holds it: he, `cup`, stands at (4.75, -2.5) then)
plaza.update(dt)
```

- **The square**: trodden earth with confetti, straw, corn husks and footprints, a drain along the fronts. Adobe and plaster house fronts on all four sides at the edges of `SQUARE`, 4.5 to 6 m high, uneven roof edges, colours that sixty summers have bleached, doors and barred windows, every one of them dark. **The south side is a wall for shadows**: calm, pale, in its middle a small white chapel with a bell gable about 9 m high, nothing sticking out more than 20 cm. Alleys between the houses in the corners, black.
- **Strings** from the mast to `HOOKS`, sagging by `SAG`: twisted cable, small clear bulbs of the time every 55 cm, with a visible thread of light in them. Between them, across the way from the merry-go-round to the steps, lines of cut paper flags (papel picado): thin, many colours, holes cut in patterns of your own. They flutter and let light through.
- **The mast**: a tree trunk with cleats, a tin-shaded lamp at its top.
- **The steps** (`STEPS`): rough planks on trestles, the front row stands on the ground. Behind them the **canvas** (`CANVAS`): a travelling photographer's painted backdrop, a field of maize under a big moon, painted by hand, folds in it, rope through eyelets, two poles, a little torn at the bottom. No scarecrow is painted on it.
- **The row** (`ROW`): five posts with a crossbar. On four of them scarecrows that children and grandmothers made: a gourd with a painted grin in a nightshirt, one in a wedding dress with a broom for hair, one with a cooking pot on its head, a very small one in a baker's apron. Cards with 2, 3, 4, 5. They are funny and a little sad, stuffed with husks, and nobody could be afraid of them. The middle post is bare: he stands there himself.
- **Three stalls** (`STALLS`): masks (twenty of them hang there, all faces), tin toys and pinwheels, food (a clay pot, steam, embers that glow). Awnings, crates, a paper lantern each.
- No writing but what is needed: the numbers, and on the canvas nothing. No name of a real village.
- Budget: 110 000 triangles, GLB under 1 MB, pictures under 1.2 MB, at most 30 draw calls.

## Lane ride: `src/ride.js`

```js
static needs = { models: ['j-ride'], tex: [...] }
new Ride(assets)      // .g, a Group in world coordinates
ride.speed            // how fast the merry-go-round turns, radians a second. It changes slowly by itself, a heavy thing. ride.turned: the angle
ride.bulbs            // 0..1 the ring of bulbs under its roof
ride.board            // 0..1 the loose board at LOOSE: 0 shut .. 1 swung aside, hanging from one nail
ride.gaps             // [[angle, width], ...] every gap between the boards, angle round ROUND from the south (0) over the east (PI / 2), width in metres
ride.crank            // 0..1 how fast the crank of the barrel organ at ORGAN goes round. Nobody turns it
ride.camera           // Group: the plate camera on its wooden stand, the lens at LENS, looking north
ride.glass            // Mesh: the front of the lens, GLASS in radius, bulged, uv 0..1 with 0,0 at the bottom left. The story puts its own moving picture on it
ride.cap              // 0 the lid is on the lens .. 1 it is off and hangs from its string
ride.under            // 0 nobody: the cloth hangs flat behind the camera. 1 the photographer: his bent back under it, two legs, worn shoes at SHOES. 2 somebody much bigger with a wide hat under it: only the cloth, his body is the story's
ride.fights           // 0..1 how wildly the cloth bulges and jerks
ride.hand             // 0..1 the photographer's hand sticks out at the side with the rubber ball that opens the lens. 0: the ball hangs from its tube
ride.presses          // 0..1 the ball is squeezed (whoever does it)
ride.flash()          // the powder on the pan at PAN has gone off: smoke stands over it and drifts away for five seconds
ride.at(name)         // 'ball', 'pan', 'lens'
ride.update(dt)
```

- **The merry-go-round** (`ROUND`): a small one, travelling from fair to fair, turned by hand or by a mule once, built by a carpenter with a saw and a lot of paint. A canvas roof with scallops, a mast, a floor of boards, two rings of wooden animals: horses, a bull, a rooster, a pig, a hare. Carved by hand, chipped, glass eyes, all with open mouths. They go up and down on their poles. Mirrors in little frames round the middle. From 25 m, in the light of its own bulbs, it is the most beautiful thing of the evening; from below and as a shadow on the south front the animals gallop as giants.
- **Under it** (`gap` high, she crawls there): the dusty ground, the iron foot and a big wooden wheel with teeth that turns slowly round the hub, spokes with the floor on them passing overhead, cobwebs, a lost shoe, a paper bird. Boards all round from the ground to the floor, upright, with gaps of 2 to 4 cm between them; two gaps of 7 cm at the north-west and the east, wide enough for an eye. The lamp on the ground at `FALLEN` shines through them, and that light must fall in stripes on dust and on whoever is in there. So the boards have to be real geometry, thin and honest. One board (`LOOSE`) hangs from one nail.
- The gaps in `ride.gaps` are also where the story draws its sheets of light: the list must say exactly where your real gaps are, or light and stripes on the ground come apart. The loose board is at `LOOSE`; he looks in there, and his arm comes in as far as `LOST`.
- **The organ** (`ORGAN`): a small barrel organ on two wheels with a monkey made of wood that claps.
- **The plate camera**: dark wood, brass, leather bellows, a stand with three wooden legs, a brass lens as big as a saucer in front (`GLASS`) with a rim one can see from 2.5 m, a black cloth. This is what the player looks at for a whole minute from 2.5 m, and then with the eyes of a child who cannot look away: from .8 m. The pan with powder on a pole beside it.
- Budget: 90 000 triangles, GLB under 1 MB, pictures under 1 MB, at most 25 draw calls. The animals may be instances.

## Lane crowd: `src/crowd.js`

```js
static needs = { models: ['j-crowd'], tex: [...] }
new Crowd(assets)     // .g, a Group in world coordinates
crowd.put(id, how)    // one of PEOPLE: 'photo' on the steps, upright, arms down, looking south | 'frozen' at the other place, in the middle of what he was doing | null gone
crowd.at(id, x, y, z, yaw)   // the same person anywhere else, in the pose he has
crowd.shakes          // { id: 0..1 }: knees, hands, what he holds. 1 is somebody who will not stand it much longer
crowd.lifts(id, k)    // 0..1 the mask is lifted by the chin, up to 50 degrees on its band. Behind it is a face in the dark, turned away as far as it can
crowd.mask(id)        // Group: the mask alone, origin in the middle of its back, front towards +z
crowd.falls(id)       // the person is gone and the mask drops where the head was, bounces, rocks on its nose and lies still. Lying masks stay
crowd.runs(m)         // 'jaguar' runs, m metres further. Between that and at() he is all the story needs: legs, arms, the lantern swinging
crowd.lights          // { id: 0..1 } the lantern of 'lantern' and 'jaguar', the candle of 'candle': glass and flame. The story puts the light there: crowd.at('lantern') and so on
crowd.lantern         // Group: a small lantern somebody has put down on the ground, burning. Hidden until the story puts it somewhere and shows it
crowd.hand            // Group: the mother's right hand with half a forearm, as it lies on a child's shoulder from behind: origin on the shoulder, fingers over the collarbone towards +z, forearm going up and back. crowd.grips 0..1: how hard
crowd.update(dt)
```

- Thirteen people (`PEOPLE`) from about six bodies, two poses each, everything else by cloth, size, colour and mask. A village of poor people in their best things, 1928: white cotton shirts and trousers, straw hats, a waistcoat, long skirts, shawls (rebozo), one uniform jacket of the band, sandals and worn boots. The mayor is `cup`: he is the paper sun and the fat one.
- **They all wear masks**, so nobody needs a face that can speak. The masks are what one remembers: paper and paste, painted by hand, chipped, holes for eyes with nothing in them but dark, a string at the back. A sun, a moon, a jaguar, a dog, a bull, a bird, a fish, a skull with flowers, an old man, a devil with a tongue, a hare, a goat, for the mother a doe. Your own drawing, no mask of a film, a game, a living tradition one could name or a person.
- **The two dancers** (`he`, `she`) waltz in the first scene: the story turns them round each other with `at()`, each .26 m from the middle, one turn in four seconds, half of that way backwards. They hold each other, joined hands out to the side, and her skirt swings with the turning. They pass 2.5 m before her eyes.
- In the first scene everybody else stands about in one of the two poses, where `EARLY` in `fair.js` puts them, and moves a little: heads, a hand, weight from one leg to the other.
- **Frozen** means: caught in the middle of something, weight on one leg, a hand in the air, the shawl still swinging. From 5 m one has to see at once what each of them was doing. They breathe as little as they can: a chest, a hem, a finger. Look at photographs of people at village dances and of street performers who stand still.
- On the steps she sees them upside down and small in the lens, and when she looks round, from below and near. In the square she walks past them at arm's length, by a hard light from the ground.
- Budget: 9 000 triangles a head at most, 110 000 in all, GLB under 1.3 MB, pictures under 1.2 MB, at most 30 draw calls.

## Lane kids: `src/kids.js`

```js
static needs = { models: ['j-kids'], tex: [...] }
new Boy(assets)       // .g, a Group. Origin on the ground between his feet, he looks towards +z
boy.at(x, z, yaw, y)  // every frame. He walks by himself from how far he is moved: small quick steps, now and then a skip. More than .6 m at once is a jump, not a step
boy.be(mode, rate)    // 'stand' | 'hugged' pressed against somebody behind him, whose arms are round him, looking up at her | 'crawl' on hands and knees | 'held' hanging by the collar from a hand above, legs dangling | 'pulled' flat on the ground, one arm stretched out before him, holding on
boy.look(p)           // a Vector3 in the world, or null
boy.led               // Vector3 or null: where the hand is that holds his right hand
boy.wheel             // Group: the tin pinwheel, in his left hand. boy.spin 0..1 how fast it turns (it turns by itself, runs down by itself). The story may take the group away from him
boy.fear, boy.laughs, boy.says   // 0..1
boy.where(name)       // 'head' 'mouth' 'handL' 'handR' 'collar' 'wheel'
boy.update(dt)

new Girl(assets)      // .g, a Group. She is the player: the camera sits in her eyes
girl.at(x, z, yaw, y) // like his
girl.view(yaw, pitch) // where she looks, in the world. Head, neck and a little of the shoulders follow
girl.eye              // Vector3: between her eyes, in the world. The story puts the camera there
girl.head             // the meshes of head, hair and mask in one Group: the story hides them from her own camera and shows them to the lens and to the lamps
girl.leads            // 0..1 her left hand holds his right hand, a little before her, where she sees both at the lower left edge of the picture
girl.hugs             // 0..1 she has pulled him in front of her: both arms round him, one hand closes over the pinwheel
girl.reach(p, k)      // her right hand goes to p, a Vector3 in the world
girl.crawls           // 0..1 on hands and knees, eyes .5 m above the ground
girl.fear             // 0..1
girl.led              // Vector3: where her left hand is. Give it to boy.led
girl.update(dt)
```

- **The boy** is five, 1.06 m tall, big head, thin neck, ears, a gap in his teeth, hair somebody cut round a bowl, a white shirt that was his cousin's, short trousers with braces, scabby knees, sandals. The owl mask is pushed up on top of his head and looks the other way. He is not afraid for a long time: he looks at everything. By lantern light from 60 cm he has to be a child one wants to protect: this face carries the whole chapter. Children of that age do not stand still: weight from one leg to the other, a hand in the mouth, looking up at her.
- **The girl** is ten, 1.34 m, two plaits with ribbons, a white Sunday dress with embroidery round the neck, a cardigan, boots. The player sees her hands, sleeves, the front of her dress, her boots. Her fox mask is pushed up as well. **The lens sees her face from 2.5 m, by the white lamp, large, for half a minute, with his face beside it**, and so does the photograph: wide-eyed and very still. The story puts `girl.head` on a layer that only the lens and the lamps see, so everything that belongs to the head is in there and nothing else.
- On the steps he stands at her left hand (`boy.be('stand')`), not in her arms: both look into the lens.
- **Hold still** (SPACE) everywhere else is `girl.hugs = 1` and `boy.be('hugged')` within .35 s, whatever they were doing: he is pulled against her, his hair and the owl mask come up at the lower edge of the picture, so that the owl looks at the player, and her right hand lies over the pinwheel.
- People of this game are made out of MakeHuman's CC0 base (`art/folk/people.py`, `art/her/human.py`, `art/teo`, `art/don`), and that base has children (`macrodetails/*-child`). Take the way that gave the best face.
- Budget: 26 000 triangles for him, 24 000 for her, GLB under 1.3 MB, pictures under 1.2 MB.

## Lane sound

Names to add. Same ways and same level as the sounds that are there: recordings under CC0 where there are good ones, otherwise made. The licence is checked on the page the file comes from and written down in `assets/sound-CC0.txt`. No clipping, no hum that is not meant, loops without a seam, onset within 15 ms. Any tune is your own: no melody anybody could know.

| Shots | What |
|---|---|
| `powder0` `powder1` | a pan of flash powder goes off, 3 m away: a soft huge whump, a crackle, a small echo from the house fronts, 1.2 s |
| `lid` | the lid comes off a brass lens and hangs on its string, .4 s |
| `ball` | a rubber ball is squeezed and a wooden camera goes clack, .5 s |
| `upsteps` | thirty people climb wooden steps, laugh, push, and settle, 3.5 s |
| `hush` | a crowd goes quiet, 1.5 s |
| `laugh` | a village laughs at a joke, outdoors, 2 s |
| `applause` | the same people clap, 2.5 s |
| `rattle0` .. `rattle2` | the wire handle of a tin lantern taps once against its tin, .15 s: the hand that holds it shakes. The story plays them faster and faster |
| `pops0` .. `pops3` | a string of bulbs goes out: a tick, a dying hum, one glass that cracks, .6 s |
| `mask0` `mask1` | a mask of paper falls on earth, hollow, rocks, .8 s |
| `lifted0` .. `lifted2` | a claw under a paper chin, the string creaks, .7 s |
| `lampfalls` | the lamp on its stand topples over: iron, glass that holds, the light buzzes, 1.4 s |
| `undercloth` | a short fight under a heavy cloth, shoes on earth, no voice, 1.6 s |
| `caught` | a man runs, a great wing, his cry is cut off in the first half second, a hat falls, 1.8 s |
| `feels0` .. `feels2` | long nails feel about in dust and on wood, .9 s |
| `boylaugh` | a boy of five giggles, surprised, 1.4 s |
| `boyno` | the same boy, a small sound with a shut mouth, .5 s |
| `blows` | something with a big chest blows gently, 1.2 s |
| `kidin0` `kidin1` `kidout0` `kidout1` `kidgasp0` `kidgasp1` | a girl of ten draws in her breath and holds it, lets it go, cannot hold it any longer: takes the place of the player's own breath in this chapter, same length and level as `inhale`, `exhale`, `gasp` |
| `tray` | paper slides into a tray of water in a small room, 1 s |

What is there already and is used here as well: `heavy0-3` (weight on boards), `knuckle`, `coat`, `sniff`, `wing`, `wingopen`, `mangasp`, `runs`, `cloth`, `hinge`.

| Loops | What |
|---|---|
| `organ` | a barrel organ plays a waltz, outdoors, 20 s or more, a little out of tune, one note always missing. The game slows it down and speeds it up, so no reverberation in it |
| `fair` | the fair: voices without words, a dog, a frying pan, glasses, a child far away, 20 s |
| `ride` | the merry-go-round turns: wood, a dry axle once a turn, 6 s |
| `pinwheel` | a tin pinwheel turns fast, light ticking, 2 s. The game changes its speed |
| `kidbreath` | a girl of ten breathes quickly and tries to be quiet, 5 s |
| `arc` | a big lamp on the ground hums and spits, 5 s |
| `redroom` | water drips, a small lamp hums, 6 s |

All together under 650 KB. The game asks for every name on the list when it loads: a name may stand in `src/sound.js` only when its file is there.

## What became different

**The story** (most of this comes from four readers who saw the chapter for the first time)
- Nobody pins the ribbon on. The mayor holds it up beside the cup, the dancers pass, and when they are past it hangs on the scarecrow and his head has turned. Before she looks at his face she looks down at the pinwheel that turns in her brother's hand, because that is what he looked at.
- In the glass he stands high enough to be found: `CLOSE` in `src/fair.js` is the lens. It has to show the hat when the photographer says "with the hat".
- After every flash the row that is gone from the steps stands in the dark square behind the camera, masks on, and does not move. That is what she looks at for most of this scene, so that is where it has to happen. Only her mother is not among them.
- He begins with the man in the lantern light right before her (`ORDER`), so that she sees what the sign talks about before she has to use it.
- The loose board creaks as soon as she is near it, and he comes. Nobody waits there for the next mask.
- The pinwheel stands in the dust before the boy goes back for it, with light on it, or nobody knows what he is looking for.
- In the bargain his hand comes over the boy's shoulder and lies on his shirt (`grip` in `deals()`). A claw behind the collar cannot be seen from the front.
- He has only one way of killing here, `closes()` (`fair.death`, so that `dev/die.mjs` tests it): on his feet he opens his wings and shuts the coat over the picture, under the boards he comes on all fours with his face in the light. Whoever stands where he steps is taken out first.
- A scene reached by playing on is not the same as a scene started directly. The view through the lens once stayed on into the next scene, and every test that began there was fine. `dev/flow.mjs` and `tests/fair-go.mjs` play from one into the other.
- He does not only look in at the loose board. Three boards of the merry-go-round are broken off at two places (`HOLES`, angles round `ROUND`, `HIGH` above the ground): first he looks in from the far side, then right beside her. He comes on all fours (`crawl`), because a head hung between his knees falls to the side. `Prowl` in `src/fair-map.js` is that round, tested.
- Holding still for him under there: his knees bend first, then his face comes down. When it is in the hole she must not move. The sign says so, twice.
- The broken boards are cut away in the shader of `ride.fence` (`breaks()` in `src/fair-world.js`), for the light and for its shadow. `world.holes`, `world.hush`, `world.legs`: where light comes in there, how dark it gets when he stands before it, his legs in the stripes.
- He keeps the pinwheel. It is the price, it sits in his hatband for the rest of the chapter, and sixty years later it stands in the old man's empty chair (`src/wheel.js`, `src/house-world.js`): he gives it back when he breaks the promise.
- The photograph hangs in two places of the game: over the old man's sideboard and over the loudspeaker of La Última (`src/photo.js`). It is taken in the game itself: `dev/photo.sh` puts everybody on the steps, exposes 32 times while the village moves and he does not, and `art/photo/print.py` makes an old print of it (`assets/tex/j-photo.webp`). Take it again when somebody in it changes.
- His face close to hers is lit from below and from a hand's width, or the owl on her brother's head burns white: `lit(-.22, .27)`.

**The merry-go-round**
- `ride.now` is how fast it turns at this moment. The wheel under the floor turns against it.
- The loose piece is four boards on one door that swings inward, on its west end; `ride.leaf.a` says how far it is open. It knocks when it falls shut. If she kneels right behind it the leaf passes close before her eyes.
- `ride.fence` are the upright boards, `ride.gaps` has 117 entries, the last four belong to the loose piece, two are .07 m wide (-2.371 and 1.555).
- `ride.under` from 1 to 2 is seen happening (his legs kick and are drawn up, 1.25 s). Every other change costs 40 to 60 ms once: do it behind black or behind the flash.
- After `ride.flash()` the powder is ash until the lid is on again and nobody has been under the cloth.

**The square**
- With `lamp = 'fallen'` the house fronts in the south answer the lamp twice as strongly: the giants on the wall are what one looks at. They are largest a few steps away from the camera.
- `plaza.wheels` turn in the wind on the second stall; their places come out of `art/plaza/stalls.py`.

**The crowd**
- Thirteen people with a body, an age, hands and clothes of their own, each in two poses; the mother has only the one on the steps. 109,673 triangles in the file, 29 things to draw if everybody is there.
- `crowd.at(id)` without a place gives back one vector that is used again: copy it. For `lantern`, `jaguar` and `candle` it is where their light is, for everybody else the mask.
- `crowd.at(id, x, y, z, yaw)` also makes that person live a little: head, breath, weight. The dancers step by themselves by as much as they are moved; more than half a metre in one call is a jump, without steps. Their hands join when both are frozen and closer than .7 m.
- `crowd.put()` puts a fallen mask back on. A fallen one lands on the ground, or on the boards if its owner stood on the steps.
- The running jaguar is made to be seen from behind and in the dark. From the front his poncho cuts into his thighs.
- The mother's hand is fitted to the girl's shoulder. If the girl's shoulder, her pose or the hand's place in `src/fair.js` changes, read `art/crowd/shoulder.npy` out of the game again and run `hand.py`, `masks.py all` and `pack.mjs`.
- `tools/build-crowd.sh` makes all of it in two and a half minutes. It wants `PY=` a python with numpy, scipy and Pillow, clang, and Blender with the MPFB add-on.

**Sounds**: `plank0` `plank1` came in addition, a board of the fence breaks.

**The children (`src/kids.js`)**
- The girl is 1.28 m tall with her soles, not 1.34: a child's proportions with her eyes at 1.18 m, or .5 m when she crawls.
- `Boy.needs` lists the files of both. The two find each other through a variable in the module, so there is only one pair at a time, and `boy.update(dt)` runs before `girl.update(dt)`.
- He holds his right hand out by himself when he stands still in `stand`, nobody leads him, she is within 1.1 m and `boy.look(...)` points at her eyes. `girl.reach(p, k)` near his middle then lays her palm under his hand and not at p.
- `boy.wheel` can be taken away: his left hand hangs empty by itself. `boy.body.attach(boy.wheel)` gives it back.
- `boy.g.position` is not where he is while he is led (up to .17 m ahead, .47 m when he skips), pulled (.25 m) or hugged (.10 m behind): ask `boy.where(...)`.
- `girl.view(yaw, pitch)` takes the body's heading, as `girl.at` does.
- Her plaits are open on the side that lies on her chest: never film her from behind and near. Never film the two walking from outside, his raised hand is before his forehead.

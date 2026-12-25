# After the mill: how the parts fit together

The last two parts of the story. Read `BUILD.md`, `DESIGN.md` and `STATION.md` first: same engine, same measures, same budget, same rules for assets. Metres, x east, z south, y up. A body with `rotation.y = 0` faces +z.

## What happens there

**The ninth.** The mill yard on the next night. No rain, no wind, moonlight. Ines, the player, hangs tied on her post at (4.5, 31.5), a sack over her face, and looks west across the yard. The radio on her chest talks, but not to her: "Teo? One more box. Then go home." Headlights. It is her own old van. A young man gets out, in the same jacket she wears, with a box that loses straw. He leaves the hazard lights on: orange, dark, orange, dark. In one orange the door of the mill is shut. In the next one it is open. In the third one *he* stands in it.

After a whole game of holding still she has to move: every key rocks the post and makes the ropes creak. Teo comes back, lifts his torch into her face and sees her blink. Behind his shoulder a hat comes closer, and it comes because she moved. She goes stiff. Teo sees it and goes stiff as well, out of fear, and that saves him. The face comes slowly between their two faces and smells one, then the other.

One thing still moves in this yard: the hazard light. He goes to it, lays his hand over it, it glows orange through his claws, goes dark, glows again. Behind his back Teo cuts her down. She takes his hand and leads him, past the thing at the lamp, twenty metres to the back of the van. Teo does everything she does, one second later. Before the thing looks round, its neck cracks. The rear doors stand open. Inside hangs her raincoat. She gives it a shove: something moves in there. He comes round the van, passes between the two of them, climbs in, the van sinks on its springs, he holds the coat until it is quiet, and then he hangs himself up beside it and folds his wings. That is how he sleeps. They shut the doors. In the cab Teo cannot get his belt in, because his hands shake.

**Return to sender.** The road again, the mirror again. Two coats hang in it now. In the first bend one of them sways. The other one does not, and then it lifts its head. Her hands on the wheel are what moves: hold still, and the van drifts to the edge of the road. In the next bend the raincoat sways, he turns to it, and she may steer. The third time his hand comes through the little window in the back wall and lies down on Teo's shoulder. At the filling station the old woman waves out of habit. No van has ever come back. She comes out and stops under the lamp at (1, -7.5), eight metres before the windscreen. The rear doors creak. He walks past the side window, past the bonnet, and she freezes in the middle of her wave, hand up, smile on. Now everybody holds still, and the first one to move loses. The lamps click on where he is. Then her lamp goes on and he is not in it: she is alone in the light, and her hand has sunk by two centimetres. We look out of his eyes, "Catch what moves", five sparks are the fingers of a raised hand, and she breaks and runs. Dawn: under the sign stands a scarecrow in a cardigan, one arm up. Wind comes, and she waves.

## Who builds what

| Lane | Files |
|---|---|
| teo | `src/teo.js`, `tools/build-teo.sh`, `art/teo/`, `assets/models/t-*`, `assets/tex/t-*`, `assets/teo-CC0.txt`, `dev/teo.html` |
| gran | `src/gran.js`, `tools/build-gran.sh`, `art/gran/`, `assets/models/g-*`, `assets/tex/g-*`, `assets/gran-CC0.txt`, `dev/gran.html` |
| cargo | `src/cargo.js`, `src/cab.js`, `tools/build-cargo.sh`, `art/cargo/`, `assets/models/n-*`, `assets/tex/n-*`, `assets/cargo-CC0.txt`, `dev/cargo.html` |
| story | everything else: `src/ninth.js`, `src/sender.js`, `src/world.js`, `src/road.js`, `src/director.js`, `src/him.js`, `src/van.js`, `src/lines.js`, tests |

Import from anything, edit only your own. Pictures go to `dev/shots/<lane>-*.jpg`. Nothing you make may change how the parts that are online look today: `Woman`, `Dancer`, the cab with one coat or two.

**First thing, within ten minutes: the class with its whole interface, working, in plain boxes and grey if need be.** The story is written against it at the same time. Then make it beautiful, and keep the interface.

Lights are never made by a part (a new light means every shader is compiled again in the middle of a scare): a part gives the points where light should be and the glass that glows, the story puts one of the lamps there. Materials: `MeshStandardMaterial` changed with `onBeforeCompile`, as in `src/her.js` and `src/folk.js`, as few different ones as you can, and nothing made while the game runs.

## teo.js: the next one

Teo is twenty-five, slim, 1.76 m, brown skin, short black hair under a faded cap, the grey hood of a sweater hanging out of the collar, the same firm's jacket as Ines (`her.body`: dark, a mustard band over the chest, one white reflecting stripe), work trousers, boots, a torch. An ordinary tired young man, no hero and no fool. Afraid, later, in his whole body: shoulders, breath, fingers.

```js
static needs = { models: [...], tex: [...] }
new Teo(assets)               // .g: put it into any scene. It must look right under the mill's moon and hazard light, in the light of one torch, and in the cab, lit by the dashboard
teo.at(x, z, yaw, y = 0)      // where his feet are
teo.be(mode, rate = 5, now = false)
  // 'stand' breathes, shifts his weight. 'carry' a box in both arms (he brings the box himself, teo.box = false takes it away). 'light' torch held up at what he looks at. 'stiff' like a scarecrow, arms a little out, no breath, only his eyes live
  // 'cut' one hand holds on to something in front of him at 1.5 m, the other saws with a small knife. 'led' one arm stretched forward, he is pulled along by the hand. 'sit' in the seat of the van, hands on his knees
teo.speed                     // metres a second. The story moves him with at(), his legs follow: his feet must not slide, forwards or while he turns
teo.look(point)               // a Vector3 in the world: eyes first, then the head, then a little of the chest. null: straight on
teo.hand                      // { L: { to, turn, k }, R: { to, turn, k } } or null, as in him.js: a hand goes to a point in the world, k 0..1
teo.fear, teo.shakes          // 0..1
teo.blink()                   // both also happen by themselves, except when he is stiff
teo.lens                      // Object3D in the glass of his torch, -z is where it shines. teo.torch = 0..1: the glass glows, 0: he has none in his hand
teo.where(name)               // 'head', 'chest', 'handL', 'handR', 'shoulderL', 'shoulderR': a point in the world
teo.box                       // true while he carries one: the same box as `props.box` in the mill, with straw at one corner
teo.sleeve                    // an Object3D with only his right hand and sleeve, holding another hand, for the lower left edge of her view while she leads him: same light, same cloth. teo.sleeve.visible
teo.update(dt)
```

Seen from 1.5 m in torchlight, from 20 m against orange light, for a minute 1.2 m behind her when she looks round, and for three minutes from the next seat. Seated: his hips are at (0, 0, 0) of `teo.g` when he sits and he looks along +z, the seat is 38 cm above the floor of the cab. The body can come from the same free base as Ines and the portraits (`art/her/human.py`, `art/folk/people.py`, `art/folk/couriers.py`: young men are there already). At most 45k triangles, 1.8 MB. The pictures that decide everything, 1280 x 800, field of view 68: from (4.4, 1.62, 31.5) with him at 1.7 m, the torch in his hand lighting the camera and his own chin, the mill behind him; the same with the torch down and one orange light 14 m away on his right; from the driver's seat, looking right, his profile in the glow of the dashboard.

## gran.js: the old woman outdoors

She is `Woman` from `src/folk.js`, and there she ends at the hips. Out here she needs all of herself: the same head, cardigan and dress, below it the rest of the housedress to the middle of her shins, an apron or not, thick stockings, felt slippers. The join must not show. She stays seventy years old.

```js
new Gran(assets)              // extends Woman, needs its files and yours. .g has its feet at 0
gran.wave, .busy, .still, .look(p), .sink   // as before
gran.steps(m)                 // how far she has walked, in metres: slow, small, one hand at the door frame's height, later at her side. The story moves .g
gran.runs(m)                  // 0..3.4: how far she has run. The raised hand comes down, she turns on her heel, hands in front of her, slippers slap, the cardigan flies. 1.7 m a second and it looks like all she has
gran.caught(k)                // 0..1: he has her. Hands up at her face, knees give way
gran.tips                     // five Vector3, the finger ends of the raised hand, in the world, right after update()
new Thanks(assets)            // .g: her scarecrow. A rough post, a straw body, her cardigan and housedress, a sack for a face with her smile painted on it and a few grey threads of hair, one arm down along the bar, one arm bent up with an open glove of straw, a small bell on its wrist
thanks.wind                   // 0..1: she waves. thanks.bell: Object3D of the bell
```

At most 25k triangles more for each, 1.6 MB together. She is also seen by *him*, who sees only what moves: `src/ghost.js` puts its own cloth on every mesh with bones under a group, each bone with its own speed. Look at her with it (`src/his.js` shows how): standing with a trembling hand she is five sparks, running she lights up from head to foot. The pictures that decide everything: field of view 35, from (0, 1.68, 0) with her at (1, 0, -7.5) under a lamp 3 m above her (warm, cone down), hand up, smiling, frozen; the same with him (`src/him.js`, `dev/him.html`) bent down to her, nose to nose; `Thanks` against a grey dawn from 4 m, a little from below.

## cargo.js: the old van, open at the back

The mill draws the van from `w-van.glb`, one closed shell. The new one is the same van in the same place at the same size (`world.vanBody`: centre at (0, 0, 46), nose north; in its own axes nose +z, 2.10 wide, 2.21 high, z -2.40 to 2.40), but it opens. What is behind the doors is the room she has seen in her mirror all night (`v-cargo.glb` in `src/cab.js`: shelves, plywood, a caged bulb, the rail with her raincoat): the same room, the same coat, from the other side.

```js
new Cargo(assets)             // .g with its origin on the ground in the middle, nose +z
cargo.rear(i, k)              // rear door 0 left, 1 right, as you stand behind the van looking in. 0 shut, 1 open by 115 degrees. Two leaves with a small window each
cargo.door(k)                 // the driver's door, on the van's own left side
cargo.bulb(k)                 // the caged bulb. cargo.light: where a real lamp belongs, a Vector3 in the world
cargo.coat                    // the raincoat, turning about its hook. cargo.swing = [side, along] in radians, the hem comes late. cargo.held = 0..1: a hand is on it, it does not move
cargo.sink(k)                 // springs: 1 is the back 7 cm lower. The wheels stay where they are
cargo.hazard(k)               // the four orange lamps at the corners, the glass 0..1. cargo.lamps: their four points in the world, front ones first
cargo.heads(k)                // the two headlights' glass
cargo.wheels(m)               // it has rolled so many metres
cargo.hook                    // { x, y, z, yaw } in the world: where he hangs himself up beside the coat, his feet folded, 1.45 m of room under the roof. He is 2.4 m tall: say in your report how low he has to bend to get in
cargo.edges                   // the outer edge of both rear doors, two Vector3 in the world, where a hand would push
cargo.update(dt)
```

And in `src/cab.js`, for the last drive, the second coat in the mirror. With all new numbers at 0 it must look exactly as today: a long coat and a hat, hanging, that does not sway.

```js
cab.wakes                     // 0..1: the hat lifts, under it there is a face in the dark
cab.eyes                      // 0..1: two pale round eyes. The one thing in that mirror everybody must see at once, also at 1280 x 720
cab.turns                     // -1..1: the face turns to the raincoat (1), or away
cab.holds                     // 0..1: a claw lies on the raincoat and it hangs still, whatever the van does
cab.leans                     // 0..1: he comes nearer, until his face fills the little window in the back wall
cab.belt                      // 0..1: the belt of the passenger seat, 0 hanging beside the door, 1 across the chest of whoever sits there and in its buckle. cab.buckle: Object3D, where the buckle belongs
cab.seat                      // is there: where the passenger's hips go
```

At most 40k triangles and 1.5 MB for the van, the mirror as cheap as today. The pictures that decide everything, field of view 68: from (1.5, 1.62, 51.4), looking into the open van, the bulb on, the coat hanging still, two metres away; from (3.6, 1.62, 38) with the hazard lights on and *him* at the front lamp nearer to you, one hand laid over it; the mirror at 1280 x 720 with the second head up.

## What to hand back

`differs`: whatever does not work as written here, with the numbers the story needs. `cost`: triangles, draw calls, megabytes. `unsure`: what you did not check. A list of your best pictures.

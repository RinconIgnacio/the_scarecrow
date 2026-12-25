# The crossing: how the parts fit together

The part of the story between the filling station and the mill. Read `BUILD.md`, `DESIGN.md` and `STATION.md` first: same engine, same measures, same budget, same rules for assets. `src/crossing-map.js` is the truth for every place. Do not edit it, ask in your report.

## What happens there

One seat, one windscreen, about three and a half minutes, and she never leaves the van. Ines drives on through hard rain, wipers going, twelve quiet seconds. Red in the rain: ding, ding, ding, two lamps, left, right, left, right, and a barrier comes down in front of her. Everybody has waited at a crossing like this at night, alone. Right: black. Left: black. No train.

The bell stops in the middle of a stroke. The lamps go on without it. Three blinks later the left lamp shows a hand closed round the bell, and the right lamp shows the face that belongs to it, between the two lamps, under the brim, turning with them: left, right, left, right. He cannot bear things that move. He lays his other hand over the left lamp, red comes out between the claws, the right one goes on. He lets go of the bell to cover it: ding ding ding. Three things, two hands. Then he has had enough. Crunch, the left lamp. Crunch, the right. He twists the bell off its post and presses it into his coat until it is quiet.

Dark. The headlights, the rain, and one thing in the whole world still moves: the wipers. He turns his head. Between two strokes the rain closes the glass, and each stroke gives him back, nearer: behind the barrier, on this side of it, at the bonnet. He leans over the glass and his head goes left and right with the blades. She must stop the wipers while he looks to the far side. They stop. In four seconds the rain has closed the view: she is safe and she is blind. Then the rain stops in one place. A round patch, as wide as a hat, clears itself. A chin. Teeth. One white eye. He never left.

White light from the right, a horn, the train he silenced the bell for: fourteen wagons, and he exists only in the light between them. Straight. At the rails. Both hands out to hold it still. Nobody. The rain goes on. The barrier goes up. The third turn of the key starts the van, and across the rails, far out, one lamp burns above a door.

## Who builds what

| Lane | Files |
|---|---|
| cross | `src/crossing-world.js`, `tools/build-crossing.sh`, `art/crossing/`, `assets/models/x-*`, `assets/tex/x-*`, `assets/crossing-CC0.txt`, `dev/crossing.html` |
| sound | `tools/build-sounds.mjs`, `assets/snd/`, `assets/sound-CC0.txt`, `src/sound.js`, `dev/sound-check.mjs` |
| story | everything else: `src/crossing.js`, `src/crossing-map.js`, `src/glass.js` (the rain on the windscreen, the blades, the dry patch), `src/post.js`, tests |

The inside of the van is there already: `src/cab.js` (class `Cab`, and class `Road` with the dry road of the first drive) and `src/van.js`. Import from them, never edit them. Whatever a lane makes for looking at its work goes to `dev/shots/<lane>-*.jpg`.

## What the class looks like

`static needs = { models: [...], tex: [...] }`, then a constructor that gets the renderer and `assets`. The world never calls the story. A number the story sets, or `update(dt, camera)`, moves everything.

```js
// crossing-world.js
new Crossing(renderer, assets)  // .scene, .fog
world.torch, .face, .head, .bolt..., .pool  // EXACTLY the same number and kinds of lights as the mill's World makes, with the same shadow settings: see how road.js and station-world.js call World.prototype.lights. He walks from place to place and must keep his shaders
world.way                       // metres still to go, LONG down to 0 where the van stands, then on to OVER when she drives across. Road, verge, poles, post, barrier and rails come towards the van by it
world.drive(off, cos, sin)      // how far the van is off its lane and where its nose points, as uNose in road.js
world.lights(k)                 // the two old headlights, 0..1. They light the rain, the wet tar, the barrier and him
world.red(l, r)                 // the two red lamps, 0..1 each: the ribbed glass, the glow in the rain, red on the post, on whoever stands there (two of the pool lights) and two long red smears on the wet tar right up to the van
world.cover(i, k)               // a hand lies over lamp i, 0..1: a tenth of its light is left, leaking round the edge
world.crush(i)                  // lamp i: glass gone, tin bent, dark for good. A few red splinters fall
world.strike()                  // the hammer hits the bell: a small shiver. world.quiet = 0..1: somebody holds it, no shiver
world.bell                      // Object3D of the bell itself. world.tear() takes it off the post: from then on the story moves it, in world coordinates
world.whole()                   // everything as new, for another try
world.bar(k)                    // 0 up, 1 down. It hangs a little and trembles when it lands: world.nudge(v) sets it trembling
world.train(m)                  // null: none. Else metres the front of the train has come since x = 60 on the right: its lamp lights the rain long before, then the wagons pass
world.signal(k)                 // the white lamp beyond the rails. The wagons chop it: between two of them its light falls on everything near the rails and throws his shadow towards the van
world.glim(k)                   // the far lamp above the door of the mill
world.rain(k)                   // how hard it rains: streaks in the beams and round the red lamps, splashes on the tar, rings in the puddles
world.flash(k)                  // far lightning, a weak one, without a bolt
world.update(dt, camera)
```

## Look

A small country crossing in a flat land of dry fields, worn and real: a tin post with peeling white and black paint, two round black boards with hoods and ribbed red glasses as big as a hand, a bell like an old school bell with a hammer beside it, a cast base with bolts, a wooden or tin barrier with red and white bands and a weight behind, a box with cables, planks and gravel between two rails, reeds in the ditch, a leaning cross sign without words, telephone poles. The road is wet: nearly black, and every light lies on it as a long broken smear. The lamps are the only colour in the world. The train is a goods train: tall dark wagons with ribs, wet, seen from 9 m as black walls that go by with a strip of light between them.

The picture that decides everything: 1280 x 800, field of view 68 degrees, from (0, 1.68, 0) looking at the post, the left lamp lit, the villain (`Him` from `src/him.js`, see `dev/him.html`) standing behind the post at about (2.3, 0, -4.9) with his face between the two lamps, rain falling through the red.

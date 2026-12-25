# The filling station: how the parts fit together

The part of the story before the mill. Read `BUILD.md` and `DESIGN.md` first, they hold here too: same engine, same measures, same budget, same rules for assets. `src/station-map.js` is the truth for every place. Do not edit it, ask in your report.

## What happens there

Ines drives home. The radio, an old woman, warm: "Ines? One more box. Then go home." A small filling station is the only light in the world. Dry, dead calm, crickets, a clear night. Its lamps are like him: **they only see what moves.** Stand still for three seconds and your own lamp clicks off. For a whole minute that is a toy.

The old woman waves behind her night window. The box on the ledge weighs nothing and leaks straw. Seven framed couriers with a black ribbon each, and one empty frame with the ribbon already tied. "Plug in my dancing man, dear. He keeps the birds away": six metres of red nylon with a painted smile stand up by the road and throw their arms about. A scarecrow too.

She fills the tank. From the nozzle she sees the numbers on the pump, the woman behind it and the row of lamps across the empty lorry park, all in one picture. Then the dancer's plug is pulled out behind her. The nozzle clicks off, the crickets are gone, and the woman has stopped in the middle of a wave: hand up, smile on, not blinking. She saw it first. Far out a lamp clicks on. A scarecrow stands under it, head down. Off. Claws. The next lamp, the same scarecrow, nearer. He fools the lamps the way she will have to fool him.

He walks up, stands one metre beside her, and the lamp over her head goes on although she did not move. Then he hears the nozzle swinging on its hose and holds it until it hangs still. He cannot bear things that move. She sneaks to the socket, the dancer roars up, he races past her, folds his wings round it and holds it, gently, until it is quiet. She drives out past him.

## Who builds what

| Lane | Files |
|---|---|
| world | `src/station-world.js`, `tools/build-station.sh`, `art/station/`, `assets/models/s-*`, `assets/tex/s-*`, `assets/station-CC0.txt`, `dev/station.html` |
| folk | `src/folk.js`, `art/folk/`, `assets/models/f-*`, `assets/tex/f-*`, `assets/folk-CC0.txt`, `dev/folk.html` |
| cab | `src/cab.js`, `art/cab/`, `assets/models/v-*`, `assets/tex/v-*`, `assets/cab-CC0.txt`, `dev/cab.html` |
| sound | `tools/build-sounds.mjs`, `assets/snd/`, `assets/sound-CC0.txt`, `src/sound.js` |
| story | everything else: `src/station.js`, `src/station-map.js`, tests |

Nobody touches a file of another lane. Whatever a lane makes for looking at its work goes to `dev/shots/<lane>-*.jpg`.

## What the classes look like

Every class: `static needs = { models: [...], tex: [...] }`, then a constructor that gets `assets`. The parts never call the story. A number the story sets, or `update(dt)`, moves everything.

```js
// station-world.js
new Station(renderer, assets)   // .scene, .fog
world.lamp(i, k)                // 0 dark, 1 lit. The lens, its cone in the haze, its pool on the ground, moths. A real lamp: it snaps on and dies in .1 s, the relay in it is heard by the story
world.window(k)                 // the bulb in the old woman's booth, 1 at rest
world.sign(k)                   // the sign by the road
world.counter(litres)           // the drums on the pump turn: litres and money
world.nozzle(where)             // 'pump' on its hook, 'van' in the filler, 'hand': then it is at world.grip (Matrix4) which the story sets. The hose hangs right in all three
world.swing                     // [x, z] of the nozzle on its hook, metres off plumb. world.push(vx, vz) sets it swinging, world.settle(k) calms it
world.plug(k)                   // 0 lies beside the socket, 1 is in
world.box(on)                   // the parcel on the ledge
world.van(k)                    // headlights. world.vanAt(x, z, yaw, seen = true) moves the van: its light goes with it. seen false: she sits in it
world.face, world.torch, world.pool, world.storm, world.dawn, world.gloom, world.flash(k) // as the mill's World has them. EXACTLY the same number and kinds of lights: torch and head SpotLight, bolt DirectionalLight, sky HemisphereLight, face PointLight, pool of four PointLight. Same shadow settings
world.update(dt, camera)

// folk.js
new Woman(assets)               // .g, feet at 0, looks at +z
woman.wave = 0..1               // hand up. While .busy > 0 the fingers wave, she breathes, blinks and sways
woman.still = true              // from this very frame on nothing moves: hand up, smile on, eyes open
woman.sink = 0..1               // that arm drops by two centimetres
woman.look(point | null)        // head and eyes follow
new Dancer(assets)              // .g, its fan box at 0. Red nylon, painted smile, about 6 m
dancer.air = 0..1               // 0 folded up on the ground, 1 full and throwing its arms about. In between it sags and folds the way nylon does
dancer.hug = 0..1               // squeezed at breast height by somebody holding it, the arms beat slower and slower
dancer.chest                    // Vector3 in the world: where he puts his hands
f-faces.webp                    // eight portraits 4 x 2: seven couriers, sepia, slightly different years, the eighth cell empty backing card. For the frames in station-world.js

// cab.js
new Cab(renderer, assets)       // .g: the inside of the van, driver's eyes at 0,0,0 looking at −z, x right. The story puts it in the scene at her eyes
cab.wheel = -1..1               // it turns, with a little play
cab.radio = 0..1                // the dial glows with the voice
cab.dash = 0..1                 // its small lamps
cab.sway = [x, z]               // what the bends do to everything that hangs
cab.mirror(on)                  // the wide mirror shows the cargo room behind: her raincoat on a hook, shelves, the back doors. A real picture, drawn only while on
cab.coats = 1 | 2               // later there hangs a second one with a hat, and that one does not sway
cab.wipers = 0..1               // where the blades are, for a later part in the rain
cab.update(dt)
new Road(assets)                // .g: an endless straight road at night for the drive: tar with cracks, verge, dry grass, poles with wires, sky. road.run(metres), road.lights(k)
```

## Look

Matches the mill: real, worn, wet or dry but never clean, no cartoon, no neon, no toy colours. Two lights in the world: warm lamps with moths, and a blue night with stars and a low moon behind haze. Between the lamps it is nearly black. The canopy is tin on iron posts, the pump has drum numbers and flaking enamel, the shop is painted plaster over block with a barred booth window, the sign is a tall iron frame with bulbs: **LA ÚLTIMA**. Real old country stations are the reference, not films or games.

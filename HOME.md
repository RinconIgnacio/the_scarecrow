# Home: how the parts fit together

The last part of the story. Read `BUILD.md`, `DESIGN.md` and `SCENES.md` first, they hold here too. `src/home-map.js` is the truth for every place in the flat.

## What happens there

The next night. Lucia, the courier of `sender` (nobody has said her name yet, the radio does in the end), comes home, locks her door and hangs up her jacket. There is one coat too many on the rack. She pulls the plug of the telephone ("No more boxes.") and goes to bed.

One law for the whole chapter, always the same one: **he only sees what moves.** While something else moves he sees nothing but that, and she may breathe. When it stops, she holds still. The things that move, one after the other: the lamp in the hall (it burns while somebody walks), the hem of the wool, the tune he hums, the pinwheel in the draught of the fan, the bell of the telephone.

Everything happens in one picture: from the pillow she looks over her own feet, through the doorway, along the coats, to the front door.

| Scene | Seconds | What she does | What he does | How she dies |
|---|---|---|---|---|
| 0 `comes` | 35 | locks, hangs up, unplugs, goes to bed | hangs on the last hook. Whoever stays close to him or runs past gets taken | `embrace`: the coat opens |
| 1 `sleeps` | 22 | holds still each time the hall goes dark | stands somewhere else every time it is lit | `under` |
| 2 `foots` | 12 | her bare foot sticks out, she pulls it in | lies under the bed. His hand asks for it, palm up | `under`: dragged under the bed |
| 3 `tucks` | 48 | pulls the wool over her head, then lies there | stands at the window as a shadow, mends the hem and hums, tucks her in | `shroud`: sews the wool shut over her |
| 4 `spins` | 33 | keeps the pinwheel still with her breath | sets it in the wool before her face and watches it | `lastbreath`: a palm over her mouth |
| 5 `calls`, `lap` | 25 | answers, or lets it ring three times | lifts the telephone in the lit doorway, listens, kneels down beside her and holds it | `lastbreath` |

Two ends. **She answers** (`says`): a new courier, on her first night, asks what Ines asked in the first chapter. Lucia hears herself say "One more box." and sits behind the wheel (`road`, scene 2, `another`), with a second coat in the mirror. **She lets it ring** (`silent`): he puts the telephone back, morning comes, the coats on the rack swing. The big button of the end menu leads to the other end (`UI.ways`).

`sender` leads here with a telephone that rings in the dark shop. `home.next` and `sender.next` are getters: the places form a circle, and modules cannot load in one.

## The parts

| File | What it is |
|---|---|
| `home.js` | the scenes and the four deaths |
| `home-map.js` | measures, the map she walks on, `Lamp` (goes on when something moves; his eyes are one too), `Wheel` (the pinwheel's laws) |
| `home-world.js`, `flat.js` | the rooms, the light, the front door, the wardrobe, the curtains |
| `bunk.js`, `blanket.js` | the bed. The wool is real cloth: `sinks` presses it down, `grip` pulls it, `lies` 0..1 says whether somebody is in it, `shroud(true)` sews it shut |
| `things.js` | telephone, pinwheel, fan, lamp, the coats |

`now.must()` says when she has to hold still, `now.slack` how long she may be late, `now.way` how she dies then. Every scene sets them and `tick` does the rest.

## Lessons

- He has to be read in a room where the light comes from behind him or from the side. In the doorway he is a cut-out; at the bed only the street lamp is on him, so his face has to be in it. Look at every pose from the pillow, not from the side.
- A blanket seen from inside needs its normals on the outside and no shadow of its own, then shadows shine through it.
- Whatever he does with his hands he does slowly, and one hand stays where it is while the other works. Two hands at once look like a machine.

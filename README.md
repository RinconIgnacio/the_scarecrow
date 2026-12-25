# The Scarecrow: Hold still (Quédate quieta)

A first-person horror game in the browser, about forty minutes long. Three.js, no build step, desktop and touch, English and Spanish.

**Play / Jugar:** https://rinconignacio.github.io/the_scarecrow/

Ines has two boxes left tonight. The first is a television for an old man who sits before his old one and does not dare to move. The last one goes to an old burlap mill. The door jams behind her. The mill is full of hanging scarecrows, and one of them is not a scarecrow. **He only sees what moves.**

The villain is the project's own El Carroñero: same hat, coat, wings and face, on a new skeleton of 148 bones, animated by code.

## Empezar

Nada que compilar. Solo hace falta Node 22 o más nuevo.

```sh
git clone https://github.com/RinconIgnacio/the_scarecrow.git
cd the_scarecrow
npm start            # abre http://127.0.0.1:8124
```

- Cambia un archivo de `src/` y recarga la página.
- `http://127.0.0.1:8124/?part=house&at=2` empieza a media historia. Las partes están en la tabla de abajo.
- Antes de subir algo: `npm install` una sola vez y después `npm test`.
- `main` es lo que se juega en la página pública. Trabaja en una rama y abre un pull request. Nunca `push --force`.
- Ya en obra, para no hacerlo dos veces: una tarde antes de la primera noche (antes de `his`).
- El juego anterior sigue en el historial de `main`.

## Start

Nothing to build. Node 22 or newer is all it needs: clone, `npm start`, open http://127.0.0.1:8124. Change a file in `src/`, reload. Before you push: `npm install` once, then `npm test`. `main` is what people play on the public page, so work on a branch and open a pull request, never force-push. Already being built: an afternoon before the first night (before `his`). The game before this one is in the history of `main`.

Only own or CC0 material goes in, each piece with its line in `assets/*-CC0.txt`. Nothing out of a film or another game. The villain gets better bones and movement, never another body.

## Play

On a Mac a double-click on `Play.command` starts it too. The version number stands at the bottom of the screen.

W A S D walk, SHIFT run, C crouch, E use, SPACE hold still. On a touch screen: left thumb walks, right thumb looks, buttons for the rest. The menu also has volume, mouse, brightness, no flashes, Spanish, and **He hears you**: with the microphone on, a loud noise in the player's own room is a noise in hers (`src/hears.js`; only the loudness is read, on the page itself, and nothing is kept or sent).

The browser remembers the scene she is in. Next time the menu says **Go on**, and **From the start** begins again. **Chapters** in the menu starts any of the thirteen parts. Links with `?part` or `?at` neither read nor change what is remembered.

**Night shift** in the menu is the mill without a story and without an end, and the number behind it is her best night: how many boxes she got out. See below.

## The story, in order

`?part=NAME&at=N` starts in the middle. Each place is one file in `src/` and its scenes are the functions in its `scenes` list.

| Part | Minutes | What happens |
|---|---|---|
| `his` | 1 | The night before. You see through his eyes: black, until something moves |
| `house` | 4 | A television for an old man. The one he has is dying, a tennis match runs on it, and he who sits on the floor before it watches the ball. While it flies she may walk. When the picture goes out, nobody moves |
| `road` | ½ | Ines drives for help. One of the scarecrows by the road stands in her lane, and he passes over her with the old man, across the moon |
| `station` | 2 | La Última, the last filling station. Lamps with motion sensors show where he walks |
| `crossing` | 2 | A railway crossing in the rain. He looks in through the windscreen between two wipes |
| `corn` | 3 | The road to the mill ends at a locked gate, and the key hangs in the maize. In the wind everything moves, so nobody sees her. When it drops, she stands still |
| `mill` | 6 | The mill: window, sack, dark hall, lamps, his room, crank, escape, dawn |
| `work` | 7 | His workshop under the mill. She wakes at his Sunday table, her sleeves sewn to the people left and right of her, and he sits at his machine with his back to them and hums. While the needle runs she may move. Five rooms in a ring, a hunter who learns where she hides, and up to the yard (`mill`, scene 9, `src/eight.js`) for the sunrise |
| `ninth` | 2 | She hangs on a post. The next driver, Teo, comes with a box, and she leads him to the van |
| `back` | 1 | The road back. Two coats hang in the mirror and only one of them is a coat |
| `fair` | 4 | Sixty years earlier, 1928. The night of the village fair, a girl of ten and her little brother. Everybody holds still for a photograph, and he stands in the last row. What she promised him that night is why there are couriers |
| `sender` | 1 | La Última again. Return to sender |
| `home` | 3½ | The next night, the courier's own flat. The lamp in the hall burns only while something moves, and there is one coat too many on the rack. Then the telephone rings. Two endings: answer it, or let it ring |

## The night shift

`?part=shift`, `src/shift.js`. The loading door stands open and the radio wants one more box, and then one more. She walks in, picks it up, carries it out to the dock. Outside is safe: for him that door is always shut (`indoors` in `src/layout.js`).

- The floor under the box gives when she lifts it, and he comes to that spot. She always knows where he is going, never when he arrives.
- After every box the light fails, the motor turns over in the dark and the whole rail swings. When it is back there is one lamp less, and every second time he is one of those who hang there. **Everybody swings and he does not.**
- From the third box on one more thing gets worse: the rail runs, something knocks in the box while she walks, his bell breaks.
- He gets quicker, looks longer and notices sooner with every box (`mood()`).
- When he gets her the night is over. The death card says how many boxes and the best night. Her last three bodies hang where he caught her, and the next night begins at the feet of the newest.
- `localStorage.millMore = { best, nights, at }`. The story's own place (`millAt`) is never touched.
- Measured with the test player: an ordinary one gets 7 boxes out in 5 minutes, a clumsy one 3, one who never slips 9 to 31. `tests/shift.test.mjs` plays two nights in one go.

## Rules of the night

| What she does | What he does |
|---|---|
| Moves where he can see it | Comes for her, and kills her. About thirty ways, five in `src/kill.js` and the others in the places. One key, and she is back at the start of that scene. He keeps her: from then on her own body hangs somewhere along the way, up to three in one part (`src/kept.js`, the places say where in `kept(n)`) |
| Holds still (SPACE) | Walks up, looks her in the face, forgets her. Her breath lasts 14 s with him close and three times as long while he is far |
| Moves at the window | One warning, then he comes through the glass |
| Walks in the old man's room while the ball flies | Watches the ball. The set flickers before the picture goes: that is the only warning |
| Walks in the corn while the wind blows | Sees nothing, every leaf moves. When it drops, one line in the corn goes on: that is him |
| Walks through the frozen fair | Goes from mask to mask and looks under each. While his face is in somebody else's he sees nobody |
| Holds still in the mill, but not on a bar | Picks her up and hangs her where a scarecrow belongs |
| Hangs on an empty bar | Passes her by. With the power on, the rail carries her across the hall |
| Moves while his needle runs (the workshop) | Hears nothing, he hums and does not look up. When the needle stops he listens |
| Hides in the same place twice (the workshop) | Looks there first |
| Shoves a scarecrow (E) | Goes there to calm it. A way to send him off |
| Shouts, with the microphone on | Comes to where the noise was. Holding still does not help while she screams |
| Moves as soon as he walks off | From the second time on his neck cracks and he looks back once. The first look only frightens, after that it counts |

Every death in the same scene makes that scene a little kinder: longer breath, longer grace, shorter looks (`mercy()` in `src/director.js`).

## Files

| File | Job |
|---|---|
| `src/main.js` | The page: menu, loop, which places there are |
| `src/director.js` | Runs a scene: waits, walks, looks, fades, checkpoints, travel from one place to the next |
| `src/his.js`, `house.js`, `road.js`, `station.js`, `crossing.js`, `corn.js`, `mill.js`, `work.js`, `ninth.js`, `back.js`, `fair.js`, `sender.js`, `home.js` | The thirteen parts, each scene a generator that reads like a script |
| `src/work-map.js`, `work-world.js`, `work-kills.js`, `keeper.js` | The workshop in numbers, as a place with every light in it, eight ways he kills there, and how he hunts through five rooms |
| `src/tailor.js` | The villain at work: sews, counts his guests, sets the table, searches |
| `src/shop.js`, `gear.js`, `kin.js` | The workshop's rooms, its machines and things, and the people of cloth at the table |
| `src/shift.js` | The night shift: the same mill, box after box, until he gets her |
| `src/kill.js` | How he kills her, the death picture, the way back in |
| `src/kept.js` | Whom he has killed he keeps: her own body on a cross or on the rail, whose head only turns while nobody looks |
| `src/watch.js`, `pair.js`, `house-map.js`, `station-map.js`, `crossing-map.js`, `corn-map.js`, `fair-map.js`, `layout.js`, `map.js` | Rules and maps in numbers. No graphics, tested |
| `src/him.js` | His body: steps, hands, coat, wings, face |
| `src/player.js` | Walking, looking, breath, bars, touch |
| `src/world.js`, `house-world.js`, `station-world.js`, `crossing-world.js`, `corn-world.js`, `fair-world.js` | The places themselves: light, weather, everything built |
| `src/crows.js`, `props.js`, `glass.js`, `gate.js`, `van.js`, `cab.js`, `cargo.js` | Scarecrows on the rail, things to use, panes that break, the farm gate with its lock, the van inside and out |
| `src/farm.js`, `sets.js`, `tennis.js`, `stolen.js` | The old man's house, his televisions and chair, the match that runs on them, and what is left of it in the villain's room at the mill |
| `src/plaza.js`, `ride.js`, `crowd.js`, `kids.js` | The fair of 1928: the square, the merry-go-round and the plate camera, thirteen people in masks, the two children |
| `src/photo.js`, `wheel.js` | What is left of it sixty years later: the photograph on two walls (`dev/photo.sh` takes it in the game itself) and the tin pinwheel in the empty chair |
| `src/her.js`, `don.js`, `teo.js`, `folk.js`, `gran.js` | Ines, the old man, Teo, the woman at La Última and her dancer |
| `src/hears.js` | The microphone: how loud the player is |
| `src/post.js`, `depth.js`, `ghost.js` | What her eyes see, and what his see: only what moves. `depth.js` makes the corners dark, the torch's beam in the dusty air (`murk` in a world: how much hangs there), the smear of a quick look and eyes that need a moment after a bright light |
| `src/sound.js` | About 300 sounds and 50 loops, each in its room |
| `src/ui.js`, `lines.js`, `style.css` | Words on the glass. The look is written down in `DESIGN.md` |
| `art/`, `tools/build-*` | How models, pictures and sounds are made |

`BUILD.md` is the contract between the parts. `HOUSE.md`, `STATION.md`, `CROSSING.md`, `CORN.md`, `WORKSHOP.md`, `NINTH.md`, `FAIR.md` and `HOME.md` are the briefs those chapters were built from.

## Checks

```sh
npm test                                     # maps, routes, his rules, checkpoints, words, unknown names (needs npm install once)
node dev/story.mjs 'part=mill&at=3' '{"clumsy":4}'      # a player who knows only what is on screen plays from there, in plain node
dev/stories.sh 'part=his|{"limit":2400}' 'part=mill|{"clumsy":4}'   # several of them at once
node dev/die.mjs mill                        # he kills her in every scene of a place, and she comes back where she should. Silent is good
node dev/jump.mjs                            # from every chapter to every other through the menu, nothing left over from the last one
node dev/flow.mjs                            # a scene reached by playing on begins like the same scene after a death
node dev/scream.mjs                          # somebody shouts into the microphone in every part
```

`dev/*.html` show one part of the game alone, in neutral light: `http://127.0.0.1:8124/dev/him.html`. `SCENES.md` says how a scene is written.

## Credits

Everything that is not made here is CC0: `assets/*-CC0.txt`. Three.js is MIT: `vendor/three/LICENSE`. The villain belongs to the project, see `assets/him.txt`.

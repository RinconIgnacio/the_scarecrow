# The Scarecrow

A first-person horror game that runs in the browser, built with **Three.js** and plain JavaScript with local assets and an optional standalone HTML build.

## The Last Harvest

A year after Tomás vanished on Route 9, Lucía and Nico drive past the farm with Lucía’s camera. A truck overtakes them. On the recording, the driver’s seat is empty.

Press **Play** to follow a single story through the chapel, the drain, the farmhouse, the harvest, the cornfield, Last Light Diner, the station, the bell and the mill. **Chapters** unlocks as you play. This campaign uses its own saves.

Choose **El autobús** (English **Bus escape**) for a standalone night on Bus 12. Meet Inés and Dani at Last Light, call dispatch at the back and board at the front door. Once stranded, use zoom or night vision to watch the road. Listen at the dashboard radio, watch who gets up when footsteps cross the roof, and decide who leaves through the rear door. This episode has its own retry and results screen. It leaves campaign progress intact.

After your first checkpoint, **Continue** shows the saved chapter. **New game** asks for a second press before replacing that save. If the scene cannot load, **Retry** reloads the page and keeps the checkpoint.

> Choose **EN** or **ES** on the title screen or in Settings. Spanish is the default. General, Display and Camera preferences are saved locally when browser storage is available.

On the web, the game loads a hunter model sized for your device before enabling Play. A stalled model request gets one automatic retry after 15 seconds without progress. The opening lines ship with the page. The game then fetches short clips in the selected language as you play, with captions available even if audio fails. For a fully offline session, use the standalone build.

The language switch also selects spoken dialogue. Both the browser and standalone game include the same 228 lines in English and Spanish. The six voices were generated with [Fish Audio](https://fish.audio/) and mixed for the game. The two language tracks use separately timed pauses and recorded gasps, breaths and screams. The diner and mill repeat the same take of Nico alongside the cup strike. Playback needs no API key.

With headphones, listen for where a thrown bottle breaks. The hunter’s boots and wings follow its position, even when it moves behind you. Lucía’s own steps grow heavier on hard ground. The buzz of the station lights drops out when the power fails, and the wind outside gives way to dripping water and echoes in the crypt.

## Chapter I · The chapel

Walk with WASD or the left stick. The gold diamond points to the next turn. Pause for the map and clue list. If a second set of footsteps matches yours, stop or crouch.

The red call box and the figure on the road are optional. Press E or tap the hand to answer the knocks. Zoom with Z or the magnifier and keep the figure centered for a battery boost. You can keep walking if you miss either one.

At the chapel, follow the tire tracks behind the building and into the corn. Take the watch and return to the yard. Inside, hold E or the hand button to inspect each clue. The drawings explain what to listen for at the drain.

## The creek trail

Follow Route 9 to the farmhouse. Head west around the house to the lantern on the timber bridge. The trail forks on the far bank. The short path goes through the pump shed. The longer one climbs through the trees toward the cemetery. The planks and the water carry the sound of footsteps farther than the grass. Crouch to cross quietly.

Inside the house, follow the passage behind the photographs. In the barn, the stalls give you a second path around the central aisle. The farm map shows the trails from the start. In the tunnels and the station, the map fills in as you walk.

The pump shed and tractor are original Blender models. `tools/hollow_props.py` rebuilds the two GLBs and can save an editable scene. `route9.js` controls the road, `hollow.js` defines the western terrain and field cuts, and `rooms.js` builds the interior passages.

## Listening to the evidence

Aim with the mouse or drag during the drive. Press **Z** or tap **2×** to zoom on the road or at the chapel. During the drive, hold each subject in the frame until the red line fills. Each optional shot adds 20% battery and a Chapter I log entry. You can skip both and still collect every tape. If the game has captured the mouse during the drive, click anywhere in the scene to toggle zoom. In the crypt, use night vision and zoom together on the repaired jacket pocket before picking up the jacket. Lower the camera with **Q** or **CAM** to recover enough charge to use night vision again.

At Last Light, go to Nico’s table, then answer the payphone. Pay attention to the sound behind the voice. At the mill, the two doors play their answers again when you approach them. Read the captions if you’re playing silently. Hold the interaction control to commit to one door.

The campaign uses the existing farm and actor animations, plus the five clothed adults in `assets/crypt-cast.glb`, the Last Light furnishings and the mill machinery. The Blender export scripts are `tools/crypt_cast.py`, `tools/diner.py` and `tools/mill.py`. The accompanying credit files list the sources.

Tomás hid **five tapes**. Check the tunnels and farm as you explore. The Harvest gives you another chance to collect missing recordings. Each one plays a subtitled recording and adds to the log in the pause menu. Escape with all five for an extra recording after the epilogue. Press Space or Enter, or tap **Skip**, to skip any cutscene.

## Features
- **Storm on Route 9** lights up the wind pump and glints off rainwater in the tire tracks. Listen for the thunder just after the flash. Reduced motion turns off lightning and walking sway.
- **Environmental sound** changes with shelter and terrain. Rain softens as you enter a building and drops to a murmur when you hide in a wardrobe.
- **3D world** built procedurally with Three.js: farmhouse, barn, chapel, road, cornfields, trees, moonlight and dynamic shadows
- **Creature AI** with a state machine — `roam` → `search` → `hunt`, plus scripted `flyby` events
- **Stealth system**: crouching in the corn makes you almost invisible; sprinting makes noise
- **Found-footage HUD**: REC indicator, timestamp, battery meter, night-vision filter, film grain and vignette
- **Rooftop patrols.** In The Harvest and The Wings, watch the farmhouse, barn and chapel. A heavy landing followed by silence means the hunter is watching from the ridge. Stay under cover and move quietly. If it dives, step sideways after the warning.
- **Footsteps overhead.** Listen for a boot followed by a creaking plank. Dust falls from the ceiling below the step. In The House, follow the sound to brace a window before the boards give way. Later, running under the hunter makes a break-in more likely. When the pane rattles, get out of sight or hide before the hunter lands inside.
- **Omens.** Your camera light stutters when it is close. Crows burst off the roofs as it passes. Sometimes a wingbeat or a rustle in the corn is nothing at all.
- **Aerial pursuit.** It stays a mystery at first: at the chapel it is only a black shape, and when The Harvest opens on the farm you never see it. Once you set off from the truck toward the house, heavy wingbeats swell out of the dark behind you and the shadow of spread wings sweeps the ground under your feet. On the farm it can dive at you: break sight during the climb or dodge sideways after the warning. Once the dive starts, its path is fixed. When the bell rings you see only its shadow unfold on the grass and a dark blur as it takes off.
- **Fear and memory.** A red pulse means you leave a short, imprecise scent trail outdoors. Crouch, stay still or hide to calm down. The creature searches around the last sighting, checks the nearest wardrobe and any hiding place you used before. It catches you if it saw you get in, or, after a moment's look, if it already looked inside that wardrobe or you hid there twice.
- **Empty bottles** lie around the farm. Carry up to three and press G (or tap G) to throw one. Breaking glass draws the creature away unless it is watching you. After two distractions it can trace a throw back to its starting point if it saw or heard the launch.
- **Survival resources** include stamina and a battery shared by night vision and the directional microphone.
- **Cinematic cutscenes** use the game's own camera, creature, storm and truck, with lightning timed to each shot. The tracking camera follows the overtaking truck and the flashlight drops through a hinged grate. Nico and Reyes blink and move their jaws to the current voice recording
- **Objective tracker**, hiding spots, pause / game-over / win screens
- **Desktop and mobile controls**: pointer-lock mouse look on desktop; virtual joystick, swipe-to-look and touch buttons on phones, with lighter rendering settings for mobile GPUs
- **Camera evidence** with zoom, infrared markings and battery rewards
- **Artwork** combining local material maps with procedural meshes, canvas textures and Web Audio sound

## Controls
| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look |
| Shift | Run |
| Space | Jump during play or skip a cutscene |
| C / Ctrl | Crouch |
| F | Night vision |
| E | Use an item, open or close doors, enter or leave a hiding place |
| G | Throw a bottle |
| Q | Raise or lower the camera, or toggle Nico’s flashlight while the camera is broken |
| Z | Toggle 2× optical zoom and directional listening |
| Esc | Pause, check the map or resume |

In the drain, pick up the flashlight and follow the red light to the valve. The flashlight button replaces the camera button until you find Tomás’s camera. The recording can be skipped.

**On phones / tablets:** left joystick to move, swipe the screen to look, and silhouette buttons: a running figure (run), a jumping figure, a crouching figure, the camcorder under a moon (night vision), an open hand (use / hide) and a bottle (throw). At the top, the camcorder raises or lowers the camera, the bars pause and the magnifier toggles zoom. Best in landscape.

Pause with Esc or tap Ⅱ to see the farm map. The arrow shows your position and heading. Circles mark outstanding tasks and ticks mark completed ones. Switch to Tomás’s tapes to read the recordings you found. The map and transcripts also work when on-screen objectives are disabled.

Headphones recommended. Zoom in to listen for footsteps and wingbeats in front of you. A wall blocks amplification. The meter pulses with the sound and the battery counter shows remaining seconds at the current draw. Optical zoom still works when the battery runs out.

Center a mark with night vision and zoom for 1.65 seconds to record it and restore up to 25% charge. On touchscreens, tap the magnifying glass with a second finger while steering. Tap again to zoom out. Sprinting cancels zoom. Lowering the camera saves power and makes you harder to spot.

The creature follows loud footsteps even after losing sight of you. Walls muffle sound. Use the rear crawl gaps to break a chase. The reduced motion setting also softens the capture sequence.

### Doors, pursuit and capture

The house, barn and chapel each have a pair of front doors and a low rear exit. Press E from either side to move the leaves. Sprint for a quicker push. Closed doors break line of sight, but the creature can force the front doors open. Crouching into a rear exit opens it automatically. Only the player fits. All three hiding places have moving doors.

The creature has a separate flight sound. Its whistle is rare, fades with distance and stops when it leaves a walking search. The chase score fades in on detection and cuts out for the roar. The capture sequence includes blood and dismemberment.

## Run it
Run `python -m http.server 3000` in this folder and open http://localhost:3000/. For offline play, run `python bundle.py` and open `The-Scarecrow.html`. See [HANDOFF.md](HANDOFF.md) for PC setup and deployment.

GitHub Pages serves `main`. All links, including the former night and opening links, lead to the nine chapters of The Last Harvest. Legacy save data stays separate.

## Playtesting

From the repository root, `python tests/playtest.py` generates a separate `playtest.html`. Open it in a desktop browser and reload with touch emulation enabled to exercise both input paths. The checks use scripted positions and time steps with drawing disabled. They include safe landings beside all three roofs, lightning with reduced motion, and a full campaign run: every chapter from the prologue to the epilogue, each goal finished at its real item, rewind and chapter select. Verify the actual artwork, frame rate and sound separately in the game.

`python tests/playtest.py pacing.html pacing.js` builds a page that prints each chapter's pacing lower bound instead.

The four zones outside the farm live in `crypt.js`, `diner.js`, `station.js` and `mill.js`. See [ZONES.md](ZONES.md) for the scene contract.

With the game served locally on port 3000, run `python tests/launch.py` to load the actual character assets, start the game and open the pause map with both input modes. Pass the Pages URL as the first argument to test a deployment. Requires Playwright and Chromium. The repository's agents run the same smoke test in ego lite instead (load the build under a subpath, wait for the three models, start, open the pause map).

`tests/probe.sh tests/route.js both` plays seeded runs of The Harvest in ego lite with the real keyboard and touch handlers: a scripted player opens doors, collects the parts and the padlock key, crouches through the hide-out, returns to the truck and hides in the nearest wardrobe when the creature hunts nearby. It fails only if a run gets stuck or the page throws. `python tests/route.py` runs the same script in Playwright Chromium.

To measure performance on your device, play for ten seconds and open **Pause → Settings → Display**. The game shows the average FPS and render resolution for the latest active play interval. This information stays in memory and clears when you change graphics settings or restart.

## How it was built
Designed and iterated with AI-assisted development (Claude). I directed the game design, mechanics and atmosphere, then tested, debugged and tuned the AI behavior, difficulty and controls.

## What I learned
- 3D scene setup in Three.js: cameras, lighting, shadow maps, fog and materials
- First-person controls with pointer lock and simple collision detection
- Building enemy behavior as a finite-state machine
- Game loop timing with `requestAnimationFrame`
- Using AI as a development partner while staying responsible for testing and design decisions

## Note
The current visual pass includes AI-generated artwork and a rigged creature adapted from the supplied Blender model. See [character credits](assets/character-credits.txt) for the hands, traveler and creature, including the gait measurements taken from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu). Three.js r128 uses the MIT license. Anton, Barlow Condensed, Lacquer and Share Tech Mono are bundled under the SIL Open Font License. See the notices in assets/.

### Crows and sound

The title starts moving automatically, including when reduced camera motion is enabled. Use the control beside REC to pause it. In a new run each of the three front roof slopes gets one or two crows. Walking within 7 m or sprinting within 14 m of a perch triggers flight. These distances use the ground plane. The birds are ambient and do not affect enemy AI.

The speaker button starts or mutes menu music. A first click elsewhere in the menu also enables it, except when starting the game. The music slider is independent of master volume. The title fades in over 6 seconds and fades out over 1.4 seconds on Play.

Sound effect licenses and credits are listed in assets/audio-credits.txt. The menu, cinematic score and pursuit use **Low Pressure Swells — Low Bass Continuation** (Take 2), created with [Suno](https://suno.com/) for this personal, non-commercial game. The recording in assets/audio/music/hunt.mp3 is included in the standalone build. It is not licensed for commercial use.

### Title playback

The control beside REC pauses the title or starts it even when reduced motion is enabled. This applies only to the title in the current session. The silent 12-second video uses the same artwork and frame function as the canvas fallback in cover.js. The fallback takes over if playback fails or stalls. Both stop when the tab is hidden or the player starts a game.

With a local server running on port 3000, run `python tests/title.py` (Playwright and Chromium) to compare rendered frames for normal, reduced-motion, saved-preference and blocked-video cases.

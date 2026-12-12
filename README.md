# The Scarecrow

A first-person horror game that runs in the browser, built with **Three.js** and plain JavaScript with local assets and an optional standalone HTML build.

Your truck dies on a dirt road between cornfields. You have no weapons — only a cheap camcorder with night vision and a dying battery. Find the **keys** in the house, the **gas can** in the barn and the **fan belt** in the chapel, then get back to the truck without being seen.

> Choose **EN** or **ES** on the title screen or in Settings. Spanish is the default. General, Display and Camera preferences are saved locally when browser storage is available.

## Features
- **3D world** built procedurally with Three.js: farmhouse, barn, chapel, road, cornfields, trees, moonlight and dynamic shadows
- **Creature AI** with a state machine — `roam` → `search` → `hunt`, plus scripted `flyby` events
- **Stealth system**: crouching in the corn makes you almost invisible; sprinting makes noise
- **Found-footage HUD**: REC indicator, timestamp, battery meter, night-vision filter, film grain and vignette
- **Survival resources**: stamina bar and a camcorder battery that drains while night vision is on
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
| C / Ctrl | Crouch |
| F | Night vision |
| E | Use / hide |
| Q | Raise / lower camera |
| Z | Toggle zoom |
| Esc | Pause |

**On phones / tablets:** left joystick to move, swipe the screen to look, and on-screen buttons for **RUN**, **C** (crouch), **NV** (night vision) and **E** (use / hide). CAM toggles the camera and 2× toggles zoom. Best in landscape.

Headphones recommended.

## Run it
Run `python -m http.server 3000` in this folder and open http://localhost:3000/. For offline play, run `python bundle.py` and open `The-Scarecrow.html`. See [HANDOFF.md](HANDOFF.md) for PC setup and deployment.

Or play it online via GitHub Pages: **Settings → Pages → Deploy from branch → `main` / root**.

## How it was built
Designed and iterated with AI-assisted development (Claude). I directed the game design, mechanics and atmosphere, then tested, debugged and tuned the AI behavior, difficulty and controls.

## What I learned
- 3D scene setup in Three.js: cameras, lighting, shadow maps, fog and materials
- First-person controls with pointer lock and simple collision detection
- Building enemy behavior as a finite-state machine
- Game loop timing with `requestAnimationFrame`
- Using AI as a development partner while staying responsible for testing and design decisions

## Note
The current visual pass includes AI-generated artwork and a procedural enemy adapted from a supplied visual reference. Three.js r128 uses the MIT license. Anton, Barlow Condensed, Lacquer and Share Tech Mono are bundled under the SIL Open Font License. See the notices in assets/.

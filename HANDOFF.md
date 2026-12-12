# The Scarecrow — PC handoff

**Playable checkpoint · 12 December 2026**  
Target repository [RinconIgnacio/the_scarecrow](https://github.com/RinconIgnacio/the_scarecrow)  
Base commit `a108f9d3dc2194872646aa25f0cdb96babfe1030` includes touch controls.

This bundle contains the complete game on main and game-checkpoint. Check git status and git fetch origin before publishing changes.

## Development branch · 12 December 2026

GitHub main and Pages now contain the imported PC checkpoint at `9b5d1ea`. The subsequent work on `game-checkpoint` adds directional listening, better flight and pursuit animation, a capture close-up, distance culling for trees and fixes to pickup lighting, hiding and chase collision. The original artwork and all license files remain in assets. The storm pass adds wet tracks, a working wind pump, moving grass, weathered interiors and stereo rain. The creature plants its feet during pursuit and commits to a clear spot when landing near roofs. The README covers the repeatable browser checks.

## Story pass · 12 December 2026

Claude added the storyline after the Codex session stopped at its usage limit. Codex's unsaved silos, well, cemetery and valley work is committed as found, along with the two foliage textures it generated but never copied into assets (`crown.webp`, `meadow.webp`). **story.js** holds the chapters, Tomás's five tapes and every cutscene shot as data. game.js plays them through `play(name, done)` and stages each shot with a named cue (`sputter`, `flyby`, `bell`, `stand`, `ignite`, `drive`, `watch`, `rec`). Lightning lands on cue by shifting the storm clock (`cineOffset`). English for every story line lives in language.js, and a playtest check fails if one is missing. The desktop and touch playtests each pass 91 checks. Frames of every scene were rendered and reviewed. A real phone, real-time playback with sound and a full human playthrough remain unverified.

Local scripts and the stylesheet load with a `?v=` version so returning browsers never mix cached and new files. Bump it in index.html on every release. bundle.py strips it and fails if any script is left un-inlined.

Scanned surfaces and props are Poly Haven CC0 assets (credits in `assets/polyhaven-CC0.txt`). props.js places the `.glb` props with the r128 `assets/GLTFLoader.js` and swaps their PBR materials for Phong to match the scene's lights. Repack a model as one GLB with 512 px textures before adding it; bundle.py inlines every `assets/*.glb`.

## Play now

Open the separately supplied **The-Scarecrow.html** in Chrome or Edge with hardware acceleration enabled. It includes all assets. The source ZIP is for editing and deployment. Its entry point is **index.html**. Keep the assets directory and its filenames intact.

## Continue on Windows

The easiest way to preserve Git history is to download **The-Scarecrow.bundle**. Install Git for Windows, open PowerShell in the download folder, and run the following commands. Choose a fresh folder if you already have a checkout.

```powershell
git clone -b game-checkpoint ./The-Scarecrow.bundle the_scarecrow_pc
cd the_scarecrow_pc
git remote set-url origin https://github.com/RinconIgnacio/the_scarecrow.git
git fetch origin
git status -sb
git diff --stat origin/main...HEAD
py -m http.server 3000 --bind 127.0.0.1
```

Open http://127.0.0.1:3000/ and press **Jugar**. Press Ctrl+C in the terminal to stop the preview. If `py` is unavailable, use Python 3 via `python` or a local static server such as VS Code Live Server. There is no npm install or build step. Run `py bundle.py` to regenerate the offline file from the current sources.

**ZIP alternative** — Extract the source ZIP and open the extracted folder in Codex. If you have an existing checkout, create a new branch from a clean copy of main and copy the extracted contents into the repository root. Keep the existing .git directory. Review the diff and commit the imported files. If main has changed since the base above, use the bundle route to reconcile changes with Git.

## Publish on GitHub

1. Use a GitHub account with write access. If you lack access, use a fork you control and set origin to your fork URL.
2. Check `git log --oneline HEAD..origin/main`. If it shows new commits, merge origin/main into the checkpoint branch, resolve any conflicts and repeat the checks below.
3. From the bundle checkout, run `git push -u origin HEAD:game-checkpoint`. Open a pull request into main, review it, and merge when ready.
4. In the repository, choose **Settings → Pages → Deploy from a branch → main → / (root) → Save**. Pages configuration may require an administrator. If Pages already deploys that branch and folder, check its deployment status.
5. Verify the URL shown by GitHub Pages. For the original repository the expected default is https://rinconignacio.github.io/the_scarecrow/ . Check that the menu, textures, audio and touch controls load from the project subpath.

## Checkpoint contents

- English and Spanish interface, sunset poster art, camera overlay, controls, pause and settings with browser storage.
- Moonlit road, pickup, wind-driven corn, animated sky, farmhouse, barn and chapel with distinct interiors.
- Enemy modeled in Three.js using the supplied sheet as a reference, with a generated face texture, a layered coat and articulated wings. The underlying geometry is procedural. There is no imported rigged GLB.
- Unarmed survival loop. Collect keys, fuel and a belt, then return to the truck. Pickups attract the creature. Hide in wardrobes or crouch through the rear escape gaps.
- Q lowers or raises the camcorder. Lowering it reduces detection range. F activates night vision and Z changes zoom. Center each optional wall mark with night vision and zoom for 1.65 seconds to record it and recover up to 25% battery. Mobile equivalents are CAM, NV and 2×.

## Where to edit

- **index.html** and **style.css** contain the menu, HUD and responsive controls.
- **story.js** holds the chapters, tape transcripts and cutscene shots. Add a matching English line to language.js for every new story string.
- **language.js** contains dynamic translations. Menu labels live in index.html. Choose ES or EN on the title screen or open General in Settings. Display controls include render scale, brightness, grain and shadows. Camera controls include field of view, sensitivity, inverted Y and reduced motion. Reset affects the active tab and preserves language.
- **game.js** handles interactions, movement, camera, settings, AI, sound and the main loop.
- **weather.js** draws the sky, wet road, grass and rain. The three buildings register their footprints to shelter the player.
- **farm.js** constructs the scenery, crop cells, materials, creature and lighting.
- **assets/** contains art, bundled Three.js r128, fonts and license notices.
- **bundle.py** produces a self-contained HTML copy using Python's standard library.

## Verification and remaining work

Chromium screenshots covered the menu, road, creature, flight, close encounter, truck and interiors. Scripted tests with positioned players and simulated time covered desktop and touch interactions, recorded marks, batteries, crouch gaps, wardrobes, pickups, win, death and retry. Navigation checks exercised doors, fences, flight and landing. The desktop and emulated touch runs each passed 68 checks. The updated branch was tested locally. Pages serves the previous PC checkpoint on main until merge. Real phone performance and a complete uninterrupted human playthrough remain open.

Before release, check the first flyby, scene brightness, wing clipping near walls, performance on your GPU, and the difficulty of returning to the truck. Verify the rights to supplied reference material for any public distribution. Keep the bundled MIT and OFL notices.

## Prompt for the next Codex session

> Continue The Scarecrow from this local game-checkpoint branch. Read HANDOFF.md and README.md first. Inspect git status, remotes and the diff against origin/main. Preserve local changes and do not overwrite newer upstream work. Run the game locally, check the browser console, and playtest the full unarmed survival loop on desktop and a phone viewport. Preserve both English and Spanish, sunset title art, camera evidence mechanic, stealth, crawl exits and touch controls. Prioritize reproducible bugs, frame rate, enemy navigation and chase balance. Keep the setting and story original. Rebuild the offline HTML with bundle.py after edits. Commit the verified changes, push the checkpoint branch to my GitHub repository, and open a pull request. Report the PR URL and remaining GitHub Pages steps. Do not force-push or merge automatically.

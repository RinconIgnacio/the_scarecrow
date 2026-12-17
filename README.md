# The Scarecrow · Route 9

The irrigation pump falls silent. A worker turns away from his radio. By the time Lucía and Nico reach Route 9, someone in a heavy tow truck has picked up their trail.

This [opening preview](docs/ROAD_OPENING_RESET.md) follows a single story from the fields to the pump house. After the 62-second prologue, drive to exit **9B**. Watch the mirror and listen to Nico. If the truck pulls alongside, brake briefly to make room. Turn right at the sign, follow the dirt track and stop by the shed. Get out and follow the radio signal. The preview ends when you keep the recording.

## Play

Serve the checkout over HTTP and open `index.html`, or run `python3 bundle.py` to make a single offline HTML file. The web build uses the local Three.js r128 and project assets.

| Action | Keyboard and mouse | Touch |
|---|---|---|
| Accelerate or brake | W / S or up / down | Gas / Brake |
| Turn | A / D or left / right | Left and right arrows |
| Look around | Drag, release to center | Drag outside the buttons |
| Switch view | C | Round camera button |
| Pause and resume | Escape | Pause, then Resume |
| Hide controls while driving | H | — |
| Get out, record or keep the tape | E | Tap the prompt |
| Walk forward or backward | W / S | Up / down |
| Turn on foot | A / D or drag | Left / right or drag |

The title screen switches between Spanish and English. Settings include steering assistance, reduced motion, look sensitivity and volume. Pause to restart. A wreck or missed exit offers a retry from the road. When local storage is available, parking unlocks **Continue · 9B** on this device. Continue returns on foot and lets you replay the clue. **New game** starts at the prologue. The game leaves previous saves untouched. The older campaign is archived at revision `9d82ea5`.

## Check the drive

Run `node tests/driving.cjs` and `node tests/pursuit.cjs`. The physics step is 1/120 s. The tests compare driving and contact histories at 30, 60 and 120 fps, measure braking on three surfaces, compare glancing, central and off-center hits, and drive through the fork from both retry points. The fixed-input run prints time, contact location, change in speed, yaw impulse, overlap and accumulated damage.

The 1,810 kg pickup and 5,480 kg truck use independent steering and oriented collision boxes. In the assisted full-throttle test, five contacts cost 34% of vehicle condition. Braking for 0.8 s as the truck first draws alongside reduces this to three contacts and 25%. The timing changes with player input. The verge constrains the cars. Distant scenery has no separate collision model.

## Assets in this build

| Model | Size | Origin and treatment |
|---|---:|---|
| pickup.glb | 1,122 KiB | [Mint, CC0](assets/pickup-CC0.txt). Rotated and scaled to 5.12 m, split wheel meshes and added inner treads. |
| farm_pickup_cab.glb | 439 KiB | Project cab. Separate steering, instruments, live rear camera and driver-side crop. |
| blacktruck.glb | 887 KiB | [Mint, CC0](assets/campaign-CC0.txt). 5.4 m pursuing tow truck, wheels split at load. |
| hands.glb | 304 KiB | [DavidFischer, CC BY 4.0](assets/character-credits.txt). Posed on the rim with sleeves. |
| pumphouse.glb and harrow.glb | 792 and 905 KiB | [Original project models](assets/hollow-CC0.txt). |
| double-face.glb | 3,500 KiB | [Project cast, CC0](assets/double-face-CC0.txt). Articulated Nico and pump operator. |
| creeper-mobile.glb | 10,776 KiB | [Owner’s character and rig](assets/character-credits.txt). El Carroñero. |
| crate.glb | 288 KiB | [Poly Haven, CC0](assets/polyhaven-CC0.txt). |

The road uses [asphalt and baked tree billboards](assets/road/CREDITS.txt), [Poly Haven ground, CC0](assets/polyhaven-CC0.txt), the project's meadow, maize and crown textures, and procedural sky, markings and grass. Sound uses the project’s bilingual dialogue and score, [idle and impact recordings](assets/audio-credits.txt), [truck and radio sounds](assets/campaign-CC0.txt) and filtered tyre noise. The title reuses the original cover, [Lacquer](assets/lacquer-OFL.txt), [Anton](assets/anton-OFL.txt) and [Share Tech Mono](assets/sharetechmono-OFL.txt). [Three.js license](assets/three-LICENSE.txt).

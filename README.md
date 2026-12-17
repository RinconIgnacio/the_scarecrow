# The Scarecrow · Route 9

Lucía takes the pickup down Route 9 in the late afternoon. Follow the utility poles through the fields. When the green parking sign appears, slow down and stop beside the pump house on the right.

This development build covers the normal drive in [Milestone A](docs/ROAD_OPENING_RESET.md). It has one start and one destination. The heavier truck is parked. The pursuit, rural prologue and on-foot sequence await review. The older campaign remains in the history at `9d82ea5`. This entry page does not load its scripts or read or change saved chapters.

## Play

Serve the checkout over HTTP and open `index.html`, or run `python3 bundle.py` to make a single offline HTML file. The web build uses the local Three.js r128 and project assets.

| Action | Keyboard and mouse | Touch |
|---|---|---|
| Accelerate or brake | W / S or up / down | Gas / Brake |
| Turn | A / D or left / right | Left and right arrows |
| Look around | Drag, release to center | Drag outside the buttons |
| Switch view | C | Round camera button |
| Pause and resume | Escape | Pause, then Resume |
| Hide controls for footage | H | — |

The language button switches between Spanish and English. Settings include steering assistance, reduced movement, look sensitivity and volume. Pause and open settings to restart. Stopping at the pump house ends this preview. Passing the stop gives you a retry.

## Check the drive

`node tests/driving.cjs` compares 30, 60 and 120 fps, checks the road and reset state, and measures braking on asphalt, gravel and grass. The fixed physics step is 1/120 s. The active files are `driving.js`, `roadland.js`, `roadcab.js`, `road.js`, `road.css` and `index.html`. Historical probes target earlier campaigns.

## Assets in this build

| Model | Size | Origin and treatment |
|---|---:|---|
| pickup.glb | 1,122 KiB | [Mint, CC0](assets/pickup-CC0.txt). Rotated and scaled to 5.12 m, split wheel meshes and added inner treads. |
| farm_pickup_cab.glb | 439 KiB | Project cab. Separate steering, instruments, live rear camera and driver-side crop. |
| blacktruck.glb | 887 KiB | [Mint, CC0](assets/campaign-CC0.txt). Parked tow vehicle, 5.4 m. |
| hands.glb | 304 KiB | [DavidFischer, CC BY 4.0](assets/character-credits.txt). Posed on the rim with sleeves. |
| pumphouse.glb and harrow.glb | 792 and 905 KiB | [Original project models](assets/hollow-CC0.txt). |

The road uses [Poly Haven ground, CC0](assets/polyhaven-CC0.txt), the project's meadow, maize and crown textures, and procedural sky, markings and grass. Sound uses [kyles' idle recording](assets/audio-credits.txt) and filtered road noise. The title reuses the original cover, [Lacquer](assets/lacquer-OFL.txt), [Anton](assets/anton-OFL.txt) and [Share Tech Mono](assets/sharetechmono-OFL.txt). [Three.js license](assets/three-LICENSE.txt).

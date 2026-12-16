# Tests

Every test here is a script that runs inside the game's own script block, in place of its final `frame()` call, so
it sees every game internal. It ends by leaving a `<pre>` as the only child of `<body>`. The runner builds a bundle
of the working tree in memory, serves it from a port of its own, opens it in ego lite (the `ego-browser` command)
and prints that `<pre>`. Nothing is written into the repository and no other server is needed.

## Probes: the regression suite

`tests/probes/` holds one probe per known defect or map check. Each prints `PASS` and `FAIL` lines worded as what the
game should do, so a `FAIL` is a live defect and its line turns to `PASS` when the defect is fixed.

```
tests/probe.sh stealth-7-hide-use-count      # one probe, whole output (name, or a path to the file)
tests/probe.sh stealth-7-hide-use-count 1    # the same on a phone: 0 desktop, 1 touch, both
tests/probes.sh stealth- goals-19            # every probe whose name contains one of the words
tests/probes.sh                              # all of them, about 4 minutes
tests/probes.sh -j 2 --out /tmp/now.tsv      # two pages at a time (default 4); also write the table to a file
```

`tests/probes.sh` prints one line per run (`name  pass  fail  waived  status`) and a total. Status is `ok`, `FAIL`
(a `FAIL` line that is not waived) or `ERROR` (the probe threw, timed out or printed nothing). It exits non-zero
unless every run is `ok`. `tests/probe.sh` exits the same way.

- `probes/RUN.tsv`: the probes that need more than one desktop run at 1280x720 (a phone, a touchscreen laptop,
  another viewport, a run with nothing beside it, a longer time limit). `tests/probe.sh` with no mode runs these rows.
- `probes/WAIVERS.tsv`: probe, a piece of the `FAIL` line, reason. A matching `FAIL` counts as waived, is listed
  under the table and does not fail the run. Empty today.
- `probes/BASELINE.tsv`: the table from a full run before any fix, written with
  `tests/probes.sh --out tests/probes/BASELINE.tsv`. Compare a later run with `diff`.
  Two full runs gave identical counts. One known flaky line: `world-S3-safe-pockets` farm random spots (see its header).

A new probe is a `.js` file in `tests/probes/` that starts with a comment saying what it checks.

## Playtest and pacing

```
tests/probe.sh tests/checks.js both          # the scripted playtest, desktop then touch: "passed N checks"
tests/probe.sh tests/pacing.js               # each chapter's pacing lower bound
```

`python3 tests/playtest.py out.html [script.js]` still writes the same page to a file, to open by hand.

## The Last Harvest

The shipped HTML selects the nine-chapter route even when it is opened with an old preview or night query. The old links share the campaign checkpoint.

Run `tests/probe.sh tests/probes/last-harvest.js both` to check the single menu, chapter sequence, captions, booth and telephone, switching voices after a rewind, and both shutters and endings. `tests/probe.sh tests/checks.js both` simulates reaching the objectives and using the controls with the hunter held off. The survival and navigation probes test the hunter separately. `tests/probes.sh crypt-cast diner mill voices-playback` checks the geometry, paths and audio, including the recurring cup sound.

Run `tests/probe.sh zoom-input` to check zoom during the opening drive with simulated mouse capture and while holding the joystick in portrait and landscape. For a browser check, keep a finger on the view during the drive or on the joystick while walking. Tap zoom with another finger, then tap again. The lens should change once per tap.

Run `tests/probe.sh title-save` to exercise the saved chapter, bilingual replacement warning, loading controls and retry states on desktop and three touch layouts. To test an interrupted startup on a local server, serve a 503 for capture.js and then for the hunter model in separate runs. Restore each file and check that Retry opens the playable title with the checkpoint intact.

## Old links and hosted startup

Run `tests/probe.sh opening` to verify the old preview link still starts the drive, lets the player zoom, saves the jacket clue and continues into the harvest. The old night link should open the same campaign. The original one-night test in `tests/night.js` is historical.

Use a fresh browser origin to test the web build separately from the offline probes. With caching disabled, check that only one cover image and one hunter file load. Mobile should request `creeper-mobile.glb` and desktop should request `creeper.glb`. Inspect the first drive in both languages. The first voice line is embedded, then upcoming clips load from `assets/voices/`.

Run `tests/probe.sh model-retry` to simulate a stall, a successful retry and a persistent failure. On the local server, interrupt the hunter download once and verify that just the interrupted model retries. A transfer that continues to receive bytes should finish even if it runs longer than 15 seconds. Fail both attempts and check that Retry restores the saved game after the server recovers. A stalled script should expose Retry after 20 seconds. The standalone HTML must still play both languages with no network.

### Hearing and objective tuning

Serve the project over HTTP and open [Footstep lab](../tools/footsteps.html). Pick a surface, sprint until the knocks, then walk, crouch or stop. The lab uses the game's pressure curve, rear cues and audio mixer. It loops a constant stride for comparison, independent of stamina and collisions. The radius shown is for open ground. A wall cuts it to 45%. The lab stays out of the game bundle.

- `tests/probe.sh footsteps` checks the turn, capture, rewind, escape, locked belt, camera bearing and hearing at 20, 30 and 60 fps.
- `tests/probe.sh goals-1-checkpoint-state-map` prints the first bearing at each goal alongside its starting position, navigation check and rebuilt state. Bearings are straight lines to the nearest available target. Timers and the two-door choice deliberately have no arrow.

### Random encounters

Run `tests/probe.sh encounters` for desktop and phone controls. The probe walks the same clear stretch of road with a fresh random draw each time. It checks that all five events play before a repeat when all five are eligible, both outcomes of each lethal warning, and cancellation on hiding, hunting, rewinding and cutscenes.

For a manual check, walk past the first wing shadow. Look down or turn away from the staring figure, lower the camera when its image is taken over, and stay crouched until a low pass is over. The voice behind you and the crawling copy are harmless. Tight rooms, a lowered camera and crouching change the set of possible encounters. Stay on a single objective and leave time between encounters. Chases, patrol chapters, the broken camera sequence and the fuel run to the lamp are protected.

## Developer mode

Open the game with `?dev=1`, or tap the title five times quickly, to unlock every chapter in the Chapters menu and to offer
“Skip the opening scene”. `?dev=0` or five more taps turn it off. The choice is stored on the device under the `dev` key.

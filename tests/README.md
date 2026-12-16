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

The shipped HTML selects the nine-chapter route even when it is opened with an old preview or night query. The runner removes the campaign marker for the two archived scripts below.

Run `tests/probe.sh tests/probes/last-harvest.js both` to check the single menu, chapter sequence, captions, booth and telephone, switching voices after a rewind, and both shutters and endings. `tests/probe.sh tests/checks.js both` simulates reaching the objectives and using the controls with the hunter held off. The survival and navigation probes test the hunter separately. `tests/probes.sh crypt-cast diner mill voices-playback` checks the geometry, paths and audio, including the recurring cup sound.

Run `tests/probe.sh zoom-input` to check zoom during the opening drive with simulated mouse capture and while holding the joystick in portrait and landscape. For a browser check, keep a finger on the view during the drive or on the joystick while walking. Tap zoom with another finger, then tap again. The lens should change once per tap.

Run `tests/probe.sh title-save` to exercise the saved chapter, bilingual replacement warning, loading controls and retry states on desktop and three touch layouts. To test an interrupted startup on a local server, serve a 503 for capture.js and then for the hunter model in separate runs. Restore each file and check that Retry opens the playable title with the checkpoint intact.

## Archived Route 9 preview

`tests/probe.sh tests/probes/opening.js both` runs the three-chapter preview on desktop and touch. The runner adds `?opening=1` for this probe and `?night=1` for `tests/night.js`. Verify the standalone build also works with no query and that adding `?night=1` to that build still shows a single story. Try the zoom before the cab close-up, skip it, film the pocket, rewind and play again after the last call.

## La última cinta

Build with `python3 tests/playtest.py night.html night.js` and serve `night.html?night=1` on a disposable local origin in ego lite. Run once with a mouse and once with a coarse pointer and touch events. The opening uses the live hunter. The interaction checks then park it and move the player beside the targets to isolate recording, rewind, both exits and campaign save isolation. Use the regular checks on a fresh origin without the query for the original campaign.

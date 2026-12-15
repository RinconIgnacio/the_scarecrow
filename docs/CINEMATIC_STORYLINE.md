# THE SCARECROW — The Last Harvest: repository-aware creative direction

**Owner request (2026-12-15):** review the actual game, retain its night-vision camcorder, adapt the preferred film-inspired story and visual design, support transitions to larger maps, and avoid accumulating duplicate content. This document replaces the previous hypothetical Godot design. It is the handoff to Codex, not a claim that gameplay has been implemented or tested in this review.

## 0. Read this first — no duplicate game or engine migration
- The actual engine is **Three.js r128 / plain JavaScript / Web Audio / HTML/CSS**, with Blender-authored GLB assets and an optional standalone HTML build. NOT Godot. Continue the actual engine and use AGENTS.md's continuity protocol.
- Preserve Lucía, Nico, Tomás Ibarra, Deputy Reyes, Route 9, the 1979 harvest legend, the original camcorder, localized dialogue/voice bank, current creature model and original music, and working gameplay. Do not introduce Ethan/Sarah or another fictional mythology alongside them. The preferred new story and geography are a migration of their existing campaign, not a second parallel campaign.
- There are already two intentionally selectable modes, original campaign and La última cinta, with separate saves. Do not delete or silently merge either. Reuse the mechanics and story ideas from both; consolidate shared code and resources; propose any mode merger or retirement explicitly to the owner. No third mode.
- Reuse, modify in place, replace where beneficial, then retire obsolete resources only after dependency checks and approval. No duplicate camcorders/HUD/AI, no copy of every scene, no backup folders or duplicate GLBs. Git history is recovery; private source assets stay private. Existing assets and credit/licensing records are preserved.
- Inspect actual working branch, git status, unpublished commits, remote changes and HANDOFF.md/TASKS.md before editing. This audit is based on remote main at c738c592fa6a556659997b46ec24d8c39bc7ceaf; Codex's current local branch may differ. Do not reset, overwrite uncommitted edits or force-push. Development on a branch per AGENTS.md, main reserved for verified stable versions. Before broad or destructive changes, present migration matrix with file paths, compatibility, estimates/risks, and get owner approval. Once agreed, implement one small testable slice at a time, not all new locations at once.
- Checkpoint every meaningful change and every 5–10 min of effective work per AGENTS.md. Update existing HANDOFF.md/TASKS.md in place; no new per-session documents. Commit and push to authorized branch; verify remote SHA. No false claims of visual testing.

## 1. Verified repository inventory (static review)
| Existing component | Evidence | Keep / adapt |
|---|---|---|
| Browser engine + portable build | README.md, index.html, bundle.py | Keep. No Godot migration. |
| Campaign | CAMPAIGN.md, story.js (STORY.campaign, scenes, stage); seven chapters + prologue and epilogue | Adapt existing chapter definitions, cinematic shots and transitions rather than create a new campaign. The script doc may lag actual story.js; code wins for current behavior. |
| Characters/lore | CAMPAIGN.md: Lucía/Nico/Tomás Ibarra, Deputy Reyes, 1979 drought, harvest ritual | Keep canon; expand through tapes and existing mimicry. |
| Alternate story | README.md, STORY.night, game.js: ?night=1, separate saves, evidence and choices | Keep mode compatible; reuse its clues, double, monitor, receiver, knock motif and ending logic where appropriate. No third campaign. |
| Camcorder | firstperson.js (camcorder + hands scene); game.js setNV, cameraMode, powerDraw, drainCamera, updateTape; index.html/style.css HUD | Central mechanic. F NV, Q raise/lower, Z 2x optical zoom and powered directional mic; REC/timestamp/battery. Keep accessibility and touch. |
| Evidence | game.js makeMark/updateTape, fieldmap.js, STORY.tapes | Preserve five tapes, film marks and rewards; use them to justify investigation and carry lore. |
| Current map | farm.js, route9.js, hollow.js, rooms.js, cellar.js, orchard.js, valley.js, silo.js, places.js | Farm, Route 9, chapel/cemetery, house/barn, creek/bridge/pump shed, woodland/corn, bus/lookout. Reuse. |
| Zones | ZONES.md, crypt.js, station.js, game.js addZone/enterZone | Farm/crypt/station already supported. One visible at once; current other groups remain built in memory. Add independent zones only when justified; true lazy loading/disposal is a separate performance change requiring tests. |
| Cinematics | story.js scenes including prologue, chapelSighting, ditch, fall, intro, roof, cruiser, taken, epilogue/ending-related scenes; game.js cinematic staging | Modify existing shot definitions and cues. Chapel sighting ALREADY exists (~19 sec from 6+5+4.5+3.5 s shots), including bundle drop and head turn. No duplicate sequence. |
| Actor | creature.js loads assets/creeper.glb?v=16, skinned actor, Wing_L/R and WingTip_L/R, coat/hat/head/jaw; LOD index | Keep rig and model. Inspect membrane geometry and actual motion; no assumption that additional finger bones exist. Bat-like flaps are required. |
| Hunt / stealth | predator.js, game.js, wingshadow.js, doors.js, crows.js | Keep sensory model, memory, crouch, noise, hiding, flyby, warnings and fair escape. Expand carefully. |
| Mimic and voices | echoes.js, mimic.js, storyprops.js, face.js, audio.js, assets/voices.js, language.js | Use existing double, family knocks, monitor and original voice acting. 228 lines/locale per README; don't invent new voice bank. |
| Sky and audio | weather.js storm/rain/dawn, farm.js materials, audio.js Web Audio HRTF, original music and audio credits | Preserve rain, accessibility and audio. New daylight profile is proposal for prologue/church only; keep the established night look elsewhere. |
| Tests and continuity | tests/README.md, tests/probe.sh, tests/probes.sh, tests/night.js, AGENTS.md, HANDOFF.md, TASKS.md | Run real browser and both input paths, verify live visuals, document results. Prior test results in HANDOFF are not results of this review. |

Camcorder implementation details: powerDraw currently drains NV at 1/82 per second and zoom at 1/328; optical zoom remains available without power. The emergency charge recovery up to 12% with camera lowered is conditional on night mode; don't blindly change campaign balance. Filming marks and battery rewards already exist. Preserve authored hint logic and no mandatory evidence requiring impossible power. A collected flashlight is an existing plot prop; do not turn it into a replacement for night vision. Test battery-zero accessibility, camera transitions and evidence line of sight.

## 2. Film reference study and visual board
Jeepers Creepers (2001) uses a recognizable ordinary rural environment, open daylight tension, an ominous truck, isolated church and exterior drainage pipe, underground discovery, diner, warning from a stranger, police encounter, isolated house, station and industrial end image. Use the emotional functions rather than copying the exact plot, shot choreography, dialogue, film song, costume, truck markings or monster mythology. We retain the Ibarra story and its own harvest ritual. Sources: [contemporary review (LA Times)](https://www.latimes.com/archives/la-xpm-2001-aug-31-ca-40364-story.html), [film plot and production overview](https://en.wikipedia.org/wiki/Jeepers_Creepers_%282001_film%29), [filming locations with images](https://horror-explorer.com/2022/05/18/jeepers-creepers-2001/), [local production reporting](https://www.ocala-news.com/2025/03/21/jeepers-creepers-was-filmed-in-marion-county-25-years-ago/), [then/now location photographs](https://www.thennowmovielocations.com/2018/06/jeepers-creepers.html). Reference review is based on published sources, not a frame-by-frame playback of the film.

### Visuals for Codex — reference-only, no binary copies
These are external reference images, not assets approved for redistribution or screenshots of the game. Use the source page if remote embedding fails. Do not download film frames into the project or trace exact sets; create original geometry and use licensed/own textures.

**Road composition / openness**
![Road and old utility vehicle, film reference](https://www.ecartelera.com/images/sets/23900/23974.jpg)
Source: [eCartelera film reference](https://www.ecartelera.com/noticias/curiosidades-jeepers-creepers-41756/). Read the open horizon, ordinary daylight, tiny human scale, and threatening vehicle silhouette. Keep our Route 9 curves and actual vehicle assets.

**Church silhouette / isolation**
![Churchyard and roof cross, film reference](https://image.tmdb.org/t/p/original/fHx2yp18edAFxXR54N0opI6UBfn.jpg)
Source: [film image listing](https://www.cinebymovies.com/movie/8922/jeepers-creepers). Read the lonely tree clearing, aged roof, cross and crows. Our chapel already exists; enhance it into an imposing original rural Gothic landmark, not a film replica.

**Diner / threshold from safety to isolation**
![Roadside diner film location then and now](https://2.bp.blogspot.com/-KlLInnKkqS4/Wxt9cEBU-DI/AAAAAAAAIkE/Uk-TcIAZgFwE00CUNSQJ9g6TMR9GONgoQCLcBGAs/s1600/Screenshot%2B%25284567%2529.png)
Source: [Then & Now Movie Locations](https://www.thennowmovielocations.com/2018/06/jeepers-creepers.html). Small low building, broad gravel parking apron, warm windows, fuel forecourt and surrounding darkness. Build original version, not same signage/layout.

**Visual art targets (original):** day road: warm straw #B6A473, oak #536444, weathered asphalt #77766F, sky #D3D5CB; chapel: faded ivory #B7AA95, oxidized roof #74564A, timber #66574A; night: cool #19292E, warm lamps #D7A86C, existing REC #FF5039; NV: phosphor green reserved for camcorder, deep blacks and readable midtones; mill: oxidized steel #686B68, rusty orange #80503A, sparse amber industrial lamps. Color values are design targets, not mandatory new shaders.

## 3. Multi-map architecture — one campaign, several zones
Four conceptual map groups, not a mandate to create four new files. Our existing farm is the core and existing crypt/station are independent zone builders. The county can contain more than one independently loaded zone. First inspect current scale, nav bounds, geometry and transition hooks.

```mermaid
flowchart TD
  A["01 • ROUTE 9 — compact prologue / existing road"] --> B["02 • CHAPEL — existing chapel and cemetery"]
  B --> C["CRYPT — existing crypt.js"]
  C --> D["03 • IBARRA COUNTY — existing farm as main exploration hub"]
  D --> E["Diner / fuel stop — optional new small zone"]
  D --> F["Farmhouse / barn / creek / corn / bus — existing"]
  E --> G["Sheriff station — existing station.js"]
  F --> G
  G --> H["04 • MILL — proposed new finale zone"]
  H --> I["Dawn epilogue — reuse existing farm or road"]
```

- Highway: existing road geometry and prologue shots first; separate lightweight travel stage only if it measurably improves performance or staging. Do not duplicate road meshes/vehicles.
- Chapel & crypt: chapel and cemetery already sit on farm; preserve coordinates or explicitly migrate associated tape/goal/door/nav/map references. Existing chapel and crypt may remain two distinct scenes with cinematic fall transition. No redundant church.
- County: reuse farm as largest semi-open hub. Keep Ibarra house, barn, corn, creek/bridge, pump shed, bus, lookout, orchard/woods and existing repair loop. Diner or larger town stretch can load after travel rather than enlarge the farm beyond current navigation limits. Sheriff's station remains a dedicated existing zone. Connect narrative by radio, road or travel cutscenes.
- Mill: genuinely new industrial level only after core migration works; compact, detailed, no vast empty terrain. If silo assets already exist, inspect reuse (silo.js). Use own scene identity.
- Existing enterZone swaps group visibility, colliders, wardrobes, marks, nav/fog and NV settings; preserve this contract. Current canFly is farm-only; inspect whether additional outdoor zones need explicit flight capability rather than treating new interiors as farm. Current bounds ±110m, 1 unit = 1m, zone geometry budgets in ZONES.md; don't arbitrarily stretch global grid. No new competing manager. Update goals/spawns/points, item IDs, zone IDs, stage maps, save schema/version and chapter select deliberately. Lazy loading is optional if measured memory requires it; reuse existing group system first. For major changes, offer migration or clear fallback for old saves rather than silently deleting them.

```mermaid
flowchart LR
  S["story.js: chapters / scenes"] --> E["game.js: enterZone / campaign runner"]
  E --> F["farm"]
  E --> C["crypt"]
  E --> P["station"]
  E -. approved future .-> N["diner / mill"]
  K["Existing camcorder • AI • audio • saves • UI"] --- E
```

Transitions should feel like part of the film: car window shot, engine/radio fade, fall into crypt, door crossing, travel or blackout. Preserve battery, inventory, tapes, checkpoint, companion state and locale according to existing chapter rules; no accidental duplicate actors or sounds. Test skip, pause, reload, rewind, chapter select, both modes and touch.

## 4. Story and cinematic redesign — preferred direction, adapted to actual canon
**Working subtitle: The Last Harvest / La última cosecha**. Keep title The Scarecrow. Original characters and 1979 ritual. Lucía and Nico return a year after Tomás disappeared; Tomás's camcorder and five tapes are central. The entity's mimicry learns voices and memories, but not perfectly. Foreshadow mismatched family knocks and phrases using existing double mechanics. Preserve actual current endings until approved replacement; a false-survivor finale may adapt the existing double ending rather than add another redundant ending. Current campaign target is ~1h45 by CAMPAIGN.md; don't impose previous 3–5h target. Focus quality and pacing first.

### A. Route 9 — enhance existing prologue / ditch
Existing: story.js prologue/tailgate/pass/freeze and ditch/ram/stay; actual opening is stormy night, not daylight. Proposal: start at late-afternoon or overcast golden light to capture the movie's daylight unease, then gradually introduce storm before or after chapel. Keep night prologue if owner or tests favor it; preserve one-night mode's night lighting. Existing weather.js supports storm and dawn, daylight is not verified feature.
Setting: narrow rural road, broad open pasture, wire fences, power lines, old oaks, ditch, worn road paint, sparse houses, wind pump and vehicle silhouettes. Keep existing Route 9 shape and props. Original car/truck assets. No exact film license plate.
Camera: 28mm-equivalent wide horizon, 35–50mm interior, mirror/hand insert, distant compressed silhouette; adjust FOV to actual aspect. Existing prologue 26s approx, extend only where performance/voice timings allow. Lucía drives and Nico films with Tomás's camera; calm sibling exchange establishes relationship. Truck approaches and vanishes. The recorded frame reveals nobody visible at the wheel. Preserve the existing dialogue unless a targeted replacement is needed. Windshield reflections, suspension, eye lines and hands, horn/motor/road sound, static, no full monster reveal. Ditch sequence uses same existing truck staging and restores controls at valid spawn.

### B. Ibarra Chapel — refine chapelSighting, no second cinematic
Existing: four shots (sighting, feed, turn, departing) with camera coordinates, FOV, dialogue, flash and actor cues in story.js; game.js stages them. Actual chapel/drain/evidence goals already exist. Improve the single existing sequence.
Environment: original Gothic rural chapel with stronger bell-tower silhouette, weathered wood, stone footing, steep roof, pointed windows, damaged glass, ivy and damp steps. Keep cemetery/altar/fan-belt/key puzzle, exits and paths usable. A clearing reveals the side of the chapel from the existing road. Corrugated drain mouth beside wall, rust, moss, damp gravel and shadows; keep actual collision and grate geometry. No extra cathedral.
Storyboard targets, adaptable to current shot timing:
| Shot | Framing and animation | Sound/lighting |
|---|---|---|
| Sighting | Moving car view; chapel, parked vehicle, branches in foreground, distant figure | Ordinary wind/insects in day or rain in night; building silhouette readable |
| Feed | Medium-long view of figure adjusting cloth-wrapped bundle and releasing it at drain; believable hands, spine, knees, gravity and prop motion | Fabric, gravel, hollow metallic echo; no graphic close-up |
| Turn | Moment of complete stillness followed by independent head turn; coat and pale hair if model supports them; silhouette over face | Sudden environmental lull; restrained sting, voice timing intact |
| Departure | Return to car and eyeline; road curves away, figure lost behind chapel; optional REC/zoom framing | Engine, wind, Nico's existing warning |
Maintain safe prop cleanup on skip/rewind. Existing feed and turn animation should be refined, not removed/recreated in another file. No shot-for-shot film reproduction.

### C. The Drain — expand camera-driven exploration in crypt.js
Existing: fall cinematic, torch plot pickup, larder, effigy chamber, Tomás's jacket, blocked routes, key/gate/fuel/generator, hide/survive, root shaft to cellar. Preserve goal chain or intentionally tune it; no separate duplicate crypt.
Visuals: brick vaults, wet roots, shallow water, old iron pipes, cloth bundles/effigies, clothes and watches, photographs and cassette labels. Keep existing larder and scarecrow motif rather than copy the movie's body mural. Use phosphor-green NV image with grain, REC and battery HUD; normal view dark but navigable. Warm generator lamp gives real contrast and orientation.
Design: record evidence, examine Tomás's jacket and tapes, hear Nico from above then wrong-direction voice/knock. Use existing spatial mic and echoes where appropriate; distinguish true and false calls by known family knock pattern, subtitles and observable clues. Avoid spending required battery on impossible objectives. Keep stealth, escape via root shaft into Ibarra cellar; no replacement flashlight UI.
Camera: camcorder POV for discovery, one restrained close view of jacket, silhouette beyond grating, then return input. Drips, echo, wet footsteps, cloth movement, breathing and noise that affects AI. No arbitrary forced death.

### D. The House / The Harvest — existing farm as main playable county core
Existing house fuse/radio call to Reyes, barricades and siege; repair truck with key/gas/fan belt and cemetery key; barn, corn, bridges, creek, pump shed, bus, lookout, recordings. This is already the large core. Keep and enrich.
House: aged family photos, Tomás's room, worn floorboards, CB radio in warm lamplight, rattling windows. Use existing family knock/audio mimic from La última cinta; don't add a second dialogue system. A false Nico call comes from the wrong side of house; show silhouette only briefly; player identifies mismatch with captions/audio. Existing barricade and survival timing tested by probes.
Harvest: keep keys, gas, chapel altar belt, chase/hide, optional tape exploration, existing clear pathways and cover. Improve material detail/lighting and cinematic landmarks without multiplying props/triangles. Route 9 and corn paths stay legible. Use crows, wing shadows, weather and brief calm intervals. Optional old radio operator contact (voice or existing NPC) rather than an entirely new farmhouse: delivers local ritual warning through evidence. No forced extra fetch quests.

### E. The Wings — existing chapter and roof sequence
Existing Nico lantern trail, reunion, escape, roof/vehicle attack, aerial AI. Preserve the creature's mystery until the first clear flight reveal. Current actor already has wing roots and tips; use current pose and animation code. Do not make a second skinned actor.
Bat-like wing target: folded leathery membranes close to back, unfold through shoulder and tip articulation, coordinated chest/legs, strong downstroke with delayed tip, folded recovery upstroke, bank/glide and flare/landing. Membranes flex through skinning; inspect actual rig before asking for additional joints. No feather-flapping or bird particles. Crows are separate ambience. Keep silhouette and hat/coat details currently present, but avoid further copying film design.
Sound: existing flap/flight sounds inspected via audio.js and predator.js; improve only if visual/audio reference shows it is needed. Deep air displacement and leathery flaps, wind, claw contact, impact with readable warning. Keep current flight warning, dodge and fixed dive path fairness. Camera zoom and mic can foreshadow movement; never make hearing mandatory without visual/subtitle cue.

### F. Last Light Diner — new short zone only if approved
Film reference function: ordinary refuge. Insert after truck repair/escape and before sheriff arrival, or use a brief stop in a town travel cinematic if scope is smaller. Original diner with fuel canopy, old booths, coffee, phone, local flyers, parking gravel, warm fluorescent light and neon. A clerk/dispatcher receives a contradictory call using Nico or Reyes's voice; use current voices if compatible, otherwise subtitles and a small number of new authorized lines. Let player recover and examine one tape/clue; avoid repeated repair tasks. The scene adds a new location and contrast, not a second hub or alternate mode. Use existing asset helpers and one new zone builder only if needed.

### G. A Road Without Help / The Station — enhance existing station
Existing cruiser arrival, prisoner story, state police radio, missing Reyes, hidden Nico, generator fuel/spark plug, street pursuit and bell. Already a substantial location and story; don't rebuild.
Travel reference: wet rural junction, washed-out bridge, emergency lights, interrupted radio. Use current existing cruiser shot and radio plot (bridge washed out) to imply a wider county instead of requiring kilometers of road.
Station: preserve office, records, holding cells, interview room, back corridor, shed and street. Improve recognizable lighting, monitors/dispatch audio, signs, grounded props and suspense. Existing prisoner lore ties 1979 ritual and family knock together. Power goes off: camcorder NV and mic become useful; lamp/monitor silhouettes and doors create tension. Use existing two-voice motif and monitor/echo logic. Keep current generator and shelter/escape fairness, don't add duplicate power puzzle. The Bell's two boys in interview room is a natural existing setup for false survivor. After station, proposed mill trail via tape/radio evidence; adapt taken/ending cinematic only if owner approves new finale, preserve current ending until then.

### H. The Last Harvest — proposed industrial finale
Film inspiration: industrial isolation at dawn, emotionally unsettling resolution. Original mill/silo complex, corrugated metal sheds, loading dock, silos, old conveyors, steel stairs/catwalks, machinery, records room, relay cabinet and overgrown exterior. Inspect silo.js and reusable props. Compact zone with well-marked objectives, not huge factory.
Plot: Lucía follows Nico's evidence after station; finds Tomás's remaining recording and learns the entity can mimic a person but fails on family-specific memory/knock. Use existing double model/poses rather than another creature. Evidence distinguishes Nico's authentic voice from mimic. Final choice rescue/escape or existing sacrifice/disappearance logic; do not arbitrarily expand ending count.
Cinematics: distant mill at storm's end, slow traversal through metal corridors, radio needle, REC close-up, contradictory voice, reveal or restrained silhouette, dawn aftermath. Audio: metal reverb, drips, electrical noise, original music motif. No film eye-removal recreation. Keep existing ending motif of Nico's jacket on post and still-recording camera, or replace with approved false-survivor variation: Lucía and apparent Nico leave at dawn, a familiar knock or memory response is subtly wrong, original musical motif on radio, cut to REC/static. The existing passenger/double ending already has related material; reuse it. No unsupported shape-shift rule; establish through current double evidence first.

## 5. Camera grammar and visual storyboard concepts
```mermaid
flowchart LR
  A["Open landscape / vehicle"] --> B["Distant chapel silhouette"]
  B --> C["Bundle / stillness / head turn"]
  C --> D["REC POV / green crypt"]
  D --> E["Warm safe interior / radio"]
  E --> F["Dark station / contradictory voices"]
  F --> G["Membrane silhouette / flight"]
  G --> H["Industrial dawn / REC ending"]
```
Visual rule: begin wide and ordinary, hold distant ambiguous threat, then increasingly restrict viewpoint; use camera only when motivated. Do not overuse shakes, jumpscares, zoom, constant rain flash, sudden cuts or same chase loop. Existing reduced motion setting must work in added shots. Dialogue timing must match bilingual voice clips. Use film-inspired art, not film footage.

| Shot environment | Composition / color | Camera use |
|---|---|---|
| Highway | Wide open horizon, warm natural light to storm | Camcorder in Nico's hands, occasional mirror insert |
| Chapel | Bell tower, cross silhouette, foliage, worn wood | Distant optical framing and subtle REC |
| Crypt | Black masonry, phosphor green, isolated warm generator | Player NV, evidence framing, sound localization |
| Farm | Warm lamps against blue-gray storm, corn silhouettes | Raised/lowered camera meaningful, existing HUD |
| Diner | Warm booth / dark windows, neon reflection | Stable conversation, no gratuitous handheld |
| Station | Fluorescent office -> blackout -> generator | NV in dark, monitor/receiver close view |
| Flight | Backlit membrane silhouette, wing shadow on ground | Follow without violent shake, existing warning |
| Mill | Rust and steel, amber lights, dawn beyond doorway | REC and evidence; final camera view ties back to Tomás |

### Existing visual implementation and shot validation
Use existing scene assets and test screenshot scripts rather than importing a folder of reference images. tests/beat-shots.js, tests/shots.js, tests/crypt-shots.js, tests/station-shots.js, tests/title.py and current browser workflow can capture actual before/after frames. Store transient screenshots outside public repo unless owner approves; compare same camera/seed/viewport. Deliver actual rendered screenshots and short clips to owner for visual approval; this handoff has reference imagery, not actual gameplay captures. Preserve title video/cover and existing original models/audio.

## 6. Technical migration and test plan
| Priority | Actual files to inspect / modify | Acceptance |
|---|---|---|
| P0 audit | AGENTS.md, HANDOFF.md, TASKS.md, CAMPAIGN.md, DESIGN.md, ZONES.md, story.js, game.js | Report real branch, code vs docs, no duplicate or destructive action; owner agrees scope |
| P1 prologue/chapel | story.js scenes, game.js cinematic cues, farm.js, weather.js, storyprops.js | Existing cinematic enhanced, bundle/hands/head movement believable, no broken goals or skip state; desktop + touch |
| P2 crypt and camera | crypt.js, firstperson.js, game.js NV/marks, fieldmap.js, audio.js | Night vision central; battery/marks/tapes reachable; all existing exit and checkpoint paths still work |
| P3 farm/flight | farm.js, route9.js, hollow.js, rooms.js, predator.js, creature.js, wingshadow.js, echoes.js, mimic.js | Existing map and AI work; bat-like motion visually verified; no new rig unless needed |
| P4 county transitions / diner | game.js enterZone/addZone, story.js, ZONES.md, fieldmap.js, index.html, bundle.py, language.js | Only add new zone if approved; correct transitions and saves, no duplicate shared systems |
| P5 station and mill | station.js, story.js, game.js, existing assets, optional mill builder | Existing station preserved; new finale justified, coherent lore and actual tested endings |
| P6 consolidation | Existing docs, asset refs, source licenses, tests | Remove only approved verified-unused assets; no regressions or obsolete instructions, both modes functional |

Run tests/probe.sh tests/checks.js both, tests/probe.sh tests/pacing.js, tests/probes.sh (see tests/README.md), relevant camera/zone/flight/language/voices/ending probes, tests/night.js for separate night mode, standalone build and Pages only when authorized. Verify desktop and physical phone when possible, not just emulation. Check camera battery at zone boundaries, save migration/rewind, skip cleanup, world bounds, doors, map accuracy, frame time, rendering and memory. No claiming a test was run if not run. Existing HANDOFF notes prior voice/campaign test results; respect pending physical device and publication verification.

## 7. First assignment to Codex
Read this doc and AGENTS.md, inspect actual branch and current scene/cinematic state, then present a migration matrix with exact files and specific changes, plus actual existing before screenshots where possible. Start with chapelSighting, crypt NV and the Route 9 mood; propose a modest multi-zone roadmap that reuses the existing farm and station. Do not implement all chapters or remove the two modes without approval. After approved milestone, show real before/after visuals, playtest, checkpoint and push the development branch. Update CAMPAIGN.md, DESIGN.md, ZONES.md and README only when their canonical implementation changes; update HANDOFF.md/TASKS.md per protocol, do not accumulate redundant design versions. This document is the only new creative handoff and supersedes earlier Godot/alternate-character assumptions.

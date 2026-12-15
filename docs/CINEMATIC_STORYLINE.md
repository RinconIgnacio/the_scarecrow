# THE SCARECROW — Optional Cinematic Reference Library

## OWNER DIRECTIVE — EXISTING GAME CANON AND IMPLEMENTATION TAKE PRECEDENCE
The game ALREADY has its own story and cinematics. The owner explicitly does NOT want a major collision or rewrite. This document is an optional mood, animation and staging reference only, NOT a production roadmap, replacement campaign, approved narrative, or instruction to build new chapters. This directive supersedes every imperative, work order, chapter name, priority, and acceptance criterion in the archived reference below.
- Preserve the current plot, characters, dialogue, chronology, endings, level structure, triggers, cameras, scenes, audio, and existing work. Do not rename, delete, replace, reorder or merge them with the proposed storyline.
- Inspect the working tree, current branch, local changes, existing story, cinematic scenes and animation assets first, read-only. Do not pull over dirty work, reset, force push or resolve conflicts by discarding changes.
- Identify compatible visual/audio/animation improvements to EXISTING cinematics only: daylight atmosphere, rural environment details, natural camera movement, realistic sound, coat and hair motion, believable physical acting. The drainage-pipe example is a reference ONLY; use it if an equivalent scene already exists, otherwise do not introduce it without owner approval.
- The one confirmed creature art correction is bat-like wing motion, not feathered bird flight. Inspect the current model first; preserve its geometry and rig unless the owner separately approves a necessary change. If it already has correct motion, leave it alone.
- Before implementation, produce a short compatibility audit: current scene/path; optional improvement; potential conflict; proposed scope. Ask the owner which compatible improvements to implement. Do not implement, restructure, create new scenes, or commit gameplay changes merely because this document exists.
- Once specifically approved, make narrowly scoped additive edits, test existing cinematics and gameplay for regressions, and checkpoint in small commits. If an idea conflicts with canon or requires a large change, skip it and report why.
- All story beats, character names, chapter order, alternate endings, era, mythology and milestones below are UNAPPROVED brainstorming examples. Do not adopt them as facts about the current game.

---

## Archived brainstorming reference (non-binding)


Status: archived brainstorming only; superseded by the owner directive above.
Audience: Codex, Godot and Blender development.
Primary inspiration: Jeepers Creepers (2001), particularly daylight rural dread, distant sightings, escalating pursuit and oppressive sound design. Build an original story, creature silhouette, locations, dialogue, shots and mythology rather than reproducing the film shot for shot. Do not use extracted movie assets or audio.

## Non-negotiable creature correction
The owner explicitly corrected the previous concept: wings and wingbeats are BAT-LIKE, NOT FEATHERED. This supersedes all earlier references to crow wings, feather flapping and raptor flight animation. Preserve the existing creature face/body, weathered coat, claws, hunched posture and dark hair with pale streaks wherever compatible with the current model. Do not replace the rig or existing model blindly. Inspect assets first.
- Broad articulated leathery membranes stretched across elongated digit-like supports, with organic folds, asymmetry and weathering. No feather-shaped geometry or feather particle effects on the wings.
- Folded wings sit close to the back and unfold in stages: shoulders rotate, elbows extend, outer digits fan out and membranes tension. Avoid coat clipping; provide appropriate clearance and corrective poses.
- Downstroke: powerful and broad, with the wing tips lagging slightly. Upstroke: elbows fold inward and tips curl; membrane relaxes. Animate spine, shoulders, legs and secondary motion together. Use visually plausible bat-inspired movement for a supernatural humanoid of this scale, not literal biological flight physics.
- Grounded idle: subtle chest movement, finger flex and occasional membrane twitch. Takeoff: crouch, leg push, rapid wing extension, forceful strokes. Flight: alternate powered strokes and glide; bank and pitch naturally. Landing: flare, extend legs, absorb impact, fold membranes.
- Sound: low air displacement, flexible leathery flaps, wind, fabric, claw contact and an original creature vocalization. Avoid bird wing sound effects. Retain crows as environmental motifs only.
- Suggested clips: idle_breathing, walk_hunched, drag_bundle, lift_bundle, release_bundle, head_turn, scent_detection, wings_unfold, wings_fold, flight_takeoff, flight_flap_loop, flight_glide, flight_bank_left/right, flight_land, aerial_attack, coat_wind, hair_wind. Names are suggestions; adapt to current project.

## Campaign outline — The Last Harvest
Setting: isolated rural American agricultural community, summer 2001; late afternoon through dawn. Ethan and Sarah Walker (working names), two siblings returning home, take a rural shortcut. An unsettling distant sighting at a disused pumping station draws them into the mystery. Their car fails after a later encounter. The Scarecrow harvests memories and can mimic voices, creating uncertainty about who is real. No 23-year cycle or copied movie dialogue. First-person playable sequences intercut with controlled cinematic cameras. Long-term target 3–5 hours; build a 20–30 minute vertical slice first.

### Chapter 1 — The Empty Highway
60–90 second opening target. Two-lane cracked asphalt, faded yellow line, dry fields, old fences, utility poles, tall grass, isolated trees, an older car, no modern smartphones or urban traffic. Late-afternoon amber sunlight, slight heat shimmer, natural skies, restrained cinematic grain. Start with low roadside camera and car passing, then reveal landscape. Interior sibling conversation (original dialogue), radio static, ambiguous scarecrow in a distant field, rear-view mirror glance. Crows scatter, ordinary ambience briefly quiets. No full creature reveal.
Animation: suspension movement, steering, driver eye glances and breathing, sibling head turns, hair and roadside grass responding to wind. Audio: engine, road noise, insects, radio signal decay, original licensed music. Return control smoothly.

### Chapter 2 — The Drainage Pipe (priority cinematic)
Reference principle: the original film's daylight discovery beside an abandoned building and drainage opening, with horror arising from seeing something inexplicable from the road. Create our own staging and location.
Environment: disused rural pumping station, warped wooden siding, rusted corrugated roof, dirty opaque windows, concrete steps, faded maintenance signage, weeds in cracks, dead branches and scrub. A wide corrugated drainage mouth, roughly 1.8 m diameter as an art target, opens into darkness beside the station. Add rust, damp streaks, old concrete apron, gravel, uneven ground, scattered debris, trees and a clear line of sight from the passing road. Use sunlight and deep contrast rather than nighttime fog. The distant figure should initially be difficult to distinguish from a human. Keep the wrapped bundle non-graphic.
Suggested original shot sequence, ~35–45 sec, adjust to actual blocking:
1. 0–6s: wide establishing shot from moving car, station framed through passenger window. Trees and grass moving, dust, insects and a few crows.
2. 6–14s: passenger notices a hunched figure carrying/dragging a cloth-wrapped bundle. Telephoto-style distant framing; vegetation partly occludes it. No facial reveal.
3. 14–20s: medium-long angle, creature adjusts grip, lifts bundle with convincing weight and releases it into dark drainage opening. Cloth follows gravity; cut before any graphic detail. Hollow impact and delayed echo, metal resonance and gravel crunch.
4. 20–27s: return to car reaction. Creature freezes, slowly turns head separately from shoulders, seems to notice the car. Use silhouette or a faint amber-eye glint, not a clean close-up.
5. 27–35s: wide shot as the car continues; wind moves coat and pale hair strands, folded membrane subtly shifts underneath. Crows scatter and figure disappears behind building rather than teleporting in view. End on uncertainty and restore control.
Performance: ground footsteps, body weight and hand contact, blend drag/lift/release, avoid foot sliding; cloth physics or baked secondary animation. Camera should obey the moving car's spatial continuity; maintain plausible eyelines, no abrupt camera teleport. Use environmental silence and low original musical motif rather than a loud jump-scare. No copied movie shot composition or dialogue.

### Chapter 3 — Beneath the Earth
Ethan hears possible distress; Sarah remains outside or on radio. Player explores drainage infrastructure via an accessible maintenance route. Damp brick and concrete, shallow standing water, roots, rusted doors, pipes and abandoned belongings spanning decades. Flashlight and occasional shafts of daylight; spatial audio and echoes. Introduce interaction, doors, flashlight, exploration, crouch and sound-aware enemy detection. An unseen voice asks for help, then repeats Ethan's own voice. Door opens, light flickers, control remains or returns immediately; escape sequence. Use non-graphic props and distinct environmental storytelling. This concludes the first vertical slice.

### Chapter 4 — Something in the Rain
Abandoned rural gas station during storm, fluorescent flicker, reflective asphalt, dirty glass, empty aisles, roof runoff. A lightning flash reveals the creature perched with partly folded membrane wings; later flash reveals empty roof. Close shots of rain on leathery membranes and coat, gripping claws, roof contact and heavy landing. Restore a generator while weighing light versus noise. Rain and footsteps must be realistic and spatial, not 8-bit.

### Chapter 5 — The House of Crows
An old farmhouse and barn beside cornfields; elderly resident explains local harvest folklore and the entity's ability to imitate voices. A knock is accompanied by the voice of a deceased loved one. Escalate from distant window sightings to an intrusion and cornfield chase. Interactive doors and windows, keys, movement through rooms, rustling vegetation, believable contact and audio cues. Don't require expensive full physics on every plant.

### Chapter 6 — The Hunt
Siblings separated in cornfields and wooded land. Voice mimicry becomes a navigation hazard. First unobstructed display of bat-like flight: ground launch, powered strokes, bank, glide and a diving supernatural attack. Use original choreography, large wing shadows, air displacement, membrane motion and grounded landing. Gameplay should communicate danger through cues and remain fair; avoid unavoidable attacks or excessive camera shake. Creature uses readable stalk/search/chase/recover states.

### Chapter 7 — The Last Harvest
Abandoned grain mill/silo with rust, old machinery, dim lights and collected possessions. Ethan discovers the creature has learned private conversations and seeks Sarah. Resolve voice-mimic mystery. Proposed endings: sacrifice, both escape, both disappear, or false survivor. Preferred false-survivor cinematic: sunrise, quiet driving, Ethan asks a question only Sarah should know; no response, unsettling membrane/fabric rustle, cut to black. Establish earlier that the entity can imitate appearance or otherwise revise this ending so it follows established lore. Original melancholic main theme over title. Endings are proposals, not mandatory scope.

## Visual and sound direction
Daylight: muted greens, dry yellow fields, believable warm sunlight. Sunset: rusty orange, extended shadows. Night: blue-gray wet surfaces and motivated lighting. Underground: dirty green/amber tones, constrained visibility. Use restrained grain and post-processing; avoid excessive bloom, fog and darkness. Realistic recordings or appropriately licensed/generated audio for wind, rain, steps on different surfaces, door hinges, fabric, wings and ambience. Keep provenance and licenses. Use existing original music if available; do not overwrite it. Dynamic tension layers, quiet intervals, sensible audio buses and spatial attenuation.

## Godot/Blender implementation guidance
Inspect current repository, project.godot, scene tree, assets, creature rig, imported animation library, title scene, player controls, audio and recent commits before changing anything. Use the existing Godot version, project conventions and naming. No speculative destructive refactor. Prefer AnimationPlayer/AnimationTree, Camera3D, Signals, a small cinematic director controlling player input and restoring it on finish/skip, AudioStreamPlayer3D, particles and appropriate lighting. Use existing player/AI architecture where possible; NavigationAgent3D for ground navigation if suitable, explicit safe movement logic for flight. Blender rig: wing roots, shoulder/elbow/digit controls and membrane skinning, corrective shapes as needed. Inspect deformation and model topology. For missing assets, use clearly labeled temporary placeholders and document exact missing requirements; do not claim a real animation was delivered if it is only a transform or placeholder.
Performance: budget mesh/texture sizes, LOD where appropriate, culling, limited shadow lights and particle density; preserve existing assets and settings. Include camera skip, input restore, restart, pause and audio-volume behavior.

## Archived hypothetical work order — DO NOT EXECUTE
1. Read this document and report actual project state, including existing uncommitted/local changes if visible. Do not undo another agent's work. Check Git branch and status.
2. Make a small actionable milestone plan. Prioritize the drainage-pipe cinematic and reusable cinematic infrastructure; then connect the highway and underground scenes. Do not attempt all chapters in one run.
3. Correct wing direction in docs and existing animation logic only as supported by inspected assets; implement the actual bat-like motion if the rig permits. If it doesn't, document exact Blender changes needed and don't fake completion.
4. Build and test small milestones independently, using Godot headless import/checks and a playable manual-test checklist. Validate camera continuity, collision, player control restoration, sound, asset references, performance and visual animation. Record what was actually tested versus not tested.
5. After each completed milestone, make a focused commit and push to the authorized working branch; do not force-push. Update a progress/checkpoint document with last commit, completed work, outstanding bugs, next tasks, commands and asset dependencies. Save progress before approaching usage limits. Avoid committing secrets or large unnecessary binaries. Preserve existing work. If push fails, retain local commits and state exactly what failed.
6. Stop at a stable checkpoint rather than claiming unfinished work is complete. Next session should be able to resume from Git and the checkpoint document.

Hypothetical acceptance criteria (not an assigned task): scene runs without missing dependencies; coherent daytime environment; convincing bundle interaction and head turn; folded membrane wings (not feathers); moving coat/hair if rig supports it; realistic spatial sound; smooth input/camera handoff; clear distinction between temporary and final assets; reproducible test and commit.

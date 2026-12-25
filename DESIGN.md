---
name: Hold Still
description: The words on the glass of a first-person horror game set in a burlap mill.
colors:
  jute: "#b39b74"
  ink: "#0f0b07"
  dyed: "#24201a"
  bone: "#ece2cb"
  cross: "#ee4c2f"
typography:
  mark:
    fontFamily: Big Shoulders Stencil
    fontWeight: 900
  text:
    fontFamily: Big Shoulders
    fontWeight: 600
    fontSize: 20px
rounded:
  key: 3px
spacing:
  edge: 28px
components:
  goal:
    backgroundColor: "{colors.jute}"
    textColor: "{colors.ink}"
    typography: "{typography.mark}"
  rule:
    backgroundColor: "{colors.dyed}"
    textColor: "{colors.bone}"
    typography: "{typography.text}"
  marker:
    textColor: "{colors.cross}"
  key:
    rounded: "{rounded.key}"
---

# Hold Still: the words on the glass

## Overview

Everything the player reads is a piece of the mill: jute, stencil ink and thread. One idea, carried all the way: **he sews people into sacks, and the screen is the inside of one.**

- The title hangs from the rail like the bodies do. The letters sway. One of them has no thread and never moves.
- Things get done a stitch at a time: loading, holding E, the breath left on the STILL button.
- The breath is the sack drawing shut from both sides. Nothing to read: the view gets narrower, then it starts to tug.
- The end shows a tear with one stitch for every time he had her. Untouched is whole cloth.
- With the microphone on, a thread hangs under the rule and trembles with every sound in the player's room. When it turns red, he has heard it too.

Looked at first: Dead Space (what you need to know is worn on the body, not in a corner), old grain sacks at Laurel Leaf Farm (faded weave, crooked mending in dark thread), our own first game (a goal that stays, a marker, a ring). Turned down: the delivery slip (one more thing to read), tailor's chalk (too thin on a phone in the dark).

## Colors

Undyed jute asks for something: goal, hint, STILL, Play. Dyed jute tells you something: the rule, her lines, keys, settings. The red cross is only ever "here": the same cross sits on the goal and over the thing itself.

Every word lies on its own cloth, so neither the dark nor a lightning flash can take it. Measured on the shipped weave: ink on jute 6.2 to 1 (4.0 in the darkest stain, large type only), bone on dyed jute 12.9 to 1 at its worst.

## Typography

Big Shoulders Stencil in capitals for marks of five words or fewer. Big Shoulders, the same letters without the gaps, for everything that is a sentence. No third face.

## Layout

Goal and rule top left, always. Hint high in the middle, her lines low in the middle, the key or the STILL button bottom right. The use button only appears above STILL when there is something to use. Nothing touches the notch or the home bar. The version stands small at the bottom in the middle, in the menu and in play: whoever tests online has to see which one is running. On a sideways phone the hint moves up beside the goal.

## Do's and Don'ts

- Do keep a goal to five words and one line.
- Do write a key as `[SPACE]` in `src/lines.js`: it is drawn as a key.
- Don't add numbers or bars for breath.
- Don't use the red for anything but the cross.
- No component library: there is no shadcn registry in this project, the public one has nothing for a game overlay, and this is plain CSS over a canvas.

# Zones and the campaign runner

The campaign in [CAMPAIGN.md](CAMPAIGN.md) uses four locations outside the farm.
The crypt, diner, station and mill each have their own **zone**. Only one zone is live at a time.
Every zone is built in its own coordinates near the origin, so zones may overlap in space:
the engine hides the others and swaps the colliders and the creature's nav grid on entry.

## Zone module contract

A zone is one file (`crypt.js`, `diner.js`, `station.js`, `mill.js`) defining one global builder:

```js
function buildCrypt(ctx){ ... return zone }
```

`ctx` (given by game.js):

| field | what |
|---|---|
| `scene` | the THREE.Scene. Add everything under one `group` you create, never straight to the scene. |
| `touch` | true on phones: use fewer segments, smaller canvases, no extra shadow-casting lights. |
| `canvasTex(w,h,draw,repeat)` | canvas texture helper from game.js |
| `surface(name,color,rx,ry)` | farm.js scanned material, `name` one of the `assets/<name>.webp` sets (boards, stone, soil, roof, straw, dirt...) |
| `model(file,done)` | loads `assets/<file>.glb` once and calls `done(clone)`, Phong materials already applied |
| `cube(parent,mat,x,y,z,w,h,d)`, `rod(parent,mat,a,b,r0,r1)`, `halo(parent,x,y,z,size,color,alpha)` | farm.js helpers |
| `M` | shared materials: `wood, wood2, dark, metal, stone, white, rust, hay` |

The builder returns:

```js
{
 id:'crypt',
 group,                       // THREE.Group, visible=false at build time
 cols:[{x0,x1,z0,z1,low,top,gap}], // same shape as game.js colliders; walls fully enclose the walkable area
                              // For sight, a `low` collider without `top` counts as 1.0 m tall: crouch cover.
 bounds:{x0,x1,z0,z1},        // inside ±110 m
 interior:true,               // engine hides sky, rain, corn and moon; uses fog below
 fog:{color:0x0b0d0e,density:.09},
 ambient:{color:0x6d7d88,intensity:.25},
 spawns:{start:{x,z,yaw}, ...},     // named player spawns
 points:{generator:{x,z,r}, ...},   // named goal spots for "reach"/"use" goals
 items:[{kind,id,label,x,y,z,mesh}],// interactables; engine registers them with item()
 hides:[{x,z,yaw}],                 // engine builds its wardrobe/hiding place here
 creature:{spawn:{x,z}, flight:false},
 marks:[{x,y,z,yaw}],               // optional night-vision wall marks
 ceilingAt(x,z){},                  // optional: height of the lowest ceiling, roof or lintel over (x,z); Infinity in the open
 surfaceAt(x,z){},                  // optional: footstep surface name: gravel grass wood water stone straw asphalt
 update(dt,t,eye){}                 // optional: flicker, drips, swinging sacks
}
```

Item kinds the engine understands: `tape` (id = tape index in STORY.tapes), `bat`, `bottle`,
`obj` (a story object, id must match a campaign goal), `use` (press E at it, id matches a goal),
`exit` (press E to leave the zone, id = the campaign transition name).

Rules: one world unit is one metre; doorways at least 1.4 m wide so the creature (radius .45 m)
can follow; ceilings at least 2.9 m over rooms where the creature walks, door lintels and awnings at least 2.5 m (the creature stands 2.34 m at most); no flight inside an interior zone.
Keep each zone under about 60k triangles and 8 draw-call-heavy lights (2 on touch).

## Campaign data (story.js)

`STORY.journey` assembles the nine chapters from the existing scenes and the diner and mill scripts. It derives chapter numbers and links from their order. Progress is stored under `the-scarecrow.harvest.`.

A reach or use goal can name a `scene`. Its checkpoint advances when the insert finishes or is skipped. The final use goal maps the two bay points to localized labels in `choices`. Both doors are reachable from the same saved position. The choice commits when the player finishes the hold.

The original chapter format follows.

```js
STORY.campaign=[
 {id:'chapel',chapter:1,zone:'farm',spawn:{x,z,yaw},intro:'chapelSighting',
  creature:'wait'|'stalk'|'hunt'|'off',
  goals:[{id:'walkBack',kind:'reach',at:[x,z],r:6,text:'Vuelve a la capilla'},
         {id:'drain',kind:'use',text:'Revisa el desagüe'}],
  outro:'fall',next:'drain'},
 ...
]
```

Goals run in order unless `any:true`; a goal's `text` shows in the objective tracker.
The engine saves the furthest chapter reached in localStorage and offers it on the title screen.

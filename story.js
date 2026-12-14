// Story data: chapters, Tomás's tapes and the camera shots for each cutscene.
// Spanish is the original script. English lives in language.js like every other runtime string.
// A shot moves the camera from `from` to `to` while looking from `look` to `lookTo`.
// `cue` names a staging action in game.js; `flash` is the second a lightning strike lands.
const STORY={
 chapters:[
  ['CAPÍTULO I','LA GRANJA'],
  ['CAPÍTULO II','LA COSECHA'],
  ['CAPÍTULO III','LAS ALAS'],
  ['CAPÍTULO IV','LA CAMPANA']
 ],
 tapes:[
  {x:-16.6,z:35.6,line:'«Día uno. La granja lleva cuarenta años vacía, pero alguien sigue sacando agua de este pozo.»'},
  {x:24,z:8.4,line:'«Hay plumas dentro del silo. Negras, del largo de mi brazo. Algo duerme aquí de día.»'},
  {x:53.4,z:38.2,line:'«En el pueblo me lo contaron. En la sequía del 79 ataron a un forastero a este poste para que volviera la lluvia. La lluvia volvió. Él también.»'},
  {x:-20.6,z:-66,line:'«Ninguna tumba tiene nombre. Solo años. Uno por cada cosecha.»'},
  {x:-47.8,z:78.2,line:'«Lucía, si encuentras esto: no corras. Nos oye correr. Y cuando suene la campana, ya es tarde.»'}
 ],
 // The fan belt is padlocked to the chapel altar. The key lies on a grave in the cemetery.
 padlockKey:{x:-25.1,z:-70.5},
 // Empty bottles to throw. Breaking glass draws the creature to where it lands.
 bottles:[[3.4,69],[-3.2,21],[-24.5,38.5],[29.6,-3.2],[19.5,12.5],[41,-25.5],[-8.2,-56],[-11,41],[11.5,-40]],
 // The empty post in the north-east clearing, where it all started.
 post:{x:56.6,z:41.6},
 scenes:{
  intro:[
   {dur:5.5,from:[-26,24,128],to:[-8,15,104],look:[0,2,60],lookTo:[2,1,72],flash:.9,line:'Tomás grabó su última cinta en este camino. Hace un año.'},
   {dur:4.6,from:[1.2,.75,66],to:[1.6,.9,70.5],look:[2.5,1,80],lookTo:[2.5,1.1,80],cue:'sputter',line:'La camioneta murió justo donde termina su cinta.'},
   {dur:5,from:[6.8,3.1,88],to:[5.8,3.4,85],look:[16,6,49],lookTo:[15,8.5,50],flash:2.2,line:'La granja Ibarra. Abandonada desde la sequía del 79.'},
   {dur:5.2,from:[.4,1.62,75],to:[.4,1.48,75.4],look:[.4,.3,66],lookTo:[.6,.2,56],flash:2.46,line:'Él decía que algo vivía en el maíz. Nunca le creí.'}
  ],
  finale:[
   {dur:4.4,from:[-22,1.2,-50],to:[-19,1.6,-55],look:[-14,9,-66],lookTo:[-14,10.5,-70],cue:'bell',flash:1.1,line:'La campana suena sola.'},
   // Never a clear look at it: its shadow unfolds on the grass, then a dark,
   // out-of-focus glimpse as it tears off into the sky.
   {dur:3.6,from:[1.2,3.3,38.2],to:[1.3,3.1,38.9],look:[3,0,45.6],lookTo:[3,0,46],cue:'lurk',flash:2.9,line:'Ya sabe lo que viniste a llevarte.'},
   {dur:1.7,from:[2.6,.5,41],to:[2.5,.45,41.2],look:[.6,2.2,46],lookTo:[.3,10,53],cue:'takeoff'}
  ],
  ending:[
   {dur:3.6,from:[1.8,1.25,72.6],to:[1.9,1.3,73.6],look:[2.5,1,78],lookTo:[2.5,1,78],cue:'ignite',line:'El motor tose. Prende.'},
   {dur:4.6,from:[-2.4,.8,55],to:[-2.6,1.1,57.5],look:[2.5,1.1,76],lookTo:[2.5,1,60],cue:'drive',line:'Los faros barren el maíz.'},
   {dur:5.4,from:[3.6,1.5,95],to:[3.1,1.4,92],look:[2.5,1.6,70],lookTo:[2.5,1.4,60],cue:'watch',flash:3.4,line:'En el retrovisor, dos puntos ámbar se quedan quietos en el camino. Esperando.'}
  ],
  // Only after all five of Tomás's tapes are found.
  truth:[
   {dur:6,from:[42,1.45,40],to:[51.8,1.15,40.5],look:[56.6,1.6,41.6],lookTo:[56.6,.6,41.6],cue:'rec',line:'En el maíz, junto al poste, una luz roja sigue grabando.'}
  ]
 }
};

// Story data: the campaign, Tomás's tapes and the camera shots for each cutscene.
// Spanish is the original script. English lives in language.js like every other runtime string.
// A shot moves the camera from `from` to `to` while looking from `look` to `lookTo`; `fov` zooms the lens.
// `cue` names a staging action in game.js; `flash` is the second a lightning strike lands.
// A cutscene is staged on the farm unless `stage` names another zone for it.
const STORY={
 // Chapter 4's own beats: the card shown as each repair part turns up.
 chapters:[
  ['CAPÍTULO IV','LA GRANJA'],
  ['CAPÍTULO IV','EL RASTRO'],
  ['CAPÍTULO IV','EL CAMPO'],
  ['CAPÍTULO IV','EL REGRESO']
 ],
 // One entry per playable chapter (ZONES.md). Goals run in order unless `any`.
 // kind: reach (at or zone point), use (E at an item, `item` defaults to the id), obj (pick one up),
 // collect (several ids), exit (any exit item of the zone), wait (seconds),
 // survive (seconds, hide: also needs hidden or crouched).
 // `say` is radio or dialogue shown when the goal starts; `note` shows when a use goal is done;
 // `early` shows when its item is used too soon; `creature` changes the creature's mode.
 // `chase` on a reach goal: once its grace is over the creature hunts you knowing where you are, in a band behind you.
 campaign:[
  {id:'chapel',chapter:1,title:'LA CAPILLA',zone:'farm',spawn:{x:1.2,z:74.5,yaw:0},
   intro:['prologue','chapelSighting','ditch'],creature:'off',
   goals:[
    {id:'walkBack',kind:'reach',at:[-4,-62],r:7,text:'Vuelve a pie a la capilla',
     say:['Hace un año, mi hermano Tomás desapareció en este camino.','NICO (radio): Dejo las intermitentes. Si te pierdes, búscalas.','NICO (radio): ¿Lu? Dime algo cada tanto, ¿sí?','LUCÍA: Si se corta, como en casa. Dos golpes en la pared.','NICO (radio): Y yo doy el último.','NICO (radio): Cuando éramos chicos, Tomás decía que la capilla tenía un sótano. Nunca le creí.']},
    {id:'ruts',kind:'reach',at:[70,-97],r:5,text:'Sigue las huellas de la camioneta hacia el maíz',
     say:['La camioneta ya no está. Las huellas cruzan el camino y se meten al maíz.','NICO (radio): ¿Lo vas a seguir? Lu, no.','LUCÍA: Solo hasta donde terminen las huellas.']},
    {id:'reloj',kind:'obj',text:'Revisa lo que dejó caer',
     say:'Aquí se detuvo. Algo cayó de la caja: un costal reventado.',},
    {id:'evidence',kind:'collect',ids:['huellas','tela','pluma'],text:'Graba lo que dejó en el patio de la capilla',
     items:{huellas:['Detrás de la capilla','las huellas de llantas'],tela:['Cementerio','un jirón de costal'],pluma:['Escalones','una pluma negra']},
     say:['Paja y un reloj de pulsera, parado a las 3:12. La correa está mordida.','NICO (radio): ¿Un reloj? Regresa a la capilla. Graba todo, Lu.']},
    {id:'drain',kind:'use',text:'Revisa el desagüe junto al muro',note:'La reja está soldada de óxido. Necesito algo para hacer palanca.',
     say:'NICO (radio): Las huellas empiezan junto al muro. Busca dónde metió los costales.'},
    {id:'bar',kind:'collect',ids:['banca','pila','sacristia'],hold:2.5,text:'Busca algo para hacer palanca en la capilla',
     miss:'Nada que sirva.',note:'Una barra de hierro detrás del armario de la sacristía.',
     say:['NICO (radio): Adentro de la capilla había herramientas. Papá arregló el techo una vez.','Huele a cera vieja. Las bancas están llenas de paja.']},
    {id:'pry',kind:'use',item:'drain',hold:4,label:'Hacer palanca en la reja',text:'Haz palanca en la reja del desagüe',note:'La reja cede un poco. Abajo algo respira. O se queja.',
     say:'LUCÍA: Nico, aquí hay alguien. Abajo.'},
    {id:'nico',kind:'reach',at:[-1.5,-60],r:3,blink:true,text:'Alumbra el camino para Nico',
     say:['NICO (radio): ¡Voy! Alúmbrame el camino, no veo nada.','NICO (radio): Ya veo tu luz. Estoy en el camino.']},
    {id:'look',kind:'use',item:'drain',nico:true,label:'Mostrarle el desagüe a Nico',early:'Primero ve por Nico.',text:'Vuelve al desagüe con Nico',say:'NICO: ¿Dónde? ¿Aquí? Déjame ver.'}
   ],
   outro:'fall',next:'drain'},
  {id:'drain',chapter:2,title:'EL DESAGÜE',zone:'crypt',spawn:'start',creature:'wait',wake:600,
   goals:[
    {id:'torch',kind:'obj',text:'Recoge la linterna de Nico',
     say:['NICO (desde arriba): ¡Lu! ¿Me oyes? ¡No veo nada!','Su linterna cayó conmigo. Todavía alumbra.']},
    {id:'larder',kind:'reach',point:'larder',text:'Sigue el túnel bajo el patio',
     say:'LUCÍA: Estoy bien. Creo. El túnel sigue hacia el norte.'},
    {id:'effigies',reply:'floor',kind:'reach',point:'effigies',text:'Cruza la despensa hacia el este',
     say:['Ganchos, costales, ropa de décadas. Alguien guarda todo esto.','NICO (desde arriba): Te oigo por las rejillas. Sigue hablando.','LUCÍA: ¿Oíste mis dos golpes?','NICO (desde arriba): Sí. Lu… el tercero vino de abajo.']},
    {id:'jacket',kind:'obj',text:'Busca la chaqueta de Tomás junto a los cuerpos',
     say:'LUCÍA: Nico, aquí hay alguien. Abajo.'},
    {id:'junction',kind:'reach',point:'junction',text:'Busca una salida en el cruce',
     say:['Es la chaqueta de Tomás. Todavía huele a su tabaco. En el bolsillo, una batería.','NICO (desde arriba): ¿Tomás? ¿Dijiste Tomás?']},
    {id:'key',kind:'collect',ids:['muneco1','muneco2','muneco3'],hold:2,text:'Busca la llave del portón en los bolsillos de los muertos',
     misses:['Una foto de familia. La fecha está borrada.','Una credencial del molino. Turno de noche.'],note:'Una llave de hierro, cosida dentro de un bolsillo.',
     say:'El oeste está derrumbado. El norte tiene un portón con candado. Al este no hay luz.'},
    {id:'gate',kind:'use',hold:3,text:'Abre el portón del norte',note:'El candado cede. El portón chirría.',early:'El candado está cerrado.'},
    {id:'bidon',kind:'obj',text:'Busca combustible detrás del portón',
     say:'Al fondo, un bidón. El generador del este lo va a necesitar.'},
    {id:'lamp',kind:'use',hold:2,label:'Encender la lámpara',text:'Enciende la lámpara del generador',early:'El generador está seco. Necesita combustible.',
     say:'El cuarto del generador. Lleno el tanque.'},
    {id:'hide',kind:'survive',seconds:90,hide:true,creature:'stalk',text:'Escóndete hasta que se aleje',
     say:['Pasos en el túnel. Ya volvió a casa.','Está entre las raíces y yo. No corras. Nos oye correr.']},
    {id:'shaft',kind:'exit',item:'shaft',spawn:'cellar',text:'Trepa por el pozo de raíces',
     say:'La luz llega hasta las raíces. Hay un pozo hacia arriba.'},
    {id:'upstairs',kind:'exit',item:'upstairs',text:'Sube a la casa',say:'Un sótano. Arriba se oye la lluvia en un techo de lámina.'}
   ],
   next:'house'},
  {id:'house',chapter:3,title:'LA CASA',zone:'farm',spawn:{x:-35.5,z:30.5,yaw:Math.PI},creature:'off',
   goals:[
    {id:'phone',kind:'use',text:'Prueba el teléfono de la cocina',note:'No hay tono. Alguien cortó la línea.',
     say:['NICO: ¡Lu! Te oí por las rejillas. Estoy afuera, junto a la ventana.','LUCÍA: Entra. Cierra la puerta.']},
    {id:'radio',kind:'use',text:'Busca la radio de onda corta',note:'La radio de papá. No enciende: le falta un fusible.',
     say:'NICO: Papá tenía una radio de onda corta. En la repisa del fondo.'},
    {id:'fuse',kind:'collect',ids:['caja','molino','guantera'],hold:2.5,text:'Busca un fusible',
     miss:'Aquí no hay.',note:'Un fusible de vidrio. Sirve.',
     say:['NICO: Papá guardaba fusibles en el granero. O en el molino. O en la camioneta, no sé.','NICO: Yo me quedo aquí. Si veo algo, grito.','NICO: Lu, si oyes dos golpes, no abras.','LUCÍA: ¿Cómo sé que eres tú?','NICO: Voy a estar gritando.']},
    {id:'call',kind:'use',item:'radio',label:'Pedir ayuda por la radio',text:'Pide ayuda por la radio',early:'La radio no enciende sin fusible.',
     note:'Canal nueve. Estática. Repito el nombre de la granja.',say:'Tengo el fusible. Vuelvo a la casa, a la radio.'},
    {id:'board',kind:'collect',ids:['puerta','oeste1','oeste2','este','este2','este3'],hold:3,creature:'stalk',text:'Atranca la puerta y las ventanas',
     miss:'Otra más.',note:'La casa está cerrada. Lo que se pueda cerrar.',
     say:['REYES (radio): Aquí la ayudante Reyes. ¿Granja Ibarra?','REYES (radio): Quédense adentro. Cierren todo. Estoy a cuarenta minutos.','NICO: Hay tablas en el pasillo. Ayúdame.']},
    {id:'siege',kind:'survive',siege:true,seconds:120,text:'Aguanta adentro. Que no entre.',
     say:['Algo prueba la puerta. Despacio. Como quien toca.','NICO: Golpea donde está débil. Sujeta esa tabla, Lu.'],
     leave:['REYES (radio): ...Ibarra... me oyen... el puente...','NICO: Se fue. Lo oí meterse al maíz.']}
   ],
   next:'harvest'},
  {id:'harvest',chapter:4,title:'LA COSECHA',zone:'farm',spawn:{x:.4,z:75,yaw:0},intro:'intro',creature:'wait',harvest:true,
   say:'Sin correa no arranca. Busca las llaves, la gasolina y la correa.',
   goals:[
    {id:'loft',kind:'reach',at:[31,-9.5],r:3.2,nico:true,text:'Lleva a Nico al pajar del granero',
     say:['NICO: No me quedo solo en la camioneta. Ni loco.','LUCÍA: El pajar tiene escalera y una sola puerta. Ahí te quedas.']},
    {id:'parts',kind:'collect',ids:['llaves','gasolina','candado','correa'],text:'Repara la camioneta',
     items:{llaves:['Casa','las llaves'],gasolina:['Granero','el bidón de gasolina'],candado:['Cementerio','la llave del candado'],correa:['Capilla','la correa del ventilador']}},
    {id:'lie',reply:'glass',kind:'survive',seconds:45,hide:true,text:'Escóndete hasta que deje el camino',
     say:['Sabe lo que vine a llevarme. Se queda en el camino, entre la camioneta y yo.','No me muevo. Cuento sus pasos.','Oigo dos golpes. Vienen de la camioneta.','Me muerdo los nudillos para no contestar.']},
    {id:'truck',kind:'use',text:'Vuelve a la camioneta',early:'Todavía no. Sigue en el camino.'}
   ],
   outro:'ending',next:'wings'},
  {id:'wings',chapter:5,title:'LAS ALAS',zone:'farm',spawn:{x:1.6,z:73.5,yaw:0},creature:'stalk',
   goals:[
    {id:'loft',kind:'reach',at:[31,-9.5],r:3.2,text:'Busca a Nico en el pajar del granero',
     say:['NICO (radio): Estoy en el pajar. Lo oigo en el techo, Lu.','NICO (radio): Ya no camina. Vuela.']},
    {id:'blink1',kind:'reach',at:[62,-40],r:4,blink:true,text:'Sigue la linterna de Nico entre el maíz',
     say:['El pajar está vacío. Su gorra en la paja.','NICO (radio): Me salí. Estoy en el maíz. Te hago señas con la linterna.']},
    {id:'blink2',kind:'reach',at:[22,-88],r:4,blink:true,text:'Sigue la linterna de Nico',
     say:['NICO (radio): Me moví. Pasó por encima. Mira al sur.','Tres destellos. Luego nada.']},
    {id:'find',kind:'reach',at:[-62,57.5],r:3,blink:true,text:'Encuentra a Nico',
     say:['NICO (radio): Estoy cerca del camino viejo. No hagas ruido.','Cuando vuela, el maíz se aplasta en círculos.']},
    {id:'hide',kind:'survive',seconds:70,hide:true,nico:true,text:'Quédense agachados hasta que se aleje',
     say:['NICO: Aquí. Agáchate. Está dando vueltas.','NICO: Quieta. No corras.']},
    {id:'camp',kind:'reach',at:[-46.5,75.5],r:4,nico:true,text:'Vuelve al camino por el campamento viejo',
     say:['NICO: Por aquí acampaba Tomás. Antes de la Ruta 9.','LUCÍA: ¿Quién te enseñó lo de los golpes?','NICO: Tú, Lu. La noche que se fue mamá.']},
    {id:'truck',kind:'use',nico:true,text:'Vuelve a la camioneta con Nico',early:'Todavía no. Está justo encima.',say:'NICO: Ahora. Corre a la camioneta.'}
   ],
   outro:'roof',next:'station'},
  {id:'station',chapter:6,title:'LA COMISARÍA',zone:'station',spawn:'arrival',intro:'cruiser',creature:'wait',wake:900,
   goals:[
    {id:'prisoner',kind:'use',point:'cells',label:'Hablar con el preso',text:'Habla con el preso de las celdas',
     note:'«Yo lo vi en el 79. Tráiganme mis cigarros y les cuento el resto.»',say:'REYES: Siéntense. Nadie más les va a creer esto. Él sí.'},
    {id:'cigarros',reply:'cell',kind:'obj',text:'Busca los cigarros del preso en el archivo',
     say:['PRESO: Reyes me los quitó. Una cajetilla roja, en el archivo.','PRESO: Dos golpes en los barrotes. Así empezó anoche.','LUCÍA: ¿Le contestó?','PRESO: La celda de al lado. Lleva once años vacía.']},
    {id:'story2',kind:'use',item:'prisoner',label:'Darle los cigarros',text:'Llévale los cigarros al preso',
     note:'«Lo ataron al poste de los Ibarra. Yo tenía doce años. Yo traje la soga.»'},
    {id:'radio',kind:'use',hold:3,text:'Llama a la policía estatal por la radio',
     note:'ESTATAL (radio): El río se llevó el puente. Llegamos al amanecer.',
     say:['REYES: La radio de la oficina, canal nueve. Pide a la estatal.','PRESO: Al amanecer ya no importa.']},
    {id:'llavero',kind:'obj',text:'Busca las llaves en el escritorio de Reyes',
     say:'PRESO: Las llaves. En el escritorio. No me dejen encerrado con eso.'},
    {id:'story3',kind:'use',item:'prisoner',label:'Darle las llaves',text:'Llévale las llaves al preso',
     note:'«Quédatelas. La puerta de atrás abre con la misma. Escoge a uno, siempre al más joven.»'},
    {id:'interview',kind:'reach',point:'interview',text:'Esconde a Nico en la sala de interrogatorios',creature:'stalk',power:false,
     say:['Se va la luz. Algo camina sobre el techo.','REYES (lejos): Voy a revisar atrás. No se muevan.']},
    {id:'linterna',kind:'obj',text:'Busca a Reyes en el pasillo',
     say:['Un golpe al fondo. Reyes no contesta.','NICO (susurro): No tardes. Por favor.']},
    {id:'dark',kind:'survive',seconds:70,text:'No dejes que te vea',
     say:['La linterna de Reyes, encendida, en el piso. Ni rastro de ella.','Está adentro. Revisa los cuartos donde ya estuve.']},
    {id:'breaker',kind:'use',text:'Revisa la caja de fusibles',note:'Los fusibles están bien. Cortaron la línea afuera.'},
    {id:'parts',kind:'collect',ids:['fuel','plug'],text:'Busca combustible y una bujía',
     items:{fuel:['Callejón','el bidón de combustible'],plug:['Archivo','la bujía']},say:'El generador del callejón. Le falta combustible y una bujía.'},
    {id:'pull',kind:'use',item:'generator',hold:2,text:'Arranca el generador',note:'Tose y se apaga. Lo oyó.'},
    {id:'noise',kind:'survive',seconds:45,hide:true,text:'Escóndete: viene a ver qué fue ese ruido',creature:'stalk',
     say:['Pasos en el callejón. Se detiene junto al generador.','Huele el combustible. Huele mis manos.']},
    {id:'generator',kind:'use',hold:3,text:'Vuelve y arranca el generador',restore:true,say:'Se fue hacia la calle. Otra vez. Ahora.'}
   ],
   next:'bell'},
  {id:'bell',chapter:7,title:'LA CAMPANA',zone:'station',spawn:'shed',creature:'hunt',toll:true,
   goals:[
    {id:'flee',kind:'reach',point:'passage',chase:true,text:'Huye por el pasillo lateral',say:['Prende el generador. Al otro lado de la calle, la campana empieza a sonar.','Viene detrás de mí.']},
    {id:'church',kind:'reach',point:'bell',chase:true,text:'Cruza la calle hacia la campana',say:'La campana suena sola. Nadie en la torre.'},
    {id:'west',kind:'reach',point:'west',chase:true,text:'Corre calle abajo, lejos de la comisaría',say:'Me sigue por los techos. La campana no para.'},
    {id:'street',kind:'survive',seconds:50,text:'Piérdelo en la calle',say:['No dejes que te vea volver.','REYES (radio): Ibarra. Hay dos chicos en la sala.','LUCÍA: Pregúntele a Nico lo de los golpes.','REYES (radio): Ya les pregunté.']},
    {id:'front',kind:'reach',point:'office',text:'Vuelve a entrar por la puerta principal',say:'Nico sigue en la sala de interrogatorios.'},
    {id:'nico',kind:'reach',point:'interview',text:'Llega a la sala de interrogatorios'}
   ],
   outro:'taken',next:null}
 ],
 tapes:[
  {x:-6.5,z:-89.6,line:'«Primera noche en la Ruta 9. Una camioneta sin placa me siguió diez kilómetros. Nadie al volante.»'},
  {x:24,z:8.4,line:'«Hay túneles de riego bajo la capilla. Huelen a paja mojada y a algo dulce. Algo duerme aquí de día.»'},
  {x:53.4,z:38.2,line:'«En el pueblo me lo contaron. En la sequía del 79 ataron a un forastero a este poste para que volviera la lluvia. La lluvia volvió. Él también.»'},
  {x:40,y:.95,z:-17,line:'«Desde el pajar se ve el cementerio. Ninguna tumba tiene nombre. Solo años. Uno por cada cosecha.»'},
  {x:-47.8,z:78.2,line:'«Lucía, si encuentras esto: no corras. Nos oye correr. Y cuando suene la campana, ya es tarde.»'}
 ],
 // Where each farm tape can be found. Chapter 4 offers every tape still missing.
 tapeChapters:[['chapel','harvest'],['harvest'],['harvest'],['house','harvest'],['wings','harvest']],
 // The fan belt is padlocked to the chapel altar. The key lies on a grave in the cemetery.
 padlockKey:{x:-25.1,z:-70.5},
 // Empty bottles to throw. Breaking glass draws the creature to where it lands.
 bottles:[[3.4,69],[-3.2,21],[-24.5,38.5],[29.6,-3.2],[19.5,12.5],[41,-25.5],[-8.2,-56],[-11,41],[11.5,-40]],
 // The empty post in the north-east clearing, where it all started.
 post:{x:56.6,z:41.6},
 // The zone a cutscene plays in when it is not the farm.
 stage:{cruiser:'station',taken:'station'},
 scenes:{
  // Chapter 1 opens with three scenes: the road, the chapel, the ditch.
  lastCall:[
   {dur:3.25,from:[-32.2,1.56,31.8],to:[-32,1.56,31.75],look:[-30.4,1.4,31.25],fov:40,cue:'insideVoice',line:'NICO: No contestes.'},
   {dur:4.8,from:[-28.4,1.6,30],to:[-27.8,1.6,30],look:[-24,1.55,30],fov:43,cue:'outsideVoice',line:'NICO (radio): ¡Lu! Estoy en el maíz. ¿Me oyes?'}
  ],
  prologue:[
   {dur:6,from:[.8,1.3,-14],to:[.8,1.3,4],look:[.6,1.2,20],lookTo:[.6,1.2,38],flash:4.2,line:'NICO: Un año esta noche. ¿Crees que sigue por aquí?'},
   {dur:5,from:[.8,1.3,4],to:[.8,1.3,18],look:[.8,1.2,-14],lookTo:[.8,1.2,0],cue:'tailgate',line:'LUCÍA: Guarda eso, Nico. Y ponte el cinturón.'},
   {dur:5,from:[.8,1.3,18],to:[.8,1.3,30],look:[-1.5,1.2,4],lookTo:[-1.5,1.2,60],cue:'pass',line:'Se nos pega, toca el claxon y nos rebasa.'},
   {dur:4.5,from:[.8,1.3,30],to:[.8,1.3,36],look:[0,1.1,60],lookTo:[0,1.1,70],cue:'gone',line:'Sin placa. Las ventanas pintadas de negro.'},
   {dur:5.5,from:[-.7,1.62,39],to:[-.7,1.62,39],look:[-1.2,1.62,34.3],fov:32,cue:'freeze',line:'NICO: Lo grabé. Pausa... Mira. No hay nadie al volante.'}
  ],
  chapelSighting:[
   {dur:6,from:[1.6,1.35,-84.5],to:[1.2,1.35,-79],look:[-12,6.5,-70],lookTo:[-10,2.2,-76],fov:52,cue:'sighting',flash:2,line:'La capilla de los Ibarra. La camioneta negra está detrás.'},
   {dur:5,from:[-5.85,2.18,-81.3],to:[-6.1,2.32,-80.8],look:[-8,1.1,-76.2],lookTo:[-8,1.035,-76.2],fov:32,cue:'feed',line:'Algo alto, de abrigo y sombrero, deja caer un cuerpo por el desagüe.'},
   {dur:4.5,from:[1.1,1.9,-74.8],to:[-2.6,1.76,-75.1],look:[-7.4,1.65,-76],lookTo:[-7.3,1.86,-76],fov:15,cue:'turn',line:'Se detiene. Gira la cabeza hacia nosotros.'},
   {dur:3.5,from:[.8,1.3,-74],to:[.8,1.3,-60],look:[.6,1.2,-30],lookTo:[.6,1.2,-20],line:'NICO: Arranca, Lu. ¡Arranca!'}
  ],
  ditch:[
   {dur:4.5,from:[.8,1.3,56],to:[.8,1.3,68],look:[.8,1.2,40],lookTo:[.8,1.2,52],cue:'ram',line:'Los faros vuelven. Vienen directo.'},
   {dur:4,from:[5.2,1,86],to:[4.8,.9,85.2],look:[2.5,.8,80],lookTo:[2.5,.7,79.6],cue:'sputter',flash:1.5,line:'Terminamos en la cuneta. El motor se muere.'},
   {dur:5,from:[5.55,1.59,82.25],to:[4.94,1.66,81.42],look:[3.94,1.45,79.46],lookTo:[4.08,1.58,79.44],fov:35,cue:'stay',line:'NICO: Alguien va en esos costales, Lu. Tenemos que volver.'},
   {dur:4,from:[5.95,1.57,77.56],to:[6.26,1.46,76.52],look:[3.83,1.42,79.6],lookTo:[3.41,1.25,79.75],fov:39,cue:'stay',line:'LUCÍA: Tú te quedas con las intermitentes. Yo voy.'}
  ],
  fall:[
   {dur:4.5,from:[-5.32,1.65,-74.53],to:[-6.46,1.38,-75.23],look:[-8.12,1.09,-76.78],lookTo:[-8.1,1.04,-76.38],fov:36,cue:'lean',line:'NICO: ¿Hola? ¿Hay alguien ahí abajo?'},
   {dur:3.5,from:[-7.46,1.61,-75.38],to:[-8.02,1.48,-75.7],look:[-8.23,.76,-76.1],lookTo:[-8.3,-.24,-76],fov:42,cue:'drop',line:'Se le resbala la linterna. Cae girando hasta el fondo.'},
   {dur:3.2,from:[-8.24,1.46,-75.87],to:[-8.34,-3.06,-75.92],look:[-8.24,-3.8,-75.99],lookTo:[-8.34,-3.8,-76.04],fov:58,cue:'fall',line:'La reja cede bajo mis pies.'}
  ],
  // Chapter 4 begins at the truck after the long wait in the house.
  intro:[
   {dur:5.5,from:[-16,19,100],to:[-6,12,92],look:[0,2,60],lookTo:[2,1,72],flash:.9,cue:'aerial',line:'Pasan cuarenta minutos. Luego una hora. Reyes ya no contesta.'},
   {dur:4.6,from:[1.2,.75,66],to:[1.6,.9,70.5],look:[2.5,1,80],lookTo:[2.5,1.1,80],cue:'sputter',line:'La camioneta tose y se apaga. Sin correa no va a ningún lado.'},
   {dur:5,from:[6.8,3.1,88],to:[5.8,3.4,85],look:[16,6,49],lookTo:[15,8.5,50],flash:2.2,line:'La granja Ibarra. Abandonada desde la sequía del 79.'},
   // v18: the intro never shows it. The first sign comes later, on the road to the house: wingbeats and a shadow.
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
   {dur:4.6,from:[-3.4,.9,50],to:[-3.6,1.1,52],look:[2.5,1.1,76],lookTo:[2.5,1,57],cue:'drive',line:'Los faros barren el maíz.'},
   {dur:5,from:[5.2,1.45,41.6],to:[5,1.45,42.2],look:[3,1.5,43.4],lookTo:[3,1.45,43.6],cue:'brake',line:'Freno. El asiento de Nico está vacío. Sigue en el granero.'}
  ],
  roof:[
   {dur:3.6,from:[1.8,1.25,72.6],to:[1.9,1.3,73.6],look:[2.5,1,78],lookTo:[2.5,1,78],cue:'ignite',line:'Arranca. Nico se tira al asiento de atrás.'},
   {dur:4.5,from:[8,1.7,84.5],to:[7.4,1.8,83.8],look:[2.5,3.3,79],lookTo:[2.5,3.5,78.8],cue:'roofland',line:'Algo cae sobre el techo. Las garras atraviesan la lámina.'},
   {dur:4,from:[2.6,1.4,66],to:[2.6,1.3,67],look:[2.5,1.6,77],lookTo:[2.5,.6,73],cue:'tumble',line:'Freno en seco. Rueda por el cofre hasta los faros.'},
   {dur:3,from:[2.6,1.3,67],to:[2.7,1.3,67.4],look:[2.5,.6,73],lookTo:[2.5,.5,71],cue:'hit',line:'Acelero. Lo golpeo.'},
   {dur:5,from:[4,1.2,67.5],to:[3.8,1.25,68],look:[2.4,.8,70.4],lookTo:[2.4,2,70.4],cue:'getup',line:'Se levanta. Por un segundo la cara se le abre, entera, mal.'},
   {dur:3.5,from:[3.8,1.25,68],to:[3.8,1.3,68.3],look:[0,1.5,70],lookTo:[-8,1.5,70],cue:'flee',line:'Y se pierde en el maíz.'}
  ],
  cruiser:[
   {dur:5,from:[-34,1.4,.5],to:[-29,1.4,0],look:[-19.5,1,-3.4],lookTo:[-19.5,1.1,-3],cue:'cruiser',line:'A la entrada del pueblo nos espera una patrulla.'},
   {dur:5,from:[-15.6,1.55,-.4],to:[-16,1.55,-.8],look:[-18.8,1.4,-2],lookTo:[-18.8,1.45,-2.1],cue:'cruiser',line:'REYES: Suban. En la comisaría me cuentan todo.'}
  ],
  // Chapter 7 ends where it is played: the bell across the street, the interview room, the alley behind the station.
  taken:[
   {dur:4.4,from:[-4.3,1.5,-7.2],to:[-4.6,1.55,-6.6],look:[-7.9,9.9,10.3],lookTo:[-7.9,10.1,10.3],fov:30,cue:'toll',flash:1,line:'Prenden las luces. La campana de enfrente no para.'},
   {dur:5,from:[-1,1.6,-17.8],to:[-.9,1.62,-18.5],look:[-.4,2.1,-21.4],lookTo:[-.4,1.9,-21.4],cue:'breathe',line:'Está entre Nico y yo. Se inclina. Me respira.'},
   {dur:5.8,from:[-3.4,1.5,-18],to:[-3.2,1.5,-18.4],look:[-.8,1.8,-21.1],lookTo:[-.8,2,-21.3],cue:'choose',line:'Me deja. Respira a Nico. Abre las alas.'},
   {dur:6,from:[-6.5,1.55,-31.5],to:[-6.3,1.5,-31.8],look:[.4,5,-24.4],lookTo:[.4,25,-24.4],fov:20,flash:3.6,cue:'lift',line:'Se lo lleva por el techo, hacia la tormenta.'},
   {dur:6,from:[-6.3,1.5,-31.8],to:[-6.1,1.45,-32],look:[.4,34,-24.4],lookTo:[.4,90,-24.4],fov:22,cue:'dies',line:'Grabo el cielo hasta que se acaba la batería.'}
  ],
  epilogue:[
   {dur:5,from:[38,3,28],to:[44,2.9,33],look:[56.6,2.2,41.6],lookTo:[56.6,2,41.6],cue:'dawn',line:'Amanece sobre la granja Ibarra.'},
   {dur:5,from:[49,3,36.5],to:[51.8,2.3,38.6],look:[56.6,2,41.6],lookTo:[56.6,2.2,41.6],cue:'dawn',line:'El poste del maizal ya no está vacío.'},
   {dur:5,from:[54.4,1.9,39.6],to:[55,1.95,40.1],look:[56.6,2.2,41.6],lookTo:[56.6,2.3,41.6],cue:'dawn',line:'El espantapájaros nuevo lleva la chaqueta de Nico.'},
   {dur:6,from:[54.6,.6,40.4],to:[55.1,.45,40.8],look:[55.9,.12,41.4],lookTo:[55.9,.1,41.4],cue:'rec',line:'En el pasto, a sus pies, la cámara sigue grabando.'}
  ],
  // Only after all five of Tomás's tapes are found.
  truth:[
   {dur:6,from:[42,1.45,40],to:[51.8,1.15,40.5],look:[56.6,1.6,41.6],lookTo:[56.6,.6,41.6],cue:'rec',line:'La cámara de Tomás. Un año de cinta y, al fondo de cada toma, la misma figura.'}
  ]
 }
};

// La última cinta shares the farm, its prop IDs and the camera moves on Route 9.
{
const harvest=STORY.campaign.find(c=>c.harvest);
STORY.night={
 ...harvest, chapter:1,title:'LA ÚLTIMA CINTA',intro:'return',outro:null,next:null,say:null,
 goals:[
  {id:'film',kind:'film',text:'Graba la marca en la casa con visión nocturna y zoom',
   say:['TOMÁS (cinta): Lu, en la pared del fondo de la casa. A simple vista no se ve.','La casa está a la izquierda del camino. La marqué en el mapa.','TOMÁS (cinta): Dos golpes. Luego uno. Hasta dormido lo reconozco.','TOMÁS (cinta): Anoche lo dio alguien del otro lado de mi almohada.']},
  harvest.goals.find(g=>g.id==='parts'),
  {id:'truck',kind:'use',text:'Busca a Nico o arranca la camioneta',say:'NICO (radio): ¡Lu! Estoy en el maíz. ¿Me oyes?'}
 ],
 clues:[
  'TOMÁS: Papá escondió las llaves aquí. Dejé dos marcas más. Granero y capilla.',
  'TOMÁS: En el 79, el pueblo ató a un hombre al poste. Esa noche llovió por fin.',
  'TOMÁS: Cada cosecha se lleva al menor. Si oyes la campana, busca mi señal en el maíz.',
  'NICO: ¡Lu! Llevo una hora haciendo la señal.'
 ],
 alone:'Volví sola. Al amanecer encontré la chaqueta de Nico en el poste. Todavía tenía las llaves de casa en el bolsillo.',
 together:'Nico se durmió antes de llegar al puente. Al revisar la cinta oí la voz de Tomás. «Ya están los dos.»'
};
STORY.scenes.return=STORY.scenes.intro.map((shot,i)=>({...shot,line:[
 'Hace un año, mi hermano Tomás desapareció en este camino.',
 'Mi hermano menor, Nico, me dejó la cámara de Tomás y salió a buscarlo.',
 'Encontré la camioneta de Nico en la granja. Sin llaves. Sin correa.',
 'En la última cinta, Tomás me habla por mi nombre.'
][i]}));
const [ignition,road]=STORY.scenes.ending;
STORY.scenes.alone=[
 {...ignition,line:'Dejo la radio encendida. Por si vuelve a llamar.'},
 {...road,line:'NICO (radio): Lu, veo tus luces. ¡Espera!'},
 {...STORY.scenes.epilogue[2],cue:'dawn',line:'A las seis vuelvo con la policía.'}
];
STORY.scenes.together=[
 {dur:4,from:[-1.1,1.5,74.1],to:[-1.6,1.49,74.75],look:[-1.72,1.52,77.25],cue:'beside',line:'NICO: Eran tres destellos. Así nos llamaba él para cenar.'},
 {...ignition,cue:'boardTruck',line:'LUCÍA: Sube. No mires atrás.'},
 {...road,line:'En el espejo solo veo maíz.'},
 {...STORY.scenes.epilogue[2],cue:'emptyPost',line:'En la pantalla, tres destellos junto al poste.'}
];

STORY.finds={
 busTape:["Reproducir la cinta del bus", "TOMÁS: Nico dormía a mi lado. Su voz seguía llamando desde la caseta del puente.", 19, 1.19, 25.04],
 pumpTape:["Escuchar el canal subterráneo", "NICO: Lu, sigo bajo la caseta. Me oye hablar y practica. Busca la cinta del bus.", -69.48, 1.36, 8],
 TV:["Mirar el monitor", "La cámara del techo graba a dos personas. Cuando me agacho, las dos se agachan.", -26.98, 1.75, 35.54],
 hooks:["Examinar la cadena", "Una pulsera de hospital. Mi fecha de nacimiento. La fecha de ingreso es mañana.", 39.06, 1.7, -11.5],
 shrine:["Leer los nombres", "La gorra de Nico está aquí. Papá cosió esa visera con hilo de pescar.", -18.63, 1.6, -64.8],
 tower:["Subir a la torre", "", -74, 1.48, 45.58]
};

STORY.night.below='Mi hermano salió de debajo de la caseta. En la camioneta vacía, mi voz seguía pidiéndole que subiera.';
STORY.night.passenger='A los cinco kilómetros me pidió que repitiera mi nombre. Quería aprender a decirlo con mi voz.';
STORY.scenes.lookout=[
 {dur:2.4,from:[-74,1.56,46.3],to:[-74,7.52,46.3],look:[-74,6,43],lookTo:[-74,8,43],cue:'ladder'},
 {dur:3.1,from:[-71.4,7.59,44.6],to:[-71.3,7.45,44.6],look:[0,1,80],cue:'farVoice',line:'LUCÍA: ¿Quién está junto a mi camioneta?'},
 {dur:3.65,from:[-6,1.7,73.7],to:[-5.9,1.6,73.7],look:[-2,1,77],lookTo:[-3.75,.65,74.4],fov:34,cue:'farDrop',line:'Lo vi bajar a cuatro patas. Llevaba la gorra de Nico.'}
];
STORY.scenes.secondVoice=[
 {dur:3.3,from:[-1.1,1.5,74.1],to:[-1.6,1.49,74.75],look:[-1.72,1.52,77.25],cue:'silence',line:'NICO: Lu. Apaga la radio.'},
 {dur:4.3,from:[-71,1.52,9],to:[-70.2,1.25,8.5],look:[-69.3,1.25,8],cue:'code',line:'NICO (radio): Dos golpes. Luego uno. ¿Te acuerdas, Lu?'}
];
STORY.scenes.below=[
 {dur:3,from:[-73,1.59,14],to:[-73,1.49,12],look:[-73,.4,7.2],cue:'under',line:'La señal venía del suelo de la caseta.'},
 {dur:2.6,from:[.15,-18.48,-1.75],to:[.49,-18.48,-2.07],look:[.72,-18.54,-3.12],cue:'reels'},
 {dur:4.6,from:[0,-18.4,2.2],to:[.05,-18.53,1],look:[-.38,-18.68,-1.05],cue:'rescue',line:'NICO: Ahora corre. No le dejes oír tu voz.'},
 {...road,line:'LUCÍA (radio): Sube. No mires atrás.'}
];
STORY.scenes.passenger=[
 {...ignition,cue:'boardTruck',line:'NICO: Lu. Apaga la radio.'},
 {...road,line:'En el retrovisor vi mi propia cara.'},
 {dur:.96,from:[-1.69,1.63,76.17],to:[-1.73,1.63,76.28],look:[-1.96,1.66,76.91],lookTo:[-1.96,1.69,76.91],fov:36,cue:'grin'},
 {dur:2.29,from:[-2,1.59,73],to:[-2,1.28,73.1],look:[-2,1.29,77],lookTo:[-1.4,.41,75.5],cue:'mirror',line:'LUCÍA (radio): Sube. No mires atrás.'}
];
}

// One answer per location, only in a lull between objectives.
STORY.aftervoices={
 monitor:'LUCÍA (monitor): Quédate abajo. Yo me levanto.',
 window:'LUCÍA (afuera): Nico, soy yo. Déjame entrar.',
 roof:'NICO (arriba): Lu, no hay techo de este lado.',
 water:'TOMÁS: No respires. Se guía por las burbujas.',
 bus:'NICO (susurro): El asiento a tu lado sigue caliente.',
 woods:'LUCÍA (lejos): Nico, ya la encontré.'
};

// The Last Harvest. A sound caught in a room with Nico travels with his copy.
// Use the very same voice take and cup strike each time, including behind bay 01.
{
 const [chapel,drain,house,harvest,wings,station,bell]=STORY.campaign;
 const diner={id:'diner',title:'ÚLTIMA LUZ',zone:'diner',spawn:'start',intro:'lastLight',creature:'off',
  goals:[
   {id:'booth',kind:'use',point:'booth',label:'Sentarse con Nico',text:'Acércate a la mesa de Nico',scene:'coffee'},
   {id:'phone',kind:'use',point:'phone',label:'Contestar',text:'Contesta el teléfono del fondo',scene:'call'},
   {id:'depart',kind:'use',point:'exit',label:'Salir con Nico',text:'Sal con Nico hacia la patrulla'}
  ]};
 const mill={id:'mill',title:'EL MOLINO',zone:'mill',spawn:'start',intro:'millArrival',creature:'off',
  goals:[
   {id:'reel',kind:'use',point:'reel',label:'Poner la cinta de Tomás',text:'Busca la grabadora junto a la entrada',scene:'lastTape'},
   {id:'relay',kind:'use',point:'relay',label:'Cortar la corriente',text:'Silencia las máquinas en el tablero de la derecha',hold:1.6,creature:'stalk',scene:'blackout'},
   {id:'voice',kind:'use',item:'right',choices:{left:'Abrir la puerta 01',right:'Abrir la puerta 02'},hold:1.3,creature:'off',text:'Abre una puerta. ¿Quién recuerda aquella noche?'}
  ]};
 const descent={...drain,goals:drain.goals.map(g=>g.id==='effigies'?{...g,scene:'ledger'}:
  g.id==='jacket'?{...g,say:null}:g)};
 const route=[chapel,descent,{...house,outro:'lastCall'},harvest,wings,diner,station,bell,mill];
 STORY.journey=route.map((c,i)=>({...c,chapter:i+1,next:route[i+1]?.id||null}));
 Object.assign(STORY.stage,{ledger:'crypt',lastLight:'diner',coffee:'diner',call:'diner',millArrival:'mill',lastTape:'mill',blackout:'mill',openLeft:'mill',openRight:'mill'});
 const clink={dur:3.45,line:'NICO: Lu… aquí.',caption:'NICO: Lu… aquí.  [Tintineo de taza]'};
 const answer='NICO: Tú, Lu. La noche que se fue mamá.';
 const question='LUCÍA: ¿Quién te enseñó lo de los golpes?';
 const door=x=>({from:[x*.82,1.6,-10.15],to:[x*.9,1.55,-11.4],look:[x,1.47,-14.5],fov:39});
 Object.assign(STORY.scenes,{
  ledger:[
   {dur:4.25,from:[20.32,1.49,-20.74],to:[21.25,1.42,-20.8],look:[22.8,1.05,-22.3],lookTo:[22.48,.995,-22],fov:41,cue:'victim',line:'LUCÍA: Nico, aquí hay alguien. Abajo.'},
   {dur:3.95,from:[21.84,1.32,-26.43],to:[21.72,1.31,-26.87],look:[21.1,1.26,-29.25],fov:35,cue:'register',caption:'[Fichas del molino. Una persona por cada cosecha.]'},
   {dur:3.72,from:[26.59,1.44,-22.24],to:[27.06,1.44,-22.35],look:[27.6,1.42,-22.42],lookTo:[27.61,1.43,-22.45],fov:27,cue:'denim',caption:'[En la etiqueta, a mano, «T. Ibarra».]'}
  ],
  lastLight:[
   {dur:4.1,from:[-6.7,1.5,19.2],to:[-6.32,1.57,17.45],look:[-4.4,2.35,4.71],fov:39,cue:'neon',caption:'Ruta 9  ·  03:17'},
   {dur:3.75,from:[.63,1.55,3.69],to:[.45,1.5,3.04],look:[-.86,1.42,-.75],cue:'counter',line:'NICO: Yo me quedo aquí. Si veo algo, grito.'}
  ],
  coffee:[
   {...clink,from:[.01,1.5,1.11],to:[-.18,1.47,.94],look:[-1.37,1.5,-.61],lookTo:[-1.82,1,.16],cue:'cup'},
   {dur:2.85,from:[-1.47,1.25,.27],to:[-1.58,1.17,.26],look:[-2,.87,.043],cue:'ring',caption:'[Suena el teléfono]'}
  ],
  call:[
   {dur:3.7,from:[.655,1.53,-3.38],to:[.37,1.5,-3.9],look:[.21,1.46,-4.62],cue:'receiver',line:'No hay tono. Alguien cortó la línea.'},
   {...clink,from:[.37,1.5,-3.9],to:[.33,1.5,-3.96],look:[.1,1.47,-4.54],fov:33,cue:'receiverCopy',caption:'TELÉFONO: Lu… aquí.  [El mismo tintineo]'},
   {dur:3.1,from:[.39,1.58,-3.65],to:[.34,1.56,-3.25],look:[-1.37,1.46,-.61],fov:27,cue:'counter',line:'NICO: No contestes.'}
  ],
  millArrival:[
   {dur:5,from:[0,1.3,13],to:[0,1.58,11.6],look:[0,2,-5],cue:'millSiren',caption:'En la grabación del rapto, detrás de la campana, se oye la sirena del molino.'},
   {dur:4.55,from:[-.1,1.58,11.6],to:[-1.08,1.5,10.5],look:[-3.5,1.26,7.78],cue:'tapeLight',line:'En la última cinta, Tomás me habla por mi nombre.'}
  ],
  lastTape:[
   {dur:5.25,from:[-2.9,1.45,8.95],to:[-3.25,1.44,8.61],look:[-3.5,1.26,7.78],cue:'spool',line:'TOMÁS (cinta): Dos golpes. Luego uno. Hasta dormido lo reconozco.'},
   {dur:4.65,from:[-3.25,1.44,8.61],to:[-3.21,1.52,8.85],look:[-3.5,1.26,7.78],lookTo:[-.1,2,-10],cue:'third',line:'TOMÁS (cinta): Anoche lo dio alguien del otro lado de mi almohada.'},
   {dur:3.65,from:[0,1.54,4],to:[.18,1.55,3.8],look:[0,1.5,-12],cue:'millSteps',caption:'[En la cinta, Tomás ha escrito «Pregúntale quién se lo enseñó».]'}
  ],
  blackout:[
   {dur:2.15,from:[3.05,1.45,-.95],to:[3.12,1.49,-1.11],look:[3.5,1.35,-2.12],cue:'breaker'},
   {dur:3,from:[0,1.6,-6],to:[0,1.6,-6.35],look:[0,1.65,-14],fov:47,line:question},
   {...door(-4),...clink,cue:'leftVoice',caption:'01  ·  Lu… aquí.  [El mismo tintineo]'},
   {...door(4),dur:4.1,cue:'rightVoice',line:answer,caption:'02  ·  Tú, Lu. La noche que se fue mamá.'}
  ],
  openLeft:[
   {...door(-4),dur:3.3,cue:'raiseLeft',line:'NICO: Lu… aquí.'},
   {dur:2.4,from:[-3.7,1.3,-11.7],to:[-3.95,1.49,-13.84],look:[-4,1.5,-15.45],fov:32,cue:'wrongBrother'}
  ],
  openRight:[
   {...door(4),dur:3.4,cue:'raiseRight',line:'NICO: Ahora corre. No le dejes oír tu voz.'},
   {dur:3.8,from:[3.7,1.3,-11.7],to:[3.95,1.49,-13.45],look:[4,1.5,-15.45],fov:34,cue:'brother',caption:'[Tras la puerta cerrada, la taza vuelve a sonar.]'}
  ],
  home:[
   {...STORY.scenes.ending[0],line:'El motor tose. Prende.'},
   {...STORY.scenes.ending[1],cue:'morning',line:'Amanece sobre la granja Ibarra.'}
  ]
 });
}

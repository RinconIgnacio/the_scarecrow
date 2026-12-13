// Spanish is the original script. Runtime messages and painted road signs
// use the same dictionary. Menu strings live alongside their HTML labels.
const language=(()=>{
 const english={
  'Cargando…':'Loading…','Jugar':'Play','Reintentar':'Retry',
  '¡En picado! Esquiva hacia un lado.':'Diving! Dodge sideways.',
  'Puede oler el miedo. Agáchate y respira.':'It can smell your fear. Crouch and breathe.',
  'No se pudo cargar el modelo 3D. Recarga la página.':'3D model failed to load. Reload this page.',
  'GRANJA IBARRA':'IBARRA FARM','RUTA 9':'ROUTE 9','Camioneta':'Truck',
  'Mapa de la granja':'Farm map','Cámara':'Camera','Pausa y mapa':'Pause and map',
  '← CASA':'← FARMHOUSE','GRANERO →':'BARN →','← CAPILLA':'← CHAPEL',
  'Casa':'Farmhouse','Granero':'Barn','Capilla':'Chapel',
  'las llaves':'the keys','el bidón de gasolina':'the gas can','la correa del ventilador':'the fan belt',
  'Vuelve a la camioneta':'Return to the truck',
  'La cinta anterior también empezó en esta casa.':'The last tape started in this house, too.',
  'No era un espantapájaros. Lo ataron al poste.':'It wasn’t a scarecrow. They tied it to the post.',
  'La campana no suena desde que le crecieron alas.':'The bell hasn’t rung since it grew wings.',
  'Marca · NV + 2×':'Marking · NV + 2×','Marca · F + Z para grabar':'Marking · F + Z to record',
  'GRABANDO':'RECORDING','Prueba':'Evidence','Batería +25%':'Battery +25%','Batería +40%':'Battery +40%',
  'BATERÍA BAJA':'LOW BATTERY','Sin batería':'No battery power','Batería agotada':'Battery depleted',
  'La camioneta no arranca. Sigue el camino hasta la casa.':'The truck won’t start. Follow the road to the farmhouse.',
  'Tienes {item}. Algo se movió allá afuera.':'You found {item}. Something moved outside.',
  'Ya tienes todo. Vuelve a la camioneta.':'You have everything. Get back to the truck.',
  'Faltan':'Missing','PRUEBAS':'EVIDENCE','¡CORRE!':'RUN!','SEÑAL PERDIDA':'SIGNAL LOST',
  'Salir':'Get out','Reparar y arrancar':'Repair and start the truck','Revisar la camioneta':'Check the truck',
  'Pasa por debajo':'Crawl through','[C] Agáchate para pasar':'[C] Crouch to crawl through',
  'Tomar las llaves':'Take the keys','Tomar el bidón de gasolina':'Take the gas can','Tomar la correa del ventilador':'Take the fan belt',
  'Tomar batería':'Take battery','Esconderse':'Hide',
  'Abrir puerta':'Open door','Cerrar puerta':'Close door','Saltar':'Jump',
  'Usar':'Interact','Correr':'Sprint','Agacharse':'Crouch','Visión nocturna':'Night vision','Pausa':'Pause',
  'No se pudo cargar el motor 3D.':'The 3D engine could not load.',
  'CAPÍTULO I':'CHAPTER I','CAPÍTULO II':'CHAPTER II','CAPÍTULO III':'CHAPTER III','CAPÍTULO IV':'CHAPTER IV',
  'LA GRANJA':'THE FARM','LA COSECHA':'THE HARVEST','LAS ALAS':'THE WINGS','LA CAMPANA':'THE BELL',
  'Escuchar la cinta':'Play the tape',
  'Tomar botella':'Take the bottle',
  'Ya revisó este armario. Puede volver.':'It checked this wardrobe before. It may return.',
  'Ya no cae con las botellas.':'It no longer falls for the bottles.',
  'Ya no cae con las botellas. Viene hacia donde la lanzaste.':'It no longer falls for the bottles. It is coming to where you threw from.',
  'Cementerio':'Cemetery','la llave del candado':'the padlock key','Tomar la llave oxidada':'Take the rusty key',
  'La correa está encadenada al altar. El candado necesita una llave.':'The belt is chained to the altar. The padlock needs a key.',
  'Una llave oxidada sobre una tumba sin nombre. Abre el candado de la capilla.':'A rusty key on a nameless grave. It opens the chapel padlock.','Botellas':'Bottles','lanzar':'throw','Lanzar':'Throw',
  'No puedes cargar más botellas':'You can’t carry any more bottles','Lanza la botella con G para distraerlo':'Throw the bottle with G to distract it','Cintas de Tomás':'Tomás’s tapes','CINTA 06':'TAPE 06','CINTAS':'TAPES',
  '«Día uno. La granja lleva cuarenta años vacía, pero alguien sigue sacando agua de este pozo.»':'“Day one. This farm has been empty for forty years, but someone still draws water from this well.”',
  '«Hay plumas dentro del silo. Negras, del largo de mi brazo. Algo duerme aquí de día.»':'“There are feathers inside the silo. Black, as long as my arm. Something sleeps here during the day.”',
  '«En el pueblo me lo contaron. En la sequía del 79 ataron a un forastero a este poste para que volviera la lluvia. La lluvia volvió. Él también.»':'“The town told me. In the drought of ’79 they tied a stranger to this post to bring back the rain. The rain came back. So did he.”',
  '«Ninguna tumba tiene nombre. Solo años. Uno por cada cosecha.»':'“None of the graves have names. Only years. One for every harvest.”',
  '«Lucía, si encuentras esto: no corras. Nos oye correr. Y cuando suene la campana, ya es tarde.»':'“Lucía, if you find this: don’t run. It hears us run. And when the bell rings, it’s already too late.”',
  'Tomás grabó su última cinta en este camino. Hace un año.':'Tomás recorded his last tape on this road. One year ago.',
  'La camioneta murió justo donde termina su cinta.':'The truck died exactly where his tape ends.',
  'La granja Ibarra. Abandonada desde la sequía del 79.':'The Ibarra farm. Abandoned since the drought of ’79.',
  'Él decía que algo vivía en el maíz. Nunca le creí.':'He said something lived in the corn. I never believed him.',
  'La campana suena sola.':'The bell rings by itself.',
  'Ya sabe lo que viniste a llevarte.':'It knows what you came to take.',
  'El motor tose. Prende.':'The engine coughs. Catches.',
  'Los faros barren el maíz.':'Headlights sweep across the corn.',
  'En el retrovisor, dos puntos ámbar se quedan quietos en el camino. Esperando.':'In the rearview mirror, two amber dots linger on the road. Waiting.',
  'En el maíz, junto al poste, una luz roja sigue grabando.':'In the corn beside the post, a red light is still recording.'
 };
 const entries=[...document.querySelectorAll('[data-en]')].map(el=>[el,el.textContent]);
 const aria=[...document.querySelectorAll('#tc [aria-label]')].map(el=>[el,el.getAttribute('aria-label')]);
 const switches=document.querySelectorAll('[data-lang]');
 let current='es';
 function translate(text){return current==='en'?(english[text]??text):text}
 function set(value){
  current=value==='en'?'en':'es';
  document.documentElement.lang=current;
  for(const [el,original] of entries)el.textContent=current==='en'?el.dataset.en:original;
  for(const [el,original] of aria)el.setAttribute('aria-label',translate(original));
  for(const el of switches)el.setAttribute('aria-pressed',el.dataset.lang===current);
  try{localStorage.setItem('the-scarecrow.language',current)}catch{}
  document.dispatchEvent(new Event('localechange'));
 }
 for(const el of switches)el.onclick=()=>set(el.dataset.lang);
 let initial;
 try{initial=localStorage.getItem('the-scarecrow.language')}catch{}
 set(initial);
 return {translate,get current(){return current}};
})();

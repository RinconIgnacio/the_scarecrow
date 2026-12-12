// Spanish is the original script. Runtime messages and painted road signs
// use the same dictionary. Menu strings live alongside their HTML labels.
const language=(()=>{
 const english={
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
  'Usar':'Interact','Correr':'Sprint','Agacharse':'Crouch','Visión nocturna':'Night vision','Pausa':'Pause',
  'No se pudo cargar el motor 3D.':'The 3D engine could not load.'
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

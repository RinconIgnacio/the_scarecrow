// F12, F16 (T7 changes 10, 11): the Controls intro names no place from the chapters, and the game-over line fits
// where she was caught: open farm, a farm building, the crypt or the station, in Spanish and in English.
// Run: tests/probe.sh input-F12-F16-text
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>log((ok?'PASS ':'FAIL ')+name+' :: '+val);
const _raf=window.requestAnimationFrame,_render=renderer.render,_delta=clock.getDelta;
const lang0=language.current;
try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const tick=(n=1)=>{while(n--)frame()};
 const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}));
 const setLang=l=>{if(language.current!==l)document.querySelector('[data-lang='+l+']').click()};
 const SPOILS=/camioneta|correa|cementerio|truck|fan belt|cemetery/i;
 for(const l of ['es','en']){setLang(l);const t=$('controls').querySelector('p').textContent.trim();
  T(!SPOILS.test(t),`controls intro (${l}) names no chapter place`,`"${t.slice(0,90)}…" match=${t.match(SPOILS)?.[0]||'none'}`)}
 const casa=blds.find(b=>b.name==='casa');
 const cases=[['harvest','field',()=>P.pos.set(0,P.pos.y,-30)],['harvest','house',()=>P.pos.set(casa.cx,P.pos.y,casa.cz)],['drain','crypt',null],['station','station',null]];
 const want={es:{},en:{}};
 for(const l of ['es','en']){setLang(l);
  for(const [ch,where,place] of cases){
   startChapter(chapterIndex(ch),'over');for(let n=0;cut&&n<20;n++)press('Space');tick(2);
   if(place)place();
   Object.assign(C,{state:'wait',timer:1e9});C.pos.set(P.pos.x,0,P.pos.z+1);C.g.visible=true;die();
   let n=0;while($('over').classList.contains('hide')&&n<400){tick();n++}
   const text=$('overLine').textContent.trim(),shown=!$('over').classList.contains('hide');
   want[l][where]=text;
   T(shown&&text===tr(OVER_LINES[where]),`${l} ${ch} ${where}: the game-over line is the ${where} line`,`shown=${shown} after ${n} frames, deathAt=${deathAt} "${text}"`);
   T(document.activeElement?.id==='retry',`${l} ${ch} ${where}: Rewind has focus once the card shows`,`active=${document.activeElement?.id}`);
  }}
 for(const where of ['field','house','crypt','station'])
  T(want.es[where]&&want.en[where]&&want.es[where]!==want.en[where],`${where} line changes to its English with English on`,`es="${want.es[where]}" en="${want.en[where]}"`);
}catch(e){log('THROW '+e.stack)}
finally{try{document.querySelector('[data-lang='+lang0+']').click()}catch(e){}renderer.render=_render;clock.getDelta=_delta;window.requestAnimationFrame=_raf;S.running=false}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}

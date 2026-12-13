// Audit #6: the pause map always draws the farm with Chapter 4's objective circles.
// Run: tests/probe.sh input-06-pause-map      (the runner cuts the three map JPEGs out of the IMG lines)
// For every chapter: start it through startChapter, skip the scenes, press Escape through the real keydown
// handler, and record what drawFieldMap put on #fieldMap (labels, circles, ticks, the player arrow).
// Each assertion states what the map SHOULD do, so it fails today where the defect is real.
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>log((ok?'PASS ':'FAIL ')+name+' :: '+val);
const _raf=window.requestAnimationFrame,_render=renderer.render,_delta=clock.getDelta;
try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const tick=(n=1)=>{while(n--)frame()};
 const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}));
 const skipScenes=()=>{for(let n=0;cut&&n<20;n++)press('Space')};
 const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
 if(language.current!=='es')document.querySelector('[data-lang=es]').click();
 // Record the 2D calls on the map canvas; the real calls still run, so the bitmap is the real map.
 const canvas=$('fieldMap'),ctx=canvas.getContext('2d'),proto=CanvasRenderingContext2D.prototype;
 let rec;
 ctx.fillText=function(t,x,y,...r){rec.text.push({t,x:Math.round(x),y:Math.round(y)});return proto.fillText.call(this,t,x,y,...r)};
 ctx.ellipse=function(x,y,rx,...r){rec.ell.push({x:Math.round(x),y:Math.round(y),r:rx,color:String(this.strokeStyle)});return proto.ellipse.call(this,x,y,rx,...r)};
 ctx.stroke=function(...a){if(String(this.strokeStyle)==='#a62512')rec.ticks++;return proto.stroke.apply(this,a)};
 ctx.translate=function(x,y){rec.arrow={x:+x.toFixed(1),y:+y.toFixed(1)};return proto.translate.call(this,x,y)};
 // Farm landmarks in map pixels (fieldmap.js: px=205+x*1.32, py=178+z*1.32) to say where an arrow lands.
 const here=(x,z)=>{const b=blds.find(b=>Math.abs(x-b.cx)<b.w/2&&Math.abs(z-b.cz)<b.d/2);if(b)return 'inside the '+b.name+' footprint';
  if(fields.some(([l,r,n,s])=>x>l&&x<r&&z>n&&z<s))return 'in a corn field';return Math.abs(x)<2.4?'on the road':'open farm ground'};
 // Baseline: everything the map draws for the harvest chapter. A goal mark must be something else.
 P.tapes=[];startChapter(chapterIndex('harvest'),'start');skipScenes();calm();rec={text:[],ell:[],ticks:0,arrow:null};press('Escape');
 const fixed=new Set(rec.ell.concat(rec.text).map(e=>e.x+','+e.y));press('Escape');
 for(let i=0;i<CAMPAIGN.length;i++){
  const c=CAMPAIGN[i];
  P.tapes=[];startChapter(i,'start');skipScenes();calm();tick(2);
  rec={text:[],ell:[],ticks:0,arrow:null};
  press('Escape');
  const paused=!S.running&&!$('pause').classList.contains('hide');
  const labels=rec.text.map(t=>t.t),red=rec.ell.filter(e=>e.color==='#9a321c'),goal=current();
  const px=+(205+P.pos.x*1.32).toFixed(1),py=+(178+P.pos.z*1.32).toFixed(1);
  log(`--- ch${c.chapter} ${c.id} zone=${Z.id} paused=${paused} player=(${P.pos.x.toFixed(1)},${P.pos.z.toFixed(1)}) goal=${goal?.id}/${goal?.kind} "${goal?.text}"`);
  log(`    labels drawn: ${labels.join(' | ')}`);
  log(`    red objective circles: ${red.length} at ${red.map(e=>'('+e.x+','+e.y+')').join(' ')}; red done-ticks: ${rec.ticks}; arrow at map px (${rec.arrow?.x},${rec.arrow?.y}) expected-from-pos (${px},${py}) = ${here(P.pos.x,P.pos.z)} on the farm map`);
  log(`    aria-label="${canvas.getAttribute('aria-label')}" header="${$('pauseChapter').textContent}" legend="${[...document.querySelectorAll('#mapPage .legend span')].map(s=>s.textContent).join(' / ')}" tapes-hint="${$('emptyTapes').textContent}"`);
  T(paused&&rec.arrow&&(c.zone!=='farm'||Math.abs(rec.arrow.x-px)<.2&&Math.abs(rec.arrow.y-py)<.2),   // a zone sketch has its own scale
   `ch${c.chapter}-${c.id} probe-sanity pause opened and the map was drawn`,`paused=${paused} arrow=${JSON.stringify(rec.arrow)}`);
  if(c.zone!=='farm'){
   T(!labels.includes('GRANJA IBARRA'),`ch${c.chapter}-${c.id} map outside the farm is not the farm survey`,`zone=${Z.id} title drawn="${labels[0]}" (${labels.length} farm labels)`);
   T(canvas.getAttribute('aria-label')!=='Mapa de la granja',`ch${c.chapter}-${c.id} map label names the live zone`,`aria-label="${canvas.getAttribute('aria-label')}" in zone ${Z.id}`);
   T(!blds.some(b=>Math.abs(P.pos.x-b.cx)<b.w/2+60&&Math.abs(P.pos.z-b.cz)<b.d/2+60)||!labels.includes('GRANJA IBARRA'),`ch${c.chapter}-${c.id} player arrow is not plotted with ${Z.id} coordinates on the farm`,`${Z.id} pos (${P.pos.x.toFixed(1)},${P.pos.z.toFixed(1)}) drawn at px (${rec.arrow?.x},${rec.arrow?.y}) = ${here(P.pos.x,P.pos.z)}`);
  }
  T(c.harvest?red.length+rec.ticks===4:red.length+rec.ticks===0,`ch${c.chapter}-${c.id} repair-part circles only in the harvest chapter`,`${red.length} circles + ${rec.ticks} ticks (chapter harvest=${!!c.harvest})`);
  // Does anything on the map point at the live goal? (information for the fix; only reach goals with a spot are checked)
  const spot=goal&&(goal.at?{x:goal.at[0],z:goal.at[1]}:Z.points?.[goal.point]||itemFor(goal.item||goal.id)?.pos);
  if(spot&&c.zone==='farm'&&!c.harvest){const gx=205+spot.x*1.32,gy=178+spot.z*1.32,near=rec.ell.concat(rec.text).some(e=>!fixed.has(e.x+','+e.y)&&Math.hypot(e.x-gx,e.y-gy)<16);
   T(near,`ch${c.chapter}-${c.id} map marks the current goal`,`goal ${goal.id} at farm (${spot.x.toFixed(1)},${spot.z.toFixed(1)}) = px (${gx.toFixed(0)},${gy.toFixed(0)}); a mark that is not part of the fixed harvest drawing within 16 px: ${near}`)}
  if(['chapel','drain','station'].includes(c.id)){const s=document.createElement('canvas');s.width=615;s.height=531;s.getContext('2d').drawImage(canvas,0,0,615,531);log('IMG map-ch'+c.chapter+'-'+c.id+' '+s.toDataURL('image/jpeg',.55))}
  press('Escape');tick(1);
  if(!S.running)log('    WARN resume failed');
 }
 // Harvest chapter with one part taken: its tick replaces its circle (the one thing the map does track).
 startChapter(chapterIndex('harvest'),'start');skipScenes();calm();P.got.llaves=1;rec={text:[],ell:[],ticks:0,arrow:null};press('Escape');
 T(rec.ell.filter(e=>e.color==='#9a321c').length===3&&rec.ticks===1,'ch4-harvest map ticks a found part','circles='+rec.ell.filter(e=>e.color==='#9a321c').length+' ticks='+rec.ticks);
 press('Escape');
}catch(e){log('THROW '+e.stack)}
finally{renderer.render=_render;clock.getDelta=_delta;window.requestAnimationFrame=_raf;S.running=false}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}

// Brief items: the language switch mid-game (every visible string changes) and nothing overflows at
// 1280x720 and at 375x667, in Spanish and in English.
// Run: tests/probe.sh input-language-switch-layout, which runs the four rows of RUN.tsv: desktop 1280x720,
//      touch 1280x720, touch 375x667 and touch 667x375.
// Part A plays Chapter 4, opens Pause > Settings, clicks "English" and resumes, comparing every HUD and
//        pause string before and after.
// Part B puts every objective, message, prompt and subtitle of every chapter into the real HUD elements,
//        and opens every screen, in both languages, and measures the boxes: off-screen, clipped, overlapping.
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>log((ok?'PASS ':'FAIL ')+name+' :: '+val);
const _raf=window.requestAnimationFrame,_render=renderer.render,_delta=clock.getDelta,lang0=language.current;
const savedStore=(()=>{try{return Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('the-scarecrow.')).map(k=>[k,localStorage.getItem(k)]))}catch(e){return {}}})();
const finish_=()=>{try{document.querySelector('[data-lang='+lang0+']').click();for(const k of Object.keys(localStorage))if(k.startsWith('the-scarecrow.')&&!(k in savedStore))localStorage.removeItem(k);for(const k in savedStore)localStorage.setItem(k,savedStore[k])}catch(e){}
 renderer.render=_render;clock.getDelta=_delta;window.requestAnimationFrame=_raf;S.running=false;
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)};
(async()=>{try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 await Promise.all([...document.fonts].map(f=>f.load().catch(()=>0)));await document.fonts.ready;
 const vw=innerWidth,vh=innerHeight;
 const tick=(n=1)=>{while(n--)frame()};
 const key=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}));
 const skipScenes=()=>{for(let n=0;cut&&n<20;n++)key('Space')};
 const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
 const setLang=l=>document.querySelector('#settings [data-lang='+l+']').click();
 const NEUTRAL=/^(THE|SCARECROW|THE SCARECROW|REC|SP|ES|EN|\/|E|C|G|Q|Z|F|RUN|NV|II|CAM|2×|↑|N|WASD|Shift|Esc|␣|Zoom|General|MIC|NV OFF|NV ON|Español|English|C \/ Ctrl|Low Pressure Swells — Low Bass Continuation ·|ZZoom|● REC \/ 07|[\d\s:%°×./·●▸▮▯—-]*)$/;
 const vis=el=>{const r=el.getBoundingClientRect(),c=getComputedStyle(el);return c.display!=='none'&&c.visibility!=='hidden'&&r.width>0&&r.height>0};
 const txt=el=>el.textContent.trim().replace(/\s+/g,' ');
 log(`viewport ${vw}x${vh} TOUCH=${TOUCH} fonts loaded: ${[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family).join(', ')}`);
 setLang('es');

 // ================= Part A: switch language in the middle of Chapter 4 =================
 P.tapes=[];startChapter(chapterIndex('house'),'start');skipScenes();calm();tick(2);
 const phone=inter.find(o=>o.id==='phone'),board=inter.find(o=>o.id==='oeste1');
 const aim=o=>{for(const r of [1.2,1.8,.7,2.4])for(let k=0;k<8;k++){const a=k*Math.PI/4;P.pos.set(o.pos.x+Math.sin(a)*r,0,o.pos.z+Math.cos(a)*r);collide(P.pos,.35);
   const d=Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,d);tick(2);if(focus===o)return true}return false};
 const aimedPhone=aim(phone);key('KeyE');tick(1);calm();
 subtitle('NICO: No me quedo solo en la camioneta. Ni loco.',30);
 const aimedBoard=aim(board);msg(current().miss,30);tick(1);   // Board up the windows after answering Reyes.
 const live=()=>({objective:txt($('obj')),prompt:txt($('prompt')),message:$('msg').style.opacity>0?txt($('msg')):'',subtitle:$('sub').classList.contains('on')?txt($('sub')):'',
  touchLabels:[...document.querySelectorAll('#tc [aria-label]')].map(e=>e.getAttribute('aria-label')).join(','),dateStamp:dstr.split(' ')[0]});
 const esLive=live();
 log(`A. Spanish HUD (aimed board=${aimedBoard}, phone=${aimedPhone}): ${JSON.stringify(esLive)}`);
 key('Escape');const mapCtx=$('fieldMap').getContext('2d'),ft=CanvasRenderingContext2D.prototype.fillText;let mapText=[];
 mapCtx.fillText=function(t,...r){mapText.push(t);return ft.call(this,t,...r)};
 const pauseText=()=>[...$('pause').querySelectorAll('*')].filter(el=>vis(el)&&[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())).map(el=>[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ').trim());
 showLog();const esPause=pauseText(),esMap=[...mapText];mapText=[];
 $('pauseOptions').click();const panelOpen=panel.open;setLang('en');panel.querySelector('form button:not(#defaults)').click();
 const enPause=pauseText(),enMap=[...mapText];
 key('Escape');tick(1);const enLive=live();
 log(`A. English HUD after Pause > Settings > English > Back > Esc (settings opened=${panelOpen}, running=${S.running}): ${JSON.stringify(enLive)}`);
 for(const k of Object.keys(esLive))T(esLive[k]&&enLive[k]&&esLive[k]!==enLive[k],`A. mid-game switch: ${k} is re-rendered in English`,`"${esLive[k]}" → "${enLive[k]}"`);
 const stalePause=esPause.filter(t=>enPause.includes(t)&&!NEUTRAL.test(t)&&/[A-Za-zÁÉÍÓÚÑáéíóúñ]{2}/.test(t));
 T(stalePause.length===0,'A. mid-game switch: every pause-screen string changes',`${esPause.length} strings, unchanged: ${stalePause.join(' | ')||'none'}`);
 T(enMap.length>0&&!enMap.some(t=>esMap.includes(t)&&t!=='N'),'A. mid-game switch: the map is redrawn with English labels',`${esMap.join(',')} → ${enMap.join(',')}`);
 delete mapCtx.fillText;

 // ================= Part B: layout sweep in both languages =================
 const rect=el=>{const r=el.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom}};
 const off=r=>r.l<-1||r.t<-1||r.r>vw+1||r.b>vh+1;
 const hit=(a,b)=>a.l<b.r-1&&b.l<a.r-1&&a.t<b.b-1&&b.t<a.b-1;
 const box=r=>`[${Math.round(r.l)},${Math.round(r.t)} ${Math.round(r.r-r.l)}x${Math.round(r.b-r.t)}]`;
 // Tight shapes, so padding and the empty corners of round buttons never count as a collision:
 // text = one rect per printed line (Range.getClientRects); a bar or button = its box; a round button = a circle.
 const inked=el=>{if(!el.textContent.trim())return [rect(el)];const g=document.createRange();g.selectNodeContents(el);
  const rs=[...g.getClientRects()].filter(q=>q.width>1&&q.height>1).map(q=>({l:q.left,t:q.top,r:q.right,b:q.bottom}));return rs.length?rs:[rect(el)]};
 const hitAny=(A,B)=>A.some(a=>B.some(b=>hit(a,b)));
 const round=el=>{const r=rect(el),c=getComputedStyle(el);return parseFloat(c.borderTopLeftRadius)>=Math.min(r.r-r.l,r.b-r.t)/2-1||c.borderTopLeftRadius.includes('%')&&parseFloat(c.borderTopLeftRadius)>=50};
 const hitCircle=(A,f)=>{if(!f.round)return hitAny(A,[f.r]);const cx=(f.r.l+f.r.r)/2,cy=(f.r.t+f.r.b)/2,rad=Math.min(f.r.r-f.r.l,f.r.b-f.r.t)/2-1;
  return A.some(a=>Math.hypot(cx-Math.max(a.l,Math.min(cx,a.r)),cy-Math.max(a.t,Math.min(cy,a.b)))<rad)};
 // A2. The same collisions in a state nothing was forced into: she is still aiming at the board
 //     (real prompt from the real aim), then holds sprint (real stamina bar).
 if(TOUCH){tick(1);const btn=[...document.querySelectorAll('#tc .tb'),$('joy')].filter(vis).map(el=>({id:el.id,r:rect(el),round:round(el)}));
  const over=btn.filter(f=>hitCircle(inked($('prompt')),f)).map(f=>f.id+box(f.r));
  T(focus===board&&over.length===0,'A2. touch: the prompt for the item she is aiming at is clear of the touch buttons',`aiming at board=${focus===board}; "${txt($('prompt'))}" ${box(rect($('prompt')))} is printed over: ${over.join(', ')||'nothing'}`);
  place(spawnPoint(chap()));P.yaw=Math.PI; // Run down the hall, away from the window.
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'ShiftLeft'}));key('KeyW');tick(12);
  const bar=rect($('stam')),under=btn.filter(f=>hitCircle([bar],f)).map(f=>f.id+box(f.r));
  T($('stam').style.opacity==='1'&&under.length===0,'A2. touch: the stamina bar is clear of the touch buttons while sprinting',`sprinting=${P.sprint} bar opacity=${$('stam').style.opacity} ${box(bar)} lies across: ${under.join(', ')||'nothing'}`);
  for(const c of ['KeyW','ShiftLeft'])window.dispatchEvent(new KeyboardEvent('keyup',{code:c}))}
 const issues={es:[],en:[]},texts={es:{},en:{}},counts={es:0,en:0};
 // Generic screen check: text off-screen sideways, text clipped by its own box, sideways scrolling.
 function screen(L,name,root,scroller){
  const els=[...root.querySelectorAll('*')].filter(el=>vis(el)&&!el.closest('svg')&&[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()));
  texts[L][name]=els.map(txt);
  for(const el of els){counts[L]++;const r=rect(el),c=getComputedStyle(el);
   if(r.l<-1||r.r>vw+1)issues[L].push(`${name}: "${txt(el).slice(0,40)}" runs off the side ${box(r)}`);
   if(!scroller&&(r.t<-1||r.b>vh+1))issues[L].push(`${name}: "${txt(el).slice(0,40)}" runs off the top/bottom ${box(r)}`);
   if(c.overflowX!=='visible'&&el.scrollWidth>el.clientWidth+1)issues[L].push(`${name}: "${txt(el).slice(0,40)}" is clipped (${el.scrollWidth}px of text in ${el.clientWidth}px)`)}
  for(const b of root.querySelectorAll('button'))if(vis(b)&&b.scrollWidth>b.clientWidth+1)issues[L].push(`${name}: button "${txt(b).slice(0,30)}" text wider than the button (${b.scrollWidth}>${b.clientWidth})`);
  if(scroller&&scroller.scrollWidth>scroller.clientWidth+1)issues[L].push(`${name}: scrolls sideways (${scroller.scrollWidth}px in ${scroller.clientWidth}px)`);
 }
 for(const L of ['es','en']){
  setLang(L);
  // ---- in-game HUD, every chapter ----
  for(let i=0;i<CAMPAIGN.length;i++){
   if(CAMPAIGN[i].archive)continue;
   P.tapes=[];startChapter(i,'start');skipScenes();calm();tick(2);
   const c=chap();
   const tag=`ch${c.chapter}`,worst={};
   const put=(id,label)=>{const el=$(id);if(!vis(el))return;counts[L]++;const r=rect(el);if(off(r))issues[L].push(`${tag} #${id} off-screen ${box(r)}: "${label.slice(0,60)}"`);
    if(el.scrollWidth>el.clientWidth+1&&getComputedStyle(el).overflowX!=='visible')issues[L].push(`${tag} #${id} clipped: "${label.slice(0,60)}"`);
    const w=worst[id];if(!w||(r.r-r.l)*(r.b-r.t)>(w.r.r-w.r.l)*(w.r.b-w.r.t))worst[id]={r,label,q:inked(el)}};
   // chapter card and opening line, as afterIntro leaves them
   put('chapter',txt($('chapter')));if($('msg').style.opacity>0)put('msg',txt($('msg')));
   if(worst.chapter&&worst.msg&&hitAny(worst.chapter.q,worst.msg.q))issues[L].push(`${tag} chapter card ${box(worst.chapter.r)} overlaps the opening line ${box(worst.msg.r)} "${worst.msg.label.slice(0,50)}"`);
   delete worst.chapter;$('chapter').classList.remove('on');
   // every objective
   for(const g of c.goals){updObj();$('obj').classList.add('on');put('obj',txt($('obj')));P.done[g.id]=1;for(const id of g.ids||[])P.got[id]=1}
   P.done={};P.got={};updObj();
   // every message, prompt and spoken line this chapter can show
   const msgs=[c.say,...c.goals.flatMap(g=>[g.note,g.early,g.miss]),...inter.map(o=>o.note),'Todavía no.','Nada aquí.','Lo dejaste a medias.','Todavía no puedes salir.','Ya te escondiste aquí. Lo va a recordar.','Ya no cae con las botellas. Viene hacia donde la lanzaste.','No puedes cargar más botellas','Lanza la botella con G para distraerlo','Batería agotada','¡CORRE!',
    ...(c.harvest?['La correa está encadenada al altar. El candado necesita una llave.','Una llave oxidada sobre una tumba sin nombre. Abre el candado de la capilla.','Ya tienes todo. Vuelve a la camioneta.']:[])].filter(Boolean);
   for(const m of new Set(msgs)){msg(m,9);put('msg',tr(m))}
   for(const o of inter){$('prompt').textContent='[E] '+tr(o.label);put('prompt',$('prompt').textContent);if(c.goals.some(g=>g.hold&&(g.id===o.id||g.item===o.id||g.ids?.includes(o.id)))){$('prompt').textContent=tr(o.label)+' '+'▮'.repeat(10);put('prompt',$('prompt').textContent)}}
   $('prompt').textContent=tr('[C] Agáchate para pasar');put('prompt',$('prompt').textContent);
   const said=[...c.goals.flatMap(g=>[].concat(g.say||[])),...inter.filter(o=>o.kind==='tape').map(o=>()=>tr('CINTA 06')+' · 5/5 — '+tr(STORY.tapes[o.id].line))];
   for(const s of said){subtitle(s,9);put('sub',txt($('sub')))}
   finder.textContent=tr(TOUCH?'Marca · NV + 2×':'Marca · F + Z para grabar');put('finder',finder.textContent);
   for(const id of ['rec','bat','stam'])put(id,id==='stam'?'stamina bar (shown while sprinting or winded)':id);
   const fixed=[...(TOUCH?[...document.querySelectorAll('#tc .tb'),$('joy')].filter(vis):[])].map(el=>({id:el.id,r:rect(el),round:round(el)}));
   const ids=Object.keys(worst);
   for(let a=0;a<ids.length;a++){for(let b=a+1;b<ids.length;b++)if(hitAny(worst[ids[a]].q,worst[ids[b]].q))issues[L].push(`${tag} #${ids[a]} ${box(worst[ids[a]].r)} "${worst[ids[a]].label.slice(0,45)}" overlaps #${ids[b]} ${box(worst[ids[b]].r)} "${worst[ids[b]].label.slice(0,45)}"`);
    for(const f of fixed)if(hitCircle(worst[ids[a]].q,f))issues[L].push(`${tag} #${ids[a]} ${box(worst[ids[a]].r)} "${worst[ids[a]].label.slice(0,45)}" overlaps touch button #${f.id} ${box(f.r)}`)}
   finder.textContent='';$('sub').classList.remove('on');$('msg').style.opacity=0;
   // pause screen for this chapter, both pages
   P.tapes=STORY.tapes.map((t,k)=>k);updObj();key('Escape');screen(L,tag+' pause/map',$('pause'),$('pause'));$('logTab').click();screen(L,tag+' pause/tapes',$('pause'),$('pause'));$('mapTab').click();key('Escape');
  }
  // ---- the other screens ----
  startChapter(chapterIndex('house'),'start');skipScenes();calm();tick(2);
  C.pos.set(P.pos.x,0,P.pos.z+1);die();for(let n=0;$('over').classList.contains('hide')&&n<400;n++)tick(1);screen(L,'game over',$('over'),$('over'));
  $('retry').click();calm();P.tapes=STORY.tapes.map((t,k)=>k);CH=chapterIndex('bell');finish();skipScenes();screen(L,'win',$('win'),$('win'));$('win').classList.add('hide');
  // title and its dialogs (the title was hidden when play began; show it the way a fresh load does)
  $('start').classList.remove('hide');$('hud').hidden=true;$('tc').classList.remove('on');store('chapter',6);showChapters();
  screen(L,'title',$('start'),null);
  $('how').click();screen(L,'controls',panel,panel);panel.querySelector('form button:not(#defaults)').click();
  $('options').click();for(const tab of pages){tab.click();screen(L,'settings/'+tab.dataset.page,panel,panel)}pages[0].click();panel.querySelector('form button:not(#defaults)').click();
  $('chapters').click();screen(L,'chapter select',chapterMenu,chapterMenu);chapterMenu.close();
  $('start').classList.add('hide');
 }
 // Group the same problem across chapters: "ch3 #msg [box] "text" overlaps #prompt [box] "text"" -> "#msg overlaps #prompt".
 const kind=s=>s.replace(/^ch\d /,'').replace(/ \[[^\]]*\]/g,'').replace(/ "[^"]*"/g,'').replace(/: ?$/,'');
 for(const L of ['es','en']){const groups=new Map();for(const s of new Set(issues[L])){const k=kind(s),g=groups.get(k)||{where:[],eg:s};g.where.push((s.match(/^ch\d/)||[''])[0]);groups.set(k,g)}
  T(groups.size===0,`B. ${L==='es'?'Spanish':'English'}: nothing off-screen, clipped or overlapping at ${vw}x${vh}`,`${counts[L]} boxes measured, ${groups.size} kinds of problem`);
  for(const [k,g] of groups)log(`     ${k}${g.where.filter(Boolean).length?' ('+[...new Set(g.where)].join(',')+')':''}  e.g. ${g.eg}`)}
 const onlyEn=[...new Set(issues.en.map(kind))].filter(k=>!issues.es.map(kind).includes(k));
 T(onlyEn.length===0,'B. English adds no layout problem that Spanish does not have',onlyEn.join(' | ')||'none');
 // strings that did not change between the two languages, screen by screen
 const stale=[];for(const k of Object.keys(texts.es))for(const t of texts.es[k])if((texts.en[k]||[]).includes(t)&&!NEUTRAL.test(t)&&/[A-Za-zÁÉÍÓÚÑáéíóúñ]{2}/.test(t)&&!stale.includes(k.replace(/^ch\d /,'')+': '+t))stale.push(k.replace(/^ch\d /,'')+': '+t);
 T(stale.length===0,'B. every screen string differs between Spanish and English',`${Object.values(texts.es).flat().length} strings on ${Object.keys(texts.es).length} screens, same in both: ${stale.join(' | ')||'none'}`);
}catch(e){log('THROW '+e.stack)}
finish_()})();
}

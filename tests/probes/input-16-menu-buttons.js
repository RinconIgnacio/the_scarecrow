// Audit #16: pause and game-over screens have no restart, chapter select or quit to title.
// Run: tests/probe.sh input-16-menu-buttons            (desktop; add 1 for the phone)
//      RUN.tsv adds the phone in portrait (touch, 375x667) for reachability; tests/probe.sh with no mode runs both.
// Walks every screen through the real handlers (clicks, keydown), lists each control (Spanish / English
// label, size, whether a tap at its centre reaches it, tab order), clicks it and prints what changed.
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>log((ok?'PASS ':'FAIL ')+name+' :: '+val);
const _raf=window.requestAnimationFrame,_render=renderer.render,_delta=clock.getDelta;
const savedStore=(()=>{try{return Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('the-scarecrow.')).map(k=>[k,localStorage.getItem(k)]))}catch(e){return {}}})();
try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const tick=(n=1)=>{while(n--)frame()};
 const key=(code)=>window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}));
 const skipScenes=()=>{for(let n=0;cut&&n<20;n++)key('Space')};
 const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
 if(language.current!=='es')document.querySelector('[data-lang=es]').click();
 const shown=id=>!$(id).classList.contains('hide');
 const snap=()=>({title:shown('start'),pause:shown('pause'),over:shown('over'),win:shown('win'),
  panel:panel.open?($('controls').hidden?'settings/'+[...pages].find(p=>p.getAttribute('aria-pressed')==='true').dataset.page:'controls'):'-',
  chapterMenu:chapterMenu.open,running:S.running,chapter:chap().id,scene:cut?.name||'-',tapes:P.tapes.length,lang:language.current,dead:!!P.dead,won:!!P.won,
  music:$('musicToggle').getAttribute('aria-pressed'),cover:$('coverToggle').getAttribute('aria-pressed'),page:$('mapPage').hidden?'tapes':'map'});
 const diff=(a,b)=>Object.keys(a).filter(k=>a[k]!==b[k]).map(k=>k+' '+a[k]+'→'+b[k]).join(', ')||'nothing changed';
 const vis=el=>{const r=el.getBoundingClientRect(),c=getComputedStyle(el);return c.display!=='none'&&c.visibility!=='hidden'&&r.width>0&&r.height>0&&!el.closest('[hidden],.hide')};
 const name=el=>(el.textContent.trim().replace(/\s+/g,' ')||el.getAttribute('aria-label')||el.id||el.type);
 const en=el=>el.dataset.en||el.querySelector('[data-en]')?.dataset.en||(el.id&&document.querySelector(`label:has(#${el.id}) [data-en]`)?.dataset.en)||'';
 const esLabel=el=>el.tagName==='INPUT'?document.querySelector(`label:has(#${el.id}) span`)?.textContent.trim()+' ['+el.type+']':name(el);
 // Controls of a screen: visible, enabled or not, in DOM (tab) order.
 function controls(root){return [...root.querySelectorAll('button,input,select,a[href],[tabindex]')].filter(vis)}
 function list(title,root,scroller=root){
  const els=controls(root);
  log(`== ${title}: ${els.length} controls; focus is on ${document.activeElement===document.body?'nothing (body)':'#'+(document.activeElement.id||name(document.activeElement))}`);
  const out=[];
  for(const el of els){const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
   const inView=cx>=0&&cx<=innerWidth&&cy>=0&&cy<=innerHeight,hit=inView&&document.elementFromPoint(cx,cy);
   // covered where it sits (the sticky Back bar over a scrolled panel): scroll it into view and tap again
   const tapOk=(x,y)=>{const h=document.elementFromPoint(x,y);return h&&(h===el||el.contains(h)||h.contains(el)&&h.tagName==='LABEL')};
   if(inView&&!tapOk(cx,cy)&&(scroller.scrollHeight>scroller.clientHeight+1)){el.scrollIntoView({block:'center'});const q=el.getBoundingClientRect();if(tapOk(q.left+q.width/2,q.top+q.height/2)){out.push({el,reach:'scroll to reach',w:r.width,h:r.height});log(`   ${('#'+(el.id||'-')).padEnd(15)} "${esLabel(el)}"  ${Math.round(r.width)}x${Math.round(r.height)}px  under the sticky bar, scroll to reach`);continue}}
   const reach=!inView?(scroller.scrollHeight>scroller.clientHeight+1||scroller.scrollWidth>scroller.clientWidth+1?'off-screen, scroll to reach':'OFF-SCREEN, NOT SCROLLABLE'):hit&&(hit===el||el.contains(hit)||hit.contains(el)&&hit.tagName==='LABEL')?'tap ok':'COVERED by '+(hit?.id||hit?.className||hit?.tagName);
   out.push({el,reach,w:r.width,h:r.height});
   log(`   ${('#'+(el.id||'-')).padEnd(15)} "${esLabel(el)}"${en(el)?' / "'+en(el)+'"':''}  ${Math.round(r.width)}x${Math.round(r.height)}px  ${reach}${el.disabled?'  disabled':''}${el.tabIndex<0?'  NOT IN TAB ORDER':''}`)}
  return out;
 }
 const click=(label,el,after)=>{const a=snap();el.click();const b=snap();log(`   click ${label}: ${diff(a,b)}`);after?.();return b};
 const closePanel=()=>panel.querySelector('form button:not(#defaults)').click();
 const has=(root,re)=>controls(root).filter(el=>re.test((el.id||'')+' '+name(el)+' '+en(el))).map(el=>el.id||name(el));
 const RESTART=/restart|reiniciar|rebobinar|rewind|retry|reintentar/i,CHAPTERS=/chapters|cap[ií]tulos/i,TITLE=/title|t[ií]tulo|main menu|men[uú] principal|quit|salir/i,OPTIONS=/options|settings|ajustes/i;
 const allReach=[];
 log(`viewport ${innerWidth}x${innerHeight} TOUCH=${TOUCH}`);

 // ---------------- title ----------------
 let seen=list('TITLE',$('start'));allReach.push(...seen.map(s=>['title',s]));
 T(['go','continue'].includes(document.activeElement.id),'title: focus lands on Play or Continue','activeElement #'+(document.activeElement.id||document.activeElement.tagName));
 const a0=snap();key('Enter');key('Space');log(`   Enter / Space with nothing focused: ${diff(a0,snap())}`);
 click('#coverToggle (cover animation)',$('coverToggle'));click('#coverToggle again',$('coverToggle'));
 click('#musicToggle',$('musicToggle'));click('#musicToggle again',$('musicToggle'));
 click('EN',document.querySelector('#start [data-lang=en]'));click('ES',document.querySelector('#start [data-lang=es]'));
 log(`   #chapters hidden=${$('chapters').hidden} with saved chapter=${savedStore['the-scarecrow.chapter']??null}`);
 if(!(stored('chapter',0)>0))T(getComputedStyle($('chapters')).display==='none','title: Capítulos is not shown before chapter II is unlocked (F17)',`chapter=${stored('chapter',0)}, hidden=${$('chapters').hidden}, display=${getComputedStyle($('chapters')).display}`);
 click('#how',$('how'));seen=list('CONTROLS page (from title)',panel,panel);allReach.push(...seen.map(s=>['controls',s]));
 click('← Volver',panel.querySelector('form button:not(#defaults)'));
 click('#options',$('options'));
 for(const tab of pages){tab.click();seen=list('SETTINGS / '+tab.dataset.page+' (from title)',panel,panel);allReach.push(...seen.map(s=>['settings/'+tab.dataset.page,s]))}
 {$('sensitivity').value=150;$('sensitivity').dispatchEvent(new Event('input'));$('invert').checked=true;$('invert').dispatchEvent(new Event('change'));
  const before=`sensitivity ${$('sensitivity').value} invert ${$('invert').checked}`;$('defaults').click();log(`   click #defaults on the camera tab: ${before} → sensitivity ${$('sensitivity').value} invert ${$('invert').checked}`)}
 pages[0].click();closePanel();
 // chapter select as a returning player sees it: furthest chapter 3 (index 2)
 store('chapter',2);showChapters();
 click('#chapters (saved chapter index 2)',$('chapters'));seen=list('CHAPTER SELECT',chapterMenu,chapterMenu);allReach.push(...seen.map(s=>['chapters',s]));
 const chBtns=[...$('chapterList').querySelectorAll('button')];
 log(`   ${chBtns.length} chapters listed, ${chBtns.filter(b=>b.disabled).length} locked: ${chBtns.map(b=>(b.disabled?'🔒':'')+b.textContent).join(' | ')}`);
 click('chapter 2 entry',chBtns[1],()=>{skipScenes();calm()});
 log(`   now playing: ${JSON.stringify(snap())}`);
 // ---------------- pause ----------------
 P.tapes=[];startChapter(chapterIndex('harvest'),'start');skipScenes();calm();tick(3);
 if(TOUCH){seen=list('IN-GAME TOUCH CONTROLS',$('tc'));allReach.push(...seen.map(s=>['in-game',s]));
  const rs=seen.map(s=>[s.el.id,s.el.getBoundingClientRect()]),hud=['rec','bat','obj','ts','prompt','stam'].map(id=>[id,$(id).getBoundingClientRect()]).filter(([,r])=>r.width>0),over=[];
  for(let i=0;i<rs.length;i++)for(const [id,r] of rs.slice(i+1).concat(hud)){const q=rs[i][1];if(q.left<r.right-1&&r.left<q.right-1&&q.top<r.bottom-1&&r.top<q.bottom-1)over.push(rs[i][0]+'×'+id)}
  T(over.length===0,'touch: in-game buttons do not overlap each other or the HUD read-outs',over.length?over.join(' '):rs.length+' buttons clear')}
 const r0=snap();key('Escape');log(`   Escape while playing: ${diff(r0,snap())}`);
 seen=list('PAUSE',$('pause'),$('pause'));allReach.push(...seen.map(s=>['pause',s]));
 const pauseFocus=document.activeElement?.id;
 click('#logTab',$('logTab'));click('#mapTab',$('mapTab'));
 click('#pauseHow',$('pauseHow'));closePanel();click('#pauseOptions',$('pauseOptions'));closePanel();
 const p1=snap();key('Escape');log(`   Escape while paused: ${diff(p1,snap())}`);key('Escape');
 click('#resume',$('resume'));key('Escape');
 const pauseHas={restart:has($('pause'),RESTART),chapters:has($('pause'),CHAPTERS),title:has($('pause'),TITLE),options:has($('pause'),OPTIONS)};
 T(pauseFocus==='resume','pause: focus lands on Resume','activeElement #'+pauseFocus);
 T(pauseHas.restart.length>0,'pause: has a restart-chapter control',JSON.stringify(pauseHas.restart));
 T(pauseHas.chapters.length>0,'pause: has a chapter-select control',JSON.stringify(pauseHas.chapters));
 T(pauseHas.title.length>0,'pause: has a quit-to-title control',JSON.stringify(pauseHas.title));
 $('resume').click();document.activeElement?.blur();// a hidden button loses focus on the next frame in a real browser
 // ---------------- game over ----------------
 startChapter(chapterIndex('house'),'start');skipScenes();calm();tick(3);
 C.pos.set(P.pos.x,0,P.pos.z+1);die();let n=0;while(!shown('over')&&n++<400)tick(1);
 seen=list(`GAME OVER (after ${n} frames = ${(n/30).toFixed(1)} s)`,$('over'),$('over'));allReach.push(...seen.map(s=>['over',s]));
 const overFocus=document.activeElement===document.body?'body':document.activeElement.id||document.activeElement.tagName;
 const o0=snap();for(const k of ['Enter','Space','Escape','KeyR'])key(k);tick(2);log(`   Enter, Space, Escape, R on the game-over screen: ${diff(o0,snap())}`);
 const overHas={restart:has($('over'),RESTART),chapters:has($('over'),CHAPTERS),title:has($('over'),TITLE),options:has($('over'),OPTIONS)};
 const afterRetry=click('#retry',$('retry'));
 T(afterRetry.chapter==='house'&&afterRetry.running&&!afterRetry.dead,'game over: Rewind restarts the same chapter',`chapter ${afterRetry.chapter} running ${afterRetry.running}`);
 T(overFocus==='retry','game over: focus lands on Rewind (keyboard-only players can press Enter)','activeElement '+overFocus);
 T(overHas.chapters.length>0,'game over: has a chapter-select control',JSON.stringify(overHas.chapters));
 T(overHas.title.length>0,'game over: has a quit-to-title control',JSON.stringify(overHas.title));
 // ---------------- win ----------------
 calm();P.tapes=[];CH=CAMPAIGN.length-1;document.activeElement?.blur();finish();skipScenes();
 seen=list('WIN',$('win'),$('win'));allReach.push(...seen.map(s=>['win',s]));
 const winFocus=document.activeElement===document.body?'body':document.activeElement.id||document.activeElement.tagName;
 const w0=snap();for(const k of ['Enter','Space','Escape'])key(k);log(`   Enter, Space, Escape on the win screen: ${diff(w0,snap())}`);
 const winHas={chapters:has($('win'),CHAPTERS),title:has($('win'),TITLE)};
 const afterAgain=click('#again',$('again'));
 T(winFocus==='again','win: focus lands on Play again','activeElement '+winFocus);
 T(winHas.chapters.length>0||winHas.title.length>0,'win: has a way to the chapter select or the title',JSON.stringify(winHas));
 log(`   Play again → ${JSON.stringify({chapter:afterAgain.chapter,scene:afterAgain.scene,tapes:afterAgain.tapes})}`);
 skipScenes();
 // ---------------- across all screens ----------------
 T(!shown('start'),'probe-note: nothing clicked after Play ever brought the title back',`title visible=${shown('start')}`);
 const bad=allReach.filter(([s,r])=>/COVERED|NOT SCROLLABLE/.test(r.reach));
 T(bad.length===0,'every control can be reached by a tap at its centre (or by scrolling its screen)',bad.length?bad.map(([s,r])=>s+' #'+(r.el.id||name(r.el))+' '+r.reach).join('; '):allReach.length+' controls checked');
 if(TOUCH){const btn=allReach.filter(([s,r])=>r.el.tagName==='BUTTON'),tiny=btn.filter(([s,r])=>Math.min(r.w,r.h)<24),under44=btn.filter(([s,r])=>Math.min(r.w,r.h)<44);
  T(tiny.length===0,'touch: every button is at least 24 px on its short side (WCAG 2.2 AA)',tiny.length?tiny.map(([s,r])=>s+' #'+(r.el.id||name(r.el))+' '+Math.round(r.w)+'x'+Math.round(r.h)).join('; '):btn.length+' buttons');
  const MIN_TAP=44;T(under44.length===0,'touch: every button is at least MIN_TAP px',`${under44.length} of ${btn.length} buttons are under ${MIN_TAP} px on their short side: ${under44.map(([s,r])=>(r.el.id||name(r.el))+' '+Math.round(r.w)+'x'+Math.round(r.h)).join(', ')}`)}
}catch(e){log('THROW '+e.stack)}
finally{try{for(const k of Object.keys(localStorage))if(k.startsWith('the-scarecrow.')&&!(k in savedStore))localStorage.removeItem(k);for(const k in savedStore)localStorage.setItem(k,savedStore[k])}catch(e){}
 renderer.render=_render;clock.getDelta=_delta;window.requestAnimationFrame=_raf;S.running=false}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}

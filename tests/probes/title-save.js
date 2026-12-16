// Load and recover the title with a real checkpoint without replacing it.
{
 const lines=[],check=(ok,name)=>lines.push((ok?'PASS ':'FAIL ')+name);
 const go=$('go'),resume=$('continue'),chapters=$('chapters');
 const label=()=>go.querySelector('span').textContent;
 try{
  newRun();startChapter(0,'start');while(cut)endCut();pauseGame();toTitle();
  store('chapter',CAMPAIGN.length-1);showChapters();
  const devVisible=()=>['devBadge','devIntro'].some(id=>getComputedStyle($(id)).display!=='none');
  check(!devVisible(),'Regular play hides both developer controls');
  devMode=true;showDev();
  check(['devBadge','devIntro'].every(id=>getComputedStyle($(id)).display!=='none'),'Developer mode reveals both controls');
  devMode=false;showDev();
  check(!devVisible(),'Turning developer mode off reclaims the space');
  const before=localStorage.getItem(savePrefix+'run');
  check(before&&!resume.hidden&&document.activeElement===resume,'Continue has focus when a checkpoint exists');
  for(const [lang,newLabel,retry] of [['es','Nueva partida','Reintentar'],['en','New game','Retry']]){
   document.querySelector('[data-lang='+lang+']').click();
   modelState='loading';showModelState();
   check(go.disabled&&resume.disabled&&chapters.disabled&&!$('options').disabled,lang+' only play actions wait for assets');
   modelState='failed';showModelState();focusTitle();
   check(!go.disabled&&label()===retry&&document.activeElement===go&&resume.disabled&&chapters.disabled,lang+' retry has focus after failure');
   check(!!go.querySelector('small')?.innerText&&go.querySelector('small').getBoundingClientRect().height>0,lang+' load error visible with retry');
   modelState='ready';showModelState();focusTitle();
   check(!resume.disabled&&!chapters.disabled&&label()===newLabel,lang+' new game has a separate label');
   go.click();
   const warning=go.querySelectorAll('span')[1].getBoundingClientRect();
   check(warning.width>0&&warning.left>=0&&warning.right<=innerWidth&&localStorage.getItem(savePrefix+'run')===before,lang+' confirmation stays on screen and preserves save');
   const settings=$('options').getBoundingClientRect(),note=$('note').getBoundingClientRect();
   check(settings.bottom<=innerHeight&&(!note.height||settings.bottom+4<=note.top),lang+' unlocked chapters and warning leave space for the footer');
   disarmAll();
  }
  resume.click();check(S.running&&chap().id==='chapel','Resume opens the checkpoint');
 }catch(e){lines.push('PROBE ERROR '+e.stack)}
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}

// Enter through Chapters so the save confirmation and the prototype share a real menu.
{
 const lines=[],check=(ok,label)=>lines.push((ok?'PASS ':'FAIL ')+label);
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const errors=[];window.addEventListener('error',e=>errors.push(e.message));
 try{
  newRun();startChapter(0,'start');while(cut)endCut();pauseGame();toTitle();
  const save=()=>localStorage.getItem(savePrefix+'run'),before=save();
  check(!devMode&&!$('busEscape').disabled,'the episode is on the regular title screen');
  $('busEscape').click();
  check(S.running&&chap().id==='bus'&&save()===before,'direct entry preserves the campaign');
  check(!inter.some(o=>o.kind==='tape')&&itemFor('dispatch')?.on&&Z.id==='diner','dispatch is available without campaign tapes');
  useGoal('dispatch');endCut();useGoal('board12');endCut();
  check(Z.farm&&itemFor('coachRadio')?.on&&!C.g.visible,'board the coach without revealing the hunter');
  die();
  for(let i=0;i<240&&$('over').classList.contains('hide');i++)frame();
  check(!$('over').classList.contains('hide')&&$('overCp').textContent.includes(tr(proto.title)),'episode death names the right restart');
  $('retry').click();
  check(!P.dead&&coachDir.state==='settle'&&save()===before,'retry after death returns to the bus');
  pauseGame();toTitle();
  devMode=true;showDev();showChapters();
  $('chapters').click();
  const buttons=$('chapterList').querySelectorAll('button');
  check(buttons.length===CAMPAIGN.length+2&&buttons[buttons.length-1].textContent===tr('Prueba de huida'),'the bus prototype and the escape lab, developer mode only');
  buttons[0].click();
  check(chapterMenu.open&&save()===before,'campaign entry still asks before replacing a save');
  buttons[CAMPAIGN.length].click();
  check(S.running&&!$('hud').hidden&&current()?.id==='dispatch','prototype opens on the first press');
  check(story.nico.visible&&coachDir.people.nico.alive&&Math.abs(story.nico.position.x-P.pos.x)>.5,'Nico is visible in the diner');
  check(!$('obj').querySelector('.tapes'),'no campaign tape count in the coach');
  pauseGame();
  check($('pauseChapter').textContent.includes(tr(proto.title))&&!$('pauseChapter').textContent.includes('undefined'),'pause names the prototype');
  const restart=document.querySelector('#pause .restart');
  restart.click();restart.click();
  check(S.running&&proto&&coachDir.state==='diner'&&save()===before,'restart needs no campaign checkpoint');
  pauseGame();document.querySelector('#pause .toTitle').click();
  check(!proto&&!coach.root.visible&&!$('continue').hidden,'main menu closes the coach and offers Continue');
  $('continue').click();
  check(S.running&&chap()===CAMPAIGN[0]&&!proto&&save()===before,'Continue returns to the original checkpoint');
  newRun();startChapter(chapterIndex('drain'));while(cut)endCut();
  setNV(false);frame();
  check(Z.id==='crypt'&&amb.intensity===Z.ambient.intensity,'coach lights cannot overwrite the dark crypt');
  check(!errors.length,'no menu errors '+errors.join(', '));
 }catch(e){lines.push('PROBE ERROR '+e.stack)}
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}

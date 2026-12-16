// Enter through Chapters so the save confirmation and the prototype share a real menu.
{
 const lines=[],check=(ok,label)=>lines.push((ok?'PASS ':'FAIL ')+label);
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const errors=[];window.addEventListener('error',e=>errors.push(e.message));
 try{
  newRun();startChapter(0,'start');while(cut)endCut();pauseGame();toTitle();
  const save=()=>localStorage.getItem(savePrefix+'run'),before=save();
  devMode=true;showDev();showChapters();
  $('chapters').click();
  const buttons=$('chapterList').querySelectorAll('button');
  check(buttons.length===CAMPAIGN.length+1,'one separate prototype in developer mode');
  buttons[0].click();
  check(chapterMenu.open&&save()===before,'campaign entry still asks before replacing a save');
  buttons[CAMPAIGN.length].click();
  check(S.running&&!$('hud').hidden&&current()?.id==='field','prototype opens on the first press');
  check(story.nico.visible&&coachDir.people.nico.alive&&Math.abs(story.nico.position.x-P.pos.x)>.5,'Nico is visible beside the aisle');
  check(!$('obj').querySelector('.tapes'),'no campaign tape count in the coach');
  pauseGame();
  check($('pauseChapter').textContent.includes(tr(proto.title))&&!$('pauseChapter').textContent.includes('undefined'),'pause names the prototype');
  const restart=document.querySelector('#pause .restart');
  restart.click();restart.click();
  check(S.running&&proto&&coachDir.state==='settle'&&save()===before,'restart needs no campaign checkpoint');
  pauseGame();document.querySelector('#pause .toTitle').click();
  check(!proto&&!coach.root.visible&&!$('continue').hidden,'main menu closes the coach and offers Continue');
  $('continue').click();
  check(S.running&&chap()===CAMPAIGN[0]&&!proto&&save()===before,'Continue returns to the original checkpoint');
  check(!errors.length,'no menu errors '+errors.join(', '));
 }catch(e){lines.push('PROBE ERROR '+e.stack)}
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}

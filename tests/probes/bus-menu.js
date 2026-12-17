// Bus 12 is Chapter III. The diner and roadside each have a safe starting point.
{
 const lines=[],check=(ok,label)=>lines.push((ok?'PASS ':'FAIL ')+label);
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const errors=[];window.addEventListener('error',e=>errors.push(e.message));
 const menu=()=>{pauseGame();document.querySelector('#pause .toTitle').click()};
 const board=()=>{useGoal('dispatch');endCut();useGoal('board12');endCut()};
 try{
  check(!document.getElementById('busEscape')&&!document.getElementById('switchStory'),'one story on the title screen');
  $('go').click();while(cut)endCut();menu();
  const before=stored('run',null);
  check(before.ch==='chapel'&&!$('continue').hidden,'Play starts the chapel story');
  store('run',{v:2,ch:'chapel'});check(!savedRun(),'ignore incomplete saves');
  store('run',{...before,ch:'mill'});check(!savedRun(),'ignore retired story saves');
  store('run',before);
  store('chapter',2);showChapters();
  for(const developer of [true,false]){
   devMode=developer;showDev();$('chapters').click();
   const buttons=$('chapterList').querySelectorAll('button');
   check(buttons.length===6&&buttons[2].textContent.includes(tr('SIN CAMINO A CASA')),'six chapters, one bus, developer mode '+developer);
   check(!buttons[2].disabled&&buttons[3].disabled===!developer,'chapter unlocks follow this story');
   if(developer){chapterMenu.close();continue}
   buttons[2].click();
   check(chapterMenu.open&&savedRun().ch==='chapel','first press preserves the current run');
   buttons[2].click()
  }
  check(S.running&&Z.id==='diner'&&current()?.id==='dispatch'&&savedRun()?.ch==='twelve','Chapter III opens at Last Light');
  check(!inter.some(o=>o.kind==='tape')&&itemFor('dispatch')?.on,'dispatch is available');
  check(story.nico.visible&&coachDir.people.nico.alive,'Nico is in the diner');
  menu();check(!busStage&&!coach.root.visible&&$('continueAt').textContent===storyTitle(STORY.busDiner),'title offers Chapter III');
  $('continue').click();check(coachDir.state==='diner'&&current()?.id==='dispatch','continue at the diner');
  campaignT=123;filmed.add('farm:0');board();
  check(Z.farm&&itemFor('coachRadio')?.on&&!C.g.visible,'board before the reveal');
  check(savedRun().cp.g==='field'&&savedRun().cp.t>=123&&filmed.has('farm:0'),'boarding preserves elapsed time and evidence');
  menu();filmed.clear();campaignT=0;$('continue').click();
  check(S.running&&coachDir.state==='settle'&&campaignT>=123&&filmed.has('farm:0'),'continue aboard the coach with the same progress');
  die();
  for(let i=0;i<240&&$('over').classList.contains('hide');i++)frame();
  check(!$('over').classList.contains('hide')&&$('overCp').textContent.includes('III'),'death shows Chapter III');
  $('retry').click();check(!P.dead&&coachDir.state==='settle','retry aboard the coach');
  pauseGame();
  const restart=document.querySelector('#pause .restart');
  restart.click();restart.click();
  check(S.running&&coachDir.state==='diner'&&savedRun().cp.g==='dispatch','chapter restart returns to Last Light');
  board();completeChapter();while(cut)endCut();
  check(!P.won&&!busStage&&chap().id==='house'&&savedRun().ch==='house','the house follows the bus, no ending screen');
  const report=rollCall().join(' ');menu();roll=null;$('continue').click();
  check(roll&&rollCall().join(' ')===report&&report.includes('Inés'),'Reyes keeps the roll call after Continue');
  const house=savedRun();
  for(const damaged of [{},{...house.roll,taken:[null]}]){
   store('run',{...house,roll:damaged});check(savedRun()?.roll===null,'ignore damaged roll call and keep checkpoint');
  }
  newRun();check(!roll,'new games forget the previous roll call');
  startChapter(chapterIndex('drain'));while(cut)endCut();setNV(false);frame();
  check(Z.id==='crypt'&&amb.intensity===Z.ambient.intensity,'coach lights cannot overwrite the dark crypt');
  check(!errors.length,'no menu errors '+errors.join(', '));
 }catch(e){lines.push('PROBE ERROR '+e.stack)}
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}

{
 const lines=[],check=(ok,text)=>lines.push((ok?'PASS ':'FAIL ')+text);
 try{
  check(!$('switchStory')&&!night&&!opening,'Only one playable story');
  check(CAMPAIGN.map(c=>c.id).join(',')==='chapel,drain,house,harvest,wings,diner,station,bell,mill','Full route');
  check(savePrefix==='the-scarecrow.harvest.','Full campaign has separate saves');
  check(!/espantapájaros|Solo paja|Cosidos a mano/.test(JSON.stringify(CAMPAIGN[1].goals.map(g=>g.say))),'No scarecrow dialogue in the crypt');
  check(!!zones.mill&&!!zones.diner,'Both new sets load');
  const skip=()=>{while(cut)endCut()};
  const scenes=['lostTape','ledger','lastLight','coffee','call','millArrival','lastTape','blackout','openLeft','openRight','home'];
  document.querySelector('[data-lang=en]').click();
  const captions=scenes.flatMap(n=>STORY.scenes[n].map(s=>s.caption||s.line)).filter(Boolean);
  check(captions.every(l=>tr(l)!==l),'All new cinematic text translates');
  check(STORY.scenes.coffee[0].line===STORY.scenes.call[1].line&&STORY.scenes.call[1].line===STORY.scenes.blackout[2].line,'Same Nico take at booth, phone and first door');
  $('volume').value=0;newRun();startChapter(0,'start');
  check(cut?.lens&&!$('roadLens').hidden,'The full route retains the playable recording');skip();
  startChapter(chapterIndex('house'));completeChapter();
  check(cut?.name==='lastCall','The false Nico outside the house');skip();
  check(chap().id==='harvest'&&!P.won,'The house flows into one truck repair');
  for(const lang of ['en','es']){
   document.querySelector('[data-lang='+lang+']').click();
   startChapter(chapterIndex('diner'));skip();useGoal('booth');
   check(cut?.name==='coffee'&&story.nico.visible,'Nico at table '+lang);
   tickCut(1.71);check(cut.cupHit,'First clink '+lang);skip();
   cpTake();cpRestore(savedRun().cp);useGoal('phone');nextShot();tickCut(1.71);
   check(cut.cupHit&&$('sub').textContent===tr(cut.shot.caption),'Telephone echoes the cup after resume '+lang);
   nextShot();check(story.nico.visible&&cut.shot.line==='NICO: No contestes.','Nico still in the room '+lang);
   skip();useGoal('depart');skip();check(chap().id==='station','Reach Reyes '+lang);
   startChapter(chapterIndex('mill'));skip();useGoal('reel');skip();
   check(current().id==='relay'&&C.g.visible&&millMotor,'Hunter and machinery start after the tape '+lang);
   useGoal('relay');useGoal('relay');
   check(cut.name==='blackout'&&!millMotor&&!C.g.visible,'Relay silences the mill '+lang);
   nextShot();nextShot();tickCut(1.71);check(cut.cupHit,'Cup behind first door '+lang);skip();
   const hear=(x,n)=>{P.pos.set(x,0,-12);for(let i=0;i<n;i++)listenAtBay(1/30)};
   hear(-4,25);hear(0,1);hear(4,2);
   check(replySide==='right'&&$('sub').textContent===tr(STORY.scenes.blackout[3].caption),'Crossing bays replaces the earlier voice '+lang);
   const side=lang==='en'?'right':'left';
   useGoal(side);useGoal(side);Z.update(1.3,1.3);
   check(Z.group.getObjectByName('gate-'+side).position.y>2.8,'Shutter lifts '+side);
   nextShot();tickCut(1.5);check(story.nico.visible,'Nico revealed '+side);
   skip();check(P.won&&!savedRun()&&$('winStory').textContent===tr(lang==='en'?STORY.night.together:STORY.night.passenger),'Ending '+side);
   $('win').classList.add('hide')
  }
 }catch(e){lines.push('FAIL '+e.stack)}
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}

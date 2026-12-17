{
 const lines=[],check=(ok,text)=>lines.push((ok?'PASS ':'FAIL ')+text);
 try{
  check(!$('switchStory')&&!opening&&!night,'The preview link opens the full campaign');
  check(CAMPAIGN.filter(c=>!c.archive).map(c=>c.id).join(',')==='chapel,drain,twelve,house,station,bell','The Last Night chapter order');
  check(savePrefix==='the-scarecrow.harvest.','The preview link uses the campaign checkpoint');
  check(typeof farm.sunset==='function','Warm light available');
  check(!!zones.crypt.stitch,'The thread on the jacket has a filming position');
  if(savePrefix==='the-scarecrow.harvest.'){
   $('volume').value=0;newRun();startChapter(0,'start');
   check(cut?.name==='prologue','Play starts on Route 9');
   check($('roadLens')&&!$('roadLens').hidden,'The lens works from the first shot');
   if($('roadLens')){
    const start=camera.fov;
    if(TOUCH)$('roadLens').click();else window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyZ'}));
    tickCut(.25);
    check(camera.fov<start-5,'Zoom from the passenger seat');
    panRoad(5000,0);tickCut(.8);
    check(!P.got.roadWing&&!cut.lens.lock,'Turning away loses the shot');
    cut.lens.yaw=0;tickCut(.7);tickCut(.55);
    check(P.got.roadWing&&P.bat===.8,'Holding the figure in frame earns one charge');
    while(cut.i<4)nextShot();
    check(!C.g.visible&&!cut.lens.zoom,'The silhouette clears the road and the replay begins wide');
    check(story.emptyCab?.visible&&cut.shot.cue==='freeze','Nico can inspect the empty seat');
    $('roadLens').click();tickCut(.75);tickCut(1.9);
    check(story.wheel.rotation.z>1&&P.got.roadCab&&P.bat===1,'The wheel turns during pause and earns the second charge');
    endCut();
    check(cut?.name==='chapelSighting'&&!$('roadLens').hidden&&!cut.lens.zoom,'Nico can frame the chapel with a fresh lens');
   }
   while(cut)endCut();
   check(!story.emptyCab?.visible&&$('roadLens')?.hidden,'Skip clears the viewfinder and the replay');
   check(savedRun()?.ch==='chapel'&&S.running,'After skip the player starts in the ditch');
   check(savedRun().cp.got.includes('roadCab')&&savedRun().cp.got.includes('roadWing')&&filmed.size===0,'Chapter one keeps both notes separate from tapes');
   completeChapter();while(cut)endCut();
   check(Z.id==='crypt'&&savedRun()?.ch==='drain','The fall takes you into the crypt');
   P.bat=0;cameraMode(false,false);drainCamera(5);
   check(P.bat===.12,'A flat camera can always be recharged');
   for(const g of chap().goals){if(g.id==='jacket')break;P.done[g.id]=1}
   advance();
   camera.position.set(24,1.62,-22.35);P.pos.set(24,0,-22.35);camera.lookAt(Z.stitch);
   cameraMode(true,true);setNV(true);P.bat=.5;
   for(let i=0;i<41;i++)updateTape(1/30);
   check(micLevel>.7,'The answer under the floor also registers on the mic');
   for(let i=0;i<14;i++)updateTape(1/30);
   check(P.bat>.7&&filmed.size===1,'The stitches reveal the voice and recharge the camera');
   showLog();check($('log').textContent.includes(tr(STORY.finds.busTape[1])),'The recording remains readable without sound');
   cpTake();cpRestore(savedRun().cp);
   check(filmed.size===1&&current()?.id==='jacket','Resume retains the jacket clue');
   completeChapter();
   check(Z.id==='diner'&&savedRun()?.ch==='twelve','The shaft leads to Last Light');
   useGoal('dispatch');endCut();useGoal('board12');endCut();
   check(Z.farm&&coachDir.state==='settle','The passengers board Bus 12');
   completeChapter();while(cut)endCut();
   check(chap().id==='house'&&S.running&&Z.farm&&current()?.id==='phone','The survivors reach the kitchen phone');
   completeChapter();
   check(cut?.name==='cruiser','Reyes takes the group to the station');
   while(cut)endCut();
   check(!P.won&&savedRun()?.ch==='station'&&$('win').classList.contains('hide'),'Resume at the station after the farmhouse');
   toTitle();$('go').click();$('go').click();
   check(!P.won&&cut?.name==='prologue','New game returns to the road');
   while(cut)endCut();
   check(!P.got.roadWing&&!P.got.roadCab&&P.bat===.6&&$('roadShot').hidden,'Skipping both opportunities starts cleanly');
  }
 }catch(e){lines.push('FAIL '+e.stack)}
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}

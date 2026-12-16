{
const lines=[],check=(ok,name)=>lines.push((ok?'PASS ':'FAIL ')+name);
try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};
 const dt=1/30;
 function steps(n){for(let i=0;i<n&&!P.dead;i++){S.t+=dt;cUpdate(dt)}}
 const b=boards.este;
 function setup(){
  startChapter(chapterIndex('harvest'),'start');while(cut)endCut();
  P.pos.set(-28.7,0,30);P.crouch=false;cameraMode(true,false);
  Object.assign(C,{fly:false,state:'roam',aware:0,grace:0,y:0,firstPass:false,awayT:0});
  C.g.visible=true;C.pos.copy(b.out)
 }
 S.started=true;setup();
 check(!startWindowRaid('puerta')&&startWindowRaid('este'),'only a window opens the attack');
 steps(28);
 check(!b.shattered&&C.raid&&!cpSafe(),'warning before glass and no mid-entry save');
 steps(12);
 check(b.shattered&&b.hole.visible&&splinters.visible,'glass shatters on the actual pane');
 steps(70);
 check(!splinters.visible&&C.g.position.x<b.position.x+.3&&C.g.position.y>.3&&!P.dead,'hunter climbs through the sill without contact');
 steps(23);
 check(!C.raid&&C.state==='search'&&inHouse(C.pos)&&!P.dead&&C.grace>0,'lands inside with time to run');
 steps(28);
 check(C.state==='search'&&!P.dead,'no immediate kill');
 steps(40);
 check(C.state==='hunt'||P.dead,'a player standing in plain view is pursued');
 setup();
 check(!b.shattered&&!b.hole.visible,'restarting restores panes');
 startWindowRaid('este');steps(48);
 P.hidden=wards[0];P.pos.copy(P.hidden.pos);steps(90);
 check(C.state==='search'&&!sees()&&!P.dead&&C.last.distanceTo(b.in)<1.5,'hiding before entry gives no live target');
 C.state='roam';
 check(!startWindowRaid('este'),'cannot shatter the same glass twice');
 setup();startWindowRaid('este');steps(48);
 startChapter(chapterIndex('drain'));while(cut)endCut();
 check(!C.raid&&!splinters.visible,'zone reset clears raid and glass');
 setup();startWindowRaid('este');steps(15);
 C.state='search';C.search=10;steps(30);
 check(!C.raid&&!b.shattered,'a changed hunter state interrupts the rattle');
 startChapter(chapterIndex('house'));while(cut)endCut();
 boardUp('este');breakBoard('este');
 check(b.shattered&&b.hole.visible&&splinters.visible&&!b.hp,'siege damage also shatters glass');
}catch(e){lines.push('THROW '+e.stack)}
S.running=false;const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}

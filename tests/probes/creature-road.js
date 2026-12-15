// Start with a skipped intro, then leave the bell scene at each shot boundary.
{
 const lines=[],check=(ok,label)=>lines.push((ok?'PASS ':'FAIL ')+label);
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const tick=n=>{while(n--)frame()};
 S.started=true;
 startChapter(chapterIndex('chapel'));
 while(cut)$('skip').click();
 keys.KeyW=true;
 let seen=0;
 for(let i=0;i<450;i++){
  frame();
  if(C.g.visible&&inView(C.pos)&&C.pos.distanceTo(P.pos)<24)seen++;
 }
 keys.KeyW=false;
 check(seen>=30&&!P.dead,'A player walking to the chapel sees the figure for at least a second');
 check(!C.g.visible&&C.state==='wait','The figure retreats without starting a hunt');
 for(let shot=0;shot<3;shot++){
  startChapter(chapterIndex('harvest'));
  while(cut)$('skip').click();
  play('finale',afterFinale);
  for(let i=0;i<shot;i++)nextShot();
  $('skip').click();tick(1);
  check(S.running&&C.g.visible&&C.state==='search'&&C.fly,'Visible search after skipping bell shot '+shot);
 }
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}

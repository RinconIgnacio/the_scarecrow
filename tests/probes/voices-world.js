// Follow the second figure on CAM 09. Stay out of a real chase.
{
 const lines=[],check=(ok,name)=>lines.push((ok?'PASS ':'FAIL ')+name);
 echoes.reset();C.state='wait';P.pos.set(-27,0,33.6);P.yaw=Math.PI;P.crouch=true;
 const step=t=>echoes.step(t,.03,0,false,false,'house');
 step(1);
 check(!echoes.monitor,'An unread monitor cannot answer');
 echoes.read('TV');C.state='hunt';step(2);
 check(!echoes.monitor,'The voice waits out real danger');
 C.state='wait';step(3);
 check(!!echoes.monitor&&$('sub').textContent===tr(STORY.aftervoices.monitor),'The second Lucía talks back to a crouching player');
 clearHud();step(3.1);
 check(!subT,'The monitor does not repeat');
 echoes.reset();check(!echoes.monitor,'Rewind releases the monitor');
 check(Object.keys(OVER_LINES).every(k=>tr(OVER_LINES[k])),'Every capture location has an outro');
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}

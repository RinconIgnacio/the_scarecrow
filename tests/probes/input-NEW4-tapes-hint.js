// NEW-4 (input cluster): the pause screen's Tapes page tells the player, in every chapter, that the five
// tapes are "on the farm" and that the first is "near the well". Measured: no tape is near the well, and the
// line is shown under the crypt and in the town, where there is no farm to search.
// Run: tests/probe.sh input-NEW4-tapes-hint
// For each chapter: start it, pause with Esc, open the Tapes page with its real tab, read the hint, and
// measure how far each tape that can be picked up in that chapter lies from the well.
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>log((ok?'PASS ':'FAIL ')+name+' :: '+val);
const _raf=window.requestAnimationFrame,_render=renderer.render,_delta=clock.getDelta;
try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const tick=(n=1)=>{while(n--)frame()};
 const key=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}));
 const vis=el=>{const r=el.getBoundingClientRect(),c=getComputedStyle(el);return !el.hidden&&c.display!=='none'&&c.visibility!=='hidden'&&r.width>0&&r.height>0};
 // the well: orchard.js builds its yard group at the centre of the well; find that group in the live scene
 let well=null;scene.traverse(o=>{if(!well&&o.isGroup&&o.position.x===-20&&o.position.z===33)well=o.position});
 log(`well found in the scene at ${well?`(${well.x}, ${well.z})`:'NOT FOUND, using (-20, 33) from orchard.js:3'}`);
 well=well||{x:-20,z:33};
 const rows=[];
 for(let i=0;i<CAMPAIGN.length;i++){const c=CAMPAIGN[i];
  P.tapes=[];startChapter(i,'start');for(let n=0;cut&&n<20;n++)key('Space');Object.assign(C,{state:'wait',timer:1e9,fly:false});tick(2);
  const zone=Z.farm?'farm':Z.interior?'crypt':'town';
  key('Escape');$('logTab').click();
  const shown=vis($('emptyTapes')),text=$('emptyTapes').textContent.trim();
  const tapes=inter.filter(o=>o.kind==='tape').map(o=>({id:o.id,x:o.pos.x,z:o.pos.z,d:Math.hypot(o.pos.x-well.x,o.pos.z-well.z)})).sort((a,b)=>a.d-b.d);
  rows.push({ch:c.chapter,id:c.id,zone,shown,tapes});
  log(`ch${c.chapter} ${c.id} (${zone}): hint shown=${shown} "${shown?text:''}"; tapes that can be picked up here: ${tapes.map(t=>`#${t.id} at (${t.x},${t.z})${zone==='farm'?' '+t.d.toFixed(0)+' m from the well':''}`).join(', ')||'none'}`);
  key('Escape')}
 const first=rows.find(r=>r.shown&&r.zone==='farm'),nearest=first?.tapes[0];
 T(nearest&&nearest.d<=15,'the first chapter that shows the hint has a tape within 15 m of the well',nearest?`ch${first.ch}: nearest tape #${nearest.id} is ${nearest.d.toFixed(0)} m from the well`:'no tape');
 const best=Math.min(...rows.filter(r=>r.zone==='farm').flatMap(r=>r.tapes.map(t=>t.d)));
 T(best<=15,'some farm tape, in any chapter, is within 15 m of the well',`closest is ${best.toFixed(0)} m`);
 const off=rows.filter(r=>r.zone!=='farm'&&r.shown);
 T(off.length===0,'the "on the farm, near the well" line is not shown away from the farm',off.map(r=>`ch${r.ch} ${r.zone} (${r.tapes.length} tapes here)`).join(', ')||'never');
 const none=rows.filter(r=>r.shown&&!r.tapes.length);
 T(none.length===0,'the hint is not shown in a chapter that has no tape to find',none.map(r=>'ch'+r.ch).join(', ')||'never');
 // sanity: the hint goes away once a tape is in the log
 P.tapes=[0];key('Escape');$('logTab').click();T(!vis($('emptyTapes')),'probe-sanity the hint hides once a tape is found',`shown=${vis($('emptyTapes'))}`);key('Escape');
}catch(e){log('THROW '+e.stack)}
finally{renderer.render=_render;clock.getDelta=_delta;window.requestAnimationFrame=_raf;S.running=false}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}

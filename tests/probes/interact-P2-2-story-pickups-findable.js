// Play test 2, item 2: after the chapter 1 ruts goal, "Revisa lo que dejó caer" started and the watch could not be
// found: no prompt in 4 minutes. It lay in standing corn at the end of the ruts, out of sight under the leaves.
// Every story pickup (each obj or key item a goal asks for) must be findable the way the game marks them: shown,
// not buried in standing corn, and offering its prompt from a normal standing look (level camera) within 2 m.
// For each pickup at its goal (earlier goals marked done), the player walks in from where the goal starts (the
// previous goal's place, or the spawn) on the open side nearest that way, a stop every 0.25 m from 6 m in, the camera
// level and turned to it, one real frame each; the probe reads o.mesh.visible, cornAt and the game's focus.
// The caption a goal starts with must also leave the page once it has been read ("Aquí se detuvo…" stayed).
// Run: tests/probe.sh interact-P2-2-story-pickups-findable
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' :: '+val);
window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
const tick=(n=1)=>{while(n--)frame()};
const skipScenes=()=>{for(let n=0;cut&&n<40;n++)window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))};
const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
const f=n=>n.toFixed(2);
// Where goal k starts: the place the previous goal is done at, or the chapter's spawn.
function startOf(gs,k){
 for(let j=k-1;j>=0;j--){const g=gs[j];
  if(g.kind==='reach'){const p=g.at?{x:g.at[0],z:g.at[1]}:Z.points?.[g.point];if(p)return p}
  const o=itemFor(g.item||g.id)||(g.ids&&itemFor(g.ids.at(-1)));if(o)return {x:o.pos.x,z:o.pos.z}}
 const s=spawnPoint(chap());return {x:s.x,z:s.z}}
try{
 $('start').classList.add('hide');$('hud').hidden=false;S.started=S.running=true;
 document.querySelector('[data-lang=es]').click();
 let n=0;
 for(let i=0;i<CAMPAIGN.length;i++){const gs=CAMPAIGN[i].goals;
  for(let k=0;k<gs.length;k++){const g=gs[k];
   const ids=g.kind==='obj'?[g.id]:g.kind==='collect'?g.ids:[];
   for(const id of ids){
    P.tapes=[];startChapter(i);skipScenes();calm();for(const x of gs.slice(0,k)){P.done[x.id]=1;for(const j of x.ids||[x.id])P.got[j]=1}advance();skipScenes();calm();tick(1);
    const o=itemFor(id);if(!o||!['obj','padkey'].includes(o.kind))continue;   // spots and marks are not pickups
    if(id==='correa'){P.unlocked=true;padlock.visible=false}                    // the belt waits for its padlock key
    n++;const s=startOf(gs,k),a0=Math.atan2(s.x-o.pos.x,s.z-o.pos.z);
    // The approach: the open side nearest the way the player comes from (16 sides, nearest first) where every stop
    // from 2 m in to 1.25 m can be stood on with the pickup in sight, as a player walks round a shelf or a grave.
    const stop=(a,h)=>{P.pos.set(o.pos.x+Math.sin(a)*h,0,o.pos.z+Math.cos(a)*h);const w=P.pos.clone();collide(P.pos,.35);return w.distanceTo(P.pos)<=.05&&!blocked(P.pos.x,P.pos.z,o.pos.x,o.pos.z)};
    const sides=[...Array(16).keys()].map(j=>a0+(j%2?1:-1)*Math.ceil(j/2)*Math.PI/8),a=sides.find(a=>[2,1.75,1.5,1.25].every(h=>stop(a,h)));
    let first=null,miss=[],corn=[],hidden=0,stood=0,other=new Set();
    if(a!==undefined)for(let h=6;h>=.75;h-=.25){
     if(!stop(a,h))continue;stood++;P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=0;calm();frame();
     if(!o.mesh.visible)hidden++;if(Z.farm&&cornAt(P.pos.x,P.pos.z)&&h<=2)corn.push(f(h));
     // Another pickup lying beside it may take the prompt first (the player takes that, then this one).
     const near=focus&&focus!==o&&['obj','tape','bat','bottle','padkey'].includes(focus.kind)&&focus.pos.distanceTo(o.pos)<1.5;if(near)other.add(focus.kind+':'+focus.id);
     const got=(focus===o||near)&&$('prompt').textContent;if(got&&first===null)first=h;if(!got&&h<=2)miss.push(f(h))}
    const name=`ch${CAMPAIGN[i].chapter} ${g.id}:${id}`;
    if(!stood){T(false,name+' can be walked up to',`no side with free stops from 2 m in, coming from (${f(s.x)},${f(s.z)})`);continue}
    T(!hidden&&!corn.length,name+' is shown and not in standing corn',`hidden at ${hidden} stops; standing corn at ${corn.join(', ')||'none'} m`);
    T(first!==null&&first>=2&&!miss.length,name+' offers its prompt from a level standing look within 2 m',(first===null?'never offered on the walk':`first at ${f(first)} m${miss.length?', missing at '+miss.join(', ')+' m':''}`)+(other.size?` (beside it: ${[...other].join(', ')})`:''));
   }
  }
 }
 log(`INFO ${n} story pickups walked up to`);
 // The reloj goal's caption leaves the page after it has been read.
 P.tapes=[];startChapter(0);skipScenes();calm();for(const x of chap().goals){if(x.id==='reloj')break;P.done[x.id]=1}advance();skipScenes();calm();sayQ=[];sayNow=null;
 const line='Aquí se detuvo. Algo cayó de la caja: un costal reventado.';speak(line);let t=0,on=0;
 for(;t<30*20;t++){tick(1);calm();if($('sub').classList.contains('on'))on=t;else if($('sub').textContent!==line||t-on>60)break}
 const left=$('sub').textContent;
 T(!left.includes('Aquí se detuvo'),'"Aquí se detuvo…" leaves the caption line once read',`on screen ${(on/30).toFixed(1)} s, then the line holds "${left}"`);
}catch(e){lines.push('ERROR '+e.stack)}
document.body.replaceChildren(Object.assign(document.createElement('pre'),{textContent:lines.join('\n')}));
}

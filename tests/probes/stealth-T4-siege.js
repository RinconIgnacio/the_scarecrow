// T4 siege (chapter 3): the barred house as a mechanic. Rows 1-13 of T4-siege.md section 5 are checked on every frame of
// every siege played here; row 14 is the table: 10 seeded sieges per scripted behaviour (as the judge prototype, Part B),
// plus the scripted-player scenario (all six boards with real E holds, then the human smart player). Holds in the siege
// are real: the bot stands at the spot, faces it and holds E (the #tbE button on touch), so P.busy is the game's own.
// Players move in straight lines inside the open room (not real input), as in the prototype.
// Run: tests/probe.sh stealth-T4-siege   (RUN.tsv: desktop and touch, row 15)
(async()=>{
const lines=[];const log=t=>lines.push(t);
const check=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' '+val);
const info=(name,val)=>lines.push('INFO '+name+' '+val);
try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const DT=1/30,tick=(n=1)=>{while(n--)frame()};
 const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code}));
 const press=code=>key('keydown',code),release=code=>key('keyup',code);
 const touch=(el,type)=>{const t=new Touch({identifier:9,target:el,clientX:10,clientY:10});el.dispatchEvent(new TouchEvent(type,{changedTouches:[t],bubbles:true,cancelable:true}))};
 const E={down(){TOUCH?touch($('tbE'),'touchstart'):press('KeyE')},up(){TOUCH?touch($('tbE'),'touchend'):release('KeyE')}};
 const skipScenes=()=>{for(let n=0;cut&&n<20;n++)press('Space')};
 const need=(ok,what)=>{if(!ok)throw Error('probe setup is wrong: '+what)};
 const f1=v=>v==null?'-':(+v).toFixed(1),f2=v=>v==null?'-':(+v).toFixed(2);
 const median=a=>{const s=a.filter(v=>v!=null).sort((x,y)=>x-y);return s.length?s[s.length>>1]:null};
 let rs=1;const seedRandom=s=>{rs=s>>>0};
 Math.random=()=>{rs=rs+0x6D2B79F5|0;let t=Math.imul(rs^rs>>>15,1|rs);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const heard=[];sound={play:(name,level)=>heard.push({t:S.t,name:String(name),level}),hunt(){},whistle(){},game(){},leave(){},music:()=>Promise.resolve(false)};
 const halves=[];const omsg=msg;msg=(t,s)=>{if(t===HALF)halves.push(S.t);return omsg(t,s)};
 const subs=[];const osub=subtitle;subtitle=(t,s)=>{subs.push({t:S.t,text:typeof t==='function'?t():t});return osub(t,s)};
 $('start').classList.add('hide');$('hud').hidden=false;S.started=S.running=true;
 const IDS=Object.keys(boards);
 const inHouse=p=>bAt(p)?.name==='casa';
 const casaWard=wards.find(w=>inHouse(w.pos));need(casaWard,'the casa wardrobe');
 const shownPlanks=b=>b.visible?b.children.filter(m=>m.visible).length:0;
 const aimAt=o=>{const d=Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-P.eye,d)};
 function chapterStart(id){startChapter(chapterIndex(id));skipScenes();need(!cut&&S.running&&chap().id===id,'chapter '+id);C.timer=1e9}
 function toGoal(id){chapterStart('house');for(const g of chap().goals){if(g.id===id)break;P.done[g.id]=1;for(const i of g.ids||[g.id])P.got[i]=1}
  P.pos.set(-35.5,0,30.5);advance();need(current()?.id===id,id+' goal')}
 function hideIn(o){for(const [dx,dz] of [[0,0],[.1,.1],[-.1,.1],[.2,-.1]]){P.pos.set(o.front.x+dx,0,o.front.z+dz);aimAt(o);tick(2);if(focus===o){press('KeyE');release('KeyE');return P.hidden===o}}return false}

 // ---- every siegeHit, with what it did ----
 const hits=[],sideHits=[];let rec=null;
 const oHit=siegeHit;siegeHit=function(){const id=C.attack,b=boards[id],h={t:S.t,goalT,id,knock:C.knocks>0,hp0:b.hp,held:P.busy?.id===id,visits:C.visits},hp=IDS.map(i=>boards[i].hp);
  oHit();IDS.forEach((i,k)=>{if(i!==id&&boards[i].hp<hp[k])sideHits.push({t:S.t,id:i,hp0:hp[k],hp1:boards[i].hp,held:false,side:true})});h.hp1=b.hp;h.gap=C.st;h.attack1=C.attack;h.mode1=C.mode;h.braced=C.braced;hits.push(h);if(rec)rec.hits.push(h)};

 // ---- row 1 (before the siege): every board spot off at phone, radio, fuse, call; on === !got during board ----
 {const bad=[];for(const id of ['phone','radio','fuse','call']){toGoal(id);tick(2);for(const b of IDS)if(itemFor(b).on)bad.push(id+':'+b)}
  toGoal('board');tick(2);P.got.oeste1=1;tick(1);const wrong=IDS.filter(b=>itemFor(b).on!==!P.got[b]);
  check(!bad.length&&!wrong.length,'spots-wait-for-their-goal(off before board, on === !got during board)',(bad.length?'on early: '+bad.join(','):'off before board')+'; board goal '+(wrong.length?'wrong: '+wrong.join(','):'on === !got for all six'))}

 // ---- row 2: the barred door ----
 {toGoal('board');Object.assign(C,{state:'wait',timer:1e9});C.g.visible=false;
  P.pos.set(-32,0,37);P.yaw=0;tick(1);$('msg').style.opacity=0;useGoal('puerta');tick(1);const m=$('msg').textContent,outsideRefused=!P.got.puerta&&!casaDoor.locked;
  P.pos.set(-32,0,30);P.busy={o:itemFor('puerta'),id:'puerta',left:0,hold:3};useGoal('puerta');tick(1);
  P.pos.set(-32,0,34.4);P.yaw=Math.PI;P.pitch=0;tick(2);const f=doors.focus();
  P.pos.set(-38,0,25);P.hidden=null;
  Object.assign(C,{state:'search',search:10,check:null,wait:0,fly:false,y:0,aware:0,grace:0,hold:0});C.g.visible=true;C.pos.set(-32,0,37.2);C.tgt.set(-32,0,33);C.last.set(-32,0,33);
  let opened=0;for(let n=0;n<90;n++){tick();if(casaDoor.open)opened++}
  check(casaDoor.locked&&f===null&&!opened&&outsideRefused&&m==='Párate adentro, frente a la puerta.','door-is-barred',
   'locked '+casaDoor.locked+'; doors.focus() from (-32,34.4) facing it: '+(f?'"'+f.label+'"':'null')+'; creature walked at it 3 s: open on '+opened+' frames; E from outside: '+(outsideRefused?'refused':'BOARDED')+' "'+m+'"')}

 // ---- one siege: board goal 20 s with the creature stalking, the six boards up, then `behave` every frame ----
 const fails={};const bad=(row,what)=>{(fails[row]=fails[row]||[]).push(what)};
 let firstFrame=[];const knockSets=[],firstHits=[],visitsFull=[],calls=[],breaks=[],exits=[],clockBad=[],objSeen=new Set(),leaves=[];
 const CAP=200;
 function siege(seed,behave,{realBoards=false}={}){
  seedRandom(seed);toGoal('board');tick(30*20);
  if(realBoards){for(const id of IDS){if(P.got[id]||P.dead)continue;holdAt(id)}
   if(current()?.id!=='siege')return {setupFailed:(P.dead?'killed':'not boarded')+' in the board goal at '+current()?.id,dead:null,survived:false,k:[],breaks:0,entries:0,reboards:0,repairs:0,visits:0}}
  else{P.pos.set(-32,0,30);for(const id of IDS){P.busy={o:itemFor(id),id,left:0,hold:3};useGoal(id)}}
  need(current()?.id==='siege','siege goal (got '+current()?.id+')');
  P.pos.set(-32,0,30);
  const r=rec={letGos:0,halves:halves.length,hits:[],t0:S.t,dead:null,survived:false,breaks:0,entries:0,reboards:0,repairs:0,visits:0,firstBreak:null,firstHit:null,clatterBefore:null};
  // row 3, first frame (onGoal ran in the frame that finished the board goal)
  firstFrame.push({state:C.state,atOut:C.pos.distanceTo(boards.puerta.out)<1e-6,seen:sees(true)});
  let lastMode=C.mode,lastState=C.state,lastEntry=C.entry,lastG=goalT,visit=null,breakAt=null,entryWas=null,heldBefore=false;
  const hk=hits.length,sk=sideHits.length,sb=subs.length;
  for(let f=0;f<CAP*30;f++){
   if(behave(r)==='stop')break;
   const k0=subs.length,pre={out:!inHouse(P.pos),broken:IDS.some(id=>!boards[id].hp),entry:!!C.entry,siege:!!current()?.siege};
   tick();const t=(f+1)*DT;
   if(P.dead){r.deathNote=C.state+' attack '+C.attack+' mode '+C.mode+' P('+f1(P.pos.x)+','+f1(P.pos.z)+') C('+f1(C.pos.x)+','+f1(C.pos.z)+') door '+(casaDoor.open?'open':'shut');r.dead=t;r.clatterBefore=heard.filter(h=>h.name==='clatter'&&h.t>=r.t0).length;break}
   const g=current();
   if(cut||chap().id!=='house'||!g){r.survived=true;r.end=t;skipScenes();r.next=chap().id;break}
   // row 1, siege part; row 9, inside
   for(const id of IDS){const o=itemFor(id),b=boards[id];if(g.siege&&o.on!==(b.hp<b.max&&!C.entry))bad(1,'siege '+id+' on '+o.on+' hp '+b.hp+' entry '+C.entry);
    if(shownPlanks(b)!==Math.ceil(b.hp*3/b.max))bad(4,id+' shows '+shownPlanks(b)+' planks at hp '+b.hp)}
   if(C.entry&&IDS.some(id=>itemFor(id).on))bad(9,'a board spot is on while it is inside');
   if(C.entry&&C.state==='search'&&!inHouse(C.tgt)&&!C.check)bad(9,'search target outside the casa ('+f1(C.tgt.x)+','+f1(C.tgt.z)+')');
   if(casaDoor.locked&&casaDoor.open)bad(2,'door open while locked');
   // row 10, the clock: never back, never forward while the house does not hold (before and after the frame)
   if(g.siege){const dG=goalT-lastG;if(dG<-1e-9)bad(10,'goalT went back '+f2(dG));
    const post={out:!inHouse(P.pos),broken:IDS.some(id=>!boards[id].hp),entry:!!C.entry};
    if(dG>1e-9&&(pre.out&&post.out||pre.broken&&post.broken||pre.entry&&post.entry))bad(10,'goalT grew while '+(post.out?'outside':post.broken?'an opening is broken':'it is inside'));
    const txt=$('obj').textContent,left=Math.ceil(Math.max(0,g.seconds-goalT)),mmss=(left/60|0)+':'+String(left%60).padStart(2,'0');
    if(!txt.includes(mmss)&&Math.abs(left-Math.ceil(g.seconds-lastG))<1)bad(10,'objective "'+txt.slice(0,60)+'" lacks '+mmss);
    if(post.out&&!post.entry&&txt.includes(tr('Vuelve adentro')))objSeen.add('Vuelve adentro');
    if(!post.out&&post.broken&&!post.entry&&txt.includes(tr('Tapa lo que rompió')))objSeen.add('Tapa lo que rompió');
    // row 11
    if(g.seconds-goalT<=SIEGE.end&&!C.entry&&!leaves.some(l=>l.seed===seed)){leaves.push({seed,state:C.state,vis:C.g.visible,queued:g.leave.every(L=>sayQ.some(q=>q.text===L)||sayNow?.text===L||subs.slice(sb).some(s=>s.text===L))})}}
   lastG=goalT;
   // visits, calls (row 7), full board survives a visit (row 5)
   if(C.state==='siege'&&lastState==='siege'&&lastMode==='walk'&&(C.mode==='hit'||C.mode==='climb')){
    if(C.mode==='hit')r.visits++;calls.push({want:boards[C.attack].call,t:S.t,k:k0});visit={id:C.attack,full:boards[C.attack].hp===boards[C.attack].max}}
   if(visit&&(C.mode!=='hit'||C.attack!==visit.id||C.state!=='siege')){if(visit.full)visitsFull.push({hp:boards[visit.id].hp});visit=null}
   // row 8: the break and the 4 s window
   if(C.state==='siege'&&C.mode==='climb'&&lastMode==='hit'&&lastState==='siege'){r.breaks++;if(r.firstBreak==null)r.firstBreak=t;breakAt={id:C.attack,t:S.t,k:k0,side:sideHits.some(h=>h.t===S.t-DT||h.t===S.t)&&sideHits[sideHits.length-1].hp1===0,shownAt:sayNow?.text.startsWith('NICO: ¡Arrancó')?0:null,said:!!sayNow?.text.startsWith('NICO: ¡Arrancó')||sayQ.some(q=>q.text.startsWith('NICO: ¡Arrancó')),ctx:(sayNow?'showing "'+sayNow.text.slice(0,24)+'" pri '+sayNow.pri:'nothing showing')+', queue '+sayQ.map(q=>q.pri).join('')}}
   if(breakAt&&breakAt.shownAt==null&&sayNow?.text.startsWith('NICO: ¡Arrancó'))breakAt.shownAt=S.t-breakAt.t;
   if(breakAt&&boards[breakAt.id].hp>0&&!C.entry){breaks.push({shown:breakAt.shownAt,ctx:breakAt.ctx,dead:P.dead,kind:'reboarded',entryNull:!C.entry,moved:C.attack!==breakAt.id,shout:breakAt.said||subs.slice(breakAt.k).some(s=>s.text.startsWith('NICO: ¡Arrancó'))});r.reboards++;breakAt=null}
   if(C.entry&&!lastEntry){r.entries++;if(breakAt&&C.entry===breakAt.id)breaks.push({shown:breakAt.shownAt,ctx:breakAt.ctx,kind:'entered',dt:S.t-breakAt.t-(breakAt.side?SIEGE.shift:0),side:breakAt.side,atIn:C.pos.distanceTo(boards[C.entry].in)<.05,shout:breakAt.said||subs.slice(breakAt.k).some(s=>s.text.startsWith('NICO: ¡Arrancó'))});breakAt=null;entryWas=C.entry}
   if(!C.entry&&lastEntry&&C.state!=='hunt')exits.push({atOut:C.pos.distanceTo(boards[lastEntry].out)<.05,state:C.state});
   if(r.firstHit==null){const h=hits.slice(hk).find(h=>!h.knock);if(h)r.firstHit=h.t-r.t0}
   lastMode=C.mode;lastState=C.state;lastEntry=C.entry;
  }
  rec=null;release('KeyE');if(TOUCH)touch($('tbE'),'touchend');
  r.k=hits.slice(hk);r.side=sideHits.slice(sk);r.goalT=goalT;r.halves=halves.length-r.halves;return r}

 // ---- a real hold on a board spot: walk to it, face it, hold E until it is done (or the spot goes off) ----
 // returns true when finished; `extra` is the reaction before pressing E.
 function holdAt(id){const o=itemFor(id);
  // a player moves until the prompt names the spot: the door spot sits in front of the doorway, whose prompt wins
  // while the crosshair is on the door (T5), so it is boarded facing into the room or looking down
  for(const r of [.9,1.2,.7])for(let k=0;k<8;k++){const a=k*Math.PI/4,x=o.pos.x+Math.sin(a)*r,z=o.pos.z+Math.cos(a)*r;
   const d0=Math.hypot(x-P.pos.x,z-P.pos.z);for(let n=0,d=d0;d>.05&&n<300&&!P.dead;n++){const st=Math.min(d,3.2*DT);P.pos.x+=(x-P.pos.x)/d*st;P.pos.z+=(z-P.pos.z)/d*st;collide(P.pos,.35);tick();d=Math.hypot(x-P.pos.x,z-P.pos.z)}
   if(P.dead)return false;if(!inHouse(P.pos))continue;
   aimAt(o);tick(2);if(focus!==o)continue;
   E.down();let n=0;while(n++<200&&(P.busy||n<3)){aimAt(o);tick()}E.up();if(P.got[id])return true}
  return false}
 // ---- scripted players (the prototype's, with real holds) ----
 const attacked=()=>C.state==='siege'&&!C.entry&&(C.mode==='hit'||C.mode==='climb')&&!C.knocks?C.attack:null;
 const needs=id=>{const b=boards[id];return b.hp<b.max&&!(b.hp===0&&C.entry)};
 const centre=()=>{P.pos.set(-32,0,30)};
 function repairer({speed=3.2,delay=0,extra=0,only=null,smart=false,hide=false,low=1,rest=0,letGo=false}={}){let tgt=null,wait=0,react=0,holding=false,idle=0;
  const stopHold=()=>{if(holding){E.up();holding=false}};
  return r=>{
   if(P.dead)return;
   if(holding){const o=itemFor(tgt);if(letGo&&r.braceT!=null&&C.attack!==tgt){stopHold();tgt=null;r.letGos++;return}if(!P.busy){stopHold();if(boards[tgt].hp===boards[tgt].max){r.repairs++;idle=rest}tgt=null;return}aimAt(o);return}
   if(P.hidden){if(C.state==='siege'&&!C.entry&&C.mode!=='climb'){press('KeyE');release('KeyE');tgt=null}else return}
   if(hide&&(C.entry||C.state==='siege'&&C.mode==='climb'&&attacked())){tgt=null;
    const w=casaWard.front,dx=w.x-P.pos.x,dz=w.z-P.pos.z,d=Math.hypot(dx,dz);if(d>.6){const st=Math.min(d,speed*DT);P.pos.x+=dx/d*st;P.pos.z+=dz/d*st;collide(P.pos,.35)}else hideIn(casaWard);return}
   if(C.entry||(idle-=DT)>0)return;
   const a=attacked(),cand=IDS.filter(needs).filter(id=>!only||only.includes(id)).filter(id=>smart||id!==a||!boards[id].hp&&low===1).filter(id=>boards[id].hp<=boards[id].max*low);   // careful still boards up a broken one (Nico: "¡Tápala!")
   const pick=smart&&a&&cand.includes(a)?a:cand.sort((x,y)=>boards[x].hp/boards[x].max-boards[y].hp/boards[y].max)[0];
   if(tgt&&!cand.includes(tgt))tgt=null;
   if(pick!==tgt&&!(tgt&&react>0&&!(smart&&pick===a))){if(!tgt)wait=delay;tgt=pick;react=0}
   if(!tgt)return;
   if((wait-=DT)>0)return;
   const goal=boards[tgt].in,dx=goal.x-P.pos.x,dz=goal.z-P.pos.z,d=Math.hypot(dx,dz);
   if(d>.9){const st=Math.min(d,speed*DT);P.pos.x+=dx/d*st;P.pos.z+=dz/d*st;collide(P.pos,.35);react=0;return}
   const o=itemFor(tgt);aimAt(o);react+=DT;
   if(react>=extra&&focus===o){E.down();if(P.busy){holding=true;r.braceT=attacked()===tgt?S.t:null;if(!boards[tgt].hp)r.reboards++}else E.up()}
  }}
 const H={speed:2.8,delay:1.5,extra:.5},SL={speed:2.4,delay:3,extra:1};
 const B=[
  ['idle',"idle, standing in the middle",()=>()=>{},centre],
  ['corner',"idle, crouched in the far corner",()=>()=>{},()=>{P.pos.set(-38.2,0,24.8);if(!P.crouch)press('KeyC')}],
  ['wardrobe',"hidden in the unused wardrobe the whole time",()=>()=>{},()=>need(hideIn(casaWard),'hid')],
  ['careful',"human careful (never braces the board being hit, boards up a broken one)",()=>repairer(H),centre],
  ['careless',"careless (slow, mends a board only once it is half gone, then looks around for 8 s)",()=>repairer({low:.5,rest:8,...SL}),centre],
  ['smart',"human smart (braces the hit board)",()=>repairer({smart:true,...H}),centre],
  ['slow',"slow smart (3 s, 2.4 m/s, +1 s)",()=>repairer({smart:true,...SL}),centre],
  ['slowhide',"slow smart, hides on a break, comes out to re-board",()=>repairer({smart:true,hide:true,...SL}),centre],
  ['letgo',"human smart, lets go of E once the brace sends it off",()=>repairer({smart:true,letGo:true,...H}),centre],
  ['door',"human smart, only the door",()=>repairer({smart:true,only:['puerta'],...H}),centre],
  ['windows',"human smart, only windows",()=>repairer({smart:true,only:IDS.filter(i=>i!=='puerta'),...H}),centre],
 ];
 const T={};
 function batch(key,name,mk,setup,opt){const out=[];
  for(let s=1;s<=10;s++){const b=mk();out.push(siege(300+s,r=>{if(!r.init){r.init=1;setup?.()}b(r)},opt));if(P.crouch)press('KeyC')}
  const died=out.filter(r=>r.dead!=null),done=out.filter(r=>r.survived),noSiege=out.filter(r=>r.setupFailed);
  T[key]={out,done:done.length,died:died.length,med:median(died.map(r=>r.dead))};
  info('table '+name,'completed '+done.length+'/10, killed '+died.length+'/10'+(died.length?' at median '+f1(T[key].med)+' s ('+f1(Math.min(...died.map(r=>r.dead)))+'-'+f1(Math.max(...died.map(r=>r.dead)))+')':'')+
   '; first hit '+f1(median(out.map(r=>r.firstHit)))+' s, first break '+f1(median(out.map(r=>r.firstBreak)))+' s, breaks '+out.reduce((n,r)=>n+r.breaks,0)+', entries '+out.reduce((n,r)=>n+r.entries,0)+', re-boards '+out.reduce((n,r)=>n+r.reboards,0)+', repairs median '+median(out.map(r=>r.repairs))+', visits median '+median(out.map(r=>r.visits))+(noSiege.length?'; '+noSiege.length+' did not reach the siege: '+noSiege.map(r=>r.setupFailed).join(', '):''));
  return out}
 // Let the browser answer the runner between seeded batches. Each siege
 // still runs synchronously at 30 Hz, with the same input and seed.
 for(const b of B){
  batch(...b);
  await new Promise(resolve=>setTimeout(resolve,0))
 }
 // Rule 13: stepping out (the crawl gap) pauses the clock with "Vuelve adentro"; back in, it runs again.
 {const OUT=siege(801,r=>{const t=S.t-r.t0;if(t<1)centre();else if(t>20&&t<26)P.pos.set(-32,0,20);else if(t>=26&&t<27)centre();if(t>40)return 'stop'});
  info('outside for 6 s at 20 s into the siege',(OUT.dead!=null?'killed at '+f1(OUT.dead)+' s':'alive')+', goalT '+f1(OUT.goalT)+' at '+f1(40)+' s')}
 // A player standing at the board it breaks boards it again at once (row 8's in-time branch; not in the table).
 const reboarder=()=>{let h=null;return r=>{
  if(P.dead)return;
  if(h){if(!P.busy){E.up();h=null}return}
  if(C.state!=='siege'||C.entry||C.mode!=='climb'||boards[C.attack].hp)return;
  const o=itemFor(C.attack);
  for(const rr of [.9,1.2,.7])for(let k=0;k<8;k++){const a=k*Math.PI/4;P.pos.set(o.pos.x+Math.sin(a)*rr,0,o.pos.z+Math.cos(a)*rr);collide(P.pos,.35);if(!inHouse(P.pos))continue;
   // the burst door is boarded looking straight at it (level gaze), a window looking at its spot
   aimAt(o);if(C.attack==='puerta')P.pitch=0;tick(2);if(focus===o){E.down();if(P.busy){h=C.attack;r.reboards++;return}E.up()}}}};
 const RB=[];for(let s=1;s<=3;s++){const b=reboarder();RB.push(siege(700+s,r=>{if(!r.init){r.init=1;centre()}b(r)}))}
 info('re-board at the board','breaks '+RB.reduce((n,r)=>n+r.breaks,0)+', re-boards started '+RB.reduce((n,r)=>n+r.reboards,0)+', entries '+RB.reduce((n,r)=>n+r.entries,0)+', '+RB.filter(r=>r.survived).length+'/3 completed ('+RB.map(r=>(r.dead!=null?'killed '+f1(r.dead)+' '+r.deathNote:r.survived?'done '+f1(r.end):'alive')+' b'+r.breaks+' e'+r.entries).join(' | ')+')');
 // Re-boarding the burst door: inside, facing the doorway at eye level, E offers the board spot, not the doorway.
 {const seen=[];siege(711,()=>{if(boards.puerta.hp){Object.assign(C,{attack:'puerta',mode:'hit',st:0,knocks:0,vt:0,braced:0});C.pos.copy(boards.puerta.out);boards.puerta.hp=1;return}   // its next hit breaks the door
   const o=itemFor('puerta');P.pos.set(-32,0,30);tick(30);need(!casaDoor.speed&&casaDoor.open&&!C.entry,'the burst door has swung open, it is still outside');   // the door is no prompt while it swings
   for(const [x,z] of [[-32,34.6],[-32,34],[-31.5,34.4],[-32.5,34.4],[-32,33.4]]){P.pos.set(x,0,z);P.hidden=null;P.yaw=Math.atan2(x-casaDoor.x,z-casaDoor.z);P.pitch=0;tick(2);
    seen.push({x,z,ok:focus===o,what:focus?.label||focus?.id||focus?.kind||'none'})}
   P.pos.set(-32,0,34.6);P.yaw=Math.PI;P.pitch=0;tick(1);E.down();let n=0;while(n++<120&&(P.busy||n<3))tick();E.up();seen.push({hold:true,ok:boards.puerta.hp===boards.puerta.max,what:'hp '+boards.puerta.hp});return 'stop'});
  check(seen.length&&seen.every(v=>v.ok),'re-board-the-burst-door-facing-it',seen.map(v=>v.hold?'held E: '+v.what:'('+v.x+','+v.z+') '+(v.ok?'spot':v.what)).join('; '))}
 batch('scripted',"scripted player: six boards with real E holds, then human smart",()=>repairer({smart:true,...H}),centre,{realBoards:true});

 // ---- row 3 ----
 {const ff=firstFrame,kn=[];for(const r of T.idle.out){const k=r.k.filter(h=>h.knock);kn.push(k)}
  const gaps=kn.flatMap(k=>k.slice(1).map((h,i)=>h.t-k[i].t)),nochange=kn.every(k=>k.length===SIEGE.knocks&&k.every(h=>h.hp1===h.hp0)),fh=T.idle.out.map(r=>r.firstHit);
  check(ff.every(x=>x.state==='siege'&&x.atOut&&x.seen===false)&&nochange&&gaps.every(g=>Math.abs(g-SIEGE.knockGap)<=.05)&&fh.every(t=>t>=10&&t<=15),'siege-opens-unseen',
   'first frame: '+ff.filter(x=>x.state==='siege'&&x.atOut&&!x.seen).length+'/'+ff.length+' in siege at the door stand point and unseen; knocks '+(nochange?'3 each, no hp change':'WRONG')+', gaps '+f2(Math.min(...gaps))+'-'+f2(Math.max(...gaps))+' s; first real hit '+f1(Math.min(...fh))+'-'+f1(Math.max(...fh))+' s (median '+f1(median(fh))+')')}
 // ---- row 4 ----
 {const all=Object.values(T).flatMap(x=>x.out).flatMap(r=>r.k).filter(h=>!h.knock&&h.mode1!=='climb'),want=h=>SIEGE.gap0+(SIEGE.gap1-SIEGE.gap0)*Math.min(1,h.goalT/120);
  // spec said goalT<5 and >115, but the knocks end at 12.8 s and it leaves at goalT 111: the first and the last hits instead
  const early=all.filter(h=>h.goalT<15),late=all.filter(h=>h.goalT>105),off=all.filter(h=>Math.abs(h.gap-want(h))>.05);
  // breaks: unbraced hits since the board was last full
  const cnt={},wrongBreak=[];for(const h of Object.values(T).flatMap(x=>x.out).flatMap(r=>[...r.k,...r.side].sort((a,b)=>a.t-b.t))){if(h.knock)continue;if(h.hp0===boards[h.id].max)cnt[h.id]=0;if(!h.held)cnt[h.id]=(cnt[h.id]||0)+1;if(!h.hp1&&!h.held&&cnt[h.id]!==boards[h.id].max)wrongBreak.push(h.id+' after '+cnt[h.id]);if(!h.hp1)cnt[h.id]=0}
  check(early.length&&early.every(h=>Math.abs(h.gap-1.3)<=.05)&&late.every(h=>h.gap>=1&&h.gap<=1.05+.03)&&!off.length&&!wrongBreak.length&&!fails[4],'hits-and-planks',
   'gap '+f2(Math.min(...early.map(h=>h.gap)))+'-'+f2(Math.max(...early.map(h=>h.gap)))+' s at goalT<15 ('+early.length+' hits), '+(late.length?f2(Math.min(...late.map(h=>h.gap)))+'-'+f2(Math.max(...late.map(h=>h.gap))):'-')+' s at goalT>105 ('+late.length+'; it leaves at goalT 111, so none past 115), '+off.length+' off the ramp; breaks off the 7th/9th unbraced hit: '+wrongBreak.length+(wrongBreak.length?' ('+wrongBreak.slice(0,3)+')':'')+'; plank mismatches '+(fails[4]?.length||0)+(fails[4]?': '+fails[4][0]:''))}
 // ---- row 5 ----
 {const v=visitsFull;check(v.length&&v.every(x=>x.hp>0),'full-board-survives-one-visit',v.length+' visits that started on a full board, '+v.filter(x=>!x.hp).length+' ended broken')}
 // ---- row 6 ----
 {const held=Object.values(T).flatMap(x=>x.out).flatMap(r=>r.k).filter(h=>h.held&&!h.knock),lowered=held.filter(h=>h.hp1<h.hp0),drove=held.filter(h=>h.braced>=SIEGE.braced),stayed=drove.filter(h=>h.attack1===h.id);
  check(held.length>0&&!lowered.length&&drove.length>0&&!stayed.length,'bracing-blocks-and-drives-off',held.length+' braced hits, '+lowered.length+' lowered hp; '+drove.length+' second braced hits, '+stayed.length+' left it on the same board')}
 // ---- row 7 ----
 {const miss=calls.filter(c=>!subs.slice(c.k).some(s=>s.text===c.want&&s.t-c.t<=DT+1e-6));
  check(calls.length&&!miss.length,'callout-each-visit',calls.length+' arrivals, '+miss.length+' without their call within 1 frame'+(miss.length?' (e.g. '+miss[0].want+')':''))}
 // ---- row 8 ----
 {const ent=breaks.filter(b=>b.kind==='entered'),reb=breaks.filter(b=>b.kind==='reboarded');
  const SHOUT_MAX=.3,sh=breaks.map(b=>b.shown).filter(v=>v!=null).sort((a,b)=>a-b);
  check(breaks.length&&breaks.every(b=>b.shown!=null&&b.shown<=SHOUT_MAX)&&ent.every(b=>b.atIn&&Math.abs(b.dt-SIEGE.climb)<=.05+DT)&&reb.every(b=>b.entryNull&&b.moved),'break-and-the-4-s-window',
   breaks.filter(b=>b.shown!=null&&b.shown<=SHOUT_MAX).length+'/'+breaks.length+' breaks shouted on screen within '+SHOUT_MAX+' s (median '+f2(median(sh))+', max '+f2(sh[sh.length-1])+' s); '+ent.length+' climbed in at '+(ent.length?f2(Math.min(...ent.map(b=>b.dt)))+'-'+f2(Math.max(...ent.map(b=>b.dt))):'-')+' s, '+ent.filter(b=>b.atIn).length+' at the inside point; '+reb.length+' boarded in time, '+reb.filter(b=>b.entryNull&&b.moved).length+' kept it out and moved it on'+(breaks.some(b=>!(b.shown<=SHOUT_MAX))?'; late: '+breaks.filter(b=>!(b.shown<=SHOUT_MAX)).map(b=>b.kind+' '+f2(b.shown)+' s ('+b.ctx+')').join('; '):''))}
 // ---- row 9 ----
 {check(exits.length&&exits.every(x=>x.atOut&&x.state==='siege')&&!fails[9],'inside-and-out',exits.length+' exits, '+exits.filter(x=>x.atOut&&x.state==='siege').length+' at the stand point back in siege; '+(fails[9]?fails[9].length+' bad frames: '+fails[9][0]:'no spot on and no search target outside while inside'))}
 // ---- row 10 ----
 {check(!fails[10]&&objSeen.has('Vuelve adentro')&&objSeen.has('Tapa lo que rompió'),'clock-holds',(fails[10]?fails[10].length+' bad frames: '+fails[10][0]:'goalT never back and never forward while the house does not hold, objective shows m:ss')+'; paused reasons seen: '+([...objSeen].join(', ')||'none'))}
 // ---- row 11 ----
 {const done=Object.values(T).flatMap(x=>x.out).filter(r=>r.survived);
  check(leaves.length&&leaves.every(l=>l.state==='wait'&&!l.vis&&l.queued)&&done.length&&done.every(r=>r.next==='harvest'),'it-leaves-at-the-end',leaves.length+' sieges reached 9 s left: '+leaves.filter(l=>l.state==='wait'&&!l.vis).length+' gone, '+leaves.filter(l=>l.queued).length+' with both leave lines queued; '+done.filter(r=>r.next==='harvest').length+'/'+done.length+' completed sieges moved to harvest')}
 // ---- row 12: a bottle during a west visit ----
 {let ok=null;seedRandom(77);
  for(let tries=0;tries<3&&ok===null;tries++){siege(500+tries,()=>{if(ok!==null)return 'stop';if(C.state==='siege'&&C.mode==='hit'&&!C.knocks&&(C.attack==='oeste1'||C.attack==='oeste2')){const r=lure(V3([-24,0,30]));tick(1);ok={r,attack:C.attack,state:C.state};return 'stop'}},{})}
  check(ok&&ok.r&&ok.attack==='este'&&ok.state==='siege','bottle-pulls-it',ok?'lure '+ok.r+', attack '+ok.attack+', state '+ok.state:'no west visit seen')}
 // ---- row 13: Rewind goes back to the siege's start (its checkpoint), Restart chapter takes every board down ----
 {const r=siege(601,()=>{},{});need(P.dead,'the idle siege kills (alive after '+CAP+' s)');$('retry').onclick();skipScenes();tick(1);
  const rw={g:current()?.id,got:IDS.filter(id=>P.got[id]),hp:IDS.map(id=>boards[id].hp).join('/'),locked:casaDoor.locked,entry:C.entry,state:C.state};
  const rwOk=IDS.every(id=>boards[id].hp===(P.got[id]?boards[id].max:0))&&casaDoor.locked===!!P.got.puerta&&C.entry===null&&rw.g==='siege'&&C.state==='siege';
  cpRestore(tapeRun.start,'over');tick(1);
  check(rwOk&&IDS.every(id=>!boards[id].hp)&&!casaDoor.locked,'retry-clears-it',
   'Rewind after a siege death: goal '+rw.g+', boards held '+(rw.got.join(',')||'none')+', hp '+rw.hp+', locked '+rw.locked+', entry '+rw.entry+', state '+rw.state+
   '; Restart chapter: hp '+IDS.map(id=>boards[id].hp).join('/')+', locked '+casaDoor.locked+' (goal '+current()?.id+')')}
 // ---- row 14: the table against section 5's bounds ----
 {const t=T;
  check(t.idle.died>=9&&t.idle.med>=45&&t.idle.med<=75,'the-table.idle-standing-killed(>=9/10, median 45-75 s)',t.idle.died+'/10, median '+f1(t.idle.med)+' s');
  check(t.wardrobe.done===0&&t.wardrobe.died===0,'the-table.unused-wardrobe(completed 0/10, killed 0/10)','completed '+t.wardrobe.done+', killed '+t.wardrobe.died);
  const ACTIVE_MIN=9,SLOW_MIN=7;
  check(t.careful.done>=ACTIVE_MIN&&t.smart.done>=ACTIVE_MIN,'the-table.human-careful-and-smart-complete(>= '+ACTIVE_MIN+'/10 each)','careful '+t.careful.done+', smart '+t.smart.done);
  check(t.slow.done>=SLOW_MIN,'the-table.slow-smart-completes(>= '+SLOW_MIN+'/10)',t.slow.done+'/10');
  check(t.door.done<=1&&t.windows.done<=1,'the-table.only-door-and-only-windows-lose(<= 1/10 each)','door '+t.door.done+', windows '+t.windows.done);
  check(t.scripted.done>=9,'scripted-player-real-holds-completes(>= 9/10)',t.scripted.done+'/10');
  {const L=T.letgo.out,n=L.reduce((a,r)=>a+r.letGos,0),h=L.reduce((a,r)=>a+r.halves,0);
   check(n>0&&h===0&&T.letgo.done>=ACTIVE_MIN,'the-table.a-brace-that-sends-it-off-never-says-half-done','lets go after '+n+' braces: "'+HALF+'" shown '+h+' times; completed '+T.letgo.done+'/10')}
  {const att=['careful','smart','slow'].flatMap(k=>T[k].out),lost=att.filter(r=>r.breaks>0).length;   // play test 4: a careful siege was never in danger
   check(lost>0&&lost<=att.length/2,'the-table.an-attentive-player-sometimes-loses-a-board(careful, smart, slow: 1-15 of 30)',lost+'/'+att.length+' sieges lost a board')}
  check(T.careless.out.some(r=>r.breaks>0),'the-table.a-careless-player-can-lose-a-board',T.careless.out.filter(r=>r.breaks>0).length+'/10 sieges lost a board, killed '+T.careless.died+'/10')
  info('idle deaths have at least 4 clatters before them',T.idle.out.filter(r=>r.dead!=null&&r.clatterBefore>=4).length+'/'+T.idle.died)}
}catch(e){lines.push('PROBE ERROR '+e.stack)}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
})();

// T3 unit B: chapter 4 from its real start, 10 seeded runs per behaviour. A player who reacts to the growl (crouch, creep
// into the east corn) is rarely hunted; a player who stands at the truck gets at least WARN_CH4 of warning before every hunt.
// Deaths without a hunt are INFO for T2 (placement and contact). From design/T3-judge-proto/body.js, variant line removed.
// Run: tests/probe.sh stealth-T3-ch4-react
{
const lines=[];const info=(n,v)=>lines.push('INFO '+n+' '+v);
const check=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' '+val);
try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const DT=1/30,tick=(n=1)=>{while(n--)frame()};
 const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));
 const release=code=>window.dispatchEvent(new KeyboardEvent('keyup',{code}));
 const skipScenes=()=>{for(let n=0;cut&&n<20;n++)press('Space')};
 const need=(ok,what)=>{if(!ok)throw Error('probe setup is wrong: '+what)};
 let rs=1;const seedRandom=s=>{rs=s>>>0};
 Math.random=()=>{rs=rs+0x6D2B79F5|0;let t=Math.imul(rs^rs>>>15,1|rs);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 sound={play(){},hunt(){},whistle(){},game(){},leave(){},music:()=>Promise.resolve(false)};
 $('start').classList.add('hide');
 const WARN_CH4=4.0;
 const walkKeys=on=>on?press('KeyW'):release('KeyW');
 function opening(name,behave,seconds=45){
  let hunted=0,dead=0,deadNoHunt=0;const warns=[];
  for(let s=1;s<=10;s++){
   seedRandom(100+s);startChapter(chapterIndex('harvest'));skipScenes();need(!cut&&S.running&&C.state==='wait','harvest running, creature waiting');
   const st={};let since=null,hunt=null;
   for(let f=1;f<=seconds*30&&!P.dead;f++){behave(st);tick();
    if(!hunt){if(C.state!=='hunt'&&C.aware===0)since=null;else if(since==null)since=S.t-DT;
     if(C.state==='hunt'){hunt=S.t;hunted++;warns.push(S.t-since)}}}
   if(P.dead){dead++;if(!hunt)deadNoHunt++}
   release('KeyW');if(P.crouch&&!P.dead)press('KeyC');
  }
  info(name,'hunted '+hunted+'/10, dead '+dead+'/10, warnings '+(warns.map(w=>w.toFixed(2)).join(' ')||'-'));
  info(name+' deaths-without-a-hunt (T2)',deadNoHunt+'/10');
  return {hunted,warns};
 }
 // On the growl (the first frame its meter moves) press C, then act.
 const cued=act=>st=>{if(!st.cue&&C.aware>0){st.cue=1;press('KeyC')}if(st.cue)act(st)};
 const still=opening('stands still at the truck',()=>{});
 check(still.warns.every(w=>w>=WARN_CH4),'standing-at-the-truck-every-hunt-has-WARN_CH4(>= '+WARN_CH4+'s)',still.warns.length+' hunts, shortest warning '+(still.warns.length?Math.min(...still.warns).toFixed(2)+'s':'-'));
 const corn=opening('on the growl crouches and creeps into the east corn',cued(st=>{if(!st.p){P.yaw=Math.PI;walkKeys(true);st.p=1}else if(st.p===1&&P.pos.z>76.8){P.yaw=-Math.PI/2;st.p=2}else if(st.p===2&&P.pos.x>16){walkKeys(false);st.p=3}}));
 check(corn.hunted<=1,'reacting-to-the-growl-is-rarely-hunted(<= 1 of 10)','hunted '+corn.hunted+' of 10');
}catch(e){lines.push('PROBE ERROR '+e.stack)}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}

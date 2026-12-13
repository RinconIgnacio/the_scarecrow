// Play test 2, item 5: "¡CORRE!" from chapter 7 was still on the message line at the start of chapter 3, and
// "Lo dejaste a medias." at the start of chapter 6. Every way into play must start with an empty message line and
// no caption left from before, shown or queued: a chapter start, Rewind (game over), Restart chapter (pause, pressed
// twice), Continue (title) and Main menu. For each path the probe plays chapter 7, puts "¡CORRE!" on the message
// line and a caption on screen with another queued, takes the path with the real buttons, runs one frame and reads
// #msg, #sub and the caption queue. The new chapter's own lines may show; the old ones may not, even faded out.
// Run: tests/probe.sh input-P2-5-stale-hud
{
const lines=[];
const T=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' :: '+val);
window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
const tick=(n=1)=>{while(n--)frame()};
const skipScenes=()=>{for(let n=0;cut&&n<40;n++)window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))};
const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
const OLD=['¡CORRE!','CAPTION-SHOWN-BEFORE','CAPTION-QUEUED-BEFORE'];
function stale(){
 const m=$('msg').textContent,s=$('sub').textContent,q=[sayNow,...sayQ].filter(Boolean).map(c=>typeof c.text==='function'?c.text():c.text).join(' | ');
 return {bad:OLD.filter(t=>m.includes(t)||s.includes(t)||q.includes(t)),seen:`msg "${m}" (opacity ${$('msg').style.opacity}), sub "${s}", queue "${q}"`}}
function arm(){
 $('start').classList.add('hide');$('hud').hidden=false;S.started=S.running=true;
 newRun();startChapter(chapterIndex('bell'));skipScenes();calm();tick(30);
 msg('¡CORRE!',1.5);sayQ=[];sayNow=null;speak(['CAPTION-SHOWN-BEFORE','CAPTION-QUEUED-BEFORE'],1);tick(1);
 if(!$('msg').textContent.includes('¡CORRE!')||!$('sub').textContent.includes('CAPTION-SHOWN-BEFORE'))throw Error('probe setup: the old message and caption are not on screen')}
try{
 document.querySelector('[data-lang=es]').click();
 const paths=[
  ['a-chapter-start (chapter 3 after chapter 7)',()=>{startChapter(chapterIndex('house'));skipScenes()}],
  ['Rewind on the game over screen',()=>{$('over').classList.remove('hide');$('retry').click()}],
  ['Restart chapter on the pause screen',()=>{$('pause').classList.remove('hide');const b=$('pause').querySelector('.restart');b.click();b.click()}],
  ['Continue on the title',()=>{toTitle();$('continue').click()}],
  ['Main menu',()=>toTitle()]];
 for(const [name,go] of paths){arm();go();skipScenes();if(S.running)tick(1);const r=stale();
  T(!r.bad.length,name+' leaves nothing from before on the message line or in the captions',r.bad.length?'still there: '+r.bad.join(', ')+'; '+r.seen:r.seen)}
}catch(e){lines.push('ERROR '+e.stack)}
document.body.replaceChildren(Object.assign(document.createElement('pre'),{textContent:lines.join('\n')}));
}

// Play test 2, item 9: chapter 3's board goal reads "Atranca la puerta y las ventanas 0/6", but the house has seven
// openings: the front door and three windows down each side wall (farm.js, z 27.12 / 30 / 32.88), and the west middle
// window had no board spot, so the player who boarded six saw one window still bare. Every opening must either take a
// board in that goal or be shut already (planks you can see from the start), and the count must be the number of
// board spots. The openings are listed here from the house layout (casa: centre x -32, z 30, 14 x 12 m).
// Run: tests/probe.sh world-P2-9-board-count
{
const lines=[];
const T=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' :: '+val);
window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
const skipScenes=()=>{for(let n=0;cut&&n<40;n++)window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))};
try{
 $('start').classList.add('hide');$('hud').hidden=false;S.started=S.running=true;
 document.querySelector('[data-lang=es]').click();
 P.tapes=[];startChapter(chapterIndex('house'));skipScenes();
 const openings=[['front door',-32,35.5]];
 for(const x of [-38.45,-25.55])for(const z of [27.12,30,32.88])openings.push([(x<-32?'west':'east')+' window z '+z,x,z]);
 // Planks already up: a visible board-wood mesh over the opening, at window height.
 const nailed=(x,z)=>{let hit=false;const p=new THREE.Vector3();scene.updateMatrixWorld(true);
  scene.traverse(o=>{if(!o.isMesh||o.material!==M.wood2)return;for(let v=o;v;v=v.parent)if(!v.visible)return;o.getWorldPosition(p);
   if(Math.abs(p.x-x)<.6&&Math.abs(p.z-z)<.9&&p.y>1&&p.y<2.5)hit=true});return hit};
 const spots=Object.entries(boards);
 for(const [name,x,z] of openings){
  const spot=spots.find(([,g])=>Math.hypot(g.position.x-x,g.position.z-z)<.5)?.[0],shut=nailed(x,z);
  T(!!spot!==shut,`chapter 3: the ${name} either takes a board or is nailed shut already`,spot?'board spot '+spot+(shut?', and planks up already':''):shut?'nailed shut':'neither');
 }
 const gs=chap().goals,b=gs.find(g=>g.id==='board');
 for(const g of gs.slice(0,gs.indexOf(b))){P.done[g.id]=1;for(const id of g.ids||[g.id])P.got[id]=1}
 advance();skipScenes();frame();
 const obj=$('obj').textContent,n=obj.match(/(\d+)\s*\/\s*(\d+)/);
 T(current()===b&&n&&+n[2]===spots.length&&+n[1]===0,'chapter 3: the board goal counts 0 of the board spots',`"${obj}" with ${spots.length} board spots`);
}catch(e){lines.push('ERROR '+e.message)}
document.body.replaceChildren(Object.assign(document.createElement('pre'),{textContent:lines.join('\n')}));
}

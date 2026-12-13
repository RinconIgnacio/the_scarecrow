// In-page helper for screenshots of campaign beats. Injected like checks.js, but keeps the game running:
//   python3 tests/playtest.py shots.html shots.js   then drive window.beat(...) from tests/beat-shots.js
// beat(chapterId, goalId, [x,z,yaw,pitch], setup) starts the chapter, skips its scenes, marks every goal
// before goalId done, places the player and renders a few frames. setup(api) may tweak state first.
window.beat=(id,goal,[x,z,yaw=0,pitch=0],setup)=>{
 startChapter(chapterIndex(id),'start');while(cut)endCut();
 Object.assign(C,{state:'wait',timer:1e9,fly:false});C.g.visible=false;
 for(const g of chap().goals){if(g.id===goal)break;P.done[g.id]=1;for(const i of g.ids||[g.id]){P.got[i]=1;if(g.ids)Z.use?.(i)}if(g.kind==='use'&&Z.use?.(g.id))rebuildZoneNav()}
 started=null;advance();goalT=0;Object.assign(C,{state:'wait',timer:1e9,fly:false});C.g.visible=false;
 P.pos.set(x,0,z);P.yaw=yaw;P.pitch=pitch;sayQ.length=0;$('chapter').classList.remove('on');$('sub').classList.remove('on');
 setup?.({P,C,Z,inter,story,useGoal,itemFor,focusOn:o=>{focus=o}});
 for(let i=0;i<20;i++)frame();
 if(chap().goals.find(g=>g.id===goal)?.blink){goalT=-1;frame()}
 return {blink:blinker.visible,blinkAt:blinker.position.toArray(),chapter:chap().id,goal:current()?.id,prompt:$('prompt').textContent,obj:$('obj').textContent};
};
window.tick=n=>{for(let i=0;i<n;i++)frame()};
frame();

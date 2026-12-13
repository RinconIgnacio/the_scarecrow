// Play test 2, item 1: the chapter 7 opening (the generator shed) and its first leg (out of the door, east along the
// back alley, north up the side passage) were nearly black, so the doorway could not be told from the wall and the
// side passage could not be found. The game renders each pose of the leg with every texture loaded and reads the
// mean luminance (0..255) of the whole frame and of the path in front (the lower middle: x 30-70 %, y 45-100 %).
// Before the fix (no light in the shed or the alley) the opening read 11 (frame) and the alley legs 7-11 (path).
// A pose passes at LIT or more on both; the doorway, the alley and the passage mouth must read as lit places.
// Run: tests/probe.sh world-P2-1-ch7-way-out-lit
{
const lines=[];
const check=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' :: '+val);
(async()=>{try{
 window.requestAnimationFrame=()=>{};clock.getDelta=()=>1/30;
 const tick=(n=1)=>{while(n--)frame()};
 const skipScenes=()=>{for(let n=0;cut&&n<20;n++)window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))};
 const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
 document.querySelector('[data-lang=es]').click();
 $('start').classList.add('hide');$('hud').hidden=false;S.started=S.running=true;
 const gl=renderer.getContext();
 function lum([x0,y0,x1,y1]){renderer.render(scene,camera);const W=gl.drawingBufferWidth,H=gl.drawingBufferHeight,x=x0*W|0,w=(x1-x0)*W|0,h=(y1-y0)*H|0,y=H-(y1*H|0),px=new Uint8Array(w*h*4);
  gl.readPixels(x,y,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);let s=0;for(let i=0;i<px.length;i+=4)s+=.2126*px[i]+.7152*px[i+1]+.0722*px[i+2];return s/(w*h)}
 startChapter(chapterIndex('bell'));skipScenes();calm();tick(2);
 if(Z.id!=='station'||current()?.id!=='flee')throw Error('probe setup: chapter 7 at its first goal');
 const loaded=()=>{let ok=true;scene.traverse(o=>{for(const m of [].concat(o.material||[]))for(const k of ['map','normalMap','emissiveMap']){const i=m[k]?.image;if(m[k]&&!(i&&(i.complete!==false)&&(i.naturalWidth??i.width??1)>0))ok=false}});return ok};
 for(let n=0;!loaded()&&n<120;n++)await new Promise(r=>setTimeout(r,250));
 if(!loaded())throw Error('probe setup: textures did not load in 30 s');
 const LIT=16,sp=Z.spawns.shed;
 // x, z, yaw (0 faces -Z), pitch: the opening as spawned, then the first leg toward Z.points.passage.
 for(const [name,x,z,yaw,pitch] of [['the-opening-view-in-the-shed',sp.x,sp.z,sp.yaw,0],['out-of-the-shed-door-looking-east',0,-29.2,-Math.PI/2,-.08],
  ['halfway-along-the-alley',7,-28.6,-Math.PI/2,-.08],['at-the-side-passage-mouth',14,-27.4,Math.PI,-.05],['in-the-side-passage',14,-20,Math.PI,-.05]]){
  P.pos.set(x,0,z);P.yaw=yaw;P.pitch=pitch;calm();tick(4);calm();
  const all=lum([0,0,1,1]),path=lum([.3,.45,.7,1]);
  check(all>=LIT&&path>=LIT,name+'-is-lit (frame and path >= '+LIT+' of 255)','frame '+all.toFixed(1)+', path '+path.toFixed(1));
 }
}catch(e){lines.push('ERROR '+e.message)}
document.body.replaceChildren(Object.assign(document.createElement('pre'),{textContent:lines.join('\n')}));
})();
}

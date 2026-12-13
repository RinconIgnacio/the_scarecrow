// Play test 2, item 7 (36.png): face-first into a crypt wall with Nico's flashlight, the beam blew out a large patch
// of the frame. Close up, the held torch must not blow the picture out; down the tunnel it keeps its reach (the
// x2.5 tunnel gain is stealth-T3-light's line). Chapter 2 with the torch held, camera raised: the player faces the
// tunnel's east wall square on (found with a ray along the colliders from the tunnel pose) at 1.2, 0.8 and 0.4 m,
// every texture loaded; the probe renders and counts the share of the frame at luminance 245 or more.
// Before the fix: 6.2 % at 0.8 m and 4.0 % at 0.4 m (the camera lamp alone: 0.2-0.3 %).
// Run: tests/probe.sh world-P2-7-torch-glare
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
 function white(){renderer.render(scene,camera);const W=gl.drawingBufferWidth,H=gl.drawingBufferHeight,px=new Uint8Array(W*H*4);
  gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,px);let n=0;for(let i=0;i<px.length;i+=4)if(.2126*px[i]+.7152*px[i+1]+.0722*px[i+2]>=245)n++;return n/(W*H)}
 startChapter(chapterIndex('drain'));skipScenes();calm();P.got.torch=1;tick(2);
 const loaded=()=>{let ok=true;scene.traverse(o=>{for(const m of [].concat(o.material||[]))for(const k of ['map','normalMap','emissiveMap']){const i=m[k]?.image;if(m[k]&&!(i&&(i.complete!==false)&&(i.naturalWidth??i.width??1)>0))ok=false}});return ok};
 for(let n=0;!loaded()&&n<120;n++)await new Promise(r=>setTimeout(r,250));
 if(!loaded())throw Error('probe setup: textures did not load in 30 s');
 // The east wall from the tunnel pose (.7, -3), facing +x (yaw 3pi/2): the nearest collider face on that line.
 const yaw=3*Math.PI/2,x0=.7,z0=-3;let wall=Infinity;
 for(const c of cols){if(c.low||z0<c.z0||z0>c.z1||c.x0<x0)continue;wall=Math.min(wall,c.x0)}
 if(!(wall-x0<3))throw Error('probe setup: no wall east of the tunnel pose');
 for(const gap of [1.2,.8,.4]){
  P.pos.set(wall-gap,0,z0);P.yaw=yaw;P.pitch=0;calm();tick(3);calm();
  if(!P.raised||!torchBeam.intensity&&!beam.intensity)throw Error('probe setup: camera raised with the torch');
  const w=white();
  check(w<=.015,`facing the crypt wall at ${gap} m the torch blows out at most 1.5 % of the frame`,(w*100).toFixed(2)+' % at luminance >= 245 (torch '+torchBeam.intensity.toFixed(2)+', lamp '+beam.intensity+')');
 }
}catch(e){lines.push('ERROR '+e.message)}
document.body.replaceChildren(Object.assign(document.createElement('pre'),{textContent:lines.join('\n')}));
})();
}

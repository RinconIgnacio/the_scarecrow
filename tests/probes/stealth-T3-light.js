// Chapter II. Test the flashlight by itself, then both modes on the recovered camera.
// Run: tests/probe.sh stealth-T3-light   (RUN.tsv: desktop and touch)
{
const lines=[];
const check=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' '+val);
const info=(name,val)=>lines.push('INFO '+name+' '+val);
(async()=>{try{
 window.requestAnimationFrame=()=>{};clock.getDelta=()=>1/30;
 let seed=7;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const tick=(n=1)=>{while(n--)frame()};
 const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));
 const release=code=>window.dispatchEvent(new KeyboardEvent('keyup',{code}));
 const key=code=>{press(code);release(code)};
 const skipScenes=()=>{for(let n=0;cut&&n<20;n++)press('Space')};
 const need=(ok,what)=>{if(!ok)throw Error('probe setup is wrong: '+what)};
 const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
 const shownMsg=()=>$('msg').style.opacity==='1'?$('msg').textContent:'';
 document.querySelector('[data-lang=es]').click();
 $('start').classList.add('hide');$('hud').hidden=false;S.started=S.running=true;
 // Mean luminance (0..255) of the centre third of the frame just drawn.
 const gl=renderer.getContext();
 function centre(){const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,x=w/3|0,y=h/3|0,cw=w/3|0,ch=h/3|0,px=new Uint8Array(cw*ch*4);
  gl.readPixels(x,y,cw,ch,gl.RGBA,gl.UNSIGNED_BYTE,px);let s=0;for(let i=0;i<px.length;i+=4)s+=.2126*px[i]+.7152*px[i+1]+.0722*px[i+2];return s/(cw*ch)}
 startChapter(chapterIndex('drain'));skipScenes();
 for(let n=0;n<10&&current()?.id!=='torch';n++){const g=current();calm();
  if(g.kind==='reach'){const t=g.at?{x:g.at[0],z:g.at[1]}:Z.points[g.point];P.pos.set(t.x,0,t.z);tick(2)}else if(g.kind==='wait')tick(Math.ceil(g.seconds*30)+3);else throw Error('unexpected goal '+g.id);skipScenes()}
 need(current()?.id==='torch','chapter 2 at the torch goal');
 const o=inter.find(o=>o.id==='torch');need(o&&o.on,'the torch is in the world');
 // stand at it and look at it, as the player does to pick it up
 let pose=null;for(const r of [1.2,1.8,.7])for(let k=0;k<8&&!pose;k++){const a=k*Math.PI/4;P.pos.set(o.pos.x+Math.sin(a)*r,0,o.pos.z+Math.cos(a)*r);collide(P.pos,.35);
   const d=Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,d);calm();tick(2);if(focus===o)pose={x:P.pos.x,z:P.pos.z,yaw:P.yaw,pitch:P.pitch}}
 need(pose,'the torch in focus');
 key('KeyF');key('KeyZ');
 check(!P.nv&&!P.zoom&&!P.raised&&getComputedStyle($('broken')).display!=='none'&&getComputedStyle($('obj')).display!=='none','fall breaks optics but leaves the next objective visible',current().id);
 const at=(pitch)=>{P.pos.set(pose.x,0,pose.z);P.yaw=pose.yaw;P.pitch=pitch;calm();tick(3);return centre()};
 const tunnel=()=>{P.pos.set(.7,0,-3);collide(P.pos,.35);P.yaw=0;P.pitch=0;calm();tick(3);return centre()};
 // Wait for every texture in the scene to load: an unloaded map samples black, and the tunnel then reads ~2 of 255
 // whatever the light (the A12 measurement was taken that way).
 const loaded=()=>{let ok=true;scene.traverse(o=>{for(const m of [].concat(o.material||[]))for(const k of ['map','normalMap','emissiveMap']){const i=m[k]?.image;if(m[k]&&!(i&&(i.complete!==false)&&(i.naturalWidth??i.width??1)>0))ok=false}});return ok};
 for(let n=0;!loaded()&&n<120;n++)await new Promise(r=>setTimeout(r,250));
 need(loaded(),'every texture loaded within 30 s');
 const before=beam.intensity,darkT=tunnel(),darkA=at(pose.pitch);
 check(before===0,'broken camera produces no light',String(before));
 at(pose.pitch);key('KeyE');tick(1);const m=shownMsg();
 check(P.got.torch&&m.includes(TOUCH?'linterna':'[Q]'),'pickup explains flashlight control','"'+m+'"');
 tick(1);check(beam.intensity===1.5,'independent flashlight provides light',String(beam.intensity));
 const litA=at(pose.pitch),litT=tunnel();
 // TUNNEL_GAIN 2.5: measured x3.2 with the torch's cone (desktop and touch) against x1.6 for the brighter camera lamp alone.
 const TUNNEL_GAIN=2.5,lampT=(torchBeam.intensity=0,renderer.render(scene,camera),centre());tick(1);
 check(litT>=TUNNEL_GAIN*darkT,'the-torch-lights-the-tunnel(>= '+TUNNEL_GAIN+'x centre luminance)',darkT.toFixed(1)+' -> '+litT.toFixed(1)+' (x'+(litT/darkT).toFixed(2)+') of 255');
 info('the-camera-lamp-alone-in-the-tunnel',darkT.toFixed(1)+' -> '+lampT.toFixed(1)+' (x'+(lampT/darkT).toFixed(2)+')');
 info('looking-down-at-the-pickup-spot',darkA.toFixed(1)+' -> '+litA.toFixed(1)+' (x'+(litA/darkA).toFixed(2)+'; before the pickup the dropped torch glows there too)');
 key('KeyQ');tick(1);
 check(!beam.intensity&&!torchBeam.intensity,'flashlight switches off while optics are broken',beam.intensity);
 key('KeyQ');tick(1);check(torchBeam.intensity>0,'flashlight switches back on',torchBeam.intensity);
 const recorder=itemFor('recorder');
 P.pos.set(-.5,0,-5.35);P.yaw=.4;P.pitch=-.38;tick(2);
 need(focus===recorder&&recorder.mesh.visible,'camera within reach on the valve shelf');
 const beforeTape=cpSnap();
 P.bat=0;key('KeyE');
 check(cut?.name==='lostTape'&&!$('tapePlay').hidden&&!recorder.mesh.visible&&!S.running,'pickup starts playback even with a flat battery',cut?.name);
 tickCut(6.7);
 const grip=story.tomas.position.clone();
 check(C.g.visible&&story.tomas.visible&&grip.distanceTo(C.g.position)<1,'the hunter grabs Tomás',grip.toArray());
 tickCut(4.5);check(story.tomas.position.z<grip.z-5,'Tomás is carried down the tunnel',story.tomas.position.z);
 tickCut(2.3);tick(1);
 check(S.running&&!cut&&P.raised&&P.bat>=.75&&!C.g.visible&&!story.tomas.visible&&$('tapePlay').hidden&&!renderer.domElement.style.filter,'playback restores the view and charge',P.bat);
 const afterTape=cpSnap();cpRestore(beforeTape);tick(2);
 check(!P.raised&&torchBeam.intensity>0&&itemFor('recorder').on,'before-tape checkpoint restores only the flashlight',current().id);
 P.pitch=-.38;tick(2);key('KeyE');need(cut?.name==='lostTape','replay after rewind');skipScenes();tick(2);
 check(!cut&&P.raised&&current().id==='larder'&&!story.tomas.visible&&!C.g.visible,'skip finishes the handoff exactly once',current().id);
 cpRestore(afterTape);tick(2);
 check(!cut&&P.raised&&P.got.recorder&&!itemFor('recorder').mesh.visible&&current().id==='larder','later checkpoint keeps the camera without replaying the tape',current().id);
 key('KeyZ');check(P.zoom,'optical zoom restored',P.zoom);key('KeyZ');
 key('KeyF');tick(1);check(P.nv&&beam.intensity===0,'night-vision-turns-the-lamp-off','nv '+P.nv+', lamp '+beam.intensity);key('KeyF');tick(1);
 key('KeyQ');tick(1);check(!P.raised&&beam.intensity===0,'a-lowered-camera-turns-the-lamp-off','raised '+P.raised+', lamp '+beam.intensity);key('KeyQ');tick(1);
 // sight radius, chapter 4 road: NV on equals the lowered camera
 function radius(set){startChapter(chapterIndex('harvest'));skipScenes();tick(2);set();let lo=0,hi=45;
  for(let i=0;i<16;i++){const d=(lo+hi)/2;P.pos.set(.3,0,30);P.yaw=0;P.pitch=0;Object.assign(C,{state:'roam',y:0,fly:false,aware:0,wait:1e9,flyT:1e9});C.g.visible=true;C.pos.set(.3,0,30-d);C.yaw=0;if(sees())lo=d;else hi=d}
  return lo}
 const rNV=radius(()=>{key('KeyF');need(P.nv,'night vision on')}),rLow=radius(()=>{key('KeyQ');need(!P.raised,'camera lowered')});
 check(Math.abs(rNV-rLow)<.01&&Math.abs(rNV-25.84)<.02,'night-vision-sight-radius-equals-the-lowered-camera(25.84 m)','NV '+rNV.toFixed(2)+' m, lowered '+rLow.toFixed(2)+' m');
}catch(e){lines.push('PROBE ERROR '+e.stack)}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
})()}

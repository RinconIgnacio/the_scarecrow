// Road audio (docs/ROAD_OPENING_RESET.md §6): every layer is driven by the physics state.
// Engine: two recorded loops (idle ≈ 35 Hz firing, run ≈ 80 Hz firing, an inline six) pitched by
// RPM and cross-faded, plus a synthesized firing-order layer whose brightness follows throttle
// (load), so the note changes when you lift off at the same RPM. Road: filtered noise per surface
// (asphalt hum, gravel crackle, grass swish) scaled by wheel speed and contact. Tyres: squeal
// from lateral/longitudinal sliding on asphalt only. Suspension: thumps from damper velocity.
// Wind grows with speed squared. In the cab everything passes a low-pass (the body muffles it).
// The mixer is built on any AudioContext, so the same graph renders offline from recorded
// telemetry (tests/driving/ video sound) and live in the page.
(function(root){
const FIRE_IDLE=35,FIRE_RUN=80,CYL=6;            // firing frequency of the recordings (Hz)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function buildMixer(ctx,bufs){
 const now=()=>ctx.currentTime;
 const master=ctx.createGain();master.gain.value=.85;master.connect(ctx.destination);
 const cabin=ctx.createBiquadFilter();cabin.type='lowpass';cabin.frequency.value=2400;cabin.Q.value=.5;cabin.connect(master);
 const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);{const d=noise.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=.97*b+.03*w;d[i]=w*.6+b*2.2}}
 const src=(buf,loop=true,rate=1)=>{const s=ctx.createBufferSource();s.buffer=buf;s.loop=loop;s.playbackRate.value=rate;return s};
 const gain=(v=0)=>{const g=ctx.createGain();g.gain.value=v;return g};
 const filt=(type,f,q=.7)=>{const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b};
 const nodes=[];const run=s=>{s.start(0);nodes.push(s);return s};
 // --- engine ---
 const eng=gain(1);eng.connect(cabin);
 const idle=bufs.idle?run(src(bufs.idle)):null,idleG=gain();if(idle)idle.connect(idleG).connect(eng);
 const runL=bufs.engine?run(src(bufs.engine)):null,runG=gain();if(runL)runL.connect(runG).connect(eng);
 // synthesized firing layer: a pulse-like spectrum at the firing frequency and a half-order beat
 const re=new Float32Array(24),im=new Float32Array(24);for(let k=1;k<24;k++){im[k]=Math.pow(k,-1.1)*(k%2?1:.6)}
 const wave=ctx.createPeriodicWave(re,im);
 const o1=ctx.createOscillator();o1.setPeriodicWave(wave);const o2=ctx.createOscillator();o2.type='triangle';
 const synthLP=filt('lowpass',400,1.2),synthG=gain(),o2g=gain(.35);
 o1.connect(synthLP);o2.connect(o2g).connect(synthLP);synthLP.connect(synthG).connect(eng);o1.start(0);o2.start(0);nodes.push(o1,o2);
 // combustion roughness: band-passed noise amplitude-modulated at the firing rate
 const comb=run(src(noise)),combBP=filt('bandpass',700,.9),combAM=gain(.5),combG=gain();
 const amOsc=ctx.createOscillator();amOsc.type='sine';const amDepth=gain(.5);amOsc.connect(amDepth).connect(combAM.gain);amOsc.start(0);nodes.push(amOsc);
 comb.connect(combBP).connect(combAM).connect(combG).connect(eng);
 // --- road and tyres ---
 const road=n=>{const s=run(src(noise,true,.5+Math.random()*.5));return s};
 const humBP=filt('lowpass',160,.8),humG=gain();road().connect(humBP).connect(humG).connect(cabin);
 const grvBP=filt('bandpass',2600,.6),grvAM=gain(0),grvG=gain(1);road().connect(grvBP).connect(grvAM).connect(grvG).connect(cabin);
 const grsBP=filt('bandpass',900,.8),grsG=gain();road().connect(grsBP).connect(grsG).connect(cabin);
 const sq=ctx.createOscillator();sq.type='triangle';sq.frequency.value=1050;const sqV=ctx.createOscillator();sqV.frequency.value=7;const sqVd=gain(28);
 sqV.connect(sqVd).connect(sq.frequency);sq.start(0);sqV.start(0);nodes.push(sq,sqV);
 const sqN=filt('bandpass',1800,3),sqG=gain(),sqTone=gain(.5);sq.connect(sqTone).connect(sqG);road().connect(sqN).connect(sqG);sqG.connect(cabin);
 // --- wind (outside the cab filter, its own shelf) ---
 const wind=bufs.wind?run(src(bufs.wind)):road(),windHP=filt('highpass',200,.5),windG=gain();wind.connect(windHP).connect(windG).connect(master);
 const set=(p,v,t,k=.05)=>p.setTargetAtTime(v,t,k);
 let gravelPhase=0,lastThump=-1;
 // One mixer update from a plain state snapshot (works live and offline).
 function apply(S,t=now(),dt=1/60){
  const rpm=S.rpm,load=clamp(S.throttle,0,1),fire=rpm/60*CYL/2;   // inline six: 3 firings per turn
  const kRun=clamp((rpm-1150)/900,0,1);
  if(idle){set(idle.playbackRate,clamp(fire/FIRE_IDLE,.7,2.2),t,.03);set(idleG.gain,(1-kRun)*(.55+.25*load),t)}
  if(runL){set(runL.playbackRate,clamp(fire/FIRE_RUN,.55,2.6),t,.03);set(runG.gain,kRun*(.35+.45*load),t)}
  set(o1.frequency,fire,t,.02);set(o2.frequency,fire*.5,t,.02);set(amOsc.frequency,fire,t,.02);
  set(synthLP.frequency,180+load*900+rpm*.18,t,.04);set(synthG.gain,.05+.11*load+.04*kRun,t);
  set(combBP.frequency,500+rpm*.25,t);set(combG.gain,.05+.18*load,t);
  // road: speed of the contact patch, split by surface under the wheels in contact
  const v=Math.abs(S.speed),on=S.wheels.filter(w=>w.contact),n=Math.max(1,S.wheels.length);
  const frac=k=>on.filter(w=>w.surface===k).length/n;
  const vs=clamp(v/25,0,1.4);
  set(humG.gain,(frac('asphalt')*.55+frac('dirt')*.4)*vs*.6,t);set(humBP.frequency,90+v*4,t);
  const gr=frac('gravel')+frac('dirt')*.5;gravelPhase+=dt*(5+v*3);
  set(grvAM.gain,gr*clamp(v/8,0,1.2)*(.25+.35*Math.abs(Math.sin(gravelPhase*7.3)*Math.sin(gravelPhase*2.1))),t,.01);
  set(grsG.gain,frac('grass')*clamp(v/10,0,1)*.4,t);
  // tyres: squeal only where there is grip to break (asphalt)
  let slide=0;for(const w of on)if(w.surface==='asphalt')slide=Math.max(slide,w.slide||0);
  const sk=clamp((slide-1.2)/4,0,1);set(sqG.gain,sk*.32,t,.03);set(sq.frequency,900+sk*250+v*3,t,.05);
  // suspension: a thump when a damper moves fast (potholes, kerbs, landings)
  const hit=Math.max(...S.wheels.map(w=>Math.abs(w.compVel||0)));
  if(hit>.9&&t-lastThump>.12){lastThump=t;thump(t,clamp((hit-.9)/2.5,0,1))}
  set(windG.gain,clamp(v*v/900,0,1)*.45,t,.2);set(wind.playbackRate,.8+clamp(v/40,0,.6),t,.3);
  set(cabin.frequency,S.inside?2400:14000,t,.08);
 }
 function thump(t,k){const s=src(noise,false,.5),lp=filt('lowpass',140,1.5),g=gain(0);s.connect(lp).connect(g).connect(cabin);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.45*k+.08,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+.22);s.start(t,Math.random());s.stop(t+.3)}
 // A collision: broadband crunch, a low body boom and some loose rattle (used from milestone B).
 function impact(k,t=now()){k=clamp(k,0,1);thump(t,k);
  const s=src(noise,false,1),bp=filt('bandpass',1200+k*1500,.8),g=gain(0);s.connect(bp).connect(g).connect(cabin);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.6*k,t+.005);g.gain.exponentialRampToValueAtTime(.001,t+.35+k*.4);s.start(t,Math.random());s.stop(t+1);
  if(bufs.rattle&&k>.3){const r=src(bufs.rattle,false,.9+Math.random()*.2),rg=gain(.35*k);r.connect(rg).connect(cabin);r.start(t+.05)}}
 return {apply,impact,master,stop(){for(const s of nodes)try{s.stop()}catch(e){}}}
}

// Snapshot of the physics state the mixer needs.
function snapshot(car){const s=car.vehicle.state;
 return {rpm:s.rpm,throttle:s.throttle,speed:car.vehicle.speed,inside:car.view!=='chase',
  wheels:s.wheels.map(w=>({contact:w.contact,surface:w.surface,slide:w.slide,compVel:w.compVel}))}}

async function decodeAll(ctx,base,names){const out={};
 await Promise.all(names.map(async n=>{try{const r=await fetch(base+n+'.mp3');const ab=await r.arrayBuffer();
  out[n]=await new Promise((res,rej)=>ctx.decodeAudioData(ab,res,rej))}catch(e){out[n]=null}}));return out}
const NAMES=['idle','engine','wind','rattle','start'];

function createAudio({base='assets/audio/'}={}){
 const AC=root.AudioContext||root.webkitAudioContext;if(!AC)return null;
 let ctx=null,mix=null,bufs=null,t0=0;
 const api={get ctx(){return ctx},get mixer(){return mix},
  async start(){if(ctx){ctx.resume();return}ctx=new AC();ctx.resume();
   bufs=await decodeAll(ctx,base,NAMES);mix=buildMixer(ctx,bufs);
   if(bufs.start){const s=ctx.createBufferSource();s.buffer=bufs.start;const g=ctx.createGain();g.gain.value=.5;s.connect(g).connect(ctx.destination);s.start();s.stop(ctx.currentTime+2.2)}},
  update(car,dt){if(!mix||!car.vehicle)return;mix.apply(snapshot(car),ctx.currentTime,dt)},
  impact(k){if(mix)mix.impact(k)}};
 if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(!ctx)return;document.hidden?ctx.suspend():ctx.resume()});
 return api
}
// Offline render of recorded telemetry [{t,...snapshot}] to a 16-bit WAV (for the review video).
async function renderOffline(samples,{base='assets/audio/',rate=44100}={}){
 const dur=samples[samples.length-1].t+.5,OC=root.OfflineAudioContext||root.webkitOfflineAudioContext;
 const ctx=new OC(2,Math.ceil(dur*rate),rate);const bufs=await decodeAll(ctx,base,NAMES);const mix=buildMixer(ctx,bufs);
 let prev=0;for(const s of samples){mix.apply(s,s.t,Math.max(1e-3,s.t-prev));if(s.impact)mix.impact(s.impact,s.t);prev=s.t}
 const out=await ctx.startRendering();const L=out.getChannelData(0),R=out.getChannelData(1),n=L.length;
 const buf=new ArrayBuffer(44+n*4),dv=new DataView(buf);const w=(o,str)=>{for(let i=0;i<str.length;i++)dv.setUint8(o+i,str.charCodeAt(i))};
 w(0,'RIFF');dv.setUint32(4,36+n*4,true);w(8,'WAVE');w(12,'fmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);
 dv.setUint32(24,rate,true);dv.setUint32(28,rate*4,true);dv.setUint16(32,4,true);dv.setUint16(34,16,true);w(36,'data');dv.setUint32(40,n*4,true);
 for(let i=0;i<n;i++){dv.setInt16(44+i*4,clamp(L[i],-1,1)*32767,true);dv.setInt16(46+i*4,clamp(R[i],-1,1)*32767,true)}
 return new Uint8Array(buf)
}
root.RoadAudio={createAudio,buildMixer,snapshot,renderOffline};
})(window);

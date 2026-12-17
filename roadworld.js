// The county road for the opening (docs/ROAD_OPENING_RESET.md §4): a long two-lane
// rural road with real curves and grades, crown, gravel shoulders, ditches, verges,
// fences, poles and field parcels. The same height function feeds the meshes and
// the vehicle physics, so what the wheels touch is what the player sees.
// Textures: Poly Haven (CC0), see assets/road/CREDITS.txt.
(function(root){
'use strict';
// ---------- deterministic noise ----------
function hash(i,j){let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296}
function vnoise(x,y){const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
 const a=hash(i,j),b=hash(i+1,j),c=hash(i,j+1),d=hash(i+1,j+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function fbm(x,y,o=4){let s=0,a=.5,f=1,n=0;for(let i=0;i<o;i++){s+=a*vnoise(x*f,y*f);n+=a;a*=.5;f*=2.03}return s/n}
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t;

// ---------- the road centreline ----------
// Segments: [length, radius (0 straight, + left, - right)]. Radii stay above 450 m:
// a county road a farm truck can hold at 90 km/h, never a race track.
const PLAN=[[420,0],[260,800],[380,0],[300,-560],[520,0],[220,650],[340,0],[280,-900],[620,0],[260,520],[300,0],[240,-700],[900,0]];
const DS=2;
function buildPath(){
 const pts=[];let x=0,z=0,h=0,s=0;            // heading 0 = north (-z)
 const push=()=>pts.push({s,x,z,h});
 push();
 for(const [len,r] of PLAN){
  for(let d=DS;d<=len+1e-6;d+=DS){
   if(r)h+=DS/r;
   x+=-Math.sin(h)*DS;z+=-Math.cos(h)*DS;s+=DS;push()
  }
 }
 // Elevation: long gentle swells and one blind crest (s≈1500) that hides what follows.
 for(const p of pts){
  p.y=5*Math.sin(p.s/520)+2.2*Math.sin(p.s/190+1.3)+3.5*Math.exp(-(((p.s-1500)/140)**2))+1.4*Math.exp(-(((p.s-3200)/90)**2));
 }
 return pts
}

function createRoadWorld(THREE,{scene,renderer,mobile=false,sky='day',base='assets/road/'}={}){
 const path=buildPath(),N=path.length,LEN=path[N-1].s;
 // Spatial hash of centreline samples.
 const CELL=40,grid=new Map();
 path.forEach((p,i)=>{const k=Math.floor(p.x/CELL)+','+Math.floor(p.z/CELL);(grid.get(k)||grid.set(k,[]).get(k)).push(i)});
 // Nearest point on the centreline: arc length s, signed lateral distance d (left +), road height.
 const near={s:0,d:0,y:0,i:0,dist:1e9};
 function nearest(x,z,maxRing=4){
  const cx=Math.floor(x/CELL),cz=Math.floor(z/CELL);let best=-1,bd=1e18;
  for(let r=0;r<=maxRing;r++){
   for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
    if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;
    const list=grid.get((cx+i)+','+(cz+j));if(!list)continue;
    for(const k of list){const p=path[k],dd=(p.x-x)**2+(p.z-z)**2;if(dd<bd){bd=dd;best=k}}
   }
   if(best>=0&&Math.sqrt(bd)<r*CELL)break;
  }
  if(best<0){near.dist=1e9;return near}
  // Refine on the neighbouring segment.
  let k=best,a=path[Math.max(0,k-1)],b=path[Math.min(N-1,k+1)];
  const tx=b.x-a.x,tz=b.z-a.z,tl=Math.hypot(tx,tz)||1,ux=tx/tl,uz=tz/tl;
  const t=Math.max(0,Math.min(tl,(x-a.x)*ux+(z-a.z)*uz));
  const px=a.x+ux*t,pz=a.z+uz*t;
  near.s=a.s+t*(b.s-a.s)/tl;near.i=k;
  // Left of travel is +d. Travel direction (ux,uz); left normal (uz,-ux).
  near.d=(x-px)*uz+(z-pz)*-ux;near.dist=Math.abs(near.d);
  near.y=a.y+(b.y-a.y)*(t/tl);
  return near
 }
 function at(s){ // centreline point and heading at arc length s
  const f=Math.max(0,Math.min(N-1.001,s/DS)),i=Math.floor(f),k=f-i,a=path[i],b=path[i+1];
  return {x:lerp(a.x,b.x,k),z:lerp(a.z,b.z,k),y:lerp(a.y,b.y,k),h:lerp(a.h,b.h,k)}
 }
 // Natural terrain away from the road: rolling ground, a few broad swales.
 const terrain=(x,z)=>(fbm(x/380,z/380,4)-.5)*22+(fbm(x/90+7,z/90,3)-.5)*3.2;
 // ---- road cross-section (metres from centre) ----
 const LANE=3.35,EDGE=3.62,SHOULDER=4.75,DITCH_IN=5.1,DITCH_OUT=9.2,VERGE=15;
 function edgeJitter(s,side){return .09*(vnoise(s*.21,side*7)-.5)+.06*(vnoise(s*1.3,side*3)-.5)}
 function profile(a,s,side){ // height offset from road centre height, and a zone tag
  const e=EDGE+edgeJitter(s,side);
  if(a<e)return .07*(1-(a/e)**2);                                   // crown
  if(a<SHOULDER)return -.015-(a-e)*.07;                              // gravel shoulder falling away
  if(a<DITCH_OUT){const k=(a-SHOULDER)/(DITCH_OUT-SHOULDER);         // ditch: a soft V with a flat bottom
   const depth=.85+.25*(vnoise(s*.03,side)-.5);return -.015-(SHOULDER-e)*.07-depth*Math.pow(Math.sin(Math.PI*k),.8)}
  return -.06
 }
 const H={y:0,zone:0};
 function height(x,z){
  const r=nearest(x,z);
  const nat=terrain(x,z);
  if(r.dist>1e8)return nat;
  const a=r.dist,side=r.d>0?1:-1,ry=r.y;
  const near_=ry+profile(Math.min(a,DITCH_OUT+.01),r.s,side);
  if(a<=DITCH_OUT)return near_;
  // Verge rises gently toward the field; then the field follows natural terrain.
  const fieldNear=ry-.06+(nat-ry)*smooth(DITCH_OUT,260,a);
  return lerp(near_,fieldNear,smooth(DITCH_OUT,VERGE+6,a))
 }
 function surfaceAt(x,z){
  const r=nearest(x,z);const a=r.dist;
  if(a<EDGE+edgeJitter(r.s,r.d>0?1:-1))return 'asphalt';
  if(a<SHOULDER+.2)return 'gravel';
  if(a<DITCH_OUT)return 'dirt';
  return 'grass'
 }
 // Physics query: height, normal from finite differences, surface tag. Small
 // high-frequency roughness on gravel and grass so the tyres feel the ground.
 const G={h:0,n:[0,1,0],surface:'asphalt'};
 function ground(x,z){
  const e=.25,h0=height(x,z),hx=height(x+e,z),hz=height(x,z+e);
  let nx=-(hx-h0)/e,nz=-(hz-h0)/e;const l=Math.hypot(nx,1,nz);
  G.surface=surfaceAt(x,z);
  const rough=G.surface==='asphalt'?.004:G.surface==='gravel'?.018:.03;
  G.h=h0+rough*(vnoise(x*3.1,z*3.1)-.5)+(G.surface==='asphalt'?.006*(vnoise(x*.7,z*.7)-.5):0);
  G.n=[nx/l,1/l,nz/l];return G
 }

 // ---------- textures ----------
 const loader=new THREE.TextureLoader(),maxAniso=renderer.capabilities.getMaxAnisotropy();
 function tex(name,{srgb=true,repeat=true}={}){
  const t=loader.load(base+name+'.webp');
  if(repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.anisotropy=Math.min(mobile?4:8,maxAniso);if(srgb)t.encoding=THREE.sRGBEncoding;return t
 }
 const T={asphalt:tex('asphalt'),asphaltN:tex('asphalt-n',{srgb:false}),asphaltR:tex('asphalt-r',{srgb:false}),
  shoulder:tex('shoulder'),ditch:tex('ditch'),verge:tex('verge'),meadow:tex('meadow'),field:tex('field'),
  shoulderN:tex('shoulder-n',{srgb:false}),vergeN:tex('verge-n',{srgb:false})};

 // ---------- sky and light ----------
 const SKY={day:{file:'sky-day',sunU:.607,sunEl:54.5,rot:4.27,sun:0xfff1dc,sunI:2.3,hemi:[0xbfd3ea,0x6b5a40,.32],fog:0xb9c4cc,fogD:.00042,exposure:1.0},
  dusk:{file:'sky-dusk',sunU:.641,sunEl:5,rot:1.95,sun:0xff9a55,sunI:2.1,hemi:[0x8d90b4,0x3b2b22,.34],fog:0xa99a98,fogD:.00062,exposure:1.0}}[sky];
 const skyTex=loader.load(base+SKY.file+(mobile?'-m':'')+'.webp');skyTex.encoding=THREE.sRGBEncoding;
 const skyMat=new THREE.ShaderMaterial({
  uniforms:{map:{value:skyTex},rot:{value:SKY.rot},crop:{value:.56}},
  vertexShader:'varying vec3 vDir;void main(){vDir=normalize(position);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:`uniform sampler2D map;uniform float rot,crop;varying vec3 vDir;
   void main(){vec3 d=normalize(vDir);float u=atan(d.z,d.x)*0.15915494+.5+rot*0.15915494;float v=asin(clamp(d.y,-1.,1.))*0.31830989+.5;
    float vv=(1.-v)/crop;vec4 c=texture2D(map,vec2(fract(u),1.-clamp(vv,0.,.999)));
    gl_FragColor=vec4(c.rgb,1.);
    #include <encodings_fragment>
   }`,side:THREE.BackSide,depthWrite:false,fog:false});
 const skyMesh=new THREE.Mesh(new THREE.SphereGeometry(4000,48,24),skyMat);skyMesh.renderOrder=-10;skyMesh.frustumCulled=false;scene.add(skyMesh);
 // Sun direction matching the panorama (u → azimuth, rotated with the sky).
 const az=(SKY.sunU-.5)*Math.PI*2-SKY.rot,el=SKY.sunEl*Math.PI/180;
 const sunDir=new THREE.Vector3(Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el)).normalize();
 const sun=new THREE.DirectionalLight(SKY.sun,SKY.sunI);sun.castShadow=true;
 const SH=mobile?1024:2048;sun.shadow.mapSize.set(SH,SH);
 const sc=sun.shadow.camera;sc.left=sc.bottom=-38;sc.right=sc.top=38;sc.near=1;sc.far=240;sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;
 scene.add(sun,sun.target);
 const hemi=new THREE.HemisphereLight(...SKY.hemi);scene.add(hemi);
 scene.fog=new THREE.FogExp2(SKY.fog,SKY.fogD);
 // Image-based light for metal, glass and paint from a small copy of the sky.
 const envTex=loader.load(base+SKY.file+'-env.webp',t=>{
  t.mapping=THREE.EquirectangularReflectionMapping;t.encoding=THREE.sRGBEncoding;
  const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromEquirectangular(t).texture;pm.dispose()
 });

 // ---------- material helper: world-space splat of up to four textures ----------
 function splatMaterial(maps,{scale=[4,4,4,4],normal=null,nScale=.6,rough=.95,macro=true,lines=false,asphaltNormal=null}={}){
  const m=new THREE.MeshStandardMaterial({roughness:rough,metalness:0,vertexColors:true,normalMap:normal||null,normalScale:new THREE.Vector2(nScale,nScale),envMapIntensity:.35});
  m.onBeforeCompile=sh=>{
   sh.uniforms.t0={value:maps[0]};sh.uniforms.t1={value:maps[1]||maps[0]};sh.uniforms.t2={value:maps[2]||maps[0]};sh.uniforms.t3={value:maps[3]||maps[0]};
   sh.uniforms.sc={value:new THREE.Vector4(...scale)};
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 splat;attribute vec2 road;varying vec4 vSplat;varying vec3 vW;varying vec2 vRoad;')
    .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvSplat=splat;vRoad=road;vW=(modelMatrix*vec4(transformed,1.)).xyz;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
    uniform sampler2D t0,t1,t2,t3;uniform vec4 sc;varying vec4 vSplat;varying vec3 vW;varying vec2 vRoad;
    float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n21(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
    vec4 tri(sampler2D t,vec2 uv){ // two rotated samples break the 1k tiling
     vec4 a=texture2D(t,uv);vec4 b=texture2D(t,mat2(.8,-.6,.6,.8)*uv*.37+.31);
     float k=n21(uv*.21);return mix(a,b,smoothstep(.35,.65,k)*.55);}`)
    .replace('#include <map_fragment>',`
    vec2 wp=vW.xz;
    vec4 c0=tri(t0,wp/sc.x),c1=tri(t1,wp/sc.y),c2=tri(t2,wp/sc.z),c3=tri(t3,wp/sc.w);
    vec4 w=vSplat;
    // height-aware blend: grains of the texture poke through at the borders
    w*=vec4(.6+c0.g,.6+c1.g,.6+c2.g,.6+c3.g);w=pow(w,vec4(3.));w/=max(1e-4,w.x+w.y+w.z+w.w);
    vec4 tc=c0*w.x+c1*w.y+c2*w.z+c3*w.w;
    ${macro?'float mac=n21(wp/57.)*.6+n21(wp/13.)*.4;tc.rgb*=.82+.36*mac;':''}
    ${lines?`
    // Paint: a double yellow centre line and white edge lines, worn by wheels and sun.
    float dd=vRoad.y;float ss=vRoad.x;
    float wear=n21(vec2(ss*1.7,dd*9.))*.55+n21(vec2(ss*.13,dd))*.45;
    float dash=step(.5,fract(ss/12.));
    float yl=(1.-smoothstep(.055,.07,abs(dd-.11)))+(1.-smoothstep(.055,.07,abs(dd+.11)))*mix(1.,dash,step(0.,sin(ss*.0021+.7)));
    float wl=(1.-smoothstep(.06,.075,abs(abs(dd)-3.28)));
    float keep=smoothstep(.28,.55,wear)*(.65+.35*c0.r);
    tc.rgb=mix(tc.rgb,vec3(.78,.62,.21),yl*keep*.85);
    tc.rgb=mix(tc.rgb,vec3(.8,.8,.76),wl*keep*.8);
    // tyre polish and oil down the middle of each lane
    float track=exp(-pow((abs(dd)-1.68+.82)/.32,2.))+exp(-pow((abs(dd)-1.68-.82)/.32,2.));
    tc.rgb*=1.-.1*track;tc.rgb=mix(tc.rgb,tc.rgb*vec3(.86,.85,.83),exp(-pow((abs(dd)-1.68)/.4,2.))*.35);
    // edge crumble darkens toward the gravel
    tc.rgb*=1.-.25*smoothstep(3.3,3.65,abs(dd));`:''}
    diffuseColor*=tc;`);
   if(asphaltNormal===false){}
  };
  return m
 }

 // ---------- road and roadside ribbons ----------
 // Road: lateral stations across the crown; roadside: shoulder → ditch → verge.
 const roadD=[-EDGE-.02,-3.3,-2.4,-1.68,-.9,-.11,0,.11,.9,1.68,2.4,3.3,EDGE+.02];
 const sideD=[EDGE-.06,4.2,SHOULDER,5.4,6.2,7.0,7.8,8.6,DITCH_OUT,10.5,12,13.5,VERGE,VERGE+3];
 const CH=360;                                             // metres per chunk for culling
 const roadMat=splatMaterial([T.asphalt],{scale:[3.6,1,1,1],normal:T.asphaltN,nScale:.45,rough:.88,macro:true,lines:true});
 roadMat.roughnessMap=T.asphaltR;
 const sideMat=splatMaterial([T.shoulder,T.ditch,T.verge,T.meadow],{scale:[2.6,3,3.2,7],normal:T.vergeN,nScale:.5});
 const groupRoad=new THREE.Group();scene.add(groupRoad);
 function ribbon(s0,s1,stations,isRoad,side){
  const rows=Math.ceil((s1-s0)/DS)+1,cols=stations.length;
  const pos=new Float32Array(rows*cols*3),uv=new Float32Array(rows*cols*2),road=new Float32Array(rows*cols*2),
   splat=new Float32Array(rows*cols*4),col=new Float32Array(rows*cols*3),idx=[];
  for(let r=0;r<rows;r++){
   const s=Math.min(s1,s0+r*DS),c=at(s);
   const lx=-Math.cos(c.h),lz=Math.sin(c.h);    // left normal of heading (d>0 is left)
   for(let k=0;k<cols;k++){
    let d=stations[k]*(side||1);
    const jitter=isRoad&&(k===0||k===cols-1)?edgeJitter(s,Math.sign(d))*Math.sign(d):0;
    if(!isRoad&&k===0)d=(EDGE+edgeJitter(s,side)-.06)*side;
    d+=jitter;
    const x=c.x+lx*d,z=c.z+lz*d;
    const y=isRoad?c.y+profile(Math.abs(d)-(jitter?Math.abs(jitter):0),s,Math.sign(d)||1)+.012:height(x,z)+.004;
    const o=(r*cols+k);pos.set([x,y,z],o*3);uv.set([d/4,s/4],o*2);road.set([s,d],o*2);
    const a=Math.abs(d);
    if(!isRoad){
     const wSh=1-smooth(SHOULDER-.3,SHOULDER+.5,a),wDi=smooth(SHOULDER-.1,SHOULDER+.8,a)*(1-smooth(DITCH_OUT-1.5,DITCH_OUT+.6,a));
     const wVe=smooth(DITCH_OUT-1.6,DITCH_OUT+.3,a)*(1-smooth(VERGE-2,VERGE+3,a)),wMe=smooth(VERGE-2,VERGE+3,a);
     const n=vnoise(x*.15,z*.15);
     splat.set([wSh,wDi*(.6+.8*n),wVe+wDi*.25*(1-n),wMe],o*4);
     const g=.86+.2*vnoise(x*.05+3,z*.05),gr=1-wSh;col.set([g*lerp(1,.9,gr),g*lerp(1,.88,gr),g*lerp(.97,.64,gr)],o*3)
    }else{splat.set([1,0,0,0],o*4);const g=.95+.1*vnoise(x*.03,z*.03);col.set([g,g,g],o*3)}
   }
  }
  for(let r=0;r<rows-1;r++)for(let k=0;k<cols-1;k++){
   const a=r*cols+k,b=a+1,c=a+cols,d=c+1;
   // winding: rows run along travel (-z), stations to the left
   if((side||1)>0||isRoad)idx.push(a,b,c,b,d,c);else idx.push(a,c,b,b,c,d);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  geo.setAttribute('road',new THREE.BufferAttribute(road,2));geo.setAttribute('splat',new THREE.BufferAttribute(splat,4));
  geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals();
  // Make sure faces point up.
  const nrm=geo.attributes.normal;if(nrm.getY(0)<0){geo.index.array.reverse();geo.computeVertexNormals()}
  const mesh=new THREE.Mesh(geo,isRoad?roadMat:sideMat);mesh.receiveShadow=true;
  if(!isRoad){mesh.material.polygonOffset=true;mesh.material.polygonOffsetFactor=-1}
  return mesh
 }
 for(let s0=0;s0<LEN;s0+=CH){
  const s1=Math.min(LEN,s0+CH);
  groupRoad.add(ribbon(s0,s1,roadD,true,0),ribbon(s0,s1,sideD,false,1),ribbon(s0,s1,sideD,false,-1));
 }

 // ---------- fields: parcels along the road ----------
 // Each side is cut into parcels by arc length; a parcel is dry pasture, stubble or a
 // ploughed strip. Weights go to the terrain splat; crops and fences read the same table.
 const parcels=[];
 for(const side of [-1,1]){let s=0,i=0;while(s<LEN){const len=140+hash(i,side+9)*260;
  const kind=['pasture','stubble','ploughed','pasture','corn'][Math.floor(hash(i,side+3)*5)];parcels.push({side,s0:s,s1:s+len,kind,gate:s+len*(.2+.6*hash(i,side+21))});s+=len;i++}}
 function parcelAt(s,side){for(const p of parcels)if(p.side===side&&s>=p.s0&&s<p.s1)return p;return parcels[0]}

 // ---------- terrain beyond the verge ----------
 const terrainMat=splatMaterial([T.verge,T.meadow,T.field,T.ditch],{scale:[3.2,7,4.5,3],normal:T.vergeN,nScale:.35});
 const groupTerrain=new THREE.Group();scene.add(groupTerrain);
 function mergeGeos(geos){const names=Object.keys(geos[0].attributes),out=new THREE.BufferGeometry();let nv=0,ni=0;
  for(const g of geos){nv+=g.attributes.position.count;ni+=g.index.count}
  for(const n of names){const k=geos[0].attributes[n].itemSize,a=new Float32Array(nv*k);let o=0;for(const g of geos){a.set(g.attributes[n].array,o);o+=g.attributes[n].array.length}out.setAttribute(n,new THREE.BufferAttribute(a,k))}
  const idx=new Uint32Array(ni);let o=0,base=0;for(const g of geos){const src=g.index.array;for(let i=0;i<src.length;i++)idx[o+i]=src[i]+base;o+=src.length;base+=g.attributes.position.count;g.dispose()}
  out.setIndex(new THREE.BufferAttribute(idx,1));out.computeBoundingSphere();return out}
 function terrainChunk(cx,cz,size,res){
  const n=Math.round(size/res)+1,pos=new Float32Array(n*n*3),splat=new Float32Array(n*n*4),col=new Float32Array(n*n*3),road=new Float32Array(n*n*2);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   const x=cx+i*res,z=cz+j*res,o=i*n+j;
   const r=nearest(x,z,8);let y=height(x,z);
   const a=r.dist;
   // Sink terrain under the roadside ribbons so they never z-fight.
   if(a<VERGE+2)y-=.35*(1-smooth(VERGE-1,VERGE+2.5,a));
   pos.set([x,y,z],o*3);road.set([r.s||0,r.d||0],o*2);
   const p=a<1e8?parcelAt(r.s,r.d>0?1:-1):{kind:'pasture'};
   const n1=fbm(x/60,z/60,3),n2=vnoise(x/14,z/14);
   let w=p.kind==='ploughed'?[.1,0,1,.15]:p.kind==='stubble'?[.25,.9,.45,0]:p.kind==='corn'?[.25,.3,.85,0]:[.55+.5*n2,.8*n1,.12,0];
   w=w.map(v=>Math.max(0,v));
   const fade=smooth(VERGE+2,VERGE+12,a);                    // verge grass right next to the fence
   w=[lerp(1,w[0],fade),lerp(.2,w[1],fade),lerp(0,w[2],fade),w[3]];
   splat.set(w,o*4);
   // late-summer tint: grass toward olive gold, ploughed earth stays brown
   const g=.8+.26*fbm(x/140+11,z/140,3),gold=p.kind==='ploughed'?.3:.85+.15*n2;
   col.set([g*lerp(1,.9,gold),g*lerp(1,.88,gold),g*lerp(.93,.62,gold)],o*3)
  }
  const idx=[];for(let i=0;i<n-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+1,c=a+n,d=c+1;idx.push(a,b,c,b,d,c)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  geo.setAttribute('splat',new THREE.BufferAttribute(splat,4));geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.setAttribute('road',new THREE.BufferAttribute(road,2));
  geo.setIndex(idx);geo.computeVertexNormals();if(geo.attributes.normal.getY(0)<0){geo.index.array.reverse();geo.computeVertexNormals()}
  const m=new THREE.Mesh(geo,terrainMat);m.receiveShadow=true;return m
 }
 // Chunks only where the road passes (within 420 m), finer near the road.
 {const seen=new Set(),C=96,blocks=new Map();
  for(let s=0;s<=LEN;s+=24){const c=at(s);
   for(let dx=-5;dx<=5;dx++)for(let dz=-5;dz<=5;dz++){
    const cx=Math.floor(c.x/C)+dx,cz=Math.floor(c.z/C)+dz,k=cx+','+cz;if(seen.has(k))continue;seen.add(k);
    const mx=cx*C+C/2,mz=cz*C+C/2,r=nearest(mx,mz,10),dist=r.dist;
    if(dist>440)continue;
    const res=dist<90?(mobile?4:3):dist<220?8:16;
    const bk=Math.floor(cx*C/384)+','+Math.floor(cz*C/384);if(!blocks.has(bk))blocks.set(bk,[]);
    blocks.get(bk).push(terrainChunk(cx*C,cz*C,C,res).geometry)
   }}
  // One draw per 384 m block instead of one per 96 m chunk (draw calls matter more than vertices on phones).
  for(const geos of blocks.values()){const m=new THREE.Mesh(mergeGeos(geos),terrainMat);m.receiveShadow=true;groupTerrain.add(m)}
 }
 // Far ground out to the horizon: a coarse ring following the natural terrain.
 {const R=3600,seg=72,ring=[0,520,800,1200,1800,2600,R];
  const pos=[],col=[],idx=[],ctr=at(LEN/2);
  for(let a=0;a<=seg;a++)for(let k=0;k<ring.length;k++){
   const ang=a/seg*Math.PI*2,x=ctr.x+Math.cos(ang)*(ring[k]+(k?0:0)),z=ctr.z+Math.sin(ang)*ring[k]*1.45;
   pos.push(x,terrain(x,z)-1.2-(k>4?(k-4)*6:0),z);
   // patchwork of stubble, pasture and ploughed land, fading to haze
   const pk=hash(Math.floor(x/260),Math.floor(z/260)),g=.8+.2*vnoise(x/300,z/300);
   const c=pk<.35?[.62,.5,.3]:pk<.65?[.42,.42,.25]:pk<.85?[.4,.31,.22]:[.33,.36,.22];col.push(c[0]*g,c[1]*g,c[2]*g)}
  for(let a=0;a<seg;a++)for(let k=0;k<ring.length-1;k++){const i=a*ring.length+k,j=i+ring.length;idx.push(i,j,i+1,i+1,j,j+1)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  geo.setIndex(idx);geo.computeVertexNormals();if(geo.attributes.normal.getY(0)<0){geo.index.array.reverse();geo.computeVertexNormals()}
  const far=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,color:0xffffff}));
  far.position.y=-.5;far.renderOrder=-1;scene.add(far)}

 // ---------- fences and poles ----------
 const wood=tex('../boards',{});
 const props=new THREE.Group();scene.add(props);
 const postGeo=new THREE.CylinderGeometry(.055,.07,1.45,6);postGeo.translate(0,.62,0);
 const postMat=new THREE.MeshStandardMaterial({color:0x8a7a66,map:wood,roughness:.9});
 const posts=[],wires=[];
 for(const side of [-1,1]){
  let last=null;
  for(let s=4;s<LEN;s+=3.2){
   const p=parcelAt(s,side);if(Math.abs(s-p.gate)<3.5){last=null;continue}   // field gates
   const c=at(s),d=(16.3+.25*(vnoise(s*.05,side)-.5))*side,lx=-Math.cos(c.h),lz=Math.sin(c.h);
   const x=c.x+lx*d,z=c.z+lz*d,y=height(x,z);
   const lean=(hash(Math.floor(s),side)-.5)*.09;
   posts.push({x,y,z,lean,yaw:c.h+hash(Math.floor(s)+3,side)*3});
   if(last)for(const hgt of [.55,.88,1.18])wires.push(last.x,last.y+hgt,last.z,x,y+hgt,z);
   last={x,y,z}
  }
 }
 {const im=new THREE.InstancedMesh(postGeo,postMat,posts.length),o=new THREE.Object3D();
  posts.forEach((p,i)=>{o.position.set(p.x,p.y-.05,p.z);o.rotation.set(p.lean,p.yaw,p.lean*.6);o.updateMatrix();im.setMatrixAt(i,o.matrix)});
  im.castShadow=im.receiveShadow=true;props.add(im);
  const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(wires,3));
  props.add(new THREE.LineSegments(wg,new THREE.LineBasicMaterial({color:0x3c3a36,transparent:true,opacity:.75})))}
 // Utility poles on the west side with sagging wires.
 {const poles=[],lines=[];const poleGeo=new THREE.CylinderGeometry(.13,.17,9.5,7);poleGeo.translate(0,4.4,0);
  const armGeo=new THREE.BoxGeometry(2.3,.12,.12);armGeo.translate(0,8.6,0);
  let prev=null;
  for(let s=10;s<LEN;s+=52){const c=at(s),d=-19.5,lx=-Math.cos(c.h),lz=Math.sin(c.h),x=c.x+lx*d,z=c.z+lz*d,y=height(x,z);
   poles.push({x,y,z,h:c.h,lean:(hash(s|0,5)-.5)*.05});
   if(prev)for(const off of [-1,0,1]){const ax=prev.x+Math.cos(prev.h)*off,az=prev.z-Math.sin(prev.h)*off,bx=x+Math.cos(c.h)*off,bz=z-Math.sin(c.h)*off;
    for(let k=0;k<12;k++){const t0=k/12,t1=(k+1)/12,sag=t=>-1.1*4*t*(1-t);
     lines.push(lerp(ax,bx,t0),lerp(prev.y,y,t0)+8.7+sag(t0),lerp(az,bz,t0),lerp(ax,bx,t1),lerp(prev.y,y,t1)+8.7+sag(t1),lerp(az,bz,t1))}}
   prev={x,y,z,h:c.h}}
  const pm=new THREE.MeshStandardMaterial({color:0x6d5b48,map:wood,roughness:.92});
  for(const g of [poleGeo,armGeo]){const im=new THREE.InstancedMesh(g,pm,poles.length),o=new THREE.Object3D();
   poles.forEach((p,i)=>{o.position.set(p.x,p.y-.2,p.z);o.rotation.set(p.lean,p.h+Math.PI/2,0);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.castShadow=true;props.add(im)}
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));
  props.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x202020,transparent:true,opacity:.6})))}

 // ---------- vegetation: baked impostors ----------
 // Trees are Poly Haven CC0 models baked offline into 8 side views (tools in HANDOFF);
 // each instance is a quad that turns to the camera and cross-fades the two nearest views.
 // In the shadow pass the same quad turns to the sun, so the cast shadow keeps the crown shape.
 // Plants use one front view per variant (cell) and turn around their vertical axis.
 const veg=new THREE.Group();scene.add(veg);
 const wind={t:0,amp:1};
 const VS=`
  attribute vec3 tint;attribute float cell;
  uniform vec4 frame; uniform vec2 off; uniform vec3 grid; uniform float time,windAmp; uniform vec3 sunH;
  varying vec2 vUv,vUvB;varying float vK;varying vec3 vTint;varying float vBack;
  #include <fog_pars_vertex>
  void main(){
   vec3 ctr=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
   float sc=length(instanceMatrix[0].xyz);
   float th=atan(-instanceMatrix[0].z,instanceMatrix[0].x);
   vec2 o=vec2(off.x*cos(th)+off.y*sin(th),-off.x*sin(th)+off.y*cos(th))*sc;
   vec3 base=ctr+vec3(o.x,0.,o.y);
   vec2 d=normalize(cameraPosition.xz-base.xz+1e-4);
   vec3 rt=vec3(d.y,0.,-d.x);
   float h=mix(frame.y,frame.z,position.y);
   float sway=windAmp*position.y*position.y*(sin(time*1.3+ctr.x*.21+ctr.z*.17)*.6+sin(time*2.9+ctr.z*.5)*.25)*frame.w;
   vec3 wp=base+rt*(position.x*frame.x*sc+sway*sc)+vec3(0.,h*sc,0.);
   float cx,cy;
   #ifdef VIEWS
    // Column i was baked from angle i/N of a turn around the model.
    float f=fract((atan(d.x,d.y)-th)/6.2831853)*grid.x, i0=floor(f), i1=mod(i0+1.,grid.x); vK=f-i0;
    vUv=vec2((i0+position.x*.5+.5)/grid.x,position.y); vUvB=vec2((i1+position.x*.5+.5)/grid.x,position.y);
   #else
    cx=mod(cell,grid.x); cy=floor(cell/grid.x);
    vUv=vec2((cx+position.x*.5+.5)/grid.x,1.-(cy+1.-position.y)/grid.y); vUvB=vUv; vK=0.;
   #endif
   vTint=tint;
   // Seen against the sun the baked front lighting is wrong: fade toward a silhouette.
   vBack=max(0.,dot(-d,sunH.xz))*sunH.y;
   vec4 mvPosition=viewMatrix*vec4(wp,1.);gl_Position=projectionMatrix*mvPosition;
   #include <fog_vertex>
  }`;
 const FS=`
  uniform sampler2D map;uniform vec3 light;uniform float cut;uniform vec2 texSize;
  varying vec2 vUv,vUvB;varying float vK;varying vec3 vTint;varying float vBack;
  #include <packing>
  #include <fog_pars_fragment>
  void main(){
   vec4 a=texture2D(map,vUv),b=texture2D(map,vUvB),c=mix(a,b,vK);
   // Mip levels average thin blades into faint alpha: boost alpha by the sampled LOD so
   // grass keeps its coverage with distance instead of dissolving (alpha-tested foliage trick).
   vec2 px=vUv*texSize;float lod=max(0.,.5*log2(max(dot(dFdx(px),dFdx(px)),dot(dFdy(px),dFdy(px)))));
   c.a*=1.+lod*.32;
   if(c.a<cut)discard;
   #ifdef DEPTH
    gl_FragColor=packDepthToRGBA(gl_FragCoord.z);
   #else
    vec3 col=pow(c.rgb,vec3(2.2))*vTint*light*(1.-.62*vBack);
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
    #include <fog_fragment>
   #endif
  }`;
 function impostor(file,{grid,frame,off=[0,0],views=false,count,cut=.5,light}){
  const t=new THREE.TextureLoader().load(base+file+(mobile&&views?'-m':'')+'.webp');
  t.encoding=THREE.LinearEncoding;t.anisotropy=4;t.flipY=true;
  const u={map:{value:t},frame:{value:new THREE.Vector4(...frame)},off:{value:new THREE.Vector2(...off)},grid:{value:new THREE.Vector3(...grid)},
   time:{value:0},windAmp:{value:1},light:{value:new THREE.Color(...light)},cut:{value:cut},sunH:{value:new THREE.Vector3(sunDir.x,0,sunDir.z).normalize().setY(sky==='dusk'?1:.45)},texSize:{value:new THREE.Vector2(views?(mobile?2048:4096):2048,views?(mobile?256:512):512)}};
  const defs=views?{VIEWS:1}:{};
  const mat=new THREE.ShaderMaterial({uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{}]),vertexShader:VS,fragmentShader:FS,defines:defs,fog:true,side:THREE.DoubleSide,extensions:{derivatives:true}});
  Object.assign(mat.uniforms,u);
  const depth=new THREE.ShaderMaterial({uniforms:u,vertexShader:VS.replace('#include <fog_pars_vertex>','').replace('#include <fog_vertex>',''),
   fragmentShader:FS.replace('#include <fog_pars_fragment>','').replace(/#include <(tonemapping|encodings|fog)_fragment>/g,''),defines:{...defs,DEPTH:1},side:THREE.DoubleSide,extensions:{derivatives:true}});
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
  return {mat,depth,g,u}
 }
 const dusk=sky==='dusk',L=dusk?[.62,.5,.42]:[1.02,1,.97];
 // frame = [half width, bottom, top, sway]; off = bake centre (x,z) relative to the trunk.
 const TREES=[
  impostor('tree-oak',{views:true,grid:[8,1,0],frame:[2.146,1.686-2.146,1.686+2.146,.05],off:[.052,.921],light:L}),
  impostor('tree-ash',{views:true,grid:[8,1,0],frame:[2.324,2.254-2.324,2.254+2.324,.06],off:[.149,.764],light:L}),
  impostor('tree-elm',{views:true,grid:[8,1,0],frame:[2.564,2.493-2.564,2.493+2.564,.05],off:[.033,-.175],light:L})];
 const PLANTS=impostor('plants',{grid:[8,2,0],frame:[.5,0,1,.12],cut:.4,light:L});
 // Cell weights: dense dry clumps dominate; tall stems, green tufts and nettles are accents.
 const CW=[.5,.4,1.4,1.3,1.6,1.4,1,.35,.8,.9,.9,.3,.1,.07,0,0],CWS=CW.reduce((a,b)=>a+b);
 function pickCell(r){let t=r*CWS;for(let i=0;i<CW.length;i++){t-=CW[i];if(t<=0)return i}return 2}
 const PSIZE=[.335,.246,.23,.209,.34,.295,.192,.23,.163,.272,.376,.376,.225,.225,2.245,2.146];  // baked cell size (m)
 const treeList=[[],[],[]];
 const YARDS=[[620,1,70],[1880,-1,95],[3050,1,60],[4300,-1,80]];   // [s, side, offset] of each farm yard
 function addTree(x,z,kind,scale){const r=nearest(x,z,8);if(r.dist<19.5)return;   // keep clear of the fence line
  treeList[kind].push({x,y:height(x,z),z,s:scale,yaw:hash(x*7|0,z*7|0)*6.283})}
 {let n=0;
  for(const p of parcels){const side=p.side;
   const lat=s=>{const c=at(s);return [c,-Math.cos(c.h),Math.sin(c.h)]};
   // Windbreaks along some parcel boundaries, running away from the road.
   if(hash(n,77)<.42){const [c,lx,lz]=lat(p.s0),hx=Math.sin(c.h),hz=Math.cos(c.h);let d=22+hash(n,3)*6;
    const kind=hash(n,5)<.5?1:2,len=80+hash(n,8)*220;
    while(d<len){const j=(hash(n,d|0)-.5)*2.2;addTree(c.x+lx*d*side+hx*j,c.z+lz*d*side+hz*j,hash(d|0,n)<.8?kind:0,2.1+hash(d|0,n+1)*.9);d+=6+hash(n,d*3|0)*5}}
   // A few lone trees in pasture.
   if(p.kind==='pasture')for(let k=0;k<1+hash(n,11)*3;k++){const s=p.s0+(p.s1-p.s0)*hash(n,20+k),[c,lx,lz]=lat(s),d=(30+hash(n,30+k)*140)*side;
    addTree(c.x+lx*d,c.z+lz*d,0,2.4+hash(n,40+k)*1.1)}
   // A back hedge line at the far end of the parcel.
   if(hash(n,90)<.55){const dd=(110+hash(n,91)*120);for(let s=p.s0;s<p.s1;s+=7+hash(s|0,n)*8){const [c,lx,lz]=lat(s),d=(dd+(vnoise(s*.02,n)-.5)*20)*side;
    addTree(c.x+lx*d,c.z+lz*d,hash(s|0,n+2)<.6?2:1,1.9+hash(s|0,n+3)*1.1)}}
   n++}
  // Shade trees around the farm yards (buildings are loaded further down).
  YARDS.forEach(([s,side,d],i)=>{const c=at(s),lx=-Math.cos(c.h),lz=Math.sin(c.h);
   for(let k=0;k<8;k++){const a=k/8*6.283+hash(i,k),r=20+hash(k,i)*14;addTree(c.x+lx*d*side+Math.cos(a)*r,c.z+lz*d*side+Math.sin(a)*r,k%3?0:2,2.6+hash(i,k+9)*.9)}});
  // Woodlots: loose clusters well off the road that break the horizon line.
  for(let w=0;w<(mobile?9:14);w++){const s=(w+.5)/14*LEN+(hash(w,61)-.5)*200,side=hash(w,62)<.5?-1:1,c=at(Math.max(0,Math.min(LEN,s)));
   const d=(90+hash(w,63)*300)*side,cx=c.x-Math.cos(c.h)*d,cz=c.z+Math.sin(c.h)*d,R=22+hash(w,64)*30,N=20+(hash(w,65)*40|0);
   for(let k=0;k<N;k++){const a=hash(w*97+k,66)*6.283,rr=R*Math.sqrt(hash(w*97+k,67));addTree(cx+Math.cos(a)*rr,cz+Math.sin(a)*rr*.7,hash(w,k)<.55?2:1,2.2+hash(k,w)*1.2)}}
  // Occasional trees right behind the fence, never on the inside of curves near the road.
  for(let s=60;s<LEN;s+=40+hash(s|0,9)*120){const side=hash(s|0,4)<.5?-1:1,c=at(s),d=(21+hash(s|0,6)*7)*side;
   addTree(c.x-Math.cos(c.h)*d,c.z+Math.sin(c.h)*d,Math.floor(hash(s|0,7)*3),2+hash(s|0,8)*1.2)}
 }
 const treeChunks=[];
 function instanced(I,list,chunk,fill){const by=new Map();
  for(const it of list){const k=Math.floor(it.x/chunk)+','+Math.floor(it.z/chunk);if(!by.has(k))by.set(k,[]);by.get(k).push(it)}
  const out=[];
  for(const arr of by.values()){const m=new THREE.InstancedMesh(I.g,I.mat,arr.length),o=new THREE.Object3D();
   const tint=new Float32Array(arr.length*3),cell=new Float32Array(arr.length);let cx=0,cz=0;
   arr.forEach((it,i)=>{o.position.set(it.x,it.y-.08,it.z);o.rotation.set(0,it.yaw,0);o.scale.setScalar(it.s);o.updateMatrix();m.setMatrixAt(i,o.matrix);
    fill(it,tint,cell,i);cx+=it.x;cz+=it.z});
   m.geometry=I.g.clone();m.geometry.setAttribute('tint',new THREE.InstancedBufferAttribute(tint,3));m.geometry.setAttribute('cell',new THREE.InstancedBufferAttribute(cell,1));
   m.customDepthMaterial=I.depth;m.frustumCulled=false;m.center=new THREE.Vector2(cx/arr.length,cz/arr.length);
   veg.add(m);out.push(m)}
  return out}
 TREES.forEach((I,k)=>treeChunks.push(...instanced(I,treeList[k],240,(it,tint,cell,i)=>{
  const v=.86+.22*hash(it.x|0,it.z|0),dry=hash(it.z|0,it.x|0)*.12;tint.set([v*(1+dry),v,v*(1-dry*1.5)],i*3)})));
 treeChunks.forEach(m=>{m.castShadow=true;m.far=2600});
 // Grass and weeds: dense on the verges and along the fence, sparse in the fields.
 const plants=[];
 {const step=mobile?.7:.3;
  for(let s=2;s<LEN;s+=step)for(const side of [-1,1]){
   const c=at(s),lx=-Math.cos(c.h),lz=Math.sin(c.h),hx=-Math.sin(c.h),hz=-Math.cos(c.h);
   for(let k=0;k<4;k++){const r=hash((s*13|0)+k*7,side*5+k),q=hash((s*7|0)+k*5,side+k*3);
    // Bias toward the fence and the ditch rim; leave the shoulder mostly clear.
    let d=k===0?4.9+q*q*4:k===1?15.3+(q-.5)*2.6:k===2?9.5+q*6.5:12+q*5;
    if(k===0&&r<.55)continue;
    const along=(hash(s*31|0,k+side)-.5)*step;const x=c.x+lx*d*side+hx*along,z=c.z+lz*d*side+hz*along;
    const nn=nearest(x,z,4);if(nn.dist<4.7)continue;
    const patch=fbm(x/9,z/9,2);if(patch<.3&&k===0)continue;
    const cell=pickCell(hash(x*9|0,z*9|0));
    const tall=k===1?1.25:1;
    plants.push({x,y:height(x,z),z,yaw:0,s:PSIZE[cell]*(1.9+patch*2.2)*tall,cell})}}
  for(let i=0;i<(mobile?25000:90000);i++){const s=hash(i,1)*LEN,side=hash(i,2)<.5?-1:1,c=at(s),d=(17+hash(i,3)**2.2*80)*side,x=c.x-Math.cos(c.h)*d,z=c.z+Math.sin(c.h)*d;
   const p=parcelAt(s,side);if(p.kind==='ploughed')continue;
   const cell=pickCell(hash(i,4));plants.push({x,y:height(x,z),z,yaw:0,s:PSIZE[cell]*(2.4+hash(i,5)*2.2),cell})}
 }
 const plantChunks=instanced(PLANTS,plants,120,(it,tint,cell,i)=>{const v=.82+.28*hash(it.x*3|0,it.z*3|0);tint.set([v,v*.97,v*.9],i*3);cell[i]=it.cell});
 plantChunks.forEach(m=>{m.far=mobile?110:170});
 const vegMats=[...TREES,PLANTS];

 // ---------- farmsteads ----------
 // Existing project models (pump house, windmill, loft tower) grouped into yards set back from the road.
 const farms=[];
 {const gl=typeof THREE.GLTFLoader==='function'?new THREE.GLTFLoader():null;
  const yards=YARDS;
  if(gl){const load=f=>new Promise(r=>gl.load(f,g=>r(g.scene),undefined,()=>r(null)));
   Promise.all(['assets/pumphouse.glb','assets/mill.glb','assets/lofttower.glb','assets/blacktruck.glb'].map(load)).then(([pump,mill,loft,truck])=>{
    yards.forEach(([s,side,d],i)=>{const c=at(s),lx=-Math.cos(c.h),lz=Math.sin(c.h),fx=-Math.sin(c.h),fz=-Math.cos(c.h);
     const put=(src,dl,df,rot,sc=1)=>{if(!src)return;const o=src.clone();const x=c.x+lx*(d+dl)*side+fx*df,z=c.z+lz*(d+dl)*side+fz*df;
      o.position.set(x,height(x,z)-.15,z);o.rotation.y=c.h+rot;o.scale.setScalar(sc);
      o.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true}});scene.add(o);farms.push(o)};
     put(pump,0,0,side>0?-Math.PI/2:Math.PI/2);put(loft,10,-14,hash(i,1)*6);if(i%2===0)put(mill,-6,26,hash(i,2)*6);
     if(i===1)put(truck,-14,-9,.35);   // the rival's tow truck, parked in the second yard for now (milestone B drives it)
    })})}
 }
 // ---------- per-frame ----------
 const _v=new THREE.Vector3();
 function update(focus,dt=1/60){
  wind.t+=dt;for(const I of vegMats){I.u.time.value=wind.t;I.u.windAmp.value=wind.amp}
  for(const m of plantChunks){const dx=m.center.x-focus.x,dz=m.center.y-focus.z;m.visible=dx*dx+dz*dz<m.far*m.far}
  for(const m of treeChunks){const dx=m.center.x-focus.x,dz=m.center.y-focus.z;m.visible=dx*dx+dz*dz<m.far*m.far}
  // Shadow camera follows the player.
  sun.position.copy(focus).addScaledVector(sunDir,120);sun.target.position.copy(focus);sun.target.updateMatrixWorld();
  skyMesh.position.copy(focus);
 }
 const start=at(30);
 return {scene,ground,height,surfaceAt,nearest,at,path,length:LEN,parcels,parcelAt,update,sun,sunDir,hemi,
  start:{x:start.x,z:start.z,yaw:start.h},T,splatMaterial,noise:{vnoise,fbm,hash},profile:{LANE,EDGE,SHOULDER,DITCH_OUT,VERGE}};
}
const api={createRoadWorld,buildPath};
if(typeof module!=='undefined')module.exports=api;else root.RoadWorld=api;
})(typeof window!=='undefined'?window:globalThis);

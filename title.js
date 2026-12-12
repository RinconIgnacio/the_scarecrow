// Start the title independently of the 3D scene and its assets.
(function(){
 const menu=document.getElementById('start');
 const video=document.getElementById('coverVideo');
 const canvas=document.getElementById('title-cover-motion');
 const toggle=document.getElementById('coverToggle');
 const steady=document.getElementById('steady');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 try{steady.checked=localStorage.getItem('the-scarecrow.steady')==='true'}catch{}
 let override=null,active=false,fallback=false,frame=0,last=0,watch=0;
 let draw,art;
 function label(){
  const en=document.documentElement.lang==='en';
  toggle.title=active?(en?'Pause cover':'Pausar portada'):(en?'Animate cover':'Animar portada');
  toggle.setAttribute('aria-label',toggle.title);
  toggle.setAttribute('aria-pressed',String(active));
 }
 function tick(now){
  if(!active)return;
  if(now-last>=1000/24){
   draw(now/1000);
   last=now;
  }
  frame=requestAnimationFrame(tick);
 }
 function useCanvas(){
  if(!active||fallback)return;
  fallback=true;
  clearTimeout(watch);
  video.pause();
  video.hidden=true;
  if(draw){
   canvas.hidden=false;
   menu.dataset.coverMotion='canvas';
   frame=requestAnimationFrame(tick);
   return;
  }
  art=new Image();
  art.onload=()=>{
   draw=coverRenderer(canvas,art);
   if(active&&fallback){
    canvas.hidden=false;
    menu.dataset.coverMotion='canvas';
    frame=requestAnimationFrame(tick);
   }
  };
  art.onerror=()=>{override=false;sync()};
  art.src=video.poster;
 }
 function monitor(){
  clearTimeout(watch);
  const at=video.currentTime;
  watch=setTimeout(()=>{
   if(!active||fallback)return;
   if(video.paused||video.currentTime===at)useCanvas();
   else monitor();
  },1800);
 }
 function sync(){
  const visible=!document.hidden&&!menu.hidden&&!menu.classList.contains('hide');
  const wanted=override===null?!(steady.checked||reduced.matches):override;
  const run=visible&&wanted;
  if(run===active&&menu.dataset.coverMotion)return;
  active=run;
  label();
  if(!run){
   clearTimeout(watch);
   cancelAnimationFrame(frame);
   video.pause();
   canvas.hidden=video.hidden=true;
   menu.dataset.coverMotion=visible?'reduced':'paused';
   return;
  }
  menu.dataset.coverMotion='loading';
  fallback=false;
  video.muted=true;
  video.hidden=false;
  monitor();
  video.play().catch(useCanvas);
 }
 video.addEventListener('playing',()=>{
  if(active&&!fallback)menu.dataset.coverMotion='video';
 });
 toggle.onclick=()=>{override=!active;sync()};
 function resetPreference(){override=null;sync()}
 steady.addEventListener('change',resetPreference);
 if(reduced.addEventListener)reduced.addEventListener('change',resetPreference);
 else reduced.addListener(resetPreference);
 new MutationObserver(sync).observe(menu,{attributes:true,attributeFilter:['class','hidden']});
 document.addEventListener('visibilitychange',sync);
 document.addEventListener('localechange',label);
 window.addEventListener('pageshow',sync);
 sync();
})();

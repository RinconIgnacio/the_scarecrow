{
 const lines=[],check=(ok,label)=>lines.push((ok?'PASS ':'FAIL ')+label);
 const sky=farm.sky.material.uniforms;
 const state=()=>[amb.color.getHex(),amb.groundColor.getHex(),amb.intensity,moon.color.getHex(),
  moon.intensity,scene.fog.color.getHex(),scene.fog.density,...moon.position.toArray()].join(',');
 const nightLight=state(),density=scene.fog.density;
 if(typeof farm.sunset!=='function')check(false,'Route 9 can fade the daylight');
 else{
  farm.sunset(1,amb,moon);
  const dayLight=state(),clear=scene.fog.density;
  check(sky.sunset.value===1&&moon.color.r>moon.color.b&&clear<density,'low sunlight and a longer view');
  check(farm.update(7.06,false)===0,'no lightning in clear sky');
  farm.sunset(.5,amb,moon);
  check(sky.sunset.value===.5&&scene.fog.density>clear&&scene.fog.density<density,'mist closes in');
  farm.sunset(1,amb,moon);
  check(dayLight===state(),'replaying the opening does not accumulate light');
  farm.sunset(0,amb,moon);
  check(sky.sunset.value===0&&nightLight===state(),'skipping restores the original storm');
  check(farm.update(7.06,false)>.4,'lightning returns');
  scene.fog.density=.012;
  farm.sunset(0,amb,moon);
  check(scene.fog.density===.012,'later cutscenes keep their own fog')
 }
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}

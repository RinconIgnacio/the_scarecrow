// Exercise the web path from the bundled probe. Advance only the idle timer.
(async()=>{
 const original={XMLHttpRequest,setTimeout,clearTimeout,embeddedAudio:window.embeddedAudio};
 const lines=[],check=(ok,name)=>lines.push((ok?'PASS ':'FAIL ')+name);
 const requests=[],pending=new Set();
 try{
  window.embeddedAudio=null;
  window.setTimeout=(fn,ms,...args)=>{
   if(ms!==15000)return original.setTimeout.call(window,fn,ms,...args);
   pending.add(fn);return fn
  };
  window.clearTimeout=id=>{if(!pending.delete(id))original.clearTimeout.call(window,id)};
  window.XMLHttpRequest=class{
   open(method,url){this.url=url}
   abort(){this.onabort();this.onloadend()}
   send(){
    requests.push(this.url);
    if(requests.length===1)return;
    this.status=requests.length===2?200:503;
    this.response=new TextEncoder().encode('{"asset":{"version":"2.0"},"scenes":[{}]}').buffer;
    queueMicrotask(()=>{this.onload();this.onloadend()})
   }
   constructor(){current=this}
  };
  let current;
  const result=readModel('test.glb?v=1'),first=[...pending][0];
  current.onprogress();
  check(pending.size===1&&!pending.has(first),'Progress renews the idle timer');
  [...pending][0]();
  const model=await result;
  check(model.scene&&requests.join(',')==='test.glb?v=1,test.glb?v=1&retry=1','Retry parses the model after a stall and keeps its version');
  const failed=await readModel('missing.glb').then(()=>false,()=>true);
  check(failed&&requests.slice(2).join(',')==='missing.glb,missing.glb?retry=1','Repeated failure returns control after one retry');
  check(!pending.size,'No idle timers remain after success or failure')
 }catch(e){lines.push('THROW '+e.stack)}
 finally{Object.assign(window,original)}
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
})();

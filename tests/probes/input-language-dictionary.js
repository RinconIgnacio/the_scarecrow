// Brief item: every on-screen string has an English entry in language.js.
// Run: tests/probe.sh input-language-dictionary
// Switches to English with the real language button, then asks the game's own translate() about
//  (1) every string in the live data (campaign goals, story, item labels and notes, marks, doors),
//  (2) every string literal the game's scripts pass to msg / tr / subtitle / card / speak / label,
//  (3) every piece of text and every aria-label/title in the page (compared before and after the switch),
//  (4) the text painted into the station's and the farm's sign textures.
// A string "has an English entry" when translate() returns something different from the Spanish.
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>log((ok?'PASS ':'FAIL ')+name+' :: '+val);
const _raf=window.requestAnimationFrame,_render=renderer.render,_delta=clock.getDelta,lang0=language.current;
try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const es=()=>document.querySelector('[data-lang=es]').click(),enOn=()=>document.querySelector('[data-lang=en]').click();
 es();
 const NEUTRAL=/^(THE|SCARECROW|REC|SP|ES|EN|\/|E|C|G|Q|Z|F|RUN|NV|II|CAM|2×|↑|N|WASD|Shift|Esc|␣|Zoom|General|MIC|NV OFF|NV ON|Español|English|C \/ Ctrl|Low Pressure Swells — Low Bass Continuation ·|Música \/ Music|● REC \/ 07|Zoom 2×|[\d\s:%°×./·●▸—-]*)$/;
 // (3a) DOM text in Spanish
 const walk=()=>{const out=new Map();const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);for(let n;n=w.nextNode();){const p=n.parentElement;if(!p||p.closest('script,style,svg'))continue;const t=n.textContent.trim().replace(/\s+/g,' ');if(t)out.set(n,t)}return out};
 const attrs=()=>[...document.querySelectorAll('[aria-label],[title]')].flatMap(el=>['aria-label','title'].filter(a=>el.hasAttribute(a)).map(a=>[el,a,el.getAttribute(a)]));
 $('chapters').hidden=false;$('chapters').onclick();const esText=walk(),esAttr=attrs();chapterMenu.close();
 enOn();
 const has=s=>tr(s)!==s;
 // (1) live data
 const data={
  'campaign goals, titles, lines':CAMPAIGN.flatMap(c=>[c.title,c.say,...c.goals.flatMap(g=>[g.text,g.say,g.note,g.early,g.label,g.miss,...Object.values(g.items||{}).flat()])]).flat().filter(Boolean),
  'chapter numbers':CAMPAIGN.map(c=>'CAPÍTULO '+ROMAN[c.chapter-1]),
  'story (beat cards, tapes, scene lines)':[...STORY.chapters.flat(),...STORY.tapes.map(t=>t.line),...Object.values(STORY.scenes).flat().map(s=>s.line)].filter(Boolean),
  'item labels and notes':allItems.flatMap(o=>[o.label,o.note]).filter(Boolean),
  'part names':Object.values(NAMES),
  'wall-mark clues':Object.values(zones).flatMap(z=>z.marks.map(m=>m.clue)).filter(Boolean),
 };
 let total=0;const missing=[];
 for(const [k,list] of Object.entries(data)){const u=[...new Set(list)],m=u.filter(s=>!has(s));total+=u.length;missing.push(...m.map(s=>k+': '+s));
  T(m.length===0,`data: ${k} all have English`,`${u.length} strings, ${m.length} missing${m.length?': '+m.join(' | '):''}`)}
 // (2) literals handed to the text functions in the game's own scripts
 // the game's own scripts (not three.js, not the embedded assets), without this probe's text
 const vendor=new RegExp('THREE[.]Loader|@'+'license'),mark='// Brief item: every on-screen'+' string';
 const src=[...document.scripts].map(s=>s.textContent.split(mark)[0]).filter(t=>t.length<200000&&!vendor.test(t)&&/function|=>/.test(t)).join('\n');
 const lits=new Map();
 // fieldmap.js label(text,x,y,size,ink,font) also takes a font name: not on-screen text
 const fontNames=new Set([...document.fonts].map(f=>f.family.replace(/["']/g,'')));
 const re=/\b(msg|tr|subtitle|card|speak|label|translate)\(/g;
 for(let m;m=re.exec(src);){let i=re.lastIndex,depth=1,q=null;const start=i;
  for(;i<src.length&&depth;i++){const ch=src[i];if(q){if(ch==='\\')i++;else if(ch===q)q=null}else if(ch==="'"||ch==='"'||ch==='`')q=ch;else if(ch==='(')depth++;else if(ch===')')depth--}
  const arg=src.slice(start,i-1);
  for(const s of arg.matchAll(/'((?:\\.|[^'\\\n])*)'|"((?:\\.|[^"\\\n])*)"/g)){const v=(s[1]??s[2]).replace(/\\'/g,"'");
   // skip code strings: compared values (x==='truck'), placeholders ({item}), selectors and ids
   if(/[A-Za-zÁÉÍÓÚÑáéíóúñ]{2}/.test(v)&&!/^[#.{\[]\w*[}\]]?$/.test(v)&&!/[=!]=\s*$/.test(arg.slice(0,s.index))&&!/^(Key|Arrow|Shift|Control)\w+$/.test(v)&&!fontNames.has(v))lits.set(v,m[1])}}
 // door prompts are plain label values in doors.js
 for(const m of src.matchAll(/label\s*[:=][^;,}]*?'((?:\\.|[^'\\\n])*)'(?:\s*:\s*'((?:\\.|[^'\\\n])*)')?/g))for(const v of [m[1],m[2]])if(v&&/[a-záéíóú]{2} /.test(v))lits.set(v,'label');
 const litMissing=[...lits].filter(([s])=>!has(s)&&!NEUTRAL.test(s)&&!/ $/.test(s));// a trailing space is a concatenation prefix ('CAPÍTULO '+numeral), checked whole above
 log(`literals passed to msg/tr/subtitle/card/speak/label in the game scripts: ${lits.size}: ${[...lits.keys()].join(' | ')}`);
 T(litMissing.length===0,'source: every literal shown through msg/tr/subtitle/card/label has English',`${litMissing.length} missing${litMissing.length?': '+litMissing.map(([s,f])=>f+'("'+s+'")').join(' | '):''}`);
 // (3b) DOM after the switch
 $('chapters').onclick();const enText=walk(),enAttr=attrs();chapterMenu.close();$('chapters').hidden=true;
 const same=[...esText].filter(([n,t])=>enText.get(n)===t&&/[A-Za-zÁÉÍÓÚÑáéíóúñ]{2}/.test(t)&&!NEUTRAL.test(t)).map(([n,t])=>'<'+(n.parentElement.id||n.parentElement.tagName.toLowerCase())+'> '+t);
 log(`page text nodes checked: ${esText.size} in Spanish, ${[...esText].filter(([n,t])=>enText.get(n)!==t).length} changed on the switch`);
 T(same.length===0,'page: every Spanish text node changes when English is chosen',`${same.length} unchanged${same.length?': '+same.join(' | '):''}`);
 const sameAttr=esAttr.filter(([el,a,v],i)=>enAttr[i]&&enAttr[i][2]===v&&!NEUTRAL.test(v)).map(([el,a,v])=>'#'+(el.id||el.tagName.toLowerCase())+'['+a+']='+v);
 T(sameAttr.length===0,'page: every aria-label and title changes when English is chosen',`${esAttr.length} attributes, ${sameAttr.length} unchanged${sameAttr.length?': '+sameAttr.join(' | '):''}`);
 // (4) painted text: rebuild the station and redraw the farm sign in English and read what is painted
 const proto=CanvasRenderingContext2D.prototype,ft=proto.fillText,painted=[];
 proto.fillText=function(t,...r){painted.push(String(t));return ft.call(this,t,...r)};
 let farmSigns=[],stationSigns=[];
 try{document.dispatchEvent(new Event('localechange'));farmSigns=[...new Set(painted)];painted.length=0;
  const z=buildStation(zoneCtx);scene.remove(z.group);stationSigns=[...new Set(painted)].filter(t=>/[A-Za-zÁÉÍÓÚÑ]{3}/.test(t))}finally{proto.fillText=ft}
 // Personal names, the parish date and amounts stay as written; NO SMOKING is English that the NO in the word list matches.
 const NAMES_OK=/^(TOMÁS IBARRA|SAN ISIDRO · 1791|R\. QUINTERO|H\. SALCEDO|SHERIFF|TRACTOR|22:00|\$[\d,]+|NO SMOKING)$/;
 const spanish=stationSigns.filter(t=>!NAMES_OK.test(t)).filter(t=>/[ÁÉÍÓÚÑ]|\b(DE|DEL|LA|EL|SE|NO|SOLO|ABIERTO|SALIDA|CELDAS|ARCHIVO|PELIGRO|CAMINO|CERRADO|OFICINA|RECOMPENSA|DESCONOCIDO|CORREOS|HORAS|VESTIDOR|INTERROGATORIO)\b/.test(t));
 log(`painted on localechange (farm, English on): ${farmSigns.join(' | ')}`);
 T(spanish.length===0,'world signs: the station\'s painted signs follow the language like the farm road sign does',`${stationSigns.length} painted strings when the station is built with English on, ${spanish.length} Spanish: ${spanish.slice(0,40).join(' | ')}`);
 log(`summary: ${total} data strings + ${lits.size} literals checked; missing English: ${missing.length+litMissing.length}`);
}catch(e){log('THROW '+e.stack)}
finally{document.querySelector('[data-lang='+lang0+']').click();renderer.render=_render;clock.getDelta=_delta;window.requestAnimationFrame=_raf;S.running=false}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}

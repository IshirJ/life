/* Life (new shell) · the command bar: one field that adds (plain sentences), finds (everything) and jumps (any screen). */
'use strict';
const CAP_TYPES=[['task','Task'],['reminder','Reminder'],['meeting','Event'],['food','Food'],['caf','Caffeine'],['weight','Weight'],['workout','Workout'],['expense','Expense'],
  ['note','Note'],['idea','Idea'],['class','Class'],['habit','Habit'],['project','Project'],['job','Job'],['trip','Trip'],['injury','Injury'],['cards','Flashcard'],['focus','Focus'],['scrap','Scrap']];
const CMDS=[['Today','today','nav:today'],['Plan · day','plan','seg:plan:day'],['Agenda','agenda','seg:plan:agenda'],['Month','month calendar','seg:plan:month'],['To-do list','todo tasks reminders','seg:plan:todo'],
  ['Food log','food eat calories','seg:body:food'],['Training','train workout gym','seg:body:train'],['Weight','weight scale','seg:body:weight'],['Caffeine and sleep','rhythm caffeine sleep wake','seg:body:rhythm'],
  ['Grades','grades gpa','page:grades'],['Flashcards','cards study','page:cards'],['Projects','projects','page:projects'],['Job search','jobs applications','page:jobs'],['Spending','money budget expenses','page:money'],
  ['Notes','notes ideas scrap','page:notes'],['Trips','trips travel packing','page:trips'],['Focus timer','focus pomodoro','page:focus'],['Week review','review week','page:review'],['Insights','insights patterns','page:insights'],
  ['Campus · bus','bus campus crowd','page:bus'],['Timeline','timeline history','page:timeline'],['Settings','settings','page:settings'],['Classes and meetings','classes meetings schedule','page:classes'],
  ['Start a workout','start workout','act:wk.start'],['Log caffeine','coffee caffeine drink','act:caf.open'],['Scan a barcode','scan barcode','act:food.scan'],['Study due cards','study','act:cards.study'],
  ['Switch to dark','dark mode night','theme:dark'],['Switch to light','light mode day','theme:light'],['Sync now','sync','act:sync.now'],['Lock now','lock','act:lock.now'],['Coach','coach tdee','act:coach.open'],['Habits','habits','act:habit.manage']];
const CAF_WORDS=[[/^cold ?brew$/i,'Cold brew',200],[/^(celsius|bang|reign|ghost|c4)$/i,null,200],[/^monster$/i,'Monster Energy',160],[/^red ?bull$/i,'Red Bull',80],[/^(espresso|americano)$/i,null,128],[/^(latte|cappuccino|flat white|mocha)$/i,null,130],[/^matcha$/i,'Matcha',70],[/^coffee$/i,'Coffee',95],[/^(tea|black tea|green tea|chai)$/i,null,47],[/^(coke|diet coke|pepsi|dr pepper)$/i,null,40],[/^pre-?workout$/i,'Pre-workout',150]];
/* plain-sentence capture: the classic parser, plus caffeine and meetings (new) */
function parseCap(raw){const s=String(raw||'').trim();if(!s)return null;let m;
  if((m=s.match(/^(?:caf|caffeine)\s+(\d{1,4})\s*(?:mg)?$/i)))return{kind:'caf',label:`Caffeine · ${m[1]} mg`,run:()=>{const o={id:uid(),at:Date.now(),mg:+m[1],name:'Caffeine'};cafLog().push(o);save();return'caf:'+o.id}};
  const cw=CAF_WORDS.find(([re])=>re.test(s));if(cw)return{kind:'caf',label:`Caffeine · ${cw[1]||cap(s)} · ${cw[2]} mg`,run:()=>{const o={id:uid(),at:Date.now(),mg:cw[2],name:cw[1]||cap(s)};cafLog().push(o);save();return'caf:'+o.id}};
  if((m=s.match(/^(?:meeting|meet|mtg|call|event)\s*:?\s+(.+)$/i))){const w=parseWhen(m[1]),t=cap(w.rest||m[1]);return{kind:'meeting',label:`Event · ${t} · ${w.date?relDue(w.date):'today'}${w.time?' '+fmtT(w.time):''}`,run:()=>addEntry({type:'meeting',title:t,date:w.date||today(),time:w.time||'',repeat:'Never'})}}
  const q=parseQuick(s);if(!q)return null;return{kind:q.kind,label:String(q.label).replace(/\s+·\s+·\s+/g,' · ').replace(/\s{2,}/g,' ').trim(),run:q.run}}
function runCap(text){const q=parseCap(text);if(!q)return false;const id=q.run();refresh();haptic();
  say('Added: '+q.label,typeof id==='string'?()=>{if(id.startsWith('caf:')){db.caf=cafLog().filter(x=>x.id!==id.slice(4));commit()}else delEntry(id,true)}:null);return true}
const CAPS={q:'',mode:'add',all:false,rows:[]};
function capRows(){const v=CAPS.q.trim(),rows=[];if(!v)return rows;const lv=v.toLowerCase(),p=parseCap(v);
  if(p&&p.kind!=='scrap'&&CAPS.mode==='add')rows.push({k:'add',icon:TYPE_IC[p.kind]||'plus',c:TYPE_C[p.kind],title:p.label,sub:'Add this'});
  CMDS.filter(([t,kw])=>(t+' '+kw).toLowerCase().split(/[\s·]+/).some(w=>w.startsWith(lv))||(lv.length>2&&(t+' '+kw).toLowerCase().includes(lv))).slice(0,4).forEach(([t,,go])=>rows.push({k:'cmd',icon:'arrowr',title:t,sub:'Go',go}));
  if(v.length>=2)for(const r of searchAll(v).slice(0,CAPS.mode==='find'?30:8)){if(r.k==='e')rows.push({k:'e',e:r.e,icon:TYPE_IC[r.e.type],c:TYPE_C[r.e.type],title:eTitle(r.e),sub:[TYPES[r.e.type]?TYPES[r.e.type].label:'',eSub(r.e)].filter(Boolean).join(' · ')});else rows.push({k:r.k,icon:r.k==='habit'?'habit':r.k==='card'?'cards':'grades',title:r.title,sub:r.sub,cid:r.cid})}
  if(p&&p.kind!=='scrap'&&CAPS.mode!=='add')rows.push({k:'add',icon:TYPE_IC[p.kind]||'plus',c:TYPE_C[p.kind],title:p.label,sub:'Add this'});
  if(p&&p.kind==='scrap')rows.push({k:'add',icon:'scrap',title:`Save "${v.slice(0,40)}" to Scrap`,sub:'Nothing matched, so it is kept for later'});
  return rows}
function capBody(){const v=CAPS.q.trim();
  if(v){CAPS.rows=capRows();return CAPS.rows.length?`<ul class="rows" id="capRes">${CAPS.rows.map((r,i)=>`<li class="row${i===0?' first':''}">${glyph(r.icon,r.c)}<button class="main" data-act="cap.pick" data-i="${i}"><span class="rt">${esc(r.title)}</span><span class="rs">${esc(r.sub||'')}</span></button>${i===0?'<span class="tag blue">Return</span>':''}</li>`).join('')}</ul>`:`<p class="small muted">No matches.</p>`}
  const types=CAPS.all?CAP_TYPES:CAP_TYPES.slice(0,8);
  return`<div class="capgrid">${types.map(([k,l])=>`<button data-act="cap.type" data-t="${k}">${glyph(k)}<span>${l}</span></button>`).join('')}</div>
    ${CAPS.all?'':`<button class="btn sec wide" style="margin-top:8px" data-act="cap.all">All ${CAP_TYPES.length} types</button>`}
    <div class="sec-h" style="margin-top:20px"><h2>Or just type it</h2></div><div class="chipwrap">${['task email Bansal fri','40g protein','spent 12 coffee','remind me to call dad at 6pm','weight 172.4','coffee','meeting advisor tue 3pm','focus 50 problem set'].map(x=>`<button class="chip" data-act="cap.try" data-x="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    <p class="small" style="margin-top:12px">The same field searches everything you have saved and jumps to any screen: try "grades" or a class name.</p>`}
function capOpen(mode){closeAll();CAPS.q='';CAPS.mode=mode||'add';CAPS.all=false;
  const s=sheet({title:mode==='find'?'Search':'Capture',full:true,id:'cap',body:`<form data-form="cap" class="srch big">${ic(mode==='find'?'search':'bolt')}<input id="capQ" type="text" placeholder="${mode==='find'?'Search everything':'Type anything: task, food, expense…'}" autocomplete="off" autocapitalize="off" autocorrect="off" enterkeyhint="go" aria-label="${mode==='find'?'Search':'Capture or search'}"></form><div id="capB" style="margin-top:16px">${capBody()}</div>`});
  const q=qs('#capQ',s);q.focus();q.addEventListener('input',()=>{CAPS.q=q.value;qs('#capB').innerHTML=capBody()})}
ACT['cap.open']=()=>capOpen('add');ACT['cap.search']=()=>capOpen('find');
ACT['cap.all']=()=>{CAPS.all=true;qs('#capB').innerHTML=capBody()};
ACT['cap.try']=b=>{const q=qs('#capQ');q.value=b.dataset.x;CAPS.q=q.value;qs('#capB').innerHTML=capBody();q.focus()};
ACT['cap.type']=b=>{const t=b.dataset.t;closeAll();if(t==='caf')return ACT['caf.open']();if(t==='habit')return ACT['habit.manage']();if(t==='cards')return ACT['card.new']();if(t==='focus')return open('life','focus');if(t==='workout')return ACT['wk.start']();openForm(t)};
function capGo(r){if(!r)return;
  if(r.k==='add'){const v=CAPS.q;closeAll();runCap(v);return}
  if(r.k==='e'){closeAll();return ACT['e.open']({dataset:{id:r.e.id}})}
  if(r.k==='habit'){closeAll();open('today');return}if(r.k==='card'){closeAll();return open('life','cards')}if(r.k==='grade'){closeAll();return open('life','gclass',r.cid)}
  if(r.k==='cmd'){const[a,...x]=r.go.split(':');closeAll();if(a==='nav')open(x[0]);else if(a==='seg'){NAV.seg[x[0]]=x[1];open(x[0])}else if(a==='page')open('life',x[0]);else if(a==='theme')setTheme(x[0]);else if(a==='act'&&ACT[x.join(':')])ACT[x.join(':')]({dataset:{}})}}
ACT['cap.pick']=b=>capGo(CAPS.rows[+b.dataset.i]);
ACT['form:cap']=()=>{if(!CAPS.q.trim())return;CAPS.rows=capRows();capGo(CAPS.rows[0])};

/* ---------- JARVIS: send a typed command to the laptop assistant through your server ---------- */
ACT['jarvis.open']=()=>{sheet({title:'JARVIS',id:'jv',body:`${syncOn()?'':`<div class="note" style="margin-bottom:12px">JARVIS runs on your laptop and listens through your Life server. Connect the server in Settings first.</div>`}<p class="small" style="margin-bottom:12px">Type a command for your laptop assistant. Questions about your own day ("what is due", "what is on tomorrow") are answered right here.</p><form data-form="jv" class="btnrow"><input class="inp" name="t" placeholder="e.g. open my senior design folder" style="flex:4" autocomplete="off" aria-label="Command for JARVIS"><button class="btn" style="flex:1" aria-label="Send">${ic('send')}</button></form><div id="jvOut" style="margin-top:12px"></div><p class="small" style="margin-top:16px">Voice, the spoken briefing and the live HUD are still in the classic app.</p>`})};
function jvLocalN(t){const q=t.toLowerCase();const day=/\btomorrow\b/.test(q)?addDays(1):today(),lbl=day===today()?'Today':'Tomorrow';
  if(/\b(due|assignments?|homework|deadlines?|to-?do)\b/.test(q)){const d=[...overdue(),...db.entries.filter(e=>isDoable(e)&&!e.done&&e.due&&dayDiff(e.due)>=0&&dayDiff(e.due)<7).sort(byDue),...extDue(0,7)];return d.length?d.slice(0,10).map(e=>`${fmtLong(e.due)} · ${eTitle(e)}`):['Nothing due this week.']}
  if(/\b(calendar|schedule|class(es)?|meetings?|events?)\b/.test(q)||/^what('?s| is)? on\b/.test(q)){const it=daySched(day);return it.length?[lbl+':',...it.slice(0,12).map(s=>`${s.allDay?'All day':fmtT(s.s)} · ${s.e.title||'(busy)'}`)]:[`Nothing on your calendar ${lbl.toLowerCase()}.`]}
  return null}
ACT['form:jv']=async f=>{const t=f.t.value.trim(),out=qs('#jvOut');if(!t)return;const loc=jvLocalN(t);
  if(loc){out.innerHTML=`<ul class="rows tight">${loc.map(l=>`<li class="row"><span class="main"><span class="rt" style="font-weight:500">${esc(l)}</span></span></li>`).join('')}</ul>`;return}
  if(!syncOn()){say('Connect your server first');return}
  try{await api('/jarvis/cmd',{method:'POST',body:JSON.stringify({text:t})});f.t.value='';out.innerHTML=`<div class="hint">${ic('check','sm')}<span>Sent to your laptop: "${esc(t)}". It runs when JARVIS is listening there.</span></div>`}catch(e){say('Could not send: '+e.message)}};

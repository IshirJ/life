/* Life (new shell) · view-model helpers on top of the lifted core: titles, agenda, next-up, search, entry forms */
'use strict';
function eTitle(e){if(e.type==='weight')return`${e.value} lb`;if(e.type==='scrap')return(e.notes||'').split('\n')[0].slice(0,80)||'Scrap';return e.title||(TYPES[e.type]?TYPES[e.type].label:'Item')}
function eSub(e){const j=a=>a.filter(Boolean).join(' · ');
  switch(e.type){
    case'class':return j([(e.days||[]).join(' '),e.start?`${fmtT(e.start)}${e.end?' – '+fmtT(e.end):''}`:'',e.place]);
    case'task':return j([projLabel(e),e.priority==='High'?'High priority':'',e.block?`Planned ${fmtDate(e.block.date)} ${fmtT(e.block.start)}`:'']);
    case'meeting':return j([e.repeat&&e.repeat!=='Never'?e.repeat:fmtLong(e.date),fmtT(e.time),e.with,e.place]);
    case'project':{const s=projStats(e);return j([e.status||'Active',s.tot?`${s.done}/${s.tot} done`:'',e.next?`Next: ${e.next}`:''])}
    case'food':return j([e.meal,e.grams?`${fmtN(e.grams)} g`:'',e.protein!==''&&e.protein!=null?`${Math.round(num(e.protein))}P ${Math.round(num(e.fat))}F ${Math.round(num(e.carbs))}C`:'']);
    case'weight':return fmtLong(e.date);
    case'workout':return j([fmtLong(e.date),e.ex&&e.ex.length?plural(e.ex.length,'exercise'):'',(e.notes||'').split('\n')[0]]);
    case'injury':return j([e.status,e.date?`since ${fmtDate(e.date)}`:'']);
    case'idea':return j([e.tag,(e.notes||'').split('\n')[0]]);case'note':return(e.notes||'').split('\n')[0];
    case'reminder':return j([e.due?relDue(e.due):'',fmtT(e.time),lvOf(e)!=='Normal'?lvOf(e):'']);
    case'scrap':return fmtDate(iso(new Date(e.created||Date.now())));
    case'job':return j([e.role,e.next?`Next ${fmtDate(e.next)}`:'']);
    case'focus':return j([fmtLong(e.date),e.project]);
    case'expense':return j([e.cat||'Other',e.date?fmtDate(e.date):'']);
    case'trip':return j([e.place,e.date?`${fmtDate(e.date)}${e.end?' – '+fmtDate(e.end):''}`:'']);
    case'ext':return j([e.course,e.allDay?'All day':fmtT(e.start)]);
  }return''}
function eMeta(e){
  switch(e.type){
    case'task':case'reminder':{if(!e.due||e.done)return['',''];const n=dayDiff(e.due);return[relDue(e.due),n<0?'late':n===0?'soon':'']}
    case'food':return[e.kcal?`${fmtN(e.kcal)} kcal`:'',''];case'workout':case'focus':return[e.minutes?`${fmtN(e.minutes)} min`:'',''];
    case'expense':return[money(num(e.amount)),''];case'job':return[e.stage||'Applied',''];case'class':return[fmtT(e.start),''];case'meeting':return[fmtT(e.time),''];
    case'trip':{if(!e.date)return['',''];const n=dayDiff(e.date);return[n>0?`in ${n}d`:(e.end&&dayDiff(e.end)>=0?'Now':''),n>0&&n<=14?'soon':'']}
    case'injury':return[`${num(e.pain)}/10`,num(e.pain)>=6?'late':''];
  }return['','']}
const isDoable=e=>e.type==='task'||e.type==='reminder';
function chk(e){if(e.type==='ext')return`<button class="chk${isExtDone(e)?' on':''}" data-act="e.done" data-id="x:${esc(e.xid)}" aria-label="Mark done"><i><svg viewBox="0 0 16 16"><path d="M3.5 8.500l3 3 6-7"/></svg></i></button>`;
  return`<button class="chk${e.done?' on':''}${e.type==='reminder'?' round lv-'+lvOf(e):''}" data-act="e.done" data-id="${esc(e.id)}" aria-label="${e.done?'Mark not done':'Mark done'}: ${esc(eTitle(e))}"><i><svg viewBox="0 0 16 16"><path d="M3.5 8.500l3 3 6-7"/></svg></i></button>`}
function eRow(e,o={}){const[m,mc]=o.meta||eMeta(e),sub=o.sub!=null?o.sub:eSub(e),lead=o.lead||((isDoable(e)||(e.type==='ext'&&e.allDay))?chk(e):glyph(e.type));
  const open=e.type==='ext'?`data-act="ext.open" data-id="${esc(e.xid)}"`:`data-act="e.open" data-id="${esc(e.id)}"`;
  return`<li class="row${e.done||(e.type==='ext'&&isExtDone(e))?' done':''}">${lead}<button class="main" ${open}><span class="rt">${esc(eTitle(e))}</span>${sub?`<span class="rs">${esc(sub)}</span>`:''}</button>${m?`<span class="meta ${mc}">${esc(m)}</span>`:''}</li>`}
const eList=(arr,o)=>`<ul class="rows">${arr.map(e=>eRow(e,o)).join('')}</ul>`;

/* ---------- done / delete / snooze, always undoable ---------- */
function setDoneId(id,val){
  if(id.startsWith('x:')){const x=extDone(),k=id.slice(2);if(val)x[k]=Date.now();else delete x[k];commit();return}
  const e=find(id);if(!e)return;e.done=val;e.doneAt=Date.now();commit();haptic()}
ACT['e.done']=b=>{const id=b.dataset.id,was=b.classList.contains('on');b.classList.toggle('on',!was);const li=b.closest('.row');if(li)li.classList.toggle('done',!was);
  setTimeout(()=>{setDoneId(id,!was);if(!was)say('Done',()=>setDoneId(id,false))},180)};
function delEntry(id,quiet){const i=db.entries.findIndex(e=>e.id===id);if(i<0)return;const e=db.entries[i];db.entries.splice(i,1);commit();
  if(!quiet)say(`Deleted ${TYPES[e.type]?TYPES[e.type].label.toLowerCase():'item'}`,()=>{db.entries.splice(Math.min(i,db.entries.length),0,e);commit()})}
ACT['e.del']=b=>{closeTop();delEntry(b.dataset.id)};
function snooze(id,days){const e=find(id);if(!e)return;const old=e.due;e.due=addDays(days);commit();say(`Moved to ${relDue(e.due).toLowerCase()}`,()=>{e.due=old;commit()})}
ACT['e.snooze']=b=>{closeTop();snooze(b.dataset.id,+b.dataset.d||1)};
/* carry over: every overdue open task and reminder moves to today in one tap */
function overdue(){return db.entries.filter(e=>isDoable(e)&&!e.done&&e.due&&dayDiff(e.due)<0).sort(byDue)}
ACT['carry']=()=>{const o=overdue(),old=o.map(e=>[e,e.due]);if(!o.length)return;o.forEach(e=>e.due=today());commit();say(`${plural(o.length,'item')} moved to today`,()=>{old.forEach(([e,d])=>e.due=d);commit()})};

/* ---------- the day, as one list ---------- */
const tOf=e=>e.type==='meeting'?e.time:e.start;
function daySched(d){return dayItems(d).map(e=>{const s=tOf(e)||'',sm=toMin(s);let en=e.type==='meeting'?toMin(e.end):toMin(e.end);if(sm!=null&&(en==null||en<=sm))en=sm+(e.type==='meeting'?60:50);
  return{e,s,sm,em:en,allDay:!!e.allDay||sm==null}})}
function dueOnDay(d){return db.entries.filter(e=>isDoable(e)&&e.due===d).sort((a,b)=>(a.done?1:0)-(b.done?1:0)||(b.urg||0)-(a.urg||0)||String(a.time||'99').localeCompare(String(b.time||'99')))}
/* everything that happened or is planned on a day, for the Dayline and the timeline page */
function dayLog(d){const out=[],add=(m,type,title,sub,id)=>{if(m!=null)out.push({m,type,title,sub:sub||'',id:id||''})},tm=t=>{const x=new Date(t);return iso(x)===d?x.getHours()*60+x.getMinutes():null};
  for(const s of daySched(d))if(!s.allDay)add(s.sm,s.e.type,s.e.title,[fmtT(s.s)+(s.em?' – '+fmtT(hm(s.em)):''),s.e.place].filter(Boolean).join(' · '),s.e.id);
  for(const e of db.entries){
    if(e.type==='food'&&e.date===d)add(e.time?toMin(e.time):tm(e.created),'food',e.title,`${fmtN(num(e.kcal))} kcal · ${Math.round(num(e.protein))} g protein`,e.id);
    else if(e.type==='workout'&&e.date===d)add(tm(e.created)??18*60,'workout',e.title||'Workout',e.minutes?`${e.minutes} min`:'',e.id);
    else if(e.type==='focus'&&e.date===d)add(e.start?tm(e.start):null,'focus',e.title||'Focus',`${fmtN(e.minutes)} min`,e.id);
    else if(e.type==='weight'&&e.date===d)add(tm(e.created)??8*60,'weight',`${e.value} lb`,'Weigh-in',e.id);
    else if(e.type==='expense'&&e.date===d)add(tm(e.created)??12*60,'expense',e.title,money(num(e.amount)),e.id);
    else if(isDoable(e)&&e.done&&e.doneAt&&tm(e.doneAt)!=null)add(tm(e.doneAt),'task','Done: '+eTitle(e),'',e.id);
    else if(e.type==='reminder'&&!e.done&&e.due===d&&e.time)add(toMin(e.time),'reminder',e.title,'Reminder',e.id)}
  for(const c of cafLog()){const m=tm(c.at);if(m!=null)add(m,'caf',c.name||'Caffeine',`${Math.round(num(c.mg))} mg`)}
  return out.sort((a,b)=>a.m-b.m)}
function dayTotals(d){const f=of('food').filter(e=>e.date===d);return{k:sumKcal(f),p:sumProt(f),f:f.reduce((s,e)=>s+num(e.fat),0),c:f.reduce((s,e)=>s+num(e.carbs),0),n:f.length}}
function targets(d){const s=db.settings,t=(typeof coDayTargets==='function'&&coDayTargets(d||today()))||null;return t||{k:num(s.kcal)||2200,p:num(s.protein)||150,f:num(s.fat)||70,c:num(s.carbs)||250}}
function cafNow(t){const ds=cafDoses();return{mg:cafAt2(t||Date.now(),ds),ds}}
function logStreak(){const days=new Set();for(const e of db.entries){if(e.sample||e.type==='folder')continue;const d=dayOf(e);if(d)days.add(d)}for(const d of Object.keys(db.hlog||{}))if(Object.values(db.hlog[d]||{}).some(v=>v>0))days.add(d);
  let n=0;for(let i=0;i<730;i++){if(days.has(addDays(-i)))n++;else if(i===0)continue;else break}return n}

/* ---------- Next up: the one thing that matters now, with its action (reduces the choice to a single tap) ---------- */
function nextUpList(){const out=[],now=Date.now(),nm=nowMin(),td=today(),S=db.settings,h=new Date().getHours();
  const f=FOCUS();if(f)out.push({w:100,eyebrow:'Focus running',title:f.label||'Focus',text:f.phase==='focus'?'Stay on it. The timer keeps going when Life is closed.':'On a break.',acts:[['Open timer','focus.run']],tone:''});
  const sched=daySched(td).filter(s=>!s.allDay);
  const live=sched.find(s=>s.sm<=nm&&s.em>nm),soon=sched.find(s=>s.sm>nm&&s.sm-nm<=90);
  if(live)out.push({w:80,eyebrow:'Happening now',title:live.e.title,text:`Until ${fmtT(hm(live.em))}${live.e.place?' · '+live.e.place:''}`,acts:[['Open day','nav.open:plan']],tone:''});
  if(soon)out.push({w:90-(soon.sm-nm)/9,eyebrow:`In ${soon.sm-nm} min`,title:soon.e.title,text:`${fmtT(soon.s)}${soon.e.place?' · '+soon.e.place:''}`,acts:[['Open day','nav.open:plan']],tone:''});
  const urgent=db.entries.filter(e=>isDoable(e)&&!e.done&&e.due&&dayDiff(e.due)<=0&&(+e.urg>=2||e.priority==='High')&&(!e.time||e.due<td||toMin(e.time)<=nm+30)).sort((a,b)=>(+b.urg||0)-(+a.urg||0)||byDue(a,b))[0];
  if(urgent)out.push({w:85+(+urgent.urg||0),eyebrow:(lvOf(urgent)==='Normal'?'High priority':lvOf(urgent))+(dayDiff(urgent.due)<0?' · overdue':' · due today'),title:urgent.title,text:eSub(urgent),acts:[['Done','nu.done:'+urgent.id],['Tomorrow','nu.snooze:'+urgent.id]],tone:'sun'});
  const od=overdue();if(od.length)out.push({w:60+Math.min(15,od.length),eyebrow:'Overdue',title:`${plural(od.length,'thing')} slipped past`,text:od.slice(0,2).map(eTitle).join(' · '),acts:[['Carry to today','carry'],['Review','nav.seg:plan:todo']],tone:''});
  const dueT=dueOnDay(td).filter(e=>!e.done);if(dueT.length&&!urgent)out.push({w:55,eyebrow:'Due today',title:dueT.length===1?dueT[0].title:`${dueT.length} things due today`,text:dueT.length===1?eSub(dueT[0]):dueT.slice(0,2).map(eTitle).join(' · '),acts:dueT.length===1?[['Done','nu.done:'+dueT[0].id]]:[['See list','nav.seg:plan:todo']],tone:''});
  const tt=dayTotals(td),tg=targets(td);
  if(h>=17&&tg.p-tt.p>=25)out.push({w:50+(h-17)*3,eyebrow:'Protein',title:`${Math.round(tg.p-tt.p)} g protein to go`,text:`${Math.round(tt.p)} of ${tg.p} g so far today.`,acts:[['Log food','food.log']],tone:''});
  if(h>=11&&h<16&&!tt.n)out.push({w:38,eyebrow:'Food',title:'Nothing logged yet today',text:'Log lunch while it is fresh.',acts:[['Log food','food.log']],tone:''});
  try{const c=cafNow(),sp=sleepPlan(c.ds,now);if(c.ds.some(x=>now-x.at<18*36e5)&&sp.cost>30*6e4)out.push({w:52,eyebrow:'Caffeine',title:`Sleep is pushed back ${fmtDurS(sp.cost/6e4)}`,text:`${Math.round(c.mg)} mg in your system. Clear enough to sleep around ${tsT(sp.bed)}.`,acts:[['See curve','nav.seg:body:rhythm']],tone:''})}catch(e){}
  if(h<11&&!of('weight').some(e=>e.date===td)&&of('weight').length)out.push({w:40,eyebrow:'Morning',title:'Weigh in',text:'A daily weigh-in keeps the trend honest.',acts:[['Log weight','add:weight']],tone:''});
  if(h>=20){const left=habits().filter(x=>hCount(x,td)<x.target);if(left.length)out.push({w:45,eyebrow:'Before bed',title:`${plural(left.length,'habit')} left today`,text:left.slice(0,3).map(x=>x.name).join(' · '),acts:[['Open habits','nav.scroll:habits']],tone:''})}
  const dc=dueCards().length;if(dc)out.push({w:30,eyebrow:'Flashcards',title:`${plural(dc,'card')} due`,text:'A few minutes now beats cramming later.',acts:[['Study','cards.study']],tone:''});
  const later=sched.find(s=>s.sm>nm+90);if(later)out.push({w:28,eyebrow:'Later today',title:later.e.title,text:`${fmtT(later.s)}${later.e.place?' · '+later.e.place:''}`,acts:[['Open day','nav.open:plan']],tone:'calm'});
  if(!out.length){const tm=daySched(addDays(1)).find(s=>!s.allDay);out.push(tm?{w:1,eyebrow:'Tomorrow',title:tm.e.title,text:`First thing: ${fmtT(tm.s)}${tm.e.place?' · '+tm.e.place:''}`,acts:[['Plan tomorrow','nav.open:plan']],tone:'calm'}:{w:1,eyebrow:'All clear',title:'Nothing needs you right now',text:'Capture anything with the plus button. It understands plain sentences.',acts:[['Capture','cap.open']],tone:'calm'})}
  return out.sort((a,b)=>b.w-a.w)}
/* hero buttons carry "action:arg" so the hero can call anything */
ACT['nu']=b=>{const[a,...r]=b.dataset.go.split(':'),arg=r.join(':');
  if(a==='nu.done'){setDoneId(arg,true);say('Done',()=>setDoneId(arg,false))}else if(a==='nu.snooze')snooze(arg,1)
  else if(a==='nav.open')open(arg||'plan')
  else if(a==='nav.seg'){const[t,v]=arg.split(':');NAV.seg[t]=v;open(t)}
  else if(a==='nav.scroll'){const el=qs('#'+arg);if(el)el.scrollIntoView({behavior:'smooth',block:'start'})}
  else if(a==='add')openForm(arg)
  else if(ACT[a])ACT[a](b)};

/* ---------- search across everything ---------- */
function searchAll(q){const w=q.toLowerCase().split(/\s+/).filter(Boolean);if(!w.length)return[];const out=[];
  const hit=s=>{const l=String(s||'').toLowerCase();return w.every(x=>l.includes(x))};
  for(const e of db.entries){if(e.type==='folder')continue;const hay=[e.title,e.notes,e.place,e.with,e.role,e.tag,e.project&&projLabel(e),e.cat,e.next].filter(Boolean).join(' ');if(hit(hay))out.push({k:'e',e,s:(String(e.title||'').toLowerCase().startsWith(w[0])?0:1)+(e.done?2:0)+(isDoable(e)?0:.5)})}
  for(const hb of habits())if(hit(hb.name))out.push({k:'habit',title:hb.name,sub:'Habit',s:1});
  for(const c of CARDS())if(hit((c.front||'')+' '+(c.back||'')+' '+(c.deck||'')))out.push({k:'card',title:c.front||'Card',sub:'Flashcard · '+(c.deck||'General'),s:2});
  for(const[cid,g]of Object.entries(db.grades||{})){const c=find(cid);for(const i of g.items||[])if(hit(i.name+' '+(c?c.title:'')))out.push({k:'grade',cid,title:i.name,sub:(c?c.title:'Class')+(i.date?' · '+fmtDate(i.date):''),s:2})}
  return out.sort((a,b)=>a.s-b.s).slice(0,40)}

/* ---------- entry forms: built from the classic field lists, so both apps write the same fields ---------- */
const FORM_EXTRA={reminder:[['notes','Notes','area']],meeting:[['place','Where','text']],class:[],expense:[],workout:[]};
function fieldHtml(type,[k,label,kind],v){const id=`f_${k}`,val=v==null?'':v;
  if(kind==='look')return'';
  if(kind==='area')return`<label class="fld"><span>${esc(label)}</span><textarea name="${k}" id="${id}" rows="3">${esc(val)}</textarea></label>`;
  if(kind==='days')return`<div class="fld"><span>${esc(label)}</span><div class="days" data-days="${k}">${DAYS.map(d=>`<button type="button" data-act="form.day" aria-pressed="${(val||[]).includes(d)}">${d[0]}<span class="vh">${d}</span></button>`).join('')}</div></div>`;
  if(kind.startsWith('select:')){const opts=kind.slice(7).split(',');return`<label class="fld"><span>${esc(label)}</span><select name="${k}" id="${id}">${opts.map(o=>`<option${String(val||opts[0])===o?' selected':''}>${esc(o)}</option>`).join('')}</select></label>`}
  if(kind==='folder'){const fs=of('folder');return`<label class="fld"><span>${esc(label)}</span><select name="${k}"><option value="">None</option>${fs.map(f=>`<option value="${esc(f.id)}"${val===f.id?' selected':''}>${esc(f.title)}</option>`).join('')}</select></label>`}
  if(kind==='project'){const ps=of('project'),known=ps.some(p=>p.id===val);return`<label class="fld"><span>${esc(label)}</span><select name="${k}"><option value="">None</option>${ps.map(p=>`<option value="${esc(p.id)}"${val===p.id?' selected':''}>${esc(p.title)}</option>`).join('')}${val&&!known?`<option value="${esc(val)}" selected>${esc(projLabel({project:val})||val)}</option>`:''}</select></label>`}
  const t=kind==='number'?'number':kind;
  return`<label class="fld"><span>${esc(label)}</span><input name="${k}" id="${id}" type="${t}" value="${esc(val)}"${kind==='number'?' inputmode="decimal" step="any"':''}${kind==='text'?' autocomplete="off" autocapitalize="sentences"':''}></label>`}
function formFields(type){let f=TYPES[type].f.slice();if(type==='task')f=f.map(x=>x[0]==='project'?['project','Project','project']:x);return f.concat(FORM_EXTRA[type]||[])}
function defVals(type,pre){const d={...pre};const td=NAV.planDay||today();
  if(type==='task'&&d.due===undefined)d.due='';if(type==='reminder'){if(!d.due)d.due=today();if(!d.importance)d.importance='Normal'}
  if(['food','weight','workout','expense','focus','injury'].includes(type)&&!d.date)d.date=today();
  if(type==='meeting'&&!d.date)d.date=td;if(type==='food'&&!d.meal)d.meal=mealNow();if(type==='job'&&!d.stage)d.stage='Saved';return d}
function openForm(type,id,pre,raw){const e=id?find(id):null;if(id&&!e)return;type=e?e.type:type;if(!TYPES[type])return;
  if(!e&&!raw){if(type==='food')return ACT['food.log']();if(type==='workout')return ACT['wk.start']()}
  const v=e||defVals(type,pre||{}),fields=formFields(type);
  const pair=new Set(['due|time','date|time','start|end','time|end','date|end','kcal|protein','fat|carbs','grams|kcal','amount|cat','minutes|date','minutes|rating','pain|status','value|date','repeat|until','stage|date']);
  let h='',i=0;while(i<fields.length){const a=fields[i],b=fields[i+1];if(b&&pair.has(a[0]+'|'+b[0])&&a[2]!=='area'&&b[2]!=='area'){h+=`<div class="grid2">${fieldHtml(type,a,v[a[0]])}${fieldHtml(type,b,v[b[0]])}</div>`;i+=2}else{h+=fieldHtml(type,a,v[a[0]]);i++}}
  let extra='';
  if(e&&isDoable(e)&&!e.done)extra+=`<div class="sec-h" style="margin-top:8px"><h2>Move it</h2></div><div class="chipwrap"><button type="button" class="chip" data-act="e.snooze" data-id="${esc(e.id)}" data-d="1">${ic('snooze','sm')}Tomorrow</button><button type="button" class="chip" data-act="e.snooze" data-id="${esc(e.id)}" data-d="7">Next week</button><button type="button" class="chip" data-act="focus.on" data-id="${esc(e.id)}">${ic('focus','sm')}Focus on this</button></div>`;
  if(e&&e.type==='class')extra+=`<div style="margin-top:8px"><button type="button" class="btn soft wide" data-act="grades.open" data-id="${esc(e.id)}">${ic('grades')}Grades for this class</button></div>`;
  if(e&&e.type==='workout')extra+=`<div style="margin-top:8px"><button type="button" class="btn soft wide" data-act="wk.edit" data-id="${esc(e.id)}">${ic('workout')}Edit sets and exercises</button></div>`;
  if(e&&e.type==='job'&&e.link&&/^https:\/\//i.test(e.link))extra+=`<p class="small" style="margin-top:8px"><a href="${esc(e.link)}" target="_blank" rel="noopener noreferrer">Open the posting</a></p>`;
  const s=sheet({title:(e?'Edit ':'New ')+TYPES[type].label.toLowerCase(),id:'form',body:`<form id="eform" data-type="${type}" data-id="${e?esc(e.id):''}" autocomplete="off">${h}${extra}</form>`,
    foot:`${e?`<button class="btn danger" style="flex:0 0 auto" data-act="e.del" data-id="${esc(e.id)}" aria-label="Delete">${ic('trash')}</button>`:''}<button class="btn" data-act="form.save">${e?'Save':'Add '+TYPES[type].label.toLowerCase()}</button>`});
  if(!e){const first=qs('input[type=text],input[type=number],textarea',s);if(first)setTimeout(()=>first.focus(),260)}}
ACT['form.day']=b=>b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');
ACT['form.save']=()=>{const f=qs('#eform');if(!f)return;const type=f.dataset.type,id=f.dataset.id,e=id?find(id):{id:uid(),type,created:Date.now()};
  const fd=new FormData(f);for(const[k,,kind]of formFields(type)){if(kind==='look')continue;
    if(kind==='days'){e[k]=qsa(`[data-days="${k}"] button`,f).map((b,i)=>b.getAttribute('aria-pressed')==='true'?DAYS[i]:null).filter(Boolean);continue}
    let v=fd.get(k);if(v==null)continue;v=String(v).trim();e[k]=kind==='number'?(v===''?'':num(v)):v}
  const need=type==='scrap'?'notes':type==='weight'?'value':'title';if(e[need]===''||e[need]==null){const el=f.querySelector(`[name="${need}"]`);if(el){el.focus();el.style.borderColor='var(--red)'}say(type==='weight'?'Enter a weight':'Give it a name first');return}
  if(type==='reminder')lvSet(e,e.importance||'Normal');
  if(!id)db.entries.push(e);closeTop();commit();haptic();
  if(!id)say(`${TYPES[type].label} added`,()=>delEntry(e.id,true))};
ACT['e.open']=b=>{const e=find(b.dataset.id);if(!e)return;
  if(e.type==='project')return push('project',e.id);if(e.type==='trip')return push('trip',e.id);if(e.type==='injury')return push('injury',e.id);if(e.type==='job')return push('job',e.id);
  if(e.type==='note'||e.type==='idea'||e.type==='scrap')return openForm(e.type,e.id);
  openForm(e.type,e.id)};
ACT['add']=b=>{closeAll();openForm(b.dataset.type,null,b.dataset.pre?JSON.parse(b.dataset.pre):null,!!b.dataset.quick)};
ACT['ext.open']=b=>{const x=(CALC.ev||[]).find(v=>v.id===b.dataset.id);if(!x)return;const ct=cleanExtTitle(x.title);
  sheet({title:esc(ct.title),body:`<ul class="rows tight"><li class="row"><span class="main"><span class="rs">When</span><span class="rt">${esc(x.allDay?fmtLong((x.start||'').slice(0,10))+' · all day':fmtLong((x.start||'').slice(0,10))+' · '+fmtT((x.start||'').slice(11,16)))}</span></span></li>${ct.course?`<li class="row"><span class="main"><span class="rs">Course</span><span class="rt">${esc(ct.course)}</span></span></li>`:''}${x.location?`<li class="row"><span class="main"><span class="rs">Where</span><span class="rt">${esc(x.location)}</span></span></li>`:''}</ul><p class="small" style="margin-top:12px">From a connected calendar. Edit it in its own calendar app.</p>`})};

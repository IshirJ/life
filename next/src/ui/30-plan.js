/* Life (new shell) · Plan: everything with a date. Day grid, agenda, month, to-do. */
'use strict';
const planDay=()=>NAV.planDay||today();
ACT['plan.day']=b=>{NAV.planDay=b.dataset.d;if(b.dataset.seg){NAV.seg.plan=b.dataset.seg}paint(false)};
ACT['plan.week']=b=>{NAV.planDay=shiftDays(planDay(),7*(+b.dataset.d));paint(false)};
ACT['plan.month']=b=>{const d=new Date(planDay()+'T12:00');d.setDate(1);d.setMonth(d.getMonth()+(+b.dataset.d));NAV.planDay=iso(d);paint(false)};
ACT['plan.today']=()=>{NAV.planDay=today();paint(false)};
function dayLoad(d){return{s:daySched(d).length,t:db.entries.filter(e=>isDoable(e)&&!e.done&&e.due===d).length+extOn(d).filter(e=>e.allDay&&!isExtDone(e)).length}}
function weekStrip(){const d0=planDay(),days=weekDays(d0),td=today();
  return`<div class="wk"><div class="wk-d">${days.map(d=>{const L=dayLoad(d),n=L.s+L.t;
    return`<button data-act="plan.day" data-d="${d}" aria-pressed="${d===d0}" class="${d===td?'is-today':''}" aria-label="${esc(fmtLong(d))}, ${n} items"><small>${esc(wdOf(d)[0])}</small><b class="num">${+d.slice(8)}</b><span class="ld">${L.s?'<i></i>':''}${L.t?'<i class="t"></i>':''}</span></button>`}).join('')}</div></div>`}
function dayGrid(d){const sched=daySched(d),timed=sched.filter(s=>!s.allDay),PH=64;
  let h0=Math.min(num(db.settings.dayStart)||9,...timed.map(s=>Math.floor(s.sm/60))),h1=Math.max(21,...timed.map(s=>Math.ceil(s.em/60)));h0=clamp(h0,0,23);h1=clamp(h1,h0+6,24);
  /* overlapping events share the width */
  const cols=[];timed.forEach(s=>{let c=0;while(cols[c]&&cols[c]>s.sm)c++;cols[c]=s.em;s.col=c});
  timed.forEach(s=>{s.cols=1+Math.max(...timed.filter(o=>o.sm<s.em&&o.em>s.sm).map(o=>o.col))});
  let g='';for(let hh=h0;hh<h1;hh++)g+=`<div class="hr" style="top:${(hh-h0)*PH}px"><span class="num">${esc(fmtT(pad(hh)+':00').replace(':00',''))}</span></div>`;
  for(const s of timed){const top=(s.sm/60-h0)*PH,ht=Math.max(44,(s.em-s.sm)/60*PH-3),e=s.e,w=100/s.cols;
    g+=`<button class="ev" style="top:${top.toFixed(0)}px;height:${ht.toFixed(0)}px;left:calc(${(s.col*w).toFixed(2)}% + ${s.col?2:0}px);width:calc(${w.toFixed(2)}% - ${s.cols>1?3:0}px);--c:${TYPE_C[e.type]||'var(--blue)'}" ${e.type==='ext'?`data-act="ext.open" data-id="${esc(e.xid)}"`:`data-act="e.open" data-id="${esc(e.id)}"`}><b>${esc(e.title||'(busy)')}</b><small>${esc(fmtT(s.s))}${ht>46&&(e.place||e.with)?' · '+esc(e.place||e.with):''}</small></button>`}
  if(d===today()){const nm=nowMin();if(nm>=h0*60&&nm<=h1*60)g+=`<div class="nowline" style="top:${((nm/60-h0)*PH).toFixed(0)}px"><i></i></div>`}
  return`<div class="grid-day panel flush"><div class="gd" style="height:${(h1-h0)*PH}px">${g}</div></div>`}
function unplanned(d){const open=of('task').filter(e=>!e.done&&!(e.block&&e.block.date===d)).sort(byDue).slice(0,6);if(!open.length)return'';
  return sec('Give a task a time',`<div class="chips">${open.map(e=>`<button class="chip" data-act="block.pick" data-id="${esc(e.id)}">${ic('block','sm')}${esc(eTitle(e).slice(0,28))}</button>`).join('')}</div>`)}
ACT['block.pick']=b=>{const e=find(b.dataset.id);if(!e)return;const d=planDay(),sl=freeSlots(d,50),s0=sl.length?sl[0][0]:Math.max(nowMin()+30,9*60),bk=e.block&&e.block.date===d?e.block:null;
  sheet({title:'Block time',body:`<p class="small" style="margin-bottom:12px">${esc(eTitle(e))} · ${esc(fmtLong(d))}</p><div class="grid2"><label class="fld"><span>Starts</span><input type="time" id="bkS" value="${bk?bk.start:hm(Math.round(s0/15)*15)}"></label><label class="fld"><span>Length</span><select id="bkL">${[25,50,60,90,120].map(m=>`<option value="${m}"${m===50?' selected':''}>${m} min</option>`).join('')}</select></label></div>${sl.length?`<p class="small">Free around your classes and meetings: ${sl.slice(0,4).map(([a])=>esc(fmtT(hm(a)))).join(', ')}</p>`:''}`,
    foot:`${e.block?`<button class="btn sec" data-act="block.clear" data-id="${esc(e.id)}">Remove block</button>`:''}<button class="btn" data-act="block.save" data-id="${esc(e.id)}">Put it on my day</button>`})};
ACT['block.save']=b=>{const e=find(b.dataset.id),s=qs('#bkS').value||'09:00',l=+qs('#bkL').value||50;e.block={date:planDay(),start:s,end:hm(toMin(s)+l)};closeTop();commit();say('Blocked on your day')};
ACT['block.clear']=b=>{const e=find(b.dataset.id),old=e.block;delete e.block;closeTop();commit();say('Block removed',()=>{e.block=old;commit()})};

function planDayView(){const d=planDay(),all=daySched(d).filter(s=>s.allDay),due=dueOnDay(d),td=today();
  let h=weekStrip();
  h+=`<div class="daybar"><div><b>${esc(d===td?'Today':d===addDays(1)?'Tomorrow':fmtLong(d))}</b>${d!==td?`<button class="link inline" data-act="plan.today">Back to today</button>`:''}</div><span style="display:flex;gap:4px"><button class="ib solid" data-act="plan.week" data-d="-1" aria-label="Previous week">${ic('back')}</button><button class="ib solid" data-act="plan.week" data-d="1" aria-label="Next week">${ic('chev')}</button><button class="ib solid" data-act="add" data-type="meeting" aria-label="Add an event">${ic('plus')}</button></span></div>`;
  if(all.length)h+=`<ul class="rows tight" style="margin-bottom:8px">${all.map(s=>eRow(s.e)).join('')}</ul>`;
  h+=dayGrid(d);
  h+=sec('Due this day',due.length?eList(due):`<p class="small muted">Nothing due.</p>`,`<button class="link" data-act="add" data-type="task" data-pre='${JSON.stringify({due:d})}'>${ic('plus','sm')}Task</button>`);
  h+=unplanned(d);
  h+=hint('plan-day','Tap a day above to move. The dots show what is scheduled (blue) and what is due (red). Classes repeat from the days you set on them.');
  return h}
function agendaView(){let h='';const td=today();
  for(let i=0;i<14;i++){const d=addDays(i),sc=daySched(d),due=dueOnDay(d).filter(e=>!e.done);if(!sc.length&&!due.length&&i>0)continue;
    const rows=sc.filter(s=>s.allDay).map(s=>eRow(s.e)).join('')+schedRows(d).html+due.map(e=>eRow(e,{meta:[e.time?fmtT(e.time):'','']})).join('');
    h+=`<section class="ag"><div class="ag-h"><b>${esc(i===0?'Today':i===1?'Tomorrow':wdOf(d))}</b><span>${esc(fmtDate(d))}</span></div>${rows?`<ul class="rows">${rows}</ul>`:`<p class="small muted" style="padding:4px 0 8px">Open day.</p>`}</section>`}
  const od=overdue();if(od.length)h=`<section class="ag"><div class="ag-h"><b style="color:var(--red)">Overdue</b><button class="link" data-act="carry">Carry all to today</button></div>${eList(od)}</section>`+h;
  return h||empty('Nothing in the next two weeks','Add classes with their days once and they repeat here. Meetings, tasks and reminders land on their dates.',`<button class="btn sm soft" data-act="add" data-type="class">Add a class</button>`)}
function monthView(){const cur=new Date(planDay()+'T12:00'),y=cur.getFullYear(),m=cur.getMonth(),first=new Date(y,m,1),lead=(first.getDay()+6)%7,dim=new Date(y,m+1,0).getDate(),td=today();
  let cells='';for(let i=0;i<lead;i++)cells+='<span></span>';
  for(let n=1;n<=dim;n++){const d=`${y}-${pad(m+1)}-${pad(n)}`,L=dayLoad(d);cells+=`<button data-act="plan.day" data-d="${d}" data-seg="day" class="${d===td?'is-today':''}${d===planDay()?' sel':''}" aria-label="${esc(fmtLong(d))}, ${L.s} scheduled, ${L.t} due"><b class="num">${n}</b><span class="ld">${L.s?`<i></i>`:''}${L.t?'<i class="t"></i>':''}</span></button>`}
  return`<div class="mo-h"><button class="ib" data-act="plan.month" data-d="-1" aria-label="Previous month">${ic('back')}</button><b>${esc(cur.toLocaleDateString(undefined,{month:'long',year:'numeric'}))}</b><button class="ib" data-act="plan.month" data-d="1" aria-label="Next month">${ic('chev')}</button></div>
    <div class="mo panel"><div class="mo-w">${DAYS.map(d=>`<span>${d[0]}</span>`).join('')}</div><div class="mo-g">${cells}</div></div><p class="small muted" style="margin-top:8px">Blue = scheduled. Red = something due. Tap a day to open it.</p>`}
function todoView(){const f=NAV.todoF||'open',td=today();
  let items=db.entries.filter(isDoable);const ext=f==='open'||f==='all'?extDue(-7,21):[];
  if(f==='task')items=items.filter(e=>e.type==='task'&&!e.done);else if(f==='reminder')items=items.filter(e=>e.type==='reminder'&&!e.done);else if(f==='done')items=items.filter(e=>e.done).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0)).slice(0,80);else items=items.filter(e=>!e.done);
  const chips=`<div class="chips" style="margin-bottom:12px">${[['open','Open'],['task','Tasks'],['reminder','Reminders'],['done','Done']].map(([k,l])=>`<button class="chip" data-act="todo.f" data-f="${k}" aria-pressed="${f===k}">${l}</button>`).join('')}</div>`;
  const quick=`<form class="qadd" data-form="todo.quick"><input class="inp" name="q" placeholder="Add a task: email Bansal fri" aria-label="Add a task" enterkeyhint="done" autocomplete="off"><button class="btn" aria-label="Add">${ic('plus')}</button></form>`;
  if(f==='done')return chips+(items.length?eList(items):empty('Nothing finished yet','Checked-off tasks and reminders collect here.'));
  const G={Overdue:[],Today:[],Tomorrow:[],'This week':[],Later:[],'No date':[]};
  for(const e of [...items,...ext]){const n=e.due?dayDiff(e.due):null;(n==null?G['No date']:n<0?G.Overdue:n===0?G.Today:n===1?G.Tomorrow:n<7?G['This week']:G.Later).push(e)}
  let h=chips+quick;let any=false;
  for(const[k,a]of Object.entries(G)){if(!a.length)continue;any=true;a.sort((x,y)=>(+y.urg||0)-(+x.urg||0)||byDue(x,y));h+=sec(`${k} · ${a.length}`,eList(a),k==='Overdue'?`<button class="link" data-act="carry">Carry to today</button>`:'')}
  if(!any)h+=empty('All clear','Nothing open. Type a task above; add "fri" or "tomorrow" and the date is set for you.');
  return h}
ACT['todo.f']=b=>{NAV.todoF=b.dataset.f;paint(false)};
document.addEventListener('submit',e=>{const f=e.target.closest('[data-form]');if(!f)return;e.preventDefault();const fn=ACT['form:'+f.dataset.form];if(fn)fn(f)});
ACT['form:todo.quick']=f=>{const v=(f.q.value||'').trim();if(!v)return;const w=parseWhen(v),t=cap(w.rest||v);const id=addEntry({type:'task',title:t,due:w.date||'',priority:'Normal'});f.q.value='';refresh();say(`Task added${w.date?' · due '+relDue(w.date).toLowerCase():''}`,()=>delEntry(id,true))};

PAGES.plan=()=>{const s=NAV.seg.plan||'day';
  let h=pageTop('Plan',s==='todo'?`${db.entries.filter(e=>isDoable(e)&&!e.done).length} open`:fmtLong(planDay()),topTools());
  h+=seg('plan',[['day','Day'],['agenda','Agenda'],['month','Month'],['todo','To-do']]);
  return h+(s==='agenda'?agendaView():s==='month'?monthView():s==='todo'?todoView():planDayView())};

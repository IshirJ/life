/* Life (new shell) · Today: next up, the Dayline, what is due, habits, intake. Everything else is one tap away, not stacked here. */
'use strict';
function syncPip(){if(!syncOn())return'';const bad=SYNCST.err||STORAGE_BAD;return`<i class="pip${bad?' warn':SYNCST.busy?' busy':''}" title="${bad?'Sync problem':'Synced'}"></i>`}
const topTools=()=>`<button class="ib solid" data-act="cap.search" aria-label="Search">${ic('search')}</button><button class="ib solid" data-act="nav.open" data-tab="life" data-page="settings" aria-label="Settings${SYNCST.err?' (sync problem)':''}">${ic('gear')}${syncPip()}</button>`;
function heroCard(n){return`<section class="hero ${n.tone||''}" aria-label="Next up"><span class="mark" aria-hidden="true"></span><div class="eyebrow">${esc(n.eyebrow)}</div><h2>${esc(n.title)}</h2>${n.text?`<p>${esc(n.text)}</p>`:''}
  <div class="acts">${n.acts.map(([l,go],i)=>`<button class="btn sm${i?' ghost':''}" data-act="nu" data-go="${esc(go)}">${esc(l)}</button>`).join('')}</div></section>`}

/* the Dayline: one strip for the whole day. Top lane = what is scheduled, bottom lane = what you logged, the curve = caffeine. */
function dayline(d){const W=340,H=96,sched=daySched(d).filter(s=>!s.allDay),log=dayLog(d).filter(x=>['food','caf','workout','focus','weight'].includes(x.type));
  const all=[...sched.map(s=>s.sm),...log.map(l=>l.m)];let a=Math.min(6*60,...all.map(m=>Math.floor(m/60)*60)),b=24*60;a=Math.max(0,a);
  const X=m=>8+(clamp(m,a,b)-a)/(b-a)*(W-16),isT=d===today(),nm=nowMin();
  let g='';
  for(let m=Math.ceil(a/180)*180;m<=b;m+=180){const x=X(m);g+=`<line x1="${x}" x2="${x}" y1="14" y2="74" stroke="var(--line2)" stroke-width="1"/><text x="${x}" y="90" text-anchor="${m>=b?'end':m<=a?'start':'middle'}" class="dl-t">${m===720?'12p':m===1440?'12a':(m/60)%12+(m<720?'a':'p')}</text>`}
  g+=`<rect x="8" y="22" width="${W-16}" height="20" rx="6" fill="var(--sunk)"/>`;
  if(isT)g+=`<rect x="8" y="22" width="${Math.max(0,X(nm)-8)}" height="20" rx="6" fill="var(--line2)"/>`;
  for(const s of sched){const x=X(s.sm),w=Math.max(5,X(s.em)-x);g+=`<rect x="${x.toFixed(1)}" y="22" width="${w.toFixed(1)}" height="20" rx="5" fill="${TYPE_C[s.e.type]||'var(--blue)'}" opacity="${isT&&s.em<nm?.45:1}"/>`}
  try{const ds=cafDoses(),base=new Date(d+'T00:00').getTime();if(ds.some(x=>x.at>base-12*36e5&&x.at<base+864e5)){let p='',mx=0;const pts=[];for(let m=a;m<=b;m+=20){const v=cafAt2(base+m*6e4,ds);pts.push([m,v]);mx=Math.max(mx,v)}
      if(mx>10){mx=Math.max(mx,200);p=pts.map(([m,v],i)=>`${i?'L':'M'}${X(m).toFixed(1)} ${(74-v/mx*24).toFixed(1)}`).join('');g+=`<path d="${p}L${X(b)} 74L${X(a)} 74Z" fill="var(--d-caf)" opacity=".16"/><path d="${p}" fill="none" stroke="var(--d-caf)" stroke-width="1.6"/>`}}}catch(e){}
  g+=`<line x1="8" x2="${W-8}" y1="74" y2="74" stroke="var(--line)" stroke-width="1"/>`;
  for(const l of log){const x=X(l.m);g+=`<circle cx="${x.toFixed(1)}" cy="58" r="5" fill="${TYPE_C[l.type]}" stroke="var(--surface)" stroke-width="2"/>`}
  if(isT){const x=X(nm);g+=`<line x1="${x}" x2="${x}" y1="10" y2="78" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/><circle cx="${x}" cy="9" r="5" fill="var(--sun)" stroke="var(--ink)" stroke-width="2"/>`}
  const nS=sched.length,nL=log.length;
  return`<button class="panel dl" data-act="timeline.open" data-d="${d}" aria-label="Day timeline: ${nS} scheduled, ${nL} logged. Open timeline."><svg viewBox="0 0 ${W} ${H}" class="spark" aria-hidden="true">${g}</svg>
    <span class="dl-k"><span><i style="background:var(--d-plan)"></i>Scheduled ${nS}</span><span><i style="background:var(--d-body)"></i>Logged ${nL}</span><span><i style="background:var(--d-caf)"></i>Caffeine</span><span class="go">Timeline ${ic('chev','sm')}</span></span></button>`}
function schedRows(d,max){const all=daySched(d),nm=nowMin(),isT=d===today();const timed=all.filter(s=>!s.allDay);
  const rows=timed.map(s=>`<li class="row${isT&&s.em<nm?' past':''}"><span class="when num">${esc(fmtTime(s.s))}<small>${esc(ampm(s.s)||'')}</small></span><span class="bar" style="--c:${TYPE_C[s.e.type]||'var(--blue)'}"></span><button class="main" ${s.e.type==='ext'?`data-act="ext.open" data-id="${esc(s.e.xid)}"`:`data-act="e.open" data-id="${esc(s.e.id)}"`}><span class="rt">${esc(s.e.title||'(busy)')}</span><span class="rs">${esc([s.em?'until '+fmtT(hm(s.em)):'',s.e.place||s.e.with||''].filter(Boolean).join(' · '))}</span></button>${isT&&s.sm<=nm&&s.em>nm?'<span class="tag blue">Now</span>':''}</li>`);
  return{n:timed.length,html:rows.slice(0,max||99).join('')}}
function habitStrip(){const hs=habits(),td=today();if(!hs.length)return empty('No habits yet','Track water, creatine, reading. One tap a day builds the streak.',`<button class="btn sm soft" data-act="habit.manage">Choose habits</button>`);
  return`<div class="habits">${hs.map(h=>{const c=hCount(h,td),done=c>=h.target,st=hStreak(h);
    return`<button class="habit${done?' done':''}" data-act="habit.tap" data-id="${esc(h.id)}" aria-label="${esc(h.name)}: ${c} of ${h.target}${st?`, ${st} day streak`:''}">${ring(c/h.target,54,6,done?ic('check'):`${c}<small>/${h.target}</small>`,done?'var(--green)':'var(--blue)')}<b>${esc(h.name)}</b><small>${st>1?`${st} day streak`:st===1?'1 day':'Start today'}</small></button>`}).join('')}</div>`}
ACT['habit.tap']=b=>{const h=habits().find(x=>x.id===b.dataset.id);if(!h)return;const L=hlog(),td=today(),c=hCount(h,td);L[td]=L[td]||{};
  if(c>=h.target){L[td][h.id]=0;commit();say(`${h.name} reset for today`,()=>{L[td][h.id]=c;commit()})}else{L[td][h.id]=c+1;commit();haptic();if(c+1>=h.target){const st=hStreak(h);say(st>1?`${h.name} done. ${st} days in a row.`:`${h.name} done for today`)}}};
ACT['habit.manage']=()=>{const have=new Set(habits().map(h=>h.name.toLowerCase()));
  const body=()=>`<ul class="rows tight">${habits().map(h=>`<li class="row"><span class="main"><span class="rt">${esc(h.name)}</span><span class="rs">${h.target} a day · ${hStreak(h)} day streak</span></span><span class="step"><button data-act="habit.t" data-id="${esc(h.id)}" data-d="-1" aria-label="Lower daily target">${ic('minus','sm')}</button><b>${h.target}</b><button data-act="habit.t" data-id="${esc(h.id)}" data-d="1" aria-label="Raise daily target">${ic('plus','sm')}</button></span><button class="ib" data-act="habit.del" data-id="${esc(h.id)}" aria-label="Remove ${esc(h.name)}">${ic('trash','sm')}</button></li>`).join('')||'<li class="row"><span class="main"><span class="rs">Nothing tracked yet. Pick from the suggestions below.</span></span></li>'}</ul>
    <div class="sec-h" style="margin-top:16px"><h2>Suggestions</h2></div><div class="chipwrap">${HABIT_SUGG.filter(s=>!habits().some(h=>h.name.toLowerCase()===s[1].toLowerCase())).map(s=>`<button class="chip" data-act="habit.add" data-n="${esc(s[1])}" data-t="${s[2]}" data-i="${esc(s[0])}">${ic('plus','sm')}${esc(s[1])}</button>`).join('')}</div>
    <div class="sec-h" style="margin-top:16px"><h2>Your own</h2></div><div class="btnrow"><input class="inp" id="hbNew" placeholder="Name, e.g. Read 20 pages" style="flex:3" aria-label="New habit name"><button class="btn" style="flex:1" data-act="habit.addown">Add</button></div>`;
  ACT['habit.manage'].body=body;if(topSheet()&&topSheet().dataset.sheet==='habits')setSheet(body());else sheet({title:'Habits',id:'habits',body:body()})};
const hbRe=()=>{ACT['habit.manage']();commit()};
ACT['habit.add']=b=>{habits().push({id:uid(),name:b.dataset.n,icon:b.dataset.i||'',target:+b.dataset.t||1});hbRe()};
ACT['habit.addown']=()=>{const i=qs('#hbNew'),n=(i.value||'').trim();if(!n){i.focus();return}habits().push({id:uid(),name:n.slice(0,40),icon:'',target:1});hbRe()};
ACT['habit.t']=b=>{const h=habits().find(x=>x.id===b.dataset.id);if(h){h.target=clamp(h.target+(+b.dataset.d),1,20);hbRe()}};
ACT['habit.del']=b=>{const a=habits(),i=a.findIndex(x=>x.id===b.dataset.id);if(i<0)return;const h=a[i];a.splice(i,1);hbRe();say(`Stopped tracking ${h.name}`,()=>{habits().splice(i,0,h);hbRe()})};

function intakePanel(){const td=today(),t=dayTotals(td),g=targets(td),h=hday(td)||{},c=cafNow();
  const left=Math.round(g.k-t.k);
  return`<div class="panel intake"><button class="in-main" data-act="nu" data-go="nav.seg:body:food" aria-label="Open food log"><div class="stat big"><b class="num">${fmtN(Math.abs(left))}<small>kcal ${left<0?'over':'left'}</small></b><span>${fmtN(t.k)} eaten of ${fmtN(g.k)}</span></div>${ring(t.k/g.k,64,8,'',left<0?'var(--red)':'var(--d-body)')}</button>
    <div class="grid3">${gauge('Protein',`${Math.round(t.p)}<small>/${g.p}g</small>`,t.p/g.p,'var(--d-plan)')}${gauge('Carbs',`${Math.round(t.c)}<small>/${g.c}g</small>`,t.c/g.c,'var(--d-money)')}${gauge('Fat',`${Math.round(t.f)}<small>/${g.f}g</small>`,t.f/g.f,'var(--d-mind)')}</div>
    <div class="in-foot"><button class="btn sm" data-act="food.log">${ic('plus','sm')}Log food</button><button class="btn sm sec" data-act="caf.open">${ic('caffeine','sm')}${c.mg>=1?Math.round(c.mg)+' mg':'Caffeine'}</button>${num(h.steps)?`<span class="mini"><b class="num">${fmtN(h.steps)}</b>steps</span>`:''}${num(h.sleepMin)?`<span class="mini"><b class="num">${(num(h.sleepMin)/60).toFixed(1)}h</b>sleep</span>`:''}</div></div>`}
function busPanel(){if(!syncOn())return'';const cfg=busCfg();busTick(false).then(ch=>{if(ch)refresh()});
  return sec('Bus',`<ul class="rows tight">${cfg.map(c=>{const b=BUS[c.route]||{},n=Date.now(),ds=(b.deps||[]).map(x=>Date.parse(x)).filter(t=>t>n-30000),nx=ds[0];
    return`<li class="row"><span class="tag blue">${esc(c.route)}</span><span class="main"><span class="rt">${esc(b.stopName||c.name||('Stop '+c.stop))}</span><span class="rs">${ds.length>1?'Then '+ds.slice(1,4).map(tsT).join(' · '):b.at?'No more buses listed today':'Checking live times'}</span></span><span class="meta${nx&&nx-n<6e5?' soon':''}">${nx?esc(etaTxt(nx)):'—'}</span></li>`}).join('')}</ul>`,`<button class="link" data-act="nav.open" data-tab="life" data-page="bus">Stops</button>`)}
function comingUp(){const dl=deadlines(),now=Date.now(),trips=of('trip').filter(t=>t.date&&dayDiff(t.date)>=0&&dayDiff(t.date)<=30).sort((a,b)=>a.date.localeCompare(b.date)),fu=followUps(7);
  if(!dl.length&&!trips.length&&!fu.length)return'';
  return sec('Coming up',`<ul class="rows">${dl.map(x=>{const ms=x.due-now,p=clamp((now-x.start)/(x.due-x.start),0,1),[a,b]=leftParts(ms);
    return`<li class="row">${ring(p,44,5,`<span style="font-size:12px">${a}</span>`,ms<864e5?'var(--red)':ms<3*864e5?'var(--sun)':'var(--blue)')}<button class="main" ${x.open?`data-act="e.open" data-id="${esc(x.open)}"`:'data-act="nav.open" data-tab="life" data-page="grades"'}><span class="rt">${esc(x.title)}</span><span class="rs">${esc(x.sub)} · ${esc(new Date(x.due).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}))}</span></button><span class="meta${ms<864e5?' late':''}">${esc(leftTxt(ms))}</span></li>`}).join('')}
    ${trips.map(t=>eRow(t)).join('')}${fu.map(({p,j})=>`<li class="row">${glyph('people','var(--d-money)')}<button class="main" data-act="e.open" data-id="${esc(j.id)}"><span class="rt">Follow up with ${esc(p.name||'contact')}</span><span class="rs">${esc(j.title||'')}</span></button><span class="meta">${esc(relDue(p.follow))}</span></li>`).join('')}</ul>`)}
function closeDay(){const h=new Date().getHours();if(h<20&&h>=4)return'';const td=today(),t=dayTotals(td),g=targets(td),done=db.entries.filter(e=>isDoable(e)&&e.done&&e.doneAt&&iso(new Date(e.doneAt))===td).length,open=dueOnDay(td).filter(e=>!e.done),hs=habits(),hd=hs.filter(x=>hCount(x,td)>=x.target).length,fm=of('focus').filter(e=>e.date===td).reduce((s,e)=>s+num(e.minutes),0);
  return sec('Close the day',`<div class="panel"><div class="tiles t3 flat"><div class="stat"><b class="num">${done}</b><span>done</span></div><div class="stat"><b class="num">${Math.round(t.p)}<small>g</small></b><span>protein of ${g.p}</span></div><div class="stat"><b class="num">${hs.length?hd+'/'+hs.length:fmtDurS(fm)}</b><span>${hs.length?'habits':'focus'}</span></div></div>
    ${open.length?`<p class="small" style="margin:12px 0">${plural(open.length,'item')} still open. Move them so tomorrow starts honest.</p><div class="btnrow"><button class="btn sm" data-act="day.roll">Move ${open.length} to tomorrow</button><button class="btn sm sec" data-act="nav.open" data-tab="life" data-page="review">Week review</button></div>`:`<p class="small" style="margin:12px 0 0">Nothing left open. ${logStreak()>1?logStreak()+' days logged in a row.':''}</p>`}</div>`)}
ACT['day.roll']=()=>{const o=dueOnDay(today()).filter(e=>!e.done),tm=addDays(1);o.forEach(e=>e.due=tm);commit();say(`${plural(o.length,'item')} moved to tomorrow`,()=>{o.forEach(e=>e.due=today());commit()})};

PAGES.today=()=>{const td=today(),nu=nextUpList(),sr=schedRows(td),due=[...overdue(),...dueOnDay(td),...extOn(td).filter(e=>e.allDay)],st=logStreak();
  const fresh=!db.entries.some(e=>!e.sample)&&!habits().length;
  let h=pageTop('Today',new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}),topTools());
  if(isLocked())return h+empty('Locked','Enter your passcode to see your day.');
  h+=heroCard(nu[0]);
  if(fresh)h+=`<div style="margin-top:12px">${hint('welcome','Welcome. The plus button takes plain sentences: "task email Bansal fri", "40g protein", "spent 12 coffee". Search and settings are at the top right. If you already use Life elsewhere, connect your server in Settings to bring your data in.')}</div>`;
  if(nu.length>1)h+=`<ul class="rows tight then">${nu.slice(1,3).map(n=>`<li class="row"><span class="main"><span class="rs">${esc(n.eyebrow)}</span><span class="rt">${esc(n.title)}</span></span><button class="btn sm soft" data-act="nu" data-go="${esc(n.acts[0][1])}">${esc(n.acts[0][0])}</button></li>`).join('')}</ul>`;
  h+=sec('The day',dayline(td)+(sr.n?`<ul class="rows sched" style="margin-top:8px">${sr.html}</ul>`:''),`<button class="link" data-act="add" data-type="meeting">${ic('plus','sm')}Event</button>`);
  h+=sec(`To do${due.filter(e=>!e.done&&!(e.type==='ext'&&isExtDone(e))).length?' · '+due.filter(e=>!e.done&&!(e.type==='ext'&&isExtDone(e))).length:''}`,due.length?eList(due):empty('Nothing due today','Add a task or a reminder and it shows up here on its day.',`<button class="btn sm soft" data-act="add" data-type="task">Add a task</button>`),`<button class="link" data-act="add" data-type="reminder">${ic('plus','sm')}Reminder</button>`);
  h+=`<span id="habits"></span>`+sec('Habits',habitStrip(),`<button class="link" data-act="habit.manage">Edit</button>`);
  h+=sec('Fuel',intakePanel());
  h+=busPanel()+comingUp()+closeDay();
  h+=`<p class="foot">${st>1?`${ic('flame','sm')} ${st} days logged in a row`:'Life'} · <button class="link inline" data-act="nav.open" data-tab="life" data-page="review">This week</button></p>`;
  return h};

/* ---------- timeline page: any day, everything in order (new) ---------- */
ACT['timeline.open']=b=>{NAV.tlDay=b.dataset.d||today();push('timeline')};
ACT['timeline.day']=b=>{NAV.tlDay=shiftDays(NAV.tlDay||today(),+b.dataset.d);paint(false)};
PAGES.timeline=()=>{const d=NAV.tlDay||today(),log=dayLog(d),t=dayTotals(d),all=daySched(d).filter(s=>s.allDay);
  let h=pageTop(d===today()?'Today, in order':fmtLong(d),'Timeline',`<button class="ib solid" data-act="timeline.day" data-d="-1" aria-label="Previous day">${ic('back')}</button><button class="ib solid" data-act="timeline.day" data-d="1" aria-label="Next day"${d>=addDays(30)?' disabled':''}>${ic('chev')}</button>`,true);
  h+=dayline(d).replace('data-act="timeline.open"','data-act="noop"');
  h+=`<div class="tiles t3" style="margin-top:8px"><div class="tile stat"><b class="num">${fmtN(t.k)}</b><span>kcal</span></div><div class="tile stat"><b class="num">${Math.round(t.p)}<small>g</small></b><span>protein</span></div><div class="tile stat"><b class="num">${log.filter(x=>x.title.startsWith('Done: ')).length}</b><span>done</span></div></div>`;
  if(all.length)h+=sec('All day',eList(all.map(s=>s.e)));
  h+=sec('In order',log.length?`<ol class="tl">${log.map(x=>`<li><span class="tl-t num">${esc(fmtT(hm(x.m)))}</span><span class="tl-d" style="--c:${TYPE_C[x.type]||'var(--ink3)'}"></span><${x.id&&find(x.id)?`button data-act="e.open" data-id="${esc(x.id)}"`:'span'} class="tl-b"><b>${esc(x.title)}</b>${x.sub?`<small>${esc(x.sub)}</small>`:''}</${x.id&&find(x.id)?'button':'span'}></li>`).join('')}</ol>`:empty('Nothing on this day','Scheduled events and anything you log (food, caffeine, workouts, focus, finished tasks) line up here.'));
  return h};
ACT['noop']=()=>{};

/* design: ember
   A dispatch board. Pure black, charcoal panels, one hot orange.
   Home reads like a tracking screen: a two-line date, a capture field with its action inside, three counters,
   then the next thing due as the active card with a marker travelling along a dotted route to its deadline,
   and the day drawn as a route on a street plan. The tab bar is a charcoal tray; the active tab is a solid orange disc.
   One motion idea everywhere: things travel along the line (markers, pages, sheets rows), short and without bounce. */
{
const EM_O='#FF5A1F',EM_OUT='cubic-bezier(.2,.8,.2,1)',EM_ORDER=['today','plan','work','health','mind'];
let emPrev=-1,emOnClick=null;
const emA=(n,k,o)=>{try{return n&&n.animate(k,o)}catch(e){return null}};
const emI=(k,c)=>{try{return ic(k,c)}catch(e){return''}};
const EM_CH='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg>';
const emE=s=>esc(String(s==null?'':s));
const emClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const emDay=t=>new Date(t).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
const emHM=s=>{const m=/(\d{1,2}):(\d\d)(?!.*\d{1,2}:\d\d)/.exec(String(s||''));return m?+m[1]*60+ +m[2]:null};
const emClock=m=>{try{return fmtT(String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'))}catch(e){return''}};
function emLeft(ms){ms=Math.abs(ms);const m=Math.max(1,Math.round(ms/6e4));if(m<60)return m+' min';const h=Math.floor(m/60);if(h<48)return h+' h '+(m%60)+' min';const d=Math.floor(h/24);return d+' d '+(h%24)+' h'}

/* ---- street plan + route, shared by Today (the day) and Schedule (the week) ---- */
const EM_RT=[[22,116],[84,116],[84,74],[150,74],[186,110],[246,110],[246,56],[336,56]];
const emLen=p=>{let L=0;for(let i=1;i<p.length;i++)L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return L};
function emAt(p,t){const L=emLen(p)*emClamp(t,0,1);let acc=0;const out=[p[0]];
  for(let i=1;i<p.length;i++){const d=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);
    if(acc+d>=L){const f=d?(L-acc)/d:0;out.push([p[i-1][0]+(p[i][0]-p[i-1][0])*f,p[i-1][1]+(p[i][1]-p[i-1][1])*f]);return out}
    out.push(p[i]);acc+=d}
  return out}
const emPts=p=>p.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ');
function emStreets(seed){const r=sgRnd(seed);let a='',b='';
  [22,84,150,186,246,300,336].forEach(x=>{a+=`<path d="M${x} -4V176"/>`});
  [20,56,74,110,116,150].forEach(y=>{a+=`<path d="M-4 ${y}H362"/>`});
  for(let i=0;i<3;i++){const x=(40+r()*260).toFixed(0);a+=`<path d="M${x} 176l150 -180"/>`}
  b+=`<path d="M-4 134H362"/><path d="M118 -4V176"/><path d="M-4 38l366 -22"/>`;
  return`<g class="ember-st">${a}</g><g class="ember-av">${b}</g>`}
/* stops: [{t:0..1,on:bool}], t = where "now" is, or null */
function emMap(seed,stops,t,labels,route){const p=route||EM_RT,a=p[0],z=p[p.length-1],done=t==null?p:emAt(p,t),at=done[done.length-1];
  const dots=stops.map(s=>{const q=emAt(p,s.t),c=q[q.length-1],x=c[0].toFixed(1);
    if(s.n!=null)return`<circle class="w${s.past?' p':''}${s.hot?' h':''}" cx="${x}" cy="${c[1].toFixed(1)}" r="11"/><text class="wn${s.hot?' h':''}" x="${x}" y="${(c[1]+4).toFixed(1)}" text-anchor="middle">${s.n}</text><text class="sl${s.hot?' h':''}" x="${x}" y="${(c[1]+(s.up?-18:27)).toFixed(1)}" text-anchor="middle">${emE(s.lab)}</text>`;
    return`<circle class="s${s.past?' p':''}${s.hot?' h':''}" cx="${x}" cy="${c[1].toFixed(1)}" r="${s.hot?5:4}"/>`}).join('');
  return`<svg class="ember-mapsvg" viewBox="0 0 358 168" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${emStreets(seed)}
    <g class="ember-rl"><polyline class="b" points="${emPts(p)}"/>${t==null?'':`<polyline class="a" points="${emPts(done)}"/>`}
      ${route||(t!=null&&t<.06)?'':`<circle class="n0" cx="${a[0]}" cy="${a[1]}" r="5"/><circle class="n1" cx="${z[0]}" cy="${z[1]}" r="5"/>`}${dots}
      ${labels?`<text class="el" x="${a[0]-6}" y="${a[1]+22}">${emE(labels[0])}</text><text class="el" x="${z[0]+6}" y="${z[1]-14}" text-anchor="end">${emE(labels[1])}</text>`:''}
      ${t==null||route?'':`<g class="ember-now" style="transform:translate(${at[0].toFixed(1)}px,${at[1].toFixed(1)}px)"><circle class="r" r="11"/><circle class="m" r="6"/></g>`}</g></svg>`}

/* ---- Today: what the active card is about ---- */
function emPick(){const now=Date.now();let best=null;
  try{for(const e of db.entries){if((e.type!=='task'&&e.type!=='reminder')||e.done||!e.due)continue;
    const due=+atLocal(e.due,e.time||'23:59'),dd=dayDiff(e.due),lv=lvOf(e),late=dd<0||(!!e.time&&due<now);
    const rank=lv==='Urgent'&&dd<=0?0:late?1:2,c={e,due,lv,late,rank};
    if(!best||c.rank<best.rank||(c.rank===best.rank&&c.due<best.due))best=c}}catch(x){}
  return best}
function emActive(){const now=Date.now(),c=emPick();
  if(!c){let nx=null;try{const n=new Date(),nm=n.getHours()*60+n.getMinutes();nx=dayItems(today()).map(e=>({e,m:emHM(e.allDay?'':(e.start||e.time))})).filter(x=>x.m!=null&&x.m>nm)[0]}catch(x){}
    if(nx){const n=new Date(),nm=n.getHours()*60+n.getMinutes(),p=emClamp(nm/nx.m,.04,.96);
      return`<section class="ember-act"><div class="ember-act-h"><span class="ember-act-k">Up next</span></div>
        <button class="ember-act-t" ${nx.e.id?`data-open="${emE(nx.e.id)}"`:''}>${emE(nx.e.title||'Scheduled')}</button>
        ${emTrack(p,'Now',emClock(nm),'Starts',emClock(nx.m))}
        <div class="ember-act-f"><span class="ember-eta"><small>Starts in</small><b>${emLeft((nx.m-nm)*6e4)}</b></span><button class="ember-go" data-goto="plan">Schedule</button></div></section>`}
    return`<section class="ember-act is-clear"><div class="ember-act-h"><span class="ember-act-k">Up next</span></div><div class="ember-act-t">Nothing due</div>
      ${emTrack(1,'Now','Clear','Next','Not set')}
      <div class="ember-act-f"><span class="ember-eta"><small>Road ahead</small><b>Clear</b></span><button class="ember-go" data-add="task">Add a task</button></div></section>`}
  const e=c.e,start=Math.min(e.created||c.due-14*864e5,c.due-36e5),p=c.late?1:emClamp((now-start)/(c.due-start),.04,.96);
  const st=c.rank===0?' is-urgent':c.late?' is-late':c.lv==='High'?' is-high':'';
  const kind=e.type==='task'?'Task':'Reminder',tag=c.lv==='Urgent'?'Urgent':c.late?'Overdue':c.lv==='High'?'High':'';
  let dueS='';try{dueS=relDue(e.due)+(e.time?', '+fmtT(e.time):'')}catch(x){dueS=e.due}
  if(c.late&&!/late/.test(dueS))dueS=emDay(c.due);
  return`<section class="ember-act${st}" data-emid="${emE(e.id)}"><div class="ember-act-h"><span class="ember-act-k">Up next · ${kind}</span>${tag?`<span class="ember-tag">${tag}</span>`:''}</div>
    <button class="ember-act-t" data-open="${emE(e.id)}">${emE(titleOf(e))}</button>
    ${emTrack(p,'Added',emDay(start),'Due',c.late?emDay(c.due):dueS)}
    <div class="ember-act-f"><span class="ember-eta"><small>${c.late?'Late by':'Due in'}</small><b>${emLeft(c.due-now)}</b></span>
      <button class="ember-tick" data-emdone="${emE(e.id)}" aria-label="Mark done">${emI('check')}</button><button class="ember-go" data-open="${emE(e.id)}">Open</button></div></section>`}
function emTrack(p,fl,fv,tl,tv){const pc=(p*100).toFixed(1);
  return`<div class="ember-rt"><div class="ember-rt-e"><span><small>${emE(fl)}</small><b>${emE(fv)}</b></span><span class="r"><small>${emE(tl)}</small><b>${emE(tv)}</b></span></div>
    <div class="ember-rt-l"><i class="ember-rt-d"></i><i class="ember-rt-p" style="transform:scaleX(${p.toFixed(3)})"></i><i class="ember-rt-a"></i><i class="ember-rt-z"></i>
      <span class="ember-mk" style="transform:translateX(${pc}%)"><i>${EM_CH}</i></span></div></div>`}

function emToday(el){
  const B=el.querySelector(':scope>.sgbento');if(!B||el.querySelector(':scope>.ember-home'))return;
  const tx=n=>n?n.textContent.trim():'',q=s=>B.querySelector(s);
  const sm=[...B.querySelectorAll('.sgt.s')].map(b=>({g:b.dataset.goto||'',n:tx(b.querySelector('.n')),l:tx(b.querySelector('.l')),i:(b.querySelector('svg')||{}).outerHTML||''}));
  const by=re=>sm.find(x=>re.test(x.l))||null;
  const due=by(/due/i),steps=by(/step/i),sleep=by(/sleep/i),spent=by(/spent/i);
  const kc=q('.sgt.kc'),pr=q('.sgt.pr'),big=q('.sgt.big');
  const prN=pr?tx(pr.querySelector('.n')).replace(tx(pr.querySelector('.n small')),'').trim():'—',prG=pr?tx(pr.querySelector('.n small')).replace(/^\/\s*/,''):'';
  const K=(g,icon,n,l)=>`<button class="ember-k" data-goto="${emE(g)}"><span class="ember-ki">${icon}</span><b class="ember-n" data-emc>${emE(n)}</b><small>${emE(l)}</small></button>`;
  const kpi=K(due?due.g:'work:task',emI('task'),due?due.n:'0','Due today')
    +K(kc?kc.dataset.goto:'health:food',emI('flame'),kc?tx(kc.querySelector('.n')):'—',kc?tx(kc.querySelector('.l')):'Calories left')
    +K(pr?pr.dataset.goto:'health:food',emI('food'),prN,prG?`Protein of ${prG}`:'Protein');
  const C=(x,l)=>x?`<button class="ember-c" data-goto="${emE(x.g)}"><small>${emE(l||x.l)}</small><b class="ember-n" data-emc>${emE(x.n)}</b></button>`:'';
  const strip=C(big?{g:big.dataset.goto||'work:task',n:tx(big.querySelector('.n')),l:tx(big.querySelector('.l')).replace(/^due this week$/i,'This week')}:null)+C(steps)+C(sleep)+C(spent);
  /* the day as a route: 6 AM to 11 PM, a stop for everything on the schedule */
  let map='',nextRow='<span class="ember-mf-t"><small>Next stop</small><b>No more stops today</b></span>';
  try{const n=new Date(),nm=n.getHours()*60+n.getMinutes(),T=m=>emClamp((m-360)/(1020),0,1),t=emClamp(T(nm),.02,.98);
    const its=dayItems(today()).map(e=>({e,m:emHM(e.allDay?'':(e.start||e.time))})).filter(x=>x.m!=null);
    const nx=its.find(x=>x.m>nm);
    map=emMap(11,its.slice(0,10).map(x=>({t:T(x.m),past:x.m<=nm,hot:nx&&x===nx})),t,['6 AM','11 PM']);
    if(nx)nextRow=`<span class="ember-mf-t"><small>Next stop · ${emE(emClock(nx.m))}</small><b>${emE(nx.e.title||'Scheduled')}</b></span>`;
    else if(!its.length)nextRow='<span class="ember-mf-t"><small>Today’s route</small><b>Nothing on the schedule</b></span>'}catch(x){map=emMap(11,[],.5,['6 AM','11 PM'])}
  const home=document.createElement('div');home.className='ember-home';
  home.innerHTML=`<div class="ember-find">${typeof quickBar==='function'?quickBar('qcEmber'):''}</div>
    <div class="ember-sh"><h2>Today</h2><button class="link" data-goto="work:task">View all</button></div>
    <div class="ember-kpi">${kpi}</div>
    ${emActive()}
    <button class="ember-map" data-goto="plan" aria-label="Today's schedule">${map}<span class="ember-mf"><span class="ember-mf-i">${emI('plan')}</span>${nextRow}<span class="ember-mf-c">${EM_CH}</span></span></button>
    <div class="ember-strip">${strip}</div>`;
  const f=home.querySelector('.ember-find form');
  if(f){const inp=f.querySelector('input'),btn=f.querySelector('button[type="submit"]'),bi=f.querySelector('.qbi');if(inp)inp.placeholder='Add anything: task call mom fri';if(btn)btn.textContent='Add';if(bi)bi.innerHTML=emI('plus')}
  const acts=B.querySelector('.hero-actions');
  if(acts){acts.classList.add('ember-acts');home.appendChild(acts)}
  B.before(home);B.classList.add('ember-off');
  const bk=el.querySelector(':scope>.banner');if(bk)home.after(bk)}

/* ---- Schedule: the week as a route, a stop per day ---- */
function emPlan(el){if(el.querySelector(':scope>.ember-week'))return;
  const R=[...Array(7)].map((_,i)=>[35+i*48,i%2?58:98]),cum=[0];for(let i=1;i<7;i++)cum.push(cum[i-1]+Math.hypot(R[i][0]-R[i-1][0],R[i][1]-R[i-1][1]));
  let stops=[],t=0,sub='';
  try{const n=new Date(),dow=(n.getDay()+6)%7;let total=0;
    for(let i=0;i<7;i++){const d=addDays(i-dow);let c=0;try{c=dayItems(d).length}catch(x){}
      try{c+=db.entries.filter(e=>(e.type==='task'||e.type==='reminder')&&!e.done&&e.due===d).length}catch(x){}
      if(i>=dow)total+=c;
      stops.push({t:cum[i]/cum[6],past:i<dow,hot:i===dow,n:c,lab:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i],up:i%2===1})}
    t=cum[dow]/cum[6];sub=total?`${total} ${total===1?'stop':'stops'} left this week`:'Nothing left this week'}catch(x){}
  const w=document.createElement('div');w.className='ember-map ember-week';
  w.innerHTML=emMap(31,stops,t,null,R)+`<span class="ember-mf"><span class="ember-mf-i">${emI('plan')}</span><span class="ember-mf-t"><small>This week’s route</small><b>${emE(sub)}</b></span></span>`;
  const sc=el.querySelector(':scope>.sgcap')||el.querySelector(':scope>.sgscene');if(sc)sc.after(w)}

/* numbers count up to their value instead of appearing */
function emCount(root,delay){root.querySelectorAll('[data-emc]').forEach(n=>{const s=n.dataset.emv||n.textContent,m=/^(\D*)(\d[\d,]*)(\.\d+)?(.*)$/.exec(s);if(!m)return;
  const v=parseFloat((m[2]+(m[3]||'')).replace(/,/g,''));if(!isFinite(v)||v<=1)return;n.dataset.emv=s;const dec=m[3]?m[3].length-1:0,comma=m[2].includes(',');
  const fmt=x=>m[1]+(comma?Math.round(x).toLocaleString('en-US'):x.toFixed(dec))+m[4];let t0=0;n.textContent=fmt(0);
  const step=ts=>{if(!n.isConnected)return;if(!t0)t0=ts;const k=emClamp((ts-t0-(delay||0))/420,0,1),e=1-Math.pow(1-k,3);n.textContent=k>=1?s:fmt(v*e);if(k<1)requestAnimationFrame(step)};
  requestAnimationFrame(step)})}

DESIGNS.ember={
  name:'Ember',note:'Dispatch board: route cards, orange disc',chrome:'#000000',
  sw:['#000000','#161616','#FF5A1F','#F5F5F3'],
  scene(k){return dzScene(k,'')},
  enter(){
    const nav=document.querySelector('nav.tabs');
    if(nav&&!nav.querySelector('.ember-disc'))nav.insertAdjacentHTML('afterbegin','<span class="ember-disc" aria-hidden="true"><i></i></span>');
    emPrev=-1;
    emOnClick=ev=>{if(!dzIs('ember'))return;const t=ev.target.closest&&ev.target.closest('[data-emdone]');
      if(t){ev.preventDefault();ev.stopImmediatePropagation();const id=t.dataset.emdone,card=t.closest('.ember-act');
        t.classList.add('on');
        if(card&&!noMotion()){emA(t,[{transform:'scale(.8)'},{transform:'none'}],{duration:180,easing:EM_OUT});
          const mk=card.querySelector('.ember-mk'),pg=card.querySelector('.ember-rt-p');
          emA(mk,[{transform:mk.style.transform},{transform:'translateX(100%)'}],{duration:320,easing:EM_OUT,fill:'forwards'});
          emA(pg,[{transform:pg.style.transform},{transform:'scaleX(1)'}],{duration:320,easing:EM_OUT,fill:'forwards'})}
        setTimeout(()=>{try{setDone(id,true,null);toastAct('Done','Undo',()=>setDone(id,false,null))}catch(e){console.error(e)}},noMotion()?0:340);return}
      /* ticking a row: the ring fills and the row settles back */
      const c=ev.target.closest&&ev.target.closest('.row [data-chk]');
      if(c&&!noMotion()){const r=c.closest('.row');if(r&&!r.classList.contains('done'))emA(r.querySelector('.rowbtn'),[{opacity:1,transform:'none'},{opacity:.5,transform:'translateX(6px)'}],{duration:240,easing:EM_OUT,fill:'forwards'})}};
    document.addEventListener('click',emOnClick,true)},
  leave(){
    document.querySelectorAll('.ember-disc').forEach(n=>n.remove());
    if(emOnClick){document.removeEventListener('click',emOnClick,true);emOnClick=null}},
  pane(k,el){if(k==='today')emToday(el);else if(k==='plan')emPlan(el)},
  sheet(el){const b=el.querySelector('#sheetBody');if(!b)return;
    /* the + sheet: the capture field leads, like Home */
    const q=b.querySelector(':scope>.ad-q'),cap=b.querySelector(':scope>.ad-cap');
    if(q&&cap){if(q.nextElementSibling!==cap)cap.before(q);
      const fix=()=>{const f=q.querySelector('form');if(!f||f.dataset.em)return;f.dataset.em='1';const inp=f.querySelector('input'),btn=f.querySelector('button[type="submit"]'),bi=f.querySelector('.qbi');if(inp)inp.placeholder='Type it: spent 12 coffee';if(btn)btn.textContent='Add';if(bi)bi.innerHTML=emI('plus')};
      fix();setTimeout(fix,0)}},
  /* arriving on a tab: the page comes in along the direction you travelled, the marker runs to its place, numbers count */
  arrive(v,from,delay,light){try{v.getAnimations({subtree:true}).forEach(a=>a.cancel())}catch(e){}
    const d0=delay||0,i=EM_ORDER.indexOf(state.tab),dir=emPrev<0||light||i===emPrev?0:(i>emPrev?1:-1);emPrev=i;
    const kids=[...v.children].filter(n=>n.offsetParent!==null&&n.getBoundingClientRect().top<innerHeight);
    const parts=[];kids.forEach(n=>{if(n.classList.contains('ember-home'))parts.push(...n.children);else parts.push(n)});
    parts.slice(0,9).forEach((n,j)=>emA(n,[{opacity:0,transform:dir?`translateX(${dir*28}px)`:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:300,delay:d0+j*32,easing:EM_OUT,fill:'backwards'}));
    v.querySelectorAll('.ember-mk').forEach(m=>emA(m,[{transform:'translateX(0%)'},{transform:m.style.transform}],{duration:450,delay:d0+160,easing:EM_OUT,fill:'backwards'}));
    v.querySelectorAll('.ember-rt-p').forEach(m=>emA(m,[{transform:'scaleX(0)'},{transform:m.style.transform}],{duration:450,delay:d0+160,easing:EM_OUT,fill:'backwards'}));
    v.querySelectorAll('.ember-now').forEach(m=>emA(m,[{opacity:0},{opacity:1}],{duration:240,delay:d0+260,easing:'ease-out',fill:'backwards'}));
    emCount(v,d0+80);return true},
  /* the opening: one dotted route across a black screen, the marker runs it from yesterday to today, then the board is there */
  intro(el,api){const W=api.W,H=api.H,A=api.A,n=new Date(),y=new Date(n-864e5),wd=d=>d.toLocaleDateString('en-US',{weekday:'long'});
    const L=24,TW=W-48,cy=Math.round(H*.5);
    el.innerHTML=`<div class="ember-ix" style="left:${L}px;top:${cy-118}px;width:${TW}px">
        <b class="ember-ix-w">Life</b>
        <div class="ember-ix-e"><span><small>From</small><b>${emE(wd(y))}</b></span><span class="r"><small>To</small><b>${emE(wd(n))}</b></span></div>
        <div class="ember-rt-l"><i class="ember-rt-d"></i><i class="ember-rt-p" style="transform:scaleX(0)"></i><i class="ember-rt-a"></i><i class="ember-rt-z"></i><span class="ember-mk" style="transform:translateX(0%)"><i>${EM_CH}</i></span></div>
        <div class="ember-ix-f"><small>Arriving</small><b>${emE(n.toLocaleDateString('en-US',{weekday:'long',day:'numeric',month:'long'}))}</b></div></div>`;
    const q=s=>el.querySelector(s),T0=220,RUN=900;
    A(q('.ember-ix-w'),[{opacity:0,transform:'translateX(-16px)'},{opacity:1,transform:'none'}],{duration:320,delay:40,easing:EM_OUT,fill:'both'});
    A(q('.ember-ix-e'),[{opacity:0,transform:'translateX(-16px)'},{opacity:1,transform:'none'}],{duration:320,delay:110,easing:EM_OUT,fill:'both'});
    A(q('.ember-rt-l'),[{opacity:0},{opacity:1}],{duration:240,delay:150,easing:'ease-out',fill:'both'});
    A(q('.ember-mk'),[{transform:'translateX(0%)'},{transform:'translateX(100%)'}],{duration:RUN,delay:T0,easing:'cubic-bezier(.45,0,.2,1)',fill:'both'});
    A(q('.ember-rt-p'),[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:RUN,delay:T0,easing:'cubic-bezier(.45,0,.2,1)',fill:'both'});
    A(q('.ember-ix-f'),[{opacity:0,transform:'translateX(-16px)'},{opacity:1,transform:'none'}],{duration:320,delay:T0+RUN-260,easing:EM_OUT,fill:'both'});
    const OUT_AT=T0+RUN+260;
    A(q('.ember-ix'),[{opacity:1,transform:'none'},{opacity:0,transform:'translateX(28px)'}],{duration:240,delay:OUT_AT,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'});
    api.reveal(OUT_AT+120);
    A(el,[{opacity:1},{opacity:0}],{duration:260,delay:OUT_AT+140,easing:'ease-out',fill:'forwards'});
    return OUT_AT+400}
};

const S=dzSel('ember')+'[data-design]',SP=S+'[data-lay="port"]';
const NUMS=':is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hero-stats b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.dl .cd-l span,.dl .cd-l small,.caf-st b,.wk-top b,.ember-n,.ember-eta b)';
const PANELS=':is(.card-s,.list,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat,ul.list.rml)';
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-ember">
@import url("https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700&display=swap");
${S}{
  --bg:#000000; --surface:#141414; --surface2:#1E1E1E; --line:rgb(255 255 255 / .08); --ink:#F5F5F3; --ink2:#D2D2CF; --muted:#A1A19E;
  --accent:${EM_O}; --accent-ink:#0A0A0A;
  --paper:#141414; --paper-ink:#F5F5F3; --paper-sub:#A1A19E; --paper-2:#262626; --paper-line:rgb(255 255 255 / .08);
  --ptile:#000000; --ptile-ink:#F5F5F3; --ptile-sub:#A1A19E;
  --sage:#141414; --sage-ink:#F5F5F3; --sage-soft:#262626;
  --bar:#161616; --bar-ink:#A1A19E; --late:${EM_O}; --soon:#F5F5F3; --good:#F5F5F3;
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:#141414; --pf2:#141414; --pin:#1E1E1E; --pin2:#1E1E1E; --pedge:transparent; --pedge2:transparent;
  --sh0:#000; --sh1:#000; --sh2:#000; --sh3:#000;
  --em-f:'Manrope','SF Pro Text',-apple-system,BlinkMacSystemFont,'Inter',system-ui,'Segoe UI',Roboto,sans-serif;
  --ui:var(--em-f); --sgf:var(--em-f); --serif:var(--em-f);
  --em-hl:inset 0 1px 0 rgb(255 255 255 / .06),inset 0 0 0 1px rgb(255 255 255 / .05);
  --em-up:inset 0 1px 0 rgb(255 255 255 / .08),inset 0 0 0 1px rgb(255 255 255 / .06),0 1px 2px rgb(0 0 0 / .6),0 12px 24px -12px rgb(0 0 0 / .9);
  --em-out:${EM_OUT};
  color-scheme:dark;
}
${S},${S} body{background:#000!important;font-family:var(--em-f)}
${S} body::before,${S} #mesh,${S} #bgcurve,${S} #flora{display:none!important}
${S} #sgx.dzx{background:#000}
${S} button,${S} input,${S} textarea,${S} select{font-family:var(--em-f)}
${S} ${NUMS}{font-family:var(--em-f)!important;font-variant-numeric:tabular-nums;font-weight:700!important;letter-spacing:-.01em!important}
${S} em{font-style:normal}

/* ================= top bar ================= */
${S} .top,${S}.sg-over .top{background:#000!important;box-shadow:none}
${S}.sg-over .top{box-shadow:inset 0 -1px 0 rgb(255 255 255 / .08)}
${S}.sg-over body::after{background:#000}
${S} .ib,${S}:not(.sg-over) #top .ib{background:#161616;color:#F5F5F3;box-shadow:var(--em-hl)!important;transition:transform .12s var(--em-out),background-color .12s}
${S} .ib:active{transform:scale(.94);background:#262626}
${S} .av,${S}:not(.sg-over) #top .av{background:#262626;color:#F5F5F3;font:700 14px var(--em-f);box-shadow:var(--em-hl)}
${S} #top .hello h1,${S} #top .hello h1 em,${S}:not(.sg-over) #top .hello h1,${S}:not(.sg-over) #top .hello h1 em{color:#F5F5F3!important;font:600 15px/20px var(--em-f)!important;letter-spacing:0}
${S} #top .hello .cap,${S} #top .hello h1 .hl1,${S}:not(.sg-over) #top .hello .cap,${S}:not(.sg-over) #top .hello h1 .hl1{color:#A1A19E!important;font:500 12px/16px var(--em-f)!important;letter-spacing:0}
${S} .badge,${S}:not(.sg-over) #top .badge{background:#F5F5F3;color:#0A0A0A;font:700 11px var(--em-f);box-shadow:0 0 0 2px #000}

/* ================= headline ================= */
${S} .sgscene.dz{height:auto!important;margin:0!important;padding:8px 0 0;overflow:visible;contain:none;background:none!important;border-radius:0!important}
${S} .sghd{position:static!important;opacity:1!important;animation:none!important;transform:none!important;display:flex;align-items:flex-end;justify-content:space-between;gap:12px}
${S} .sgcap{display:none!important}
${S} .sghd .sgl>i,${S} .sgl>i{font:700 34px/40px var(--em-f)!important;letter-spacing:-.025em!important;color:#F5F5F3;text-shadow:none!important}
${S} .sghd .sgl.sg2>i{color:#8B8B88}
${S} .sgpill{flex:none;height:44px;margin:0 0 -2px;padding:0 14px 0 8px;border-radius:999px;background:#161616;color:#F5F5F3;font:600 13px var(--em-f);box-shadow:var(--em-hl);transition:transform .12s var(--em-out)}
${S} .sgpill:active{transform:scale(.96)}
${S} .sgpill b{background:#2E2E2E;color:#F5F5F3;font:700 12px var(--em-f);min-width:24px;height:24px}
${S} #view .pane>.sgscene+.sgcap+*{margin-top:16px!important}

/* ================= Home ================= */
${S} .ember-off{display:none!important}
${S} .ember-home{display:grid;gap:12px;min-width:0}
${S} .ember-home>*{min-width:0}
/* capture field, its action inside */
${S} .ember-find .qbar,${S} .sheet .qbar{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:8px;height:56px;margin:0;padding:0 6px 0 16px;border-radius:16px;background:#161616;box-shadow:var(--em-hl)}
${S} .qbar .qbi{color:#A1A19E;display:grid;place-items:center}
${S} .qbar .qbi svg{width:18px;height:18px}
${S} .qbar input{height:44px;padding:0;background:transparent!important;box-shadow:none!important;border:0;font:500 15px var(--em-f);color:#F5F5F3;min-width:0}
${S} .qbar button[type="submit"]{min-width:64px;height:44px;padding:0 16px;border-radius:12px;background:${EM_O};color:#0A0A0A;font:700 14px var(--em-f);box-shadow:none;transition:transform .12s var(--em-out)}
${S} .qbar button[type="submit"]:active{transform:scale(.95)}
${S} .qbar:focus-within{box-shadow:inset 0 0 0 1.5px rgb(255 255 255 / .28)}
${S} .qbar .qprev{position:absolute;left:16px;right:16px;top:100%;margin-top:4px;font:500 12px/16px var(--em-f);color:#A1A19E}
${S} .ember-find .qbar.has{margin-bottom:20px}
/* section label */
${S} .ember-sh{display:flex;align-items:center;justify-content:space-between;min-height:28px;margin:8px 0 -4px}
${S} .ember-sh h2{margin:0}
/* three counters */
${S} .ember-kpi{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
${S} .ember-k{display:flex;flex-direction:column;align-items:center;gap:4px;min-height:116px;padding:16px 8px 14px;border-radius:16px;background:#141414;color:#F5F5F3;text-align:center;box-shadow:var(--em-hl);transition:transform .12s var(--em-out),background-color .12s}
${S} .ember-k:active,${S} .ember-c:active{transform:scale(.97);background:#1E1E1E}
${S} .ember-ki{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;background:#262626;color:#F5F5F3;margin-bottom:4px;box-shadow:var(--em-hl)}
${S} .ember-ki svg{width:17px;height:17px;stroke-width:2.2}
${S} .ember-k b{font:700 22px/28px var(--em-f);letter-spacing:-.01em}
${S} .ember-k small{font:500 12px/16px var(--em-f);color:#A1A19E;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* the active card */
${S} .ember-act{display:grid;gap:12px;padding:16px;border-radius:22px;background:#141414;box-shadow:inset 0 0 0 1.5px ${EM_O},0 12px 24px -12px rgb(0 0 0 / .9);color:#F5F5F3}
${S} .ember-act-h{display:flex;align-items:center;justify-content:space-between;min-height:24px}
${S} .ember-act-k{font:500 12px/16px var(--em-f);color:#A1A19E}
${S} .ember-tag{height:24px;padding:0 10px;border-radius:999px;display:inline-flex;align-items:center;font:700 12px var(--em-f);color:${EM_O};box-shadow:inset 0 0 0 1.5px ${EM_O}}
${S} .ember-act-t{display:block;width:100%;min-height:44px;margin:-10px 0;padding:8px 0;text-align:left;font:700 20px/26px var(--em-f);letter-spacing:-.015em;color:inherit;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
${S} div.ember-act-t{display:flex;align-items:center}
${S} .ember-rt{display:grid;gap:10px;padding:12px 12px 14px;border-radius:16px;background:#1C1C1C;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .04)}
${S} .ember-rt-e,${S} .ember-ix-e{display:flex;justify-content:space-between;gap:12px}
${S} .ember-rt-e span,${S} .ember-ix-e span{display:grid;min-width:0}
${S} .ember-rt-e .r,${S} .ember-ix-e .r{text-align:right}
${S} .ember-rt-e small,${S} .ember-eta small,${S} .ember-ix small{font:500 12px/16px var(--em-f);color:#A1A19E;opacity:1}
${S} .ember-rt-e b{font:600 13px/18px var(--em-f);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} .ember-rt-l{position:relative;height:24px;margin:0 12px}
${S} .ember-rt-d{position:absolute;left:0;right:0;top:11px;height:2px;background-image:radial-gradient(circle,#5E5E5B 1px,transparent 1.2px);background-size:8px 2px;background-repeat:repeat-x}
${S} .ember-rt-p{position:absolute;left:0;right:0;top:11px;height:2px;border-radius:999px;background:${EM_O};transform-origin:0 50%}
${S} .ember-rt-a,${S} .ember-rt-z{position:absolute;top:7px;width:10px;height:10px;border-radius:50%;background:#1C1C1C;box-shadow:inset 0 0 0 2px ${EM_O}}
${S} .ember-rt-a{left:-5px}
${S} .ember-rt-z{right:-5px;box-shadow:inset 0 0 0 2px #8B8B88}
${S} .ember-mk{position:absolute;left:0;right:0;top:0;height:24px;pointer-events:none;will-change:transform}
${S} .ember-mk i{position:absolute;left:-12px;top:0;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:${EM_O};color:#0A0A0A;box-shadow:0 0 0 3px #1C1C1C}
${S} .ember-mk svg{width:14px;height:14px}
${S} .ember-act-f{display:flex;align-items:center;gap:8px}
${S} .ember-eta{display:grid;flex:1;min-width:0}
${S} .ember-eta b{font:700 15px/20px var(--em-f);color:${EM_O}}
${S} .ember-go{height:44px;padding:0 20px;border-radius:999px;background:${EM_O};color:#0A0A0A;font:700 14px var(--em-f);box-shadow:inset 0 1px 0 rgb(255 255 255 / .25);transition:transform .12s var(--em-out)}
${S} .ember-tick{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:#262626;color:#F5F5F3;box-shadow:var(--em-hl);transition:transform .12s var(--em-out),background-color .12s}
${S} .ember-tick svg{width:18px;height:18px;stroke-width:2.4}
${S} .ember-tick.on{background:#F5F5F3;color:#0A0A0A}
${S} .ember-go:active,${S} .ember-tick:active{transform:scale(.95)}
/* levels on the active card: High is ringed, late is ringed and parked at the end, Urgent is the whole card */
${S} .ember-act.is-late{box-shadow:inset 0 0 0 1.5px ${EM_O},0 12px 24px -12px rgb(0 0 0 / .9)}
${S} .ember-act.is-late .ember-tag{background:${EM_O};color:#0A0A0A;box-shadow:none}
${S} .ember-act.is-late .ember-rt-z{box-shadow:inset 0 0 0 2px ${EM_O}}
${S} .ember-act.is-urgent{background:${EM_O};color:#0A0A0A;box-shadow:inset 0 1px 0 rgb(255 255 255 / .3),0 1px 2px rgb(0 0 0 / .6),0 12px 24px -12px rgb(0 0 0 / .9)}
${S} .ember-act.is-urgent .ember-act-k{color:rgb(10 10 10 / .8)}
${S} .ember-act.is-urgent .ember-tag{background:#0A0A0A;color:#F5F5F3;box-shadow:none}
${S} .ember-act.is-urgent .ember-rt{background:#0A0A0A;color:#F5F5F3;box-shadow:none}
${S} .ember-act.is-urgent :is(.ember-rt-a,.ember-rt-z){background:#0A0A0A}
${S} .ember-act.is-urgent .ember-mk i{box-shadow:0 0 0 3px #0A0A0A}
${S} .ember-act.is-urgent .ember-eta small{color:#0A0A0A!important;opacity:1}
${S} .ember-act.is-urgent .ember-eta b{color:#0A0A0A}
${S} .ember-act.is-urgent .ember-go{background:#0A0A0A;color:#F5F5F3;box-shadow:none}
${S} .ember-act.is-urgent .ember-tick{background:transparent;color:#0A0A0A;box-shadow:inset 0 0 0 2px #0A0A0A}
${S} .ember-act.is-clear .ember-mk{display:none}
/* route panel */
${S} .ember-map{position:relative;display:block;width:100%;padding:0;border-radius:22px;background:#101010;overflow:hidden;box-shadow:var(--em-hl);text-align:left;color:#F5F5F3;transition:transform .12s var(--em-out)}
${S} button.ember-map:active{transform:scale(.985)}
${S} .ember-mapsvg{display:block;width:100%;height:168px}
${S} .ember-st{fill:none;stroke:#fff;stroke-opacity:.06;stroke-width:1;vector-effect:non-scaling-stroke}
${S} .ember-av{fill:none;stroke:#fff;stroke-opacity:.035;stroke-width:7}
${S} .ember-rl polyline{fill:none;stroke-width:3;stroke-linejoin:round;stroke-linecap:round}
${S} .ember-rl .b{stroke:#3A3A38}
${S} .ember-rl .a{stroke:#8B8B88}
${S} .ember-rl .n0{fill:#101010;stroke:#C9C9C6;stroke-width:2.5}
${S} .ember-rl .n1{fill:#101010;stroke:#8B8B88;stroke-width:2.5}
${S} .ember-rl .s{fill:#101010;stroke:#C9C9C6;stroke-width:2}
${S} .ember-rl .s.p{fill:#8B8B88;stroke:#101010}
${S} .ember-rl .s.h{fill:#F5F5F3;stroke:#101010}
${S} .ember-rl .el,${S} .ember-rl .sl{font:500 11px var(--em-f);fill:#A1A19E}
${S} .ember-rl .sl.h{font-weight:700;fill:#F5F5F3}
${S} .ember-rl .w{fill:#101010;stroke:#5E5E5B;stroke-width:2}
${S} .ember-rl .w.p{stroke:#8B8B88}
${S} .ember-rl .w.h{fill:#F5F5F3;stroke:#101010;stroke-width:3}
${S} .ember-rl .wn{font:700 11px var(--em-f);fill:#D2D2CF;font-variant-numeric:tabular-nums}
${S} .ember-rl .wn.h{fill:#0A0A0A}
${S} .ember-now .m{fill:#F5F5F3;stroke:#101010;stroke-width:3}
${S} .ember-now .r{fill:none;stroke:#F5F5F3;stroke-opacity:.35;stroke-width:1.5}
${S} .ember-mf{display:flex;align-items:center;gap:12px;min-height:60px;margin:0 8px 8px;padding:8px 12px 8px 8px;border-radius:16px;background:#1C1C1C;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .04)}
${S} .ember-mf-i{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:#2A2A2A;color:#F5F5F3}
${S} .ember-mf-i svg{width:18px;height:18px}
${S} .ember-mf-t{display:grid;flex:1;min-width:0}
${S} .ember-mf-t small{font:500 12px/16px var(--em-f);color:#A1A19E}
${S} .ember-mf-t b{font:600 15px/20px var(--em-f);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} .ember-mf-c{flex:none;color:#A1A19E;display:grid;place-items:center}
${S} .ember-mf-c svg{width:18px;height:18px}
/* the quiet numbers: one ledger strip */
${S} .ember-strip{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);border-radius:16px;background:#141414;box-shadow:var(--em-hl);overflow:hidden}
${S} .ember-c{display:grid;align-content:center;gap:2px;min-height:68px;padding:10px 12px;text-align:left;color:#F5F5F3;box-shadow:inset 1px 0 0 rgb(255 255 255 / .06);transition:background-color .12s}
${S} .ember-c:first-child{box-shadow:none}
${S} .ember-c small{font:500 12px/16px var(--em-f);color:#A1A19E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} .ember-c b{font:700 17px/22px var(--em-f)}
/* actions: one labelled, two round */
${S} .ember-acts{display:flex!important;align-items:center;gap:8px;margin:0!important;padding:8px;border-radius:999px;background:#141414;box-shadow:var(--em-hl);max-width:none!important}
${S} .ember-acts .pill{flex:none!important;width:44px;min-width:44px;height:44px!important;min-height:44px;padding:0!important;border-radius:50%!important;display:grid!important;place-items:center;font-size:0!important;gap:0!important;background:#262626!important;color:#F5F5F3!important;box-shadow:var(--em-hl)!important;transition:transform .12s var(--em-out)}
${S} .ember-acts .pill svg{width:18px;height:18px;margin:0}
${S} .ember-acts .pill.light{flex:1!important;width:auto;display:flex!important;justify-content:flex-start;gap:12px!important;padding:0 16px 0 0!important;border-radius:999px!important;background:transparent!important;box-shadow:none!important;font:600 15px var(--em-f)!important;color:#F5F5F3!important}
${S} .ember-acts .pill.light svg{box-sizing:content-box;width:18px;height:18px;padding:13px;border-radius:50%;background:#262626;color:#F5F5F3;stroke:#F5F5F3}
${S} .ember-acts .pill:active{transform:scale(.95)}

/* ================= surfaces, sections, lists ================= */
${S} #view ${PANELS}{background:#141414!important;border:0!important;box-shadow:var(--em-hl)!important}
${S} #view .card-s :is(.card-s,.habit,.stat,.tile,.hstat,.tchip){background:#1C1C1C!important;border:0!important;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .04)!important}
${S} #view .card-s{border-radius:22px}
${S} .sec-h{min-height:44px;margin-bottom:4px}
${S} h2,${S} #view h2,${S} #top h2{font:600 16px/24px var(--em-f)!important;letter-spacing:-.005em!important;color:#F5F5F3}
${S} #view h2 em{color:inherit}
${S} .sec-h .cap{font:500 13px var(--em-f);color:#A1A19E;letter-spacing:0;text-transform:none}
${S} .link,${S} #view .link{background:none!important;box-shadow:none!important;color:#C9C9C6;font:600 13px var(--em-f);padding:0 4px;min-height:44px;border-radius:8px;transition:opacity .12s}
${S} .link:active{opacity:.6}
${S} .cap{letter-spacing:0;text-transform:none}
${S} #view .mot{border-radius:16px!important;min-height:64px;transition:transform .12s var(--em-out)}
${S} .mot:active{transform:scale(.985)}
${S} .mot .mi{background:#262626;color:#F5F5F3;border-radius:50%}
${S} .mot b{font:600 15px/20px var(--em-f)}
${S} .mot small{font:500 12px/16px var(--em-f);color:#A1A19E}
${S} #view .banner,${S} .banner{border-radius:16px!important}
${S} #view section.sec{margin-top:24px}
${S} .banner button:not(.bkx){background:#262626;color:#F5F5F3;font:600 13px var(--em-f);border-radius:999px}
/* rows */
${S} .rt,${S} ul.rml>li.rmd .rt{font:600 15px/20px var(--em-f);letter-spacing:0;color:#F5F5F3}
${S} .rs,${S} .rm-m{font:500 12px/16px var(--em-f);color:#A1A19E}
${S} .row .meta{font:600 12px var(--em-f);color:#A1A19E}
${S} .row .meta.late,${S} .row .meta.over{color:#0A0A0A;background:${EM_O};padding:2px 8px;border-radius:999px}
${S} .rowbtn{transition:opacity .12s}
${S} .rowbtn:active{opacity:.6}
${S} .chk i{border-color:#6B6B68;transition:background-color .16s,border-color .16s}
${S} .chk.on i{background:#F5F5F3;border-color:#F5F5F3;color:#0A0A0A}
${S} .row.done .rt{color:#8B8B88}
/* reminders: four levels. Low recedes, Normal is plain, High is ringed, Urgent and overdue cannot be missed */
${S} #view ul.list.rml{display:grid!important;gap:8px;overflow:visible!important;border-radius:0!important;background:none!important;box-shadow:none!important}
${S} #view ul.rml>li.row.rmd{background:#141414!important;box-shadow:var(--em-hl)!important;border-radius:16px!important;min-height:64px;border:0!important}
${S} li.row.rmd .chk i{border-color:#6B6B68!important}
${S} li.row.rmd.lv-High .chk i{border-color:${EM_O}!important}
${S} li.row.rmd .rm-b{background:#262626!important;color:#C9C9C6!important;box-shadow:none!important;animation:none!important;border-radius:50%}
${S} li.row.rmd .lvt{font:700 12px var(--em-f);color:#D2D2CF;background:none;padding:0}
${S} li.row.rmd.lv-Low .rt{color:#A1A19E}
${S} li.row.rmd.lv-Low .rm-b{background:transparent!important;color:#8B8B88!important;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .1)!important}
${S} li.row.rmd.lv-Low .lvt{color:#A1A19E}
${S} #view ul.rml>li.row.rmd.lv-High{background:#1A1A1A!important;box-shadow:inset 0 0 0 1.5px rgb(255 90 31 / .55)!important}
${S} li.row.rmd.lv-High .rm-b{background:transparent!important;color:${EM_O}!important;box-shadow:inset 0 0 0 1.5px ${EM_O}!important}
${S} li.row.rmd.lv-High .lvt{color:${EM_O}}
${S} li.row.rmd .rm-m .late{color:#0A0A0A!important;background:${EM_O};font:700 12px/16px var(--em-f);padding:2px 8px;border-radius:999px}
${S} li.row.rmd .rm-m .tdy{color:#F5F5F3;font-weight:600}
${S} #view ul.rml>li.row.rmd:has(.rm-m .late):not(.lv-Urgent){box-shadow:inset 0 0 0 1.5px ${EM_O}!important}
${S} #view ul.rml>li.row.rmd.lv-Urgent:not(.done){background:${EM_O}!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .28)!important}
${S} li.row.rmd.lv-Urgent:not(.done) .rt{color:#0A0A0A!important;font-weight:700}
${S} li.row.rmd.lv-Urgent:not(.done) .rm-b{background:#0A0A0A!important;color:${EM_O}!important}
${S} li.row.rmd.lv-Urgent:not(.done) .lvt{color:#F5F5F3;background:#0A0A0A;padding:2px 8px;border-radius:999px}
${S} li.row.rmd.lv-Urgent:not(.done) .rm-m,${S} li.row.rmd.lv-Urgent:not(.done) .rm-m>span{color:#0A0A0A!important;font-weight:600}
${S} li.row.rmd.lv-Urgent:not(.done) .rm-m .late{background:#0A0A0A;color:#F5F5F3!important}
${S} li.row.rmd.lv-Urgent:not(.done) .chk i{border-color:#0A0A0A!important}
${S} li.row.lvr:not(.rmd) .lvt{font:700 12px var(--em-f);color:#D2D2CF}
${S} li.row.lvr.lv-Urgent:not(.rmd) .lvt{color:#0A0A0A;background:${EM_O};padding:2px 8px;border-radius:999px}
${S} li.row.lvr.lv-High:not(.rmd) .lvt{color:${EM_O}}
/* deadlines: each one is a short route */
${S} .dls{gap:8px}
${S} #view .dl{border-radius:16px;transition:transform .12s var(--em-out)}
${S} #view .dl:active{transform:scale(.985)}
${S} .dl .dl-t{font:600 15px/20px var(--em-f)}
${S} .dl .dl-s{font:500 12px/16px var(--em-f);color:#A1A19E}
${S} .dl .cd-l span{color:#F5F5F3}
${S} .dl .cd-l small{color:#A1A19E;font-weight:500!important}
${S} .dl .dl-bar{height:2px;background:none;background-image:radial-gradient(circle,#5E5E5B 1px,transparent 1.2px);background-size:8px 2px;overflow:visible;border-radius:0}
${S} .dl .dl-bar>i{position:relative;height:2px;background:${EM_O};border-radius:999px;min-width:2px}
${S} .dl .dl-bar>i::after{content:"";position:absolute;right:-5px;top:-4px;width:10px;height:10px;border-radius:50%;background:${EM_O};box-shadow:0 0 0 3px #141414}
${S} .dl:first-child .cd-l span{color:${EM_O}}
/* tiles + habits */
${S} .habits{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:1fr;gap:10px;align-items:stretch}
${S} #view .habit{min-width:0;min-height:124px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:6px;text-align:center;padding:14px 8px}
${S} .wk-head:has(>.wd:nth-child(7)){grid-template-columns:28px repeat(7,minmax(0,1fr))!important}
${S} .wk-cols:has(>:nth-child(7)){grid-template-columns:repeat(7,minmax(0,1fr))!important}
${S} .wk-head .wd{min-width:0}
${S} li.row{align-items:center}
${S} li.row .rowbtn{align-self:center;display:flex;align-items:center;flex:1;min-width:0;padding-top:0;padding-bottom:0}
${S} li.row .rowbtn .rt{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${S} .wk-cols{border-radius:0 0 var(--r-md) var(--r-md)}
${S} #view .habit :is(b,small){display:block;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} #view .tile{border-radius:16px;transition:transform .12s var(--em-out)}
${S} #view button.tile:active{transform:scale(.97)}
${S} .tile .cap{font:500 12px/16px var(--em-f);color:#A1A19E}
${S} .ring circle:first-child{stroke:#2A2A2A}
${S} .ring .arc,${S} .ring circle+circle{stroke:${EM_O}}
${S} .ring span{color:#F5F5F3}
${S} .empty{color:#A1A19E}
${S} .empty .art{display:none}
${S} p.small,${S} .hint{color:#A1A19E;font:500 13px/20px var(--em-f)}
${S} p.small b{color:#F5F5F3}

/* ================= sub-tabs, chips, segmented ================= */
${S} #view .chips[role="tablist"],${S} #view .pane>.chips{gap:8px}
${S} .chip,${S} #view .chip:not(.on){height:44px;padding:0 16px;border-radius:999px;background:#141414!important;color:#C9C9C6;font:600 14px var(--em-f);box-shadow:var(--em-hl)!important;transition:transform .12s var(--em-out),background-color .16s,color .16s}
${S} .chip .ico{display:none}
${S} .chip:active{transform:scale(.96)}
${S} .chip.on,${S} .chip[aria-pressed="true"],${S} .chip[aria-selected="true"],${S} .jg-chips .chip[aria-pressed="true"]{background:#262626!important;color:#F5F5F3!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .08),inset 0 0 0 1.5px ${EM_O}!important}
${S} .seg2{background:#141414;border-radius:12px;padding:4px;box-shadow:var(--em-hl)}
${S} #view .card-s .seg2,${S} .sheet .seg2{background:#0A0A0A}
${S} .seg2 button{height:44px;border-radius:8px;color:#A1A19E;font:600 14px var(--em-f);transition:background-color .16s,color .16s,transform .12s var(--em-out)}
${S} .seg2 button:active{transform:scale(.97)}
${S} .seg2 button[aria-pressed="true"]{background:#2A2A2A;color:#F5F5F3;box-shadow:inset 0 1px 0 rgb(255 255 255 / .08)}
${S} .cal-f button{min-height:44px;font:600 13px var(--em-f);color:#C9C9C6}

/* ================= buttons, inputs ================= */
${S} .primary{background:${EM_O};color:#0A0A0A;font:700 15px var(--em-f);border-radius:999px;min-height:52px;box-shadow:inset 0 1px 0 rgb(255 255 255 / .25);transition:transform .12s var(--em-out)}
${S} .secondary{background:#262626;color:#F5F5F3;font:600 15px var(--em-f);border-radius:999px;min-height:52px;box-shadow:var(--em-hl);transition:transform .12s var(--em-out)}
${S} .primary:active,${S} .secondary:active{transform:scale(.97)}
${S} input,${S} textarea,${S} select{background:#161616;color:#F5F5F3;border:0;border-radius:12px;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .08);font:500 15px var(--em-f)}
${S} select{background-color:#161616!important;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .08)!important}
${S} input:focus,${S} textarea:focus,${S} select:focus{box-shadow:inset 0 0 0 1.5px ${EM_O}!important;outline:0}
${S} input::placeholder,${S} textarea::placeholder{color:#8B8B88;opacity:1}
${S} .fld>span,${S} label.fld>span{font:500 12px/16px var(--em-f);color:#A1A19E;letter-spacing:0;text-transform:none}
${S} .wk-nav{width:44px;height:44px;background:#1E1E1E;box-shadow:var(--em-hl);border-radius:50%}
${S} .pill.light{background:${EM_O}!important;color:#0A0A0A!important;font:700 14px var(--em-f)}
${S} .pill.glassy{background:#262626!important;color:#F5F5F3!important;box-shadow:var(--em-hl)!important;font:600 14px var(--em-f);-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
${S} .pill{transition:transform .12s var(--em-out)}
${S} .pill:active{transform:scale(.96)}

/* ================= heroes on Work / Health / Ideas: a status card, numbers in a ledger row ================= */
${S} #view .hero,${S} #view .hero[class*=" h-"],${S} #view .journ-hero{background:#141414!important;background-image:none!important;color:#F5F5F3;border-radius:22px;padding:16px;min-height:0;box-shadow:var(--em-up)!important}
${S} #view .hero .a3d,${S} #view .hero .hart,${S} #view .hero>svg.wave{display:none!important}
${S} #view .hero>*{max-width:none!important;width:auto}
${S} #view .hero>.cap{font:500 12px/16px var(--em-f);color:#A1A19E;opacity:1}
${S} #view .hero>.cap em{color:#F5F5F3}
${S} #view .hero .big{font:700 44px/48px var(--em-f)!important;letter-spacing:-.03em!important;margin:4px 0 0;color:#F5F5F3}
${S} #view .hero .lead{font:500 14px/20px var(--em-f);color:#C9C9C6;opacity:1;margin:4px 0 0}
${S} #view .hero .lead b{color:#F5F5F3}
${S} #view .hero .hero-stats{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:0;margin:16px 0 0;padding:0;border-radius:16px;background:#1C1C1C;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .04);border:0}
${S} #view .hero .hero-stats>div{padding:10px 12px;box-shadow:inset 1px 0 0 rgb(255 255 255 / .06);border:0;min-width:0}
${S} #view .hero .hero-stats>div:first-child{box-shadow:none}
${S} #view .hero .hero-stats b{font:700 17px/22px var(--em-f)!important;color:#F5F5F3}
${S} #view .hero .hero-stats :is(span,small,.cap){font:500 12px/16px var(--em-f);color:#A1A19E;opacity:1}
${S} #view .hero .hero-actions{margin:12px 0 0;gap:8px}
${S} #view .hero .hero-actions .pill{height:48px;border-radius:999px}
${S} #view .hero .hero-actions .pill.light{background:${EM_O}!important;color:#0A0A0A!important}
${S} .glet{color:${EM_O}!important}

/* ================= the tray ================= */
${SP} .dock{background:none!important;padding-left:16px;padding-right:16px}
${SP} .dock-in{gap:0;height:64px;padding:8px;border-radius:999px;background:#161616;max-width:420px;box-shadow:inset 0 1px 0 rgb(255 255 255 / .08),inset 0 0 0 1px rgb(255 255 255 / .06),0 1px 2px rgb(0 0 0 / .6),0 16px 32px -12px rgb(0 0 0 / .95)}
${SP} .tabs{position:relative;flex:1;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));height:48px;padding:0;border-radius:999px;background:none!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;overflow:visible}
${SP} .tabs .ind{display:none!important}
${SP} .tabs::after{content:"";position:absolute;right:-6px;top:12px;bottom:12px;width:1px;background:rgb(255 255 255 / .1)}
${SP} .tabs button{height:48px;color:#A1A19E;transform:none!important;transition:color .2s}
${SP} .tabs button svg.i{width:22px;height:22px;transition:transform .12s var(--em-out)}
${SP} .tabs button:active svg.i{transform:scale(.86)}
${SP} .tabs button span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
${SP} .tabs button.on,${SP} .tabs.lensing button.on{color:#0A0A0A!important}
${SP} .tabs button.under{color:#F5F5F3!important}
${SP} .ember-disc{position:absolute;left:0;top:0;width:20%;height:48px;display:grid;place-items:center;pointer-events:none;z-index:0;transition:transform .36s cubic-bezier(.65,0,.35,1);will-change:transform}
${SP} .ember-disc i{width:48px;height:48px;border-radius:50%;background:${EM_O};box-shadow:inset 0 1px 0 rgb(255 255 255 / .3),0 1px 2px rgb(0 0 0 / .5)}
${SP} .tabs:has(#tabs button:nth-child(2).on) .ember-disc{transform:translateX(100%)}
${SP} .tabs:has(#tabs button:nth-child(3).on) .ember-disc{transform:translateX(200%)}
${SP} .tabs:has(#tabs button:nth-child(4).on) .ember-disc{transform:translateX(300%)}
${SP} .tabs:has(#tabs button:nth-child(5).on) .ember-disc{transform:translateX(400%)}
${S}:not([data-lay="port"]) .ember-disc{display:none}
${SP} .fab{flex:none;width:48px;height:48px;margin-left:12px;border-radius:50%;background:#2A2A2A!important;color:#F5F5F3;box-shadow:inset 0 1px 0 rgb(255 255 255 / .1),inset 0 0 0 1px rgb(255 255 255 / .06);transition:transform .12s var(--em-out),background-color .12s}
${SP} .fab:active{transform:scale(.92)!important;background:#3A3A38!important}
${SP} .fab svg,${SP} .fab svg.i{width:22px;height:22px;color:#F5F5F3;stroke:#F5F5F3;stroke-width:2.2}
${S}:not([data-lay="port"]) .tabs{background:#161616;box-shadow:var(--em-hl)!important}
${S}:not([data-lay="port"]) .tabs .ind{background:${EM_O}}
${S}:not([data-lay="port"]) .tabs button.on{color:#0A0A0A!important}
${S}:not([data-lay="port"]) .fab{background:#2A2A2A!important;color:#F5F5F3}

/* ================= sheets: a docked charcoal panel, close on the left, rows travel in ================= */
${S} .wrap .scrim{background:rgb(0 0 0 / .72)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
${S} .sheet{background:#101010!important;color:#F5F5F3;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .1),inset 0 0 0 1px rgb(255 255 255 / .05)!important}
${S} .sheet.m-bottom{left:0!important;right:0!important;bottom:0!important;max-width:none!important;margin:0!important;border-radius:28px 28px 0 0!important;padding-bottom:calc(20px + var(--gap,0px) + env(safe-area-inset-bottom,0px))}
${S} .sheet.m-bottom.tall{top:calc(12px + env(safe-area-inset-top,0px))}
${S} .wrap:not(.open) .sheet.m-bottom{transform:translateY(100%);opacity:1}
${S} .sheet.m-bottom{transition:transform .34s var(--em-out)!important}
${S} .wrap.closing .sheet.m-bottom{transition:transform .24s cubic-bezier(.4,0,1,1)!important}
${S} .wrap:not(.open) #sheetBody>*{opacity:0;transform:translateX(20px)}
${S} #sheetBody>*{transition:opacity .26s ease-out,transform .3s var(--em-out)}
${S} .grab{width:36px;height:4px;background:rgb(255 255 255 / .22)}
${S} .sh-h{min-height:44px;margin-bottom:16px;justify-content:flex-start;gap:12px}
${S} .sh-h .x{order:-1}
${S} .sh-h .lhs{flex:1}
${S} .x{width:44px;height:44px;background:#1E1E1E;color:#F5F5F3;box-shadow:var(--em-hl);transition:transform .12s var(--em-out)}
${S} .x:active{transform:scale(.92)}
${S} h3,${S} #sheetBody h3,${S} .sheet h3 em{font:700 20px/26px var(--em-f)!important;letter-spacing:-.015em!important;color:#F5F5F3}
${S} .sheet .navrow,${S} .dzr,${S} .dzo{background:#181818;box-shadow:var(--em-hl);border-radius:16px;transition:transform .12s var(--em-out),background-color .12s}
${S} .sheet .navrow:active,${S} .dzr:active,${S} .dzo:active{transform:scale(.985);background:#222}
${S} .dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 1.5px ${EM_O}}
${S} .sheet .navrow .ico{background:#2A2A2A;color:#F5F5F3;border-radius:50%}
${S} .dzn b,${S} .dzo b{font:600 15px var(--em-f)}
${S} .sheet .card-s{background:#181818;box-shadow:var(--em-hl);border-radius:16px}
/* the + sheet */
${S} .sheet.ad-sheet{max-height:min(78dvh,680px)!important}
${S} .ad-q{margin:0 0 16px}
${S} .ad-cap,${S} .ad-h{font:600 13px/16px var(--em-f);color:#A1A19E;margin:0 0 8px}
${S} .ad-h i{display:none}
${S} .ad-top{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
${S} .ad-big{flex-direction:row;align-items:center;justify-content:flex-start;gap:12px;min-height:60px;padding:8px 12px 8px 8px;border-radius:999px;background:#181818;box-shadow:var(--em-hl);font:600 15px var(--em-f);color:#F5F5F3;transition:transform .12s var(--em-out),background-color .12s}
${S} .ad-big .ad-i{flex:none;width:44px;height:44px;border-radius:50%;background:${EM_O};color:#0A0A0A}
${S} .ad-big .ad-i svg{stroke-width:2.2}
${S} .ad-big:active,${S} .ad-pill:active{transform:scale(.96);background:#222}
${S} .ad-g{margin:16px 0 0}
${S} .ad-row{gap:8px}
${S} .ad-pill{height:44px;padding:0 16px 0 6px;gap:8px;background:#181818;box-shadow:var(--em-hl);font:600 14px var(--em-f);color:#F5F5F3;transition:transform .12s var(--em-out),background-color .12s}
${S} .ad-pill .ad-i{width:32px;height:32px;background:#2A2A2A;color:#F5F5F3}
/* importance picker and swipe levels */
${S} .lvpick{gap:8px}
${S} .lvpick button,${S} .swl button{background:#181818!important;color:#C9C9C6!important;box-shadow:var(--em-hl)!important;border-radius:12px;font:600 13px var(--em-f);min-height:52px;transition:transform .12s var(--em-out)}
${S} .lvpick button:active{transform:scale(.96)}
${S} .lvpick button[aria-pressed="true"]{background:#262626!important;color:#F5F5F3!important;box-shadow:inset 0 0 0 1.5px ${EM_O}!important}
${S} .lvpick button.sw-High[aria-pressed="true"]{background:#181818!important;color:${EM_O}!important;box-shadow:inset 0 0 0 1.5px ${EM_O}!important}
${S} .lvpick button.sw-Urgent[aria-pressed="true"],${S} .swl button.sw-Urgent{background:${EM_O}!important;color:#0A0A0A!important;box-shadow:none!important}
${S} .swl button.sw-High{color:${EM_O}!important}
${S} .swl button.on{box-shadow:inset 0 0 0 1.5px #F5F5F3!important}
/* caffeine */
${S} .caf-di{background:#2A2A2A;color:#F5F5F3;border-radius:50%;box-shadow:none}
${S} .caf-l,${S} .caf-er,${S} .caf-dd{background:#181818;box-shadow:var(--em-hl)}
${S} .caf-l button[aria-pressed="true"]{background:#262626;box-shadow:inset 0 0 0 1.5px ${EM_O}}
${S} .caf-gh{font:600 13px/16px var(--em-f);color:#A1A19E;letter-spacing:0;text-transform:none}
${S} .caf-rc button{background:#1C1C1C;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .05);color:#F5F5F3}
${S} .caf-rc svg{color:#C9C9C6}
${S} .caf-st span{font:500 12px/16px var(--em-f);color:#A1A19E}
${S} .cg-l,${S} .cg-l.hot{stroke:${EM_O}}
${S} .cg-l.fut{stroke:#5E5E5B}
${S} .cg-dot{fill:${EM_O};stroke:#141414}
${S} .cg-wired{fill:rgb(255 255 255 / .05)}
${S} .cg #cgf stop{stop-color:#8B8B88}
${S} .cg-th{stroke:#6B6B68}
${S} .cg-tl,${S} .cg-m text{fill:#A1A19E}
${S} .cg-m path{stroke:#6B6B68}
${S} .cg-m.bed path{stroke:#D2D2CF}${S} .cg-m.bed text{fill:#D2D2CF}${S} .cg-z circle{fill:#D2D2CF}${S} .cg-z svg path{fill:#0A0A0A}
${S} .cg-as{color:#D2D2CF}
${S} .cg-ax{color:#A1A19E;font:500 11px var(--em-f)}

/* ================= calendar ================= */
${S} .wk.card-s{background:#141414!important;box-shadow:var(--em-hl)!important}
${S} .wk .blk{background:#262626!important;border-left-color:#8B8B88;color:#F5F5F3!important;border-radius:8px}
${S} .wk .blk.k-task,${S} .wk .blk.due,${S} .wk .blk.k-due{border-left-color:${EM_O}}
${S} .wk .wcol.on{background:rgb(255 255 255 / .04)!important}
${S} .mgrid{gap:2px}
${S} .mgrid .mc{aspect-ratio:auto;min-height:46px;border-radius:12px;transition:background-color .16s}
${S} .mgrid .mc.out{opacity:1}
${S} .mgrid .mc.out b{opacity:1;color:#7C7C79}
${S} .mgrid .mc.out .dots{opacity:.5}
${S} .mgrid .mc .dots i{background:#8B8B88}
${S} .mgrid .mc .dots i.due{background:${EM_O}}
${S} .mc.on,${S} .wd.on{background:${EM_O};color:#0A0A0A}
${S} .mc.on .dots i:not(.due){background:#0A0A0A}
${S} .mc.on.today b,${S} .wd.on.today b{color:#0A0A0A}
${S} .wd.on span{color:rgb(10 10 10 / .7)}
${S} .mc.today:not(.on) b,${S} .wd.today:not(.on) b{color:${EM_O}}
${S} .wd i.has{background:${EM_O};color:#0A0A0A}
${S} .cw-more{min-height:44px}
${S} .cw-b{background:rgb(255 255 255 / .08)!important}
${S} .ember-week .ember-mapsvg{height:156px}

/* ================= toast ================= */
${S} .toast,${S} .tip{background:#262626;color:#F5F5F3;font:600 14px var(--em-f);border-radius:999px;box-shadow:inset 0 1px 0 rgb(255 255 255 / .1),inset 0 0 0 1px rgb(255 255 255 / .06),0 16px 28px -12px rgb(0 0 0 / .9)}
${S} .toast button{color:#F5F5F3;font-weight:700;text-decoration:underline;text-underline-offset:3px}

/* ================= the opening ================= */
${S} .ember-ix{position:absolute;display:grid;gap:16px;color:#F5F5F3}
${S} .ember-ix-w{font:700 34px/40px var(--em-f);letter-spacing:-.025em;margin-bottom:8px}
${S} .ember-ix-e b{font:600 15px/20px var(--em-f)}
${S} .ember-ix .ember-rt-l{margin:0 5px}
${S} .ember-ix .ember-rt-a,${S} .ember-ix .ember-rt-z{background:#000}
${S} .ember-ix .ember-mk i{box-shadow:0 0 0 3px #000}
${S} .ember-ix-f{display:grid}
${S} .ember-ix-f b{font:700 15px/20px var(--em-f);color:${EM_O}}

/* ================= small fixes ================= */
${S} .ilq{position:relative;height:36px;background:#262626;color:#F5F5F3;font-weight:600;box-shadow:var(--em-hl)}
${S} .ilq::after{content:"";position:absolute;inset:-5px -2px}
${S} #tryNext{background:#262626!important;color:#F5F5F3!important;font-weight:600!important;box-shadow:var(--em-hl)!important}
${S} .fdp{min-width:44px}
${S} .fd-add,${S} .caf-cu .secondary{position:relative}
${S} .fd-add::after{content:"";position:absolute;inset:-7px}
${S} .caf-cu .secondary{min-width:56px}
${S} #view .tchip{box-shadow:inset 0 0 0 1px rgb(255 255 255 / .05)!important}

${S}[data-motion="off"] :is(.ember-disc,.sheet,#sheetBody>*){transition:none!important}
@media (prefers-reduced-motion:reduce){${S} :is(.ember-disc,.sheet,#sheetBody>*){transition:none!important}}
</style>`);
}

/* design: orchid
   A dark room lit from one side. Near-black plum screens, a magenta-to-amber wash that lives in two places only (behind the top of
   each page and on the one featured card), thin geometric type, and the week drawn as seven rings.
   Layout: home opens on a two-way switch (Today / Progress); Today is a row of tall featured cards you swipe through, a filter row
   with small counts, then every item as its own soft card. Navigation is a small icon-only dock with the + as a separate round
   button beside it. Motion is one idea: things settle into the light (a short fade and rise, never a spring). */
{
const ID='orchid',P=dzSel(ID)+'[data-design]';
const OUT='cubic-bezier(.2,.8,.2,1)';
let orchidView='now';
const still=()=>{try{return noMotion()||document.documentElement.dataset.motion==='off'}catch(e){return matchMedia('(prefers-reduced-motion:reduce)').matches}};
const mk=(tag,cls,html)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(html!=null)n.innerHTML=html;return n};
const chev=d=>`<svg class="orchid-ch" viewBox="0 0 24 24" aria-hidden="true"><path d="${d<0?'M14.5 6l-6 6 6 6':'M9.5 6l6 6-6 6'}"/></svg>`;
const isoOf=x=>`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;
/* what a day asked for and how much of it is done */
function dayStat(d){let t=0,n=0;try{for(const e of db.entries){if((e.type==='task'||e.type==='reminder')&&e.due===d){t++;if(e.done)n++}}}catch(e){}return[n,t]}
/* the week as rings: the arc is the share of that day's tasks and reminders that are done.
   live = each ring picks the day in the calendar and the chevrons step a week at a time */
function orchidWeek(anchorIso,live){
  const a=new Date((anchorIso||isoOf(new Date()))+'T12:00'),mon=new Date(a);mon.setDate(a.getDate()-((a.getDay()+6)%7));
  const tdy=isoOf(new Date()),C=2*Math.PI*15;let cells='',dn=0,tt=0;const days=[];
  for(let i=0;i<7;i++){const x=new Date(mon);x.setDate(mon.getDate()+i);days.push(x)}
  days.forEach(x=>{const d=isoOf(x),[n,t]=dayStat(d),on=live?d===anchorIso:d===tdy,f=t?n/t:0;dn+=n;tt+=t;
    const cls=`orchid-d${d===tdy?' now':''}${on?' on':''}${d<tdy?' past':''}${t?'':' free'}`;
    const inner=`<small>${x.toLocaleDateString('en-US',{weekday:'short'})}</small><span class="orchid-r"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" class="t"/>${f?`<circle cx="18" cy="18" r="15" class="a" stroke-dasharray="${(C*f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 18 18)"/>`:''}</svg><b>${on&&t?`${n}/${t}`:x.getDate()}</b></span>`;
    const lab=`${x.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}, ${n} of ${t} done`;
    cells+=live?`<button class="${cls}" data-wday="${d}" aria-pressed="${on}" aria-label="${lab}">${inner}</button>`:`<span class="${cls}" role="img" aria-label="${lab}">${inner}</span>`});
  const m0=days[0].toLocaleDateString('en-US',{month:'long'}),m1=days[6].toLocaleDateString('en-US',{month:'short'}),same=days[0].getMonth()===days[6].getMonth();
  const range=`<b>${m0} <span>${days[0].getDate()}–${same?'':m1+' '}${days[6].getDate()}</span></b>`;
  const head=live?`<div class="orchid-wkh"><button class="orchid-cvb" data-orchid-wk="-1" aria-label="Previous week">${chev(-1)}</button>${range}<button class="orchid-cvb" data-orchid-wk="1" aria-label="Next week">${chev(1)}</button></div>`
    :`<div class="orchid-wkh still">${range}<small>${tt?`${dn} of ${tt} done`:'Nothing due'}</small></div>`;
  return`${head}<div class="orchid-wk">${cells}</div>`}
const orchidSky=`<div class="orchid-sky" aria-hidden="true"><i class="orchid-w1"></i><i class="orchid-w2"></i></div>`;
function orchidStripRefresh(){try{const s=document.querySelector('#view .orchid-strip.live');if(s)s.innerHTML=orchidWeek(anchor(),true)}catch(e){}}

/* ---------- Today: featured cards, the switch, the filter row ---------- */
function orchidToday(el){
  const scene=el.querySelector(':scope>.sgscene'),bento=el.querySelector(':scope>.sgbento');if(!scene)return;
  /* the two-way switch at the top of home */
  const sw=mk('div','orchid-sw',`<i aria-hidden="true"></i><button data-orchid-view="now" aria-pressed="${orchidView==='now'}">Today</button><button data-orchid-view="prog" aria-pressed="${orchidView==='prog'}">Progress</button>`);
  sw.setAttribute('role','group');sw.setAttribute('aria-label','Home view');
  const hd=scene.querySelector('.sghd');scene.insertBefore(sw,hd);
  el.dataset.ov=orchidView;
  [...el.children].forEach(n=>{if(n===scene||n.matches('.sgcap,.sgoff,.sprig,.chips'))return;
    n.dataset.og=n.matches('.mot,.banner')||n.querySelector('ul.rml,.dls,#mcalls')?'now':'prog'});
  if(bento){
    const q=s=>bento.querySelector(s),car=mk('div','orchid-car');car.dataset.og='now';car.setAttribute('aria-label','Today at a glance');
    const foot=(i,go)=>`<span class="orchid-ff"><span class="orchid-of">${i} of 3</span>${go?`<span class="orchid-go">${go}${chev(1)}</span>`:''}</span>`;
    /* 1: what is due. The whole card opens the list */
    const big=q('.sgt.big'),pill=scene.querySelector('.sgpill');
    if(big){const c=mk('div','orchid-fc a');const top=mk('div','orchid-ft',`<span class="orchid-tag">${esc((big.querySelector('.l')||{}).textContent||'Today')}</span>`);
      let late=0;try{late=db.entries.filter(e=>(e.type==='task'||e.type==='reminder')&&!e.done&&e.due&&dayDiff(e.due)<0).length}catch(e){}
      if(pill){pill.classList.add('orchid-st');if(late){pill.classList.add('late');pill.innerHTML=`<b>${late}</b>overdue`}top.appendChild(pill)}
      const inn=big.querySelector('.sgin');if(inn)inn.insertAdjacentHTML('beforeend',foot(1,'Open'));
      c.append(top,big);car.appendChild(c)}
    /* 2: food */
    const kc=q('.sgt.kc'),pr=q('.sgt.pr'),log=q('.sgacts [data-add="food"]');
    if(kc||pr){const c=mk('div','orchid-fc b',`<div class="orchid-ft"><span class="orchid-tag">Food</span></div>`);
      if(kc)c.appendChild(kc);if(pr)c.appendChild(pr);
      const f=mk('div','orchid-fa',`<span class="orchid-of">2 of 3</span>`);if(log)f.appendChild(log);c.appendChild(f);car.appendChild(c)}
    /* 3: the small numbers and what is next */
    const sm=[...bento.querySelectorAll('.sgt.s')],nx=q('.sgt.nx');
    if(sm.length){const c=mk('div','orchid-fc c',`<div class="orchid-ft"><span class="orchid-tag">Day</span></div>`),g=mk('div','orchid-g4');
      sm.forEach(b=>g.appendChild(b));c.appendChild(g);if(nx){nx.insertAdjacentHTML('afterbegin','<small>Next</small>');c.appendChild(nx)}
      c.insertAdjacentHTML('beforeend',`<div class="orchid-fa"><span class="orchid-of">3 of 3</span></div>`);car.appendChild(c)}
    bento.before(car);
    /* the remaining quick actions become a centred pair under the list */
    const acts=q('.sgacts');if(acts&&acts.children.length){const qa=mk('div','orchid-qa');qa.dataset.og='now';[...acts.children].forEach(b=>qa.appendChild(b));
      const after=[...el.children].filter(n=>n.dataset.og==='now'&&n.querySelector('ul.rml')).pop()||car;after.after(qa);const bk=el.querySelector(':scope>.banner');if(bk)qa.after(bk);const mot=el.querySelector(':scope>.mot');if(mot)car.after(mot)}
    bento.classList.add('orchid-off')}
  /* Progress opens on the week */
  const st=mk('div','orchid-strip',orchidWeek(null,false));st.dataset.og='prog';(el.querySelector(':scope>.orchid-car')||scene).after(st)}

/* a filter row with small counts above any list of reminders */
function orchidFilters(el){
  el.querySelectorAll('ul.rml').forEach(ul=>{if(ul.previousElementSibling&&ul.previousElementSibling.matches('.orchid-fr'))return;
    const li=[...ul.children].filter(n=>n.matches('li')&&!n.classList.contains('done'));if(li.length<3)return;
    const c={all:li.length,late:li.filter(n=>n.querySelector('.late')).length,tdy:li.filter(n=>n.querySelector('.tdy')).length,imp:li.filter(n=>n.matches('.lv-Urgent,.lv-High')).length};
    const fr=mk('div','orchid-fr',[['all','All'],['late','Overdue'],['tdy','Today'],['imp','Important']].filter(([k])=>k==='all'||c[k]).map(([k,l])=>`<button data-orchid-f="${k}" aria-pressed="${k==='all'}">${l}<sup>${c[k]}</sup></button>`).join(''));
    fr.setAttribute('role','group');fr.setAttribute('aria-label','Filter');ul.dataset.of='all';ul.before(fr)})}
/* the same small counts on the sub-tabs of Work, Health and Ideas */
const ORCHID_CNT={task:1,meeting:1,project:1,job:1,reminder:1,idea:1,note:1,trip:1,scrap:1,injury:1};
function orchidCounts(el){
  el.querySelectorAll(':scope>.chips .chip[data-sub]').forEach(b=>{const t=b.dataset.sub;if(!ORCHID_CNT[t]||b.querySelector('sup'))return;let n=0;
    try{n=db.entries.filter(e=>e.type===t&&!e.done&&!e.archived).length}catch(e){}
    if(n)b.insertAdjacentHTML('beforeend',`<sup>${n>99?'99+':n}</sup>`)})}
/* deadlines say how far along they are */
function orchidDeadlines(el){
  el.querySelectorAll('.dl[data-cdue]').forEach(b=>{if(b.querySelector('.orchid-pc'))return;const due=+b.dataset.cdue,st=+b.dataset.cstart;if(!due||!st||due<=st)return;
    const p=Math.max(0,Math.min(100,Math.round((Date.now()-st)/(due-st)*100)));b.insertAdjacentHTML('afterbegin',`<span class="orchid-pc${p>=85?' hot':''}">${p}%</span>`)})}

/* settle: the one motion. A short fade and rise, staggered, ease-out */
function orchidSettle(nodes,d0,step,dy){if(still())return;nodes.forEach((n,i)=>{try{n.getAnimations().forEach(a=>a.cancel());n.animate([{opacity:0,transform:`translateY(${dy||14}px)`},{opacity:1,transform:'none'}],{duration:340,delay:(d0||0)+i*(step||45),easing:OUT,fill:'backwards'})}catch(e){}})}

DESIGNS[ID]={
  name:'Orchid',note:'Featured cards, week rings, a small icon dock',chrome:'#0E0B10',
  sw:['#0E0B10','#2A2130','#E79BDD','#F6EFF4'],
  scene(k){return dzScene(k,orchidSky)},
  enter(){},
  leave(){try{const i=document.getElementById('ind');if(i){i.getAnimations&&i.getAnimations().forEach(a=>a.cancel())}}catch(e){}},
  pane(k,el){
    if(k==='today')orchidToday(el);
    if(k==='plan'){const sc=el.querySelector(':scope>.sgscene');if(sc){let a=null;try{a=anchor()}catch(e){}sc.appendChild(mk('div','orchid-strip live',orchidWeek(a||isoOf(new Date()),true)))}}
    orchidFilters(el);orchidCounts(el);orchidDeadlines(el)},
  sheet(el){
    el.querySelectorAll('.ad-g').forEach(g=>{const h=g.querySelector('.ad-h');if(h&&!h.querySelector('sup'))h.insertAdjacentHTML('beforeend',`<sup>${g.querySelectorAll('.ad-pill').length}</sup>`)});
    const body=el.querySelector('#sheetBody');if(body&&!body.dataset.orchidIn){body.dataset.orchidIn='1';orchidSettle([...body.children].slice(0,9),90,35,12);setTimeout(()=>{delete body.dataset.orchidIn},400)}},
  /* a tab arrives the way everything here does: the light shifts across, the page settles under it */
  arrive(el,from,delay,light){
    const d0=delay||0,sky=el.querySelector('.orchid-sky');try{el.getAnimations({subtree:true}).forEach(a=>a.cancel())}catch(e){}
    if(sky)try{sky.animate([{opacity:.25,transform:'translateX(36px)'},{opacity:1,transform:'none'}],{duration:440,delay:d0,easing:OUT,fill:'backwards'})}catch(e){}
    const sc=el.querySelector(':scope>.sgscene'),kids=[...(sc?[...sc.children].filter(n=>!n.matches('.orchid-sky')):[]),...[...el.children].filter(n=>!n.matches('.sgscene,.sgcap')&&n.offsetParent&&n.getBoundingClientRect().top<innerHeight)].slice(0,8);
    orchidSettle(kids,d0+40,45,14);
    el.querySelectorAll('.orchid-car .orchid-fc').forEach((n,i)=>{try{n.animate([{transform:'translateX(28px)'},{transform:'none'}],{duration:420,delay:d0+90+i*50,easing:OUT,fill:'backwards'})}catch(e){}});
    el.querySelectorAll('.orchid-r .a').forEach((c,i)=>{try{c.animate([{opacity:0},{opacity:1}],{duration:300,delay:d0+220+i*40,fill:'backwards'})}catch(e){}});
    return true},
  /* the opening: a dark room, light comes in from the right, the week appears ring by ring with today filled, the date is set in
     thin type, then the room becomes the page */
  intro(el,api){
    const d=new Date(),wd=(d.getDay()+6)%7,W=api.W,H=api.H;
    el.innerHTML=`<div class="orchid-cv"></div><i class="orchid-x1"></i><i class="orchid-x2"></i><div class="orchid-ix"><div class="orchid-ir">${[...Array(7)].map((_,i)=>`<i class="${i<wd?'p':i===wd?'n':''}"></i>`).join('')}</div><div class="orchid-tx"><span><i>${esc(d.toLocaleDateString('en-US',{weekday:'long'}))}</i></span><span><i>${d.getDate()} ${esc(d.toLocaleDateString('en-US',{month:'long'}))}</i></span></div></div>`;
    const [cv,x1,x2,ix]=el.children;
    if(still()||matchMedia('(prefers-reduced-motion:reduce)').matches){api.reveal(0);api.A(el,[{opacity:1},{opacity:0}],{duration:240,delay:160,fill:'forwards'});return 420}
    const S=Math.max(W,H)*1.1;[x1,x2].forEach(n=>{n.style.width=n.style.height=S+'px';n.style.left=(W-S)/2+'px';n.style.top=(H-S)/2+'px'});
    const T=1180;
    api.A(x1,[{transform:`translate(${W*.95}px,${-H*.1}px) scale(.7)`,opacity:0},{transform:`translate(${W*.5}px,${-H*.12}px) scale(1)`,opacity:1}],{duration:620,easing:OUT,fill:'both'});
    api.A(x2,[{transform:`translate(${W*.95}px,${H*.3}px) scale(.6)`,opacity:0},{transform:`translate(${W*.62}px,${H*.2}px) scale(.8)`,opacity:.9}],{duration:680,delay:100,easing:OUT,fill:'both'});
    [...ix.querySelectorAll('.orchid-ir i')].forEach((n,i)=>api.A(n,[{opacity:0,transform:'translateY(10px) scale(.86)'},{opacity:1,transform:'none'}],{duration:320,delay:180+i*45,easing:OUT,fill:'both'}));
    [...ix.querySelectorAll('.orchid-tx i')].forEach((n,i)=>api.A(n,[{transform:'translateY(105%)'},{transform:'none'}],{duration:420,delay:420+i*70,easing:OUT,fill:'both'}));
    api.A(ix,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-14px)'}],{duration:260,delay:T,easing:'ease-in',fill:'forwards'});
    api.A(cv,[{opacity:1},{opacity:0}],{duration:360,delay:T+80,easing:'ease-out',fill:'forwards'});
    [x1,x2].forEach(n=>api.A(n,[{opacity:1},{opacity:0}],{duration:360,delay:T+120,easing:'ease-out',fill:'forwards',composite:'replace'}));
    api.reveal(T+120);
    return T+520}
};

/* ---------- behaviour that belongs to this design only (every handler steps aside unless Orchid is on) ---------- */
document.addEventListener('click',e=>{if(!dzIs(ID)||!e.target.closest)return;
  const v=e.target.closest('[data-orchid-view]');
  if(v){const pane=v.closest('.pane');orchidView=v.dataset.orchidView;if(pane){pane.dataset.ov=orchidView;
      v.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===v)));
      orchidSettle([...pane.children].filter(n=>n.dataset.og===orchidView&&n.offsetParent),40,45,14)}
    try{tick()}catch(x){}return}
  const f=e.target.closest('[data-orchid-f]');
  if(f){const ul=f.parentElement.nextElementSibling;f.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===f)));
    if(ul){ul.dataset.of=f.dataset.orchidF;orchidSettle([...ul.children].filter(n=>n.offsetParent).slice(0,8),0,30,8)}return}
  const w=e.target.closest('[data-orchid-wk]');
  if(w){try{const n=+w.dataset.orchidWk;state.wsel=shiftDays(anchor(),7*n);refreshCal(n);const dp=document.getElementById('dayPane');if(dp&&typeof dayPane==='function')dp.innerHTML=dayPane()}catch(x){console.error(x)}orchidStripRefresh();return}
  const pick=e.target.closest('.orchid-strip.live [data-wday]');
  if(e.target.closest('[data-calnav],[data-wday],[data-calview]'))setTimeout(()=>{try{if(pick&&calView()!=='month')refreshCal(0)}catch(x){}orchidStripRefresh()},0)});
/* the dock's indicator glides instead of springing */
{const _mi=moveInd;moveInd=function(instant){
  if(!dzIs(ID))return _mi.apply(this,arguments);
  let rail=false;try{rail=RAIL()}catch(e){}if(rail)return _mi.apply(this,arguments);
  const ind=document.getElementById('ind'),from=ind?ind.dataset.x:undefined,r=_mi.call(this,true);
  try{const to=ind.dataset.x;if(!instant&&!still()&&from!==undefined&&to!==undefined&&+from!==+to)ind.animate([{transform:`translateX(${from}px)`},{transform:`translateX(${to}px)`}],{duration:300,easing:OUT})}catch(e){}
  return r}}

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-orchid">
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@200..600&display=swap');
${P}{
  --bg:#0E0B10; --surface:#1B161E; --surface2:#29212D; --line:rgb(255 238 250 / .08); --ink:#F6EFF4; --ink2:#DFD4DC; --muted:#B9ADB8;
  --accent:#E79BDD; --accent-ink:#1E0F1D;
  --paper:#6E2B70; --paper-ink:#FFF8FC; --paper-sub:#F0DCEB; --paper-2:#3A173F; --paper-line:rgb(255 240 250 / .2);
  --ptile:#2C1232; --ptile-ink:#FFF8FC; --ptile-sub:#E4CDE0;
  --sage:var(--paper); --sage-ink:var(--paper-ink); --sage-soft:var(--paper-2);
  --bar:#1C1620; --bar-ink:#B4A8B3; --late:#FFA090; --soon:#F6B880; --good:#93D8A6;
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:#1B161E; --pf2:#1B161E; --pin:#29212D; --pin2:#29212D; --pedge:transparent; --pedge2:transparent;
  --sh0:#0E0B10; --sh1:#0E0B10; --sh2:#0E0B10; --sh3:#0E0B10;
  --sgf:'Outfit',-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text','Inter',system-ui,'Segoe UI',Roboto,sans-serif;
  --serif:var(--sgf); --ui:var(--sgf); --mono:var(--sgf); --dot:var(--sgf);
  --r-xl:28px; --r-l:22px; --r-m:16px; --r-s:12px; --r-xs:8px;
  --o-pale:#F3E3EE; --o-amber:#F6B880; --o-lift:#3A2E40;
  --o-card:linear-gradient(104deg,#1D1720 0%,#1D1720 46%,#271A29 100%);
  --o-feat:radial-gradient(86% 72% at 104% 108%,#C7733F 0%,#B0507A 34%,rgb(150 62 132 / 0) 72%),linear-gradient(158deg,#43194B 0%,#7E3280 58%,#8E3A86 100%);
  --o-edge:inset 0 1px 0 rgb(255 238 250 / .08),inset 0 0 0 1px rgb(255 238 250 / .045);
  --o-edge2:inset 0 1px 0 rgb(255 238 250 / .12),inset 0 0 0 1px rgb(255 238 250 / .06);
  --o-float:inset 0 1px 0 rgb(255 238 250 / .1),inset 0 0 0 1px rgb(255 238 250 / .05),0 1px 2px rgb(0 0 0 / .5),0 18px 32px -14px rgb(0 0 0 / .8);
  --o-urgent:#FF7A68; --o-urgent-ink:#210B0A; --o-urgent-text:#FFA090; --o-late-bg:#2A1418; --o-high:#F6B880; --o-low:#B4BAD8;
  --out:${OUT}; --spring:${OUT};
  color-scheme:dark;
}
/* ---------- plumbing: every colour the base sheet hard-codes is pointed at this palette ---------- */
${P},${P} body{background:var(--bg)!important}
${P} #boot0{background:var(--bg)!important;color:var(--bg)!important}
${P} body::before{background:none!important}
${P} :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
${P} .badge{background:var(--accent);color:var(--accent-ink);font-weight:500;box-shadow:0 0 0 2px var(--bg)!important}
${P} .toast{background:var(--o-pale)!important;color:#1E0F1D!important;box-shadow:0 14px 26px -12px rgb(0 0 0 / .7)!important;border:0!important;border-radius:999px!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;font:500 14px var(--sgf)}
${P} .toast.act button{background:rgb(30 15 29 / .12);color:inherit;border-radius:999px}
${P} .tip{background:var(--o-pale);color:#1E0F1D}
${P} .hero .pill.light,${P} .hero .pill.light *{color:#1E0F1D!important}
${P} .fdw-d.on{color:var(--accent-ink)!important}
${P} .wd i.has{color:var(--accent-ink)}
${P} #tryNext{color:var(--accent-ink)!important;border-radius:999px!important;font-weight:500!important}
${P} .jw-in button{background:var(--o-pale);color:#1E0F1D;box-shadow:none}
${P} .ilq,${P} .cw-more{min-height:44px;min-width:44px}
${P} .ilq{background:var(--o-urgent);color:var(--o-urgent-ink);box-shadow:none}
${P} .cg-l{stroke:var(--o-amber)}${P} .cg-l.hot{stroke:var(--o-urgent)}${P} .cg-wired{fill:var(--o-urgent)}
${P} .cg-dot{fill:var(--o-amber);stroke:var(--surface)}
${P} .cg-m.rdy path{stroke:var(--good)}${P} .cg-m.rdy text{fill:var(--good)}
${P} .cg-m.bed path{stroke:var(--o-low)}${P} .cg-m.bed text{fill:var(--o-low)}
${P} .cg-z circle{fill:var(--o-low)}${P} .cg-z svg path{fill:var(--surface)}
${P} .cg-as{color:var(--o-low)}
${P} .caf-di{background:#33251F;color:var(--o-amber)}
${P} .caf-rc svg{color:var(--o-amber)}
${P} .caf-l button[aria-pressed="true"]{background:#33251F}
${P} .dl-bar i,${P} .sgbar i{background:var(--o-amber)!important}
${P} .sgbar{background:rgb(255 238 250 / .12)}
${P} .habits{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:1fr;gap:10px;align-items:stretch}
${P} #view .habit{min-width:0;min-height:124px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:6px;text-align:center;padding:14px 8px}
${P} li.row{align-items:center}
${P} li.row .rowbtn{align-self:center;display:flex;align-items:center;flex:1;min-width:0;padding-top:0;padding-bottom:0}
${P} li.row .rowbtn .rt{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${P} .wk-cols{border-radius:0 0 var(--r-md) var(--r-md)}
${P} #view .habit :is(b,small){display:block;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${P} #view .habit .hring{background:radial-gradient(closest-side,#1D1720 84%,transparent 85% 100%),conic-gradient(var(--o-amber) var(--p),var(--surface2) 0)}
${P} .mot .mi,${P} .qbi{color:var(--o-amber)}
${P} .mgrid .mc.on,${P} .wk-head .wd.on{background:var(--o-pale);color:#1E0F1D}
${P} .mgrid .mc.on b,${P} .wk-head .wd.on b{color:#1E0F1D!important}
${P} .wd.on span{color:#5E4C5B}
${P} .wk .blk{color:#F6EFF4!important}
/* ---------- type: thin and open. Size carries the hierarchy; weights are 300, 400 and 500 ---------- */
${P} body{font-weight:400;letter-spacing:.004em}
${P} b,${P} strong{font-weight:500}
${P} h2,${P} :is(#top,#view) h2{font-weight:400;font-size:20px;line-height:1.2;letter-spacing:-.01em}
${P} h3{font-weight:400;font-size:20px;letter-spacing:-.005em}
${P} .card h4,${P} h4{font-weight:500;letter-spacing:0}
${P} .cap{font-weight:400;font-size:13px;letter-spacing:.005em}
${P} .rt,${P} ul.rml>li.rmd .rt,${P} .dl-t,${P} .sheet .navrow .t,${P} .dzn b,${P} .dzo b,${P} .habit b,${P} .mot b{font-weight:400;font-size:15.5px;letter-spacing:.002em}
${P} .rs,${P} .rm-m,${P} .dl-s{font-weight:400;font-size:13px}
${P} :is(.primary,.secondary,.pill,.chip,.link,.seg2 button,.ad-big,.ad-pill,.cal-f button,.sgpill,.tabs button,.av,.set-grp,.ad-cap,.ad-h,.caf-gh,.sgah){font-weight:500;letter-spacing:.005em}
${P} :is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hero-stats b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.sgt .n,.dl .cd-l span,.dl .cd-l small){font-family:var(--sgf)!important;font-weight:300!important;letter-spacing:-.02em!important;font-variant-numeric:tabular-nums}
${P} .wnum{font-weight:200!important}
/* ---------- press: everything gives the same way, a small sink and a dim, 120ms ---------- */
${P} :is(button,a,.chip,.pill,.link,.ib,.av,.primary,.secondary,.tile,.habit,.dl,.folder,.day,li.rmd,.sgt,.tilt,.navrow,.ad-big,.ad-pill,.dzr,.dzo){transition:transform .16s var(--out),opacity .16s var(--out),background-color .2s,color .2s!important}
${P} :is(.chip,.pill,.link,.ib,.av,.primary,.secondary,.tile,.habit,.dl,.folder,.day,.sgt,.tilt,.navrow,.ad-big,.ad-pill,.dzr,.dzo,.orchid-sw button,.orchid-fr button,.orchid-d,.orchid-cvb,.fab,.rowbtn,.x):active{transform:scale(.965)!important;opacity:.78;transition-duration:.06s!important}
${P}[data-motion="off"] :is(*,#orchid-x){transition-duration:.01s!important;animation-duration:.01s!important}
@media (prefers-reduced-motion:reduce){${P} :is(*,#orchid-x){transition-duration:.01s!important;animation-duration:.01s!important}}
/* ---------- top bar ---------- */
${P} #top{padding-top:8px;padding-bottom:8px}
${P} #top .ib,${P}:not(.sg-over) #top .ib{background:#1C1620!important;color:var(--ink)!important;box-shadow:var(--o-edge2)!important}
${P} #top .ib svg.i{width:18px;height:18px;stroke-width:1.5}
${P} #top .av,${P}:not(.sg-over) #top .av{background:var(--o-pale);color:#1E0F1D;box-shadow:none;font:500 14px var(--sgf)}
${P} #top .hello h1,${P} #top .hello h1 em{color:var(--ink)!important}
${P} #top .hello .cap{color:var(--ink2)!important}
${P}[data-ltab="today"] #top .hello h1 .hl1,${P}[data-ltab="today"] #top .hello h1 br{display:none}
${P}[data-ltab="today"] #top .hello h1 em{font-weight:400;font-size:16px}
${P}[data-ltab]:not([data-ltab="today"]) #top .hello h1{font-weight:400!important;font-size:16px!important}
${P}.sg-over .top,${P}.sg-over .top.float{background:var(--bg)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;box-shadow:0 1px 0 rgb(255 238 250 / .07)!important}
/* ---------- the wash: one light, behind the top of the page. The page is not a sheet over a picture, it is one room ---------- */
${P} .sgscene.dz{height:auto!important;min-height:0;overflow:visible;contain:none;background:none;margin:calc(-1 * var(--tb,62px)) -16px 0;padding:calc(var(--tb,62px) + 4px) 16px 0;border-radius:0}
${P} .sgcap{display:none}
${P} .orchid-sky{contain:paint;position:absolute;left:0;right:0;top:0;height:640px;overflow:hidden;pointer-events:none;z-index:-1;animation:none!important;
  background:radial-gradient(360px 330px at 108% 236px,rgb(206 92 188 / .92),rgb(170 68 156 / .5) 44%,rgb(120 46 116 / .14) 74%,rgb(120 46 116 / 0)),radial-gradient(300px 260px at 112% 470px,rgb(240 160 100 / .5),rgb(232 140 92 / .2) 50%,rgb(232 140 92 / 0)),radial-gradient(320px 300px at -14% 330px,rgb(110 46 116 / .4),rgb(110 46 116 / 0) 70%)}
${P} .orchid-sky::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#0E0B10 0,rgb(14 11 16 / .55) 70px,rgb(14 11 16 / 0) 150px,rgb(14 11 16 / 0) 58%,#0E0B10 100%)}
${P} .orchid-sky i{display:none}
${P} .sgscene[data-k="plan"] .orchid-sky,${P} .sgscene[data-k="health"] .orchid-sky{transform:scaleX(-1)}
${P} .sgscene[data-k="work"] .orchid-sky,${P} .sgscene[data-k="mind"] .orchid-sky{height:520px}
${P} .sghd{position:static!important;opacity:1!important;animation:none!important;transform:none!important;display:flex;align-items:flex-end;justify-content:space-between;gap:12px;min-height:44px;padding:8px 2px 16px}
${P} .sghd .sgh{display:flex;flex-wrap:wrap;gap:0 8px;align-items:baseline}
${P} .sgl{overflow:visible;padding:0;margin:0}
${P} .sgl>i,${P} .sghd .sgl>i{font:300 28px/1.15 var(--sgf);letter-spacing:-.015em;color:#FFF8FC;text-shadow:none;will-change:auto}
${P} .sghd .sgl.sg2>i{color:#EAD9E5}
${P} .sgscene[data-k="plan"] .sghd{display:none!important}
/* week view: the calendar card already carries its own week header, so the ring strip steps aside */
${P} .pane:has(.wk-head) .orchid-strip.live{display:none}
${P} .pane:has(.wk-head) .sgscene[data-k="plan"]{padding-bottom:0}
/* ---------- the switch (home) and every segmented control: a dark track, a lifted thumb that slides ---------- */
${P} .orchid-sw,${P} .seg2{position:relative;display:flex;gap:0;padding:2px;height:48px;border-radius:999px;background:#1C1620;box-shadow:var(--o-edge);border:0}
${P} .orchid-sw{width:232px;margin:4px auto 12px}
${P} .orchid-sw button,${P} .seg2 button{position:relative;z-index:1;flex:1 1 0;min-width:0;height:44px;border-radius:999px;background:none!important;box-shadow:none!important;color:var(--muted)!important;font:400 14px var(--sgf);letter-spacing:.005em}
${P} .orchid-sw button[aria-pressed="true"],${P} .seg2 button[aria-pressed="true"]{color:#FFF8FC!important;font-weight:500}
${P} .orchid-sw>i,${P} .seg2::before{content:"";position:absolute;left:2px;top:2px;bottom:2px;width:calc((100% - 4px) / var(--n,2));border-radius:999px;background:var(--o-lift);box-shadow:inset 0 1px 0 rgb(255 238 250 / .14),0 1px 2px rgb(0 0 0 / .4);transition:transform .3s var(--out);transform:translateX(calc(100% * var(--i,0)))}
${P} .orchid-sw:has(button:nth-of-type(2)[aria-pressed="true"]),${P} .seg2:has(>button:nth-child(2)[aria-pressed="true"]){--i:1}
${P} .seg2:has(>button:nth-child(3)){--n:3}${P} .seg2:has(>button:nth-child(4)){--n:4}${P} .seg2:has(>button:nth-child(5)){--n:5}
${P} .seg2:has(>button:nth-child(3)[aria-pressed="true"]){--i:2}${P} .seg2:has(>button:nth-child(4)[aria-pressed="true"]){--i:3}${P} .seg2:has(>button:nth-child(5)[aria-pressed="true"]){--i:4}
${P} .seg2:not(:has(>button[aria-pressed="true"]))::before,${P} .seg2:has(>button:nth-child(6))::before{display:none}
${P} .seg2:has(>button:nth-child(6)) button[aria-pressed="true"]{background:var(--o-lift)!important}
/* ---------- home: which half is showing ---------- */
${P} .pane[data-ov="now"]>[data-og="prog"],${P} .pane[data-ov="prog"]>[data-og="now"],${P} .orchid-off{display:none!important}
/* ---------- featured cards: tall, swiped sideways, the next one always in view ---------- */
${P} .orchid-car{display:flex;gap:12px;margin:0 -16px;padding:0 16px 4px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scroll-padding:0 16px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
${P} .orchid-car::-webkit-scrollbar{display:none}
${P} .orchid-fc{position:relative;flex:none;width:calc(100% - 52px);height:312px;scroll-snap-align:start;border-radius:28px;background:var(--o-card);box-shadow:var(--o-edge2);padding:16px;display:flex;flex-direction:column;overflow:hidden;color:var(--ink)}
${P} .orchid-fc.a{background:var(--o-feat);box-shadow:inset 0 1px 0 rgb(255 240 250 / .22),inset 0 0 0 1px rgb(255 240 250 / .08);padding:0;--muted:#F0DCEB;--paper-sub:#F0DCEB;--paper-ink:#FFF8FC}
${P} .orchid-ft{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:32px;flex:none}
${P} .orchid-fc.a .orchid-ft{position:absolute;left:16px;right:16px;top:16px;z-index:2;pointer-events:none}
${P} .orchid-fc.a .orchid-ft>*{pointer-events:auto}
${P} .orchid-tag{display:inline-flex;align-items:center;height:28px;padding:0 12px;border-radius:999px;background:#120E14;color:#F6EFF4;font:400 13px/1 var(--sgf)}
${P} .orchid-fc.a .orchid-tag{background:#2C1232}
${P} .sgpill.orchid-st{position:relative;height:44px;min-height:44px;padding:0;margin:-6px 0;background:none!important;box-shadow:none!important;color:#1E0F1D!important;font:500 13px/1 var(--sgf);display:inline-flex;align-items:center;gap:6px;isolation:isolate;padding:0 12px 0 6px}
${P} .sgpill.orchid-st::before{content:"";position:absolute;left:0;right:0;top:8px;bottom:8px;border-radius:999px;background:var(--o-pale);z-index:-1}
${P} .sgpill.orchid-st b{min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:#1E0F1D;color:#FFF8FC;font:500 12px/20px var(--sgf);text-align:center;font-variant-numeric:tabular-nums}
${P} .sgpill.orchid-st.late::before{background:var(--o-urgent)}
${P} .sgpill.orchid-st.late{color:var(--o-urgent-ink)!important}
${P} .sgpill.orchid-st.late b{background:var(--o-urgent-ink);color:#FFE3DE}
/* card 1 */
${P} #view .orchid-fc .sgt{height:auto;background:none!important;box-shadow:none!important;border-radius:0!important;padding:0;overflow:visible;color:inherit}
${P} #view .orchid-fc.a .sgt.big{flex:1;display:block!important;width:100%;height:100%!important;--late:#FFD9D2}
${P} #view .orchid-fc.a .sgt.big .sgin{inset:64px 16px 16px!important;display:grid!important;grid-template-rows:72px minmax(0,1fr) auto auto!important}
${P} #view .orchid-fc.a .sgt.big .l{display:none}
${P} #view .orchid-fc.a .sgt.big .sgwk{grid-area:1/1!important;gap:8px;height:72px!important}
${P} .orchid-fc.a .sgwk .d{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:6px;height:100%}
${P} .orchid-fc.a .sgwk .bar{display:block;width:100%;max-height:50px;border-radius:6px;background:#52215A}
${P} .orchid-fc.a .sgwk .d.on .bar{background:var(--o-pale)}
${P} .orchid-fc.a .sgwk .lb{font:400 12px/1 var(--sgf);color:#F0DCEB}
${P} .orchid-fc.a .sgwk .d.on .lb{color:#FFF8FC;font-weight:500}
${P} #view .orchid-fc.a .sgt.big .sgring{position:static!important;grid-area:1/1;width:72px;height:72px}
${P} .orchid-fc.a .sgring circle{stroke:#52215A}
${P} .orchid-fc.a .sgring .a{stroke:var(--o-pale)!important;background:none}
${P} #view .orchid-fc.a .sgt.big .v{grid-area:2/1!important;align-self:end!important;margin:0!important;white-space:normal!important;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;font:400 24px/1.16 var(--sgf)!important;letter-spacing:-.012em;color:#FFF8FC}
${P} #view .orchid-fc.a .sgt.big .v small{display:block;font:400 13px/1.3 var(--sgf);letter-spacing:.005em;color:#F0DCEB;margin:0 0 2px;opacity:1}
${P} #view .orchid-fc.a .sgt.big .n{grid-area:3/1!important;align-self:start!important;margin:8px 0 0!important;font:400 14px/1.3 var(--sgf)!important;letter-spacing:.005em!important;color:#F0DCEB}
${P} .orchid-fc.a .sgt.big.wk .n::after{content:" due this week"}
${P} #view .orchid-fc.a .orchid-ff{grid-area:4/1}
${P} .orchid-ff,${P} .orchid-fa{order:4;display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:12px;min-height:36px;flex:none}
${P} .orchid-fa{margin-top:auto}
${P} .orchid-of{white-space:nowrap;flex:none;font:400 13px/1 var(--sgf);color:var(--muted);font-variant-numeric:tabular-nums}
${P} .orchid-fc.a .orchid-of{display:inline-flex;align-items:center;height:28px;padding:0 10px;border-radius:999px;background:#2C1232;color:#FFF8FC}
${P} .orchid-go{display:inline-flex;align-items:center;gap:2px;height:36px;padding:0 8px 0 14px;border-radius:999px;background:var(--o-pale);color:#1E0F1D;font:500 14px/1 var(--sgf)}
${P} .orchid-ch{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;flex:none}
/* card 2 */
${P} #view .orchid-fc.b .sgt.kc{display:grid;grid-template-columns:1fr;gap:0;margin-top:20px;width:100%;text-align:left}
${P} #view .orchid-fc.b .sgt.kc .n{order:1;font:200 64px/1 var(--sgf)!important;font-family:var(--sgf)!important;font-weight:200!important;letter-spacing:-.03em!important;color:#FFF8FC}
${P} .orchid-fc.b .sgt.kc .l{order:2;font:400 14px/1.3 var(--sgf);color:var(--muted);margin-top:4px}
${P} .orchid-fc.b .sgt.kc .sgbar{order:3;margin-top:14px;height:4px;background:rgb(255 238 250 / .12)}
${P} #view .orchid-fc.b .sgt.pr{display:grid;grid-template-columns:1fr auto;align-items:baseline;gap:8px 12px;margin-top:20px;padding-top:14px;width:100%;box-shadow:inset 0 1px 0 var(--line)!important}
${P} .orchid-fc.b .sgt.pr .l{font:400 14px/1.3 var(--sgf);color:var(--muted)}
${P} .orchid-fc.b .sgt.pr .n{font:400 17px/1.2 var(--sgf)!important;letter-spacing:0!important}
${P} .orchid-fc.b .sgt.pr .n small{font:400 13px var(--sgf);color:var(--muted);margin-left:3px}
${P} .orchid-fc.b .sgt.pr .sgbar{grid-column:1/-1;height:4px}
${P} #view .orchid-fa .pill{flex:0 0 auto;width:auto;min-width:0;height:44px;padding:0 18px 0 14px;border-radius:999px;background:var(--o-pale)!important;color:#1E0F1D!important;font:500 14px var(--sgf);box-shadow:none!important;flex:none;gap:6px}
${P} #view .orchid-fa .pill svg{width:16px;height:16px}
/* card 3 */
${P} .orchid-g4{display:grid;grid-template-columns:1fr 1fr;margin-top:12px;flex:1}
${P} #view .orchid-g4 .sgt.s{display:grid;grid-template-columns:1fr auto;align-content:center;gap:2px 8px;padding:8px 12px 8px 0;min-height:76px}
${P} #view .orchid-g4 .sgt.s:nth-child(even){padding:8px 0 8px 14px;box-shadow:inset 1px 0 0 var(--line)!important}
${P} #view .orchid-g4 .sgt.s:nth-child(n+3){border-top:1px solid var(--line)}
${P} .orchid-g4 .sgt.s .ic{position:static;grid-area:1/2;align-self:center;color:var(--muted)}
${P} .orchid-g4 .sgt.s .n{grid-area:1/1;font:300 26px/1.1 var(--sgf)!important}
${P} .orchid-g4 .sgt.s .l{grid-area:2/1/3/3;font:400 13px/1.3 var(--sgf);color:var(--muted)}
${P} #view .orchid-fc.c .sgt.nx{display:flex;flex-direction:row;align-items:center;gap:8px;height:44px;margin-top:8px;padding:0 14px;border-radius:999px!important;background:#120E14!important;font:400 14px var(--sgf);color:var(--ink);white-space:nowrap;overflow:hidden}
${P} .orchid-fc.c .sgt.nx small{color:var(--muted);font-size:13px;order:-1}
${P} .orchid-fc.c .sgt.nx svg{display:none}
${P} .orchid-fc.c .sgt.nx b{font-weight:400;overflow:hidden;text-overflow:ellipsis}
${P} .orchid-fc.c .orchid-fa{margin-top:8px;min-height:28px}
/* quick actions */
${P} .orchid-qa{display:flex;justify-content:center;gap:8px;margin:20px 0 4px}
${P} #view .orchid-qa .pill{flex:0 0 auto;width:auto;min-width:0;height:48px;padding:0 20px 0 16px;border-radius:999px;background:#1C1620!important;color:var(--ink)!important;box-shadow:var(--o-edge2)!important;font:400 14px var(--sgf);gap:8px}
${P} #view .orchid-qa .pill svg{width:18px;height:18px;stroke-width:1.5}
/* ---------- the week in rings ---------- */
${P} .orchid-strip{margin:0 0 20px}
${P} .pane>.orchid-strip{margin:8px 0 8px}
${P} .orchid-wkh{display:flex;align-items:center;justify-content:center;gap:4px;min-height:44px;margin-bottom:8px}
${P} .orchid-wkh b{font:400 20px/1 var(--sgf);letter-spacing:-.005em;color:#FFF8FC;min-width:188px;text-align:center}
${P} .orchid-wkh b span{color:#D9C6D4;font-variant-numeric:tabular-nums}
${P} .orchid-wkh.still{justify-content:space-between;padding:0 2px}
${P} .orchid-wkh.still b{min-width:0;text-align:left}
${P} .orchid-wkh.still small{font:400 13px/1 var(--sgf);color:var(--ink2);font-variant-numeric:tabular-nums}
${P} .orchid-cvb{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;color:#FFF8FC;background:none}
${P} .orchid-wk{display:grid;grid-template-columns:repeat(7,1fr);justify-items:center}
${P} .orchid-d{display:grid;justify-items:center;gap:8px;min-width:44px;padding:4px 0;background:none;color:inherit;border-radius:22px}
${P} .orchid-d small{font:400 12px/1 var(--sgf);color:#D9C6D4}
${P} .orchid-d.on small,${P} .orchid-d.now small{color:#FFF8FC;font-weight:500}
${P} .orchid-r{position:relative;width:40px;height:40px;display:grid;place-items:center}
${P} .orchid-r svg{position:absolute;inset:2px;width:36px;height:36px;transition:transform .3s var(--out)}
${P} .orchid-r circle{fill:none;stroke-width:1.5}
${P} .orchid-r .t{stroke:rgb(255 240 250 / .34)}
${P} .orchid-d.free .t{stroke:rgb(255 240 250 / .18)}
${P} .orchid-r .a{stroke:var(--o-amber);stroke-width:2.5;stroke-linecap:round}
${P} .orchid-r b{position:relative;font:400 13px/1 var(--sgf);color:#EAD9E5;font-variant-numeric:tabular-nums;letter-spacing:0}
${P} .orchid-d.on .orchid-r svg{transform:scale(1.18)}
${P} .orchid-d.on .orchid-r .t{stroke:rgb(255 240 250 / .5);fill:#1C1620}
${P} .orchid-d.on .orchid-r b{color:#FFFFFF;font-weight:500;font-size:12px}
${P} .orchid-d.now:not(.on) .orchid-r b{color:var(--o-amber)}
/* ---------- filter rows: words with a small count. Bright is on ---------- */
${P} .orchid-fr,${P} .pane>.chips{display:flex;gap:4px;margin:0 -16px 4px;padding:0 16px;overflow-x:auto;scrollbar-width:none}
${P} .orchid-fr::-webkit-scrollbar,${P} .pane>.chips::-webkit-scrollbar{display:none}
${P} .orchid-fr{margin-left:-8px;padding-left:8px}
${P} .orchid-fr button,${P} .pane>.chips .chip[data-sub]{flex:none;height:44px;padding:0 10px;border-radius:999px;background:none!important;box-shadow:none!important;color:var(--muted)!important;font:400 15px/1 var(--sgf);letter-spacing:.002em;display:inline-flex;align-items:center;gap:0;white-space:nowrap}
${P} .orchid-fr button[aria-pressed="true"],${P} .pane>.chips .chip[data-sub].on{color:#FFF8FC!important;font-weight:500}
${P} .orchid-fr sup,${P} .chip sup,${P} .ad-h sup,${P} .cal-f sup{font:400 11px/1 var(--sgf);margin:-9px 0 0 3px;color:inherit;font-variant-numeric:tabular-nums;vertical-align:baseline}
${P} .pane>.chips .chip[data-sub] .ico{display:none}
${P} .pane>.chips{margin-top:0;margin-bottom:12px;padding-left:6px}
${P} ul.rml[data-of="late"]>li:not(:has(.late)),${P} ul.rml[data-of="tdy"]>li:not(:has(.tdy)),${P} ul.rml[data-of="imp"]>li:not(.lv-Urgent):not(.lv-High){display:none!important}
${P} .cal-f{gap:4px;margin:12px 0 12px -8px}
${P} .cal-f button{height:44px;padding:0 10px;background:none!important;box-shadow:none!important;color:var(--muted);font:400 14px var(--sgf);gap:8px;opacity:.7}
${P} .cal-f button[aria-pressed="true"]{color:#FFF8FC;opacity:1}
${P} .cal-f button i{width:8px;height:8px;background:var(--muted)!important}
${P} .cal-f button[aria-pressed="true"] i{background:var(--o-pale)!important}
${P} .cal-f button[aria-pressed="true"]:last-child i{background:var(--o-amber)!important}
/* ---------- sections ---------- */
${P} .sec{margin-top:28px}
${P} .sec-h{min-height:44px;margin-bottom:8px}
${P} .link{height:36px;padding:0 14px;border-radius:999px;background:#1C1620;color:var(--ink);box-shadow:var(--o-edge)!important;font:400 13px var(--sgf)}
/* ---------- soft cards: every item is its own card. Opaque, with light on the top edge and a warm cast on the right ---------- */
${P} #view :is(.card-s,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat),${P} #view .sec[data-shade] :is(.card-s,.habit,.stat,.ts-tile,.hstat,.tchip,.il-spark){background:var(--o-card)!important;box-shadow:var(--o-edge)!important;border-radius:22px!important}
${P} #view .card-s :is(.card-s,.habit,.tile,.stat,.ts-tile,.hstat,.tchip),${P} #view .sec[data-shade] .card-s :is(.card-s,.habit,.stat,.ts-tile,.hstat,.tchip){background:#120E14!important;box-shadow:none!important;border-radius:16px!important}
${P} #view ul.list,${P} #view ul.list.card-s,${P} #view ul.list.rml{background:none!important;box-shadow:none!important;border-radius:0!important;display:grid;gap:8px;padding:0;overflow:visible}
${P} #view ul.list>li.row,${P} #view ul.rml>li.row.rmd{position:relative;display:grid;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;column-gap:8px;min-height:68px;padding:10px 12px 10px 10px;border:0!important;border-radius:22px!important;background:var(--o-card)!important;box-shadow:var(--o-edge)!important;margin:0}
${P} #view ul.list>li.row>.chk,${P} #view ul.list>li.row>.rm-b,${P} #view ul.list>li.row>.ico{grid-column:1;grid-row:1;justify-self:center}
${P} #view ul.list>li.row>.rowbtn{grid-column:2;grid-row:1;min-width:0;text-align:left}
${P} #view ul.list>li.row.rmd>.chk{grid-column:3}
${P} #view ul.list>li.row>.meta{grid-column:3;grid-row:1}
${P} #view ul.list>li.row.rmd>.rm-b{display:grid!important;place-items:center;width:40px;height:40px;border-radius:50%!important;background:#120E14!important;color:var(--muted)!important}
${P} #view ul.list>li.row.rmd>.rm-b svg{width:18px;height:18px}
${P} #view ul.list>li.row>.ico{width:40px;height:40px;border-radius:50%;background:#120E14;color:var(--ink2)}
${P} .meta,${P} .delta,${P} .tag{height:28px;padding:0 10px;display:inline-flex;align-items:center;border-radius:999px;background:#120E14;color:var(--ink2);font:400 12.5px/1 var(--sgf);font-variant-numeric:tabular-nums;white-space:nowrap}
${P} .meta.late{background:#3A171A;color:var(--o-urgent-text)}${P} .meta.soon{color:var(--o-amber)}
${P} .rm-m{display:flex;flex-wrap:wrap;gap:2px 8px;align-items:center;color:var(--muted);margin-top:2px}
${P} .rm-m .late{color:var(--o-urgent-text);font-weight:500}
${P} .rm-m .tdy{color:var(--o-amber)}
${P} .rm-m b,${P} .rm-m b.lvt{font:500 12.5px var(--sgf)!important;color:var(--imp,var(--muted))!important;background:none!important;padding:0}
${P} .lv-Urgent{--imp:var(--o-urgent-text)}${P} .lv-High{--imp:var(--o-high)}${P} .lv-Low{--imp:var(--o-low)}${P} .lv-Normal{--imp:var(--muted)}
/* check: a thin ring that fills */
${P} .chk i{width:24px;height:24px;border:1.5px solid rgb(255 238 250 / .46);border-radius:50%;transition:transform .2s var(--out),background-color .2s,border-color .2s}
${P} .chk:active i{transform:scale(.86)}
${P} .chk.on i{background:var(--accent);border-color:var(--accent);color:#1E0F1D}
${P} li.row.done .rt,${P} li.row:has(.chk.on) .rt{color:var(--muted)}
/* ---------- urgency. Urgent is the one solid colour on the screen; overdue is ringed in it; High carries amber; the rest stay quiet ---------- */
${P} #view ul.list>li.row.lv-High:not(.done){box-shadow:var(--o-edge),inset 0 0 0 1px rgb(246 184 128 / .34)!important}
${P} #view ul.list>li.row.lv-High:not(.done)>.rm-b{background:#33251F!important;color:var(--o-high)!important}
${P} #view ul.list>li.row.lv-Low .rt{color:var(--ink2);opacity:1}
${P} #view ul.list>li.row.lv-Low>.rm-b{color:var(--o-low)!important}
${P} #view ul.list>li.row:not(.done):has(.late){background:var(--o-late-bg)!important;box-shadow:inset 0 0 0 1.5px var(--o-urgent)!important}
${P} #view ul.list>li.row:not(.done):has(.late)>.rm-b{background:#3F191B!important;color:var(--o-urgent-text)!important}
${P} #view ul.list>li.row:not(.done):has(.late) .rm-m .late{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:999px;background:var(--o-urgent);color:var(--o-urgent-ink)!important;font-size:12px}
${P} #view ul.list>li.row.lv-Urgent:not(.done){background:var(--o-urgent)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .3)!important;--imp:var(--o-urgent-ink);--muted:#4A1712}
${P} #view ul.list>li.row.lv-Urgent:not(.done) .rt{color:var(--o-urgent-ink)!important;font-weight:500}
${P} #view ul.list>li.row.lv-Urgent:not(.done) :is(.rm-m,.rm-m *,.rs){color:#4A1712!important}
${P} #view ul.list>li.row.lv-Urgent:not(.done)>.rm-b{background:var(--o-urgent-ink)!important;color:var(--o-urgent)!important}
${P} #view ul.list>li.row.lv-Urgent:not(.done) .chk i{border-color:rgb(33 11 10 / .7)}
${P} #view ul.list>li.row.lv-Urgent:not(.done) .rm-m .late{background:var(--o-urgent-ink);color:#FFD9D2!important}
${P} #view ul.list>li.row.lv-Urgent:not(.done)>.meta{background:var(--o-urgent-ink);color:#FFD9D2}
${P} .lvpick .sw-Low{--lc:var(--o-low)}${P} .lvpick .sw-High{--lc:var(--o-high)}${P} .lvpick .sw-Urgent{--lc:var(--o-urgent-text)}
${P} .lvpick button{border-radius:16px;background:#120E14;box-shadow:var(--o-edge);font-weight:400}
${P} .lvpick button[aria-pressed="true"]{background:var(--o-lift);box-shadow:var(--o-edge2);color:#FFF8FC}
${P} .lvpick .sw-Urgent[aria-pressed="true"]{background:var(--o-urgent);color:var(--o-urgent-ink)}
${P} .lvpick .sw-Urgent[aria-pressed="true"] *{color:var(--o-urgent-ink)!important}
${P} li.row.rmd.lv-Urgent .rm-m b.lvt{padding:0!important;border-radius:0!important;background:none!important}
${P} ul.rml>li.rmd .rm-b,${P} ul.rml>li.rmd .rm-b::before,${P} ul.rml>li.rmd .rm-b::after{animation:none!important}
${P} ul.rml>li.rmd.lv-Urgent .rm-b{box-shadow:none!important}
${P} .lvpick button{display:grid;grid-template-rows:24px auto;justify-items:center;align-content:center;gap:4px}
${P} .lvpick button svg{width:22px;height:22px}
/* deadlines */
${P} #view .dl{position:relative;padding:14px}
${P} .orchid-pc{position:absolute;right:12px;top:12px;height:24px;padding:0 8px;display:inline-flex;align-items:center;border-radius:999px;background:#120E14;color:var(--ink2);font:400 12px/1 var(--sgf);font-variant-numeric:tabular-nums}
${P} .orchid-pc.hot{background:var(--o-urgent);color:var(--o-urgent-ink);font-weight:500}
${P} .dl .cd-l span{font-size:28px!important}${P} .dl .cd-l small{font-size:14px!important;font-weight:400!important;color:var(--muted)}
${P} .dl-bar{height:3px;background:rgb(255 238 250 / .12)}
/* ---------- the featured card on the other tabs ---------- */
${P} #view .hero,${P} #view .hero[class*=" h-"],${P} #view .journ-hero{background:var(--o-feat)!important;border-radius:28px!important;box-shadow:inset 0 1px 0 rgb(255 240 250 / .22),inset 0 0 0 1px rgb(255 240 250 / .08)!important;padding:20px 20px 20px;--late:#FFD9D2;--good:#D6F5DD;--soon:#FFE2C4}
${P} .hero .cap{display:inline-flex;align-items:center;min-height:28px;padding:0 12px;border-radius:999px;background:#2C1232;color:#FFF8FC!important;font:400 13px/1.2 var(--sgf);max-width:100%}
${P} .hero .hero-stats .cap{display:block;min-height:0;padding:0;background:none;color:var(--paper-sub)!important;font-size:12.5px}
${P} .hero .big,${P} .hero[class*=" h-"] .big{font:200 64px/1 var(--sgf)!important;letter-spacing:-.03em!important;margin:20px 0 8px;color:#FFF8FC}
${P} .hero .lead{font:400 15px/1.4 var(--sgf);color:var(--paper-sub);max-width:62%}
${P} .hero .lead b{font-weight:500;color:#FFF8FC}
${P} .hero-stats{border-top:1px solid var(--paper-line);margin-top:16px;padding-top:12px}
${P} .hero-stats b,${P} .hero .hero-stats b{font-size:22px!important;color:#FFF8FC!important}
${P} #view .hero .pill{height:44px;border-radius:999px;font:500 14px var(--sgf)}
${P} #view .hero .pill.light,${P} #view .hero[class*=" h-"]:not(.h-today) .pill.light{background:var(--o-pale)!important;color:#1E0F1D!important}
${P} #view .hero .pill.glassy{background:#2C1232!important;color:#FFF8FC!important}
${P} .hero .hart::after{display:none!important}
/* tiles and numbers */
${P} .tile b{font-size:26px}
${P} .stat .v{font-size:30px}
${P} .wnum{font-size:56px}
${P} #view .mot{min-height:64px;padding:10px 14px 10px 10px;margin-top:12px}
${P} #view .mot .mi{width:40px;height:40px;border-radius:50%;background:#120E14}
${P} #view .banner{margin-top:8px;padding:10px 10px 10px 14px;font-size:13px;color:var(--ink2)}
${P} #view .banner button{background:#120E14;color:var(--ink);font-weight:400;border-radius:999px}
${P} .folder{border-radius:22px!important}
${P} .folder.on,${P} .day.on{background:var(--o-lift)!important;color:#FFF8FC!important;box-shadow:var(--o-edge2)!important}
${P} .folder.on .ico{background:#120E14!important;color:#FFF8FC!important}
${P} .day.on .cap,${P} .folder.on .cap{color:var(--ink2)!important}
${P} .chip:not([data-sub]){height:44px;background:#1C1620;box-shadow:var(--o-edge)!important;font-weight:400}
${P} .chip.on:not([data-sub]),${P} .chip[aria-pressed="true"]:not([data-sub]){background:var(--o-lift)!important;color:#FFF8FC!important}
/* ---------- calendar ---------- */
${P} .cal-ctl{margin-top:4px}
${P} #view .wk.card-s,${P} #view .tray.card-s{background:var(--o-card)!important}
${P} .wk-head:has(>.wd:nth-child(7)){grid-template-columns:28px repeat(7,minmax(0,1fr))!important}
${P} .wk-cols:has(>:nth-child(7)){grid-template-columns:repeat(7,minmax(0,1fr))!important}
${P} .wk-head .wd{min-width:0}
${P} .wk-nav{border-radius:50%;background:#120E14;box-shadow:var(--o-edge)}
${P} .wk-top b{font:400 17px var(--sgf)}
${P} .tchip{border-radius:16px!important}
${P} .tchip .tt{font-weight:400}
/* ---------- controls ---------- */
${P} .primary{height:52px;border-radius:999px;background:var(--accent);color:var(--accent-ink);font:500 15px var(--sgf);box-shadow:inset 0 1px 0 rgb(255 255 255 / .35)}
${P} .secondary{height:52px;border-radius:999px;background:#1C1620;color:var(--ink);font:400 15px var(--sgf);box-shadow:var(--o-edge2)}
${P} .sheet .ghost,${P} .sheet [data-introplay]{box-shadow:var(--o-edge2)}
${P} input,${P} textarea,${P} select,${P} .sel>button{border-radius:12px;background:#120E14;box-shadow:inset 0 0 0 1px rgb(255 238 250 / .09)!important;font:400 16px var(--sgf);color:var(--ink)}
${P} input::placeholder,${P} textarea::placeholder{color:#A99CA8;opacity:1}
${P} input:focus,${P} textarea:focus{box-shadow:inset 0 0 0 1.5px var(--accent)!important}
${P} .fld>span,${P} .fld legend{font:400 13px var(--sgf);color:var(--muted)}
${P} .qbar{background:#120E14;box-shadow:inset 0 0 0 1px rgb(255 238 250 / .09)}
${P} .qbar input{box-shadow:none!important;background:none}
${P} .qbar button{background:var(--o-pale);color:#1E0F1D;min-width:44px;min-height:44px}
/* ---------- sheets: a second room. The wash comes in at the top, close sits on the left, the title is centred ---------- */
${P} .wrap .scrim{background:rgb(6 4 8 / .72)}
${P} .sheet{border-radius:28px 28px 0 0;background:#151117!important;box-shadow:inset 0 1px 0 rgb(255 238 250 / .12);padding:10px 16px 22px;isolation:isolate}
${P} .sheet::before{content:"";position:absolute;left:0;right:0;top:0;height:150px;z-index:-1;pointer-events:none;border-radius:inherit;border-bottom-left-radius:0;border-bottom-right-radius:0;
  background:radial-gradient(280px 150px at 100% 0,#7A2F78,rgb(122 47 120 / .45) 46%,rgb(122 47 120 / 0) 78%),radial-gradient(220px 110px at 0 0,rgb(176 96 60 / .4),rgb(176 96 60 / 0) 72%)}
${P} .m-bottom{border-radius:28px 28px 0 0}
${P} .grab{width:36px;height:4px;background:rgb(255 238 250 / .3)}
${P} .sheet .sh-h{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:8px;min-height:44px;margin-bottom:16px}
${P} .sheet .sh-h .x{grid-column:1;grid-row:1;width:44px;height:44px;border-radius:50%;background:#1C1620;color:#FFF8FC;box-shadow:var(--o-edge2)}
${P} .sheet .sh-h .lhs{grid-column:2/4;grid-row:1;text-align:left;min-width:0}
${P} .sheet .sh-h .lhs h3{font:400 17px/1.2 var(--sgf);letter-spacing:0;color:#FFF8FC;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${P} .sheet .sh-h:has(.back) .lhs{grid-column:1/3;text-align:left}
${P} .sheet .sh-h:has(.back) .x{grid-column:3}
${P} .sheet .back{height:44px;padding:0 16px 0 10px;border-radius:999px;background:#1C1620;color:#FFF8FC;box-shadow:var(--o-edge2);font:400 14px var(--sgf);display:inline-flex;align-items:center;gap:4px}
${P} .sheet #sheetBody>h3{font:300 28px/1.15 var(--sgf)!important;letter-spacing:-.015em;margin:0 0 20px!important}
${P} .sheet .navrow{min-height:64px;margin-bottom:8px;border-radius:22px!important;background:var(--o-card)!important;box-shadow:var(--o-edge)!important;border:0!important}
${P} .sheet .navrow .ico{width:40px;height:40px;border-radius:50%;background:#120E14;color:var(--ink2)}
${P} .set-grp{font:400 13px var(--sgf);color:var(--muted);margin-top:20px}
${P} .dzr,${P} .dzo{border-radius:22px;background:var(--o-card);color:var(--ink);box-shadow:var(--o-edge)}
${P} .dzr[aria-pressed="true"]{box-shadow:inset 0 0 0 1.5px var(--accent)}
${P} .dzc{color:var(--accent)}
/* the + sheet: most used as rows, the rest as chips under counted headings */
${P} .ad-cap,${P} .ad-h{font:400 13px/1 var(--sgf);color:var(--muted);display:flex;align-items:center;gap:0;margin-bottom:10px}
${P} .ad-h i{display:none}
${P} .ad-top{display:grid;grid-template-columns:1fr 1fr;gap:8px}
${P} .ad-big{display:grid;grid-template-columns:40px minmax(0,1fr) 18px;align-items:center;justify-items:start;gap:10px;height:60px;min-height:60px;padding:0 12px 0 10px;border-radius:22px;background:var(--o-card);box-shadow:var(--o-edge);text-align:left}
${P} .ad-big::after{content:"";width:7px;height:7px;border-right:1.5px solid var(--muted);border-top:1.5px solid var(--muted);transform:rotate(45deg);justify-self:center}
${P} .ad-big .ad-i{width:40px;height:40px;border-radius:50%;background:#120E14!important;color:color-mix(in srgb,var(--ac) 55%,#fff)!important;box-shadow:none!important}
${P} .ad-big .ad-i svg{width:18px;height:18px}
${P} .ad-big .ad-l{font:400 15px var(--sgf);color:var(--ink)}
${P} .ad-q{margin:16px 0 20px}
${P} .ad-g{margin-top:20px}
${P} .ad-pill{height:44px;border-radius:999px;background:#1C1620;box-shadow:var(--o-edge);font-weight:400}
${P} .ad-pill .ad-i{background:#120E14;color:color-mix(in srgb,var(--ac) 55%,#fff)}
/* ---------- the dock: small, icon-only, with the + as its own round button ---------- */
${P}[data-lay="port"] .dock-in{justify-content:center;gap:8px}
${P}[data-lay="port"] .tabs{flex:none;grid-template-columns:repeat(5,48px);padding:4px;height:56px;border-radius:999px;background:var(--bar);box-shadow:var(--o-float)!important}
${P}[data-lay="port"] .tabs button{width:48px;height:48px;padding:0;color:var(--bar-ink);display:grid;place-items:center}
${P}[data-lay="port"] .tabs button span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
${P}[data-lay="port"] .tabs button svg.i{width:21px;height:21px;stroke-width:1.5;margin:0}
${P}[data-lay="port"] .tabs .ind{top:4px;height:48px;border-radius:50%}
${P} .tabs{background:var(--bar);box-shadow:var(--o-float)!important}
${P} .tabs .ind,${P} .tabs .ind.lens{background:var(--o-lift);box-shadow:inset 0 1px 0 rgb(255 238 250 / .16)}
${P} .tabs button{color:var(--bar-ink)}
${P} .tabs button.on,${P} .tabs button.under{color:#FFF8FC!important}
${P} .tabs.lensing button.on{color:var(--bar-ink)!important}
${P} .tabs .ind.lens .lmag,${P} .tabs .ind.lens .lmag *{color:#FFF8FC!important}
${P} .fab{width:56px;height:56px;background:var(--accent)!important;color:var(--accent-ink)!important;box-shadow:inset 0 1px 0 rgb(255 255 255 / .4),0 1px 2px rgb(0 0 0 / .5),0 18px 32px -14px rgb(0 0 0 / .8)!important}
${P} .fab svg.i{width:22px;height:22px;stroke-width:1.75}
${P} .nbrail{background:var(--bar);color:var(--ink);box-shadow:var(--o-float)}
/* ---------- the opening ---------- */
${P} #sgx .orchid-cv{position:absolute;inset:0;background:#0E0B10}
${P} #sgx .orchid-x1,${P} #sgx .orchid-x2{position:absolute;border-radius:50%;will-change:transform,opacity}
${P} #sgx .orchid-x1{background:radial-gradient(closest-side,rgb(206 92 188 / .9),rgb(170 68 156 / .5) 40%,rgb(120 46 116 / .16) 70%,rgb(120 46 116 / 0))}
${P} #sgx .orchid-x2{background:radial-gradient(closest-side,rgb(240 160 100 / .6),rgb(232 140 92 / .26) 46%,rgb(232 140 92 / 0))}
${P} #sgx .orchid-ix{position:absolute;left:24px;right:24px;top:36%}
${P} #sgx .orchid-ir{display:grid;grid-template-columns:repeat(7,1fr);justify-items:center;margin-bottom:28px}
${P} #sgx .orchid-ir i{width:34px;height:34px;border-radius:50%;box-shadow:inset 0 0 0 1.5px rgb(255 240 250 / .34);will-change:transform,opacity}
${P} #sgx .orchid-ir i.p{box-shadow:inset 0 0 0 1.5px rgb(255 240 250 / .8)}
${P} #sgx .orchid-ir i.n{background:#F6B880;box-shadow:none}
${P} #sgx .orchid-tx{color:#FFF8FC}
${P} #sgx .orchid-tx span{display:block;overflow:hidden;padding-bottom:.1em;margin-bottom:-.1em}
${P} #sgx .orchid-tx i{display:block;font:300 40px/1.1 var(--sgf);letter-spacing:-.02em;will-change:transform}
${P} #sgx .orchid-tx span+span i{color:#EAD9E5}

${P} .orchid-fc,${P} #view :is(.card-s,.tile,.habit,.dl){box-shadow:inset 0 1px 0 rgb(255 238 250 / .09),inset 0 0 0 1px rgb(255 238 250 / .045),0 1px 2px rgb(0 0 0 / .3),0 14px 24px -16px rgb(0 0 0 / .6)!important}
${P} body,${P} #view{font-variant-numeric:tabular-nums}
</style>`);
}

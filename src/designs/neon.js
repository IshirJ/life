/* design: neon
   A dashboard in two tones and one green. Home is a raised dark panel of figures with a black panel rising from the bottom;
   every other screen is black with a two-line title between round buttons, a row of three figures and a chart drawn from
   your own entries. The arrow in a circle opens things. Everything arrives the way the bars do: it rises. */
{const ID='neon',S=dzSel(ID)+'[data-design]',V=S+' #view',PORT=S+'[data-lay="port"]';
const OUT='cubic-bezier(.2,.8,.2,1)',IO='cubic-bezier(.65,0,.35,1)';
const AR=c=>`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23${c}' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M7.5 16.5 16.5 7.5M9 7.5h7.5V15'/%3E%3C/svg%3E")`;
const ARW='<svg class="neon-as" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 16.5 16.5 7.5M9 7.5h7.5V15"/></svg>';
const H=(tag,cls,html)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(html!=null)n.innerHTML=html;return n};
const I=k=>{try{return P[k]?ic(k):''}catch(e){return''}};
const fmt=n=>Math.round(n).toLocaleString('en-US');
const openTR=e=>(e.type==='task'||e.type==='reminder')&&!e.done;

/* ---------- figures and charts, all read from the entries ---------- */
function neonFigs(k){const E=db.entries,T=today();
  if(k==='plan'){const m=(new Date().getDay()+6)%7,wk=[...Array(7)].map((_,i)=>addDays(i-m));
    return[[dayItems(T).length,'Events today','cal'],[wk.reduce((a,d)=>a+dayItems(d).length,0),'This week','class'],[E.filter(e=>openTR(e)&&e.due&&dayDiff(e.due)<=6).length,'Due in 7 days','task']]}
  if(k==='work')return[[E.filter(e=>e.type==='task'&&!e.done).length,'Open tasks','task'],[E.filter(e=>e.type==='meeting'&&e.date&&dayDiff(e.date)>=0&&dayDiff(e.date)<=6).length,'Meetings, 7 days','meeting'],[E.filter(e=>e.type==='project'&&e.status!=='Done').length,'Projects','project']];
  if(k==='health'){const f=E.filter(e=>e.type==='food'&&e.date===T);
    return[[fmt(f.reduce((a,e)=>a+(+e.kcal||0),0)),'Calories today','food'],[fmt(f.reduce((a,e)=>a+(+e.protein||0),0))+' g','Protein today','target'],[E.filter(e=>e.type==='workout'&&e.date&&dayDiff(e.date)<=0&&dayDiff(e.date)>-7).length,'Workouts, 7 days','workout']]}
  return[[E.filter(e=>e.type==='idea').length,'Ideas','idea'],[E.filter(e=>e.type==='note').length,'Notes','note'],[E.filter(e=>e.type==='reminder'&&!e.done).length,'Open reminders','reminder']]}
function neonSeries(k){const E=db.entries,nar=d=>new Date(d+'T12:00').toLocaleDateString('en-US',{weekday:'narrow'});
  if(k==='plan'){const m=(new Date().getDay()+6)%7,ds=[...Array(7)].map((_,i)=>addDays(i-m));
    return{vals:ds.map(d=>dayItems(d).length+E.filter(e=>openTR(e)&&e.due===d).length),on:m,labs:ds.map(nar),cap:'Classes, meetings and things due, this week'}}
  if(k==='work'){const ds=[...Array(7)].map((_,i)=>addDays(i));
    return{vals:ds.map((d,i)=>E.filter(e=>e.type==='task'&&!e.done&&e.due&&(e.due===d||(!i&&dayDiff(e.due)<0))).length+E.filter(e=>e.type==='meeting'&&e.date===d).length),on:0,labs:ds.map(nar),cap:'Tasks due and meetings, next 7 days'}}
  const ds=[...Array(7)].map((_,i)=>addDays(i-6));
  return{vals:ds.map(d=>Math.round(E.filter(e=>e.type==='food'&&e.date===d).reduce((a,e)=>a+(+e.kcal||0),0))),on:6,labs:ds.map(nar),cap:'Calories logged, last 7 days',big:true}}
function neonBars(s){const mx=Math.max(1,...s.vals),n=s.vals.length,W=358,Hh=132,hs=s.vals.map(v=>v?.2+.8*v/mx:.06);
  /* the area curve behind the bars follows the same numbers, eased between days */
  const pts=hs.map((h,i)=>[(i+.5)/n*W,Hh-h*Hh*.62-10]),p0=[0,pts[0][1]+6],pn=[W,pts[n-1][1]+6],all=[p0,...pts,pn];
  let d=`M${all[0][0]} ${all[0][1].toFixed(1)}`;for(let i=1;i<all.length;i++){const a=all[i-1],b=all[i],cx=(a[0]+b[0])/2;d+=` C${cx.toFixed(1)} ${a[1].toFixed(1)} ${cx.toFixed(1)} ${b[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`}
  const emp=s.vals.every(v=>!v);return`<div class="neon-ch${emp?' e':''}" role="img" aria-label="${esc(s.cap)}"><svg class="neon-area" viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none" aria-hidden="true"><path class="f" d="${d} L${W} ${Hh} L0 ${Hh}Z"/><path class="s" d="${d}"/></svg>
    <div class="neon-bars">${s.vals.map((v,i)=>`<i class="${i===s.on?'w':''}${v?'':' z'}" style="--h:${hs[i].toFixed(3)}"><s>${v?(s.big&&v>=1000?(v/1000).toFixed(1)+'k':v):''}</s><b></b></i>`).join('')}</div>
    <div class="neon-lb">${s.labs.map((l,i)=>`<span class="${i===s.on?'on':''}">${esc(l)}</span>`).join('')}</div></div><p class="neon-cap">${esc(s.cap)}</p>`}
function neonRadar(){const E=db.entries,subs=(TABS.mind.subs||[]).slice(0,6),cnt=subs.map(([k])=>k==='cards'?(()=>{try{return(db.cards||[]).length}catch(e){return 0}})():E.filter(e=>e.type===k&&!e.done).length);
  const mx=Math.max(1,...cnt),c=[179,104],R=78,n=subs.length||1,at=(i,q)=>{const a=i/n*6.2832-1.5708;return[c[0]+Math.cos(a)*q,c[1]+Math.sin(a)*q]};
  const ring=[.34,.67,1].map(q=>`<polygon class="r" points="${subs.map((_,i)=>at(i,R*q).map(v=>v.toFixed(1)).join(',')).join(' ')}"/>`).join('');
  const spokes=subs.map((_,i)=>{const p=at(i,R);return`<line class="r" x1="${c[0]}" y1="${c[1]}" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}"/>`}).join('');
  const vp=cnt.map((v,i)=>at(i,R*(.14+.86*v/mx)));
  const lab=subs.map(([k,l],i)=>{const p=at(i,R+16),an=Math.abs(p[0]-c[0])<8?'middle':p[0]>c[0]?'start':'end';return`<text x="${p[0].toFixed(1)}" y="${(p[1]+4).toFixed(1)}" text-anchor="${an}"><tspan class="v">${cnt[i]}</tspan> ${esc(l)}</text>`}).join('');
  return`<div class="neon-ch neon-rdw" role="img" aria-label="How many of each kind you keep"><svg class="neon-rd" viewBox="0 0 358 208">${ring}${spokes}<g class="neon-rdp"><polygon class="p" points="${vp.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ')}"/>${vp.map((p,i)=>`<circle class="${cnt[i]===mx?'t':''}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5"/>`).join('')}</g>${lab}</svg></div>`}

/* numbers count up to their value instead of appearing */
function neonCount(n,dur,delay){try{const t=[...n.childNodes].find(c=>c.nodeType===3&&/\d/.test(c.nodeValue));if(!t)return;const fin=t.nodeValue,m=fin.match(/^([^\d]*)([\d,]+(?:\.\d+)?)([\s\S]*)$/);if(!m)return;
  const to=parseFloat(m[2].replace(/,/g,''));if(!isFinite(to)||to<2)return;const dec=(m[2].split('.')[1]||'').length,t0=performance.now()+(delay||0);
  const step=now=>{if(!n.isConnected||!dzIs(ID)){t.nodeValue=fin;return}const p=Math.min(1,Math.max(0,(now-t0)/dur)),v=to*(1-Math.pow(1-p,3));
    if(p>=1){t.nodeValue=fin;return}t.nodeValue=m[1]+Number(v.toFixed(dec)).toLocaleString('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec,useGrouping:m[2].includes(',')})+m[3];requestAnimationFrame(step)};
  requestAnimationFrame(step)}catch(e){}}

/* ---------- Today: the white panel of figures, and the black panel of what is next ---------- */
function neonToday(el){
  const sc=el.querySelector(':scope>.sgscene'),bento=el.querySelector(':scope>.sgbento');if(!sc||!bento)return;
  const wp=H('div','neon-wp');sc.before(wp);wp.append(sc);
  const big=bento.querySelector('.sgt.big'),kc=bento.querySelector('.sgt.kc'),pr=bento.querySelector('.sgt.pr'),sm=[...bento.querySelectorAll('.sgt.s')];
  const dueT=sm.find(b=>/due/i.test(b.textContent)),tri=sm.filter(b=>b!==dueT),hero=el.querySelector(':scope>.hero.h-today'),legs=hero?[...hero.querySelectorAll('.ts-leg>button')]:[];
  const tx=n=>n?n.textContent.replace(/\s+/g,' ').trim():'',note=(b,s,cls)=>{if(!b||!s)return;const n=H('span','neon-note'+(cls?' '+cls:''));n.textContent=s;(b.querySelector('.sgbar')||{before:x=>b.append(x)}).before(n)};
  let wkBars=null;
  if(big){const inn=big.querySelector('.sgin');wkBars=big.querySelector('.sgwk');const v=big.querySelector('.v');
    if(inn){[...inn.children].forEach(c=>{if(c!==wkBars)big.append(c)});if(!wkBars)inn.remove()}
    if(v){v.classList.add('neon-note');const s=v.querySelector('small');if(s)s.textContent='Next:'}
    const rg=big.querySelector('.sgring');if(rg)rg.remove()}
  if(kc&&legs[0])note(kc,`${tx(legs[0].querySelector('.tv b'))} of ${tx(legs[0].querySelector('.tv small')).replace(/^\/\s*/,'')} eaten`);
  if(pr&&legs[1]){const a=parseFloat(tx(legs[1].querySelector('.tv b')).replace(/,/g,'')),g=parseFloat(tx(legs[1].querySelector('.tv small')).replace(/[^\d.]/g,''));if(isFinite(a)&&isFinite(g))note(pr,a>=g?'Goal met':`${fmt(g-a)} g to go`)}
  if(dueT){let late=0;try{late=db.entries.filter(e=>openTR(e)&&e.due&&dayDiff(e.due)<0).length}catch(e){}note(dueT,late?`${late} overdue`:'Nothing overdue',late?'late':'');const i=dueT.querySelector('.ic');if(i)i.remove()}
  const kpi=H('div','neon-kpi');
  [kc,pr,big,dueT].filter(Boolean).forEach(t=>{t.className='neon-k';t.insertAdjacentHTML('beforeend',`<i class="neon-ar">${ARW}</i>`);kpi.append(t)});
  wp.append(kpi);
  if(tri.length){const three=H('div','neon-tri');tri.forEach(t=>{t.className='neon-f';three.append(t)});wp.append(three)}
  /* the black panel */
  const bp=H('div','neon-bp'),bh=H('div','neon-bh'),nx=bento.querySelector('.sgt.nx'),lhs=H('div','neon-bt','<span class="neon-bl">Next</span>');
  if(nx){nx.className='neon-nx';lhs.append(nx)}else lhs.append(H('div','neon-nx','<b>Nothing scheduled</b>The rest of today is yours'));
  bh.append(lhs,H('button','neon-go',ARW));bh.lastChild.dataset.goto='plan';bh.lastChild.setAttribute('aria-label','Open the schedule');bp.append(bh);
  if(wkBars){const c=H('button','neon-wkc');c.dataset.goto='work:task';c.setAttribute('aria-label','Open what is due this week');
    wkBars.querySelectorAll('.bar').forEach(b=>{const h=parseFloat(b.style.height)||3;b.style.setProperty('--h',(h<=3?.07:Math.max(.2,h/30)).toFixed(3));if(h<=3)b.parentNode.classList.add('z')});
    c.append(wkBars,H('span','neon-cap','Open tasks and reminders by day, starting today'));bp.append(c);const inn=big&&big.querySelector('.sgin');if(inn)inn.remove()}
  const acts=bento.querySelector('.sgacts');if(acts)bp.append(acts);
  wp.after(bp);bento.hidden=true;
  const bk=el.querySelector(':scope>.banner');if(bk)bp.after(bk)}

/* the deadline that comes first is the white tile */
function neonDeadlines(el){const ds=[...el.querySelectorAll('.dls>.dl[data-cdue]')];if(!ds.length)return;
  let first=ds[0];ds.forEach(d=>{if(+d.dataset.cdue<+first.dataset.cdue)first=d});first.classList.add('neon-hot');
  ds.forEach(d=>d.insertAdjacentHTML('beforeend',`<i class="neon-ar">${ARW}</i>`))}

/* ---------- chrome: where the bar is, and whether it sits on the white panel ---------- */
let neonObs=null;
function neonOver(){try{const R=document.documentElement,wp=document.querySelector('#view .neon-wp'),t=document.getElementById('top');
  R.classList.toggle('neon-over',!wp||!t||wp.getBoundingClientRect().bottom<t.getBoundingClientRect().bottom+30)}catch(e){}}
/* the selected tab is a white tile that slides; no overshoot */
if(!window.__neonInd){window.__neonInd=1;const _m=moveInd;moveInd=function(instant){
  if(!dzIs(ID)||RAIL())return _m.apply(this,arguments);
  const ind=document.getElementById('ind'),from=ind&&ind.dataset.x!==undefined?Number(ind.dataset.x):null,r=_m.apply(this,arguments);
  try{const to=Number(ind.dataset.x);ind.getAnimations().forEach(a=>a.cancel());
    if(!instant&&!noMotion()&&from!==null&&from!==to)ind.animate([{transform:`translateX(${from}px)`},{transform:`translateX(${to}px)`}],{duration:280,easing:OUT})}catch(e){}
  return r}}

DESIGNS.neon={name:'Neon',note:'A raised panel of figures, a black panel, one green',chrome:'#000000',sw:['#000000','#161616','#2FEA6C','#FFFFFF'],
  enter(){const R=document.documentElement;R.classList.add('neon-on');
    try{SC.addEventListener('scroll',neonOver,{passive:true})}catch(e){}
    try{neonObs=new MutationObserver(()=>neonOver());neonObs.observe(document.getElementById('view'),{childList:true})}catch(e){}
    neonOver()},
  leave(){const R=document.documentElement;R.classList.remove('neon-on','neon-over');
    try{SC.removeEventListener('scroll',neonOver)}catch(e){}
    try{if(neonObs)neonObs.disconnect()}catch(e){}neonObs=null;
    try{const sh=document.querySelector('.sheet');if(sh)[...sh.classList].forEach(c=>{if(c.startsWith('neon-'))sh.classList.remove(c)});
      document.querySelectorAll('.sheet .neon-2l').forEach(n=>n.classList.remove('neon-2l'))}catch(e){}},
  scene(k){
    if(k==='today')return dzScene(k,'');
    let fg='',ch='';
    try{fg=`<div class="neon-fig">${neonFigs(k).map(([v,l,i])=>`<span class="neon-fg"><b>${I(i)}<span>${esc(String(v))}</span></b><small>${esc(l)}</small></span>`).join('')}</div>`}catch(e){console.error(e)}
    try{ch=k==='mind'?neonRadar():neonBars(neonSeries(k))}catch(e){console.error(e)}
    return dzScene(k,fg+ch)},
  pane(k,el){if(el.dataset.neon)return;el.dataset.neon=k;
    try{if(k==='today')neonToday(el)}catch(e){console.error(e)}
    try{neonDeadlines(el)}catch(e){console.error(e)}
    requestAnimationFrame(neonOver)},
  sheet(el){try{[...el.classList].forEach(c=>{if(c.startsWith('neon-'))el.classList.remove(c)});
    const b=el.querySelector('#sheetBody');if(!b)return;
    el.classList.add(b.querySelector('.ad-top')?'neon-add':b.querySelector('#entryForm')?'neon-form':b.querySelector('#cafB')?'neon-caf':'neon-plain');
    /* "New reminder" is set in two lines, like the screen titles */
    const h=b.querySelector('.sh-h h3');if(h&&h.firstChild&&h.firstChild.nodeType===3&&/\S\s+$/.test(h.firstChild.nodeValue)&&h.querySelector('em'))h.classList.add('neon-2l');
    if(!noMotion()){const kids=[...(b.querySelector('#entryForm')||b).children].slice(0,9);
      kids.forEach((n,i)=>{try{n.getAnimations().forEach(a=>a.cancel());n.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:300,delay:90+i*32,easing:OUT,fill:'backwards'})}catch(e){}})}}catch(e){console.error(e)}},
  arrive(v,from,delay,light){const A=(n,k,o)=>{try{if(!n)return null;n.getAnimations().forEach(a=>{if(a.id==='neon')a.cancel()});const a=n.animate(k,o);a.id='neon';return a}catch(e){return null}},d0=delay||0;
    const up=(n,i,dy)=>A(n,[{opacity:0,transform:`translateY(${dy||22}px)`},{opacity:1,transform:'none'}],{duration:340,delay:d0+i*36,easing:OUT,fill:'backwards'});
    const wp=v.querySelector(':scope>.neon-wp'),bp=v.querySelector(':scope>.neon-bp');
    if(wp){A(wp,[{opacity:0},{opacity:1}],{duration:200,delay:d0,easing:OUT,fill:'backwards'});
      wp.querySelectorAll('.sghd,.neon-k,.neon-tri').forEach((n,i)=>up(n,i,14));
      A(bp,[{transform:'translateY(72px)'},{transform:'none'}],{duration:420,delay:d0+60,easing:OUT,fill:'backwards'});
      wp.querySelectorAll('.neon-k .n,.neon-f .n').forEach(n=>neonCount(n,520,d0+80))}
    v.querySelectorAll('.sgscene .neon-fg').forEach((n,i)=>{up(n,i,12);const b=n.querySelector('b span');if(b)neonCount(b,480,d0+60)});
    /* the bars rise from the floor of the chart, one after another */
    v.querySelectorAll('.neon-bars>i>b,.neon-wkc .bar').forEach((b,i)=>A(b,[{transform:'translateY(100%)',opacity:0},{transform:'none',opacity:1}],{duration:420,delay:d0+100+i*38,easing:OUT,fill:'backwards'}));
    A(v.querySelector('.neon-area'),[{opacity:0},{opacity:1}],{duration:420,delay:d0+260,easing:OUT,fill:'backwards'});
    A(v.querySelector('.neon-rdp'),[{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'none'}],{duration:420,delay:d0+120,easing:OUT,fill:'backwards'});
    const rest=[...v.children].filter(n=>!n.matches('.neon-wp,.neon-bp,.sgscene,.sgcap,[hidden]')&&n.offsetParent&&n.getBoundingClientRect().top<innerHeight).slice(0,light?3:5);
    rest.forEach((n,i)=>up(n,i+3));
    v.querySelectorAll('.sgbar i').forEach(b=>A(b,[{transform:'scaleX(0)'},{transform:'none'}],{duration:480,delay:d0+220,easing:OUT,fill:'backwards'}));
    return true},
  /* the opening: seven bars rise out of the black, the date is set above them, then the white panel comes down and the
     bars sink behind the black one, which leaves the screen exactly as Home is laid out */
  intro(el,api){const W=api.W,Hh=api.H,A=api.A,N=7,gap=10,bw=Math.floor((W-48-gap*(N-1))/N),hs=[.34,.52,.42,.7,.56,.86,.62],d=new Date(),at=y=>`translateY(${Math.round(y)}px)`;
    const wpEl=document.querySelector('#view .neon-wp'),cut=wpEl?Math.max(160,Math.min(Hh-120,wpEl.getBoundingClientRect().bottom-28)):0;
    el.innerHTML=`<div class="neon-xb">${hs.map((h,i)=>`<i class="${i===5?'w':''}" style="left:${24+i*(bw+gap)}px;width:${bw}px;height:${Math.round(Hh*.62*h)}px"></i>`).join('')}</div>
      <div class="neon-xt"><b>${esc(d.toLocaleDateString('en-US',{weekday:'long'}))}</b><span>${d.getDate()} ${esc(d.toLocaleDateString('en-US',{month:'long'}))}</span></div>
      ${cut?`<div class="neon-xw" style="height:${Math.round(cut+28)}px"></div><div class="neon-xk" style="top:${Math.round(cut)}px"></div>`:''}`;
    const cols=[...el.querySelectorAll('.neon-xb i')],tx=el.querySelector('.neon-xt'),xw=el.querySelector('.neon-xw'),xk=el.querySelector('.neon-xk'),T=1120;
    cols.forEach((c,i)=>A(c,[{transform:at(Hh*.7)},{transform:'none'}],{duration:520,delay:80+i*55,easing:OUT,fill:'both'}));
    [...tx.children].forEach((n,i)=>A(n,[{opacity:0,transform:at(16)},{opacity:1,transform:'none'}],{duration:360,delay:420+i*80,easing:OUT,fill:'both'}));
    if(xw){A(xw,[{transform:'translateY(-102%)'},{transform:'none'}],{duration:460,delay:T,easing:IO,fill:'both'});
      A(xk,[{transform:at(Hh-cut+10)},{transform:'none'}],{duration:460,delay:T+40,easing:IO,fill:'both'})}
    A(tx,[{opacity:1},{opacity:0}],{duration:200,delay:T,fill:'forwards'});
    cols.forEach((c,i)=>A(c,[{transform:'none'},{transform:at(Hh*.7)}],{duration:380,delay:T+i*24,easing:IO,fill:'forwards'}));
    setTimeout(()=>{if(!el.isConnected)return;api.reveal(0);A(el,[{opacity:1},{opacity:0}],{duration:240,easing:OUT,fill:'forwards'})},T+500);
    return T+760}
};

(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-neon">
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600&display=swap');
${S}{
  --bg:#000000; --surface:#131313; --surface2:#1F1F1F; --line:rgb(255 255 255 / .10); --ink:#FFFFFF; --ink2:#E6E8E6; --muted:#A3A8A4;
  --accent:#2FEA6C; --accent-ink:#00140A; --hot:#FF4B2B; --hot-ink:#1A0500; --hot-t:#FF7658;
  --paper:#131313; --paper-ink:#FFFFFF; --paper-sub:#A3A8A4; --paper-2:#1F1F1F; --paper-line:rgb(255 255 255 / .10);
  --ptile:#1F1F1F; --ptile-ink:#FFFFFF; --ptile-sub:#A3A8A4;
  --bar:#0B0B0B; --bar-ink:#A3A8A4; --late:#FF7658; --soon:#E6E8E6; --good:#2FEA6C;
  --sgf:'Outfit',-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text','Helvetica Neue',system-ui,'Segoe UI',Roboto,sans-serif;
   --r-s:12px; --r-xs:8px;
  --edge:inset 0 0 0 1px rgb(255 255 255 / .09); --edge2:inset 0 1px 0 rgb(255 255 255 / .10),inset 0 0 0 1px rgb(255 255 255 / .07);
  --dz-c1:#2FEA6C; --dz-c2:#FFFFFF;
  color-scheme:dark;
  --serif:var(--sgf); --ui:var(--sgf); --mono:var(--sgf); --dot:var(--sgf);
  --sage:var(--paper); --sage-ink:var(--paper-ink); --sage-soft:var(--paper-2);
  --hi:transparent; --shadow:none; --card-shadow:none;
  --pf1:var(--surface); --pf2:var(--surface); --pin:var(--surface2); --pin2:var(--surface2); --pedge:transparent; --pedge2:transparent;
  --sh0:#000; --sh1:#000; --sh2:#000; --sh3:#000;
  --spring:${OUT}; --out:${OUT}; --ease-out:${OUT};
  --glass-blur:0; --glass-tint:100;
}
/* ---------- page and first paint ---------- */
${S},${S} body{background:#000!important}
${S} #boot0{background:#000!important;color:#000!important}
${S} #splashBg,${S} #ix3.ix5{background:#000!important}
${S} body::before{background:transparent!important}
${S} #sgx.dzx{background:#000}
${S} body{font-weight:400;color:#fff}

/* ---------- type: thin geometric numerals, two text weights ---------- */
${S} :is(.num,.big,.wnum,.tile b,.stat .v,.ts-grid b,.ts-c b,.macros b,.hero-stats b,.hstat b,.cd-n,.tv b,.buseta b,.jt b,.jst b,.sgt .n,.dl .cd-l span,.dl .cd-l small){font-weight:300!important;letter-spacing:-.03em!important;font-variant-numeric:tabular-nums}
${S} h2,${S} :is(#top,#view) h2{font:400 22px/1.2 var(--sgf);letter-spacing:-.025em;color:#fff}
${S} h3,${S} #sheetBody h3{font:400 24px/1.15 var(--sgf);letter-spacing:-.03em}
${S} .card h4,${S} h4{font:500 16px/1.25 var(--sgf);letter-spacing:-.015em}
${S} .rt,${S} ul.rml>li.rmd .rt,${S} .dl-t,${S} .habit b,${S} .sheet .navrow .t,${S} .dzn b,${S} .dzo b,${S} .mot b{font-weight:500}
${S} :is(.av,.badge,.caf-gh,.lvt,.cg-as,.toast.act button){font-weight:600!important}
${S} .cg-m text,${S} .cg-tl{font-weight:600}
${V} .cap,${S} .sheet .cap{font:400 12.5px/1.3 var(--sgf)!important}

/* ---------- top bar: a two-line title between round buttons ---------- */
${S} #top,${S}.sg-over #top,${S} #top.float{margin:0 -16px;padding:8px 16px;min-height:60px;gap:8px;border-radius:0;background:#000!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;box-shadow:0 -30px 0 30px #000!important;transition:background-color .18s,border-radius .18s}
${S}[data-ltab="today"]:not(.neon-over) #top{background:#161616!important;border-radius:var(--r-xl) var(--r-xl) 0 0;box-shadow:inset 0 1px 0 rgb(255 255 255 / .09),0 -30px 0 30px #000!important}
${S} #top .ib,${S}:not(.sg-over) #top .ib{width:44px;height:44px;border-radius:50%;background:#151515;color:#fff;box-shadow:var(--edge)!important}
${S}[data-ltab="today"]:not(.neon-over) #top .ib{background:#2A2A2A;color:#fff;box-shadow:none!important}
${S} #top .av,${S}:not(.sg-over) #top .av{width:44px;height:44px;background:#fff;color:#000;font:600 14px var(--sgf)}
${S}[data-ltab="today"]:not(.neon-over) #top .av{background:#fff;color:#000}
${S} #top .badge,${S}:not(.sg-over) #top .badge{background:#fff;color:#000;box-shadow:0 0 0 2px #000!important;font:600 11px/18px var(--sgf)!important}
${S}[data-ltab="today"]:not(.neon-over) #top .badge{background:#fff;color:#000;box-shadow:0 0 0 2px #161616!important}
${S}[data-ltab="today"] #top .hello{visibility:hidden;flex:1}
${S}[data-ltab]:not([data-ltab="today"]) #top .hello{display:flex;flex-direction:column;justify-content:center;flex:1;min-width:0;margin:0 4px 0 6px}
${S}[data-ltab]:not([data-ltab="today"]) #top .hello>*{grid-area:auto}
${S}[data-ltab]:not([data-ltab="today"]) #top .hello h1,${S}.sg-over[data-ltab]:not([data-ltab="today"]) #top .hello h1,${S} #top.float .hello h1{opacity:1;transform:none;font:400 21px/1.14 var(--sgf)!important;letter-spacing:-.025em;color:#fff!important;margin:0}
${S}[data-ltab]:not([data-ltab="today"]) #top .hello .cap,${S}.sg-over[data-ltab]:not([data-ltab="today"]) #top .hello .cap,${S} #top.float .hello .cap{order:2;opacity:1;height:auto;margin:0;overflow:visible;font:400 21px/1.14 var(--sgf)!important;letter-spacing:-.025em;color:#8D928E!important}
${S}[data-ltab]:not([data-ltab="today"]) #top #searchBtn{order:-1}

/* ---------- scenes: figures and a chart, no picture ---------- */
${V} .sgscene.dz{height:auto!important;margin:0!important;padding:0;background:transparent!important;overflow:visible;contain:none;border-radius:0}
${V} .sgcap{display:none}
${V} .sgscene .sghd{animation:none!important;opacity:1!important;translate:none}
${V} .sgscene:not([data-k="today"]) .sghd{display:none}
${S} .neon-fig{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;padding:12px 4px 0}
${S} .neon-fg{display:grid;gap:4px;min-width:0}
${S} .neon-fg b{display:flex;align-items:center;gap:6px;font:400 20px/1.1 var(--sgf);letter-spacing:-.02em;color:#fff;font-variant-numeric:tabular-nums;white-space:nowrap}
${S} .neon-fg b svg{width:14px;height:14px;flex:none;color:#A3A8A4;stroke-width:1.6}
${S} .neon-fg small{font:400 12px/1.2 var(--sgf);color:#A3A8A4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} .neon-ch{position:relative;height:176px;margin:20px 0 0}
${S} .neon-area{position:absolute;left:0;right:0;top:0;width:100%;height:152px}
${S} .neon-area .f{fill:#161616}
${S} .neon-area .s{fill:none;stroke:rgb(255 255 255 / .34);stroke-width:1;vector-effect:non-scaling-stroke}
${S} .neon-bars{position:absolute;left:0;right:0;top:0;height:152px;display:flex;align-items:flex-end;gap:8px;overflow:hidden}
${S} .neon-bars>i{flex:1 1 0;min-width:0;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:6px}
${S} .neon-bars>i>b{display:block;width:100%;max-width:40px;height:calc(var(--h) * 124px);border-radius:var(--r-pill);background:linear-gradient(180deg,#2FEA6C 0,#2FEA6C 36%,rgb(47 234 108 / .2) 100%)}
${S} .neon-bars>i.w>b{background:linear-gradient(180deg,#FFFFFF 0,#FFFFFF 36%,rgb(255 255 255 / .2) 100%)}
${S} .neon-bars>i.z>b{background:#1F1F1F}
${S} .neon-bars>i>s{text-decoration:none;font:400 12px/1 var(--sgf);color:#A3A8A4;font-variant-numeric:tabular-nums}
${S} .neon-bars>i.w>s{color:#fff}
${S} .neon-lb{position:absolute;left:0;right:0;bottom:0;display:flex;gap:8px}
${S} .neon-lb span{flex:1 1 0;text-align:center;font:400 12px/1 var(--sgf);color:#8D928E}
${S} .neon-lb span.on{color:#fff}
${S} .neon-ch.e{height:120px}${S} .neon-ch.e .neon-area,${S} .neon-ch.e .neon-bars{height:96px}${S} .neon-ch.e .neon-bars>i>b{height:calc(var(--h) * 80px)}
${S} .neon-cap{display:block;margin:10px 0 0;font:400 12px/1.3 var(--sgf);color:#8D928E;text-align:left}
${S} .neon-rdw{height:208px;margin-top:12px}
${S} .neon-rd{display:block;width:100%;height:100%;overflow:visible}
${S} .neon-rd .r{fill:none;stroke:rgb(255 255 255 / .12);stroke-width:1}
${S} .neon-rd .p{fill:rgb(47 234 108 / .18);stroke:#2FEA6C;stroke-width:1.4;stroke-linejoin:round}
${S} .neon-rd circle{fill:#2FEA6C}
${S} .neon-rd circle.t{fill:#fff}
${S} .neon-rd text{font:400 12px var(--sgf);fill:#A3A8A4}
${S} .neon-rd text .v{fill:#fff}
${S} .neon-rdp{transform-origin:179px 104px;transform-box:view-box}

/* ---------- Today: the white panel ---------- */
${S} .neon-wp{position:relative;margin:0 -16px;padding:4px 16px 48px;background:#161616;color:#fff;box-shadow:inset 0 1px 0 rgb(255 255 255 / .09)}
${V} .neon-wp .sghd{position:static;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:start;gap:12px;padding:8px 4px 0}
${V} .neon-wp .sghd .sgl>i{font:300 clamp(34px,10.4vw,42px)/1.06 var(--sgf);letter-spacing:-.035em;color:#FFFFFF;text-shadow:none}
${V} .neon-wp .sghd .sgl.sg2>i{color:#8D928E}
${V} .neon-wp .sgpill{position:relative;display:grid;place-items:center;width:48px;height:48px;margin:2px 0 0;padding:0;border-radius:50%;background:#fff ${AR('000')} center/22px no-repeat;color:transparent;font-size:0;box-shadow:none}
${V} .neon-wp .sgpill b{position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;padding:0 5px;border-radius:var(--r-pill);background:var(--hot);color:var(--hot-ink);font:600 12px/20px var(--sgf);box-shadow:0 0 0 2px #161616}
${S} .neon-kpi{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:20px;margin-top:20px}
${S} .neon-k{position:relative;display:flex;flex-direction:column;align-items:stretch;min-width:0;padding:14px 4px 16px;text-align:left;color:#FFFFFF;box-shadow:inset 0 1px 0 rgb(255 255 255 / .10);border-radius:0;background:none;transition:opacity .12s}
${S} .neon-k .l{order:-1;display:block;padding-right:22px;font:500 13.5px/1.2 var(--sgf);color:#FFFFFF;white-space:nowrap}
${S} .neon-k .neon-ar{position:absolute;right:2px;top:12px;width:18px;height:18px;color:#FFFFFF}
${S} .neon-as{display:block;width:100%;height:100%}
${S} .neon-ar{display:block;transition:transform .14s ${OUT}}
${S} :active>.neon-ar,${S} .neon-go:active .neon-as{transform:translate(2px,-2px)}
${S} .neon-k .n{display:block;margin-top:10px;font:300 38px/1 var(--sgf);letter-spacing:-.035em;color:#FFFFFF;font-variant-numeric:tabular-nums;white-space:nowrap}
${S} .neon-k .n small{margin-left:6px;font:400 14px var(--sgf);letter-spacing:0;color:#A3A8A4}
${S} .neon-k .neon-note{display:block;margin-top:6px;font:400 12.5px/1.3 var(--sgf);color:#A3A8A4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} .neon-k .neon-note small{font:inherit;color:inherit;margin-right:4px}
${S} .neon-k .neon-note.late{color:#FF7658;font-weight:600}
${S} .neon-k .sgbar{display:block;height:3px;margin-top:10px;border-radius:var(--r-pill);background:#2E2E2E;overflow:hidden}
${S} .neon-k .sgbar i{display:block;height:100%;border-radius:var(--r-pill);background:#FFFFFF;transform-origin:left}
${S} .neon-k:active{opacity:.6}
${S} .neon-tri{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;padding:14px 4px 0;box-shadow:inset 0 1px 0 rgb(255 255 255 / .10)}
${S} .neon-f{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-areas:"i n" "l l";align-items:center;column-gap:6px;row-gap:4px;min-height:44px;text-align:left;color:#FFFFFF;background:none;transition:opacity .12s}
${S} .neon-f:active{opacity:.6}
${S} .neon-f .ic{grid-area:i;display:block;width:14px;height:14px;color:#A3A8A4}
${S} .neon-f .ic svg{display:block;width:14px;height:14px}
${S} .neon-f .n{grid-area:n;font:400 18px/1.1 var(--sgf);letter-spacing:-.02em;font-variant-numeric:tabular-nums}
${S} .neon-f .l{grid-area:l;font:400 12px/1.2 var(--sgf);color:#A3A8A4}
/* ---------- Today: the black panel ---------- */
${S} .neon-bp{position:relative;z-index:1;margin:-28px -16px 0;padding:22px 16px 0;background:#000;border-radius:var(--r-xl) var(--r-xl) 0 0}
${S} .neon-bh{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:12px;padding:0 4px}
${S} .neon-bl{display:block;font:400 12.5px/1.2 var(--sgf);color:#A3A8A4}
${S} .neon-nx{margin-top:4px;font:400 13px/1.3 var(--sgf);color:#A3A8A4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} .neon-nx svg{display:none}
${S} .neon-nx b{display:block;font:400 22px/1.18 var(--sgf);letter-spacing:-.025em;color:#fff;overflow:hidden;text-overflow:ellipsis}
${S} .neon-go{display:grid;place-items:center;flex:none;width:48px;height:48px;border-radius:50%;background:#fff;color:#000;transition:transform .12s ${OUT}}
${S} .neon-go .neon-as{width:22px;height:22px;transition:transform .14s ${OUT}}
${S} .neon-go:active{transform:scale(.94)}
${S} .neon-wkc{display:block;width:100%;margin-top:20px;text-align:left;background:none;color:inherit}
${S} .neon-wkc .sgwk{display:flex;align-items:flex-end;gap:8px;height:128px;width:100%;margin:0;overflow:hidden}
${S} .neon-wkc .sgwk .d{flex:1 1 0;min-width:0;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:8px}
${S} .neon-wkc .sgwk .bar{display:block;width:100%;max-width:40px;height:calc(var(--h) * 100px)!important;border-radius:var(--r-pill);background:linear-gradient(180deg,#2FEA6C 0,#2FEA6C 36%,rgb(47 234 108 / .2) 100%)}
${S} .neon-wkc .sgwk .d.on .bar{background:linear-gradient(180deg,#FFFFFF 0,#FFFFFF 36%,rgb(255 255 255 / .2) 100%)}
${S} .neon-wkc .sgwk .d.z .bar{background:#1F1F1F}
${S} .neon-wkc .sgwk .lb{font:400 12px/1 var(--sgf);color:#8D928E}
${S} .neon-wkc .sgwk .d.on .lb{color:#fff}
${S} .neon-wkc:active .sgwk{opacity:.7}
${V} .neon-bp .sgacts{display:grid;grid-template-columns:1.35fr 1fr 1fr;gap:8px;margin:20px 0 0}
${V} .neon-bp .sgacts .pill{height:52px;min-width:0;padding:0 10px;gap:6px;border-radius:var(--r-pill);font:500 14.5px var(--sgf);background:transparent!important;color:#fff!important;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .22)!important}
${V} .neon-bp .sgacts .pill.light{background:#fff!important;color:#000!important;box-shadow:none!important}
${V} .neon-bp .sgacts .pill svg{width:16px;height:16px;flex:none}

/* ---------- surfaces: one step up from black, a hairline, nothing else ---------- */
${V} :is(.card-s,.tile,.habit,.stat,.hstat,.gcard,.dl,.mot,.banner,.empty,.wcard,.heat){background:#131313!important;border:0!important;border-radius:var(--r-lg)!important;box-shadow:var(--edge)!important}
${V} .card-s :is(.card-s,.habit,.tile,.stat,.ts-tile,.hstat,.tchip,.empty,.tcard),${V} .sec[data-shade] .card-s :is(.card-s,.habit,.stat,.ts-tile,.hstat,.tchip){background:#1F1F1F!important;border-radius:var(--r-md)!important;box-shadow:none!important}
${V} .sec{margin-top:36px}
${V} .sec-h{min-height:44px;margin-bottom:8px;padding:0 4px}
${V} .sec-h .cap{font:400 13px var(--sgf)!important;color:#A3A8A4}
${V} .pane>.banner,${S} #sampleBar{display:flex;align-items:center;gap:12px;margin:16px 0 0;padding:12px 12px 12px 16px;border-radius:var(--r-lg)!important;background:#131313;color:#E6E8E6;box-shadow:var(--edge);font:400 13.5px/1.35 var(--sgf)}
${S} #sampleBar{margin:12px 0 0;border-radius:var(--r-lg)!important;box-shadow:var(--edge);background:#131313;padding:8px 8px 8px 16px}
${S}[data-ltab="today"]:not(.neon-over) #sampleBar{background:#232323;color:#E6E8E6}
${S} .banner button{flex:none;min-height:44px;padding:0 16px;border-radius:var(--r-pill);background:#fff;color:#000;font:500 13.5px var(--sgf);box-shadow:none}
${S} .banner button.bkx{width:44px;padding:0;background:transparent;color:#A3A8A4;box-shadow:var(--edge)}
${S}[data-ltab="today"]:not(.neon-over) #sampleBar button{background:#fff;color:#000}
${V} .mot{margin-top:16px;padding:12px 16px}
${S} .mot .mi{background:#1F1F1F;color:#fff}
${V} p.small,${V} .small,${V} .hint{color:#A3A8A4}

/* section links: words, then the arrow in its circle when they lead somewhere */
${S} .link{height:44px;padding:0 14px;border-radius:var(--r-pill);background:transparent;color:#fff;font:500 13.5px var(--sgf);box-shadow:inset 0 0 0 1px rgb(255 255 255 / .2)!important}
${V} .sec-h .link[data-goto]{padding:0 0 0 4px;gap:10px;box-shadow:none!important}
${V} .sec-h .link[data-goto]::after{content:"";flex:none;width:36px;height:36px;border-radius:50%;background:#fff ${AR('000')} center/18px no-repeat;transition:transform .14s ${OUT}}
${V} .sec-h .link[data-goto]:active::after{transform:translate(2px,-2px)}

/* ---------- rows ---------- */
${V} ul.list,${V} ul.list.card-s,${V} ul.list.rml{display:block;padding:0!important;background:transparent!important;border-radius:0!important;box-shadow:none!important;overflow:visible}
${V} li.row,${V} ul.rml>li.row.rmd{position:relative;display:flex;align-items:center;gap:12px;min-height:64px;padding:10px 4px!important;background:transparent!important;border-radius:0!important;box-shadow:none!important;border:0!important}
${V} li.row+li.row,${V} ul.rml>li.row.rmd+li.row.rmd{box-shadow:inset 0 1px 0 rgb(255 255 255 / .10)!important}
${V} li.row .rm-b{display:none!important}
${V} li.row .chk{order:-1;flex:none;margin:0}
${V} li.row .rowbtn{flex:1;min-width:0;text-align:left}
${V} li.row .rt{display:block;font:500 15.5px/1.3 var(--sgf);letter-spacing:-.01em;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${V} li.row .rs{font:400 13px/1.35 var(--sgf);color:#A3A8A4}
${V} li.row .rm-m{display:flex;align-items:center;gap:8px;margin-top:3px;font:400 13px/1.25 var(--sgf);color:#A3A8A4}
${V} li.row .rm-m span{color:#A3A8A4}
${V} li.row.done .rt{color:#8D928E;text-decoration:line-through}
${S} .meta,${S} .delta,${S} .tag{padding:0;background:transparent;border-radius:0;font:400 13px var(--sgf);color:#A3A8A4}
${V} .delta{padding:4px 10px;border-radius:var(--r-pill);background:#1F1F1F;color:#fff}
${S} .chk i{width:28px;height:28px;border-radius:50%;border:1.5px solid rgb(255 255 255 / .42)!important;color:transparent;transition:transform .14s ${OUT},background-color .14s,border-color .14s}
${S} .chk:active i{transform:scale(.84)}
${S} .chk.on i{background:var(--accent);border-color:var(--accent)!important;color:var(--accent-ink)}
/* ---------- urgency: Urgent is a solid hot tile, High carries the hot mark, late is said in the hot colour, the rest is quiet ---------- */
${V} li.row.lvr.lv-Urgent,${V} ul.rml>li.row.rmd.lv-Urgent{margin:8px 0;padding:14px 14px 14px 12px!important;min-height:72px;background:var(--hot)!important;border-radius:var(--r-lg)!important;box-shadow:none!important}
${V} li.row.lv-Urgent+li.row,${V} ul.rml>li.row.rmd.lv-Urgent+li.row.rmd{box-shadow:none!important}
${V} li.row.lv-Urgent .rt{color:var(--hot-ink)!important;font-weight:600;font-size:16.5px;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
${V} li.row.lv-Urgent .rs,${V} li.row.lv-Urgent .rm-m,${V} li.row.lv-Urgent .rm-m span,${V} li.row.lv-Urgent .meta{color:var(--hot-ink)!important;font-weight:500}
${V} li.row.lv-Urgent .rm-m span.late,${V} li.row.lv-Urgent .meta.late{font-weight:600}
${V} li.row.lv-Urgent :is(.rm-m b.lvt,.lvt){padding:3px 10px;border-radius:var(--r-pill);background:var(--hot-ink)!important;color:#FF9A82!important;font:600 12px/1.2 var(--sgf)!important}
${V} li.row.lv-Urgent .chk i{border-color:var(--hot-ink)!important;border-width:2px!important}
${V} li.row.lv-Urgent.done{background:#131313!important}
${V} li.row.lv-High .rt{font-weight:600}
${V} li.row.lv-High .rt::before{content:"";display:inline-block;width:8px;height:8px;margin:0 8px 2px 0;border-radius:50%;background:var(--hot);vertical-align:middle}
${V} li.row.lv-High :is(.rm-m b.lvt,.lvt){color:var(--hot-t)!important;font:600 13px/1.25 var(--sgf)!important;background:none;padding:0}
${V} li.row.lv-High .chk i{border-color:var(--hot-t)!important}
${V} li.row.lv-Low .rt{color:#A3A8A4;opacity:1}
${V} li.row.lv-Low :is(.rm-m b.lvt,.lvt),${V} li.row.lv-Normal :is(.rm-m b.lvt,.lvt){color:#8D928E!important;font:400 13px/1.25 var(--sgf)!important}
${V} li.row .lvt .lvb{display:none}
${V} li.row:not(.lv-Urgent) :is(.rm-m span.late,.meta.late),${V} .late{color:var(--hot-t)!important;font-weight:600}
${V} li.row:not(.lv-Urgent) .rm-m span.tdy,${V} li.row .meta.soon{color:#fff!important}
${S} .swl button{font:500 11px var(--sgf);color:#fff}
${S} .swl .sw-Urgent{background:var(--hot);color:var(--hot-ink)}${S} .swl .sw-High{background:#7A2412}${S} .swl .sw-Normal{background:#2A2A2A}${S} .swl .sw-Low{background:#1A1A1A}

/* ---------- deadlines: small tiles, the first one white ---------- */
${V} .dls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
${V} .dl,${V} .dls .dl{position:relative;padding:16px!important;border-radius:var(--r-lg)!important;min-width:0;--u:#fff!important;transition:transform .12s ${OUT}}
${V} .dl:active{transform:scale(.97)}
${V} .dl .neon-ar{position:absolute;right:14px;top:14px;width:18px;height:18px;color:#A3A8A4}
${V} .dl .cd-l span{font:300 30px/1 var(--sgf)!important}
${V} .dl .cd-l small{font:300 16px/1 var(--sgf)!important;color:#A3A8A4}
${V} .dl-t{margin-top:10px;font:500 14.5px/1.25 var(--sgf);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${V} .dl-s{font:400 12.5px/1.3 var(--sgf);color:#A3A8A4}
${V} .dl-bar{height:3px;background:#2A2A2A;border-radius:var(--r-pill)}
${V} .dl-bar i{background:#fff!important;border-radius:var(--r-pill)}
${V} .dl.neon-hot{background:#fff!important;color:#050505;box-shadow:none!important;--u:#050505!important}
${V} .dl.neon-hot :is(.cd-l,.cd-l span,.dl-t,.neon-ar){color:#050505!important}
${V} .dl.neon-hot :is(.cd-l small,.dl-s){color:#4C524E!important}
${V} .dl.neon-hot .dl-bar{background:#E3E6E3}
${V} .dl.neon-hot .dl-bar i{background:#050505!important}

/* ---------- sub-sections: a grid of small tiles, the chosen one white ---------- */
${V} .pane>.chips[role="tablist"]{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:20px 0 0!important;padding:0!important;overflow:visible;-webkit-mask:none!important;mask:none!important}
${V} .pane>.chips[role="tablist"] .chip{position:relative;display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;height:68px;min-width:0;padding:10px 12px 11px;border-radius:var(--r-md);background:#131313;color:#fff;font:500 14px/1.1 var(--sgf);box-shadow:var(--edge)!important;white-space:nowrap;transition:transform .12s ${OUT},background-color .14s,color .14s}
${V} .pane>.chips[role="tablist"] .chip::after{content:"";position:absolute;right:10px;top:10px;width:16px;height:16px;background:${AR('8D928E')} center/16px no-repeat;transition:transform .14s ${OUT}}
${V} .pane>.chips[role="tablist"] .chip .ico{width:20px;height:20px;background:none!important;color:#A3A8A4;border-radius:0}
${V} .pane>.chips[role="tablist"] .chip .ico svg{width:18px;height:18px}
${V} .pane>.chips[role="tablist"] .chip.on{background:#fff;color:#050505;box-shadow:none!important}
${V} .pane>.chips[role="tablist"] .chip.on .ico{color:#050505}
${V} .pane>.chips[role="tablist"] .chip.on::after{background-image:${AR('050505')}}
${V} .pane>.chips[role="tablist"] .chip:active{transform:scale(.96)}
${V} .pane>.chips[role="tablist"] .chip:active::after{transform:translate(2px,-2px)}
/* other chips are outlines until chosen */
${S} .chip{height:44px;border-radius:var(--r-pill);font:500 14px var(--sgf)}
${S} .chip:not(.on):not([aria-pressed="true"]),${V} .card-s .chip:not(.on):not([aria-pressed="true"]){background:transparent;color:#fff;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .22)!important}
${S} .chip.on,${S} .chip[aria-pressed="true"],${S} .jg-chips .chip[aria-pressed="true"]{background:#fff!important;color:#050505!important;box-shadow:none!important}
${S} .chip .ico{background:transparent}
${S} .seg2{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px;padding:0;background:transparent!important;border-radius:0;box-shadow:none}
${S} .seg2 button{height:44px;border-radius:var(--r-sm);background:#131313;color:#A3A8A4;font:500 14px var(--sgf);box-shadow:var(--edge);transition:transform .12s ${OUT},background-color .14s,color .14s}
${S} .seg2 button[aria-pressed="true"]{background:#fff;color:#050505;box-shadow:none}
${S} .seg2 button:active{transform:scale(.96)}

/* ---------- the slab of each sub-section ---------- */
${V} .hero,${V} .hero[class*=" h-"],${V} .journ-hero{margin-top:12px;padding:20px;border-radius:var(--r-xl);background:#131313!important;color:#fff;box-shadow:var(--edge2);
  --muted:#A3A8A4;--ink:#fff;--ink2:#E6E8E6;--line:rgb(255 255 255 / .10);--surface2:#1F1F1F;--late:var(--hot-t)}
${V} .hero .a3d,${V} .hero .hart{display:none!important}
${V} .hero.hasw>*{max-width:none!important}
${V} .hero>.cap{font:400 13px var(--sgf)!important;color:#A3A8A4!important}
${V} .hero .big,${V} .hero[class*=" h-"] .big{margin:10px 0 8px;font:300 64px/.96 var(--sgf);letter-spacing:-.045em!important;color:#fff}
${V} .hero .lead{max-width:none;font:400 14.5px/1.4 var(--sgf);color:#A3A8A4}
${V} .hero .lead b{font-weight:500;color:#fff}
${V} .hero-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:16px;padding-top:16px;border-top:1px solid rgb(255 255 255 / .10)}
${V} .hero-stats>div{display:flex;flex-direction:column-reverse;justify-content:flex-end;gap:4px;min-width:0}
${V} .hero-stats b{font:400 20px/1.1 var(--sgf)!important;letter-spacing:-.02em!important;color:#fff!important;white-space:nowrap}
${V} .hero-stats .cap{color:#A3A8A4!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${V} .hero-actions{gap:8px;margin-top:16px}
${S} .pill,${S} .hero .pill{height:52px;border-radius:var(--r-pill);font:500 15px var(--sgf);transition:transform .12s ${OUT}}
${S} .pill:active,${S} .primary:active,${S} .secondary:active,${S} .link:active,${S} .ib:active,${S} .av:active{transform:scale(.96)}
${V} .hero .pill.light,${V} .hero[class*=" h-"]:not(.h-today) .pill.light{background:#fff!important;color:#050505!important}
${V} .hero .pill.light *{color:#050505!important}
${V} .hero .pill.glassy{background:transparent!important;color:#fff!important;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .22)!important}
${V} .hero-actions .pill.light:only-child{justify-content:flex-start;padding:0 6px 0 20px;gap:10px}
${V} .hero-actions .pill.light:only-child::after{content:"";flex:none;width:40px;height:40px;margin-left:auto;border-radius:50%;background:#000 ${AR('fff')} center/20px no-repeat;transition:transform .14s ${OUT}}
${V} .hero-actions .pill.light:only-child:active::after{transform:translate(2px,-2px)}

/* ---------- buttons and fields ---------- */
${S} .primary{height:56px;border-radius:var(--r-pill);background:var(--accent);color:var(--accent-ink);font:500 16px var(--sgf);transition:transform .12s ${OUT}}
${S} .secondary,${S} .sheet .ghost,${S} .sheet [data-introplay]{height:52px;border-radius:var(--r-pill);background:transparent;color:#fff;font:500 15px var(--sgf);box-shadow:inset 0 0 0 1px rgb(255 255 255 / .24);transition:transform .12s ${OUT}}
${S} input,${S} textarea,${S} select{border-radius:var(--r-md)!important;background:#1A1A1A;color:#fff;font:400 16px var(--sgf)}
${S} input:focus,${S} textarea:focus{box-shadow:inset 0 0 0 1.5px #fff}
${S} .ib{box-shadow:var(--edge)!important}
${S} .ico{background:#1F1F1F;color:#fff}
${S} .ilq{background:#1F1F1F!important;color:#fff!important}
${S} .qbar{background:#131313;box-shadow:var(--edge)}
${S} .qbar button{min-width:44px;min-height:44px;background:#fff;color:#000}
${S} .qbi{color:#A3A8A4}
${S} .jw-in button,${S} .jw-in button.secondary{background:#fff;color:#000;box-shadow:none}
${S} .jbar>i{background:var(--accent)}
${S} .sgbar i{background:#fff}
${S} .folder{border-radius:var(--r-md)!important}
${V} .folder.on,${V} .folder.card-s.on{background:#fff!important;color:#050505!important;box-shadow:none!important}
${V} .folder.on b,${V} .folder.on .cap,${V} .folder.on span{color:#050505!important}
${V} .folder.on .ico{background:#050505!important;color:#fff!important}
${V} .folder.new{border-radius:var(--r-md);box-shadow:inset 0 0 0 1px rgb(255 255 255 / .2);background:transparent;color:#fff}
${S} .a3d svg.f{filter:none}
${S} .toast{background:#fff!important;color:#050505!important;border:0;border-radius:var(--r-pill);font:500 14px var(--sgf);-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:0 0 0 1px rgb(0 0 0 / .08),0 1px 2px rgb(0 0 0 / .3),0 14px 30px -10px rgb(0 0 0 / .6)}
${S} .toast.act button{color:#0A7F3A}

/* ---------- calendar ---------- */
${S} .cal-f{gap:6px}
${S} .cal-f button{height:44px;padding:0 14px 0 12px;border-radius:var(--r-pill);background:transparent;color:#fff;font:500 13.5px var(--sgf);box-shadow:inset 0 0 0 1px rgb(255 255 255 / .2)}
${S} .cal-f button[aria-pressed="false"]{color:#8D928E;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .1)}
${S} .cal-f button[aria-pressed="false"] i{opacity:.35}
${S} .k-class{--c1:#2FEA6C}${S} .k-meeting{--c1:#FFFFFF}${S} .k-block{--c1:#8D928E}${S} .k-ext{--c1:#8D928E}
${S} .cal-f button i.k-class{background:#2FEA6C!important}${S} .cal-f button i.k-meeting{background:#FFFFFF!important}${S} .cal-f button:last-child i{background:var(--hot)!important}
${V} .wk.card-s{background:#0D0D0D!important;box-shadow:var(--edge)!important;border-radius:var(--r-lg)!important}
/* equal columns */
${S} .wk-head:has(>.wd:nth-child(7)){grid-template-columns:28px repeat(7,minmax(0,1fr))!important}
${S} .wk-cols:has(>:nth-child(7)){grid-template-columns:repeat(7,minmax(0,1fr))!important}
${S} .wk-head .wd{min-width:0}
${S} .wk-nav{width:44px;height:44px;border-radius:50%;background:transparent;color:#fff;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .2)}
${S} .wk-top b{font:400 20px/1.2 var(--sgf);letter-spacing:-.02em}
${V} .wk .blk{background:#1A1A1A!important;color:#fff!important;border-left:0;border-radius:var(--r-sm);padding:6px 8px 6px 12px;font-weight:500;box-shadow:inset 3px 0 0 var(--c1,#8D928E)!important}
${V} .wk .blk small{color:#C9CDCA}
${V} .wk .wcol.on{background:rgb(255 255 255 / .04)!important}
${S} .nowline,${S} .nowline::before{background:var(--hot)}
${S} .mgrid .mh,${S} .wk-head .wd span{font:400 12px var(--sgf);color:#8D928E}
${S} .mgrid .mc b.num,${S} .wk-head .wd b.num{font-weight:400!important;letter-spacing:-.01em!important}
${S} .mgrid .mc,${S} .wk-head .wd{border-radius:var(--r-md);box-shadow:none}
${S} .mgrid .mc{min-height:44px;min-width:44px}${V} .card-s:has(>.mgrid){padding-left:8px;padding-right:8px}
${S} .mgrid .mc.today,${S} .wk-head .wd.today{box-shadow:inset 0 0 0 1.5px #2FEA6C}
${S} .mgrid .mc.on,${S} .wk-head .wd.on{background:#fff;color:#050505;box-shadow:none}
${S} .mgrid .mc.on b,${S} .wk-head .wd.on b,${S} .wk-head .wd.on span{color:#050505!important;opacity:1}
${S} .mgrid .mc .dots i.due{background:var(--hot)}
${S} .wd i.has{background:var(--accent);color:var(--accent-ink)}
${V} .tray.card-s{background:transparent!important;box-shadow:none!important;padding:0!important}
${V} .tray .tchip{background:#131313!important;box-shadow:var(--edge)!important;border-radius:var(--r-md)!important}

/* ---------- caffeine and health colours ---------- */
${S} .cg-l{stroke:var(--dz-c1)}${S} .cg-l.hot{stroke:var(--hot)}${S} .cg-wired{fill:var(--hot)}
${S} .cg-dot{fill:var(--dz-c1)}
${S} .cg-m.rdy path{stroke:var(--dz-c1)}${S} .cg-m.rdy text{fill:var(--dz-c1)}
${S} .cg-m.bed path{stroke:var(--dz-c2)}${S} .cg-m.bed text{fill:var(--dz-c2)}
${S} .cg-z circle{fill:var(--dz-c2)}${S} .cg-z svg path{fill:var(--surface)}
${S} .cg-as{color:var(--dz-c2)}
${S} .caf-di{background:#1F1F1F;color:#fff}
${S} .caf-rc svg{color:var(--dz-c1)}
${S} .hicog button[aria-pressed="true"]{color:var(--accent-ink)}
${V} .habit .hring{background:radial-gradient(closest-side,#131313 80%,transparent 81% 100%),conic-gradient(var(--accent) var(--p),#2A2A2A 0)}
${V} .habits{grid-auto-rows:1fr}
${V} .habit{min-width:0;justify-content:flex-start}
${V} .habit :is(b,small){display:block;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${V} .tile b{font-size:22px}
${V} .wnum{font-size:56px}
${V} .jstreak b.num{font-size:34px}

/* ---------- the dock: a black panel on the bottom edge, five tiles, the chosen one white, + perched on its corner ---------- */
${PORT} .dock{padding:0;background:none!important}
${PORT} .dock::before{display:none}
${PORT} .dock-in{position:relative;display:block;max-width:none;margin:0;padding:10px 12px max(10px,env(safe-area-inset-bottom,0px));background:#0B0B0B;border-radius:var(--r-xl) var(--r-xl) 0 0;box-shadow:inset 0 1px 0 rgb(255 255 255 / .16)}
${PORT} .tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;padding:0;margin-right:64px;border-radius:0;background:none;-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:none!important}
${PORT} .tabs .ind,${PORT} .tabs .ind.lens{top:0;height:56px;border-radius:var(--r-md);background:#fff;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none}
${PORT} .tabs button{height:56px;border-radius:var(--r-md);gap:4px;color:#A3A8A4;font:500 11.5px/1 var(--sgf);letter-spacing:0;transition:color .16s,transform .12s ${OUT}}
${PORT} .tabs button svg.i{width:20px;height:20px;stroke-width:1.6}
${PORT} .tabs button.on,${PORT} .tabs button.under{color:#050505!important;transform:none}
${PORT} .tabs.lensing button.on{color:#A3A8A4!important}
${PORT} .tabs button:active{transform:scale(.94)}
${PORT} .tabs .ind.lens .lmag,${PORT} .tabs .ind.lens .lmag *{color:#050505!important;filter:none}
${PORT} .fab{position:absolute;right:12px;top:10px;width:56px;height:56px;border-radius:50%;background:var(--accent)!important;color:var(--accent-ink);box-shadow:none;transition:transform .12s ${OUT}}
${PORT} .fab svg.i{width:24px;height:24px;stroke:currentColor;stroke-width:1.8}
${PORT} .fab:active{transform:scale(.92)}
${S} .fab{background:var(--accent)!important;color:var(--accent-ink)}

/* ---------- sheets: a white panel that comes up over the black ---------- */
${S} .wrap .scrim{background:rgb(0 0 0 / .66);-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
${S} .sheet{--bg:#161616;--surface:#232323;--surface2:#2F2F2F;--line:rgb(255 255 255 / .12);--ink:#FFFFFF;--ink2:#E6E8E6;--muted:#A3A8A4;--accent:#2FEA6C;--accent-ink:#00140A;
  --paper:#232323;--paper-ink:#FFFFFF;--paper-sub:#C9CDCA;--paper-2:#2F2F2F;--paper-line:rgb(255 255 255 / .12);--late:#FF7658;--soon:#E6E8E6;--good:#2FEA6C;--hot-t:#FF7658;
  --pf1:#232323;--pf2:#232323;--pin:#2F2F2F;--pin2:#2F2F2F;--dz-c1:#2FEA6C;--dz-c2:#FFFFFF;--edge:inset 0 0 0 1px rgb(255 255 255 / .10);
  background:#161616!important;color:#fff;color-scheme:dark;box-shadow:inset 0 1px 0 rgb(255 255 255 / .08);-webkit-backdrop-filter:none!important;backdrop-filter:none!important;padding:12px 16px 20px}
${S} .sheet.m-bottom{left:0;right:0;bottom:0;max-width:none;border-radius:var(--r-xl) var(--r-xl) 0 0!important;padding-bottom:calc(20px + env(safe-area-inset-bottom,0px))}
${S} .sheet.m-bottom.tall{top:calc(8px + env(safe-area-inset-top,0px))}
${S} .sheet.m-top,${S} .sheet.m-zoom,${S} .sheet.m-center{border-radius:var(--r-xl)!important}
${S} .sheet .grab{width:36px;height:4px;margin:0 auto 12px;background:rgb(255 255 255 / .16)}
${S} .sheet .sh-h{display:grid;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;gap:12px;min-height:52px;margin-bottom:20px}
${S} .sheet .sh-h .lhs{order:1;min-width:0}
${S} .sheet .sh-h .x,${S} .sheet .x{order:0;width:44px;height:44px;border-radius:50%;background:#2A2A2A;color:#FFFFFF;box-shadow:none}
${S} .sheet h3,${S} #sheetBody h3{font:400 22px/1.14 var(--sgf);letter-spacing:-.025em;color:#FFFFFF}
${S} .sheet h3.neon-2l em{display:block;color:#8D928E!important}
${S} .sheet h2,${S} .sheet h4{color:#FFFFFF}
${S} .sheet .cap,${S} .sheet .hint,${S} .sheet .small,${S} .sheet p.small,${S} .sheet small{color:#A3A8A4}
${S} .sheet .fld>span,${S} .sheet .fld legend{font:400 12.5px var(--sgf);color:#A3A8A4}
${S} .sheet input,${S} .sheet textarea,${S} .sheet select,${S} .sheet .sel-btn{background:#232323!important;color:#FFFFFF;box-shadow:none}
${S} .sheet input:focus,${S} .sheet textarea:focus{box-shadow:inset 0 0 0 1.5px #FFFFFF}
${S} .sheet input::placeholder,${S} .sheet textarea::placeholder{color:#8D928E}
${S} .sheet .primary{position:relative;justify-content:flex-start;padding:0 64px 0 24px;text-align:left;background:#FFFFFF;color:#0B0B0B}
${S} .sheet .primary::after{content:"";position:absolute;right:6px;top:50%;width:44px;height:44px;margin-top:-22px;border-radius:50%;background:var(--neon,#2FEA6C) ${AR('00140A')} center/20px no-repeat;transition:transform .14s ${OUT}}
${S} .sheet .primary:active::after{transform:translate(2px,-2px)}
${S} .sheet .primary:disabled{background:#2F2F2F!important;color:#A3A8A4!important}
${S} .sheet .primary:disabled::after{background-color:#3A3A3A}
${S} .sheet .secondary,${S} .sheet .ghost,${S} .sheet [data-introplay]{background:transparent;color:#FFFFFF;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .22)}
${S} .sheet .link{color:#FFFFFF;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .2)!important}
${S} .sheet .chip:not(.on):not([aria-pressed="true"]){background:transparent;color:#FFFFFF;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .2)!important}
${S} .sheet .chip.on,${S} .sheet .chip[aria-pressed="true"]{background:#FFFFFF!important;color:#0B0B0B!important}
${S} .sheet .seg2 button{background:#232323;color:#A3A8A4;box-shadow:none}
${S} .sheet .seg2 button[aria-pressed="true"]{background:#FFFFFF;color:#0B0B0B}
${S} .sheet .ico{background:#2F2F2F;color:#FFFFFF}
${S} .sheet .chk i{border-color:rgb(255 255 255 / .4)!important}
${S} .sheet .chk.on i{background:#FFFFFF;border-color:#FFFFFF!important;color:#0B0B0B}
${S} .sheet .qbar{background:#232323;box-shadow:none}
${S} .sheet .qbar input{background:transparent!important}
${S} .sheet .qbar button{background:#FFFFFF;color:#0B0B0B}
${S} .sheet .qbi{color:#A3A8A4}
/* settings rows and the design picker */
${S} .sheet .set-grp{margin:24px 4px 4px;font:400 12.5px var(--sgf);color:#A3A8A4}
${S} .sheet .navrow,${S} .sheet .set-grp+.navrow,${S} .sheet .navrow:last-child,${S} .sheet .navrow:has(+.set-grp){min-height:60px;padding:8px 0;background:transparent;border-radius:0!important;box-shadow:inset 0 -1px 0 rgb(255 255 255 / .10)}
${S} .sheet .navrow:active{background:transparent;opacity:.6}
${S} .sheet .navrow .ico{width:36px;height:36px;border-radius:50%;background:#2F2F2F;color:#FFFFFF}
${S} .sheet .navrow .t{font:500 15.5px var(--sgf);color:#FFFFFF}
${S} .sheet .navrow .t small{font:400 12.5px var(--sgf);color:#A3A8A4}
${S} .sheet .navrow svg.chev,${S} .dzo svg.chev{width:36px;height:36px;padding:9px;border-radius:50%;background:#FFFFFF ${AR('0B0B0B')} center/18px no-repeat;color:transparent;transform:none!important}
${S} .dzo{min-height:68px;margin:0;padding:12px 12px 12px 20px;border-radius:var(--r-lg);background:#FFFFFF;color:#0B0B0B}
${S} .dzo small{color:#C9CDCA}
${S} .dzo svg.chev{background:#0B0B0B;color:#FFFFFF;transform:none!important}
${S} .dzr{border-radius:var(--r-md);background:#232323;color:#FFFFFF}
${S} .dzr[aria-pressed="true"]{background:#FFFFFF;color:#0B0B0B;box-shadow:none}
${S} .dzr[aria-pressed="true"] small{color:#C9CDCA}
${S} .dzc{color:#2FEA6C}
${S} #tryNext{display:flex;align-items:center;min-height:48px;margin-bottom:12px;padding:0 16px;border-radius:var(--r-pill);background:#2F2F2F;color:#FFFFFF!important;font:500 14px var(--sgf)}
${S} #tryNext *{color:#FFFFFF!important}
/* the + sheet: six most-used tiles (the first one black), then outlines by area */
${S} .ad-cap,${S} .ad-h{font:400 12.5px var(--sgf);color:#A3A8A4}
${S} .ad-h i{background:#FFFFFF}
${S} .ad-top{gap:8px}
${S} .ad-big{position:relative;min-height:92px;padding:12px;border-radius:var(--r-md);background:#232323;color:#FFFFFF;font:500 15px var(--sgf);box-shadow:none;transition:transform .12s ${OUT}}
${S} .ad-big::after{content:"";position:absolute;right:10px;top:10px;width:16px;height:16px;background:${AR('6A706C')} center/16px no-repeat;transition:transform .14s ${OUT}}
${S} .ad-big .ad-i{width:28px;height:28px;border-radius:0;background:none;color:#FFFFFF;box-shadow:none}
${S} .ad-big .ad-i svg{width:22px;height:22px}
${S} .ad-big:first-child{background:#FFFFFF;color:#0B0B0B}
${S} .ad-big:first-child .ad-i{color:#2FEA6C}
${S} .ad-big:first-child::after{background-image:${AR('0B0B0B')}}
${S} .ad-big:active,${S} .ad-pill:active{transform:scale(.96);box-shadow:none}
${S} .ad-big:active::after{transform:translate(2px,-2px)}
${S} .ad-pill{height:46px;padding:0 16px 0 6px;border-radius:var(--r-pill);background:transparent;color:#FFFFFF;font:500 14.5px var(--sgf);box-shadow:inset 0 0 0 1px rgb(255 255 255 / .18);transition:transform .12s ${OUT}}
${S} .ad-pill .ad-i{width:34px;height:34px;border-radius:50%;background:#2F2F2F;color:#FFFFFF;box-shadow:none}
/* importance, in the same ladder as the rows */
${S} .lvpick{gap:6px}
${S} .lvpick button{border-radius:var(--r-md);background:#232323;color:#A3A8A4;box-shadow:none;font:500 13px var(--sgf);--lc:#A3A8A4;transition:transform .12s ${OUT},background-color .14s,color .14s}
${S} .lvpick button[aria-pressed="true"]{background:#FFFFFF;color:#0B0B0B}
${S} .lvpick .sw-High{color:#FF7658}
${S} .lvpick .sw-High[aria-pressed="true"]{background:#FFFFFF;color:#FF9A82}
${S} .lvpick .sw-Urgent{color:#FF7658}
${S} .lvpick .sw-Urgent[aria-pressed="true"]{background:var(--hot);color:var(--hot-ink)}
${S} .lvpick button:active{transform:scale(.96)}
/* caffeine */
${S} .sheet .caf-l{border-radius:var(--r-md);background:#232323}${S} .sheet .caf-l button{border-radius:0;box-shadow:none;background:transparent;border-bottom:1px solid rgb(255 255 255 / .08)}${S} .sheet .caf-l button:last-child{border-bottom:0}${S} .sheet .caf-ln small{font-weight:400;color:#A3A8A4}
${S} .sheet select,${S} .sheet .sel-btn,${S} .sheet .sel{border:0!important;box-shadow:none!important;border-radius:var(--r-md)!important;background:#232323!important}
${S} .sheet .caf-l button[aria-pressed="true"]{background:#FFFFFF;color:#0B0B0B}
${S} .sheet .caf-l button[aria-pressed="true"] :is(b,small,.num){color:#0B0B0B}
${S} .sheet .caf-di{background:#2F2F2F;color:#FFFFFF}
${S} .sheet .caf-er{background:#232323}
${S} .sheet .caf-er input,${S} .sheet .caf-at input{background:#0B0B0B!important;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .14)}

/* dark pass: places the swap leaves wrong */
${S} .dzo{background:#232323;color:#fff}
${S} .dzo small{color:#A3A8A4}
${S} .dzo svg.chev{background:#fff ${AR('0B0B0B')} center/18px no-repeat;color:transparent}
${S} .dzr[aria-pressed="true"] small{color:#4C524E}
${S} .ad-big:first-child .ad-i{color:#0A7F3A}
${S} .lvpick .sw-High[aria-pressed="true"]{color:#B3260A}
${S} .sheet .primary::after{background-color:#2FEA6C}
/* ---------- the opening ---------- */
${S} .neon-xb i{position:absolute;bottom:0;border-radius:var(--r-pill) var(--r-pill) 0 0;background:linear-gradient(180deg,#2FEA6C 0,#2FEA6C 40%,rgb(47 234 108 / .25) 100%);will-change:transform}
${S} .neon-xb i.w{background:linear-gradient(180deg,#fff 0,#fff 40%,rgb(255 255 255 / .25) 100%)}
${S} .neon-xt{position:absolute;left:24px;right:24px;top:16%;color:#fff}
${S} .neon-xt b{display:block;font:300 44px/1.06 var(--sgf);letter-spacing:-.035em}
${S} .neon-xt span{display:block;font:300 44px/1.06 var(--sgf);letter-spacing:-.035em;color:#8D928E}
${S} .neon-xw{position:absolute;left:0;right:0;top:0;border-radius:28px 28px 0 0;background:#161616;box-shadow:inset 0 1px 0 rgb(255 255 255 / .09);will-change:transform}
${S} .neon-xk{position:absolute;left:0;right:0;bottom:0;background:#000;border-radius:var(--r-xl) var(--r-xl) 0 0;will-change:transform}

${S}[data-motion="off"] :is(.neon-ar,.neon-go,.neon-as){transition:none}
@media (prefers-reduced-motion:reduce){${S} :is(.neon-ar,.neon-go,.neon-as){transition:none}}
${S} #tryNext{background:var(--accent)!important;color:#00140A!important}
</style>`);}

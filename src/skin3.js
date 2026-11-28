
/* ================= Ridgeline: the third interface (html[data-skin="ridge"]) =================
   Same data, same handlers. This file only: adds the option to Look & feel, builds the photo header, adds the
   Today board and the data graphics, plays the opening animation, and switches off the scroll-driven effects.
   Nothing here runs unless db.settings.skin === 'ridge'. */
(function(){
const R=document.documentElement,SKIN='ridge';
const on=()=>{try{return db.settings.skin===SKIN}catch(e){return false}};
const PH={today:'rg/today.webp',plan:'rg/plan.webp',work:'rg/work.webp',health:'rg/health.webp',mind:'rg/mind.webp'};
const h=s=>esc(s);

/* ---------- settings: a third button in Interface ---------- */
{const _lp=lookPanel;lookPanel=function(){let s=_lp.apply(this,arguments);const o=on();
  if(o)s=s.replace(/(data-look="skin" data-val="(?:classic|signal)" aria-pressed=")true"/g,'$1false"');
  s=s.replace(/(<button data-look="skin" data-val="signal"[^>]*>[^<]*<\/button>)/,`$1<button data-look="skin" data-val="${SKIN}" aria-pressed="${o}">Ridgeline</button>`);
  return s}}
{const _sl=setLook;setLook=function(key,val){
  if(key==='skin'){const was=on();
    if(val===SKIN){db.settings.skin=SKIN;save();applyLook()}else _sl.apply(this,arguments);
    if(was!==on()){for(const k in VIEWS)delete VIEWS[k];try{render(false)}catch(e){}}
    return}
  return _sl.apply(this,arguments)}}
{const _al=applyLook;applyLook=function(){_al.apply(this,arguments);
  if(on()){R.dataset.skin=SKIN;R.style.removeProperty('--accent');try{if(!LOCKED_BLOB)localStorage.setItem('lifeSkin',SKIN)}catch(e){}warm()}
  else{try{const t=document.getElementById('top');if(t&&t.style.backgroundImage)t.style.backgroundImage=''}catch(e){}}
  if(!on()&&R.dataset.skin===SKIN){delete R.dataset.skin;try{if(!LOCKED_BLOB&&localStorage.getItem('lifeSkin')===SKIN)localStorage.setItem('lifeSkin','')}catch(e){}}}}

/* the other four photographs are fetched once in the background so every tab opens instantly and works offline */
let warmed=false;function warm(){if(warmed)return;warmed=true;const go=()=>Object.values(PH).forEach(u=>{const i=new Image();i.decoding='async';i.src=u});
  try{afterSplash(()=>setTimeout(go,1500))}catch(e){setTimeout(go,3000)}}

/* ---------- header: one photograph per tab, the title set on it, three plain buttons ---------- */
{const _hd=header;header=function(){const old=_hd.apply(this,arguments);if(!on())return old;
  const t=document.createElement('template');t.innerHTML=old;
  const btns=[...t.content.querySelectorAll('button.ib')].map(b=>{b.querySelectorAll('.badge').forEach(x=>x.remove());return b.outerHTML}).join('');
  const d=new Date(),tab=state.tab;
  const title=tab==='today'?d.toLocaleDateString(undefined,{weekday:'long'}):TABS[tab].title;
  const cap=tab==='today'?d.toLocaleDateString(undefined,{month:'long',day:'numeric'}):'';
  return`<div class="rg-ph"><img src="${PH[tab]||PH.today}" alt="" decoding="async" draggable="false"></div>
    <div class="rg-hb">${btns}</div>
    <div class="hello rg-tt" data-cbg="#785a44|#0b0d11">${cap?`<div class="cap">${h(cap)}</div>`:''}<h1 id="hi">${h(title)}</h1></div>`}}

/* ---------- small graphics (plain HTML, so they stay sharp at any width and animate with transform only) ---------- */
const WD=['S','M','T','W','T','F','S'];
function bars(vals,labels,o={}){const max=Math.max(1,o.goal||0,...vals);
  return`<div class="rg-bars" role="img" aria-label="${h(o.label||'')}">${o.goal?`<i class="rg-goal" style="bottom:${(18+o.goal/max*56).toFixed(1)}px"></i>`:''}${vals.map((v,i)=>
    `<div class="rg-bc${o.hi===i?' hi':''}${(o.red||[]).includes(i)?' red':''}"><span class="rg-bv num">${v?(o.fmt?o.fmt(v):v):''}</span><span class="rg-bt"><i style="height:${Math.max(v?6:0,v/max*100).toFixed(1)}%"></i></span><span class="rg-bl">${h(labels[i])}</span></div>`).join('')}</div>`}
function spark(vals,w=96,ht=30){if(vals.length<2)return'';const mn=Math.min(...vals),mx=Math.max(...vals),sp=(mx-mn)||1;
  const pts=vals.map((v,i)=>[(i/(vals.length-1)*(w-6)+3),(ht-4-(v-mn)/sp*(ht-8))]);
  return`<svg class="rg-spark" viewBox="0 0 ${w} ${ht}" width="${w}" height="${ht}" aria-hidden="true"><polyline fill="none" points="${pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}"/><circle cx="${pts[pts.length-1][0].toFixed(1)}" cy="${pts[pts.length-1][1].toFixed(1)}" r="2.6"/></svg>`}
function cap(t){return`<div class="rg-gcap">${h(t)}</div>`}
const openDue=e=>(e.type==='task'||e.type==='reminder')&&!e.done&&e.due;

/* ---------- Today: the day at a glance ---------- */
function todayBoard(){
  const td=today(),g=db.settings,food=of('food').filter(e=>e.date===td),kcal=sumKcal(food),prot=sumProt(food);
  const act=of('workout').filter(e=>e.date===td).reduce((s,e)=>s+num(e.minutes),0),actGoal=Math.max(15,Math.round(num(g.active)/7));
  let items=[];try{items=dayItems(td).filter(e=>!e.allDay).map(e=>{const a=toMin(e.type==='meeting'?e.time:e.start);let b=toMin(e.end);if(a==null||isNaN(a)||a<0||a>=1440)return null;if(b==null||isNaN(b)||b<=a)b=a+(e.type==='class'?50:30);b=Math.min(1440,b);return{e,a,b}}).filter(Boolean)}catch(e){}
  const now=new Date(),nm=now.getHours()*60+now.getMinutes();
  let lo=7*60,hi=22*60;items.forEach(x=>{lo=Math.min(lo,Math.floor(x.a/60)*60);hi=Math.max(hi,Math.ceil(x.b/60)*60)});if(nm<lo)lo=Math.floor(nm/60)*60;if(nm>hi)hi=Math.min(24*60,Math.ceil(nm/60)*60);
  const pc=m=>((m-lo)/(hi-lo)*100).toFixed(2);
  hi=Math.min(1440,hi);const ts=hi-lo>960?360:180,ticks=[];for(let m=Math.ceil(lo/ts)*ts;m<=hi;m+=ts)ticks.push(m);
  const tl=m=>{const hh=Math.floor(m/60)%24;return C24()?pad(hh):`${(hh%12)||12}${hh<12?'a':'p'}`};
  const nx=items.filter(x=>x.b>nm).sort((a,b)=>a.a-b.a)[0];
  const live=nx&&nx.a<=nm;
  const sub=e=>e.type==='meeting'?(e.with||e.place||''):(e.place||'');
  const openAttr=e=>e.type==='class'||e.type==='meeting'?` data-open="${h(e.id)}"`:'';
  const nextHtml=nx?`<button class="rg-next"${openAttr(nx.e)}><span class="rg-nx"><span class="rg-k">${live?'Now':'Next'}</span><span class="rg-nt">${h(nx.e.title||'Untitled')}</span><span class="rg-ns num">${h(fmtT(nx.e.type==='meeting'?nx.e.time:nx.e.start))}${nx.e.end?'–'+h(fmtT(nx.e.end)):''}${sub(nx.e)?' · '+h(sub(nx.e)):''}</span></span></button>`
    :`<div class="rg-next"><span class="rg-nx"><span class="rg-k">Schedule</span><span class="rg-nt">${items.length?'Done for today':'Nothing scheduled'}</span></span></div>`;
  const track=`<div class="rg-tl" role="img" aria-label="Today's schedule from ${tl(lo)} to ${tl(hi)}"><div class="rg-tk">${ticks.map(m=>`<i style="left:${pc(m)}%"></i>`).join('')}${items.map(x=>`<b class="${x.b<=nm?'past':x.a<=nm?'live':''} ${x.e.type==='class'?'cls':'mtg'}" style="left:${pc(x.a)}%;width:${Math.max(1.6,pc(x.b)-pc(x.a)).toFixed(2)}%"></b>`).join('')}${nm>=lo&&nm<=hi?`<u style="left:${pc(nm)}%"></u>`:''}</div><div class="rg-tx">${ticks.map(m=>`<span style="left:${pc(m)}%">${tl(m)}</span>`).join('')}</div></div>`;
  const meter=(l,v,goal,u,go)=>{const p=goal?Math.min(100,v/goal*100):0,over=goal&&v>goal;return`<button class="rg-m${over?' over':''}" data-goto="${go}"><span class="rg-mr"><span class="rg-ml">${l}</span><span class="rg-mv num"><b>${fmtN(v)}</b> / ${fmtN(goal)}${u}</span></span><span class="rg-mb"><i style="transform:scaleX(${(p/100).toFixed(3)})"></i></span></button>`};
  const due=db.entries.filter(e=>openDue(e)&&dayDiff(e.due)<=0),late=due.filter(e=>dayDiff(e.due)<0).length;
  const ws=weights(),last=ws[ws.length-1],wk=typeof weightDelta==='function'?weightDelta(ws):null;
  const spent=of('expense').filter(e=>e.date&&dayDiff(e.date)<=0&&dayDiff(e.date)>-7).reduce((s,e)=>s+num(e.amount),0);
  const cell=(go,k,v,s,x='')=>`<button class="rg-c" data-goto="${go}"><span class="rg-cc"><span class="rg-k">${k}</span><span class="rg-cv num">${v}</span><span class="rg-cs">${s}</span>${x}</span></button>`;
  return`<section class="rg-today" aria-label="Today at a glance">
    <div class="rg-card rg-sched">${nextHtml}${track}</div>
    <div class="rg-card rg-meters">${meter('Calories',kcal,num(g.kcal),'','health:food')}${meter('Protein',prot,num(g.protein),' g','health:food')}${meter('Active',act,actGoal,' min','health:workout')}</div>
    <div class="rg-cells">
      ${cell('work:task','Due',due.length,late?`<em class="late">${late} overdue</em>`:due.length?'today':'all clear')}
      ${cell('health:weight','Weight',last?h(String(last.value)):'—',wk===null?'lb':`${wk>0?'+':'−'}${Math.abs(wk).toFixed(1)} lb / wk`,spark(ws.slice(-14).map(e=>num(e.value)),52,24))}
      ${cell('work:expense','Spent','$'+fmtN(spent),'last 7 days')}
    </div>
    ${(db.settings.todayHide||[]).includes('chips')?'':`<div class="rg-acts"><button class="rg-btn pri" data-add="food"><span>${ic('food')}Log food</span></button><button class="rg-btn" data-add="task"><span>${ic('task')}New task</span></button><button class="rg-btn" data-add="weight"><span>${ic('weight')}Weigh in</span></button></div>`}
  </section>`}

/* ---------- one data graphic per page where the data has a shape ---------- */
function heroGraphic(tab,sub){
  if(tab==='work'&&sub==='task'){const open=of('task').filter(e=>!e.done&&e.due),v=[open.filter(e=>dayDiff(e.due)<0).length],l=['Late'];
    for(let i=0;i<7;i++){v.push(open.filter(e=>dayDiff(e.due)===i).length);const d=new Date();d.setDate(d.getDate()+i);l.push(i===0?'Today':WD[d.getDay()])}
    return cap('Due by day')+bars(v,l,{hi:1,red:[0],label:'Tasks due by day'})}
  if(tab==='work'&&sub==='meeting'){const v=[],l=[];for(let i=0;i<7;i++){const ds=addDays(i);let n=0;try{n=of('meeting').filter(e=>meetingOn(e,ds)).length}catch(e){}v.push(n);const d=new Date();d.setDate(d.getDate()+i);l.push(i===0?'Today':WD[d.getDay()])}
    return v.some(Boolean)?cap('Meetings, next 7 days')+bars(v,l,{hi:0,label:'Meetings per day'}):''}
  if(tab==='work'&&sub==='job'){const S=['Saved','Applied','Assessment','Interview','Offer','Rejected'],js=of('job'),c=S.map(s=>js.filter(e=>(e.stage||'Applied')===s).length),tot=c.reduce((a,b)=>a+b,0);if(!tot)return'';
    return cap('Pipeline')+`<div class="rg-pipe" role="img" aria-label="Applications by stage">${S.map((s,i)=>c[i]?`<i class="s${i}" style="flex:${c[i]}"></i>`:'').join('')}</div><div class="rg-leg">${S.map((s,i)=>c[i]?`<span><i class="s${i}"></i>${s} <b class="num">${c[i]}</b></span>`:'').join('')}</div>`}
  if(tab==='work'&&sub==='expense'){const ex=of('expense'),v=[],l=[];for(let i=13;i>=0;i--){const ds=addDays(-i);v.push(Math.round(ex.filter(e=>e.date===ds).reduce((s,e)=>s+num(e.amount),0)));const d=new Date();d.setDate(d.getDate()-i);l.push(i===0?'Today':i%2?'':String(d.getDate()))}
    return v.some(Boolean)?cap('Spend per day, last 14 days')+bars(v,l,{hi:13,fmt:x=>'$'+x,label:'Daily spend',cls:'dense'}).replace('rg-bars','rg-bars dense'):''}
  if(tab==='health'&&sub==='workout'){const wo=of('workout'),v=[],l=[];const d0=new Date();const dow=(d0.getDay()+6)%7;
    for(let w=7;w>=0;w--){const a=-(dow+w*7),b=a+6;v.push(wo.filter(e=>e.date&&dayDiff(e.date)>=a&&dayDiff(e.date)<=b).reduce((s,e)=>s+num(e.minutes),0));const d=new Date();d.setDate(d.getDate()+a);l.push(w===0?'Now':w%2?'':`${d.getMonth()+1}/${d.getDate()}`)}
    return v.some(Boolean)?cap('Active minutes per week')+bars(v,l,{hi:7,goal:num(db.settings.active),label:'Active minutes per week'}):''}
  return''}

/* ---------- pages: keep the existing markup and handlers, add the board/graphics, drop what repeats ---------- */
{const _bp=buildPane;buildPane=function(k){const pane=_bp.apply(this,arguments);if(!on())return pane;
  try{
    pane.classList.add('rg-pane');
    if(k==='today'){const hero=pane.querySelector('section.hero');const t=document.createElement('template');t.innerHTML=todayBoard();
      if(hero)hero.before(t.content);else pane.prepend(t.content)}
    else{const hero=pane.querySelector('section.hero');
      if(hero){pane.classList.add('rg-hashero');const g=heroGraphic(k,state.sub[k]);
        if(g){if(state.sub[k]==='task'){hero.classList.add('rg-nostats');const l=hero.querySelector('.lead');if(l)l.textContent='open tasks'}if(state.sub[k]==='job')hero.classList.add('rg-nostats');const d=document.createElement('div');d.className='rg-g';d.innerHTML=g;const a=hero.querySelector('.hero-actions');a?a.before(d):hero.appendChild(d);hero.classList.add('rg-hasg')}}}
    const tabs=pane.querySelector('.chips[role=tablist]');if(tabs)tabs.classList.add('rg-tabs');
  }catch(e){}
  return pane}}

/* the active sub-tab is always in view (six of them do not fit on a phone) */
function showSub(){const b=document.querySelector('#view .rg-tabs .chip.on');if(!b)return;const p=b.parentElement,x=b.offsetLeft-(p.clientWidth-b.offsetWidth)/2;p.scrollLeft=Math.max(0,x)}
{const _r=render;render=function(animate,first,dir){
  if(!on())return _r.apply(this,arguments);
  const top=document.getElementById('top'),old=top&&top.querySelector('.rg-ph img');
  const prev=old?old.getAttribute('src'):'';
  const r=_r.apply(this,arguments);
  try{const img=top.querySelector('.rg-ph img');
    if(img&&prev&&prev!==img.getAttribute('src')&&!noMotion()){top.style.backgroundImage=`url(${prev})`;
      img.animate([{opacity:0,transform:'scale(1.06)'},{opacity:1,transform:'none'}],{duration:520,easing:'cubic-bezier(.22,1,.36,1)'});
      const tt=top.querySelector('.rg-tt');if(tt)tt.animate([{opacity:0,transform:`translateX(${(dir||0)*14}px)`},{opacity:1,transform:'none'}],{duration:380,easing:'cubic-bezier(.22,1,.36,1)'})}
    showSub()}catch(e){}
  return r}}

/* ---------- motion ---------- */
{const _pi=playIn;playIn=function(first,dir){
  if(!on())return _pi.apply(this,arguments);
  if(noMotion())return;
  const v=document.querySelector('#view .pane');if(!v)return;
  const E='cubic-bezier(.22,1,.36,1)';
  try{v.getAnimations().forEach(a=>a.cancel());
    if(dir!==undefined&&!first){v.animate([{opacity:0,transform:`translateX(${dir*26}px)`},{opacity:1,transform:'none'}],{duration:340,easing:E})}
    else{[...v.children].slice(0,7).forEach((el,i)=>el.animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:520,delay:i*55,easing:E,fill:'backwards'}))}
    grow(v)}catch(e){}}}
/* bars and meters grow from their baseline */
function grow(root){if(noMotion())return;const E='cubic-bezier(.22,1,.36,1)';
  root.querySelectorAll('.rg-bt>i').forEach((b,i)=>b.animate([{transform:'scaleY(0)'},{transform:'none'}],{duration:620,delay:120+i*28,easing:E,fill:'backwards'}));
  root.querySelectorAll('.rg-mb>i').forEach((b,i)=>{const t=b.style.transform;b.animate([{transform:'scaleX(0)'},{transform:t}],{duration:760,delay:160+i*70,easing:E,fill:'backwards'})});
  root.querySelectorAll('.rg-tk>b').forEach((b,i)=>b.animate([{opacity:0,transform:'scaleX(.2)'},{opacity:1,transform:'none'}],{duration:480,delay:200+i*60,easing:E,fill:'backwards'}))}
{const _si=typeof subIn==='function'?subIn:null;if(_si)subIn=function(){const r=_si.apply(this,arguments);if(on()){try{grow(document.querySelector('#view .pane'));showSub()}catch(e){}}return r}}

/* ---------- opening: the dawn photograph settles into the header while the wordmark rises ---------- */
function intro(replay){
  const E='cubic-bezier(.16,1,.3,1)';let done=false;
  const fin=()=>{if(done)return;done=true;try{el.remove()}catch(e){}R.classList.remove('rg-intro');if(!replay){try{endSplash()}catch(e){}}};
  const el=document.createElement('div');el.id='rgIntro';el.setAttribute('aria-hidden','true');
  const d=new Date();
  el.innerHTML=`<div class="ri-ph"><div class="ri-in"><img src="${PH[state.tab]||PH.today}" alt=""></div></div><i class="ri-c c1"></i><i class="ri-c c2"></i><i class="ri-c c3"></i><i class="ri-c c4"></i><i class="ri-line"></i>
    <div class="ri-w"><div class="ri-mark">${'Life'.split('').map(c=>`<span><b>${c}</b></span>`).join('')}</div><div class="ri-sub">${h(d.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}))}</div></div>`;
  document.body.appendChild(el);R.classList.add('rg-intro');{const b0=document.getElementById('boot0');if(b0)b0.remove()}
  /* the app is already laid out underneath; the old splash layers are not used */
  try{const s=document.getElementById('splash'),sb=document.getElementById('splashBg');if(s)s.style.display='none';if(sb)sb.style.display='none'}catch(e){}
  const top=document.getElementById('top'),ph=el.querySelector('.ri-ph'),img=ph.querySelector('img');
  const place=()=>{try{const r=top.getBoundingClientRect();if(r.width){ph.style.left=r.left+'px';ph.style.top=r.top+'px';ph.style.width=r.width+'px';ph.style.height=r.height+'px';el.querySelector('.ri-line').style.top=(r.bottom+14)+'px';const cs=getComputedStyle(top),rt=parseFloat(cs.borderTopLeftRadius)||0,rb=parseFloat(cs.borderBottomLeftRadius)||0;[[r.left,r.top,rt],[r.right-rt,r.top,rt],[r.left,r.bottom-rb,rb],[r.right-rb,r.bottom-rb,rb]].forEach((c,i)=>{const n=el.querySelector('.ri-c.c'+(i+1)),q=c[2];if(!q){n.style.display='none';return}n.style.cssText+=`;left:${c[0]}px;top:${c[1]}px;width:${q}px;height:${q}px;background:radial-gradient(circle at 100% 100%,transparent ${q-.5}px,#0B0D11 ${q+.5}px)`})}}catch(e){}};
  place();
  const start=()=>{place();
    try{
      /* the photograph starts full screen and settles into the header. Only transforms move: the box is scaled, the picture
         inside is counter-scaled at 28 sampled steps so it never stretches, and the rounded corners fade in as it lands. */
      const F=ph.getBoundingClientRect(),vw=innerWidth,vh=innerHeight,W0=F.width,H0=W0*.75,N=28,ease=t=>1-Math.pow(1-t,4);
      img.style.cssText=`position:absolute;left:0;top:0;width:${W0}px;height:${H0}px;max-width:none;transform-origin:0 0`;
      const wrap=el.querySelector('.ri-in');wrap.style.cssText=`position:absolute;left:0;top:0;width:${W0}px;height:${F.height}px;transform-origin:0 0`;
      const ko=[],ki=[],km=[];
      for(let n=0;n<=N;n++){const p=ease(n/N),x=-F.left*(1-p),y=-F.top*(1-p),w=vw+(F.width-vw)*p,hh=vh+(F.height-vh)*p,sx=w/F.width,sy=hh/F.height;
        const k=Math.max(w/W0,hh/H0),l=(w-W0*k)*.5,t=(hh-H0*k)*.38;
        ko.push({transform:`translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${sx.toFixed(4)},${sy.toFixed(4)})`,offset:n/N});
        ki.push({transform:`scale(${(1/sx).toFixed(5)},${(1/sy).toFixed(5)})`,offset:n/N});
        km.push({transform:`translate(${l.toFixed(2)}px,${t.toFixed(2)}px) scale(${k.toFixed(4)})`,offset:n/N})}
      const D=1300,o={duration:D,easing:'linear',fill:'both'};
      ph.animate(ko,o);wrap.animate(ki,o);img.animate(km,o);
      ph.animate([{opacity:0},{opacity:1}],{duration:480,easing:'ease-out',fill:'backwards'});
      el.querySelectorAll('.ri-c').forEach(c=>c.animate([{opacity:0},{opacity:0,offset:.54},{opacity:1,offset:.75},{opacity:1,offset:.82},{opacity:0}],{duration:1740,fill:'both'}));
      el.querySelector('.ri-line').animate([{transform:'scaleX(0)',opacity:1},{transform:'scaleX(1)',opacity:1,offset:.7},{transform:'scaleX(1)',opacity:0}],{duration:1200,delay:200,easing:E,fill:'both'});
      el.querySelectorAll('.ri-mark b').forEach((b,i)=>b.animate([{transform:'translateY(110%)'},{transform:'none'}],{duration:720,delay:260+i*70,easing:E,fill:'backwards'}));
      el.querySelector('.ri-sub').animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:480,delay:640,easing:E,fill:'backwards'});
      const out=el.querySelector('.ri-w').animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-16px)'}],{duration:260,delay:1240,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
      el.animate([{backgroundColor:getComputedStyle(el).backgroundColor},{backgroundColor:'transparent'}],{duration:320,delay:1420,easing:'ease',fill:'forwards'});
      const v=document.querySelector('#view .pane'),dock=document.querySelector('.dock-in');
      if(v)[...v.children].slice(0,7).forEach((c,i)=>c.animate([{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],{duration:620,delay:1440+i*60,easing:E,fill:'backwards'}));
      if(dock)dock.animate([{opacity:0,transform:'translateY(40px)'},{opacity:1,transform:'none'}],{duration:620,delay:1540,easing:E,fill:'backwards'});
      const hb=top.querySelector('.rg-hb'),tt=top.querySelector('.rg-tt');
      [hb,tt].forEach((n,i)=>n&&n.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:520,delay:1460+i*70,easing:E,fill:'backwards'}));
      if(v)setTimeout(()=>{try{grow(v)}catch(e){}},1500);
      setTimeout(fin,1800);
    }catch(e){fin()}
    setTimeout(fin,2600)};
  /* start when the photograph is decoded (or after a short wait), so it never pops in mid-move */
  let go=false;const once=()=>{if(go)return;go=true;requestAnimationFrame(start)};
  try{img.decode().then(once,once)}catch(e){img.onload=once}
  setTimeout(once,500);
}
{const _rs=runSplash;runSplash=function(){if(!on())return _rs.apply(this,arguments);try{intro(false)}catch(e){try{endSplash()}catch(x){}}}}
addEventListener('click',e=>{if(!on())return;const b=e.target.closest&&e.target.closest('[data-introplay]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();closeSheet();setTimeout(()=>intro(true),380)},true);

/* ---------- no script work while scrolling: the header no longer floats and the background layers are not drawn ---------- */
const ML=document.getElementById('menuLayer');
addEventListener('scroll',e=>{if(e.target!==SC||R.dataset.skin!==SKIN)return;e.stopImmediatePropagation();if(ML&&ML.firstChild){try{closeMenu()}catch(x){}}},true);
/* tapping the tab you are on goes back to the top */
document.addEventListener('click',e=>{if(!on())return;const b=e.target.closest&&e.target.closest('#tabs [data-tab]');if(b&&b.dataset.tab===state.tab&&SC.scrollTop>40){try{SC.scrollTo({top:0,behavior:noMotion()?'auto':'smooth'})}catch(x){SC.scrollTop=0}}});
})();
